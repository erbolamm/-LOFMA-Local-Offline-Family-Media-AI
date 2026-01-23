@echo off
setlocal enabledelayedexpansion

:: =========================================================================
:: LOFMA - Local Offline Family Media AI
:: SCRIPT DE INICIO CENTRALIZADO
:: =========================================================================

cd /d "%~dp0"

echo [1/3] Limpiando procesos previos...
taskkill /F /FI "WINDOWTITLE eq LOFMA Dashboard*" >nul 2>&1

echo [2/3] Iniciando Servidor LOFMA (Solo Dashboard)...
start "LOFMA Dashboard" /min venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000

echo [3/3] Abriendo Interfaz Grafica...
echo Esperando a que el servidor este listo...
timeout /t 3 >nul

:: Abrir el navegador por defecto en la URL local
start http://localhost:8000

echo.
echo =========================================================================
echo [OK] El sistema esta listo. 
echo Controlalo todo desde el navegador que se acaba de abrir.
echo =========================================================================
timeout /t 5
exit
