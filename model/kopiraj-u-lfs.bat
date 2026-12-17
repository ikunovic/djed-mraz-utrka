@echo off
rem Kopira OBJ datoteke saonica u LFS mapu data\obj. Dvaput klikni; ako LFS nije u C:\LFS, upiši putanju.
set "LFS=C:\LFS"
if not exist "%LFS%\data" (set /p LFS=Putanja do LFS mape ^(gdje je LFS.exe^): )
if not exist "%LFS%\data" (echo Nema mape data u "%LFS%". & pause & exit /b 1)
if not exist "%LFS%\data\obj" mkdir "%LFS%\data\obj"
copy /Y "%~dp0lfs\sleigh.obj" "%LFS%\data\obj\" >nul
copy /Y "%~dp0lfs\sleigh_phys.obj" "%LFS%\data\obj\" >nul
copy /Y "%~dp0lfs\sleigh_shadow.obj" "%LFS%\data\obj\" >nul
echo Kopirano u %LFS%\data\obj:  sleigh.obj, sleigh_phys.obj, sleigh_shadow.obj
echo Sada u LFS-u: Editor ^> Modeller ^(tipka E^) ^> OBJ ^> odaberi datoteku.
pause
