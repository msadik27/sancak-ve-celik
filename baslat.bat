@echo off
chcp 65001 >nul
set "PATH=C:\Users\msadi\AppData\Local\Programs\nodejs;%PATH%"
cd /d "%~dp0"

echo Sancak ve Celik baslatiliyor...

netstat -ano | findstr ":5173 " | findstr "LISTENING" >nul 2>&1
if %errorlevel%==0 (
  echo Oyun sunucusu zaten calisiyor. Tarayici aciliyor...
  start "" "http://localhost:5173/"
  exit /b 0
)

if not exist "node_modules" (
  echo Bagimliliklar kuruluyor...
  call npm.cmd install
  if errorlevel 1 (
    echo Kurulum sirasinda hata olustu.
    pause
    exit /b 1
  )
)

echo Tarayici birazdan acilacak: http://localhost:5173/
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:5173/'"
call npm.cmd run dev
pause
