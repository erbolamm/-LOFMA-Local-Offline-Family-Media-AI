@echo off
set "SHORTCUT_PATH=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\LOFMA_Dashboard.lnk"
set "TARGET=%~dp0start_dashboard.bat"
set "ICON=%SystemRoot%\System32\shell32.dll,243"

echo Instalando LOFMA Dashboard en el inicio de Windows...
echo Destino: %SHORTCUT_PATH%

powershell -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('%SHORTCUT_PATH%'); $s.TargetPath = '%TARGET%'; $s.WorkingDirectory = '%~dp0'; $s.WindowStyle = 7; $s.IconLocation = '%ICON%'; $s.Save()"

echo.
echo [OK] Hecho. Ahora el Dashboard se abrira solo al encender el PC.
echo.
pause
