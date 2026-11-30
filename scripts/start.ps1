param([switch]$Background,[switch]$NoBrowser)
$ErrorActionPreference='Stop'
$projectRoot=Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $projectRoot
$runtimeDir=Join-Path $projectRoot 'data'
New-Item -ItemType Directory -Path $runtimeDir,(Join-Path $projectRoot 'logs') -Force | Out-Null
if (-not $Background) {
 Remove-Item -LiteralPath (Join-Path $runtimeDir 'stop') -ErrorAction SilentlyContinue
 Start-Process powershell.exe -WindowStyle Hidden -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',('"'+$PSCommandPath+'"'),'-Background')
 $ready=$false
 for($attempt=0;$attempt -lt 40;$attempt++){try{$s=Invoke-RestMethod 'http://127.0.0.1:4317/api/state' -TimeoutSec 2;if($s.app -eq 'cap-nhat-thoi-dai-moi'){$ready=$true;break}}catch{};Start-Sleep -Milliseconds 500}
 if($ready){if(-not $NoBrowser){Start-Process 'http://127.0.0.1:4317'}}else{throw 'App chưa sẵn sàng. Xem logs/runtime-error.log hoặc chạy scripts/control.cmd.'}
 exit
}
$mutex=New-Object Threading.Mutex($false,'Local\CapNhatThoiDaiMoiSupervisor')
if(-not $mutex.WaitOne(0)){exit}
try {
 $failures=0
 while(-not (Test-Path -LiteralPath (Join-Path $runtimeDir 'stop')) -and $failures -lt 5){
  $releaseFile=Join-Path $runtimeDir 'release.txt'
  if(-not(Test-Path -LiteralPath $releaseFile)){throw 'Chưa có bản build. Chạy scripts/update-app.ps1 trước.'}
  $releaseRoot=(Get-Content -LiteralPath $releaseFile -Raw).Trim()
  if(-not $releaseRoot.StartsWith((Join-Path $projectRoot 'releases\'),[StringComparison]::OrdinalIgnoreCase)){throw 'Đường dẫn bản chạy không hợp lệ'}
  $nodeExe=(Get-Command node.exe).Source
  $env:DATA_DIR=$runtimeDir
  $child=Start-Process -FilePath $nodeExe -ArgumentList @('--env-file-if-exists="'+(Join-Path $projectRoot '.env')+'"',('"'+(Join-Path $releaseRoot 'dist/server.js')+'"')) -WorkingDirectory $releaseRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $projectRoot 'logs/runtime.log') -RedirectStandardError (Join-Path $projectRoot 'logs/runtime-error.log') -PassThru
  $child.Id | Set-Content -LiteralPath (Join-Path $runtimeDir 'server.pid')
  do {Start-Sleep -Seconds 2;$child.Refresh();$restart=Test-Path -LiteralPath (Join-Path $runtimeDir 'restart');$stop=Test-Path -LiteralPath (Join-Path $runtimeDir 'stop')}while(-not $child.HasExited -and -not $restart -and -not $stop)
  if(-not $child.HasExited){$child.Kill();$child.WaitForExit()}
  Remove-Item -LiteralPath (Join-Path $runtimeDir 'restart') -ErrorAction SilentlyContinue
  if($restart){$failures=0}else{$failures++}
  if(-not $stop){Start-Sleep -Seconds 2}
 }
}finally{$mutex.ReleaseMutex();$mutex.Dispose()}
