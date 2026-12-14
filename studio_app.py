#!/usr/bin/env python3
"""
================================================================================
Voice Clone Studio - Web Interface with Dual Modes:
1. Voice Cloning Studio (Pitch & Timbre Adaptive Matching)
2. Direct Text-to-Speech (TTS) Studio (Gender & Curated Voice Personas)
================================================================================
Features:
- Dual studio mode switcher (Voice Cloning vs Direct TTS)
- Voice Gender selection: Male & Female
- Curated Voice Personas (Warm Storyteller, Deep Narrative, Engaging Explainer,
  Empathetic Companion, Expressive Storyteller, Crisp Professional, British, Australian)
- Real-time SSE progress streaming and stage logging
- In-browser HTML5 player with waveform feel ("use it on here")
- Direct WAV (Broadcast Master) & MP3 downloads
- Full Studio Condenser Mastering Chain (80Hz HPF + Warmth EQ + Presence + 3:1 Comp + Loudnorm)
================================================================================
"""

import os
import sys
import shutil
import re
import json
import time
import ssl
import uuid
import hashlib
import asyncio
import subprocess
from pathlib import Path
from typing import Dict, Any

# Keep TLS 1.3 ClientHello within VPN/WireGuard 1420B MTU on Python 3.14 / OpenSSL 3.5+
if getattr(ssl.create_default_context, "__name__", "") != "_mtu_safe_ssl_context":
    _orig_ssl_create_default_context = ssl.create_default_context

    def _mtu_safe_ssl_context(*args, **kwargs):
        ctx = _orig_ssl_create_default_context(*args, **kwargs)
        if hasattr(ctx, "set_ecdh_curve"):
            try:
                ctx.set_ecdh_curve("prime256v1")
            except Exception:
                pass
        return ctx

    ssl.create_default_context = _mtu_safe_ssl_context

# Prevent flashing terminal windows when running under pythonw.exe / GUI mode on Windows
if sys.platform == "win32":
    _NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)
    _orig_popen_init = subprocess.Popen.__init__

    def _no_window_popen_init(self, *args, **kwargs):
        flags = kwargs.get("creationflags", 0)
        if not (flags & (0x00000010 | 0x00000008 | _NO_WINDOW)):
            kwargs["creationflags"] = flags | _NO_WINDOW
        return _orig_popen_init(self, *args, **kwargs)

    if getattr(subprocess.Popen.__init__, "__name__", "") != "_no_window_popen_init":
        subprocess.Popen.__init__ = _no_window_popen_init

# Ensure cache isolation before ML imports
WORKSPACE_DIR = Path(__file__).resolve().parent
os.chdir(WORKSPACE_DIR)

# Safe logging when running windowless (e.g. via pythonw)
if sys.stdout is None:
    sys.stdout = open(WORKSPACE_DIR / "studio_app.log", "a", encoding="utf-8", buffering=1)
if sys.stderr is None:
    sys.stderr = open(WORKSPACE_DIR / "studio_app.log", "a", encoding="utf-8", buffering=1)
MODELS_CACHE_DIR = WORKSPACE_DIR / "models_cache"
MODELS_CACHE_DIR.mkdir(parents=True, exist_ok=True)

HF_CACHE_DIR = MODELS_CACHE_DIR / "huggingface"
TORCH_CACHE_DIR = MODELS_CACHE_DIR / "torch"
TMP_CACHE_DIR = MODELS_CACHE_DIR / "tmp"

HF_CACHE_DIR.mkdir(parents=True, exist_ok=True)
TORCH_CACHE_DIR.mkdir(parents=True, exist_ok=True)
TMP_CACHE_DIR.mkdir(parents=True, exist_ok=True)

os.environ["HF_HOME"] = str(HF_CACHE_DIR)
os.environ["HUGGINGFACE_HUB_CACHE"] = str(HF_CACHE_DIR)
os.environ["HF_HUB_DISABLE_XET"] = "1"
os.environ["HF_HUB_DOWNLOAD_TIMEOUT"] = "120"
os.environ["TORCH_HOME"] = str(TORCH_CACHE_DIR)
os.environ["TMPDIR"] = str(TMP_CACHE_DIR)
os.environ["TEMP"] = str(TMP_CACHE_DIR)
os.environ["TMP"] = str(TMP_CACHE_DIR)

# CPU Threading setup
try:
    import psutil
    PHYSICAL_CORES = psutil.cpu_count(logical=False) or os.cpu_count() or 4
except ImportError:
    PHYSICAL_CORES = os.cpu_count() or 4

os.environ["OMP_NUM_THREADS"] = str(PHYSICAL_CORES)
os.environ["MKL_NUM_THREADS"] = str(PHYSICAL_CORES)

import uvicorn
from fastapi import FastAPI, UploadFile, File, Form, Request, HTTPException
from fastapi.responses import HTMLResponse, FileResponse, StreamingResponse, JSONResponse, Response
from fastapi.middleware.cors import CORSMiddleware

# Import pipeline helpers from local_voice_cloner
from local_voice_cloner import (
    apply_intel_cpu_optimizations,
    check_ffmpeg_path,
    chunk_text_by_breath_groups,
    chunk_text_into_legato_arcs,
    stitch_legato_segments,
    apply_cadence_rate_offset,
    sculpt_legato_script,
    analyze_reference_voice,
    format_humanized_ssml,
    normalize_pitch_str,
    normalize_rate_str,
    combine_pitch_offsets,
    parse_uploaded_reference_transcript,
    apply_general_american_phonetics_and_prosody,
    guidance_to_openvoice_tau,
    _auto_transcribe_ref_faster_whisper,
    GENERAL_AMERICAN_CLONING_INSTRUCTION,
    synthesize_local_offline,
    generate_room_tone,
    compute_chunk_hash,
    get_audio_fingerprint,
    preprocess_reference_audio,
    prepare_omnivoice_reference,
    rate_str_to_omnivoice_speed,
    apply_neural_voice_clone,
    master_voiceover,
    is_omnivoice_local_ready,
    get_saved_hf_token,
    save_hf_token,
    VoiceClonePipeline,
    VOICE_PERSONAS,
    ACCENT_PRESETS,
    CADENCE_STYLES,
    CHUNK_CACHE_DIR,
    WORKSPACE_TEMP
)

# Apply optimizations
apply_intel_cpu_optimizations()

OUTPUTS_DIR = WORKSPACE_DIR / "studio_outputs"
OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)

UPLOADS_DIR = WORKSPACE_TEMP / "uploads"
UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="Voice Clone Studio")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def _warmup_audio_engines_background():
    def _bg():
        try:
            import librosa  # noqa: F401
            import numpy as np
            from local_voice_cloner import get_tone_converter
            y_dummy = np.sin(2 * np.pi * 160.0 * np.linspace(0, 0.5, 8000, dtype=np.float32))
            librosa.yin(y_dummy, fmin=70, fmax=330, sr=16000, frame_length=1024, hop_length=256)
            get_tone_converter()
        except Exception:
            pass
    import threading
    threading.Thread(target=_bg, daemon=True).start()

@app.get("/api/health")
async def health_check():
    return {"status": "ok", "app": "Voice Clone Studio", "port": 7860}

@app.post("/api/launch-desktop")
async def launch_desktop():
    try:
        python_exe = sys.executable
        pythonw = Path(python_exe).parent / "pythonw.exe"
        runner = str(pythonw) if pythonw.exists() else python_exe
        creationflags = 0x00000008 | 0x00000200 if sys.platform == "win32" else 0
        subprocess.Popen(
            [runner, str(WORKSPACE_DIR / "desktop_app.py")],
            cwd=str(WORKSPACE_DIR),
            creationflags=creationflags,
            close_fds=True
        )
        return {"status": "ok", "message": "Desktop application launched"}
    except Exception as e:
        return {"status": "error", "message": str(e)}

@app.get("/manifest.json")
async def get_manifest():
    return {
        "name": "Voice Cloning Studio",
        "short_name": "VoiceStudio",
        "start_url": "/",
        "display": "standalone",
        "background_color": "#0b0f19",
        "theme_color": "#6366f1",
        "icons": [
            {
                "src": "/app_icon.png",
                "sizes": "256x256",
                "type": "image/png"
            }
        ]
    }

@app.get("/app_icon.png")
async def get_icon():
    icon_path = WORKSPACE_DIR / "app_icon.png"
    if icon_path.exists():
        return FileResponse(icon_path, media_type="image/png")
    return Response(status_code=404)

@app.get("/favicon.ico")
async def get_favicon():
    ico_path = WORKSPACE_DIR / "app_icon.ico"
    if ico_path.exists():
        return FileResponse(ico_path, media_type="image/x-icon")
    return Response(status_code=404)

JOBS: Dict[str, Dict[str, Any]] = {}
ACTIVE_CLONER_INSTANCES: Dict[str, VoiceClonePipeline] = {}

