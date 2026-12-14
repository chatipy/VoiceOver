# VoiceOver — Voice Cloning Studio

Local AI voiceover and neural voice cloning studio with a web UI (`studio_app.py`) and native Windows desktop application (`VoiceCloningStudio.exe`).

## Download Desktop App (Windows)

Download the latest `VoiceCloningStudio.exe` from the **[GitHub Releases](https://github.com/chatipy/VoiceOver/releases/latest)** page.

### Quick Start

1. Clone this repository and install Python dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
2. Place `VoiceCloningStudio.exe` in the repository root folder (alongside `studio_app.py`), or run the Windows shortcut installer:
   ```powershell
   .\Install_Voice_Cloning_Studio.bat
   ```
3. Double-click `VoiceCloningStudio.exe` — it silently starts the local backend on `http://localhost:7860/` and opens a dedicated desktop app window.

## Building & Publishing a New Release

Pushing a version tag automatically builds `VoiceCloningStudio.exe` on Windows via GitHub Actions and publishes it to GitHub Releases:

```powershell
git tag v2.1.1
git push origin v2.1.1
```

You can also trigger a build manually from the **Actions → Build & Release Windows Desktop App** tab.
