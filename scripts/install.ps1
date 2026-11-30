$ErrorActionPreference='Stop'
$projectRoot=Split-Path $PSScriptRoot -Parent
$shell=New-Object -ComObject WScript.Shell
$startup=[Environment]::GetFolderPath('Startup')
$link=$shell.CreateShortcut((Join-Path $startup 'Cap Nhat Thoi Dai Moi.lnk'))
$link.TargetPath=(Get-Command powershell.exe).Source
$link.Arguments='-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+(Join-Path $PSScriptRoot 'start.ps1')+'" -NoBrowser'
$link.WorkingDirectory=$projectRoot
$link.Save()
$desktop=[Environment]::GetFolderPath('Desktop')
$link=$shell.CreateShortcut((Join-Path $desktop 'Cap Nhat Thoi Dai Moi.lnk'))
$link.TargetPath=(Get-Command powershell.exe).Source
$link.Arguments='-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+(Join-Path $PSScriptRoot 'start.ps1')+'"'
$link.WorkingDirectory=$projectRoot
$link.Save()
$link=$shell.CreateShortcut((Join-Path $desktop 'Quan ly Thoi Dai Moi.lnk'))
$link.TargetPath=Join-Path $PSScriptRoot 'control.cmd'
$link.WorkingDirectory=$projectRoot
$link.Save()
# +07:00 explicit; app also checks missed 07:00 in Vietnam every minute.
$nodeExe=(Get-Command node.exe).Source
$action=New-ScheduledTaskAction -Execute $nodeExe -Argument ('--env-file-if-exists="'+(Join-Path $projectRoot '.env')+'" "'+(Join-Path $projectRoot 'dist\update-cli.js')+'"') -WorkingDirectory $projectRoot
$trigger=New-ScheduledTaskTrigger -Daily -At '07:00'
$trigger.StartBoundary=(Get-Date -Format 'yyyy-MM-dd')+'T07:00:00+07:00'
$principal=New-ScheduledTaskPrincipal -UserId ([System.Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
$settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 10) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
try{Register-ScheduledTask -TaskName 'CapNhatThoiDaiMoi-0700' -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null;Write-Host 'Đã cài lịch Windows 07:00 +07 và shortcut.'}catch{Write-Warning ('Windows không cho cài Scheduled Task: '+$_.Exception.Message+'. Lịch trong tiến trình app vẫn hoạt động.')}
