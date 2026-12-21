@echo off
cd /d "%~dp0"
py -3 "%~dp0sync-server\server.py"
if errorlevel 1 (
    echo.
    echo Nao foi possivel iniciar. Verifique se o Python 3 esta instalado.
    pause
)
