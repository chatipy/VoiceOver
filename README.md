# Voice Clone Studio

Open-source **Direct Text-to-Speech (TTS)** and **Adaptive Voice Cloning Studio** available as both a **Web App** and a standalone, installable **Windows Desktop App (`.exe`)** — with **zero API keys or secrets required**.

## Download Windows Desktop App (`.exe`)

Pre-built Windows executables are published automatically to the **GitHub Releases** page (and attached as downloadable workflow artifacts on every build):

- **`VoiceCloneStudio-Setup-<version>.exe`** — Standard Windows installer with Desktop & Start Menu shortcuts and uninstaller (includes bundled Node runtime & FFmpeg — no extra installs required).
- **`VoiceCloneStudio-Portable-<version>.exe`** — Single-file portable Windows app you can run immediately without installing.
- **`SHA256SUMS.txt`** — SHA-256 verification checksums for every `.exe` release.

### Publishing a New `.exe` Release on GitHub

Push a version tag to build and attach both Windows `.exe` files to GitHub Releases automatically:

```bash
git tag v2.2.0
git push origin v2.2.0
```

You can also trigger a release manually from the **Actions → Build & Release Windows Desktop App (.exe) → Run workflow** button on GitHub.

### Building the Windows `.exe` Locally

```bash
npm install
npm run build
npm install --no-save electron electron-builder ffmpeg-static
node -e "const fs=require('fs'),p=require('ffmpeg-static'); fs.mkdirSync('desktop/bin',{recursive:true}); fs.copyFileSync(p,'desktop/bin/ffmpeg.exe')"
npx electron-builder --config desktop/electron-builder.json --win nsis portable --publish never
```

Compiled `.exe` files are written to `release/`.

## Features

- **Direct Text-to-Speech (TTS):** 23 curated male & female neural personas across US, UK, Australian, South Asian, and Bengali voices.
- **Adaptive Voice Cloning Calibration:** Upload a reference WAV/MP3 sample to extract fundamental frequency (`F0`), calibrate vocal pitch register, and lock target gender & accent.
- **Legato Cadence Sculpting:** Smooth breath-arc segmentation with configurable speaking pace, pitch glide, breath pauses, and Smart Breath-Arc Caching.
- **Studio Condenser Mastering:** Multi-stage FFmpeg mastering chain (75Hz high-pass, chest warmth EQ, presence, de-esser, optical compression, EBU R128 `-14 LUFS`) with WAV & 192kbps MP3 exports.

## Quick Start (Web App)

### Prerequisites

- **Node.js 22+**
- **FFmpeg** available on your system `PATH`

### Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Build

```bash
npm run build
npm start
```

## Configuration

Copy `.env.example` to `.env` if you wish to customize optional settings:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `3000` | Port the studio server listens on |
| `ALLOWED_ORIGIN` | *(empty — same-origin only)* | Optional cross-origin URL allowed to call the API |

No API keys or private credentials are required.

## Security & Open Source

- Licensed under the [MIT License](./LICENSE).
- See [SECURITY.md](./SECURITY.md) for security practices and reporting.
- See [CONTRIBUTING.md](./CONTRIBUTING.md) to contribute.
