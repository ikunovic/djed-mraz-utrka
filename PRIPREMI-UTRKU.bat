@echo off
rem Priprema LFS-a za utrku: Single Player, Blackwood, ciljna linija, AI Mraz/Grinch/Nikola, KRENI.
rem LFS mora raditi s InSimom (TEST.bat ili dan-D.bat ga tako pokrecu).
cd /d "%~dp0"
chcp 65001 >nul
where node >nul 2>nul || (echo Node.js nije instaliran & pause & exit /b 1)
node tools\ai-imena.mjs --provjeri >nul 2>nul
if errorlevel 2 (
  echo LFS jos ne poznaje AI vozace Mraz, Grinch i Nikola.
  echo Zatvori LFS, pa pokreni:  node tools\ai-imena.mjs   i onda ponovo LFS i ovu datoteku.
  pause & exit /b 1
)
node tools\pripremi-utrku.mjs %*
pause
