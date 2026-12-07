"""
POV series — sound kit (cartoon SFX + two music builders + a two-mix renderer). Built on tash/_system/audio/tashaudio.py.
Everything is synthesised here (no samples). 48 kHz float stereo arrays shaped (n, 2) unless noted (mono = 1-D, fine for Mix.add).

    import sys; sys.path.insert(0, '/home/user/visitor-counter-api/tash/18-pov-series/common')
    from sfx import *
    cues = [dict(sfx='flash_pop', t=0.40), dict(sfx='shutter', t=0.43), dict(sfx='boing', t=1.2, args=dict(pitch=1.2)),
            dict(sfx='womp_womp', t=2.0, gain=0.9), dict(x=sonic_logo_pov(), t=11.8)]
    music = [dict(x=silly_groove(120, 3), t=0.0, until=5.84), dict(x=khaleeji_trap(150, 3), t=5.88)]
    render_pov_mix(14.0, cues, music, out_full='_work/full.wav', out_sfx='_work/sfx.wav')

Every SFX is deterministic (each call reseeds the engine's noise). HIT[name] = seconds from the start of the array to the
perceptual hit; pass align='hit' in a cue to land that hit exactly on t.
"""
import os, sys, json, math
import numpy as np
from scipy import signal
from scipy.io import wavfile

_HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.normpath(os.path.join(_HERE, '..', '..', '_system', 'audio')))
import tashaudio as TA                     # noqa: E402
from tashaudio import (SR, n_, tt, db, stereo, noise, phase_osc, env_exp, env_adsr, fade, lp, hp, bp, peak_eq, svf_sweep,  # noqa: E402,F401
                       sat, reverb, compress, limiter, duck_curve, lufs, true_peak_db, Mix, nf, mtof, kick, sub808, clap,
                       claps_ensemble, mirwas_dum, mirwas_tak, tabl, hat, shaker, rim, snare, pluck, pad, bass_synth, bell,
                       tick, pop, whoosh, riser, downlifter, impact, tash_hit, shimmer, tape_stop)

EC = json.load(open(os.path.join(_HERE, 'endcard-cues.json')))


def _seed(s): TA.seed(int(s))


def svf(x, fc, q=2.0, mode='bp'):
    """State-variable filter (TPT) with an arbitrary per-sample cutoff array (or scalar). mode: bp | lp | hp."""
    N = len(x); fc = np.broadcast_to(np.asarray(fc, dtype=float), (N,))
    g = np.tan(np.pi * np.clip(fc, 20, SR * 0.45) / SR); k = 1 / q
    a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2
    ic1 = ic2 = 0.0; y = np.empty(N); xs = x.tolist(); A1, A2, A3 = a1.tolist(), a2.tolist(), a3.tolist()
    for i in range(N):
        v3 = xs[i] - ic2; v1 = A1[i] * ic1 + A2[i] * v3; v2 = ic2 + A2[i] * ic1 + A3[i] * v3
        ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2
        y[i] = v1 if mode == 'bp' else v2 if mode == 'lp' else xs[i] - k * v1 - v2
    return y


def _pan_curve(x, pans):
    """Mono x → stereo with a per-sample equal-power pan curve (-1..1)."""
    p = np.broadcast_to(np.asarray(pans, dtype=float), (len(x),))
    l, r = np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)
    return np.stack([x * l, x * r], axis=1) * math.sqrt(2)


def _norm(x, peak_db=-3.0):
    return x * (db(peak_db) / (np.abs(x).max() + 1e-12))


# ============================================================================== cartoon SFX
def flash_pop(seed_=21):
    """Photo-flash POP: a hard click + a bright 'pfft' burst + a tiny zap ring + a little weight. 0.3 s, hit at 0."""
    _seed(seed_); d = 0.3; t = tt(d)
    click = hp(noise(0.004), 3000) * env_exp(0.004, 0.0008) * 1.2
    burst = bp(noise(d), 1800, 11000) * env_exp(d, 0.028, 0.0005)
    zap = phase_osc(5200 * (1 + 0.25 * np.exp(-t / 0.01)), d) * env_exp(d, 0.035) * 0.18
    body = phase_osc(160 * (1 + 0.8 * np.exp(-t / 0.012)), d) * env_exp(d, 0.03) * 0.5
    y = burst + zap + body; y[:len(click)] += click
    return stereo(fade(sat(y * 1.1, 1.3) * 0.8, 0.0003, 0.05), 0, width=0.4)


