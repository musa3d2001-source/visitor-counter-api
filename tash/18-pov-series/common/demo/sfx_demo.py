"""Lay out every POV SFX (then both music builders) with 0.5 s gaps, master to −14 LUFS / TP ≤ −1.5, and measure each one.
Run:  python3 18-pov-series/common/demo/sfx_demo.py   (from tash/)  → common/_work/sfx-demo.wav + sfx-demo.json"""
import os, sys, json
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
from sfx import *  # noqa

OUT = os.path.join(os.path.dirname(HERE), '_work')
items = [
    ('flash_charge', flash_charge()), ('flash_pop', flash_pop()), ('shutter', shutter()),
    ('boing p=0.8', boing(0.8)), ('boing p=1.0', boing(1.0)), ('boing p=1.3', boing(1.3)),
    ('whoosh_fast', whoosh_fast()), ('whoosh_big', whoosh_big()), ('whip', whip()),
    ('record_scratch', record_scratch()), ('womp_womp', womp_womp()), ('dizzy_whirl', dizzy_whirl()),
    ('thud', thud()), ('dust_puff', dust_puff()), ('ting', ting()), ('slam', slam()),
    ('click', click()), ('double_click', double_click()), ('caption_pop', caption_pop()),
    ('sonic_logo_pov', sonic_logo_pov()),
    ('silly_groove 120 x2', silly_groove(120, 2)), ('khaleeji_trap 150 x2', khaleeji_trap(150, 2)),
]


def active_len(x, rel_db=-50):
    m = np.abs(stereo(x)).max(axis=1); thr = m.max() * 10 ** (rel_db / 20)
    idx = np.nonzero(m > thr)[0]
    return (idx[-1] + 1) / SR if len(idx) else 0.0


def onset(x, rel_db=-30):
    m = np.abs(stereo(x)).max(axis=1); thr = m.max() * 10 ** (rel_db / 20)
    return int(np.argmax(m > thr)) / SR


def centroid(x):
    mo = stereo(x).mean(axis=1); sp = np.abs(np.fft.rfft(mo * np.hanning(len(mo)))); f = np.fft.rfftfreq(len(mo), 1 / SR)
    return float((sp * f).sum() / (sp.sum() + 1e-12))


t = 0.3; layout = []
for name, x in items:
    d = active_len(x)
    layout.append(dict(name=name, t=round(t, 3), active_s=round(d, 3), array_s=round(len(x) / SR, 3), centroid_hz=round(centroid(x)),
                       planned_onset=round(t, 3)))
    t += d + 0.5
dur = t + 0.2
cues = [dict(x=x, t=L['t']) for (name, x), L in zip(items, layout)]
# loudness-match the music beds to the SFX a little lower so the file is listenable as a catalogue
for c, L in zip(cues, layout):
    if 'groove' in L['name'] or 'trap' in L['name']: c['gain'] = 0.6
res = render_pov_mix(dur, cues, (), out_full=None, out_sfx=os.path.join(OUT, 'sfx-demo.wav'), sfx_verb=0.0)
y = res['arrays']['sfx']
for L in layout:   # measured onset in the MASTERED file (first sample > −30 dB of that segment's peak)
    a = int(L['t'] * SR) - int(0.05 * SR); b = int((L['t'] + L['active_s']) * SR)
    seg = y[max(0, a):b]; L['measured_onset'] = round(max(0, a) / SR + onset(seg), 4); L['onset_err_ms'] = round((L['measured_onset'] - L['t']) * 1000, 1)
json.dump(dict(duration=round(dur, 2), lufs=res['sfx'][0], true_peak=res['sfx'][1], items=layout), open(os.path.join(OUT, 'sfx-demo.json'), 'w'), indent=1, ensure_ascii=False)
for L in layout: print(f"{L['name']:<22} at {L['t']:6.2f}s  active {L['active_s']:5.2f}s  centroid {L['centroid_hz']:5d} Hz  onset err {L['onset_err_ms']:+.1f} ms")
