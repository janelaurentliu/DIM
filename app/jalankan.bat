@echo off
cd /d "%~dp0"
set "PHP=C:\xampp\php\php.exe"
if not exist "%PHP%" set "PHP=php"
echo ==================================================
echo  PT Kuda Kencana - server aplikasi
echo  Buka di browser: http://localhost:8000
echo  Tutup jendela ini untuk menghentikan server.
echo ==================================================
start "" http://localhost:8000
"%PHP%" -S localhost:8000 router.php
pause
