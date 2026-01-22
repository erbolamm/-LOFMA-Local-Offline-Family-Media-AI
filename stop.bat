@echo off
echo Deteniendo servicios de IA...
echo Matando Ollama...
taskkill /F /IM "ollama.exe" /T >nul 2>&1
taskkill /F /IM "ollama app.exe" /T >nul 2>&1

echo Deteniendo servidor Web (Python)...
taskkill /F /IM "python.exe" /T >nul 2>&1

echo.
echo [OK] Todo detenido. Tu memoria RAM esta libre de nuevo.
