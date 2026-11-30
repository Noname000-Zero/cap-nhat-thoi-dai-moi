$ErrorActionPreference='Stop'
$projectRoot=Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $projectRoot
$wasRunning=$false
$beforePid=''
try{$current=Invoke-RestMethod 'http://127.0.0.1:4317/api/state' -TimeoutSec 2;$wasRunning=$current.app -eq 'cap-nhat-thoi-dai-moi';$beforePid=[string]$current.runtimeId}catch{}
if($wasRunning -and (-not $beforePid -or $beforePid -eq 'undefined')){$beforePid=(Get-Content -LiteralPath (Join-Path $projectRoot 'data\server.pid') -Raw).Trim()}

New-Item -ItemType Directory -Path data,releases -Force | Out-Null
& npm.cmd ci
if($LASTEXITCODE -ne 0){throw 'Cài dependency lỗi; giữ bản chạy trước.'}
$releaseRoot=Join-Path $projectRoot ('releases\'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
& node_modules\.bin\tsc.cmd --outDir (Join-Path $releaseRoot 'dist')
if($LASTEXITCODE -ne 0){throw 'Build lỗi; giữ bản chạy trước.'}
& npm.cmd run build
if($LASTEXITCODE -ne 0){throw 'Build kiểm thử lỗi; giữ bản chạy trước.'}
& npm.cmd test
if($LASTEXITCODE -ne 0){throw 'Kiểm thử lỗi; giữ bản chạy trước.'}
Copy-Item -LiteralPath (Join-Path $projectRoot 'public') -Destination (Join-Path $releaseRoot 'public') -Recurse
Copy-Item -LiteralPath (Join-Path $projectRoot 'package.json') -Destination $releaseRoot
$releaseFile=Join-Path $projectRoot 'data\release.txt'
if(Test-Path -LiteralPath $releaseFile){Copy-Item -LiteralPath $releaseFile -Destination (Join-Path $projectRoot 'data\previous-release.txt') -Force}
Set-Content -LiteralPath ($releaseFile+'.tmp') -Value $releaseRoot -Encoding UTF8
Move-Item -LiteralPath ($releaseFile+'.tmp') -Destination $releaseFile -Force
New-Item -ItemType File -Path (Join-Path $projectRoot 'data\restart') -Force | Out-Null
if($wasRunning){
 $ready=$false
 for($attempt=0;$attempt -lt 50;$attempt++){
  try{$current=Invoke-RestMethod 'http://127.0.0.1:4317/api/state' -TimeoutSec 2;if($current.app -eq 'cap-nhat-thoi-dai-moi' -and $current.runtimeId -and [string]$current.runtimeId -ne $beforePid){$ready=$true;break}}catch{}
  Start-Sleep -Milliseconds 500
 }
 if(-not $ready){
  $previous=Join-Path $projectRoot 'data\previous-release.txt'
  if(Test-Path -LiteralPath $previous){Copy-Item -LiteralPath $previous -Destination $releaseFile -Force;New-Item -ItemType File -Path (Join-Path $projectRoot 'data\restart') -Force | Out-Null}
  throw 'Bản mới chưa phản hồi HTTP sau khi khởi động lại; đã yêu cầu quay về bản trước nếu có. Xem logs.'
 }
}
Write-Host 'Đã kiểm thử và chuyển sang bản build mới. Bản trước vẫn được giữ.'
