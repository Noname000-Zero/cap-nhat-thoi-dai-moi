@echo off
chcp 65001 >nul
cd /d "%~dp0.."
echo 1. Trạng thái
echo 2. Mở ứng dụng
echo 3. Khởi động lại
echo 4. Dừng
echo 5. Tắt tự khởi động
echo 6. Bật tự khởi động
echo 7. Kiểm thử và cập nhật bản chạy
echo 8. Quay lại bản trước
set /p choice=Chọn: 
set action=Status
if "%choice%"=="2" set action=Start
if "%choice%"=="3" set action=Restart
if "%choice%"=="4" set action=Stop
if "%choice%"=="5" set action=Disable
if "%choice%"=="6" set action=Enable
if "%choice%"=="7" set action=Update
if "%choice%"=="8" set action=Rollback
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0manage.ps1" -Action %action%
pause
