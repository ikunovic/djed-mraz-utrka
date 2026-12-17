@echo off
rem Pokreće aplikaciju Djed Mraz utrka (treba Node.js 20+). Dvaput klikni.
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js nije instaliran. Preuzmi LTS s https://nodejs.org pa ponovno pokreni. & pause & exit /b 1)
if not exist node_modules (echo Instaliram pakete... & call npm install)
start "" http://localhost:8080/display.html
start "" http://localhost:8080/operator.html
echo Server radi. Zatvori ovaj prozor za kraj.
node server.mjs %*
pause
