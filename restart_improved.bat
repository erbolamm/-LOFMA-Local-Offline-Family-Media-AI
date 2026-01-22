@echo off
echo ========================================
echo   REINICIANDO SERVIDOR CON MEJORAS
echo ========================================
echo.

echo [1/3] Deteniendo servicios actuales...
call stop.bat
timeout /t 2 /nobreak >nul

echo.
echo [2/3] Instalando dependencias actualizadas...
venv\Scripts\python.exe -m pip install -r requirements.txt --quiet

echo.
echo [3/3] Iniciando servidor mejorado...
start "AI Control Server" venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000

echo.
echo ========================================
echo   SERVIDOR INICIADO CON EXITO
echo ========================================
echo.
echo Accede desde:
echo   - Local: http://localhost:8000
echo   - Red:   http://192.168.1.58:8000
echo.
echo Mejoras implementadas:
echo   [✓] Cursor del lado del cliente
echo   [✓] Captura en thread separado
echo   [✓] Buffer de frames optimizado
echo   [✓] Mejor compresion JPEG
echo.
echo Presiona cualquier tecla para ver los logs...
pause >nul

echo.
echo Mostrando logs del servidor...
echo (Presiona Ctrl+C para salir)
echo.
timeout /t 2 /nobreak >nul
