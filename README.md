# Voice Clone Studio

Web-based Direct Text-to-Speech (TTS) & Adaptive Voice Cloning Studio running on Node.js + Express + TypeScript with curated male & female neural personas, legato cadence sculpting, real-time SSE progress streaming, and FFmpeg EBU R128 (-14 LUFS) broadcast studio mastering.

## Running Locally

```bash
npm install
npm run dev
```

The server listens on `http://0.0.0.0:3000`.

## Build & Production

```bash
npm run build
npm start
```

## Notes on Migration

- Migrated from the original Python FastAPI (`studio_app.py`) application to Node.js 22 + Express (`server.ts`) on port `3000`.
- Direct TTS and Adaptive Voice Cloning synthesize speech using Microsoft Edge Neural TTS (`msedge-tts`) with FFmpeg broadcast mastering (`48kHz` WAV & `192kbps` MP3).
- Reference audio pitch analysis (`F0` median estimation) runs natively in Node.js over decoded PCM WAV audio.
- Local PyTorch-only weights (`OpenVoice V2`, `OmniVoice 600M` diffusion, and local `faster-whisper`) are not bundled in the Node.js runtime.