def flash_charge(d=0.45, seed_=22):
    """Flash capacitor whine rising into the pop (place it so it ENDS on the pop: t_pop − d). Quiet, thin."""
    t = tt(d); f = 1700 * (7.5 / 1.7) ** (t / d)
    x = phase_osc(f, d) * (0.25 + 0.75 * (t / d) ** 2) * (1 + 0.15 * np.sin(2 * np.pi * 38 * t))
    return fade(x * 0.16, 0.02, 0.004)


def shutter(seed_=23):
    """Camera shutter 'ch-chk' (the engine's shutter + a short mechanical body). 0.14 s."""
    _seed(seed_); s = TA.shutter(); t = tt(len(s) / SR)
    body = bp(noise(len(s) / SR), 300, 1800) * env_exp(len(s) / SR, 0.01) * 0.35
    y = s + body; y[n_(0.055):] += (bp(noise(len(s) / SR), 400, 2000) * env_exp(len(s) / SR, 0.01) * 0.25)[:len(y) - n_(0.055)]
    return fade(y * 1.2, 0.0003, 0.01)


def boing(pitch=1.0, d=0.7, seed_=24):
    """Spring 'boing' (jaw-harp twang): fast decaying vibrato + a formant that falls. pitch scales it (0.7 low … 1.5 high)."""
    _seed(seed_); t = tt(d)
    vib = 1 + 0.085 * np.sin(2 * np.pi * 15 * t) * np.exp(-t / 0.35)
    f = 210 * pitch * vib * (1 + 0.22 * np.exp(-t / 0.035))
    x = phase_osc(f, d, 'saw') * 0.6 + phase_osc(f, d) * 0.5
    fc = (500 + 2400 * np.exp(-t / 0.11)) * pitch + 350 * pitch * np.sin(2 * np.pi * 15 * t) * np.exp(-t / 0.3)
    y = svf(x, fc, q=3.2) * 1.5 + lp(x, 700 * pitch) * 0.35
    y = y * env_exp(d, 0.2, 0.002)
    tw = bp(noise(0.01), 1500, 6000) * env_exp(0.01, 0.002) * 0.4; y[:len(tw)] += tw
    return fade(sat(y * 1.2, 1.3) * 0.75, 0.0005, 0.08)


def whoosh_fast(d=0.28, seed_=25, pan_from=-0.5, pan_to=0.5):
    """Quick swish for snaps / pops (peak at 55 %). Light below 200 Hz."""
    _seed(seed_); return hp(whoosh(d, 600, 6500, q=2.0, pan_from=pan_from, pan_to=pan_to, peak=0.55), 200) * 0.9


def whoosh_big(d=0.55, seed_=26, pan_from=-0.7, pan_to=0.7):
    """Bigger air move for camera moves / the wipe swell (peak at 60 %)."""
    _seed(seed_); return hp(whoosh(d, 300, 4200, q=2.4, pan_from=pan_from, pan_to=pan_to, peak=0.6), 150)


def whip(d=0.18, seed_=27, pan_from=0.4, pan_to=-0.4):
    """Very short high whip (head turns, look-snaps). Peak at 70 %."""
    _seed(seed_); return hp(whoosh(d, 1500, 9500, q=1.6, pan_from=pan_from, pan_to=pan_to, peak=0.7), 400) * 0.8


def record_scratch(d=0.42, seed_=28):
    """Vinyl scratch 'rrrip-stop': a tonal chord + crackle read at a varying speed (forward → hard back → forward → stop)."""
    _seed(seed_); src_d = 1.5; ts = tt(src_d)
    src = sum(phase_osc(f, src_d, 'saw') for f in (196, 247, 294, 392)) * 0.25
    src = lp(src, 3500) + bp(noise(src_d), 800, 6000) * 0.5
    N = n_(d); t = np.arange(N) / SR
    kx = [0, 0.04, 0.11, 0.2, 0.3, d]; ky = [1.0, -2.8, -2.4, 1.8, 0.4, 0.0]
    rate = np.interp(t, kx, ky)
    pos = 0.6 * SR + np.cumsum(rate)
    y = np.interp(pos, np.arange(len(src)), src)
    fric = bp(noise(d), 1500, 7000) * np.abs(rate) / 3 * 0.35
    e = np.minimum(1, t / 0.004) * np.clip((d - t) / 0.08, 0, 1)
    return stereo(fade(sat((y + fric) * e * 1.4, 1.4) * 0.8, 0.0005, 0.02), 0, width=0.3)


