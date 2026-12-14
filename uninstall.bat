@echo off
title Uninstalling Voice Cloning Studio...
cd /d "%~dp0"

powershell -NoProfile -ExecutionPolicy Bypass -File "uninstaller.ps1"

echo.
echo Press any key to exit uninstaller...
pause >nul
