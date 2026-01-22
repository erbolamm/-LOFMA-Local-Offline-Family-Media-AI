@echo off
set "SHORTCUT_PATH=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Start_AI_Docker.lnk"

if exist "%SHORTCUT_PATH%" (
    del "%SHORTCUT_PATH%"
    echo.
    echo [OK] Se ha eliminado el inicio automatico.
    echo La IA ya NO arrancara sola cuando enciendas el PC.
) else (
    echo.
    echo No se encontro el archivo de inicio. Ya estaba desactivado.
)

pause
