---
name: voiceover
description: Professional AI voiceover and neural voice cloning system with Podcast-Host Legato prosody and k2-fsa/OmniVoice zero-shot cloning (600+ languages). Generates warm, relaxed, resonant, human-like voiceover audio (WAV & MP3) where words connect smoothly with gentle pitch glides and natural breath pauses instead of hard silences. Prompts interactively for Mode (Direct TTS vs OmniVoice / OpenVoice Cloning), Voice Gender (Male/Female), Persona, Language, and Cadence Style. Triggered by /voiceover.
---

# /voiceover: Podcast-Legato Humanized Voiceover & OmniVoice Cloning Skill

This skill produces warm, human-like, broadcast-mastered voiceover audio (`-14 LUFS`, 48kHz WAV & 192kbps MP3) for any video, documentary, audiobook, podcast, explainer, or app across any workspace.

It runs on the local **Voice Cloning Studio** engine in `E:\VoiceOver`, supporting:
1. **Direct Podcast-Legato Neural TTS Personas** (`MultilingualNeural` & `ExpressiveNeural` conversational voices)
2. **`k2-fsa/OmniVoice` Zero-Shot Voice Cloning (`--engine omnivoice`)** — Diffusion Language Model zero-shot voice cloning across **600+ languages** from a 3–10s reference clip, with expressive non-verbal controls (`[laughter]`, `[sigh]`) and dual Cloud ZeroGPU / Local PyTorch execution
3. **Adaptive Neural + OpenVoice V2 Voice Cloning (`--engine adaptive`)** — Fast local tone-color transfer over F0-calibrated legato prosody

---

## System / Cloning Instruction & Acoustic-Accent Rules

When operating in **Voice Cloning Mode** (with `--accent american` default), enforce this exact **System / Cloning Instruction**:

> **Clone the vocal timbre, pitch, and resonance of the speaker in the attached reference audio, but render the speech in a natural, native General American accent. Do not replicate the Indian regional accent, syllable-timed rhythm, or retroflex consonants from the reference audio; apply my exact voice identity to standard American English phonetics.**

### Acoustic & Accent Rules
1. **Timbre-Only Extraction:** Extract only the speaker's biological vocal characteristics (vocal tract resonance, warmth, fundamental frequency $F_0$, and gravelly/breathy texture via sonorant/vowel-nucleus ranking) while decoupling regional pronunciation habits.
2. **General American Phonetics:** Render standard rhotic American English pronunciation (clear R-colored vowels, American alveolar flap-T in words like *water* or *better*, and natural American vowel diphthongization).
3. **American Stress-Timed Prosody:** Shift from syllable-timed pacing to natural American stress-timed cadence—emphasizing key content words and lightly reducing unstressed function words (*to, for, of, the*).
4. **Reference Alignment:** Support uploading (`.txt`, `.srt`, `.vtt`) or pasting the exact words spoken in the reference audio on **Voice Clone Studio** (`ref_text` / `ref_text_file`, or one-click Whisper auto-transcription via `/api/transcribe_sample`) so phoneme-to-timbre alignment is exact.
5. **Guidance Balance (`CFG 2.0–2.5`, Default `2.2`):** Use moderate-to-high speaker conditioning (`--omnivoice-guidance 2.2`, mapped to OpenVoice V2 `tau=0.28`) so the speaker's vocal identity remains unmistakable without over-locking onto the reference clip's regional accent patterns.

---

## Core Vocal Direction & Legato Prosody Standard

Every script prepared and synthesized through `/voiceover` MUST follow this core vocal standard:

> **Speak with a smooth, fluid, legato cadence where words connect naturally rather than stopping abruptly at commas or periods. Keep your vocal tone warm, relaxed, and resonant—like an experienced podcast host telling an engaging story—with soft, unhurried transitions between sentences, gentle pitch glides, and natural breath pauses instead of hard silences.**

