@echo off
chcp 65001 >nul
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js tidak dijumpai. Pasang di https://nodejs.org kemudian cuba lagi.
  echo.
  pause
  exit /b 1
)

node scripts\bina-data.mjs
if errorlevel 1 (
  echo.
  echo Gagal menjana data/skrip.js. Semak ralat dalam data/skrip.json.
  echo.
  pause
  exit /b 1
)

node push.js %*
echo.
pause
