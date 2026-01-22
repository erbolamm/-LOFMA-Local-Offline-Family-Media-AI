@echo off
set "SHORTCUT_PATH=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Start_AI_Docker.lnk"
set "TARGET=%~dp0run_all.bat"
set "ICON=%SystemRoot%\System32\shell32.dll,137"

echo Creando acceso directo en el Inicio de Windows...
echo Destino: %SHORTCUT_PATH%

powershell -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('%SHORTCUT_PATH%'); $s.TargetPath = '%TARGET%'; $s.WindowStyle = 7; $s.IconLocation = '%ICON%'; $s.Save()"

echo.
echo [OK] Hecho. Ahora la IA arrancara sola (minimizada) cuando enciendas el PC.
pause