def womp_womp(d_note=0.32, last=1.15, notes=('G3', 'F#3', 'F3', 'E3'), seed_=29):
    """Sad trombone «wah wah wah waaah»: 3 descending notes + a long wobbling last note. Brass-ish: saw → amplitude-driven
    low-pass (brighter when louder), plunger 'wah' per note, scoops, legato glides, vibrato + wah wobble on the last note.
    Note onsets at 0, d_note, 2·d_note, 3·d_note. Length ≈ 3·d_note + last + 0.3 s."""
    _seed(seed_)
    D = 3 * d_note + last + 0.3; N = n_(D); t = np.arange(N) / SR
    on = [0, d_note, 2 * d_note, 3 * d_note]; fr = [nf(x) for x in notes]
    f = np.full(N, fr[0]); amp = np.zeros(N); wah = np.zeros(N)
    for k in range(4):
        a = on[k]; b = on[k + 1] if k < 3 else 3 * d_note + last
        m = (t >= a) & (t < (b if k < 3 else D)); lt = t[m] - a
        base = fr[k] if k == 0 else fr[k - 1] + (fr[k] - fr[k - 1]) * np.minimum(1, lt / 0.035)   # legato glide
        scoop = 2 ** (-0.45 / 12 * np.exp(-lt / 0.05))                                              # lip scoop
        if k == 3:
            vib_d = 0.4 / 12 * np.minimum(1, lt / min(0.35, 0.3 * last))
            scoop = scoop * 2 ** (vib_d * np.sin(2 * np.pi * 5.4 * lt))
            scoop = scoop * 2 ** (-0.6 / 12 * np.clip((lt - 0.6 * last) / (0.45 * last), 0, 1))  # sags flat as it dies
        f[m] = base * scoop
        att = np.minimum(1, lt / 0.03)
        if k < 3: env = att * (0.85 + 0.15 * np.exp(-lt / 0.1)) * np.clip((b - a - lt) / 0.05, 0.25, 1)
        else: hold = 0.4 * last; env = att * np.clip(1 - (lt - hold) / (last - hold + 0.05), 0, 1) ** 1.2
        amp[m] = env
        w = 0.35 + 0.65 * np.minimum(1, lt / 0.09)                                                   # the plunger opens: «wa»
        if k == 3: w = w * (0.62 + 0.38 * np.sin(2 * np.pi * 5.4 * lt + 1.2))                        # «wah-wah-wah» wobble
        wah[m] = w
    x = phase_osc(f, D, 'saw') * 0.8 + phase_osc(f, D, 'square') * 0.15
    fc = 250 + 2300 * amp * wah
    y = svf(x, fc, q=1.1, mode='lp')
    y = peak_eq(y, 1150, 5, 1.4); y = peak_eq(y, 520, 3, 1.0)
    y = sat(y * amp * 1.8, 1.6) * 0.6
    y += bp(noise(D), 900, 3500) * amp * 0.03                                                      # breath
    out = reverb(y, decay=1.1, mix=0.16, tone=5000)
    return fade(out[:N + n_(0.3)], 0.002, 0.15)


def dizzy_whirl(d=1.2, seed_=30):
    """Cartoon dizzy: warbling 'birdie' whistles circling the head (auto-pan) + a soft swirl of air. Fades in/out."""
    _seed(seed_); t = tt(d)
    f1 = 1650 + 380 * np.sin(2 * np.pi * 7.5 * t) + 220 * np.sin(2 * np.pi * 1.3 * t)
    f2 = 2350 + 300 * np.sin(2 * np.pi * 9 * t + 1.0)
    trem = 0.6 + 0.4 * np.sin(2 * np.pi * 3 * t) ** 2
    w = (phase_osc(f1, d) * 0.5 + phase_osc(f2, d) * 0.22) * trem
    air = svf(noise(d, 'pink'), 900 + 600 * np.sin(2 * np.pi * 2.4 * t), q=4) * 0.5
    e = np.minimum(1, t / 0.06) * np.clip((d - t) / 0.3, 0, 1)
    y = _pan_curve(w * e * 0.55, 0.75 * np.sin(2 * np.pi * 1.6 * t)) + _pan_curve(air * e * 0.4, -0.6 * np.sin(2 * np.pi * 1.6 * t))
    return fade(y, 0.002, 0.02)


