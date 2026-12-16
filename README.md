# Voice Clone Studio

Open-source **Direct Text-to-Speech (TTS)** and **Adaptive Voice Cloning Studio** built with Node.js, Express, TypeScript, and FFmpeg broadcast mastering (`-14 LUFS`, 48kHz WAV & 192kbps MP3). Runs cleanly in any browser and installs as a standalone **Desktop App** (PWA) with **zero API keys or secrets required**.

## Features

- **Direct Text-to-Speech (TTS):** 23 curated male & female neural personas across US, UK, Australian, South Asian, and Bengali voices.
- **Adaptive Voice Cloning Calibration:** Upload a reference WAV/MP3 sample to extract fundamental frequency (`F0`), calibrate vocal pitch register, and lock target gender & accent.
- **Legato Cadence Sculpting:** Smooth breath-arc segmentation with configurable speaking pace, pitch glide, breath pauses, and Smart Breath-Arc Caching.
- **Studio Condenser Mastering:** Multi-stage FFmpeg mastering chain (75Hz high-pass, chest warmth EQ, presence, de-esser, optical compression, EBU R128 `-14 LUFS`) with WAV & 192kbps MP3 exports.
- **Desktop App Support:** Installable directly as a standalone desktop window from Chromium-based browsers (Chrome / Edge / Brave) via the built-in Web App Manifest (`manifest.json`), or run locally as a self-hosted desktop server.

## Quick Start (Web & Desktop)

### Prerequisites

- **Node.js 22+**
- **FFmpeg** available on your system `PATH`

### Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. Click **Install Desktop App** (or the browser address bar install icon) to launch Voice Clone Studio in its own dedicated desktop window.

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
