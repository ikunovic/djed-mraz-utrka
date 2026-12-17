@echo off
rem Test uzivo na jednom laptopu: LFS + ogranicenje + aplikacija + TV i operater u pregledniku (bez punog ekrana).
cd /d "%~dp0"
chcp 65001 >nul
set "LFS_DIR=D:\LFS"
if exist lokalno-lfs-mapa.txt set /p LFS_DIR=<lokalno-lfs-mapa.txt
where node >nul 2>nul || (echo Node.js nije instaliran & pause & exit /b 1)
if not exist node_modules call npm install
tasklist /fi "imagename eq LFS.exe" | "%SystemRoot%\System32\find.exe" /i "LFS.exe" >nul
if errorlevel 1 (
  start "" /d "%LFS_DIR%" "%LFS_DIR%\LFS.exe" /insim=29999
  echo LFS se pokrece...
  timeout /t 15 >nul
)
start "Ogranicenje voznje" cmd /k node limiter.mjs --include-ai
start "Djed Mraz utrka - server" cmd /k node server.mjs --include-ai --no-handicap
timeout /t 3 >nul
start "" http://localhost:8080/operator.html
start "" http://localhost:8080/display.html