def thud(d=0.45, seed_=31):
    """Soft heavy thud (a body/object hitting a desk): pitched low body + thump + woody knock. Harmonics so phones hear it."""
    _seed(seed_); t = tt(d)
    body = phase_osc(88 * (1 + 0.9 * np.exp(-t / 0.018)), d) * env_exp(d, 0.11, 0.0008)
    thump = lp(noise(d, 'brown'), 300) * env_exp(d, 0.06) * 0.9
    knock = bp(noise(d), 220, 1100) * env_exp(d, 0.025) * 0.6
    y = sat((body + thump + knock) * 1.4, 1.8)
    return stereo(fade(hp(y, 35) * 0.8, 0.0004, 0.1), 0, width=0.2)


def dust_puff(d=0.55, seed_=32):
    """'Poof' of dust: soft-attack band noise + a low puff, wide."""
    _seed(seed_); t = tt(d)
    e = np.minimum(1, t / 0.018) * np.exp(-t / 0.13)
    hi = svf(noise(d), 3200 * np.exp(-t / 0.25) + 500, q=0.9) * e
    lo = lp(noise(d, 'pink'), 320) * np.minimum(1, t / 0.01) * np.exp(-t / 0.06) * 1.2
    return stereo(fade((hi * 0.8 + lo) * 0.7, 0.002, 0.06), 0, width=0.9)


def ting(seed_=33, freq=2350):
    """ONE sparkle 'ting' (the wink): a bright bell + a tiny octave glint, short airy tail. Hit at 0."""
    _seed(seed_)
    a = bell(freq, 1.3, 0.9); g = bell(freq * 2.003, 0.7, 0.4); a[:len(g)] += g * 0.28
    a[:n_(0.003)] += hp(noise(0.003), 6000) * 0.3
    return reverb(a * 1.2, decay=1.3, mix=0.3, tone=9000)


def slam(d=0.6, seed_=34):
    """Laptop-lid / door slam: crack + body + short rattle + small room. No sub tail."""
    _seed(seed_); t = tt(d)
    crack = bp(noise(d), 700, 7000) * env_exp(d, 0.012, 0.0003) * 1.1
    body = phase_osc(120 * (1 + 0.7 * np.exp(-t / 0.015)), d) * env_exp(d, 0.065) * 0.9
    thump = lp(noise(d, 'brown'), 400) * env_exp(d, 0.05) * 0.8
    y = crack + body + thump
    for k, dt_ in enumerate((0.028, 0.051, 0.07, 0.093)):
        c = bp(noise(0.012), 1500, 6000) * env_exp(0.012, 0.002) * (0.35 / (k + 1)); i0 = n_(dt_)
        y[i0:i0 + len(c)] += c
    y = sat(hp(y, 40) * 1.3, 1.6) * 0.75
    return reverb(fade(y, 0.0003, 0.08), decay=0.5, mix=0.12, tone=6000)


def click(seed_=35, bright=1.0):
    """Mouse / trackpad click: press + release 32 ms later (release softer, higher). 0.08 s."""
    _seed(seed_); d = 0.08; y = np.zeros(n_(d))
    for k, (dt_, g, f) in enumerate(((0.0, 1.0, 3100), (0.032, 0.55, 3900))):
        tr = bp(noise(0.004), 2000, 9000) * env_exp(0.004, 0.0007) * g * bright
        tn = phase_osc(f, 0.012) * env_exp(0.012, 0.0025) * 0.35 * g
        i0 = n_(dt_); y[i0:i0 + len(tr)] += tr; y[i0:i0 + len(tn)] += tn
    lowk = phase_osc(700, 0.02) * env_exp(0.02, 0.004) * 0.25; y[:len(lowk)] += lowk
    return fade(y * 0.9, 0.0002, 0.01)


