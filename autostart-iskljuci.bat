@echo off
rem Iskljuci autostart Djed Mraz utrke (makne precac iz mape Startup). Ništa drugo ne dira.
powershell -NoProfile -Command "$f=[Environment]::GetFolderPath('Startup')+'\Djed Mraz utrka.lnk'; if (Test-Path $f) { Remove-Item $f; Write-Host 'Autostart ISKLJUCEN.' } else { Write-Host 'Autostart nije bio ukljucen.' }"
pause
