"""«شعبة 404» EP01 «الملاحظات البنّاءة» — the single source of timing, copy and sound cues.
Writes ./cues.json; the picture (main.js) and ../audio.py both read it.
Run:  py -3.12 18-pov-series/shoba404/ep01/src/build_cues.py

The owner's script, word for word (no voice in this draft: subtitles only, each with a speaker tag):
  0.0–3.0   حمود  «شباب خلصت المشروع»            exhausted; sits up, turns the laptop round to عزوز
  3.0–5.0   عزوز  «اسمي كاتبه غلط»                leaning back, iced coffee, a slurp, a half-second glance at the screen
  5.0–7.0   عزوز  «والألوان أحس مو متناسقة»        head tilt, squints like a critic
  7.0–9.0   حمود  —                               slow push-in, dead stare, one eye twitches; total silence (one faint tick)
  9.0–12.0  عزوز  «عادي أقولك ملاحظاتي ولا تتحسس؟»  completely innocent, mid-question
  12.0      hard cut to black (silent); the file ends at 12.4
"""
import json, os, sys
sys.stdout.reconfigure(encoding="utf-8")

HERE = os.path.dirname(os.path.abspath(__file__))
DUR, FPS = 12.4, 30

# ---------------------------------------------------------------- shots (cuts are hard; no transitions)
SHOTS = [
    {'id': 'A', 'set': 'hamoud', 't': [0.0, 3.0]},    # حمود single, static
    {'id': 'B', 'set': 'azooz', 't': [3.0, 7.0]},     # عزوز single, static
    {'id': 'C', 'set': 'hamoud', 't': [7.0, 9.0]},    # حمود: slow push-in to a close-up
    {'id': 'D', 'set': 'azooz', 't': [9.0, 12.0]},    # عزوز single, a touch tighter
    {'id': 'K', 'set': 'black', 't': [12.0, DUR]},    # hard cut to black
]

# ---------------------------------------------------------------- beats (seconds)
T = {
    # A — حمود
    'exhale': 0.10,                 # tired exhale (sound start)
    'blinkA': [0.26, 0.66],         # one slow, heavy blink with the exhale
    'sitUp': [0.52, 1.08],          # slumped behind the lid → sits up
    'handsOut': [1.10, 1.42],       # hands come out from behind the lid to the sides of the laptop
    'turn': [1.44, 2.22],           # the laptop turns 180° (back → screen to عزوز)
    'lift': 10,                     # px the laptop rises off the table mid-turn
    'land': 2.22,                   # it lands: the laptop click
    'hope': [2.22, 2.62],           # a tired, hopeful little smile
    'glowOff': [1.50, 2.15],        # the screen light leaves his face as the screen turns away from him
    # B — عزوز
    'sipOut': [3.30, 3.62],         # cup comes down from the straw
    'slurp': 3.02,                  # straw slurp (sound start)
    'glance': [3.13, 3.58],         # the half-second glance down at the screen (held off 0.13 s after the cut; back up before l2 flaps)
    'clink': 3.50,                  # ice clinks as the cup comes down
    'blinkB': [4.70, 4.82],
    'critic': [4.94, 5.34],         # head tilt + critic squint
    # C — حمود
    'push': [7.0, 9.0],             # one slow, steady push-in over the whole shot, still moving into the cut …
    'pushK0': 1.6,                  # … from a medium close-up at the cut …
    'pushK': 2.05,                  # … to this camera scale (a close-up of the face)
    'pushIn': 0.2,                  # s of ease-in at the start (then constant speed: no punch-in, no stop-and-restart)
    'fgPar': 2.4, 'bgPar': 0.7,     # 2.5-D dolly: table + laptop zoom 2.4× as fast as حمود, the wall 0.7×
    'fgDrop': 540,                  # C: the near layer sits this many px lower, so only the screen's top bezel shows at the cut
    'twitch': [8.40, 8.74],         # one eye twitches (three flutters), then holds the tension
    'tick': 8.41,                   # the one faint twitch tick
    # D — عزوز
    'blinkD': [11.56, 11.70],
    'brows': [10.80, 11.30],        # brows creep up on «تتحسس؟»
    'tightD': 1.1,                  # camera scale for shot D
    'black': 12.0,
}