def double_click(gap=0.11, seed_=36):
    """Two clicks, gap s apart (second slightly different)."""
    a = click(seed_); b = click(seed_ + 1, 0.9)
    y = np.zeros(n_(gap) + len(b)); y[:len(a)] += a; y[n_(gap):n_(gap) + len(b)] += b
    return y


def caption_pop(seed_=37):
    """Tiny pop for a caption appearing (keep it ≥ 6 dB under the gags)."""
    return pop(420, 1100, 0.06) * 0.7


def sonic_logo_pov(cues=None):
    """The TASH sonic logo cut to the POV end card (./endcard-cues.json): dots-in pop, tick-tick-tick on the dot bounces,
    whoosh into the snap, 'طشّ' hit on the snap, tiny pop as the shadda lands. Array starts at the end card's first frame."""
    C = cues or EC
    m = Mix(C['duration'], tail=2.0)
    m.add(pop(300, 700, 0.08), C['dots_in'] + 0.01, gain=0.35)
    for k, t0 in enumerate(C['ticks']):
        m.add(tick([2200, 2500, 2800][k]), t0, gain=0.55, pan=[0.25, 0, -0.25][k])
    _seed(41)
    w = whoosh(0.3, 500, 6000, pan_from=0.4, pan_to=-0.2, peak=0.6)
    m.add(w, C['snap'] - 0.3 * 0.6 - 0.02, gain=0.45)
    m.add(tash_hit(), C['snap'] - 0.004, gain=0.95)
    m.add(pop(520, 1300, 0.06), C['shadda_land'], gain=0.35)
    return m.buf.copy()


SFX = {'flash_pop': flash_pop, 'flash_charge': flash_charge, 'shutter': shutter, 'boing': boing, 'whoosh_fast': whoosh_fast,
       'whoosh_big': whoosh_big, 'whip': whip, 'record_scratch': record_scratch, 'womp_womp': womp_womp,
       'dizzy_whirl': dizzy_whirl, 'thud': thud, 'dust_puff': dust_puff, 'ting': ting, 'slam': slam, 'click': click,
       'double_click': double_click, 'caption_pop': caption_pop, 'sonic_logo_pov': sonic_logo_pov,
       'tick': tick, 'pop': pop, 'impact': impact, 'tash_hit': tash_hit, 'riser': riser, 'downlifter': downlifter}

# seconds from the array start to the perceptual hit (use align='hit' in a cue to land it on t)
HIT = {'flash_pop': 0.0, 'shutter': 0.0, 'boing': 0.0, 'whoosh_fast': 0.28 * 0.55, 'whoosh_big': 0.55 * 0.6, 'whip': 0.18 * 0.7,
       'record_scratch': 0.04, 'womp_womp': 0.0, 'dizzy_whirl': 0.06, 'thud': 0.0, 'dust_puff': 0.02, 'ting': 0.0, 'slam': 0.0,
       'click': 0.0, 'double_click': 0.0, 'caption_pop': 0.0, 'sonic_logo_pov': 0.0, 'tick': 0.0, 'pop': 0.0, 'impact': 0.0,
       'tash_hit': 0.004}


def hit_offset(name, **args):
    """Hit offset for a named SFX, honouring a custom d for the whooshes and flash_charge (which ends on its hit)."""
    if name == 'flash_charge': return args.get('d', 0.45)
    if name in ('whoosh_fast', 'whoosh_big', 'whip') and 'd' in args:
        return args['d'] * {'whoosh_fast': 0.55, 'whoosh_big': 0.6, 'whip': 0.7}[name]
    return HIT.get(name, 0.0)


# ============================================================================== music
def _mallet(freq, d=0.35, bright=1.0):
    """Marimba-ish mallet: fundamental + 4× and 10× partials, fast decay, soft attack click."""
    t = tt(d)
    y = phase_osc(freq, d) * np.exp(-t / 0.16) + 0.35 * bright * phase_osc(freq * 3.99, d) * np.exp(-t / 0.035) \
        + 0.12 * bright * phase_osc(freq * 9.8, d) * np.exp(-t / 0.012)
    return fade(y * np.minimum(1, t / 0.0015) * 0.5, 0.0005, 0.03)