HTML_TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Voice Clone Studio | Offline TTS & Voice Cloner</title>
    <link rel="manifest" href="/manifest.json">
    <link rel="icon" type="image/x-icon" href="/favicon.ico">
    <meta name="theme-color" content="#6366f1">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
    <style>
        :root {
            --bg-base: #0a0d14;
            --bg-surface: #121722;
            --bg-elevated: #1a2233;
            --bg-card: rgba(26, 34, 51, 0.75);
            --border: #242f45;
            --border-highlight: #3b4d70;
            --primary: #10b981;
            --primary-glow: rgba(16, 185, 129, 0.25);
            --accent: #06b6d4;
            --accent-glow: rgba(6, 182, 212, 0.25);
            --text-main: #f1f5f9;
            --text-muted: #94a3b8;
            --text-faint: #64748b;
            --danger: #ef4444;
            --warning: #f59e0b;
        }

        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }

        body {
            font-family: 'Plus Jakarta Sans', sans-serif;
            background: radial-gradient(circle at 10% 20%, #11192e 0%, var(--bg-base) 90%);
            color: var(--text-main);
            min-height: 100vh;
            padding: 24px;
        }

        .container {
            max-width: 1320px;
            margin: 0 auto;
        }

        header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding-bottom: 24px;
            border-bottom: 1px solid var(--border);
            margin-bottom: 24px;
        }

        .brand {
            display: flex;
            align-items: center;
            gap: 14px;
        }

        .brand-icon {
            width: 44px;
            height: 44px;
            border-radius: 12px;
            background: linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            box-shadow: 0 0 20px var(--primary-glow);
        }

        .brand-icon svg {
            width: 24px;
            height: 24px;
            fill: #fff;
        }

        .brand-title h1 {
            font-size: 22px;
            font-weight: 700;
            letter-spacing: -0.5px;
        }

        .brand-title p {
            font-size: 13px;
            color: var(--text-muted);
        }

        .badge-cluster {
            display: flex;
            gap: 8px;
        }

        .pill-badge {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            background: var(--bg-surface);
            border: 1px solid var(--border);
            padding: 6px 12px;
            border-radius: 999px;
            font-size: 12px;
            font-family: 'JetBrains Mono', monospace;
            color: var(--accent);
        }

        .pill-badge.dot::before {
            content: '';
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background: var(--primary);
            box-shadow: 0 0 8px var(--primary);
        }

        /* Mode Selector Switcher Tabs */
        .mode-switcher {
            display: flex;
            gap: 8px;
            background: var(--bg-surface);
            border: 1px solid var(--border);
            border-radius: 14px;
            padding: 6px;
            margin-bottom: 24px;
            width: fit-content;
        }

        .mode-tab {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 22px;
            border-radius: 10px;
            font-size: 14px;
            font-weight: 600;
            color: var(--text-muted);
            cursor: pointer;
            border: none;
            background: transparent;
            transition: all 0.2s;
        }

        .mode-tab:hover {
            color: var(--text-main);
        }

        .mode-tab.active {
            background: var(--bg-elevated);
            color: var(--text-main);
            border: 1px solid var(--border-highlight);
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
        }

        .mode-tab.active.clone {
            border-color: var(--primary);
            color: var(--primary);
        }

        .mode-tab.active.tts {
            border-color: var(--accent);
            color: var(--accent);
        }

        /* Main Studio Grid */
        .studio-grid {
            display: grid;
            grid-template-columns: 1fr 420px;
            gap: 24px;
        }

        @media (max-width: 1024px) {
            .studio-grid {
                grid-template-columns: 1fr;
            }
        }

        .card {
            background: var(--bg-card);
            backdrop-filter: blur(12px);
            border: 1px solid var(--border);
            border-radius: 16px;
            padding: 24px;
            margin-bottom: 24px;
            transition: border-color 0.2s;
        }

        .card:hover {
            border-color: var(--border-highlight);
        }

        .card-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 16px;
        }

        .card-title {
            font-size: 16px;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .text-header-actions {
            display: flex;
            gap: 8px;
        }

        .btn-ghost {
            background: transparent;
            border: 1px solid var(--border);
            color: var(--text-muted);
            padding: 6px 12px;
            border-radius: 8px;
            font-size: 12px;
            cursor: pointer;
            transition: all 0.2s;
        }

        .btn-ghost:hover {
            color: var(--text-main);
            border-color: var(--text-muted);
            background: var(--bg-elevated);
        }

        textarea {
            width: 100%;
            height: 200px;
            background: var(--bg-surface);
            border: 1px solid var(--border);
            border-radius: 12px;
            padding: 16px;
            color: var(--text-main);
            font-family: inherit;
            font-size: 14px;
            line-height: 1.6;
            resize: vertical;
            outline: none;
            transition: border-color 0.2s, box-shadow 0.2s;
        }

        textarea:focus {
            border-color: var(--primary);
            box-shadow: 0 0 0 3px var(--primary-glow);
        }

        .text-footer {
            display: flex;
            justify-content: space-between;
            margin-top: 8px;
            font-size: 12px;
            color: var(--text-faint);
            font-family: 'JetBrains Mono', monospace;
        }

        /* Voice Selection Controls */
        .gender-selector {
            display: flex;
            gap: 12px;
            margin-bottom: 18px;
        }

        .gender-btn {
            flex: 1;
            padding: 12px;
            background: var(--bg-surface);
            border: 1px solid var(--border);
            border-radius: 12px;
            color: var(--text-muted);
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            transition: all 0.2s;
        }

        .gender-btn:hover {
            border-color: var(--border-highlight);
            color: var(--text-main);
        }

        .gender-btn.active {
            background: var(--bg-elevated);
            border-color: var(--accent);
            color: var(--accent);
            box-shadow: 0 0 16px var(--accent-glow);
        }

        .persona-desc-card {
            background: var(--bg-surface);
            border: 1px solid var(--border);
            border-radius: 12px;
            padding: 16px;
            margin-top: 14px;
            font-size: 13px;
            line-height: 1.5;
            color: var(--text-muted);
        }

        .persona-badge {
            display: inline-block;
            background: rgba(6, 182, 212, 0.15);
            color: var(--accent);
            border: 1px solid var(--accent);
            padding: 2px 8px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: 600;
            margin-bottom: 6px;
            text-transform: uppercase;
        }

        .ref-box {
            display: flex;
            gap: 16px;
            align-items: center;
            margin-bottom: 16px;
        }

        .drop-zone {
            flex: 1;
            border: 2px dashed var(--border);
            border-radius: 12px;
            padding: 20px;
            text-align: center;
            background: var(--bg-surface);
            cursor: pointer;
            transition: all 0.2s;
        }

        .drop-zone:hover, .drop-zone.dragover {
            border-color: var(--accent);
            background: var(--bg-elevated);
        }

        .drop-zone svg {
            width: 28px;
            height: 28px;
            fill: var(--text-muted);
            margin-bottom: 8px;
        }

        .drop-zone p {
            font-size: 13px;
            color: var(--text-muted);
        }

        .drop-zone span {
            font-size: 11px;
            color: var(--text-faint);
        }

        .grid-2 {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
        }

        .grid-3 {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
        }

        .form-group {
            margin-bottom: 16px;
        }

        label {
            display: block;
            font-size: 12px;
            font-weight: 500;
            color: var(--text-muted);
            margin-bottom: 6px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        select, input[type="text"] {
            width: 100%;
            background: var(--bg-surface);
            border: 1px solid var(--border);
            border-radius: 10px;
            padding: 10px 14px;
            color: var(--text-main);
            font-family: inherit;
            font-size: 13px;
            outline: none;
            transition: border-color 0.2s;
        }

        select:focus, input:focus {
            border-color: var(--accent);
        }

        .slider-group {
            background: var(--bg-surface);
            border: 1px solid var(--border);
            border-radius: 10px;
            padding: 12px 14px;
        }

        .slider-header {
            display: flex;
            justify-content: space-between;
            font-size: 12px;
            color: var(--text-muted);
            margin-bottom: 6px;
        }

        input[type="range"] {
            width: 100%;
            accent-color: var(--primary);
            cursor: pointer;
        }

        .btn-generate {
            width: 100%;
            background: linear-gradient(135deg, var(--primary) 0%, #059669 100%);
            color: #ffffff;
            border: none;
            border-radius: 12px;
            padding: 16px;
            font-size: 15px;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            box-shadow: 0 4px 20px var(--primary-glow);
            transition: all 0.2s;
        }

        .btn-generate:hover:not(:disabled) {
            transform: translateY(-2px);
            box-shadow: 0 6px 24px var(--primary-glow);
        }

        .btn-generate:disabled {
            opacity: 0.6;
            cursor: not-allowed;
            filter: grayscale(0.5);
        }

        .progress-container {
            display: none;
            margin-top: 20px;
            background: var(--bg-surface);
            border: 1px solid var(--border);
            border-radius: 14px;
            padding: 18px;
        }

        .progress-header {
            display: flex;
            justify-content: space-between;
            font-size: 13px;
            font-weight: 600;
            margin-bottom: 10px;
        }

        .progress-bar-track {
            width: 100%;
            height: 10px;
            background: var(--bg-elevated);
            border-radius: 999px;
            overflow: hidden;
            position: relative;
        }

        .progress-bar-fill {
            height: 100%;
            width: 0%;
            background: linear-gradient(90deg, var(--accent) 0%, var(--primary) 100%);
            border-radius: 999px;
            transition: width 0.3s ease;
            box-shadow: 0 0 12px var(--primary-glow);
        }

        .stage-log {
            margin-top: 12px;
            font-family: 'JetBrains Mono', monospace;
            font-size: 12px;
            color: var(--text-muted);
            max-height: 120px;
            overflow-y: auto;
            white-space: pre-line;
            line-height: 1.5;
            background: rgba(0, 0, 0, 0.2);
            padding: 10px;
            border-radius: 8px;
        }

        .player-card {
            display: none;
            background: linear-gradient(180deg, var(--bg-elevated) 0%, var(--bg-surface) 100%);
            border: 1px solid var(--primary);
            border-radius: 16px;
            padding: 24px;
            box-shadow: 0 0 30px var(--primary-glow);
            margin-top: 24px;
        }

        .player-top {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 18px;
        }

        .master-badge {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            background: rgba(16, 185, 129, 0.15);
            border: 1px solid var(--primary);
            color: var(--primary);
            padding: 4px 10px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
        }

        audio {
            width: 100%;
            height: 48px;
            outline: none;
            border-radius: 10px;
            margin-bottom: 18px;
        }

        .player-actions {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
        }

        .btn-download {
            background: var(--bg-surface);
            border: 1px solid var(--border-highlight);
            color: var(--text-main);
            padding: 12px;
            border-radius: 10px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            text-decoration: none;
            transition: all 0.2s;
        }

        .btn-download:hover {
            border-color: var(--primary);
            color: var(--primary);
            background: var(--bg-elevated);
        }

        .btn-download.primary {
            background: var(--primary);
            color: #fff;
            border: none;
        }

        .btn-download.primary:hover {
            background: #059669;
        }

        .history-list {
            display: flex;
            flex-direction: column;
            gap: 10px;
            max-height: 420px;
            overflow-y: auto;
        }

        .history-item {
            background: var(--bg-surface);
            border: 1px solid var(--border);
            border-radius: 10px;
            padding: 12px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            transition: border-color 0.2s;
        }

        .history-item:hover {
            border-color: var(--border-highlight);
        }

        .history-info {
            flex: 1;
            min-width: 0;
        }

        .history-name {
            font-size: 13px;
            font-weight: 600;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        .history-meta {
            font-size: 11px;
            color: var(--text-faint);
            font-family: 'JetBrains Mono', monospace;
            margin-top: 2px;
        }

        .history-btn {
            background: var(--bg-elevated);
            border: 1px solid var(--border);
            color: var(--text-main);
            width: 32px;
            height: 32px;
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.2s;
        }

        .history-btn:hover {
            border-color: var(--accent);
            color: var(--accent);
        }

        .engine-tip {
            font-size: 11px;
            color: var(--accent);
            margin-top: 4px;
        }
    </style>
</head>
<body>
    <div class="container">
        <header>
            <div class="brand">
                <div class="brand-icon">
                    <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9v-2h2v2zm0-4H9V7h2v5zm4 4h-2v-2h2v2zm0-4h-2V7h2v5z"/></svg>
                </div>
                <div class="brand-title">
                    <h1>Voice Clone Studio</h1>
                    <p>Adaptive Voice Cloning & Direct Text-to-Speech Studio</p>
                </div>
            </div>
            <div class="badge-cluster">
                <button id="pwaInstallBtn" onclick="installDesktopApp()" style="display:none; background:rgba(99,102,241,0.25); border:1px solid rgba(99,102,241,0.5); color:#c7d2fe; border-radius:9999px; padding:4px 12px; font-size:12px; font-weight:600; cursor:pointer; display:none; align-items:center; gap:6px; transition:0.2s;">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                    Install Desktop App
                </button>
                <span class="pill-badge dot">Intel x86_64 CPU oneDNN</span>
                <span class="pill-badge">EBU R128 (-16 LUFS)</span>
                <span class="pill-badge">Multilingual Neural Voices</span>
            </div>
        </header>

        <!-- Mode Switcher Tabs -->
        <div class="mode-switcher">
            <button type="button" class="mode-tab active tts" id="tabTts" onclick="switchMode('tts')">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>
                Direct Text-to-Speech (TTS)
            </button>
            <button type="button" class="mode-tab clone" id="tabClone" onclick="switchMode('clone')">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg>
                Voice Cloning Studio
            </button>
        </div>

        <div class="studio-grid">
            <div class="main-column">
                <!-- Text Area -->
                <div class="card">
                    <div class="card-header">
                        <span class="card-title">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                            Voiceover Script
                        </span>
                        <div class="text-header-actions">
                            <button type="button" class="btn-ghost" onclick="loadSampleScript('podcast')">Podcast Legato</button>
                            <button type="button" class="btn-ghost" onclick="loadSampleScript('cat')">Cat Story</button>
                            <button type="button" class="btn-ghost" onclick="loadSampleScript('conversational')">Conversational</button>
                            <button type="button" class="btn-ghost" onclick="clearScript()">Clear</button>
                        </div>
                    </div>
                    <textarea id="scriptInput" placeholder="Paste your text or script here... Supports micro-pauses (...), conversational shifts (—), italics for vocal stress, and [sigh]/[chuckle] tags."></textarea>
                    <div class="text-footer">
                        <span id="wordCount">0 words | 0 chars</span>
                        <span>Estimated duration: <span id="estDuration">0s</span></span>
                    </div>
                </div>

                <!-- DIRECT TTS PANEL: GENDER & PERSONAS -->
                <div class="card" id="ttsPanel">
                    <div class="card-header">
                        <span class="card-title">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                            Voice Gender & Persona
                        </span>
                        <span id="personaActiveBadge" class="persona-badge">Andrew · Podcast Host & Warm Storyteller</span>
                    </div>

                    <!-- Gender Buttons -->
                    <div class="gender-selector">
                        <button type="button" class="gender-btn active" id="btnMale" onclick="selectGender('male')">
                            <span>🎙️</span> Male Hosts & Storytellers (12)
                        </button>
                        <button type="button" class="gender-btn" id="btnFemale" onclick="selectGender('female')">
                            <span>🎙️</span> Female Hosts & Storytellers (11)
                        </button>
                    </div>

                    <!-- Persona Dropdown -->
                    <div class="form-group">
                        <label>Select Vocal Persona (Podcast, Audiobook & Documentary Hosts)</label>
                        <select id="personaSelect" onchange="updatePersonaInfo(true)"></select>
                    </div>

                    <div class="persona-desc-card" id="personaDescBox">
                        Loading persona details...
                    </div>
                </div>

                <!-- CLONE PANEL: REFERENCE AUDIO & GENDER -->
                <div class="card" id="clonePanel" style="display: none;">
                    <div class="card-header">
                        <span class="card-title">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>
                            Voice Cloning Studio
                        </span>
                        <span id="refStatus" style="font-size: 12px; color: var(--accent);">Engine: OmniVoice (k2-fsa)</span>
                    </div>

                    <!-- Voice Cloning Engine Selector (OmniVoice vs Adaptive OpenVoice V2) -->
                    <div class="form-group">
                        <label>Select Voice Cloning Engine</label>
                        <div class="gender-selector">
                            <button type="button" class="gender-btn active" id="btnEngineOmnivoice" onclick="selectCloneEngine('omnivoice')">
                                <span>🌍</span> OmniVoice (k2-fsa · 600+ Langs)
                            </button>
                            <button type="button" class="gender-btn" id="btnEngineAdaptive" onclick="selectCloneEngine('adaptive')">
                                <span>🎯</span> Adaptive + OpenVoice V2
                            </button>
                        </div>
                        <div id="cloneEngineDesc" class="persona-desc-card" style="margin-top: 10px; font-size: 12.5px;">
                            <strong>🌍 k2-fsa/OmniVoice (Diffusion LM Zero-Shot Cloning):</strong> State-of-the-art zero-shot voice cloning across <strong>600+ languages</strong> from a 3–10s sample. Preserves speaker identity, prosody, accent, and supports expressive tags like <code>[laughter]</code> and <code>[sigh]</code>.
                        </div>
                    </div>

                    <!-- Voice Gender Selection in Voice Cloning Studio (Strictly Locked) -->
                    <div class="form-group">
                        <label>Target Voice Gender (Strictly Locked — Never Auto-Flips)</label>
                        <div class="gender-selector">
                            <button type="button" class="gender-btn active" id="btnCloneMale" onclick="selectGender('male')">
                                <span>👨</span> Male Voice (Locked)
                            </button>
                            <button type="button" class="gender-btn" id="btnCloneFemale" onclick="selectGender('female')">
                                <span>👩</span> Female Voice (Locked)
                            </button>
                        </div>
                    </div>

                    <!-- Target Accent & Pronunciation + Voice Tone Preset (Applies to BOTH OmniVoice & Adaptive) -->
                    <div class="grid-2" style="margin-bottom: 12px;">
                        <div class="form-group" style="margin-bottom: 0;">
                            <label>Target Accent & Phonetics</label>
                            <select id="cloneAccentSelect" onchange="onClonePresetOrAccentChange()">
                                <option value="american" selected>🇺🇸 General American (Timbre-Only · Rhotic & Flap-T)</option>
                                <option value="british">🇬🇧 British English (Refined UK Pronunciation)</option>
                                <option value="australian">🇦🇺 Australian English (Warm AU Pronunciation)</option>
                                <option value="indian">🇮🇳 Indian / South Asian English</option>
                                <option value="sample">🎙️ Keep Sample's Original Accent (Multilingual)</option>
                            </select>
                        </div>
                        <div class="form-group" id="adaptiveBaseVoiceGroup" style="margin-bottom: 0;">
                            <label>Voice Tone & Articulation Preset</label>
                            <select id="cloneBaseVoiceSelect" onchange="onClonePresetOrAccentChange()">
                                <option value="auto" selected>✨ Match My Exact Vocal Tone (Soft / Natural Register)</option>
                            </select>
                        </div>
                    </div>

                    <!-- System / Cloning Instruction Banner -->
                    <div id="cloningDirectiveBox" class="persona-desc-card" style="margin-bottom: 14px; font-size: 12px; border-left: 3px solid var(--accent); line-height: 1.5;">
                        <strong>🎯 Active System / Cloning Instruction (General American Timbre-Only):</strong><br>
                        Clone biological vocal timbre, pitch ($F_0$), warmth, and gravelly/breathy resonance while decoupling regional accent, syllable-timed rhythm, and retroflex consonants — rendering standard rhotic General American phonetics, flap-T (<em>water, better</em>), and American stress-timed prosody at <strong>CFG 2.0–2.5</strong>.
                    </div>

                    <!-- OmniVoice Specific Settings -->
                    <div id="omnivoiceOptionsBox" style="margin-bottom: 14px; padding: 14px; border-radius: 12px; background: rgba(99, 102, 241, 0.06); border: 1px solid rgba(99, 102, 241, 0.22);">
                        <div class="grid-2">
                            <div class="form-group" style="margin-bottom: 10px;">
                                <label>OmniVoice Execution Backend</label>
                                <select id="omnivoiceBackendSelect">
                                    <option value="auto" selected>⚡ Auto (ZeroGPU Cloud Turbo → Local PyTorch CPU Turbo)</option>
                                    <option value="local">💻 100% Local PyTorch Model (CPU Turbo · Fast Multi-Arc, Never Hangs)</option>
                                    <option value="cloud">☁️ Official ZeroGPU Space (Fast H200 · 0 MB RAM)</option>
                                    <option value="local_diffusion">🔬 Local OmniVoice 600M Diffusion (INT8 · Short Clips / High-RAM)</option>
                                </select>
                            </div>
                            <div class="form-group" style="margin-bottom: 10px;">
                                <label>Target Language (600+ Supported)</label>
                                <select id="omnivoiceLangSelect">
                                    <option value="Auto" selected>🌐 Auto-Detect Language</option>
                                    <option value="English">English</option>
                                    <option value="Bengali">Bengali (বাংলা)</option>
                                    <option value="Hindi">Hindi (हिन्दी)</option>
                                    <option value="Chinese">Chinese (中文)</option>
                                    <option value="Cantonese">Cantonese (粤语)</option>
                                    <option value="Spanish">Spanish (Español)</option>
                                    <option value="French">French (Français)</option>
                                    <option value="German">German (Deutsch)</option>
                                    <option value="Standard Arabic">Arabic (العربية)</option>
                                    <option value="Portuguese">Portuguese</option>
                                    <option value="Russian">Russian</option>
                                    <option value="Japanese">Japanese (日本語)</option>
                                    <option value="Korean">Korean (한국어)</option>
                                    <option value="Urdu">Urdu (اردو)</option>
                                    <option value="Tamil">Tamil</option>
                                    <option value="Indonesian">Indonesian</option>
                                    <option value="Turkish">Turkish</option>
                                    <option value="Italian">Italian</option>
                                </select>
                            </div>
                        </div>
                        <div class="grid-2">
                            <div class="form-group" style="margin-bottom: 10px;">
                                <label>Diffusion Quality Steps (num_step)</label>
                                <select id="omnivoiceStepsSelect">
                                    <option value="32" selected>32 Steps (Studio Max Quality)</option>
                                    <option value="24">24 Steps (Balanced Speed & Fidelity)</option>
                                    <option value="16">16 Steps (Fast Turbo Inference)</option>
                                </select>
                            </div>
                            <div class="form-group" style="margin-bottom: 10px;">
                                <label>Guidance Balance (CFG: <span id="ovGuidanceVal">2.2</span> · Optimal 2.0–2.5)</label>
                                <input type="range" id="omnivoiceGuidanceInput" min="1.0" max="4.0" step="0.1" value="2.2" oninput="document.getElementById('ovGuidanceVal').textContent=parseFloat(this.value).toFixed(1)">
                            </div>
                        </div>
                        <div class="grid-2">
                            <div class="form-group" style="margin-bottom: 0;">
                                <label>Style / Accent Attribute Hint (Optional)</label>
                                <input type="text" id="omnivoiceInstructInput" placeholder="Optional e.g. warm, low pitch (leave blank for pure voice identity)">
                            </div>
                            <div class="form-group" style="margin-bottom: 0;">
                                <label>Hugging Face Token (Optional · 25x ZeroGPU Cloud Quota)</label>
                                <input type="password" id="omnivoiceHfTokenInput" placeholder="Optional hf_... token (auto-saved locally)" onchange="saveHfTokenLive(this.value)">
                            </div>
                        </div>
                        <div id="omnivoiceRuntimeBadge" style="margin-top: 8px; font-size: 11.5px; color: var(--text-muted);">
                            🔒 <strong>True Speaker Identity Active:</strong> Uses your real voice directly in OmniVoice (exact slice alignment) + 2-Pass Pure-SE + LTAS Timbre Lock (&gt;90% speaker similarity, zero formant warping).
                        </div>
                    </div>

                    <div class="ref-box">
                        <div class="drop-zone" id="dropZone" onclick="document.getElementById('refAudioFile').click()">
                            <svg viewBox="0 0 24 24"><path d="M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z"/></svg>
                            <p id="dropZoneLabel">Drop your reference voice sample (WAV/MP3) here or click to browse</p>
                            <span>Extracts fundamental frequency (F0), vocal pitch, cadence, and timbre profile</span>
                            <input type="file" id="refAudioFile" accept="audio/*" style="display: none;" onchange="handleFileSelect(this)">
                        </div>
                    </div>

                    <!-- Live Acoustic Analysis Display Card -->
                    <div id="acousticAnalysisBox" class="persona-desc-card" style="display: none; margin-top: 14px; border-left: 3px solid var(--primary);">
                        <div id="acousticAnalysisContent">Analyzing reference audio...</div>
                    </div>

                    <!-- Reference Alignment: Upload or Paste Exact Spoken Words in Reference Audio -->
                    <div class="form-group" style="margin-top: 14px; margin-bottom: 0;">
                        <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px; flex-wrap: wrap;">
                            <label style="margin-bottom: 0;">Reference Alignment — Exact Words Spoken in Reference Audio</label>
                            <div style="display: flex; gap: 6px;">
                                <button type="button" class="chip-btn" onclick="document.getElementById('refTextFile').click()" title="Upload .txt, .srt, .vtt, or .md transcript of your reference audio">📄 Upload Transcript (.txt/.srt)</button>
                                <button type="button" class="chip-btn" id="autoTranscribeBtn" onclick="autoTranscribeSample()" title="Extract spoken words locally via Whisper">✨ Auto-Transcribe Sample</button>
                                <input type="file" id="refTextFile" accept=".txt,.srt,.vtt,.md,text/plain" style="display: none;" onchange="handleRefTranscriptUpload(this)">
                            </div>
                        </div>
                        <textarea id="refText" rows="2" style="min-height: 62px; font-size: 13px; padding: 10px 12px;" placeholder="Upload (.txt/.srt) or paste the exact words spoken in your reference audio for frame-accurate Reference Alignment & Timbre-Only decoupling..."></textarea>
                        <div id="refTextStatus" style="font-size: 11.5px; color: var(--text-faint); margin-top: 4px;">Aligns exact reference words so only biological vocal timbre ($F_0$ & resonance) is extracted without regional accent bleed.</div>
                    </div>
                </div>

                <!-- Tuning & Acoustics -->
                <div class="card">
                    <div class="card-header">
                        <span class="card-title">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                            Legato Cadence & Vocal Modulation
                        </span>
                    </div>
                    <div class="form-group" style="margin-bottom: 14px;">
                        <label>Vocal Delivery & Cadence Profile</label>
                        <select id="cadenceStyleSelect" onchange="updateCadenceStyleInfo()">
                            <option value="podcast_legato" selected>🎙️ Podcast Legato — Smooth, Fluid, Warm & Unhurried (Default)</option>
                            <option value="american_stress_timed">🇺🇸 General American Stress-Timed — Rhotic, Flap-T & Function-Word Reduction</option>
                            <option value="intimate_story">🕯️ Intimate Storyteller — Deep, Relaxed & Fireside Resonance</option>
                            <option value="conversational">💬 Natural Conversational — Effortless Everyday Flow</option>
                            <option value="engaging_explainer">📽️ Engaging Documentary — Poised & Articulate</option>
                        </select>
                        <div id="cadenceStyleDesc" style="font-size: 12px; color: var(--text-muted); margin-top: 6px; line-height: 1.45;">
                            Words connect naturally in a smooth, fluid legato flow with soft sentence transitions, gentle pitch glides, and warm breath pauses instead of hard silences.
                        </div>
                    </div>
                    <div class="grid-2">
                        <div class="slider-group">
                            <div class="slider-header">
                                <span>Speaking Pace</span>
                                <span id="paceVal">Podcast Legato (-2%)</span>
                            </div>
                            <input type="range" id="paceInput" min="-15" max="15" step="1" value="-2" oninput="updatePaceVal(this.value)">
                        </div>
                        <div class="slider-group">
                            <div class="slider-header">
                                <span>Pitch Glide Offset</span>
                                <span id="pitchVal">Warm (-1Hz)</span>
                            </div>
                            <input type="range" id="pitchInput" min="-12" max="12" step="1" value="-1" oninput="updatePitchVal(this.value)">
                        </div>
                    </div>
                    <div class="grid-2" style="margin-top: 14px;">
                        <div class="form-group" style="margin-bottom: 0;">
                            <label>Natural Breath Transition</label>
                            <select id="pauseSelect">
                                <option value="200">200 ms (Fluid Continuous Flow)</option>
                                <option value="240" selected>240 ms (Natural Podcast Breath Cushion)</option>
                                <option value="300">300 ms (Unhurried Fireside Breath)</option>
                            </select>
                        </div>
                        <div class="slider-group" style="display: flex; align-items: center; justify-content: space-between;">
                            <div>
                                <span style="font-size: 13px; font-weight: 600;">Smart Breath-Arc Caching</span>
                                <p style="font-size: 11px; color: var(--text-faint);">Skip synthesizing unchanged legato arcs</p>
                            </div>
                            <input type="checkbox" id="smartCacheToggle" checked style="width: 20px; height: 20px; accent-color: var(--primary);">
                        </div>
                    </div>
                </div>

                <button type="button" class="btn-generate" id="generateBtn" onclick="startGeneration()">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                    Synthesize & Master Audio
                </button>

                <div class="progress-container" id="progressContainer">
                    <div class="progress-header" style="align-items: center; gap: 10px;">
                        <span id="progressStage">Initializing pipeline...</span>
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <button type="button" id="cancelJobBtn" class="btn-ghost" onclick="cancelActiveJob()" style="display: none; padding: 3px 10px; font-size: 11.5px; color: var(--danger); border-color: rgba(239, 68, 68, 0.45);">⏹ Stop</button>
                            <span id="progressPercent" style="font-family: 'JetBrains Mono', monospace; color: var(--accent);">0%</span>
                        </div>
                    </div>
                    <div class="progress-bar-track">
                        <div class="progress-bar-fill" id="progressBarFill"></div>
                    </div>
                    <div class="stage-log" id="stageLog"></div>
                </div>

                <div class="player-card" id="playerCard">
                    <div class="player-top">
                        <div>
                            <span class="master-badge">Studio Condenser Master</span>
                            <h3 id="currentAudioTitle" style="margin-top: 6px; font-size: 16px;">voiceover_master.wav</h3>
                        </div>
                        <span id="audioSpecs" style="font-family: 'JetBrains Mono', monospace; font-size: 12px; color: var(--text-muted);">48kHz Mono | EBU R128</span>
                    </div>

                    <audio id="audioPlayer" controls></audio>

                    <div class="player-actions">
                        <a id="downloadWavBtn" href="#" class="btn-download primary" download>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                            Download Master WAV (Broadcast)
                        </a>
                        <a id="downloadMp3Btn" href="#" class="btn-download" download>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                            Download 192kbps MP3
                        </a>
                    </div>
                </div>
            </div>

            <div class="side-column">
                <div class="card" style="height: calc(100% - 24px);">
                    <div class="card-header">
                        <span class="card-title">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8v4l3 3"></path><circle cx="12" cy="12" r="9"></circle></svg>
                            Render History & Files
                        </span>
                        <button type="button" class="btn-ghost" onclick="loadHistory()">Refresh</button>
                    </div>
                    <div class="history-list" id="historyList">
                        <p style="font-size: 13px; color: var(--text-faint); text-align: center; padding: 24px;">Loading renders...</p>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script>
        // Personas & Legato Cadence Styles
        const PERSONAS = """ + json.dumps(VOICE_PERSONAS) + """;
        const CADENCE_STYLES = """ + json.dumps(CADENCE_STYLES) + """;

        const SAMPLES = {
            podcast: `Have you ever noticed how the best storytellers never seem to rush a single word, yet you find yourself hanging on every sentence they speak?\n\nInstead of stopping abruptly at the end of an idea, one thought glides gently into the next, carried by a warm, relaxed rhythm and an easy breath. That subtle flow is what makes a voice feel truly human, inviting you to lean in, settle down, and stay with the story from beginning to end.`,
            cat: `What if your cat isn't enjoying those cuddles quite as much as you think?\n\nIt may be purring softly, sitting right beside you, and even rubbing its head gently against your hand, while quietly showing subtle signs that it needs a little space. And when you learn to read those quiet signals, every moment of affection becomes deeper, calmer, and built on genuine trust.\n\nThe truth is, cats speak their own subtle language of comfort, where the smallest turn of an ear or a slow blink tells you far more than a loud purr ever could.`,
            conversational: `Now here is the fascinating part about how we listen to stories, humans naturally connect with warmth, rhythm, and unhurried breathing far more than perfection.\n\nWhen words flow smoothly from one phrase into the next without harsh silences, our minds relax and picture every detail effortlessly.`
        };

        let currentMode = 'tts'; // 'tts' or 'clone'
        let currentGender = 'male'; // 'male' or 'female'
        let currentCloneEngine = 'omnivoice'; // 'omnivoice' or 'adaptive'
        let currentRefFile = null;

        function selectCloneEngine(eng) {
            currentCloneEngine = eng;
            const btnOmni = document.getElementById('btnEngineOmnivoice');
            const btnAdap = document.getElementById('btnEngineAdaptive');
            const omniBox = document.getElementById('omnivoiceOptionsBox');
            const descEl = document.getElementById('cloneEngineDesc');
            const refStat = document.getElementById('refStatus');

            if (eng === 'omnivoice') {
                if (btnOmni) btnOmni.classList.add('active');
                if (btnAdap) btnAdap.classList.remove('active');
                if (omniBox) omniBox.style.display = 'block';
                if (descEl) {
                    descEl.innerHTML = `<strong>🌍 k2-fsa/OmniVoice (Cross-Accent + 600+ Langs):</strong> Clones your exact vocal identity while locking your selected <strong>Gender</strong> and <strong>Target Accent</strong> (e.g. 100% American English pronunciation even from non-US recordings).`;
                }
                if (refStat && !currentRefFile) refStat.textContent = 'Engine: OmniVoice (k2-fsa)';
            } else {
                if (btnAdap) btnAdap.classList.add('active');
                if (btnOmni) btnOmni.classList.remove('active');
                if (omniBox) omniBox.style.display = 'none';
                if (descEl) {
                    descEl.innerHTML = `<strong>🎯 Adaptive Legato + OpenVoice V2:</strong> Articulates native target-accent speech using your selected preset and transfers your exact vocal-tract timbre & soft/natural register locally.`;
                }
                if (refStat && !currentRefFile) refStat.textContent = 'Engine: Adaptive + OpenVoice V2';
            }
        }

        const scriptInput = document.getElementById('scriptInput');
        const wordCount = document.getElementById('wordCount');
        const estDuration = document.getElementById('estDuration');

        scriptInput.addEventListener('input', () => {
            const text = scriptInput.value.trim();
            const words = text ? text.split(/\\s+/).length : 0;
            const chars = text.length;
            wordCount.textContent = `${words} words | ${chars} chars`;
            const seconds = Math.round(words / 2.4);
            estDuration.textContent = `${seconds}s (~${(seconds/60).toFixed(1)}m)`;
        });

        function loadSampleScript(type) {
            scriptInput.value = SAMPLES[type] || '';
            scriptInput.dispatchEvent(new Event('input'));
        }

        function clearScript() {
            scriptInput.value = '';
            scriptInput.dispatchEvent(new Event('input'));
        }

        function switchMode(mode) {
            currentMode = mode;
            const tabTts = document.getElementById('tabTts');
            const tabClone = document.getElementById('tabClone');
            const ttsPanel = document.getElementById('ttsPanel');
            const clonePanel = document.getElementById('clonePanel');
            const generateBtn = document.getElementById('generateBtn');

            if (mode === 'tts') {
                tabTts.classList.add('active');
                tabClone.classList.remove('active');
                ttsPanel.style.display = 'block';
                clonePanel.style.display = 'none';
                generateBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg> Synthesize TTS & Master Audio`;
            } else {
                tabClone.classList.add('active');
                tabTts.classList.remove('active');
                ttsPanel.style.display = 'none';
                clonePanel.style.display = 'block';
                generateBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg> Clone Voice & Master Studio Audio`;
            }
        }

        function populateClonePresetSelect() {
            const cloneSelect = document.getElementById('cloneBaseVoiceSelect');
            if (!cloneSelect) return;
            const accentEl = document.getElementById('cloneAccentSelect');
            const acc = accentEl ? accentEl.value : 'american';
            const pool = PERSONAS[currentGender] || PERSONAS['male'];
            const prefixMap = { american: 'en-US-', british: 'en-GB-', australian: 'en-AU-', indian: 'en-IN-' };
            const reqPrefix = prefixMap[acc] || '';

            const entries = Object.entries(pool).filter(([_, d]) => !reqPrefix || d.voice.startsWith(reqPrefix));
            const finalEntries = entries.length ? entries : Object.entries(pool);

            const prevVal = cloneSelect.value;
            let html = `<option value="auto">✨ Auto-Match My Vocal Tone (${currentGender === 'male' ? 'Soft / Natural Male' : 'Natural Female'})</option>`;
            for (const [key, data] of finalEntries) {
                html += `<option value="${data.voice}">${data.name}</option>`;
            }
            cloneSelect.innerHTML = html;
            if ([...cloneSelect.options].some(o => o.value === prevVal)) {
                cloneSelect.value = prevVal;
            } else {
                cloneSelect.value = 'auto';
            }
        }

        function onClonePresetOrAccentChange() {
            populateClonePresetSelect();
            const acc = document.getElementById('cloneAccentSelect') ? document.getElementById('cloneAccentSelect').value : 'american';
            const dirBox = document.getElementById('cloningDirectiveBox');
            if (dirBox) {
                if (acc === 'american') {
                    dirBox.innerHTML = `<strong>🎯 Active System / Cloning Instruction (General American Timbre-Only):</strong><br>Clone biological vocal timbre, pitch ($F_0$), warmth, and gravelly/breathy resonance while decoupling regional accent, syllable-timed rhythm, and retroflex consonants — rendering standard rhotic General American phonetics, flap-T (<em>water, better</em>), and American stress-timed prosody at <strong>CFG 2.0–2.5</strong>.`;
                } else if (acc === 'sample') {
                    dirBox.innerHTML = `<strong>🎙️ Multilingual / Native Accent Preservation:</strong><br>Clones vocal timbre and preserves your reference sample's native language/accent directly using Reference Alignment.`;
                } else {
                    dirBox.innerHTML = `<strong>🌍 Cross-Accent Timbre-Only Cloning (${acc.toUpperCase()}):</strong><br>Extracts biological vocal-tract timbre & locked gender register while rendering native ${acc.toUpperCase()} phonetics and cadence.`;
                }
            }
            if (currentRefFile) {
                analyzeSampleAudio(currentRefFile);
            }
        }

        let currentRefTranscriptFile = null;

        async function handleRefTranscriptUpload(input) {
            if (input.files && input.files[0]) {
                const file = input.files[0];
                currentRefTranscriptFile = file;
                const raw = await file.text();
                // Clean SRT/VTT timestamps on client display as well
                const cleaned = raw
                    .split(/\\r?\\n/)
                    .map(l => l.trim())
                    .filter(l => l && !/^WEBVTT/i.test(l) && !/^\\d+$/.test(l) && !/^\\d{1,2}:\\d{2}(:\\d{2})?[.,]\\d+\\s*-->/.test(l))
                    .join(' ')
                    .replace(/\\s{2,}/g, ' ')
                    .trim();
                const refBox = document.getElementById('refText');
                if (refBox) refBox.value = cleaned;
                const st = document.getElementById('refTextStatus');
                if (st) st.innerHTML = `<span style="color: var(--primary);">✅ Loaded Reference Alignment transcript from <strong>${file.name}</strong> (${cleaned.split(/\\s+/).filter(Boolean).length} words).</span>`;
            }
        }

        async function autoTranscribeSample() {
            const btn = document.getElementById('autoTranscribeBtn');
            const st = document.getElementById('refTextStatus');
            const fd = new FormData();
            if (currentRefFile) {
                fd.append('audio_file', currentRefFile);
            }
            if (btn) {
                btn.disabled = true;
                btn.textContent = '⏳ Transcribing...';
            }
            if (st) st.textContent = 'Running local int8 Whisper Reference Alignment on your voice sample...';
            try {
                const res = await fetch('/api/transcribe_sample', { method: 'POST', body: fd });
                const data = await res.json();
                if (res.ok && data.transcript) {
                    document.getElementById('refText').value = data.transcript;
                    if (st) st.innerHTML = `<span style="color: var(--primary);">✅ Extracted ${data.transcript.split(/\\s+/).length} spoken words from sample — edit if needed for 100% exact Reference Alignment.</span>`;
                } else {
                    if (st) st.textContent = data.error || 'Upload a reference audio sample first to auto-transcribe.';
                }
            } catch (e) {
                if (st) st.textContent = 'Could not auto-transcribe sample.';
            } finally {
                if (btn) {
                    btn.disabled = false;
                    btn.textContent = '✨ Auto-Transcribe Sample';
                }
            }
        }

        function selectGender(gender) {
            currentGender = gender;
            const btnMale = document.getElementById('btnMale');
            const btnFemale = document.getElementById('btnFemale');
            const btnCloneMale = document.getElementById('btnCloneMale');
            const btnCloneFemale = document.getElementById('btnCloneFemale');

            if (gender === 'male') {
                if (btnMale) btnMale.classList.add('active');
                if (btnFemale) btnFemale.classList.remove('active');
                if (btnCloneMale) btnCloneMale.classList.add('active');
                if (btnCloneFemale) btnCloneFemale.classList.remove('active');
            } else {
                if (btnFemale) btnFemale.classList.add('active');
                if (btnMale) btnMale.classList.remove('active');
                if (btnCloneFemale) btnCloneFemale.classList.add('active');
                if (btnCloneMale) btnCloneMale.classList.remove('active');
            }
            populatePersonaSelect();
            populateClonePresetSelect();
            if (currentMode === 'clone' && currentRefFile) {
                analyzeSampleAudio(currentRefFile);
            }
        }

        function populatePersonaSelect() {
            const personaSelect = document.getElementById('personaSelect');
            const pool = PERSONAS[currentGender];
            personaSelect.innerHTML = Object.entries(pool).map(([key, data]) => `
                <option value="${key}">${data.name} — [${data.style_tag || 'Legato'}]</option>
            `).join('');
            updatePersonaInfo(true);
        }

        function updatePersonaInfo(syncSliders = false) {
            const personaKey = document.getElementById('personaSelect').value;
            const pool = PERSONAS[currentGender];
            const persona = pool[personaKey] || pool[Object.keys(pool)[0]];
            const descBox = document.getElementById('personaDescBox');
            const badge = document.getElementById('personaActiveBadge');

            badge.textContent = persona.name;
            const stylePill = persona.style_tag ? `<span style="display:inline-block; padding:2px 8px; border-radius:999px; background:rgba(99,102,241,0.16); color:var(--accent); font-size:11px; font-weight:600; margin-bottom:6px;">${persona.style_tag}</span><br>` : '';
            descBox.innerHTML = `${stylePill}<strong>Podcast & Legato Profile:</strong> ${persona.desc}<br><small style="color:var(--text-faint); margin-top:6px; display:block;">Neural Model: ${persona.voice} • Native Legato Pace: ${persona.default_rate} • Warmth: +${persona.warmth_db || 2.1}dB</small>`;

            if (syncSliders) {
                const styleKey = document.getElementById('cadenceStyleSelect') ? document.getElementById('cadenceStyleSelect').value : 'podcast_legato';
                const styleObj = CADENCE_STYLES[styleKey] || CADENCE_STYLES['podcast_legato'];
                const baseRate = parseInt((persona.default_rate || '-2%').replace('%', '').replace('+', '')) || -2;
                const basePitch = parseInt((persona.default_pitch || '+0Hz').replace('Hz', '').replace('+', '')) || 0;
                const tunedRate = Math.max(-15, Math.min(15, baseRate + (styleObj.rate_delta || 0)));

                const paceEl = document.getElementById('paceInput');
                const pitchEl = document.getElementById('pitchInput');
                if (paceEl) {
                    paceEl.value = tunedRate;
                    updatePaceVal(tunedRate);
                }
                if (pitchEl) {
                    pitchEl.value = basePitch;
                    updatePitchVal(basePitch);
                }
            }
        }

        function updateCadenceStyleInfo() {
            const styleKey = document.getElementById('cadenceStyleSelect').value;
            const styleObj = CADENCE_STYLES[styleKey] || CADENCE_STYLES['podcast_legato'];
            const descEl = document.getElementById('cadenceStyleDesc');
            if (descEl && styleObj) {
                descEl.textContent = styleObj.desc;
            }
            const pauseEl = document.getElementById('pauseSelect');
            if (pauseEl && styleObj) {
                if (styleKey === 'intimate_story') pauseEl.value = '300';
                else if (styleKey === 'podcast_legato') pauseEl.value = '240';
                else pauseEl.value = '200';
            }
            updatePersonaInfo(true);
        }

        function updatePaceVal(val) {
            const num = parseInt(val);
            const str = num >= 0 ? `+${num}%` : `${num}%`;
            if (num === -2) document.getElementById('paceVal').textContent = 'Podcast Legato (-2%)';
            else if (num === -3) document.getElementById('paceVal').textContent = 'Unhurried (-3%)';
            else if (num === 0) document.getElementById('paceVal').textContent = 'Natural (0%)';
            else document.getElementById('paceVal').textContent = str;
        }

        function updatePitchVal(val) {
            const num = parseInt(val);
            const str = num >= 0 ? `+${num}Hz` : `${num}Hz`;
            if (num === 0) document.getElementById('pitchVal').textContent = 'Natural (+0Hz)';
            else if (num === -1) document.getElementById('pitchVal').textContent = 'Warm (-1Hz)';
            else document.getElementById('pitchVal').textContent = str;
        }

        function handleFileSelect(input) {
            if (input.files && input.files[0]) {
                currentRefFile = input.files[0];
                document.getElementById('dropZoneLabel').innerHTML = `<strong>Selected:</strong> ${currentRefFile.name} (${(currentRefFile.size / 1024 / 1024).toFixed(2)} MB)`;
                document.getElementById('refStatus').textContent = 'Voice Sample Loaded: ' + currentRefFile.name;
                document.getElementById('refStatus').style.color = 'var(--primary)';
                analyzeSampleAudio(currentRefFile);
            }
        }

        const dropZone = document.getElementById('dropZone');
        ['dragenter', 'dragover'].forEach(eventName => {
            dropZone.addEventListener(eventName, (e) => {
                e.preventDefault();
                dropZone.classList.add('dragover');
            });
        });
        ['dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, (e) => {
                e.preventDefault();
                dropZone.classList.remove('dragover');
            });
        });
        dropZone.addEventListener('drop', (e) => {
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                currentRefFile = e.dataTransfer.files[0];
                document.getElementById('dropZoneLabel').innerHTML = `<strong>Selected:</strong> ${currentRefFile.name} (${(currentRefFile.size / 1024 / 1024).toFixed(2)} MB)`;
                document.getElementById('refStatus').textContent = 'Voice Sample Loaded: ' + currentRefFile.name;
                document.getElementById('refStatus').style.color = 'var(--primary)';
                analyzeSampleAudio(currentRefFile);
            }
        });

        async function analyzeSampleAudio(file) {
            const box = document.getElementById('acousticAnalysisBox');
            const content = document.getElementById('acousticAnalysisContent');
            const accentVal = document.getElementById('cloneAccentSelect') ? document.getElementById('cloneAccentSelect').value : 'american';
            const presetVal = document.getElementById('cloneBaseVoiceSelect') ? document.getElementById('cloneBaseVoiceSelect').value : 'auto';
            box.style.display = 'block';
            content.innerHTML = `<em>🔬 Calibrating vocal timbre, soft/deep ${currentGender.toUpperCase()} register, and ${accentVal.toUpperCase()} pronunciation preset...</em>`;
            const fd = new FormData();
            fd.append('audio_file', file);
            fd.append('target_gender', currentGender);
            fd.append('target_accent', accentVal);
            fd.append('preferred_voice', presetVal);
            try {
                const res = await fetch('/api/analyze_sample', { method: 'POST', body: fd });
                if (res.ok) {
                    const data = await res.json();
                    // NEVER override currentGender — strictly honor the user's Male/Female lock!
                    const toneDesc = data.is_soft_male ? 'Soft / Light-Tenor Male (True Pitch Preserved)' : `${currentGender.toUpperCase()} Register Locked`;
                    content.innerHTML = `<strong>Acoustic Calibration:</strong> <strong>${toneDesc}</strong> (Your Natural Pitch: <strong>${data.f0_median.toFixed(1)} Hz</strong>) • Pronunciation: <strong>${accentVal.toUpperCase()}</strong><br><small style="color:var(--text-faint);">Active Articulation Preset: <strong>${data.base_voice}</strong> • Donor Calibration: <strong>${data.pitch_str}</strong> • Formant & LTAS Timbre Lock Active</small>`;
                    document.getElementById('refStatus').textContent = `${currentGender.toUpperCase()} • ${data.f0_median.toFixed(0)}Hz • ${accentVal.toUpperCase()}`;
                } else {
                    content.innerHTML = `<small style="color:var(--text-faint);">Sample loaded: ${file.name}</small>`;
                }
            } catch(e) {
                content.innerHTML = `<small style="color:var(--text-faint);">Sample loaded: ${file.name}</small>`;
            }
        }

        async function startGeneration() {
            const text = scriptInput.value.trim();
            if (!text) {
                alert('Please enter or paste a voiceover script first.');
                return;
            }

            const generateBtn = document.getElementById('generateBtn');
            generateBtn.disabled = true;
            generateBtn.innerHTML = `<span>⏳</span> Synthesizing & Mastering...`;

            const progressContainer = document.getElementById('progressContainer');
            const progressStage = document.getElementById('progressStage');
            const progressPercent = document.getElementById('progressPercent');
            const progressBarFill = document.getElementById('progressBarFill');
            const stageLog = document.getElementById('stageLog');
            const playerCard = document.getElementById('playerCard');

            progressContainer.style.display = 'block';
            playerCard.style.display = 'none';
            progressStage.textContent = 'Initializing synthesis...';
            progressPercent.textContent = '0%';
            progressBarFill.style.width = '0%';
            stageLog.textContent = `Starting ${currentMode.toUpperCase()} voiceover pipeline...\\n`;

            const paceInt = parseInt(document.getElementById('paceInput').value);
            const rateStr = paceInt >= 0 ? `+${paceInt}%` : `${paceInt}%`;
            const pitchInt = parseInt(document.getElementById('pitchInput').value);
            const pitchStr = pitchInt >= 0 ? `+${pitchInt}Hz` : `${pitchInt}Hz`;

            const formData = new FormData();
            formData.append('script_text', text);
            formData.append('mode', currentMode);
            formData.append('gender', currentGender);
            formData.append('persona', document.getElementById('personaSelect').value);
            formData.append('cadence_style', document.getElementById('cadenceStyleSelect').value);
            formData.append('pitch_str', pitchStr);
            formData.append('rate_str', rateStr);
            formData.append('pause_ms', document.getElementById('pauseSelect').value);
            formData.append('smart_cache', document.getElementById('smartCacheToggle').checked ? 'true' : 'false');
            if (currentMode === 'clone') {
                formData.append('clone_engine', currentCloneEngine);
                formData.append('clone_accent', document.getElementById('cloneAccentSelect') ? document.getElementById('cloneAccentSelect').value : 'american');
                formData.append('clone_base_voice', document.getElementById('cloneBaseVoiceSelect').value);
                formData.append('ref_text', document.getElementById('refText') ? document.getElementById('refText').value : '');
                formData.append('omnivoice_backend', document.getElementById('omnivoiceBackendSelect') ? document.getElementById('omnivoiceBackendSelect').value : 'auto');
                formData.append('omnivoice_lang', document.getElementById('omnivoiceLangSelect') ? document.getElementById('omnivoiceLangSelect').value : 'Auto');
                formData.append('omnivoice_steps', document.getElementById('omnivoiceStepsSelect') ? document.getElementById('omnivoiceStepsSelect').value : '32');
                formData.append('omnivoice_guidance', document.getElementById('omnivoiceGuidanceInput') ? document.getElementById('omnivoiceGuidanceInput').value : '2.2');
                formData.append('omnivoice_instruct', document.getElementById('omnivoiceInstructInput') ? document.getElementById('omnivoiceInstructInput').value : '');
                formData.append('omnivoice_hf_token', document.getElementById('omnivoiceHfTokenInput') ? document.getElementById('omnivoiceHfTokenInput').value : '');
                if (currentRefTranscriptFile) {
                    formData.append('ref_text_file', currentRefTranscriptFile);
                }
                if (currentRefFile) {
                    formData.append('ref_audio', currentRefFile);
                }
            }

            try {
                const response = await fetch('/api/generate', {
                    method: 'POST',
                    body: formData
                });
                const data = await response.json();
                if (!data.job_id) {
                    throw new Error(data.error || 'Failed to initialize job.');
                }
                window.__activeJobId = data.job_id;
                const cancelBtn = document.getElementById('cancelJobBtn');
                if (cancelBtn) {
                    cancelBtn.style.display = 'inline-flex';
                    cancelBtn.disabled = false;
                    cancelBtn.textContent = '⏹ Stop';
                }
                progressStage.style.color = '';

                const eventSource = new EventSource(`/api/progress/${data.job_id}`);
                let lastDisplayedLog = '';
                let jobFinished = false;
                let pollTimer = null;
                let notFoundCount = 0;

                const finishUiReset = () => {
                    jobFinished = true;
                    window.__activeJobId = null;
                    if (cancelBtn) cancelBtn.style.display = 'none';
                    eventSource.close();
                    if (pollTimer) clearInterval(pollTimer);
                    generateBtn.disabled = false;
                    switchMode(currentMode);
                };

                const applyJobUpdate = (update) => {
                    if (jobFinished) return;
                    if (update.progress !== undefined) {
                        progressBarFill.style.width = `${update.progress}%`;
                        progressPercent.textContent = `${update.progress}%`;
                    }
                    if (update.stage) {
                        progressStage.textContent = update.stage;
                    }
                    if (update.log && update.log !== lastDisplayedLog) {
                        lastDisplayedLog = update.log;
                        stageLog.textContent += `${update.log}\n`;
                        stageLog.scrollTop = stageLog.scrollHeight;
                    }
                    if (update.status === 'completed') {
                        finishUiReset();
                        showAudioPlayer(update.result_url, update.mp3_url, update.filename);
                        loadHistory();
                    } else if (update.status === 'failed') {
                        finishUiReset();
                        progressStage.textContent = 'Stopped: ' + (update.error || update.log || 'Synthesis stopped');
                        progressStage.style.color = 'var(--danger)';
                    }
                };

                eventSource.onmessage = (event) => {
                    try {
                        applyJobUpdate(JSON.parse(event.data));
                    } catch (_) {}
                };

                eventSource.onerror = () => {
                    eventSource.close();
                    if (!jobFinished && !pollTimer) {
                        pollTimer = setInterval(async () => {
                            try {
                                const stRes = await fetch(`/api/status/${data.job_id}`);
                                if (stRes.ok) {
                                    notFoundCount = 0;
                                    applyJobUpdate(await stRes.json());
                                } else if (stRes.status === 404) {
                                    notFoundCount += 1;
                                    if (notFoundCount >= 2) {
                                        finishUiReset();
                                        progressStage.textContent = 'Session reset — finished arcs are cached! Click Generate again to resume fast.';
                                        progressStage.style.color = 'var(--warning)';
                                    }
                                }
                            } catch (_) {}
                        }, 1500);
                    }
                };

            } catch (err) {
                alert('Generation failed: ' + err.message);
                generateBtn.disabled = false;
                switchMode(currentMode);
            }
        }

        async function cancelActiveJob() {
            const jid = window.__activeJobId;
            if (!jid) return;
            const cancelBtn = document.getElementById('cancelJobBtn');
            if (cancelBtn) {
                cancelBtn.disabled = true;
                cancelBtn.textContent = 'Stopping...';
            }
            try {
                await fetch(`/api/cancel/${jid}`, { method: 'POST' });
            } catch (_) {}
        }

        function showAudioPlayer(wavUrl, mp3Url, filename) {
            const playerCard = document.getElementById('playerCard');
            const audioPlayer = document.getElementById('audioPlayer');
            const currentAudioTitle = document.getElementById('currentAudioTitle');
            const downloadWavBtn = document.getElementById('downloadWavBtn');
            const downloadMp3Btn = document.getElementById('downloadMp3Btn');

            currentAudioTitle.textContent = filename || 'voiceover_master.wav';
            audioPlayer.src = wavUrl;
            downloadWavBtn.href = wavUrl;
            downloadMp3Btn.href = mp3Url || wavUrl;

            playerCard.style.display = 'block';
            playerCard.scrollIntoView({ behavior: 'smooth' });
            audioPlayer.play().catch(() => {});
        }

        async function loadHistory() {
            const listEl = document.getElementById('historyList');
            try {
                const res = await fetch('/api/history');
                const items = await res.json();
                if (!items.length) {
                    listEl.innerHTML = '<p style="font-size: 13px; color: var(--text-faint); text-align: center; padding: 24px;">No audio renders yet.</p>';
                    return;
                }
                listEl.innerHTML = items.map(item => `
                    <div class="history-item">
                        <div class="history-info">
                            <div class="history-name" title="${item.name}">${item.name}</div>
                            <div class="history-meta">${item.size_mb} MB • ${item.time_ago}</div>
                        </div>
                        <button class="history-btn" title="Play on here" onclick="showAudioPlayer('${item.url}', '${item.url}', '${item.name}')">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
                        </button>
                        <a href="${item.download_url}" class="history-btn" title="Download" download>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                        </a>
                    </div>
                `).join('');
            } catch (e) {
                listEl.innerHTML = '<p style="font-size: 12px; color: var(--danger); text-align: center; padding: 12px;">Failed to load history</p>';
            }
        }

        // PWA Desktop App Installation
        let deferredPrompt;
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredPrompt = e;
            const btn = document.getElementById('pwaInstallBtn');
            if (btn) btn.style.display = 'inline-flex';
        });

        async function installDesktopApp() {
            if (deferredPrompt) {
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                deferredPrompt = null;
                const btn = document.getElementById('pwaInstallBtn');
                if (btn) btn.style.display = 'none';
            }
        }

        async function saveHfTokenLive(tok) {
            if (!tok || !tok.trim()) return;
            try {
                const fd = new FormData();
                fd.append('hf_token', tok.trim());
                const res = await fetch('/api/save_hf_token', { method: 'POST', body: fd });
                if (res.ok) {
                    const b = document.getElementById('omnivoiceRuntimeBadge');
                    if (b) b.innerHTML = `✅ <strong>Hugging Face Token Saved:</strong> Authenticated 25x ZeroGPU Cloud OmniVoice quota unlocked + True Speaker Identity active.`;
                }
            } catch (_) {}
        }

        async function loadOmnivoiceStatus() {
            try {
                const res = await fetch('/api/omnivoice_status');
                if (!res.ok) return;
                const d = await res.json();
                const b = document.getElementById('omnivoiceRuntimeBadge');
                if (b && d.has_hf_token) {
                    b.innerHTML = `✅ <strong>HF Token Active (${d.masked_token}):</strong> 25x ZeroGPU Cloud OmniVoice quota enabled • Local Weights: ${d.local_ready ? 'Ready' : 'Using 2-Pass Pure-SE Local Fallback'}.`;
                }
            } catch (_) {}
        }

        // Initialize defaults
        loadSampleScript('podcast');
        populatePersonaSelect();
        populateClonePresetSelect();
        loadHistory();
        loadOmnivoiceStatus();
    </script>
