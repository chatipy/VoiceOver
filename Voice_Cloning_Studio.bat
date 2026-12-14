@echo off
title Starting Voice Cloning Studio Desktop App...
cd /d "%~dp0"

:: Start desktop app silently
start "" pythonw desktop_app.py
exit
