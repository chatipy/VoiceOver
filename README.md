# Voice Clone Studio

Open-source **Direct Text-to-Speech (TTS)** and **Adaptive Voice Cloning Studio** available across **Web**, **Windows Desktop (`.exe`)**, and **Android Mobile (`.apk`)** — with **zero API keys or secrets required**.

## Downloads (GitHub Releases)

Every tagged release automatically builds and publishes ready-to-install binaries on the **GitHub Releases** page:

### Windows Desktop App (`.exe`)
- **`VoiceCloneStudio-Setup-<version>.exe`** — Standard Windows installer with Desktop & Start Menu shortcuts and uninstaller (includes bundled Node runtime & FFmpeg — no extra installs required).
- **`VoiceCloneStudio-Portable-<version>.exe`** — Single-file portable Windows app you can run immediately without installing.

### Android Phone App (`.apk`)
- **`VoiceCloneStudio-Android-<version>.apk`** — Native Android app (Android 7.0+ / API 24+) with all 23 voice personas, cadence & pitch controls, reference audio `F0` pitch calibration, on-device WAV synthesis, built-in player, and one-tap Save/Share.
- **How to install on Android:** Download `VoiceCloneStudio-Android-<version>.apk` from **Releases** onto your phone, tap the `.apk` file, and allow "Install unknown apps" when prompted.

### Verification
- **`SHA256SUMS.txt`** — SHA-256 checksums for every `.exe` and `.apk` release file.

## Publishing a New Release on GitHub

Push a version tag to build and publish the Windows `.exe` files and Android `.apk` together on GitHub Releases:

```bash
git tag v2.2.0
git push origin v2.2.0
```

You can also trigger a build manually from **Actions → Build & Release Desktop (.exe) & Android (.apk) → Run workflow**.

## Features

- **Direct Text-to-Speech (TTS):** 23 curated male & female personas across US, UK, Australian, South Asian, and Bengali voices.
- **Adaptive Voice Cloning Calibration:** Load a reference WAV/MP3 sample to extract fundamental frequency (`F0`), calibrate vocal pitch register, and lock target gender & accent.
- **Legato Cadence Sculpting:** Smooth phrasing with configurable speaking pace, pitch offset, and cadence profiles (`Podcast Legato`, `General American`, `Intimate Storyteller`, `Conversational`, `Engaging Documentary`).
- **Studio Mastering & Export:** Broadcast FFmpeg mastering (`-14 LUFS`, 48kHz WAV & 192kbps MP3) on Web & Desktop, and direct WAV synthesis & sharing on Android.

## Local Development

### Web App (Node.js 22+ & FFmpeg)

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Windows Desktop `.exe` (Local Build)

```bash
npm install
npm run build
npm install --no-save electron electron-builder ffmpeg-static
node -e "const fs=require('fs'),p=require('ffmpeg-static'); fs.mkdirSync('desktop/bin',{recursive:true}); fs.copyFileSync(p,'desktop/bin/ffmpeg.exe')"
npx electron-builder --config desktop/electron-builder.json --win nsis portable --publish never
```

### Android `.apk` (Local Build — JDK 17 & Android SDK 35)

```bash
cd android
gradle assembleDebug
```

The installable APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.

## Configuration

Copy `.env.example` to `.env` if you wish to customize optional web server settings:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3000` | Port the studio server listens on |
| `ALLOWED_ORIGIN` | *(empty — same-origin only)* | Optional cross-origin URL allowed to call the API |

No API keys or private credentials are required on Web, Desktop, or Android.

## Security & Open Source

- Licensed under the [MIT License](./LICENSE).
- See [SECURITY.md](./SECURITY.md) for security practices and reporting.
- See [CONTRIBUTING.md](./CONTRIBUTING.md) to contribute.
