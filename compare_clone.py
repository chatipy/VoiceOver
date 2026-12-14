"""Generate a long cloned voiceover from a reference sample and compare it objectively to the sample."""
import sys, time, subprocess, shutil, json
from pathlib import Path
import numpy as np, librosa, soundfile as sf, torch

from local_voice_cloner import (
    chunk_text_by_breath_groups, analyze_reference_voice, preprocess_reference_audio,
    generate_room_tone, VoiceClonePipeline, apply_neural_voice_clone, master_voiceover,
    get_tone_converter, WORKSPACE_TEMP, normalize_pitch_str, normalize_rate_str,
)

REF = Path(sys.argv[1])
OUT = Path("workspace_temp/compare"); OUT.mkdir(parents=True, exist_ok=True)

SCRIPT = """A kitten can look perfectly healthy in the morning and become seriously ill within a few hours. Watch for changes in appetite, energy, and breathing. If your kitten stops eating, hides away, or feels unusually warm, call your veterinarian right away.
Keep the home quiet and warm, and never give human medicine without professional advice. Fresh water should always be within reach, and the litter box should be easy to enter.
In the first weeks of life, kittens cannot regulate their own body temperature. A soft blanket, a gentle heat source, and a calm room make an enormous difference. Handle them carefully, and wash your hands before and after every contact.
As they grow, offer small meals of high quality kitten food several times a day. Weigh them regularly, because steady weight gain is the clearest sign that everything is going well.
Playtime matters as much as food. Short, gentle sessions with soft toys build coordination and confidence, while rest in between keeps them from becoming overtired.
Finally, schedule vaccinations and a first checkup early. Prevention is always easier, cheaper, and kinder than treatment, and a healthy start shapes the cat they will become."""

t0 = time.time()
clean_ref = OUT / "clean_reference.wav"
preprocess_reference_audio(REF, clean_ref)
an = analyze_reference_voice(clean_ref, "auto")
print("Analysis:", json.dumps({k: (round(v, 2) if isinstance(v, float) else v) for k, v in an.items()}))

chunks = chunk_text_by_breath_groups(SCRIPT)
print("chunks:", len(chunks))
cloner = VoiceClonePipeline("adaptive", "cpu")
pause = OUT / "pause.wav"; generate_room_tone(320, pause)
files = []
for i, c in enumerate(chunks, 1):
    f = OUT / f"chunk_{i:03d}.wav"
    cloner.synthesize_chunk_neural(c, an["base_voice"], normalize_pitch_str(an["pitch_str"]),
                                   normalize_rate_str(an["rate_str"]), f)
    files.append(f)
    if i < len(chunks): files.append(pause)
    print(f"synth {i}/{len(chunks)}", flush=True)
lst = OUT / "concat.txt"
lst.write_text("".join(f"file '{str(p.resolve()).replace(chr(92), '/')}'\n" for p in files), encoding="utf-8")
raw = OUT / "raw.wav"
subprocess.run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(raw)],
               check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

cloned = OUT / "cloned.wav"
apply_neural_voice_clone(raw, clean_ref, cloned, 0.08)
final = OUT / "final_master.wav"
master_voiceover(cloned, final, warmth_db=an.get("warmth_db", 1.8), presence_db=an.get("presence_db", 2.2))
print(f"generation done in {time.time()-t0:.0f}s")

# ---------------- objective comparison ----------------
conv = get_tone_converter()

def se_of(path, max_clips=8):
    y, _ = librosa.load(str(path), sr=22050)
    iv = librosa.effects.split(y, top_db=30)
    clips = []
    for k, (s, e) in enumerate(iv):
        if e - s > 22050 * 1.5:
            p = OUT / f"_se_{Path(path).stem}_{k}.wav"
            sf.write(str(p), y[s:min(e, s + 22050 * 6)], 22050); clips.append(str(p))
    if len(clips) > max_clips:
        clips = [clips[i] for i in np.linspace(0, len(clips) - 1, max_clips).astype(int)]
    return conv.extract_se(clips).flatten()

def cos(a, b): return float(torch.nn.functional.cosine_similarity(a, b, dim=0))

def stats(path):
    y, sr = librosa.load(str(path), sr=22050)
    f0, _, _ = librosa.pyin(y[: 22050 * 90], fmin=70, fmax=400, sr=sr)
    f0 = f0[~np.isnan(f0)]
    cent = float(np.mean(librosa.feature.spectral_centroid(y=y, sr=sr)))
    on = librosa.onset.onset_detect(y=y, sr=sr, units="time")
    return dict(f0_med=float(np.median(f0)), f0_p10=float(np.percentile(f0, 10)), f0_p90=float(np.percentile(f0, 90)),
                centroid=cent, onset_rate=len(on) / (len(y) / sr), dur=len(y) / sr)

ref_se = se_of(clean_ref)
res = {}
for name, p in [("reference", clean_ref), ("stock_voice_before_clone", raw), ("cloned_after_vc", cloned), ("final_master", final)]:
    s = stats(p)
    s["se_cosine_to_reference"] = 1.0 if name == "reference" else cos(ref_se, se_of(p))
    res[name] = s
# consistency: first third vs last third of final audio (robotic drift check)
y, _ = librosa.load(str(final), sr=22050); n = len(y) // 3
for tag, seg in [("first_third", y[:n]), ("last_third", y[-n:])]:
    p = OUT / f"_{tag}.wav"; sf.write(str(p), seg, 22050)
    res[f"final_{tag}"] = dict(se_cosine_to_reference=cos(ref_se, se_of(p)), centroid=float(np.mean(librosa.feature.spectral_centroid(y=seg, sr=22050))))
(OUT / "report.json").write_text(json.dumps(res, indent=2))
print(json.dumps(res, indent=2))
