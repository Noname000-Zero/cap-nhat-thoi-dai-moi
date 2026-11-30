$ErrorActionPreference='Stop'
$projectRoot=Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $projectRoot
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
Write-Host 'Đã kiểm thử và chuyển sang bản build mới. Bản trước vẫn được giữ.'
