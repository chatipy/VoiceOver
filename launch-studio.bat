@echo off
title Voice Cloning Studio Workstation
cd /d "E:\VoiceOver"

:: Check if port 7860 is already active
netstat -ano | findstr ":7860" | findstr "LISTENING" >nul
if %errorlevel% neq 0 (
    start "" "C:\Users\ACER\AppData\Local\Programs\Python\Python314\pythonw.exe" "E:\VoiceOver\studio_app.py"
    timeout /t 2 /nobreak >nul
)

:: Launch Dedicated Desktop App Window via Edge App Mode
start "" msedge.exe --app="http://localhost:7860/" --app-id="voice-cloning-studio" --window-size=1360,880
exit
