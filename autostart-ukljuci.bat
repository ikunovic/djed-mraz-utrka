@echo off
rem Ukljuci autostart: pri svakoj prijavi u Windows pokrene se dan-D.bat (LFS, ograničenje, aplikacija, TV).
rem Iskljucivanje: autostart-iskljuci.bat. Windows se i dalje mora prijaviti korisnikom (autostart radi pri prijavi).
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Startup')+'\Djed Mraz utrka.lnk'); $s.TargetPath='%~dp0dan-D.bat'; $s.Arguments='/auto'; $s.WorkingDirectory='%~dp0'; $s.WindowStyle=7; $s.Save(); Write-Host ('Autostart UKLJUCEN: '+$s.FullName)"
pause