def _tuba(freq, d=0.2):
    """Short round 'oom' bass (sine + soft square through a closing low-pass)."""
    t = tt(d)
    x = phase_osc(freq, d) * 0.8 + phase_osc(freq, d, 'square') * 0.18 + phase_osc(freq * 2, d) * 0.15
    y = svf(x, 300 + 1100 * np.exp(-t / 0.05), q=0.9, mode='lp')
    e = np.minimum(1, t / 0.008) * np.exp(-t / 0.16) * np.clip((d - t) / 0.03, 0, 1)
    return fade(sat(y * e * 1.6, 1.5) * 0.7, 0.001, 0.02)


def silly_groove(bpm=120, bars=4, seed_=3, key='F'):
    """Light, plucky, silly 'before' music: oom-pah tuba bass, pizzicato off-beat chords, a cheeky marimba tune with a
    chromatic climb, woodblock on 2 & 4, soft shaker. I–vi–IV–V. Returns stereo (bars·4 beats + 0.6 s tail), peak −3 dBFS.
    Frame-friendly tempi: 120 (15 f/beat), 128.57 (14), 112.5 (16)."""
    _seed(seed_); r = np.random.default_rng(seed_)
    beat = 60 / bpm; L = bars * 4 * beat; m = Mix(L, tail=0.6)
    tr = {'F': 0, 'G': 2, 'E': -1, 'D': -3, 'C': -5}.get(key, 0)
    T = lambda name: nf(name) * 2 ** (tr / 12)
    prog = [('F2', ['F4', 'A4', 'C5']), ('D2', ['D4', 'F4', 'A4']), ('A#1', ['D4', 'F4', 'A#4']), ('C2', ['E4', 'G4', 'C5'])]
    walk = ['E2', 'C#2', 'A1', 'B1']           # chromatic pick-ups into the next root (the 'silly' walk)
    mel = [['C5', None, 'A4', None, 'F4', None, 'A4', 'C5'], ['D5', None, 'A4', None, 'F4', None, 'A4', 'D5'],
           ['A#4', None, 'D5', None, 'F5', None, 'E5', 'D5'], ['C5', None, None, 'G4', 'A4', 'A#4', 'B4', None]]
    for b in range(bars):
        root, chord = prog[b % 4]; t0 = b * 4 * beat
        for bt in (0, 2):
            m.add(_tuba(T(root) if bt == 0 else T(root) * 1.4983, 0.22), t0 + bt * beat, gain=0.9)     # oom on 1, fifth on 3
        m.add(_tuba(T(walk[b % 4]), 0.16), t0 + 3.5 * beat, gain=0.6)
        for bt in (1, 3):                                                                              # pah: pizzicato chord
            for j, nm in enumerate(chord):
                m.add(pluck(T(nm), 0.28, bright=0.45, decay=0.985), t0 + bt * beat + j * 0.006, gain=0.22, pan=(j - 1) * 0.35)
            m.add(rim(0.06), t0 + bt * beat, gain=0.35, pan=-0.2)                                     # woodblock-ish
        for k, nm in enumerate(mel[b % 4]):                                                            # marimba tune (8ths)
            if nm: m.add(_mallet(T(nm), 0.3), t0 + k * beat / 2 + r.uniform(-0.004, 0.004), gain=0.45 * (1 if k % 2 == 0 else 0.8), pan=0.15)
        for k in range(8):
            m.add(shaker(0.08), t0 + k * beat / 2 + 0.01, gain=0.18 if k % 2 else 0.1, pan=0.4)
        m.add(kick(120, 50, 0.3, punch=0.3, click=0.2), t0, gain=0.4)
        m.add(kick(120, 50, 0.3, punch=0.3, click=0.2), t0 + 2 * beat, gain=0.3)
    y = m.buf.copy(); y = hp(y, 40)
    y = reverb(y, decay=0.7, mix=0.12, tone=6000)[:len(m.buf)]
    return _norm(y, -3.0)


