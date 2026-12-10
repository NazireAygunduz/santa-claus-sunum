@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo  Sunum yeniden derleniyor (kodda degisiklik yaptiysaniz)...
call npm run build
echo  Tamam. Simdi SUNUMU-BASLAT.bat ile acabilirsiniz.
pause
