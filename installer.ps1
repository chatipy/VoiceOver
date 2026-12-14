# Voice Cloning Studio - Windows Native Application Installer
$ErrorActionPreference = "Stop"

$workspaceDir = "E:\VoiceOver"
$exePath = Join-Path $workspaceDir "VoiceCloningStudio.exe"
$vbsPath = Join-Path $workspaceDir "launch-studio.vbs"
$wscriptExe = Join-Path $env:SystemRoot "System32\wscript.exe"
$iconPath = Join-Path $workspaceDir "app_icon.ico"
$uninstallBat = Join-Path $workspaceDir "uninstall.bat"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "     Installing Voice Cloning Studio for Windows          " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Unblock all workspace binaries and scripts from SmartScreen
Unblock-File -Path "$workspaceDir\*.exe" -ErrorAction SilentlyContinue
Unblock-File -Path "$workspaceDir\*.vbs" -ErrorAction SilentlyContinue
Unblock-File -Path "$workspaceDir\*.bat" -ErrorAction SilentlyContinue

$wsh = New-Object -ComObject WScript.Shell

# 2. Desktop Shortcut (Runs via trusted Microsoft wscript.exe with app icon)
$desktop = [System.Environment]::GetFolderPath([System.Environment+SpecialFolder]::Desktop)
$desktopShortcutPath = Join-Path $desktop "Voice Cloning Studio.lnk"
$desktopShortcut = $wsh.CreateShortcut($desktopShortcutPath)
$desktopShortcut.TargetPath = $wscriptExe
$desktopShortcut.Arguments = "`"$vbsPath`""
$desktopShortcut.WorkingDirectory = $workspaceDir
$desktopShortcut.IconLocation = "$iconPath,0"
$desktopShortcut.Description = "Voice Cloning Studio - AI Voice Cloning & Direct TTS"
$desktopShortcut.Save()
Write-Host "[OK] Desktop shortcut created: $desktopShortcutPath" -ForegroundColor Green

# 3. Start Menu Shortcut
$programs = [System.Environment]::GetFolderPath([System.Environment+SpecialFolder]::Programs)
$startMenuFolder = Join-Path $programs "Voice Cloning Studio"
if (-not (Test-Path $startMenuFolder)) {
    New-Item -ItemType Directory -Path $startMenuFolder -Force | Out-Null
}
$startMenuShortcutPath = Join-Path $startMenuFolder "Voice Cloning Studio.lnk"
$startShortcut = $wsh.CreateShortcut($startMenuShortcutPath)
$startShortcut.TargetPath = $wscriptExe
$startShortcut.Arguments = "`"$vbsPath`""
$startShortcut.WorkingDirectory = $workspaceDir
$startShortcut.IconLocation = "$iconPath,0"
$startShortcut.Description = "Voice Cloning Studio - AI Voice Cloning & Direct TTS"
$startShortcut.Save()
Write-Host "[OK] Start Menu shortcut created: $startMenuShortcutPath" -ForegroundColor Green

# 4. Windows Add/Remove Programs Registry Entry
$regKey = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\VoiceCloningStudio"
if (-not (Test-Path $regKey)) {
    New-Item -Path $regKey -Force | Out-Null
}
Set-ItemProperty -Path $regKey -Name "DisplayName" -Value "Voice Cloning Studio"
Set-ItemProperty -Path $regKey -Name "DisplayVersion" -Value "2.1.0"
Set-ItemProperty -Path $regKey -Name "Publisher" -Value "VoiceOver Studio"
Set-ItemProperty -Path $regKey -Name "DisplayIcon" -Value "$iconPath,0"
Set-ItemProperty -Path $regKey -Name "InstallLocation" -Value $workspaceDir
Set-ItemProperty -Path $regKey -Name "UninstallString" -Value "`"$uninstallBat`""
Set-ItemProperty -Path $regKey -Name "NoModify" -Value 1 -Type DWord
Set-ItemProperty -Path $regKey -Name "NoRepair" -Value 1 -Type DWord
Write-Host "[OK] Registered in Windows Installed Apps (Settings / Control Panel)" -ForegroundColor Green

Write-Host "`nInstallation Complete! You can now launch Voice Cloning Studio from your Desktop or Start Menu with zero SmartScreen prompts." -ForegroundColor Yellow