### Script Preparation Rules (Before Calling TTS / Cloning)
1. **Strict VO Isolation:** Pass **only** spoken narration (`NARRATION (VO):` prose) to synthesis. Strip all `[ON SCREEN: ...]`, `SCENE VISUAL DESCRIPTION:`, `[SFX: ...]`, and markdown headings (`#`) so directives are never spoken aloud.
2. **Write for Smooth Legato Connection:**
   - Favor flowing, conversational clauses that glide naturally from one thought into the next instead of choppy, staccato 3-word fragments.
   - Avoid excessive ellipses (`...`), abrupt double-hyphens (`--`), semicolons (`;`), or mid-sentence colons (`:`) that force artificial full-stop pitch drops; use natural phrasing and gentle comma transitions instead.
   - **OmniVoice Expressive Tags:** When using `--engine omnivoice`, native non-verbal tags (`[laughter]`, `[sigh]`, `[confirmation-en]`, `[question-en]`, `[surprise-ah]`, `[surprise-oh]`) and CMU ARPABET phoneme overrides (`[B EY1 S]`) are automatically preserved!

---

## Interactive Configuration (`Mode`, `Cloning Engine`, `Gender & Persona`)

When the user invokes `/voiceover` without specifying all voice settings, use the `ask_question` tool (or a concise prompt) to let them choose:

### 1. Generation Mode & Cloning Engine
- **Direct TTS — Podcast & Storyteller Personas:** Next-gen conversational neural hosts with native legato word connection and micro-breaths.
- **Voice Cloning via `OmniVoice` (`k2-fsa/OmniVoice` · Recommended for Cloning):** State-of-the-art Diffusion LM zero-shot cloning supporting **600+ languages**, cross-lingual voice cloning, automatic 3–10s clean reference windowing, automatic Whisper ASR `ref_text` transcription (or manual `--ref-text`), and `--instruct` attribute hints.
  - **OmniVoice Backend (`--omnivoice-backend`):**
    - `auto` *(Default)*: Uses local GPU if present, or Official `k2-fsa/OmniVoice` ZeroGPU Cloud Turbo (`RTF ~0.025`, `0 MB` local RAM) with automatic fallback to 100% local CPU `omnivoice`.
    - `cloud`: Official `k2-fsa/OmniVoice` ZeroGPU Space via `gradio_client`.
    - `local`: 100% offline local PyTorch `OmniVoice.from_pretrained("k2-fsa/OmniVoice")` (`bfloat16` CPU / `float16` GPU, cached `VoiceClonePrompt` `.pt`).
- **Voice Cloning via `Adaptive + OpenVoice V2` (`--engine adaptive`):** Fast local F0-matched legato prosody + OpenVoice V2 `ToneColorConverter`.

### 2. Voice Gender & Persona Catalog (for Direct TTS)

#### Male Hosts & Storytellers (`--gender male`)
| Key | Persona Name | Neural Model | Vocal Tone & Best Fit |
| :--- | :--- | :--- | :--- |
| **`andrew`** *(Default)* | **Andrew · Podcast Host & Warm Storyteller** | `en-US-AndrewMultilingualNeural` | **Flagship Podcast Legato.** Smooth, fluid word connection, rich chest resonance, gentle pitch glides, and relaxed breath pauses. |
| **`brian`** | **Brian · Late-Night Podcast & Deep Baritone** | `en-US-BrianMultilingualNeural` | **Relaxed Resonant Baritone.** Velvety lower register with sincere, unhurried sentence transitions and close-miked warmth. |
| **`steffan`** | **Steffan · Smooth Audiobook & Essayist** | `en-US-SteffanNeural` | **Fluid Literary Narration.** Measured, flowing literary cadence for audiobooks, history, and biographies. |
| **`christopher`** | **Christopher · Engaging Documentary Host** | `en-US-ChristopherNeural` | **Warm Documentary Authority.** Articulate, resonant, and naturally curious. |
| **`roger`** | **Roger · Charismatic Show Host** | `en-US-RogerNeural` | **Resonant Broadcast Host.** Warm, charismatic radio/podcast presence with expressive pitch glides. |
| **`eric`** | **Eric · Cinematic & Resonant Narrator** | `en-US-EricNeural` | **Deep Cinematic Weight.** Grounded lower-mid presence with calm dramatic gravity. |
| **`guy`** | **Guy · Relaxed Everyday Companion** | `en-US-GuyNeural` | **Laid-Back Conversational.** Easygoing, friendly everyday companion tone. |
| **`ryan`** | **Ryan · Refined British Podcast Host** | `en-GB-RyanNeural` | **BBC Radio 4 Legato.** Smooth, cultured British documentary & podcast cadence. |
| **`thomas`** | **Thomas · Warm British Fireside Storyteller** | `en-GB-ThomasNeural` | **Gentle British Narrative.** Unhurried, soothing British storytelling tone. |
| **`william`** | **William · Warm Australian Conversationalist** | `en-AU-WilliamMultilingualNeural` | **Multilingual Australian Legato.** Effortless legato flow and relaxed warmth. |
| **`prabhat`** | **Prabhat · Global South Asian Storyteller** | `en-IN-PrabhatNeural` | **Warm Global English.** Melodic, relaxed South Asian English cadence. |
| **`pradeep`** | **Pradeep · Gentle Bengali Narrator** | `bn-BD-PradeepNeural` | **Smooth Bengali Narrative.** Warm, steady native Bengali storytelling voice. |

