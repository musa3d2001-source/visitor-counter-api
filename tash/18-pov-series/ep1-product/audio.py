"""POV EP1 PRODUCT: the two mixes, built from src/cues.json (the same file the page reads).
Run from anywhere:  python3 18-pov-series/ep1-product/audio.py
Writes _work/full.wav (music + SFX) and _work/sfx.wav (SFX only, no music), both 48 kHz stereo at -14 LUFS, TP <= -1.5 dBTP,
plus _work/cues-resolved.json (every cue with its absolute time) for the onset check."""
import os, sys, json
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.normpath(os.path.join(HERE, '..', 'common')))
from sfx import (SR, SFX, EC, TA, hit_offset, silly_groove, khaleeji_trap, render_pov_mix, tape_stop, stereo, n_)  # noqa: E402

C = json.load(open(os.path.join(HERE, 'src', 'cues.json')))
B = C['beats']
WORK = os.path.join(HERE, '_work')


def T(at, dt=0.0):
    return B[at] + dt


# ---------------------------------------------------------------------------------------------- SFX cues
cues, resolved = [], []
for c in C['sfx']:
    t = T(c['at'], c.get('dt', 0.0))
    args, align = c.get('args', {}), c.get('align', 'start')
    item = dict(sfx=c['sfx'], t=t, gain=c.get('gain', 1.0), pan=c.get('pan', 0.0), args=args, align=align)
    if c['sfx'] not in SFX:                             # a base-kit sound the POV table does not list (e.g. the atomiser 'spray')
        item = dict(x=stereo(getattr(TA, c['sfx'])(**args)), t=t, gain=c.get('gain', 1.0), pan=c.get('pan', 0.0))
    elif 'cut_at' in c:                                   # e.g. the womp-womp, cut dead by the record scratch
        x = np.asarray(SFX[c['sfx']](**args)); off = hit_offset(c['sfx'], **args) if align == 'hit' else 0.0
        keep = max(1, int(round((T(c['cut_at']) - (t - off)) * SR)))
        x = stereo(x)[:keep].copy(); fo = min(n_(0.012), len(x)); x[-fo:] *= np.linspace(1, 0, fo)[:, None]
        item = dict(x=x, t=t - off, gain=c.get('gain', 1.0), pan=c.get('pan', 0.0))
    cues.append(item)
    resolved.append(dict(sfx=c['sfx'], t=round(t, 4), align=align, what=c.get('what', '')))

# ---------------------------------------------------------------------------------------------- music
music = []
for m in C['music']:
    t0 = T(m['at'])
    if m['name'] == 'silly_groove':
        x = silly_groove(**m['args'])
        keep = int(round((T(m['until']) - t0) * SR)); seg = stereo(x)[:keep].copy()
        if m.get('tape_stop'): seg = tape_stop(seg, d=m['tape_stop'])          # the vibe dies as the post lands
        fo = n_(0.02); seg[-fo:] *= np.linspace(1, 0, fo)[:, None]
        music.append(dict(x=seg, t=t0, gain=m.get('gain', 1.0)))
    elif m['name'] == 'khaleeji_trap':
        until = T('end') + EC['snap'] if m.get('until_end_snap') else None
        music.append(dict(x=khaleeji_trap(**m['args']), t=t0, until=until, gain=m.get('gain', 1.0)))
ducks = [(T(d['at'], d.get('dt', 0.0)), d['db'], d['hold']) for d in C['ducks']]

os.makedirs(WORK, exist_ok=True)
res = render_pov_mix(C['duration'], cues, music, out_full=os.path.join(WORK, 'full.wav'), out_sfx=os.path.join(WORK, 'sfx.wav'), ducks=ducks)
json.dump(dict(full=res['full'], sfx=res['sfx'], cues=resolved), open(os.path.join(WORK, 'cues-resolved.json'), 'w'), ensure_ascii=False, indent=1)
print('cues:', len(cues), ' full:', res['full'], ' sfx:', res['sfx'])
