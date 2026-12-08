"""شعبة 404 · EP01 «الملاحظات البنّاءة» — sound. No voice, no music: a soft café murmur, a few small real sounds,
and silence. Reads src/cues.json (the same timing table the picture uses; run src/build_cues.py first) and writes
_work/full.wav (murmur + SFX) and _work/sfx.wav (SFX only), 48 kHz stereo float, mastered by common/sfx.py.

Sound plan (all synthesised here or in common/sfx.py, deterministic, no samples):
  0.00–7.00  café murmur bed (unintelligible babble + room tone), soft
  0.10       حمود's long tired exhale (unvoiced breath)
  ~1.5–2.2   the laptop scraping round on the table, then a small click + knock as it lands
  3.02       عزوز's straw slurp · 3.50 ice clinks in the plastic cup
  7.00–9.00  TOTAL silence (the murmur cuts dead on the cut to the stare) + one faint tick on the eye twitch
  9.00–12.0  the murmur is back, as if nothing happened
  12.0       hard cut to black: silence to the end
Run:  py -3.12 18-pov-series/shoba404/ep01/audio.py"""
import json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'common'))
from sfx import (render_pov_mix, SFX, SR, n_, tt, db, stereo, lp, hp, bp, peak_eq, reverb, compress, fade, bell,  # noqa: E402
                 phase_osc, lufs, svf, sat, true_peak_db)

C = json.load(open(os.path.join(HERE, 'src', 'cues.json'), encoding='utf-8'))
S = C['sound']; DUR = C['duration']


def rng(seed): return np.random.default_rng(seed)


def peak_to(x, peak_db=-6.0): return x * (db(peak_db) / (np.abs(x).max() + 1e-12))


def place(buf, x, i0):
    i0 = int(i0); a = max(0, -i0); i0 = max(0, i0); i1 = min(len(buf), i0 + len(x) - a)
    if i1 > i0: buf[i0:i1] += x[a:a + i1 - i0]


# ============================================================================== café murmur
VOWELS = [(750, 1250), (300, 2200), (330, 850), (500, 1800), (520, 950), (650, 1650)]


