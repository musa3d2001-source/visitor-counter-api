"""EP03 v2 «التقييم السرّي» — sound. Reads src/cues.json (the same timing table the picture uses) and writes
_work/full.wav (music + SFX) and _work/sfx.wav (SFX only), −14 LUFS, true peak ≤ −2.3 dBTP on the WAV, 48 kHz stereo.
Everything is synthesised by our own code (common/sfx.py); no samples, no voice. The music bed stops dead on the reveal.
Run:  py -3.12 18-pov-series/ep3-review/audio.py"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'common'))
from sfx import render_pov_mix, silly_groove, khaleeji_trap, SFX  # noqa: E402

MUSIC = {'silly_groove': silly_groove, 'khaleeji_trap': khaleeji_trap}
C = json.load(open(os.path.join(HERE, 'src', 'cues.json'), encoding='utf-8'))
sfx = []
for c in C['sfx']:
    assert c['sfx'] in SFX, c['sfx']
    sfx.append({k: v for k, v in c.items() if k in ('sfx', 't', 'gain', 'pan', 'args', 'align', 'verb')})
music = [dict(x=MUSIC[m['name']](**m.get('args', {})), t=m['t'], until=m.get('until'), gain=m.get('gain', 1.0),
              fade_out=m.get('fade_out', 0.015)) for m in C['music']]
W = os.path.join(HERE, '_work'); os.makedirs(W, exist_ok=True)
res = render_pov_mix(C['duration'], sfx, music, out_full=os.path.join(W, 'full.wav'), out_sfx=os.path.join(W, 'sfx.wav'),
                     duck_db=-1.5, ducks=[tuple(d) for d in C['ducks']], ceiling=-2.2)
print(f"cues: {len(sfx)} sfx; duration {C['duration']} s")
print('FULL', res['full'], ' SFX-ONLY', res['sfx'])