# ---------------------------------------------------------------- lines (word for word) + mouth syllables
# syl: words separated by ' | ', syllables by spaces; 'sound:vowel'. Vowel: a / aa / i / u / uu. A leading ^ = the lips close
# into this syllable (b, m, w). Durations: short 1.0, long 1.45, closed (ends in a consonant) +0.25; word gaps 0.45.
LINES = [
    {'id': 'l1', 'who': 'hamoud', 'tag': 'حمود', 'text': 'شباب خلصت المشروع',
     'sub': [0.86, 3.0], 'flap': [1.00, 2.28], 'energy': 0.55,
     'syl': 'sh:i ^baab:aa | kha:a last:a. | il:i. ^mash:a. roo3:uu.'},
    {'id': 'l2', 'who': 'azooz', 'tag': 'عزوز', 'text': 'اسمي كاتبه غلط',
     'sub': [3.42, 5.0], 'flap': [3.58, 4.62], 'energy': 0.95,
     'syl': 'is:i. ^mi:i | kaa:aa ti:i ^ba:a | gha:a lat:a.'},
    {'id': 'l3', 'who': 'azooz', 'tag': 'عزوز', 'text': 'والألوان أحس مو متناسقة',
     'sub': [5.0, 7.0], 'cont': True, 'flap': [5.16, 6.56], 'energy': 0.9,
     'syl': '^wil:i. al:a. ^waan:aa. | a:a his:i. | ^moo:uu | ^mit:i. naa:aa sga:a'},
    {'id': 'l4', 'who': 'azooz', 'tag': 'عزوز', 'text': 'عادي أقولك ملاحظاتي ولا تتحسس؟', 'br': 3,
     'sub': [9.06, 12.0], 'flap': [9.20, 11.36], 'energy': 1.0,
     'syl': '3aa:aa di:i | a:a goo:uu lik:i. | ^mu:u laa:aa ha:a daa:aa ti:i | ^wil:i. la:a | tit:i. has:a. sas:a.'},
]
POP = 0.08          # subtitle pop-in; the line counts as "fully on screen" only after it
# cont: the line directly continues the same speaker's previous line in the same box: it butts onto it (no gap frame)
# and the text swaps in place (no pop-in), so the box never blinks between the two.
VOWEL = {'a': (0.62, 1.00, 0.00), 'aa': (0.84, 1.05, 0.02), 'i': (0.36, 1.08, 0.12), 'u': (0.42, 0.80, -0.04), 'uu': (0.50, 0.72, -0.06)}


def syllables(line):
    """Syllable windows inside the flap window: [{t0, t1, open, width, smile, lab, gap_after}] (deterministic)."""
    words = [w.split() for w in line['syl'].split('|')]
    items = []
    for wi, w in enumerate(words):
        for si, s in enumerate(w):
            lab = s.startswith('^'); s = s.lstrip('^')
            closed = s.endswith('.'); s = s.rstrip('.')
            snd, v = s.split(':')
            wt = (1.45 if v in ('aa', 'uu') else 1.0) + (0.25 if closed else 0.0)
            items.append({'snd': snd, 'v': v, 'lab': lab, 'w': wt, 'last_in_word': si == len(w) - 1, 'word': wi})
    total = sum(it['w'] for it in items) + 0.45 * (len(words) - 1)
    t0, t1 = line['flap']; k = (t1 - t0) / total; t = t0; out = []
    for i, it in enumerate(items):
        d = it['w'] * k
        o, wd, sm = VOWEL[it['v']]
        # a little deterministic variety so the rhythm doesn't look metronomic
        o *= 0.9 + 0.2 * ((i * 37 + len(line['text'])) % 7) / 6
        if line['id'] == 'l4' and i == len(items) - 1: o = max(o, 0.82)   # the question lifts on «تتحسس؟»
        out.append({'t0': round(t, 3), 't1': round(t + d, 3), 'open': round(o * line['energy'], 3), 'width': wd, 'smile': sm,
                    'lab': it['lab'], 'gap': it['last_in_word'] and i < len(items) - 1, 'snd': it['snd']})
        t += d + (0.45 * k if it['last_in_word'] and i < len(items) - 1 else 0.0)
    return out


