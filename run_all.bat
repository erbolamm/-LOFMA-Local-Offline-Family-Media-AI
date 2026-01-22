@echo off
cd /d "%~dp0"
echo ========================================
echo   AI CONTROL CENTER PRO - STARTUP
echo ========================================
echo.
echo [MODO PASIVO] Iniciando solo el Servidor de Control...
echo (Ollama y Docker se activaran desde la UI si es necesario)
echo.

:: Asegurarse de que el puerto 8000 esté libre
taskkill /F /FI "WINDOWTITLE eq AI Control Server*" >nul 2>&1

:: Iniciar el servidor FastAPI
echo Servidor escuchando en: http://0.0.0.0:8000
start "AI Control Server" venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000

echo.
echo Centro de Control listo. Puedes cerrar esta ventana.
timeout /t 3 >nul
exit
