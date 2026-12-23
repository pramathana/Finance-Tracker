@echo off
cd /d "%~dp0"
title Finance Tracker
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js belum terpasang. Unduh di https://nodejs.org lalu buka file ini lagi.
  pause
  exit /b 1
)
curl -s -o nul http://localhost:5860 && (
  start "" http://localhost:5860
  exit /b 0
)
if not exist node_modules\vite (
  echo Memasang komponen, hanya sekali...
  call npm install || (pause & exit /b 1)
)
if not exist dist\index.html (
  call npm run build || (pause & exit /b 1)
)
echo Finance Tracker berjalan di http://localhost:5860
echo Biarkan jendela ini terbuka selama dipakai. Tutup jendela ini untuk berhenti.
node node_modules\vite\bin\vite.js preview --open
pause
