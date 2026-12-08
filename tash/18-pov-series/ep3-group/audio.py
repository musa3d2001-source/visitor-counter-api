"""POV EP03 «ارحم ملف القروب.» — sound. Reads src/cues.json (the same timing table the picture uses) and writes
_work/full.wav (music + SFX) and _work/sfx.wav (SFX only, no music), both −14 LUFS, WAV TP ≤ −2.3 dBTP so the AAC in the MP4s stays ≤ −1.5 dBTP, 48 kHz stereo.
Everything is synthesised by our own code (common/sfx.py on top of _system/audio/tashaudio.py); no samples, no voice.
The shared kit is NOT modified: the two local tweaks below are registered into the kit's SFX/HIT dicts at runtime only.
Run from anywhere:  py -3.12 18-pov-series/ep3-group/audio.py"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'common'))
from sfx import render_pov_mix, silly_groove, khaleeji_trap, SFX, HIT  # noqa: E402
import numpy as np  # noqa: E402
from scipy.signal import resample_poly  # noqa: E402

SR = 48000

# 1) the wink 'ting' (as in EP2): a 3 ms raised-cosine fade-in instead of a one-sample attack (no full-band click line).
_ting_kit = SFX['ting']
def _ting_soft(**args):
    x = np.array(_ting_kit(**args), dtype=float); n = int(round(0.003 * SR))
    ramp = 0.5 - 0.5 * np.cos(np.pi * np.arange(n) / n)
    x[:n] *= ramp[:, None] if x.ndim == 2 else ramp
    return x
SFX['ting'] = _ting_soft

# 2) 'dust_puff_hi': the second cursor's poof, the kit's dust_puff pitched up ~4 semitones (played 1.26× faster by
#    resampling 4:5 → shorter, brighter), so the two poofs 0.15 s apart read as two different people leaving.
def dust_puff_hi(**args):
    x = np.array(SFX['dust_puff'](**args), dtype=float)
    y = resample_poly(x, 4, 5, axis=0)
    return y
SFX['dust_puff_hi'] = dust_puff_hi
HIT['dust_puff_hi'] = HIT.get('dust_puff', 0.02) * 0.8

MUSIC = {'silly_groove': silly_groove, 'khaleeji_trap': khaleeji_trap}
C = json.load(open(os.path.join(HERE, 'src', 'cues.json'), encoding='utf-8'))

sfx = []
for c in C['sfx']:
    assert c['sfx'] in SFX, c['sfx']
    sfx.append({k: v for k, v in c.items() if k in ('sfx', 't', 'gain', 'pan', 'args', 'align', 'verb')})

music = [dict(x=MUSIC[m['name']](**m.get('args', {})), t=m['t'], until=m.get('until'), gain=m.get('gain', 1.0),
              fade_out=m.get('fade_out', 0.015)) for m in C['music']]
ducks = [tuple(d) for d in C['ducks']]

W = os.path.join(HERE, '_work')
os.makedirs(W, exist_ok=True)
res = render_pov_mix(C['duration'], sfx, music, out_full=os.path.join(W, 'full.wav'), out_sfx=os.path.join(W, 'sfx.wav'),
                     duck_db=-4.0, ducks=ducks, ceiling=-2.2)
# ceiling −2.2 (kit default −1.5): the delivery is AAC, and the encoder re-builds the limited transients up to ~0.6 dB
# hotter (measured: boing 0.50 s, slam 1.80, scratch 5.64, logo snap 10.94). −2.2 on the WAV keeps the MP4s ≤ −1.5 dBTP.
print(f"cues: {len(sfx)} sfx, {len(music)} music beds, {len(ducks)} ducks; duration {C['duration']} s")
print('FULL', res['full'], ' SFX-ONLY', res['sfx'])
