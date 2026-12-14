# Voice Cloning Studio - Windows Uninstaller
$ErrorActionPreference = "SilentlyContinue"

Write-Host "Uninstalling Voice Cloning Studio..." -ForegroundColor Yellow

# 1. Remove Desktop Shortcut
$desktop = [System.Environment]::GetFolderPath([System.Environment+SpecialFolder]::Desktop)
$desktopShortcutPath = Join-Path $desktop "Voice Cloning Studio.lnk"
Remove-Item -Path $desktopShortcutPath -Force -ErrorAction SilentlyContinue

# 2. Remove Start Menu
$programs = [System.Environment]::GetFolderPath([System.Environment+SpecialFolder]::Programs)
$startMenuFolder = Join-Path $programs "Voice Cloning Studio"
Remove-Item -Path $startMenuFolder -Recurse -Force -ErrorAction SilentlyContinue

# 3. Remove Registry Entry
$regKey = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\VoiceCloningStudio"
Remove-Item -Path $regKey -Recurse -Force -ErrorAction SilentlyContinue

Write-Host "Voice Cloning Studio has been removed from Windows Desktop, Start Menu, and Installed Apps." -ForegroundColor Green
