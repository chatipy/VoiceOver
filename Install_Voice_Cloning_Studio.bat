@echo off
title Installing Voice Cloning Studio...
cd /d "%~dp0"

powershell -NoProfile -ExecutionPolicy Bypass -File "installer.ps1"

echo.
echo Press any key to exit installer...
pause >nul