#### Female Hosts & Storytellers (`--gender female`)
| Key | Persona Name | Neural Model | Vocal Tone & Best Fit |
| :--- | :--- | :--- | :--- |
| **`ava`** *(Default)* | **Ava · Podcast Host & Intimate Storyteller** | `en-US-AvaMultilingualNeural` | **Flagship Podcast Legato.** Deeply human, smooth legato flow with warm vocal resonance and natural breath pauses. |
| **`emma`** | **Emma · Engaging Podcast & Narrative Host** | `en-US-EmmaMultilingualNeural` | **Expressive Conversational Legato.** Fluid, engaging podcast host delivery with authentic curiosity. |
| **`michelle`** | **Michelle · Velvety Audiobook & Fireside Host** | `en-US-MichelleNeural` | **Warm Literary Storyteller.** Soft, rounded, unhurried storytelling voice. |
| **`aria`** | **Aria · Poised Documentary Narrator** | `en-US-AriaNeural` | **Fluid Narrative Arc.** Expressive, confident narrative voice with smooth melodic pitch glides. |
| **`jenny`** | **Jenny · Warm Conversational Companion** | `en-US-JennyNeural` | **Friendly & Considerate.** Comforting, friendly conversational delivery. |
| **`ana`** | **Ana · Soft & Gentle Storyteller** | `en-US-AnaNeural` | **Light & Intimate.** Soft-spoken, delicate storytelling cadence. |
| **`sonia`** | **Sonia · Refined British Podcast Host** | `en-GB-SoniaNeural` | **Graceful British Legato.** Poised, warm British podcast and documentary voice. |
| **`libby`** | **Libby · Warm British Conversationalist** | `en-GB-LibbyNeural` | **Natural British Host.** Inviting, relaxed British conversational flow. |
| **`natasha`** | **Natasha · Warm Australian Host** | `en-AU-NatashaNeural` | **Relaxed Australian Flow.** Welcoming, unhurried Australian storytelling cadence. |
| **`neerja`** | **Neerja · Expressive South Asian Storyteller** | `en-IN-NeerjaExpressiveNeural` | **Expressive Global Legato.** Melodic, expressive South Asian English voice. |
| **`nabanita`** | **Nabanita · Warm Bengali Narrator** | `bn-BD-NabanitaNeural` | **Smooth Bengali Storyteller.** Warm, resonant native Bengali voice. |

### 3. Cadence & Vocal Delivery Profile (`--cadence-style`)
- **`podcast_legato`** *(Default / Recommended)*: Smooth, fluid legato cadence (`-2%` / `0.98x` unhurried pace, `+2.2dB` chest warmth, `240ms` crossfaded breath cushion, zero hard silences).
- **`american_stress_timed`**: General American stress-timed legato cadence—content-word emphasis, unstressed function-word reduction (*to, for, of, the*), rhotic R-colored vowels, and American flap-T.
- **`intimate_story`**: Deep, close-miked fireside storytelling (`-4%` pace, extra low-mid warmth, `280ms` lingering breath transitions).
- **`conversational`**: Effortless everyday conversational rhythm (`-1%` pace, `220ms` breath cushion).
- **`engaging_explainer`**: Poised, articulate documentary delivery (`+1%` pace, crisp diction).

