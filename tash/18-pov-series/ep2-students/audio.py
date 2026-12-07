"""POV EP2 «طشّ للطلاب» — sound. Reads src/cues.json (the same timing table the picture uses) and writes
_work/full.wav (music + SFX) and _work/sfx.wav (SFX only, no music), both −14 LUFS, TP ≤ −1.5 dBTP, 48 kHz stereo.
Everything is synthesised by our own code (common/sfx.py on top of _system/audio/tashaudio.py); no samples, no voice.
Run from anywhere:  python3 18-pov-series/ep2-students/audio.py"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'common'))
from sfx import render_pov_mix, silly_groove, khaleeji_trap, SFX  # noqa: E402
import numpy as np  # noqa: E402

# EP2 local tweak (the kit is untouched): the wink 'ting' had a one-sample attack (a full-band click line in the
# spectrogram). Give it a 3 ms raised-cosine fade-in. SFX is the kit's registry dict, so render_pov_mix picks this up.
_ting_kit = SFX['ting']
def _ting_soft(**args):
    x = np.array(_ting_kit(**args), dtype=float); n = int(round(0.003 * 48000))
    ramp = 0.5 - 0.5 * np.cos(np.pi * np.arange(n) / n)
    x[:n] *= ramp[:, None] if x.ndim == 2 else ramp
    return x
SFX['ting'] = _ting_soft

MUSIC = {'silly_groove': silly_groove, 'khaleeji_trap': khaleeji_trap}
C = json.load(open(os.path.join(HERE, 'src', 'cues.json'), encoding='utf-8'))

sfx = []
for c in C['sfx']:
    assert c['sfx'] in SFX, c['sfx']
    sfx.append({k: v for k, v in c.items() if k in ('sfx', 't', 'gain', 'pan', 'args', 'align', 'verb')})

music = [dict(x=MUSIC[m['name']](**m.get('args', {})), t=m['t'], until=m.get('until'), gain=m.get('gain', 1.0))
         for m in C['music']]
ducks = [tuple(d) for d in C['ducks']]

W = os.path.join(HERE, '_work')
res = render_pov_mix(C['duration'], sfx, music, out_full=os.path.join(W, 'full.wav'), out_sfx=os.path.join(W, 'sfx.wav'),
                     duck_db=-4.0, ducks=ducks)
print(f"cues: {len(sfx)} sfx, {len(music)} music beds, {len(ducks)} ducks; duration {C['duration']} s")
print('FULL', res['full'], ' SFX-ONLY', res['sfx'])
