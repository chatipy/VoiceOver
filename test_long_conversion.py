import time, torch, librosa, soundfile as sf, numpy as np, psutil, os, subprocess
from pathlib import Path
from openvoice_core.api import ToneColorConverter
from local_voice_cloner import master_voiceover

ckpt_dir = Path(r'E:\VoiceOver\models_cache\openvoice_v2\converter')
converter = ToneColorConverter(str(ckpt_dir / 'config.json'), device='cpu', enable_watermark=False)
converter.load_ckpt(str(ckpt_dir / 'checkpoint.pth'))

job_dir = Path(r'E:\VoiceOver\workspace_temp\job_bc66c863-043d-4457-8ef2-35adb79f4759')
clean_ref = job_dir / 'clean_reference.wav'
y_ref, sr = librosa.load(str(clean_ref), sr=22050)
intervals = librosa.effects.split(y_ref, top_db=25)
segs = []
tmp_dir = Path('workspace_temp/full_46_test')
tmp_dir.mkdir(parents=True, exist_ok=True)
for i, (s, e) in enumerate(intervals):
    if (e - s) > 22050 * 1.0:
        p = str(tmp_dir / f'seg_{i}.wav')
        sf.write(p, y_ref[s:e], 22050)
        segs.append(p)
        if len(segs) >= 4:
            break
if not segs: segs = [str(clean_ref)]
tgt_se = converter.extract_se(segs)

chunk_files = sorted(job_dir.glob('chunk_*.wav'))
print(f'Total chunks to convert: {len(chunk_files)}')

src_se = converter.extract_se([str(chunk_files[0])])
t0 = time.time()
converted_chunks = []
pause_wav = job_dir / 'pause_320ms.wav'

for idx, chk in enumerate(chunk_files, 1):
    out_chk = tmp_dir / f'vc_{idx:03d}.wav'
    converter.convert(str(chk), src_se, tgt_se, str(out_chk), tau=0.08)
    converted_chunks.append(out_chk)
    if idx < len(chunk_files) and pause_wav.exists():
        converted_chunks.append(pause_wav)
    if idx % 10 == 0 or idx == len(chunk_files):
        mem_mb = psutil.Process(os.getpid()).memory_info().rss / (1024*1024)
        print(f'Converted {idx}/{len(chunk_files)} chunks... RAM used by process: {mem_mb:.1f} MB')

# Stitch
concat_txt = tmp_dir / 'concat.txt'
with open(concat_txt, 'w', encoding='utf-8') as f:
    for c in converted_chunks:
        safe = str(c.resolve()).replace('\\', '/')
        f.write(f"file '{safe}'\n")

stitched_wav = tmp_dir / 'stitched_cloned.wav'
subprocess.run(['ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', str(concat_txt), '-c', 'copy', str(stitched_wav)], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

master_wav = Path('studio_outputs/voiceover_long_46chunks_master.wav')
master_voiceover(stitched_wav, master_wav, warmth_db=1.8, presence_db=2.5)

print(f'FINISHED! Total time: {round(time.time() - t0, 1)}s. Master output: {master_wav} ({master_wav.stat().st_size} bytes)')
