import asyncio
import os
import edge_tts
import librosa
import numpy as np

async def test_adaptive_clone():
    # 1. Analyze reference voice
    ref_audio = "voiceover_master.wav"
    y, sr = librosa.load(ref_audio, sr=24000, duration=15)
    f0, voiced_flag, _ = librosa.pyin(y, fmin=librosa.note_to_hz('C2'), fmax=librosa.note_to_hz('C7'), sr=sr)
    f0_clean = f0[~np.isnan(f0)]
    f0_med = float(np.median(f0_clean)) if len(f0_clean) > 0 else 125.0
    print(f"Reference voice F0 median: {f0_med:.1f} Hz")

    # Match voice profile
    if f0_med < 140:
        base_voice = "en-US-AndrewMultilingualNeural" # Natural warm male
        base_f0 = 115.0
    elif f0_med < 175:
        base_voice = "en-US-BrianMultilingualNeural"  # Deep conversational
        base_f0 = 135.0
    elif f0_med < 210:
        base_voice = "en-US-AvaMultilingualNeural"    # Natural warm female
        base_f0 = 190.0
    else:
        base_voice = "en-US-EmmaMultilingualNeural"   # Expressive female
        base_f0 = 220.0

    pitch_offset = int(f0_med - base_f0)
    pitch_str = f"{pitch_offset:+d}Hz" if pitch_offset != 0 else "+0Hz"
    print(f"Matched base voice: {base_voice} with pitch offset {pitch_str}")

    # Build natural humanized SSML
    text = "What if your cat isn't enjoying those cuddles as much as you think? It may be purring... yet quietly showing subtle signs that it wants you to stop."
    # Convert punctuation to natural pauses
    ssml_text = text.replace("...", '<break time="320ms"/>').replace("—", '<break time="180ms"/>')
    ssml = f"""<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">
        <voice name="{base_voice}">
            <prosody pitch="{pitch_str}" rate="-2%">
                {ssml_text}
            </prosody>
        </voice>
    </speak>"""

    out_file = "test_cloned_human.mp3"
    comm = edge_tts.Communicate(text=ssml, voice=base_voice)
    await comm.save(out_file)
    print(f"Generated cloned voice sample: {out_file} ({os.path.getsize(out_file)} bytes)")

asyncio.run(test_adaptive_clone())
