param([ValidateSet('Status','Start','Stop','Restart','Enable','Disable','Update','Rollback')][string]$Action='Status')
$ErrorActionPreference='Stop'
$projectRoot=Split-Path $PSScriptRoot -Parent
$startupLink=Join-Path ([Environment]::GetFolderPath('Startup')) 'Cap Nhat Thoi Dai Moi.lnk'
switch($Action){
 Status {try{$s=Invoke-RestMethod 'http://127.0.0.1:4317/api/state' -TimeoutSec 3;Write-Host "App: $($s.app) | $($s.progress.step) | http://127.0.0.1:4317"}catch{Write-Host 'App đang dừng.'};Write-Host "Tự khởi động: $(Test-Path -LiteralPath $startupLink)";Write-Host "Log: $projectRoot\logs"}
 Start {& "$PSScriptRoot\start.ps1"}
 Stop {New-Item -ItemType File -Path (Join-Path $projectRoot 'data\stop') -Force | Out-Null;Write-Host 'Đã yêu cầu dừng (tối đa vài giây).'}
 Restart {New-Item -ItemType File -Path (Join-Path $projectRoot 'data\restart') -Force | Out-Null;& "$PSScriptRoot\start.ps1" -NoBrowser}
 Enable {& "$PSScriptRoot\install.ps1"}
 Disable {Remove-Item -LiteralPath $startupLink -ErrorAction SilentlyContinue;Unregister-ScheduledTask -TaskName 'CapNhatThoiDaiMoi-0700' -Confirm:$false -ErrorAction SilentlyContinue;Write-Host 'Đã tắt tự khởi động và lịch Windows. Lịch trong app vẫn chạy nếu app đang mở.'}
 Update {& "$PSScriptRoot\update-app.ps1"}
 Rollback {$previous=Join-Path $projectRoot 'data\previous-release.txt';if(-not(Test-Path -LiteralPath $previous)){throw 'Chưa có bản trước'};Copy-Item -LiteralPath $previous -Destination (Join-Path $projectRoot 'data\release.txt') -Force;New-Item -ItemType File -Path (Join-Path $projectRoot 'data\restart') -Force | Out-Null;Write-Host 'Đã yêu cầu quay lại bản trước.'}
}
