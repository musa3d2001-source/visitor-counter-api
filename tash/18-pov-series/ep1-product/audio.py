"""POV EP1 PRODUCT: the two mixes, built from src/cues.json (the same file the page reads).
Run from anywhere:  python3 18-pov-series/ep1-product/audio.py
Writes _work/full.wav (music + SFX) and _work/sfx.wav (SFX only, no music), both 48 kHz stereo at audio_target (-13.85 LUFS, so the MP4 measures -14.0), TP <= audio_ceiling (-2.8 dBTP, so the AAC in the MP4 stays <= -1.5),
plus _work/cues-resolved.json (every cue with its absolute time) for the onset check."""
import os, sys, json
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.normpath(os.path.join(HERE, '..', 'common')))
from sfx import (SR, SFX, EC, TA, hit_offset, silly_groove, khaleeji_trap, render_pov_mix, tape_stop, stereo, n_, lp, fade,  # noqa: E402
                 Mix, tick, pop, whoosh, tash_hit, _seed)

C = json.load(open(os.path.join(HERE, 'src', 'cues.json')))
B = C['beats']
WORK = os.path.join(HERE, '_work')


def T(at, dt=0.0):
    return B[at] + dt


# the end card is entered END_SKIP s into its own timeline (its first frame already shows the typing dots, not bare ink), so
# the picture's end-card clock starts at T_EC0 = end - END_SKIP and the sonic logo must follow that clock, not 'end'
END_SKIP = C.get('end_skip', 0.0)
T_EC0 = T('end') - END_SKIP


def sonic_logo_skip(skip):
    """sfx.sonic_logo_pov() entered `skip` s in: the same events at (EC time - skip); the ones before `skip` (the dots-in pop
    at 0.01 and tick 1 at 0.11, which the picture never shows) are dropped. Array starts at the end card's first frame (t = end).
    Returns (array, [(name, seconds from the array start)])."""
    m = Mix(EC['duration'] - skip, tail=2.0); ev = []
    if EC['dots_in'] + 0.01 >= skip: m.add(pop(300, 700, 0.08), EC['dots_in'] + 0.01 - skip, gain=0.35); ev.append(('logo_pop', EC['dots_in'] + 0.01 - skip))
    for k, t0 in enumerate(EC['ticks']):
        if t0 >= skip: m.add(tick([2200, 2500, 2800][k]), t0 - skip, gain=0.55, pan=[0.25, 0, -0.25][k]); ev.append((f'logo_tick{k + 1}', t0 - skip))
    _seed(41)
    w = whoosh(0.3, 500, 6000, pan_from=0.4, pan_to=-0.2, peak=0.6)
    m.add(w, max(0.0, EC['snap'] - 0.3 * 0.6 - 0.02 - skip), gain=0.45)
    m.add(tash_hit(), EC['snap'] - 0.004 - skip, gain=0.95); ev.append(('logo_hit', EC['snap'] - skip))
    m.add(pop(520, 1300, 0.06), EC['shadda_land'] - skip, gain=0.35); ev.append(('logo_shadda_pop', EC['shadda_land'] - skip))
    return m.buf.copy(), ev


# ---------------------------------------------------------------------------------------------- SFX cues
cues, resolved = [], []
for c in C['sfx']:
    t = T(c['at'], c.get('dt', 0.0))
    args, align = c.get('args', {}), c.get('align', 'start')
    item = dict(sfx=c['sfx'], t=t, gain=c.get('gain', 1.0), pan=c.get('pan', 0.0), args=args, align=align)
    if c['sfx'] == 'sonic_logo_pov' and END_SKIP > 0:   # the logo follows the end card's clock (entered END_SKIP s in)
        x, ev = sonic_logo_skip(END_SKIP)
        item = dict(x=stereo(x), t=t, gain=c.get('gain', 1.0), pan=c.get('pan', 0.0))
        resolved.extend(dict(sfx=nm, t=round(t + dt_, 4), align='start', what='sonic logo (end card entered %.2f s in)' % END_SKIP) for nm, dt_ in ev)
    elif c['sfx'] not in SFX:                           # a base-kit sound the POV table does not list (e.g. the atomiser 'spray')
        item = dict(x=stereo(getattr(TA, c['sfx'])(**args)), t=t, gain=c.get('gain', 1.0), pan=c.get('pan', 0.0))
    elif 'soften' in c:                                 # AAC-safe transient: low-pass + 1.5 ms attack (a raw click overshoots ~2.5 dB after AAC)
        off = hit_offset(c['sfx'], **args) if align == 'hit' else 0.0
        x = fade(lp(stereo(np.asarray(SFX[c['sfx']](**args))), c['soften']), 0.0015, 0.01)
        item = dict(x=x, t=t - off, gain=c.get('gain', 1.0), pan=c.get('pan', 0.0))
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
        snap = T_EC0 + EC['snap']                       # the picture's snap (the 'طشّ' hit)
        until = snap if m.get('until_end_snap') else None
        music.append(dict(x=khaleeji_trap(**m['args']), t=t0, until=until, gain=m.get('gain', 1.0)))
        tl = m.get('tail')
        if tl:                                          # the groove carries on under the end card: same beat, low-passed, quiet
            a = dict(m['args'], bars=tl.get('bars', 4)); x = stereo(khaleeji_trap(**a))
            i0 = int(round((snap - t0) * SR)); seg = lp(x[i0:], tl.get('lp', 500), order=4)
            fi = n_(tl.get('fade_in', 0.2)); seg[:fi] *= np.linspace(0, 1, fi)[:, None]
            music.append(dict(x=seg, t=snap, until=C['duration'], fade_out=0.015, gain=m.get('gain', 1.0) * 10 ** (tl.get('db', -13) / 20)))
ducks = [(T(d['at'], d.get('dt', 0.0)), d['db'], d['hold']) for d in C['ducks']]

os.makedirs(WORK, exist_ok=True)
# ceiling below the delivery spec (-1.5 dBTP): the AAC encode adds up to ~1.3 dB of true-peak overshoot on these transients
res = render_pov_mix(C['duration'], cues, music, out_full=os.path.join(WORK, 'full.wav'), out_sfx=os.path.join(WORK, 'sfx.wav'), ducks=ducks,
                     ceiling=C.get('audio_ceiling', -1.5), target=C.get('audio_target', -14.0))   # target -13.85: the AAC encode reads ~0.15-0.25 LU lower
json.dump(dict(full=res['full'], sfx=res['sfx'], cues=resolved), open(os.path.join(WORK, 'cues-resolved.json'), 'w'), ensure_ascii=False, indent=1)
print('cues:', len(cues), ' full:', res['full'], ' sfx:', res['sfx'])