def talker(d, r, f0, pace=1.0):
    """One distant, unintelligible voice: a buzz source cut into syllables, each through its own vowel formants,
    phrases separated by pauses. Mono."""
    N = n_(d); out = np.zeros(N)
    # glottal-ish source: band-limited saw with a drifting, jittered pitch, plus a little breath
    t = tt(d)
    f = f0 * (1 + .06 * np.sin(2 * np.pi * r.uniform(.15, .35) * t + r.uniform(0, 6)) + .02 * np.sin(2 * np.pi * 5.3 * t))
    ph = np.cumsum(f) / SR
    src = sum(np.sin(2 * np.pi * k * ph) / k for k in range(1, 22)) * .5 + r.standard_normal(N) * .08
    src = lp(src, 2600)
    tcur = r.uniform(0, 1.5)
    while tcur < d:
        phrase = r.uniform(1.0, 3.2) / pace; tend = min(d, tcur + phrase)
        while tcur < tend:
            sd = r.uniform(.11, .26) / pace; F1, F2 = VOWELS[r.integers(len(VOWELS))]
            F1 *= r.uniform(.9, 1.1); F2 *= r.uniform(.9, 1.1)
            i0, i1 = n_(tcur), min(N, n_(tcur + sd))
            if i1 - i0 > 200:
                pad = 600; a0 = max(0, i0 - pad); seg = src[a0:i1]
                v = bp(seg, F1 * .82, F1 * 1.2) + .55 * bp(seg, F2 * .88, F2 * 1.12) + .18 * bp(seg, 2400, 3000)
                v = v[i0 - a0:]
                L = len(v); e = np.ones(L)
                at, rl = min(L // 3, n_(.03)), min(L // 2, n_(.05))
                e[:at] = np.sin(np.linspace(0, np.pi / 2, at)) ** 2; e[L - rl:] = np.cos(np.linspace(0, np.pi / 2, rl)) ** 2
                out[i0:i0 + L] += v * e * r.uniform(.45, 1.0)
            tcur += sd + r.uniform(0, .04)
        tcur = tend + r.uniform(.35, 1.6)
    return out


def murmur(d, seed=404):
    """Café babble: nine voices at different distances + pans, low-passed and roomy, over a soft room tone."""
    r = rng(seed); N = n_(d); mix = np.zeros((N, 2))
    for k in range(9):
        f0 = r.choice([98, 108, 118, 128, 140, 155, 175, 195, 215]) * r.uniform(.95, 1.05)
        v = talker(d, r, f0, pace=r.uniform(.9, 1.15)) * r.uniform(.35, 1.0)
        pan = r.uniform(-.75, .75)
        mix += stereo(lp(v, r.uniform(1800, 2600)), pan)
    mix = hp(mix, 140)
    mix = reverb(mix, decay=1.1, mix=.45, tone=3800, seed_=seed % 97)[:N]
    mix = compress(mix, thresh_db=-24, ratio=2.5, attack=.02, release=.4)
    room = bp(r.standard_normal((N, 2)), 90, 420) * .5
    mix = peak_to(mix, -6) + peak_to(room, -6) * db(-14)
    return mix


# ============================================================================== small real sounds
def exhale(d=0.95, seed=11):
    """Long, tired exhale through the mouth (unvoiced «haaaah»): breath noise shaped like an open /a/, closing off."""
    r = rng(seed); t = tt(d); N = len(t)
    w = r.standard_normal(N)
    shape = bp(w, 560, 900) + .7 * bp(w, 1050, 1450) + .35 * bp(w, 2300, 2900) + .25 * hp(w, 3500)
    shape = svf(shape, 5200 - 3600 * np.clip(t / d, 0, 1), q=.7, mode='lp')         # the mouth closes as the air runs out
    chest = bp(w, 140, 320) * .3
    e = np.clip(t / .09, 0, 1) ** 1.5 * np.exp(-np.clip(t - .09, 0, None) / .38) * np.clip((d - t) / .12, 0, 1)
    y = (shape + chest) * e
    return stereo(fade(lp(hp(y, 120), 9000), .004, .04), 0, width=.15)


def scrape(d=0.68, seed=12):
    """A laptop dragged round on a wooden table: soft stick-slip friction."""
    r = rng(seed); t = tt(d); N = len(t)
    grit = bp(r.standard_normal(N), 500, 2600)
    stick = np.clip(lp(r.standard_normal(N), 45) * 6, 0, None) + .25
    e = np.clip(t / .07, 0, 1) * np.clip((d - t) / .14, 0, 1)
    body = lp(r.standard_normal(N), 260) * .5
    return stereo(fade((grit * stick + body) * e, .005, .03), .05, width=.2)


def slurp(d=0.40, seed=13):
    """Straw slurp at the bottom of an iced coffee: a wet, rising suck with bubbles, ending in a little air."""
    r = rng(seed); t = tt(d); N = len(t)
    suck = svf(r.standard_normal(N), 1100 + 1500 * (t / d) ** .7 + 260 * np.sin(2 * np.pi * 23 * t), q=5) * .9
    bub = np.zeros(N); tc = .02
    while tc < d - .05:
        bd = r.uniform(.012, .026); f0 = r.uniform(380, 700); bt = tt(bd)
        b = phase_osc(f0 * (1 + 1.1 * bt / bd), bd) * np.exp(-bt / (bd * .45)) * r.uniform(.5, 1)
        place(bub, b, n_(tc)); tc += r.uniform(.018, .042)
    air = hp(r.standard_normal(N), 2400) * np.clip((t - (d - .1)) / .04, 0, 1) * .5
    e = np.clip(t / .03, 0, 1) * np.clip((d - t) / .05, 0, 1)
    y = (suck + bub * 1.3) * e + air * np.clip((d - t) / .05, 0, 1)
    return reverb(stereo(fade(hp(y, 160), .003, .02), -.1, width=.1), decay=.35, mix=.1, tone=7000)


def clinks(seed=14):
    """Ice settling in a plastic cup: three small, dull glassy taps."""
    r = rng(seed); out = np.zeros(n_(.5))
    for dt, g in ((0.0, 1.0), (0.052, .6), (0.118, .42)):
        f = r.uniform(2700, 3700)
        tap = bell(f, .22, .5) * .8
        tok = phase_osc(f * .31, .03) * np.exp(-tt(.03) / .006) * .5
        tr = hp(r.standard_normal(n_(.004)), 4000) * np.exp(-tt(.004) / .0008) * .6
        x = np.zeros(len(tap)); x += tap; x[:len(tok)] += tok; x[:len(tr)] += tr
        place(out, x * g, n_(dt))
    return stereo(fade(lp(out, 7000), .0005, .05), .1, width=.1)


CUSTOM = {'exhale': exhale, 'scrape': scrape, 'slurp': slurp, 'clinks': clinks}

# ============================================================================== assemble + master
sfx = []
for c in S['custom']:
    x = peak_to(CUSTOM[c['name']](**c.get('args', {})), 0.0)
    if c.get('drive'): x = peak_to(sat(x, c['drive']), 0.0)   # breath / slurp noise: soft-clip the rare peaks (denser, same sound)
    x = x * db(-6.0 + c['gain_db'])
    sfx.append({'x': x, 't': c['t'], 'verb': .25})
for c in S['sfx']:
    assert c['sfx'] in SFX, c['sfx']
    sfx.append({k: v for k, v in c.items() if k in ('sfx', 't', 'gain', 'pan', 'args', 'align')} | {'verb': .25})

bed = murmur(DUR + .5)
bed = bed * db(S['murmur_lufs'] - lufs(bed))           # the bed's own loudness before mastering
music = []
for m in S['murmur']:
    i0 = n_(m['from']); seg = bed[i0:i0 + n_(m['until'] - m['t'])].copy() * m.get('gain', 1.0)
    fi, fo = n_(m['fade_in']), n_(m['fade_out'])
    seg[:fi] *= np.linspace(0, 1, fi)[:, None]; seg[-fo:] *= np.linspace(1, 0, fo)[:, None]
    music.append({'x': seg, 't': m['t'], 'gain': 1.0, 'until': None})

W = os.path.join(HERE, '_work'); os.makedirs(W, exist_ok=True)
res = render_pov_mix(DUR, sfx, music, out_full=os.path.join(W, 'full.wav'), out_sfx=os.path.join(W, 'sfx.wav'),
                     duck_db=0, target=S['target_lufs'], ceiling=S['ceiling_dbtp'], sfx_verb=.08)

# the silences are digital silence: nothing (no reverb tail, no filter ringing) survives in the stare or on the black
from scipy.io import wavfile  # noqa: E402
T = C['T']; N = n_(DUR); gate = np.ones(N)
for a, b in ((T['push'][0], T['tick'] - .004), (T['tick'] + .30, C['shots'][3]['t'][0]), (T['black'], DUR)):
    i0, i1, r = n_(a), min(N, n_(b)), n_(.004)
    gate[i0:i1] = 0; gate[max(0, i0 - r):i0] = np.minimum(gate[max(0, i0 - r):i0], np.linspace(1, 0, i0 - max(0, i0 - r)))
    if i1 < N: gate[i1:i1 + r] = np.minimum(gate[i1:i1 + r], np.linspace(0, 1, len(gate[i1:i1 + r])))
for tag in ('full', 'sfx'):
    a = res['arrays'][tag][:N] * gate[:, None]; res['arrays'][tag] = a
    wavfile.write(os.path.join(W, tag + '.wav'), SR, a.astype(np.float32))
    res[tag] = (round(lufs(a), 2), round(true_peak_db(a), 2))

# report: how loud the bed sits in the finished mix (murmur-only windows), and that the silences are silent
full = res['arrays']['full']
def win(a, b): return full[n_(a):n_(b)]
for a, b, what in ((4.0, 6.9, 'murmur only (B, under the subtitles)'), (9.2, 11.9, 'murmur only (D)')):
    print(f'  {what:38s} {a:4.1f}–{b:4.1f}s  {lufs(win(a, b)):6.1f} LUFS')
for a, b, what in ((7.05, 8.35, 'stare before the tick'), (8.75, 8.98, 'stare after the tick'), (12.02, DUR, 'black')):
    pk = np.abs(win(a, b)).max()
    print(f'  {what:38s} {a:4.2f}–{b:4.2f}s  peak ' + ('digital silence' if pk == 0 else f'{20 * np.log10(pk):7.1f} dBFS'))
print('FULL', res['full'], ' SFX-ONLY', res['sfx'])