for ln in LINES:
    ln['syls'] = syllables(ln)
    words = len(ln['text'].split())
    need = 0.4 + 0.35 * words
    full = ln['sub'][1] - (ln['sub'][0] + (0.0 if ln.get('cont') else POP))
    ln['readable'] = {'words': words, 'need_s': round(need, 2), 'full_s': round(full, 2)}
    assert full >= need - 1e-6, (ln['id'], full, need)
    assert ln['sub'][0] <= ln['flap'][0] and ln['flap'][1] <= ln['sub'][1], ln['id']
for a, b in zip(LINES, LINES[1:]):
    assert a['sub'][1] <= b['sub'][0], (a['id'], b['id'])                       # never two boxes at once
    if b.get('cont'): assert a['who'] == b['who'] and a['sub'][1] == b['sub'][0], b['id']
    else: assert b['sub'][0] - a['sub'][1] >= 2 / FPS - 1e-6, (a['id'], b['id'])  # a real gap is at least 2 frames

# ---------------------------------------------------------------- sound
# Custom sounds are synthesised in ../audio.py (numpy); stock ones come from common/sfx.py (SFX keys).
# Levels are relative; audio.py masters the full mix to TARGET with a true-peak ceiling.
SOUND = {
    'target_lufs': -15.4, 'ceiling_dbtp': -2.4,
    'murmur': [   # café murmur bed: in for A + B, OUT for the stare (total silence), back for D, cut dead on the black
        {'t': 0.0, 'until': T['push'][0], 'from': 0.0, 'gain': 1.0, 'fade_in': 0.004, 'fade_out': 0.012},
        {'t': SHOTS[3]['t'][0], 'until': T['black'], 'from': 9.0, 'gain': 1.0, 'fade_in': 0.012, 'fade_out': 0.012},
    ],
    'murmur_lufs': -37.0,          # the bed's own loudness before mastering (sets how far it sits under the effects)
    'custom': [
        {'name': 'exhale', 't': T['exhale'], 'gain_db': -4.5, 'drive': 2.5, 'args': {'d': 0.95}},
        {'name': 'scrape', 't': T['turn'][0] + 0.06, 'gain_db': -17.0, 'args': {'d': T['turn'][1] - T['turn'][0] - 0.1}},
        {'name': 'slurp', 't': T['slurp'], 'gain_db': -4.0, 'drive': 2.0, 'args': {'d': 0.40}},
        {'name': 'clinks', 't': T['clink'], 'gain_db': -9.0, 'args': {}},
    ],
    'sfx': [   # common/sfx.py keys
        {'sfx': 'click', 't': T['land'], 'gain': 0.55, 'args': {'bright': 0.75, 'seed_': 71}},
        {'sfx': 'thud', 't': T['land'] + 0.004, 'gain': 0.10, 'args': {'d': 0.25, 'seed_': 72}},
        {'sfx': 'tick', 't': T['tick'], 'gain': 0.025, 'args': {'freq': 2600, 'd': 0.03}},
    ],
}

out = {'title': 'شعبة 404 · EP01 «الملاحظات البنّاءة»', 'duration': DUR, 'fps': FPS, 'shots': SHOTS, 'T': T, 'pop': POP,
       'lines': LINES, 'caption': 'كل قروب فيه واحد جذي 🤣', 'sound': SOUND}
json.dump(out, open(os.path.join(HERE, 'cues.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for ln in LINES:
    r = ln['readable']
    print(f"{ln['id']} {ln['tag']}: {ln['text']}  sub {ln['sub']}  fully on {r['full_s']} s (needs {r['need_s']} s)  syllables {len(ln['syls'])}")
print(f'cues.json written: {DUR} s @ {FPS} fps, {len(SHOTS)} shots')
