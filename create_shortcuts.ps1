$wsh = New-Object -ComObject WScript.Shell
$desktop = [System.Environment]::GetFolderPath([System.Environment+SpecialFolder]::Desktop)
$shortcutPath = Join-Path $desktop "Voice Cloning Studio.lnk"
$shortcut = $wsh.CreateShortcut($shortcutPath)
$shortcut.TargetPath = "E:\VoiceOver\Voice_Cloning_Studio.vbs"
$shortcut.WorkingDirectory = "E:\VoiceOver"
$shortcut.Description = "Voice Cloning Studio Desktop App"
$shortcut.Save()

Write-Host "Updated Desktop shortcut: $shortcutPath"