def khaleeji_trap(bpm=150, bars=4, seed_=5, root='D'):
    """Confident 'after' beat: half-time trap (808 + kick, claps on 3, hat rolls) with Khaleeji colour — mirwas dum/tak
    syncopation, a tabl hit on the drop, group claps, an oud-ish Bayati motif (quarter-tone E half-flat) on pluck.
    Bar 1 beat 1 = THE DROP (array start). Returns stereo (bars·4 beats + 1.0 s tail), peak −3 dBFS.
    Frame-friendly tempi: 150 (12 f/beat), 128.57 (14), 120 (15)."""
    _seed(seed_); r = np.random.default_rng(seed_)
    beat = 60 / bpm; L = bars * 4 * beat; m = Mix(L, tail=1.0)
    tr = {'D': 0, 'E': 2, 'C': -2, 'F': 3}.get(root, 0)
    T = lambda name: nf(name) * 2 ** (tr / 12)
    s16 = beat / 4
    m.add(tabl(), 0.0, gain=0.9)                                                                       # the drop
    m.add(impact(1.2, sub_f=46, bright=0.6, space=0.15), 0.0, gain=0.35)
    bass = [[(0, 'D2', 1.1), (2.5, 'D2', 0.5), (3.25, 'F2', 0.45)], [(0, 'D2', 1.1), (2.5, 'A1', 0.5), (3.5, 'C2', 0.4)]]
    for b in range(bars):
        t0 = b * 4 * beat
        for bt, nm, dur in bass[b % 2]:
            g = T(nm) * (1.3 if bt > 0 else 1.0)
            m.add(sub808(T(nm), dur, glide_from=g if bt > 0 else None, drive=2.6), t0 + bt * beat, gain=0.75)
            m.add(hp(sat(sub808(T(nm), dur, drive=3.5), 2.5), 150), t0 + bt * beat, gain=0.18)     # phone-audible harmonics
        m.add(kick(160, 46, 0.45, punch=1.0), t0, gain=0.8)
        m.add(kick(160, 46, 0.45, punch=0.8), t0 + 2.5 * beat, gain=0.55)
        m.add(claps_ensemble(8, 0.4, seed_=seed_ + b), t0 + 2 * beat, gain=0.85)                    # half-time backbeat
        m.add(clap(), t0 + 2 * beat, gain=0.35)
        if b % 2 == 1: m.add(claps_ensemble(6, 0.3, seed_=seed_ + 9), t0 + 3.75 * beat, gain=0.4)   # pick-up
        # hats: 8ths, 16th fills, a 32nd roll at the end of every 2nd bar
        for k in range(8):
            m.add(hat(), t0 + k * beat / 2 + r.uniform(-0.003, 0.003), gain=0.32 if k % 2 == 0 else 0.22, pan=0.25)
        for k in (5, 13):
            m.add(hat(), t0 + k * s16, gain=0.16, pan=0.25)
        if b % 2 == 1:
            for k in range(6): m.add(hat(0.04), t0 + 3 * beat + beat / 2 + k * s16 / 1.5, gain=0.12 + 0.03 * k, pan=0.3)
        # mirwas: dum on 1 and 2.75, taks syncopated (Khaleeji pocket)
        for bt in (0, 1.75): m.add(mirwas_dum(), t0 + bt * beat + r.uniform(-0.004, 0.004), gain=0.55, pan=-0.15)
        for bt in (0.5, 1.0, 2.5, 3.25, 3.5): m.add(mirwas_tak(), t0 + bt * beat + r.uniform(-0.005, 0.005), gain=0.38 * r.uniform(0.85, 1), pan=-0.3)
        # oud-ish Bayati motif (sparse, answered every other bar)
        motif = [(0, 'D4'), (0.5, 'Ed4'), (1, 'F4'), (1.5, 'G4'), (2.5, 'F4'), (3, 'Ed4')] if b % 2 == 0 else \
                [(0, 'A4'), (0.75, 'G4'), (1.5, 'F4'), (2, 'Ed4'), (3, 'D4')]
        for bt, nm in motif:
            m.add(pluck(T(nm), 0.6, bright=0.6, decay=0.993), t0 + bt * beat, gain=0.32, pan=0.2)
    m.add(pad([T('D3'), T('A3')], L, cutoff=900, attack=0.3, release=0.6), 0, gain=0.12)
    y = m.buf.copy()
    y = hp(y, 28)
    return _norm(y, -3.0)


def beat_times(bpm, bars, start=0.0):
    """Beat start times (s) for a music segment placed at start."""
    return [start + k * 60 / bpm for k in range(bars * 4)]


# ============================================================================== two-mix renderer
LOOK = 0.003


