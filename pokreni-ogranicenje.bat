@echo off
rem Pokreće samo ograničenje vožnje (uz LFS host s InSimom na 29999). Dvaput klikni.
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js nije instaliran. Preuzmi LTS s https://nodejs.org & pause & exit /b 1)
if not exist node_modules (echo Instaliram pakete... & call npm install)
node limiter.mjs %*
pause