</body>
</html>
"""

@app.get("/", response_class=HTMLResponse)
async def serve_index():
    return HTMLResponse(content=HTML_TEMPLATE)

@app.get("/api/history")
async def get_history():
    items = []
    candidates = list(OUTPUTS_DIR.glob("*.wav")) + list(OUTPUTS_DIR.glob("*.mp3")) + list(WORKSPACE_DIR.glob("*master*.wav")) + list(WORKSPACE_DIR.glob("*master*.mp3"))
    candidates = sorted(set(candidates), key=lambda p: p.stat().st_mtime, reverse=True)
    
    now = time.time()
    for p in candidates[:25]:
        stat = p.stat()
        diff = now - stat.st_mtime
        if diff < 60:
            time_ago = f"{int(diff)}s ago"
        elif diff < 3600:
            time_ago = f"{int(diff // 60)}m ago"
        elif diff < 86400:
            time_ago = f"{int(diff // 3600)}h ago"
        else:
            time_ago = f"{int(diff // 86400)}d ago"

        items.append({
            "name": p.name,
            "size_mb": f"{stat.st_size / (1024*1024):.2f}",
            "time_ago": time_ago,
            "url": f"/api/audio/{p.name}",
            "download_url": f"/api/download/{p.name}"
        })
    return items

@app.get("/api/personas")
async def get_personas():
    return JSONResponse(VOICE_PERSONAS)

@app.get("/api/audio/{filename}")
async def get_audio_stream(filename: str):
    file_path = OUTPUTS_DIR / filename
    if not file_path.exists():
        file_path = WORKSPACE_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Audio file not found")
    media_type = "audio/wav" if filename.endswith(".wav") else "audio/mpeg"
    return FileResponse(file_path, media_type=media_type)

@app.get("/api/download/{filename}")
async def download_audio(filename: str):
    file_path = OUTPUTS_DIR / filename
    if not file_path.exists():
        file_path = WORKSPACE_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Audio file not found")
    media_type = "audio/wav" if filename.endswith(".wav") else "audio/mpeg"
    return FileResponse(file_path, media_type=media_type, filename=filename)

@app.post("/api/analyze_sample")
async def analyze_sample_endpoint(
    audio_file: UploadFile = File(...),
    target_gender: str = Form("male"),
    target_accent: str = Form("american"),
    preferred_voice: str = Form("auto"),
):
    temp_path = UPLOADS_DIR / f"temp_sample_{uuid.uuid4().hex[:8]}_{audio_file.filename}"
    with open(temp_path, "wb") as f:
        shutil.copyfileobj(audio_file.file, f)
    clean_path = temp_path.with_suffix(".clean.wav")
    try:
        await asyncio.to_thread(preprocess_reference_audio, temp_path, clean_path)
        analysis = await asyncio.to_thread(
            analyze_reference_voice,
            clean_path,
            target_gender,
            preferred_voice,
            target_accent,
        )
        return JSONResponse(analysis)
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)
    finally:
        temp_path.unlink(missing_ok=True)
        clean_path.unlink(missing_ok=True)

@app.post("/api/transcribe_sample")
async def transcribe_sample_endpoint(audio_file: UploadFile = File(None)):
    temp_path = None
    clean_path = None
    try:
        if audio_file is not None and audio_file.filename:
            temp_path = UPLOADS_DIR / f"temp_tr_{uuid.uuid4().hex[:8]}_{audio_file.filename}"
            with open(temp_path, "wb") as f:
                shutil.copyfileobj(audio_file.file, f)
            src_audio = temp_path
        else:
            src_audio = None
            for cand in (WORKSPACE_DIR / "my_voice.wav", WORKSPACE_DIR / "reference_voice.wav"):
                if cand.exists():
                    src_audio = cand
                    break
            if src_audio is None:
                return JSONResponse({"error": "Please upload a reference voice audio file first."}, status_code=400)

        clean_path = UPLOADS_DIR / f"temp_tr_clean_{uuid.uuid4().hex[:8]}.wav"
        await asyncio.to_thread(preprocess_reference_audio, src_audio, clean_path)
        transcript = await asyncio.to_thread(_auto_transcribe_ref_faster_whisper, clean_path)
        return JSONResponse({"transcript": transcript})
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)
    finally:
        if temp_path:
            temp_path.unlink(missing_ok=True)
        if clean_path:
            clean_path.unlink(missing_ok=True)

@app.get("/api/omnivoice_status")
async def omnivoice_status_endpoint():
    tok = get_saved_hf_token()
    masked = f"{tok[:6]}...{tok[-4:]}" if (tok and len(tok) >= 12) else ("active" if tok else "")
    return JSONResponse({
        "local_ready": is_omnivoice_local_ready(),
        "has_hf_token": bool(tok),
        "masked_token": masked,
    })

@app.post("/api/save_hf_token")
async def save_hf_token_endpoint(hf_token: str = Form("")):
    ok = save_hf_token(hf_token)
    return JSONResponse({"status": "ok" if ok else "error", "has_hf_token": bool(get_saved_hf_token())})

@app.post("/api/generate")
async def start_generation_endpoint(
    script_text: str = Form(...),
    mode: str = Form("tts"),
    gender: str = Form("male"),
    persona: str = Form("andrew"),
    cadence_style: str = Form("podcast_legato"),
    pitch_str: str = Form(""),
    rate_str: str = Form(""),
    pause_ms: int = Form(240),
    smart_cache: str = Form("true"),
    clone_engine: str = Form("omnivoice"),
    clone_accent: str = Form("american"),
    clone_base_voice: str = Form("auto"),
    ref_text: str = Form(""),
    omnivoice_backend: str = Form("auto"),
    omnivoice_lang: str = Form("Auto"),
    omnivoice_steps: int = Form(32),
    omnivoice_guidance: float = Form(2.2),
    omnivoice_instruct: str = Form(""),
    omnivoice_hf_token: str = Form(""),
    ref_text_file: UploadFile = File(None),
    ref_audio: UploadFile = File(None)
):
    job_id = str(uuid.uuid4())
    use_cache = (smart_cache.lower() == "true")
    if omnivoice_hf_token and omnivoice_hf_token.strip():
        save_hf_token(omnivoice_hf_token.strip())

    resolved_ref_text = parse_uploaded_reference_transcript(ref_text)
    if not resolved_ref_text and ref_text_file is not None and ref_text_file.filename:
        raw_bytes = await ref_text_file.read()
        resolved_ref_text = parse_uploaded_reference_transcript(raw_bytes.decode("utf-8", errors="replace"))
    
    saved_ref_path = None
    if mode == "clone":
        if ref_audio is not None and ref_audio.filename:
            saved_ref_path = UPLOADS_DIR / f"{job_id}_{ref_audio.filename}"
            with open(saved_ref_path, "wb") as buffer:
                shutil.copyfileobj(ref_audio.file, buffer)
        else:
            for cand_ref in (WORKSPACE_DIR / "my_voice.wav", WORKSPACE_DIR / "reference_voice.wav"):
                if cand_ref.exists():
                    saved_ref_path = cand_ref
                    break

    engine_tag = f" ({clone_engine.upper()} • {clone_accent.upper()})" if mode == "clone" else ""
    JOBS[job_id] = {
        "progress": 5,
        "stage": "Queueing legato synthesis task...",
        "log": f"Job {job_id[:8]} queued. Mode: {mode.upper()}{engine_tag} | Gender: {gender.upper()} | Cadence: {cadence_style}",
        "status": "processing",
        "result": None,
        "events": []
    }

    asyncio.create_task(
        run_generation_task(
            job_id=job_id,
            script_text=script_text,
            mode=mode,
            gender=gender,
            persona_key=persona,
            cadence_style=cadence_style,
            custom_pitch=pitch_str,
            custom_rate=rate_str,
            pause_ms=pause_ms,
            use_cache=use_cache,
            clone_engine=clone_engine,
            clone_accent=clone_accent,
            clone_base_voice=clone_base_voice,
            ref_text=resolved_ref_text,
            omnivoice_backend=omnivoice_backend,
            omnivoice_lang=omnivoice_lang,
            omnivoice_steps=omnivoice_steps,
            omnivoice_guidance=omnivoice_guidance,
            omnivoice_instruct=omnivoice_instruct,
            ref_audio_path=saved_ref_path
        )
    )

    return {"job_id": job_id}

async def run_generation_task(
    job_id: str,
    script_text: str,
    mode: str,
    gender: str,
    persona_key: str,
    cadence_style: str,
    custom_pitch: str,
    custom_rate: str,
    pause_ms: int,
    use_cache: bool,
    clone_engine: str,
    clone_accent: str,
    clone_base_voice: str,
    ref_text: str,
    omnivoice_backend: str,
    omnivoice_lang: str,
    omnivoice_steps: int,
    omnivoice_guidance: float,
    omnivoice_instruct: str,
    ref_audio_path: Path
):
    def update_job(progress: int, stage: str, log: str = ""):
        if job_id in JOBS:
            JOBS[job_id]["progress"] = progress
            JOBS[job_id]["stage"] = stage
            if log:
                JOBS[job_id]["log"] = log

    try:
        is_omnivoice = (mode == "clone" and clone_engine.lower() == "omnivoice")
        style_cfg = CADENCE_STYLES.get(cadence_style.lower(), CADENCE_STYLES["podcast_legato"])
        legato_smoothing = bool(style_cfg.get("legato_smoothing", True))
        breath_ms = pause_ms if pause_ms > 0 else int(style_cfg["breath_pause_ms"])
        para_ms = max(breath_ms + 90, int(style_cfg["paragraph_pause_ms"]))

        if (mode == "clone" and clone_accent.lower() == "american") or style_cfg.get("stress_timed_american"):
            script_text = apply_general_american_phonetics_and_prosody(script_text)

        update_job(10, "Sculpting legato phrasing & breath arcs...", f"Applying {style_cfg['name']} prosody...")
        arcs = chunk_text_into_legato_arcs(
            script_text,
            target_words_per_chunk=46 if is_omnivoice else 64,
            min_words=26 if is_omnivoice else 38,
            max_words=62 if is_omnivoice else 88,
            legato_smoothing=legato_smoothing,
            preserve_omnivoice_tags=is_omnivoice,
        )
        chunks = [a["text"] for a in arcs]
        pause_kinds = [a["pause_after"] for a in arcs]
        update_job(15, f"Prepared {len(chunks)} fluid legato breath arcs", f"Segmented into {len(chunks)} multi-sentence legato arcs with natural breath bridges.")
        await asyncio.sleep(0.05)

        job_temp = WORKSPACE_TEMP / f"job_{job_id}"
        job_temp.mkdir(parents=True, exist_ok=True)

        warmth_db = 2.1
        presence_db = 1.5
        omnivoice_ref = None
        ov_speed = 0.98

        if mode == "tts":
            # TTS Persona Mode
            gender_pool = VOICE_PERSONAS.get(gender.lower(), VOICE_PERSONAS["male"])
            persona_data = gender_pool.get(persona_key.lower(), list(gender_pool.values())[0])
            voice_name = persona_data["voice"]
            pitch_str = normalize_pitch_str(custom_pitch if custom_pitch else persona_data.get("default_pitch", "+0Hz"))
            if custom_rate:
                rate_str = normalize_rate_str(custom_rate)
            else:
                rate_str = apply_cadence_rate_offset(persona_data.get("default_rate", "-2%"), int(style_cfg.get("rate_delta", 0)))
            warmth_db = float(persona_data.get("warmth_db", 2.1)) + float(style_cfg.get("warmth_boost", 0.0))
            presence_db = max(0.8, float(persona_data.get("presence_db", 1.5)) + float(style_cfg.get("presence_delta", 0.0)))
            ref_fp = f"tts_legato_v3_{gender}_{persona_key}_{cadence_style}"

            update_job(
                25,
                f"Persona Ready: {persona_data['name']}",
                f"Voice: {voice_name} | Pitch: {pitch_str} | Rate: {rate_str} | Style: {style_cfg['name']}"
            )
        else:
            # Voice Cloning Mode
            clean_ref = job_temp / "clean_reference.wav"
            update_job(20, "Conditioning reference audio...", "Applying 24kHz mono, silence trimming, and rumble cut...")
            if ref_audio_path and ref_audio_path.exists():
                await asyncio.to_thread(preprocess_reference_audio, ref_audio_path, clean_ref)
            else:
                cmd = ["ffmpeg", "-y", "-f", "lavfi", "-i", "sine=frequency=220:duration=4", "-ac", "1", "-ar", "24000", str(clean_ref)]
                await asyncio.to_thread(subprocess.run, cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)

            update_job(25, f"Calibrating {gender.upper()} register & {clone_accent.upper()} accent...", f"Locking {gender.upper()} vocal timbre & {clone_accent.upper()} pronunciation preset...")
            ref_analysis = await asyncio.to_thread(
                analyze_reference_voice,
                clean_ref,
                gender,
                clone_base_voice,
                clone_accent,
            )
            voice_name = ref_analysis["base_voice"]
            pitch_str = combine_pitch_offsets(int(ref_analysis.get("pitch_offset_hz", 0)), custom_pitch)
            rate_str = normalize_rate_str(custom_rate if (custom_rate and custom_rate != "+0%") else ref_analysis["rate_str"])
            warmth_db = float(ref_analysis.get("warmth_db", 2.0)) + float(style_cfg.get("warmth_boost", 0.0))
            presence_db = max(0.8, float(ref_analysis.get("presence_db", 1.5)) + float(style_cfg.get("presence_delta", 0.0)))

            if is_omnivoice:
                omnivoice_ref = job_temp / "omnivoice_ref_clip.wav"
                await asyncio.to_thread(prepare_omnivoice_reference, clean_ref, omnivoice_ref, 8.5, 10.0)
                ov_speed = rate_str_to_omnivoice_speed(rate_str)
                ref_fp = f"omnivoice_v4_{get_audio_fingerprint(clean_ref)}_{gender}_{clone_accent}_{voice_name}_{omnivoice_lang}_{omnivoice_instruct}_{omnivoice_steps}_{omnivoice_guidance}_{ov_speed}"
                update_job(
                    30,
                    f"OmniVoice Ready ({gender.upper()} • {ref_analysis['f0_median']:.0f}Hz • {clone_accent.upper()})",
                    f"True Identity Locked: {gender.upper()} ({ref_analysis['f0_median']:.1f} Hz) | Accent: {clone_accent.upper()} | Speed: {ov_speed}x"
                )
            else:
                ref_fp = f"clone_legato_v5_{get_audio_fingerprint(clean_ref)}_{gender}_{clone_accent}_{voice_name}_{cadence_style}"
                update_job(
                    30,
                    f"Voice Calibrated ({gender.upper()} • {clone_accent.upper()} • {ref_analysis['f0_median']:.1f} Hz)",
                    f"Active Preset: {voice_name} | Donor Pitch: {pitch_str} | Rate: {rate_str}"
                )

        if "engine" not in ACTIVE_CLONER_INSTANCES:
            ACTIVE_CLONER_INSTANCES["engine"] = VoiceClonePipeline(engine_name="adaptive", device="cpu")
        cloner = ACTIVE_CLONER_INSTANCES["engine"]

        chunk_files = []
        total_chunks = len(chunks)
        start_pct = 35
        end_pct = 85
        last_route_used = "omnivoice"

        for idx, chunk_text in enumerate(chunks, 1):
            if JOBS.get(job_id, {}).get("cancelled"):
                raise RuntimeError("Generation cancelled by user (completed arcs saved in Smart Cache).")
            arc_base_pct = int(start_pct + ((idx - 1) / total_chunks) * (end_pct - start_pct))
            curr_pct = int(start_pct + (idx / total_chunks) * (end_pct - start_pct))
            cache_key = compute_chunk_hash(
                chunk_text=chunk_text,
                ref_audio_fingerprint=ref_fp,
                engine="omnivoice_legato_v5" if is_omnivoice else "neural_legato_v5",
                voice_name="k2-fsa/OmniVoice" if is_omnivoice else voice_name,
                pitch_str=pitch_str,
                user_pitch=custom_pitch if mode == "clone" else "",
                rate_str=rate_str,
                ref_text=ref_text if is_omnivoice else "",
                language=omnivoice_lang if is_omnivoice else "",
                instruct=omnivoice_instruct if is_omnivoice else "",
                steps=omnivoice_steps if is_omnivoice else 0,
            )
            cached_file = CHUNK_CACHE_DIR / f"{cache_key}.wav"
            chunk_file = job_temp / f"chunk_{idx:03d}.wav"

            if use_cache and cached_file.exists() and cached_file.stat().st_size > 1000:
                update_job(curr_pct, f"Synthesizing legato arc {idx}/{total_chunks} [Cache HIT]", f"Arc #{idx:02d}: Reused from cache ({cache_key[:8]}).")
                shutil.copyfile(cached_file, chunk_file)
            elif is_omnivoice:
                arc_span = max(1, curr_pct - arc_base_pct)
                update_job(
                    arc_base_pct + 1,
                    f"OmniVoice cloning arc {idx}/{total_chunks} [{omnivoice_backend.upper()}]",
                    f"Arc #{idx:02d}/{total_chunks:02d}: {chunk_text[:55]}...",
                )

                def _make_arc_cb(base_p: int, span_p: int, arc_i: int):
                    def _cb(sub_frac: float, sub_stage: str, sub_log: str = ""):
                        live_p = min(base_p + span_p - 1, max(base_p + 1, int(base_p + sub_frac * span_p)))
                        stage_txt = f"Arc {arc_i}/{total_chunks} • {sub_stage}" if sub_stage else f"OmniVoice cloning arc {arc_i}/{total_chunks} [{omnivoice_backend.upper()}]"
                        update_job(live_p, stage_txt, sub_log)
                    return _cb

                last_route_used = await asyncio.to_thread(
                    cloner.synthesize_chunk_omnivoice,
                    text_chunk=chunk_text,
                    ref_audio_path=omnivoice_ref,
                    output_chunk_path=cached_file,
                    ref_text=ref_text,
                    language=omnivoice_lang,
                    instruct=omnivoice_instruct,
                    num_step=omnivoice_steps,
                    guidance_scale=omnivoice_guidance,
                    speed=ov_speed,
                    backend=omnivoice_backend,
                    legato_smoothing=legato_smoothing,
                    target_accent=clone_accent,
                    fallback_voice_name=voice_name,
                    fallback_pitch_str=pitch_str,
                    user_pitch_str=custom_pitch,
                    fallback_rate_str=rate_str,
                    fallback_gender=gender,
                    full_ref_audio_path=clean_ref,
                    total_arcs=total_chunks,
                    progress_cb=_make_arc_cb(arc_base_pct, arc_span, idx),
                )
                route_lbl = {
                    "omnivoice_cloud": "OmniVoice ZeroGPU Cloud",
                    "omnivoice_local": "OmniVoice Local PyTorch",
                    "local_vc_pro": "100% Local PyTorch CPU Turbo",
                }.get(last_route_used or "", "Local PyTorch")
                update_job(curr_pct, f"Completed arc {idx}/{total_chunks} [{route_lbl}]", f"Arc #{idx:02d}/{total_chunks:02d} cloned ({route_lbl}).")
                shutil.copyfile(cached_file, chunk_file)
            else:
                update_job(curr_pct, f"Synthesizing legato arc {idx}/{total_chunks} [Podcast Flow]", f"Arc #{idx:02d}: {chunk_text[:55]}...")
                await asyncio.to_thread(
                    cloner.synthesize_chunk_neural,
                    text_chunk=chunk_text,
                    voice_name=voice_name,
                    pitch_str=pitch_str,
                    rate_str=rate_str,
                    output_chunk_path=cached_file,
                    legato_smoothing=legato_smoothing
                )
                shutil.copyfile(cached_file, chunk_file)

            chunk_files.append(chunk_file)

        # Cosine Overlap-Add Legato Stitching with Organic Breath Bridges
        update_job(88, "Crossfading breath transitions (zero hard silences)...", f"Blending {len(chunk_files)} legato arcs with warm condenser breath cushions...")
        raw_stitched = job_temp / "raw_stitched.wav"
        await asyncio.to_thread(
            stitch_legato_segments,
            chunk_wav_paths=chunk_files,
            output_wav_path=raw_stitched,
            pause_kinds=pause_kinds,
            breath_pause_ms=breath_ms,
            paragraph_pause_ms=para_ms,
            sample_rate=24000
        )

        # Only run OpenVoice ToneColorConverter for the 'adaptive' hybrid engine;
        # OmniVoice already synthesized directly in the cloned speaker's identity.
        if mode == "clone" and not is_omnivoice and clean_ref.exists():
            update_job(92, "Cloning vocal timbre & locking gender register...", f"Running OpenVoice V2 conversion ({gender.upper()} register • {clone_accent.upper()} pronunciation)...")
            cloned_vc = job_temp / "cloned_vc_voiceover.wav"
            await asyncio.to_thread(
                apply_neural_voice_clone,
                raw_stitched,
                clean_ref,
                cloned_vc,
                guidance_to_openvoice_tau(omnivoice_guidance),
                10.0,
                gender,
                custom_pitch,
            )
            input_for_mastering = cloned_vc if (cloned_vc.exists() and cloned_vc.stat().st_size > 1000) else raw_stitched
        else:
            input_for_mastering = raw_stitched

        # Podcast-Host Studio Condenser Mastering Chain (-14 LUFS)
        update_job(96, "Applying warm podcast-host condenser mastering...", "75Hz Gentle Roll-off + 165Hz Chest Warmth + Silk Clarity + Optical Leveling + -14 LUFS...")
        timestamp = time.strftime("%Y%m%d_%H%M%S")
        prefix = "tts" if mode == "tts" else ("omnivoice" if is_omnivoice else "clone")
        master_wav = OUTPUTS_DIR / f"voiceover_{prefix}_{timestamp}.wav"
        master_mp3 = OUTPUTS_DIR / f"voiceover_{prefix}_{timestamp}.mp3"
        
        await asyncio.to_thread(
            master_voiceover,
            input_for_mastering,
            master_wav,
            warmth_db=warmth_db,
            presence_db=presence_db,
            is_cloned=(mode == "clone"),
        )

        try:
            mp3_cmd = ["ffmpeg", "-y", "-i", str(master_wav), "-ar", "48000", "-b:a", "192k", str(master_mp3)]
            await asyncio.to_thread(subprocess.run, mp3_cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
        except Exception:
            # If MP3 generation fails, fall back to master_wav
            if not master_mp3.exists():
                shutil.copyfile(master_wav, master_mp3)

        update_job(100, "Studio Mastering Complete!", f"Master audio ready: {master_wav.name}")
        JOBS[job_id]["status"] = "completed"
        JOBS[job_id]["result_url"] = f"/api/audio/{master_wav.name}"
        JOBS[job_id]["mp3_url"] = f"/api/audio/{master_mp3.name}"
        JOBS[job_id]["filename"] = master_wav.name

    except Exception as e:
        JOBS[job_id]["status"] = "failed"
        JOBS[job_id]["error"] = str(e)
        update_job(0, "Error during synthesis", f"Failed: {str(e)}")

@app.get("/api/progress/{job_id}")
async def stream_progress(job_id: str):
    if job_id not in JOBS:
        raise HTTPException(status_code=404, detail="Job not found")

    async def event_generator():
        last_progress = -1
        last_stage = ""
        last_log = ""
        last_keepalive = time.time()
        while True:
            job = JOBS.get(job_id)
            if not job:
                break

            changed = (
                job["progress"] != last_progress
                or job["stage"] != last_stage
                or job["log"] != last_log
                or job["status"] in ["completed", "failed"]
            )
            if changed:
                emit_log = job["log"] if job["log"] != last_log else ""
                last_progress = job["progress"]
                last_stage = job["stage"]
                last_log = job["log"]
                last_keepalive = time.time()
                payload = {
                    "progress": job["progress"],
                    "stage": job["stage"],
                    "log": emit_log,
                    "status": job["status"]
                }
                if job["status"] == "completed":
                    payload["result_url"] = job.get("result_url")
                    payload["mp3_url"] = job.get("mp3_url")
                    payload["filename"] = job.get("filename")
                    yield f"data: {json.dumps(payload)}\n\n"
                    break
                elif job["status"] == "failed":
                    payload["error"] = job.get("error", "Unknown error")
                    yield f"data: {json.dumps(payload)}\n\n"
                    break

                yield f"data: {json.dumps(payload)}\n\n"
            elif time.time() - last_keepalive >= 3.0:
                last_keepalive = time.time()
                yield ": keepalive\n\n"

            await asyncio.sleep(0.25)

    return StreamingResponse(event_generator(), media_type="text/event-stream")

@app.post("/api/cancel/{job_id}")
async def cancel_job_endpoint(job_id: str):
    if job_id in JOBS:
        JOBS[job_id]["cancelled"] = True
        JOBS[job_id]["stage"] = "Stopping after current step..."
        return JSONResponse({"status": "cancelling"})
    return JSONResponse({"status": "not_found"}, status_code=404)

@app.get("/api/status/{job_id}")
async def get_job_status(job_id: str):
    if job_id not in JOBS:
        raise HTTPException(status_code=404, detail="Job not found")
    job = JOBS[job_id]
    return JSONResponse({
        "progress": job.get("progress", 0),
        "stage": job.get("stage", ""),
        "log": job.get("log", ""),
        "status": job.get("status", "unknown"),
        "error": job.get("error"),
        "result_url": job.get("result_url"),
        "mp3_url": job.get("mp3_url"),
        "filename": job.get("filename"),
        "result": {
            "wav_filename": job.get("filename"),
            "mp3_filename": Path(job.get("mp3_url", "")).name if job.get("mp3_url") else None
        } if job.get("status") == "completed" else None
    })

if __name__ == "__main__":
    print("=" * 70)
    print(" VOICE CLONE STUDIO - WEB INTERFACE READY (DUAL MODE: CLONE + TTS)")
    print(" URL: http://localhost:7860")
    print("=" * 70)
    uvicorn.run(app, host="127.0.0.1", port=7860, log_level="info")
