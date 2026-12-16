import { CADENCE_STYLES, VOICE_PERSONAS } from "./catalog.js";

export function renderStudioHtml(): string {
  const personasJson = JSON.stringify(VOICE_PERSONAS);
  const cadenceStylesJson = JSON.stringify(CADENCE_STYLES);

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Voice Clone Studio</title>
    <meta name="description" content="Adaptive Voice Cloning & Direct Text-to-Speech Studio with curated podcast personas, legato cadence sculpting, and broadcast EBU R128 studio mastering.">
    <meta property="og:title" content="Voice Clone Studio">
    <meta property="og:description" content="Adaptive Voice Cloning & Direct Text-to-Speech Studio with curated podcast personas, legato cadence sculpting, and broadcast EBU R128 studio mastering.">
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
            flex-wrap: wrap;
            gap: 16px;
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
            flex-wrap: wrap;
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

        .mode-switcher {
            display: flex;
            gap: 8px;
            background: var(--bg-surface);
            border: 1px solid var(--border);
            border-radius: 14px;
            padding: 6px;
            margin-bottom: 24px;
            width: fit-content;
            flex-wrap: wrap;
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
            gap: 12px;
            flex-wrap: wrap;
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
            flex-wrap: wrap;
        }

        .btn-ghost, .chip-btn {
            background: transparent;
            border: 1px solid var(--border);
            color: var(--text-muted);
            padding: 6px 12px;
            border-radius: 8px;
            font-size: 12px;
            cursor: pointer;
            transition: all 0.2s;
        }

        .btn-ghost:hover, .chip-btn:hover {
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

        @media (max-width: 640px) {
            .grid-2 {
                grid-template-columns: 1fr;
            }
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

        select, input[type="text"], input[type="password"] {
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
            color: #fff;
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
            text-decoration: none;
        }

        .history-btn:hover {
            border-color: var(--accent);
            color: var(--accent);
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
                <button id="pwaInstallBtn" onclick="installDesktopApp()" style="display:none; background:rgba(99,102,241,0.25); border:1px solid rgba(99,102,241,0.5); color:#c7d2fe; border-radius:9999px; padding:4px 12px; font-size:12px; font-weight:600; cursor:pointer; align-items:center; gap:6px; transition:0.2s;">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                    Install Desktop App
                </button>
                <span class="pill-badge dot">Node.js Studio Engine</span>
                <span class="pill-badge">EBU R128 (-14 LUFS)</span>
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

                    <div class="gender-selector">
                        <button type="button" class="gender-btn active" id="btnMale" onclick="selectGender('male')">
                            <span>🎙️</span> Male Hosts & Storytellers (12)
                        </button>
                        <button type="button" class="gender-btn" id="btnFemale" onclick="selectGender('female')">
                            <span>🎙️</span> Female Hosts & Storytellers (11)
                        </button>
                    </div>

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
                        <span id="refStatus" style="font-size: 12px; color: var(--accent);">Engine: OmniVoice (Adaptive)</span>
                    </div>

                    <div class="form-group">
                        <label>Select Voice Cloning Engine</label>
                        <div class="gender-selector">
                            <button type="button" class="gender-btn active" id="btnEngineOmnivoice" onclick="selectCloneEngine('omnivoice')">
                                <span>🌍</span> OmniVoice (Cross-Accent)
                            </button>
                            <button type="button" class="gender-btn" id="btnEngineAdaptive" onclick="selectCloneEngine('adaptive')">
                                <span>🎯</span> Adaptive Pitch + Neural
                            </button>
                        </div>
                        <div id="cloneEngineDesc" class="persona-desc-card" style="margin-top: 10px; font-size: 12.5px;">
                            <strong>🌍 Cross-Accent Adaptive Cloning:</strong> Calibrates fundamental frequency (F0) from your reference sample while locking your selected <strong>Gender</strong> and <strong>Target Accent</strong> with studio condenser mastering.
                        </div>
                    </div>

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

                    <div id="cloningDirectiveBox" class="persona-desc-card" style="margin-bottom: 14px; font-size: 12px; border-left: 3px solid var(--accent); line-height: 1.5;">
                        <strong>🎯 Active System / Cloning Instruction (General American Timbre-Only):</strong><br>
                        Calibrate biological vocal pitch (F0), warmth, and resonance from the reference sample while rendering standard rhotic General American phonetics and American stress-timed prosody at <strong>CFG 2.0–2.5</strong>.
                    </div>

                    <div id="omnivoiceOptionsBox" style="margin-bottom: 14px; padding: 14px; border-radius: 12px; background: rgba(99, 102, 241, 0.06); border: 1px solid rgba(99, 102, 241, 0.22);">
                        <div class="grid-2">
                            <div class="form-group" style="margin-bottom: 10px;">
                                <label>Execution Backend</label>
                                <select id="omnivoiceBackendSelect">
                                    <option value="auto" selected>⚡ Auto (Adaptive Pitch + Neural)</option>
                                    <option value="local">💻 Adaptive Neural Turbo</option>
                                    <option value="cloud">☁️ Cloud Accent Preset</option>
                                </select>
                            </div>
                            <div class="form-group" style="margin-bottom: 10px;">
                                <label>Target Language</label>
                                <select id="omnivoiceLangSelect">
                                    <option value="Auto" selected>🌐 Auto-Detect Language</option>
                                    <option value="English">English</option>
                                    <option value="Bengali">Bengali (বাংলা)</option>
                                    <option value="Hindi">Hindi (हिन्दी)</option>
                                    <option value="Chinese">Chinese (中文)</option>
                                    <option value="Spanish">Spanish (Español)</option>
                                    <option value="French">French (Français)</option>
                                    <option value="German">German (Deutsch)</option>
                                    <option value="Standard Arabic">Arabic (العربية)</option>
                                    <option value="Portuguese">Portuguese</option>
                                    <option value="Japanese">Japanese (日本語)</option>
                                    <option value="Korean">Korean (한국어)</option>
                                </select>
                            </div>
                        </div>
                        <div class="grid-2">
                            <div class="form-group" style="margin-bottom: 10px;">
                                <label>Quality Steps (num_step)</label>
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
                        <div class="form-group" style="margin-bottom: 0;">
                            <label>Style / Accent Attribute Hint (Optional)</label>
                            <input type="text" id="omnivoiceInstructInput" placeholder="Optional e.g. warm, low pitch">
                        </div>
                        <div id="omnivoiceRuntimeBadge" style="margin-top: 8px; font-size: 11.5px; color: var(--text-muted);">
                            🔒 <strong>Adaptive Calibration Active:</strong> Extracts reference F0 pitch contour and matches neural vocal register with FFmpeg broadcast mastering. No API keys required.
                        </div>
                    </div>

                    <div class="ref-box">
                        <div class="drop-zone" id="dropZone" onclick="document.getElementById('refAudioFile').click()">
                            <svg viewBox="0 0 24 24"><path d="M9 16h6v-6h4l-7-7-7 7h4zm-4 2h14v2H5z"/></svg>
                            <p id="dropZoneLabel">Drop your reference voice sample (WAV/MP3) here or click to browse</p>
                            <span>Extracts fundamental frequency (F0), vocal pitch, cadence, and register profile</span>
                            <input type="file" id="refAudioFile" accept="audio/*" style="display: none;" onchange="handleFileSelect(this)">
                        </div>
                    </div>

                    <div id="acousticAnalysisBox" class="persona-desc-card" style="display: none; margin-top: 14px; border-left: 3px solid var(--primary);">
                        <div id="acousticAnalysisContent">Analyzing reference audio...</div>
                    </div>

                    <div class="form-group" style="margin-top: 14px; margin-bottom: 0;">
                        <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px; flex-wrap: wrap;">
                            <label style="margin-bottom: 0;">Reference Alignment — Exact Words Spoken in Reference Audio</label>
                            <div style="display: flex; gap: 6px;">
                                <button type="button" class="chip-btn" onclick="document.getElementById('refTextFile').click()" title="Upload .txt, .srt, .vtt, or .md transcript">📄 Upload Transcript (.txt/.srt)</button>
                                <button type="button" class="chip-btn" id="autoTranscribeBtn" onclick="autoTranscribeSample()" title="Extract spoken words">✨ Auto-Transcribe Sample</button>
                                <input type="file" id="refTextFile" accept=".txt,.srt,.vtt,.md,text/plain" style="display: none;" onchange="handleRefTranscriptUpload(this)">
                            </div>
                        </div>
                        <textarea id="refText" rows="2" style="min-height: 62px; height: auto; font-size: 13px; padding: 10px 12px;" placeholder="Upload (.txt/.srt) or paste the exact words spoken in your reference audio..."></textarea>
                        <div id="refTextStatus" style="font-size: 11.5px; color: var(--text-faint); margin-top: 4px;">Aligns exact reference words for acoustic calibration.</div>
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
                    Synthesize TTS & Master Audio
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
        const PERSONAS = ${personasJson};
        const CADENCE_STYLES = ${cadenceStylesJson};

        const SAMPLES = {
            podcast: "Have you ever noticed how the best storytellers never seem to rush a single word, yet you find yourself hanging on every sentence they speak?\\n\\nInstead of stopping abruptly at the end of an idea, one thought glides gently into the next, carried by a warm, relaxed rhythm and an easy breath. That subtle flow is what makes a voice feel truly human, inviting you to lean in, settle down, and stay with the story from beginning to end.",
            cat: "What if your cat isn't enjoying those cuddles quite as much as you think?\\n\\nIt may be purring softly, sitting right beside you, and even rubbing its head gently against your hand, while quietly showing subtle signs that it needs a little space. And when you learn to read those quiet signals, every moment of affection becomes deeper, calmer, and built on genuine trust.\\n\\nThe truth is, cats speak their own subtle language of comfort, where the smallest turn of an ear or a slow blink tells you far more than a loud purr ever could.",
            conversational: "Now here is the fascinating part about how we listen to stories, humans naturally connect with warmth, rhythm, and unhurried breathing far more than perfection.\\n\\nWhen words flow smoothly from one phrase into the next without harsh silences, our minds relax and picture every detail effortlessly."
        };

        let currentMode = 'tts';
        let currentGender = 'male';
        let currentCloneEngine = 'omnivoice';
        let currentRefFile = null;
        let currentRefTranscriptFile = null;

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
                    descEl.innerHTML = '<strong>🌍 Cross-Accent Adaptive Cloning:</strong> Calibrates fundamental frequency (F0) from your reference sample while locking your selected <strong>Gender</strong> and <strong>Target Accent</strong>.';
                }
                if (refStat && !currentRefFile) refStat.textContent = 'Engine: OmniVoice (Adaptive)';
            } else {
                if (btnAdap) btnAdap.classList.add('active');
                if (btnOmni) btnOmni.classList.remove('active');
                if (omniBox) omniBox.style.display = 'none';
                if (descEl) {
                    descEl.innerHTML = '<strong>🎯 Adaptive Pitch + Neural:</strong> Articulates native target-accent speech using your calibrated pitch register and broadcasts through the studio condenser mastering chain.';
                }
                if (refStat && !currentRefFile) refStat.textContent = 'Engine: Adaptive Pitch + Neural';
            }
        }

        const scriptInput = document.getElementById('scriptInput');
        const wordCount = document.getElementById('wordCount');
        const estDuration = document.getElementById('estDuration');

        scriptInput.addEventListener('input', () => {
            const text = scriptInput.value.trim();
            const words = text ? text.split(/\\s+/).length : 0;
            const chars = text.length;
            wordCount.textContent = words + ' words | ' + chars + ' chars';
            const seconds = Math.round(words / 2.4);
            estDuration.textContent = seconds + 's (~' + (seconds / 60).toFixed(1) + 'm)';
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
                generateBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg> Synthesize TTS & Master Audio';
            } else {
                tabClone.classList.add('active');
                tabTts.classList.remove('active');
                ttsPanel.style.display = 'none';
                clonePanel.style.display = 'block';
                generateBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg> Clone Voice & Master Studio Audio';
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

            const entries = Object.entries(pool).filter(([, d]) => !reqPrefix || d.voice.startsWith(reqPrefix));
            const finalEntries = entries.length ? entries : Object.entries(pool);

            const prevVal = cloneSelect.value;
            let html = '<option value="auto">✨ Auto-Match My Vocal Tone (' + (currentGender === 'male' ? 'Soft / Natural Male' : 'Natural Female') + ')</option>';
            for (const [, data] of finalEntries) {
                html += '<option value="' + data.voice + '">' + data.name + '</option>';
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
                    dirBox.innerHTML = '<strong>🎯 Active System / Cloning Instruction (General American Timbre-Only):</strong><br>Calibrate biological vocal pitch (F0), warmth, and resonance from the reference sample while rendering standard rhotic General American phonetics and American stress-timed prosody at <strong>CFG 2.0–2.5</strong>.';
                } else if (acc === 'sample') {
                    dirBox.innerHTML = '<strong>🎙️ Multilingual / Native Accent Preservation:</strong><br>Calibrates vocal pitch register while keeping your multilingual delivery style.';
                } else {
                    dirBox.innerHTML = '<strong>🌍 Cross-Accent Calibration (' + acc.toUpperCase() + '):</strong><br>Calibrates pitch & locked gender register while rendering native ' + acc.toUpperCase() + ' phonetics and cadence.';
                }
            }
            if (currentRefFile) {
                analyzeSampleAudio(currentRefFile);
            }
        }

        async function handleRefTranscriptUpload(input) {
            if (input.files && input.files[0]) {
                const file = input.files[0];
                currentRefTranscriptFile = file;
                const raw = await file.text();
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
                if (st) {
                    st.textContent = '';
                    const span = document.createElement('span');
                    span.style.color = 'var(--primary)';
                    span.appendChild(document.createTextNode('✅ Loaded Reference Alignment transcript from '));
                    const strong = document.createElement('strong');
                    strong.textContent = file.name;
                    span.appendChild(strong);
                    span.appendChild(document.createTextNode(' (' + cleaned.split(/\\s+/).filter(Boolean).length + ' words).'));
                    st.appendChild(span);
                }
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
            if (st) st.textContent = 'Checking transcription service...';
            try {
                const res = await fetch('/api/transcribe_sample', { method: 'POST', body: fd });
                const data = await res.json();
                if (res.ok && data.transcript) {
                    document.getElementById('refText').value = data.transcript;
                    if (st) st.innerHTML = '<span style="color: var(--primary);">✅ Extracted ' + data.transcript.split(/\\s+/).length + ' spoken words from sample.</span>';
                } else {
                    if (st) st.textContent = data.error || 'Paste or upload a .txt/.srt transcript for your sample.';
                }
            } catch {
                if (st) st.textContent = 'Could not auto-transcribe sample. Please paste or upload a .txt/.srt transcript.';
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
            personaSelect.innerHTML = Object.entries(pool).map(([key, data]) =>
                '<option value="' + key + '">' + data.name + ' — [' + (data.style_tag || 'Legato') + ']</option>'
            ).join('');
            updatePersonaInfo(true);
        }

        function updatePersonaInfo(syncSliders = false) {
            const personaKey = document.getElementById('personaSelect').value;
            const pool = PERSONAS[currentGender];
            const persona = pool[personaKey] || pool[Object.keys(pool)[0]];
            const descBox = document.getElementById('personaDescBox');
            const badge = document.getElementById('personaActiveBadge');

            badge.textContent = persona.name;
            const stylePill = persona.style_tag
                ? '<span style="display:inline-block; padding:2px 8px; border-radius:999px; background:rgba(99,102,241,0.16); color:var(--accent); font-size:11px; font-weight:600; margin-bottom:6px;">' + persona.style_tag + '</span><br>'
                : '';
            descBox.innerHTML = stylePill + '<strong>Podcast & Legato Profile:</strong> ' + persona.desc + '<br><small style="color:var(--text-faint); margin-top:6px; display:block;">Neural Model: ' + persona.voice + ' • Native Legato Pace: ' + persona.default_rate + ' • Warmth: +' + (persona.warmth_db || 2.1) + 'dB</small>';

            if (syncSliders) {
                const styleKey = document.getElementById('cadenceStyleSelect') ? document.getElementById('cadenceStyleSelect').value : 'podcast_legato';
                const styleObj = CADENCE_STYLES[styleKey] || CADENCE_STYLES['podcast_legato'];
                const baseRate = parseInt((persona.default_rate || '-2%').replace('%', '').replace('+', ''), 10) || -2;
                const basePitch = parseInt((persona.default_pitch || '+0Hz').replace('Hz', '').replace('+', ''), 10) || 0;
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
            const num = parseInt(val, 10);
            const str = num >= 0 ? '+' + num + '%' : num + '%';
            if (num === -2) document.getElementById('paceVal').textContent = 'Podcast Legato (-2%)';
            else if (num === -3) document.getElementById('paceVal').textContent = 'Unhurried (-3%)';
            else if (num === 0) document.getElementById('paceVal').textContent = 'Natural (0%)';
            else document.getElementById('paceVal').textContent = str;
        }

        function updatePitchVal(val) {
            const num = parseInt(val, 10);
            const str = num >= 0 ? '+' + num + 'Hz' : num + 'Hz';
            if (num === 0) document.getElementById('pitchVal').textContent = 'Natural (+0Hz)';
            else if (num === -1) document.getElementById('pitchVal').textContent = 'Warm (-1Hz)';
            else document.getElementById('pitchVal').textContent = str;
        }

        function setSelectedFileLabel(file) {
            const label = document.getElementById('dropZoneLabel');
            label.textContent = '';
            const strong = document.createElement('strong');
            strong.textContent = 'Selected: ';
            label.appendChild(strong);
            label.appendChild(document.createTextNode(file.name + ' (' + (file.size / 1024 / 1024).toFixed(2) + ' MB)'));
            document.getElementById('refStatus').textContent = 'Voice Sample Loaded: ' + file.name;
            document.getElementById('refStatus').style.color = 'var(--primary)';
        }

        function handleFileSelect(input) {
            if (input.files && input.files[0]) {
                currentRefFile = input.files[0];
                setSelectedFileLabel(currentRefFile);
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
                setSelectedFileLabel(currentRefFile);
                analyzeSampleAudio(currentRefFile);
            }
        });

        async function analyzeSampleAudio(file) {
            const box = document.getElementById('acousticAnalysisBox');
            const content = document.getElementById('acousticAnalysisContent');
            const accentVal = document.getElementById('cloneAccentSelect') ? document.getElementById('cloneAccentSelect').value : 'american';
            const presetVal = document.getElementById('cloneBaseVoiceSelect') ? document.getElementById('cloneBaseVoiceSelect').value : 'auto';
            box.style.display = 'block';
            content.textContent = '';
            const em = document.createElement('em');
            em.textContent = '🔬 Calibrating vocal pitch, ' + currentGender.toUpperCase() + ' register, and ' + accentVal.toUpperCase() + ' pronunciation preset...';
            content.appendChild(em);

            const showFallbackName = () => {
                content.textContent = '';
                const small = document.createElement('small');
                small.style.color = 'var(--text-faint)';
                small.textContent = 'Sample loaded: ' + file.name;
                content.appendChild(small);
            };

            const fd = new FormData();
            fd.append('audio_file', file);
            fd.append('target_gender', currentGender);
            fd.append('target_accent', accentVal);
            fd.append('preferred_voice', presetVal);
            try {
                const res = await fetch('/api/analyze_sample', { method: 'POST', body: fd });
                if (res.ok) {
                    const data = await res.json();
                    const toneDesc = data.is_soft_male ? 'Soft / Light-Tenor Male (True Pitch Preserved)' : currentGender.toUpperCase() + ' Register Locked';
                    content.textContent = '';

                    const addStrong = (parent, text) => {
                        const s = document.createElement('strong');
                        s.textContent = text;
                        parent.appendChild(s);
                    };

                    addStrong(content, 'Acoustic Calibration: ');
                    addStrong(content, toneDesc);
                    content.appendChild(document.createTextNode(' (Natural Pitch: '));
                    addStrong(content, Number(data.f0_median).toFixed(1) + ' Hz');
                    content.appendChild(document.createTextNode(') • Pronunciation: '));
                    addStrong(content, accentVal.toUpperCase());
                    content.appendChild(document.createElement('br'));

                    const small = document.createElement('small');
                    small.style.color = 'var(--text-faint)';
                    small.appendChild(document.createTextNode('Active Articulation Preset: '));
                    addStrong(small, String(data.base_voice || ''));
                    small.appendChild(document.createTextNode(' • Donor Calibration: '));
                    addStrong(small, String(data.pitch_str || ''));
                    content.appendChild(small);

                    document.getElementById('refStatus').textContent = currentGender.toUpperCase() + ' • ' + Number(data.f0_median).toFixed(0) + 'Hz • ' + accentVal.toUpperCase();
                } else {
                    showFallbackName();
                }
            } catch {
                showFallbackName();
            }
        }

        async function startGeneration() {
            const text = scriptInput.value.trim();
            const progressContainer = document.getElementById('progressContainer');
            const progressStage = document.getElementById('progressStage');
            const progressPercent = document.getElementById('progressPercent');
            const progressBarFill = document.getElementById('progressBarFill');
            const stageLog = document.getElementById('stageLog');
            const playerCard = document.getElementById('playerCard');

            if (!text) {
                progressContainer.style.display = 'block';
                progressStage.textContent = 'Please enter or paste a voiceover script first.';
                progressStage.style.color = 'var(--warning)';
                progressPercent.textContent = '0%';
                progressBarFill.style.width = '0%';
                stageLog.textContent = 'Script input is empty. Choose a sample script or paste your own text above.';
                return;
            }

            const generateBtn = document.getElementById('generateBtn');
            generateBtn.disabled = true;
            generateBtn.innerHTML = '<span>⏳</span> Synthesizing & Mastering...';

            progressContainer.style.display = 'block';
            playerCard.style.display = 'none';
            progressStage.textContent = 'Initializing synthesis...';
            progressStage.style.color = '';
            progressPercent.textContent = '0%';
            progressBarFill.style.width = '0%';
            stageLog.textContent = 'Starting ' + currentMode.toUpperCase() + ' voiceover pipeline...\\n';

            const paceInt = parseInt(document.getElementById('paceInput').value, 10);
            const rateStr = paceInt >= 0 ? '+' + paceInt + '%' : paceInt + '%';
            const pitchInt = parseInt(document.getElementById('pitchInput').value, 10);
            const pitchStr = pitchInt >= 0 ? '+' + pitchInt + 'Hz' : pitchInt + 'Hz';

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

                const eventSource = new EventSource('/api/progress/' + data.job_id);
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
                        progressBarFill.style.width = update.progress + '%';
                        progressPercent.textContent = update.progress + '%';
                    }
                    if (update.stage) {
                        progressStage.textContent = update.stage;
                    }
                    if (update.log && update.log !== lastDisplayedLog) {
                        lastDisplayedLog = update.log;
                        stageLog.textContent += update.log + '\\n';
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
                                const stRes = await fetch('/api/status/' + data.job_id);
                                if (stRes.ok) {
                                    notFoundCount = 0;
                                    applyJobUpdate(await stRes.json());
                                } else if (stRes.status === 404) {
                                    notFoundCount += 1;
                                    if (notFoundCount >= 2) {
                                        finishUiReset();
                                        progressStage.textContent = 'Session reset — click Generate again to resume.';
                                        progressStage.style.color = 'var(--warning)';
                                    }
                                }
                            } catch (_) {}
                        }, 1500);
                    }
                };
            } catch (err) {
                progressStage.textContent = 'Generation failed: ' + err.message;
                progressStage.style.color = 'var(--danger)';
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
                await fetch('/api/cancel/' + jid, { method: 'POST' });
            } catch (_) {}
        }

        function sanitizeApiUrl(url, expectedPrefix) {
            if (typeof url !== 'string' || !url.startsWith(expectedPrefix)) {
                return '#';
            }
            return url;
        }

        function showAudioPlayer(wavUrl, mp3Url, filename) {
            const playerCard = document.getElementById('playerCard');
            const audioPlayer = document.getElementById('audioPlayer');
            const currentAudioTitle = document.getElementById('currentAudioTitle');
            const downloadWavBtn = document.getElementById('downloadWavBtn');
            const downloadMp3Btn = document.getElementById('downloadMp3Btn');

            const safeWavUrl = sanitizeApiUrl(wavUrl, '/api/audio/');
            const safeMp3Url = sanitizeApiUrl(mp3Url || wavUrl, '/api/audio/');
            if (safeWavUrl === '#') return;

            currentAudioTitle.textContent = filename || 'voiceover_master.wav';
            audioPlayer.src = safeWavUrl;
            downloadWavBtn.href = safeWavUrl.replace('/api/audio/', '/api/download/');
            downloadMp3Btn.href = (safeMp3Url === '#' ? safeWavUrl : safeMp3Url).replace('/api/audio/', '/api/download/');

            playerCard.style.display = 'block';
            playerCard.scrollIntoView({ behavior: 'smooth' });
            audioPlayer.play().catch(() => {});
        }

        async function loadHistory() {
            const listEl = document.getElementById('historyList');
            try {
                const res = await fetch('/api/history');
                const items = await res.json();
                listEl.textContent = '';
                if (!Array.isArray(items) || !items.length) {
                    const empty = document.createElement('p');
                    empty.style.cssText = 'font-size: 13px; color: var(--text-faint); text-align: center; padding: 24px;';
                    empty.textContent = 'No audio renders yet.';
                    listEl.appendChild(empty);
                    return;
                }
                for (const item of items) {
                    const row = document.createElement('div');
                    row.className = 'history-item';

                    const info = document.createElement('div');
                    info.className = 'history-info';

                    const nameEl = document.createElement('div');
                    nameEl.className = 'history-name';
                    nameEl.title = String(item.name || '');
                    nameEl.textContent = String(item.name || '');

                    const metaEl = document.createElement('div');
                    metaEl.className = 'history-meta';
                    metaEl.textContent = String(item.size_mb || '0.00') + ' MB • ' + String(item.time_ago || '');

                    info.appendChild(nameEl);
                    info.appendChild(metaEl);

                    const playBtn = document.createElement('button');
                    playBtn.type = 'button';
                    playBtn.className = 'history-btn';
                    playBtn.title = 'Play on here';
                    playBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>';
                    playBtn.addEventListener('click', () => {
                        showAudioPlayer(item.url, item.url, item.name);
                    });

                    const dlLink = document.createElement('a');
                    dlLink.href = sanitizeApiUrl(item.download_url, '/api/download/');
                    dlLink.className = 'history-btn';
                    dlLink.title = 'Download';
                    dlLink.setAttribute('download', '');
                    dlLink.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>';

                    row.appendChild(info);
                    row.appendChild(playBtn);
                    row.appendChild(dlLink);
                    listEl.appendChild(row);
                }
            } catch {
                listEl.textContent = '';
                const errP = document.createElement('p');
                errP.style.cssText = 'font-size: 12px; color: var(--danger); text-align: center; padding: 12px;';
                errP.textContent = 'Failed to load history';
                listEl.appendChild(errP);
            }
        }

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
                await deferredPrompt.userChoice;
                deferredPrompt = null;
                const btn = document.getElementById('pwaInstallBtn');
                if (btn) btn.style.display = 'none';
            }
        }

        loadSampleScript('podcast');
        populatePersonaSelect();
        populateClonePresetSelect();
        loadHistory();
    </script>
</body>
</html>`;
}