### 4. Target Accent & Pronunciation Lock for Voice Cloning (`--accent`)
- **`american`** *(Default)*: **General American Timbre-Only Cloning** — extracts biological vocal timbre, pitch ($F_0$), warmth, and gravelly/breathy texture while rendering 100% rhotic General American English phonetics, flap-T, and stress-timed prosody (`CFG 2.2`).
- **`british`**: Refined British English pronunciation in the user's cloned vocal timbre.
- **`australian`**: Warm Australian English pronunciation in the user's cloned vocal timbre.
- **`indian`**: South Asian / Indian English pronunciation.
- **`sample`**: Keeps the recorded sample's original native accent (ideal for 600+ multilingual languages).

---

## Execution Procedures (From Any Workspace)

### 1. Voice Cloning with `k2-fsa/OmniVoice` (General American Timbre-Only + 600+ Languages)

> **Best Practice:** Provide a clean **3–10 second** reference voice clip and (when available) `--ref-text` or `--ref-text-file` with the exact words spoken in the reference audio for frame-accurate **Reference Alignment**.

```powershell
python "E:\VoiceOver\local_voice_cloner.py" `
    --mode "clone" `
    --engine "omnivoice" `
    --gender "male" `
    --accent "american" `
    --persona "auto" `
    --omnivoice-backend "auto" `
    --omnivoice-steps 32 `
    --omnivoice-guidance 2.2 `
    --language "English" `
    --cadence-style "american_stress_timed" `
    --ref-audio "./my_voice.wav" `
    --ref-text-file "./my_voice_transcript.txt" `
    --script "./script.txt" `
    --output "./voiceover_master.wav"
```

*(Optional flags: `--ref-text "Exact spoken words..."`, `--persona steffan` / `andrew` / `roger`, `--accent sample` to keep original sample accent, `--omnivoice-backend "local"`).*

### 2. Direct Podcast-Legato TTS Persona

```powershell
python "E:\VoiceOver\local_voice_cloner.py" `
    --mode "tts" `
    --gender "male" `
    --persona "andrew" `
    --cadence-style "podcast_legato" `
    --script "./script.txt" `
    --output "./voiceover_master.wav"
```

### 3. Adaptive + OpenVoice V2 Voice Cloning (General American Timbre-Only)

```powershell
python "E:\VoiceOver\local_voice_cloner.py" `
    --mode "clone" `
    --engine "adaptive" `
    --gender "male" `
    --accent "american" `
    --persona "auto" `
    --omnivoice-guidance 2.2 `
    --cadence-style "american_stress_timed" `
    --ref-audio "./my_voice.wav" `
    --script "./script.txt" `
    --output "./voiceover_master.wav"
```

Export companion 192kbps MP3:
```powershell
ffmpeg -y -i "./voiceover_master.wav" -ar 48000 -b:a 192k "./voiceover_master.mp3"
```

### 4. Local Studio HTTP API (`http://localhost:7860`)

If `http://localhost:7860/api/health` returns `200 OK`:
1. `POST http://localhost:7860/api/generate` with form fields:
   - `script_text`, `mode` (`clone` or `tts`), `gender` (`male` or `female` — strictly locked), `clone_engine` (`omnivoice` or `adaptive`), `clone_accent` (`american`, `british`, `australian`, `indian`, `sample`), `clone_base_voice` (`auto` or neural model ID), `cadence_style` (`podcast_legato` or `american_stress_timed`), `omnivoice_backend` (`auto` | `cloud` | `local`), `omnivoice_lang` (`Auto`, `English`, etc.), `omnivoice_steps` (`32`), `omnivoice_guidance` (`2.2` within `2.0–2.5`), `omnivoice_instruct`, `ref_text` (or `ref_text_file` upload), and `ref_audio` file upload.
   - Optional helper: `POST http://localhost:7860/api/transcribe_sample` (`audio_file`) extracts exact spoken reference words locally for **Reference Alignment**.
2. Poll `GET http://localhost:7860/api/status/{job_id}` until `status == "completed"`.
3. Download `/api/audio/{filename}` (`.wav`) and `mp3_url` (`.mp3`) into the target workspace.
