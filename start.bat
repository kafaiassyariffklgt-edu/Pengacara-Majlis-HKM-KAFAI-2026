@echo off
chcp 65001 >nul
cd /d "%~dp0"

rem Jana semula data/skrip.js daripada data/skrip.json jika Node.js ada.
where node >nul 2>nul
if not errorlevel 1 node scripts\bina-data.mjs >nul 2>nul

start "" "%~dp0index.html"
