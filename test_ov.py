from pathlib import Path
import time
import torch
import librosa
import soundfile as sf
import numpy as np

p = Path('openvoice_core/api.py')
txt = p.read_text(encoding='utf-8')
txt = txt.replace("if kwargs.get('enable_watermark', True):", "if False:")
if "kwargs.pop('enable_watermark', None)" not in txt:
    txt = txt.replace("super().__init__(*args, **kwargs)", "kwargs.pop('enable_watermark', None)\n        super().__init__(*args, **kwargs)")
p.write_text(txt, encoding='utf-8')

from openvoice_core.api import ToneColorConverter

t0 = time.time()
ckpt_dir = r'E:\VoiceOver\models_cache\openvoice_v2\converter'
converter = ToneColorConverter(f'{ckpt_dir}/config.json', device='cpu', enable_watermark=False)
converter.load_ckpt(f'{ckpt_dir}/checkpoint.pth')
print('Loaded ToneColorConverter in', round(time.time() - t0, 2), 's')

ref_path = 'workspace_temp/uploads/5907fb84-587a-4aa9-9df8-180d0b13e0a6_Recording (34).mp3'
y_ref, sr = librosa.load(ref_path, sr=22050)
intervals = librosa.effects.split(y_ref, top_db=28)
y_active = np.concatenate([y_ref[s:e] for s, e in intervals])
seg1 = 'workspace_temp/ref_seg1.wav'
seg2 = 'workspace_temp/ref_seg2.wav'
mid = len(y_active) // 2
sf.write(seg1, y_active[:mid], 22050)
sf.write(seg2, y_active[mid:], 22050)

t1 = time.time()
tgt_se = converter.extract_se([seg1, seg2])
src_se = converter.extract_se(['workspace_temp/test_p_35.mp3'])
print('Extracted speaker embeddings in', round(time.time() - t1, 2), 's')

for tau in [0.3, 0.5, 0.7]:
    t2 = time.time()
    out_wav = f'workspace_temp/test_openvoice_tau_{int(tau*10)}.wav'
    converter.convert(
        audio_src_path='workspace_temp/test_p_35.mp3',
        src_se=src_se,
        tgt_se=tgt_se,
        output_path=out_wav,
        tau=tau
    )
    print(f'Converted tau={tau} in {round(time.time() - t2, 2)}s -> {out_wav}')
