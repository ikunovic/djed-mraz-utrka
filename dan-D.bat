@echo off
rem ============================================================
rem  DAN D: pokreni sve za "Utrku s Djedom Mrazom" jednim dvoklikom (ili sam pri prijavi u Windows, vidi autostart-ukljuci.bat).
rem  1) LFS s InSimom (port 29999)   2) ogranicenje voznje   3) aplikacija (spaja se na web operatera)
rem  4) TV prikaz preko cijelog ekrana + lokalni operater
rem  Ograničenje i aplikacija se sami ponovno pokrenu ako se sruše (petlja u svom prozoru).
rem  "dan-D.bat /auto" = pokrenut iz autostarta: pričeka mrežu i Windows, na kraju ne čeka tipku.
rem ============================================================
cd /d "%~dp0"
chcp 65001 >nul
set "AUTO="
if /i "%~1"=="/auto" set "AUTO=1"
set "LFS_DIR=D:\LFS"
if exist lokalno-lfs-mapa.txt set /p LFS_DIR=<lokalno-lfs-mapa.txt

if defined AUTO (
  echo Autostart: cekam 30 s da se Windows i mreza dignu...
  timeout /t 30 >nul
)

where node >nul 2>nul || (echo Node.js nije instaliran. Preuzmi LTS s https://nodejs.org & pause & exit /b 1)
if not exist node_modules (echo Instaliram pakete... & call npm install)

rem --- ako aplikacija vec radi (npr. drugi dvoklik), ne pokreci je dvaput ---
tasklist /v /fi "imagename eq cmd.exe" | "%SystemRoot%\System32\find.exe" /i "Djed Mraz utrka - server" >nul
if not errorlevel 1 (
  echo Aplikacija vec radi ^(prozor "Djed Mraz utrka - server"^). Otvaram samo stranice.
  goto stranice
)

rem --- 1) LFS (ako vec ne radi) ---
tasklist /fi "imagename eq LFS.exe" | "%SystemRoot%\System32\find.exe" /i "LFS.exe" >nul
if errorlevel 1 (
  if exist "%LFS_DIR%\LFS.exe" (
    echo Pokrecem LFS s InSimom na portu 29999...
    start "" /d "%LFS_DIR%" "%LFS_DIR%\LFS.exe" /insim=29999
    timeout /t 15 >nul
  ) else (
    echo Nisam nasao LFS u "%LFS_DIR%". Upisi pravu mapu u lokalno-lfs-mapa.txt ili pokreni LFS rucno.
  )
) else (
  echo LFS vec radi. Ako je pokrenut bez /insim=29999, u LFS chatu upisi:  /insim 29999
)

rem --- 2) ogranicenje voznje i 3) aplikacija: svaka u svom prozoru, ako stane sama se ponovno pokrene ---
start "Ogranicenje voznje" cmd /k "for /l %%i in () do (node limiter.mjs & echo Ogranicenje je stalo, ponovno za 5 s... & timeout /t 5 >nul)"
start "Djed Mraz utrka - server" cmd /k "for /l %%i in () do (node server.mjs --no-handicap & echo Aplikacija je stala, ponovno za 5 s... & timeout /t 5 >nul)"
timeout /t 4 >nul

:stranice
rem --- 4) TV prikaz (Edge kiosk = cijeli ekran, izlaz Alt+F4) i operater ---
where msedge >nul 2>nul && (start "" msedge --kiosk http://localhost:8080/display.html --edge-kiosk-type=fullscreen --new-window) || (start "" http://localhost:8080/display.html)
start "" http://localhost:8080/operator.html
echo.
echo Sve pokrenuto. Upravljanje: web operater na mobitelu (START sam pripremi LFS), ili lokalno http://localhost:8080/operator.html
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do echo    IP ovog laptopa: %%a
echo Za kraj zatvori prozore "Ogranicenje voznje" i "Djed Mraz utrka - server".
if not defined AUTO pause
