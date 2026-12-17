@echo off
rem ============================================================
rem  DAN D (Ericsson 19.12.): pokreni sve za "Utrku s Djedom Mrazom" jednim dvoklikom.
rem  1) LFS s otvorenim InSimom (port 29999)   2) ograničenje vožnje   3) aplikacija
rem  4) TV prikaz preko cijelog ekrana + operater
rem  Admin lozinka LFS hosta: upiši je u datoteku lokalno-admin.txt (jedan redak, NE ide u git).
rem ============================================================
cd /d "%~dp0"
chcp 65001 >nul
set "LFS_DIR=D:\LFS"
if exist lokalno-lfs-mapa.txt set /p LFS_DIR=<lokalno-lfs-mapa.txt
set "LFS_ADMIN="
if exist lokalno-admin.txt set /p LFS_ADMIN=<lokalno-admin.txt

where node >nul 2>nul || (echo Node.js nije instaliran. Preuzmi LTS s https://nodejs.org & pause & exit /b 1)
if not exist node_modules (echo Instaliram pakete... & call npm install)

rem --- 1) LFS (ako već ne radi) ---
tasklist /fi "imagename eq LFS.exe" | "%SystemRoot%\System32\find.exe" /i "LFS.exe" >nul
if errorlevel 1 (
  if exist "%LFS_DIR%\LFS.exe" (
    echo Pokrecem LFS s InSimom na portu 29999...
    start "" /d "%LFS_DIR%" "%LFS_DIR%\LFS.exe" /insim=29999
    echo U LFS-u: Multiplayer, Start new host  (ili Single player za probu^). Pricekaj 15 s...
    timeout /t 15 >nul
  ) else (
    echo Nisam nasao LFS u "%LFS_DIR%". Upisi pravu mapu u lokalno-lfs-mapa.txt ili pokreni LFS rucno.
  )
) else (
  echo LFS vec radi. Ako je pokrenut bez /insim=29999, u LFS chatu upisi:  /insim 29999
)

rem --- 2) ograničenje vožnje i 3) aplikacija, svaka u svom prozoru ---
start "Ogranicenje voznje" cmd /k node limiter.mjs
start "Djed Mraz utrka - server" cmd /k node server.mjs --no-handicap
timeout /t 3 >nul

rem --- 4) TV prikaz (Edge kiosk = cijeli ekran, izlaz Alt+F4) i operater ---
where msedge >nul 2>nul && (start "" msedge --kiosk http://localhost:8080/display.html --edge-kiosk-type=fullscreen --new-window) || (start "" http://localhost:8080/display.html)
start "" http://localhost:8080/operator.html
echo.
echo Sve pokrenuto. Operater na tabletu (isti Wi-Fi):  http://IP-OVOG-LAPTOPA:8080/operator.html
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do echo    IP: %%a
echo Za kraj zatvori prozore "Ogranicenje voznje" i "Djed Mraz utrka - server".
pause
