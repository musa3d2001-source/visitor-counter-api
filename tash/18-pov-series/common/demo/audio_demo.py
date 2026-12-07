"""FULL + SFX-ONLY mixes for the kit demo page (demo/index.html timeline): exercises render_pov_mix end to end.
Run from tash/:  python3 18-pov-series/common/demo/audio_demo.py  → common/_work/demo-full.wav, demo-sfx.wav"""
import os, sys
DEMO = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(DEMO))
from sfx import *  # noqa
W = os.path.join(os.path.dirname(DEMO), '_work')
STEP, T_WIPE, T_END, DUR = 0.24, 3.3, 4.8, 7.0
WIPE = dict(ticks=[0.16, 0.25, 0.34], whoosh=0.52, cover=0.84, drop=0.88)      # = dotswipe.js WIPE
cues = [
    dict(sfx='whip', t=3 * STEP, align='hit', gain=0.7),                       # shock
    dict(sfx='thud', t=4 * STEP, gain=0.8),                                     # pain
    dict(sfx='dizzy_whirl', t=6 * STEP, args=dict(d=0.5), gain=0.6),           # dizzy
    dict(sfx='flash_pop', t=7 * STEP, gain=0.9), dict(sfx='shutter', t=7 * STEP + 0.03, gain=0.6),   # red-eye
    dict(sfx='caption_pop', t=1.68, gain=0.5),
    dict(sfx='dust_puff', t=8 * STEP, gain=0.6),                               # faint
    dict(sfx='womp_womp', t=11 * STEP, args=dict(d_note=0.16, last=0.4), gain=0.75),   # sad (short version)
    *[dict(sfx='tick', t=T_WIPE + x, args=dict(freq=f), gain=0.5) for x, f in zip(WIPE['ticks'], (2200, 2500, 2800))],
    dict(sfx='whoosh_big', t=T_WIPE + WIPE['whoosh'], args=dict(d=0.4), gain=0.8),
    dict(sfx='impact', t=T_WIPE + WIPE['drop'], args=dict(d=1.0, space=0.15), gain=0.5),
    dict(sfx='ting', t=4.5, gain=0.7),                                          # the wink
    dict(sfx='sonic_logo_pov', t=T_END),
]
music = [dict(x=silly_groove(120, 2), t=0.0, until=T_WIPE + WIPE['cover']),
         dict(x=khaleeji_trap(150, 1), t=T_WIPE + WIPE['drop'], until=T_END + EC['snap'], gain=0.9)]
ducks = [(T_WIPE + WIPE['cover'] - 0.25, -10, 0.2), (T_END - 0.1, -12, 0.4)]   # air before the drop and the snap
res = render_pov_mix(DUR, cues, music, out_full=os.path.join(W, 'demo-full.wav'), out_sfx=os.path.join(W, 'demo-sfx.wav'), ducks=ducks)
