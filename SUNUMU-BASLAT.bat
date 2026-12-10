@echo off
chcp 65001 >nul
title Santa Claus Problem - Sunum
cd /d "%~dp0"
echo.
echo  Santa Claus Problem - Sunum baslatiliyor...
echo  (Bu pencereyi sunum bitene kadar KAPATMAYIN.)
echo.
if not exist node_modules (
  echo  Ilk calistirma: paketler kuruluyor...
  call npm install
)
if not exist dist\index.html (
  echo  Sunum derleniyor...
  call npm run build
)
start "" cmd /c "timeout /t 3 >nul & start "" http://localhost:4173"
call npx vite preview --port 4173 --strictPort
