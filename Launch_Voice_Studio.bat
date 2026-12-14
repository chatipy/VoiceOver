@echo off
title Voice Cloning Studio Launcher
cd /d "%~dp0"

echo ===================================================
echo     Launching Voice Cloning Studio (Port 7860)
echo ===================================================
echo.

:: Check if server is already responding
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:7860/' -UseBasicParsing -TimeoutSec 2; exit 0 } catch { exit 1 }" >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo Voice Cloning Studio is already running!
    goto OPEN_BROWSER
)

echo Starting Voice Cloning Studio in the background...
start "" /B python studio_app.py

echo Waiting for server to initialize...
:WAIT_LOOP
powershell -NoProfile -Command "Start-Sleep -Milliseconds 800; try { $r = Invoke-WebRequest -Uri 'http://localhost:7860/' -UseBasicParsing -TimeoutSec 1; exit 0 } catch { exit 1 }" >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    goto WAIT_LOOP
)

:OPEN_BROWSER
echo Server is ready! Opening interface in browser...
start http://localhost:7860/
echo Done! You can close this window.
timeout /t 3 >nul
exit