def _master(x, target=-14.0, ceiling=-1.5, glue=True):
    y = hp(x, 30, order=4)
    if glue: y = compress(y, thresh_db=-16, ratio=2.0, attack=0.008, release=0.15)
    c = ceiling
    out = y
    for _ in range(10):
        g = target - lufs(out); y = y * db(g)
        for _ in range(6):
            out = limiter(y, c, look=LOOK, release=0.06)
            out = np.vstack([out[n_(LOOK):], np.zeros((n_(LOOK), 2))])   # undo the limiter's look-ahead delay (keeps sync)
            over = true_peak_db(out) - ceiling
            if over <= 0: break
            c -= over + 0.05
        if abs(lufs(out) - target) < 0.15: break
    return out


def _resolve(item):
    if 'x' in item: return np.asarray(item['x']), 0.0
    name = item['sfx']; args = item.get('args', {})
    return np.asarray(SFX[name](**args)), (hit_offset(name, **args) if item.get('align') == 'hit' else 0.0)


def render_pov_mix(duration, sfx, music=(), out_full=None, out_sfx=None, duck_db=-4.0, music_gain=1.0, ducks=(),
                   target=-14.0, ceiling=-1.5, sfx_verb=0.12):
    """Render FULL (music + SFX) and SFX-ONLY mixes, both at target LUFS with true peak ≤ ceiling, 48 kHz stereo float WAV.
    sfx:   [{sfx: name, t, gain=1, pan=0, args={}, align='start'|'hit'} | {x: array, t, gain, pan}]
    music: [{x: array, t, gain=1, until=None (hard stop with a 15 ms fade), fade_out=0.015}]
    duck_db: music dip under every SFX (sidechain, 0 = off); ducks: extra [(t, depth_db, hold_s)] music dips
    (e.g. silence before a hit). Returns {'full': (lufs, tp), 'sfx': (lufs, tp), 'arrays': {...}}."""
    N = n_(duration)
    sx = np.zeros((N, 2)); verb = np.zeros((N, 2)); onsets = []
    for it in sfx:
        x, off = _resolve(it); xs = stereo(x, it.get('pan', 0.0)) * it.get('gain', 1.0)
        i0 = int(round((it['t'] - off) * SR)); a = max(0, -i0); i0 = max(0, i0); i1 = min(N, i0 + len(xs) - a)
        if i1 > i0: sx[i0:i1] += xs[a:a + i1 - i0]; verb[i0:i1] += xs[a:a + i1 - i0] * it.get('verb', 1.0)
        onsets.append(it['t'])
    if sfx_verb > 0:
        w = hp(reverb(verb, decay=0.6, mix=1.0, pre=0.012, tone=6000), 250)[:N]
        sx = sx + w * sfx_verb
    mu = np.zeros((N, 2))
    for it in music:
        x = stereo(np.asarray(it['x'])) * it.get('gain', 1.0) * music_gain
        i0 = int(round(it['t'] * SR)); seg = x.copy()
        if it.get('until') is not None:
            keep = max(0, int(round((it['until'] - it['t']) * SR))); seg = seg[:keep]
            fo = n_(it.get('fade_out', 0.015)); fo = min(fo, len(seg))
            if fo: seg[-fo:] *= np.linspace(1, 0, fo)[:, None]
        i1 = min(N, i0 + len(seg))
        if i1 > i0: mu[i0:i1] += seg[:i1 - i0]
    g = np.ones(N)
    if duck_db: g = np.minimum(g, duck_curve(N, onsets, depth_db=duck_db, attack=0.006, hold=0.12, release=0.3))
    for (t0, dd, hold) in ducks: g = np.minimum(g, duck_curve(N, [t0], depth_db=dd, attack=0.02, hold=hold, release=0.12))
    mu = mu * g[:, None]
    res = {'arrays': {}}
    for tag, mixbuf, path in (('full', mu + sx, out_full), ('sfx', sx, out_sfx)):
        if path is None: continue
        out = _master(mixbuf, target, ceiling - 0.1)        # 0.1 dB margin so ffmpeg's ebur128 also reads ≤ ceiling
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        wavfile.write(path, SR, out.astype(np.float32))
        res[tag] = (round(lufs(out), 2), round(true_peak_db(out), 2)); res['arrays'][tag] = out
        print(f'wrote {path}  {tag}: {res[tag][0]} LUFS  TP {res[tag][1]} dBTP  {len(out) / SR:.2f}s')
    return res
