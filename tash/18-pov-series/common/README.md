# POV series: shared kit (`18-pov-series/common/`)

This is everything an episode needs: the character (cartoon eyes), native-style captions, the TASH typing-dots wipe, the end card, and the sound kit (cartoon SFX, two music beds, and a renderer that writes the two mixes). Every module is a pure function of `t` and draws only with our own code. There are no samples, no downloads and no paid tools.

| file | what it is |
|---|---|
| `eyes.js` | the character: SVG eyes, 14 expressions, blinks, looks, squash/stretch, tear, wink |
| `caption.js` | the TikTok "text with background" caption (Arabic, RTL, 1–2 lines), plus `povFonts()` |
| `dotswipe.js` | the typing-dots wipe into the "after" (used once per episode) |
| `endcard.js` + `endcard-cues.json` | the ink end card (2.2 s, loop-friendly), with its timing in the JSON |
| `index.js` | re-exports all four JS modules |
| `sfx.py` | SFX, `silly_groove`, `khaleeji_trap`, and `render_pov_mix` (FULL and SFX-ONLY at −14 LUFS, TP ≤ −1.5) |
| `demo/index.html` | 7 s demo page that exercises everything |
| `demo/sheet.html` | contact-sheet page (`?states` for the states sheet) |
| `demo/audio_demo.py`, `demo/sfx_demo.py` | the demo mixes, and an SFX catalogue with measurements |
| `demo/*.png` | contact sheets and spectrograms (paths below) |

Scratch goes in `<folder>/_work/`, which is git-ignored by `18-pov-series/.gitignore`.

## Contact sheets (look at these first)

- `demo/eyes-expressions.png`: all 14 expressions plus a blink (size 150 on Paper cards).
- `demo/eyes-states.png`: look L/R/U/D, cross, blink .5, tear .15/.55/.9, squash ±.3, `wink {r:1}`, cool with `flip`, and `onDark` wink and pain.
- `demo/demo-keymoments.png`: 16 key frames of the demo (hook caption, expressions, every phase of the wipe, the end card).
- `demo/demo-contact.png`: the demo MP4 at 4 frames per second.
- `demo/sfx-demo-spectrogram.png`: every SFX and both music beds, with 0.5 s gaps (catalogue order is listed in the SFX table).
- `demo/demo-mp4-spectrogram.png`: the demo MP4's audio.

---

## 0. Page skeleton

The renderer serves `tash/` as the web root, so use absolute imports.

```html
<!doctype html>
<html lang="ar"><head><meta charset="utf-8">
<link rel="stylesheet" href="/_system/tokens.css">            <!-- @font-face for Plex Arabic / Alexandria / JetBrains Mono -->
<style>html,body{margin:0;background:#0B0B0B} #stage{position:relative;width:1080px;height:1920px;overflow:hidden}</style>
</head><body><div id="stage"></div>
<script type="module">
import { boot, clamp } from '/_system/motion/kit.js';
import { makeEyes, exprAt, makeBlinker, lookAt, makeCaption, povFonts, makeDotsWipe, makeEndcard, WIPE, EC } from '/18-pov-series/common/index.js';
await povFonts();                                   // BEFORE makeCaption / makeEndcard (they measure text)
const stage = document.getElementById('stage');
// ... build scenes A/B; append in this order: scenes → captions → end card → wipe (the wipe must be LAST)
boot({ duration: T_END + EC.duration, seek: t => { /* everything from t only */ } });
</script></body></html>
```

To render, run this from `tash/`: `node _system/tools/render.mjs --page 18-pov-series/<ep>/index.html --out 18-pov-series/<ep>/_work/ep.mp4 --workers 3 --audio 18-pov-series/<ep>/_work/full.wav`. For stills, add `--stills 0.5,1.2 --stills-dir … --prefix …`. The renderer's log prints the kit's console warnings (caption overflow, end-card safe zone), so read it.

---

## 1. `eyes.js`: the character

```js
const eyes = makeEyes({ size: 300 });               // size = eye HEIGHT in px
stage.appendChild(eyes.el); eyes.place(540, 960);   // page point between the two eyes, at eye-centre height
const keys = [{ t: 0, expr: 'neutral' }, { t: 1.2, expr: 'shock' }, { t: 1.9, expr: 'pain', dur: 0.08 }, { t: 3, expr: 'cool', flip: true }];
const blink = makeBlinker(7, { skip: [[1.9, 2.6]] });              // no idle blink while the eyes are squeezed shut
const looks = [{ t: 0, x: 0, y: 0 }, { t: 0.6, x: -0.8, y: 0.1 }, { t: 1.2, x: 0, y: 0 }];
// in seek(t):
eyes.set({ expr: exprAt(t, keys), blink: blink(t), look: lookAt(t, looks), spin: t * 540, tear: clamp((t - 4) / 0.9) });
```

### Exports

| export | signature | notes |
|---|---|---|
| `makeEyes(opts)` | returns `{ el, g, set(state), place(x, y), lookToward(px, py, range=600), geom }` | `el` is an absolutely positioned `<svg>`. To draw inside your own SVG, append `g` and use `state.x`/`y`. |
| `exprAt(t, keys, {dur=.12, back=1.6})` | `keys: [{t, expr, dur?, pop?, flip?}]` sorted by t; returns a pose | outBack crossfade plus an automatic squash/stretch "boing" on every key. Pass the result as `set({expr: pose})`. |
| `makeBlinker(seed, {start=.6, end=120, min=2.2, max=4.4, double=.22, skip=[[a,b]]})` | returns `fn(t)` giving 0..1 | Idle blinks every 2.2–4.4 s, 22 % doubled. `fn.times` lists the start times. `skip` ranges also block blinks starting in the last 0.25 s before `a`. |
| `blinkAt(t, times)`, `blinkShape(dt)` | 0..1 | Explicit blinks. Shape: close 55 ms, hold 30 ms, open 115 ms (0.2 s total). |
| `lookAt(t, keys, {dur=.09})` | `keys: [{t, x, y, dur?}]`; returns `{x, y}` in −1..1 | outExpo saccades. At ±1 the pupil touches the rim. |
| `squashAt(t, keys)`, `SQUASH_GAIN` (1.3) | | Peak squash ≈ 0.73 × pop at ~60 ms, settling in ~0.3 s. Shock gives ≈ 19 % stretch. |
| `pose(name, {flip})`, `blendPose(a, b, k)`, `flipPose(p)` | | Build or mix poses yourself (e.g. 70 % sad + 30 % angry). |
| `EXPRESSIONS`, `EXPRESSION_NAMES` | | The 14 presets (per-eye numeric params, listed at the top of eyes.js). |

`makeEyes` opts:

| opt | default | |
|---|---|---|
| `size` | 240 | eye height in px |
| `gap` | .1·size | |
| `outline` | .036·size | |
| `white` | `#F5F5E9` | |
| `ink` | `#0B0B0B` | |
| `browThick` | .155·size | |
| `tearSide` | `'R'` | |
| `tearColor` | `#BFE3F0` | |
| `onDark` | false | Set to **true on dark backgrounds**: brows, the shut-eye line and the «> <» chevrons switch to Paper. |
| `line` | | an explicit colour for those strokes |

`set(state)` fields. All are optional and absolute; nothing accumulates.

| field | meaning |
|---|---|
| `expr` | name or pose (from `exprAt`) |
| `blink` | 0..1, both eyes |
| `wink` | number (the **screen-left** eye) or `{l, r}`, 0..1 |
| `look` | `{x, y}` −1..1 (+x = screen right, +y = down) |
| `cross` | + converges the pupils (1 = halfway toward the nose, 2 = fully cross-eyed) |
| `brow` | `{l, r}`: a number is a y offset in eye half-heights (− = up), or `{y, a}` where `a` is extra angle in radians |
| `squash` | added to the automatic impulse (+ = wider and shorter, − = taller) |
| `tear` | 0..1. 0–.3 wells up on the lower lid; .3–1 falls about 1.05·size, stretching, and fades over the last 18 %. One eye only (`tearSide`). |
| `spin` | degrees of the dizzy spiral (drive it from t, e.g. `t*540`) |
| `pupil` | size multiplier |
| `red` | 0..1 override of the red-eye pupil |
| `scale`, `tilt` (deg), `x`, `y` | the whole pair |

"L"/"R" always mean the eye on the **left or right of the screen**. `flip: true` on a key mirrors the asymmetric presets (cool, dizzy, wink).

### Expressions (see `demo/eyes-expressions.png`)

| name | reads as | pop (squash +, stretch −) | use for |
|---|---|---|---|
| `neutral` | round open eyes | .07 | default, listening |
| `happy` | lower-lid crescents, brows up | .12 | pleased, "nice" |
| `cool` | half lids, the screen-left brow raised (`flip` for the other) | .08 | smug, "I got this", the after |
| `shock` | huge eyes, tiny pupils, brows very high | **−.26** (big stretch) | the reveal, the deadline |
| `pain` | eyes squeezed shut «> <», brows knitted down | .24 | ouch, cringe, a hit lands |
| `squint` | narrow slits, pupils still visible, brows down | .18 | suspicion, strain, reading tiny font |
| `dizzy` | spiral pupils (needs `spin`), lopsided brows | .12 | too many tabs, edits, overload |
| `red` | red-eye pupils (photo-flash gag), brows up | −.14 | the flash or photo gag |
| `faint` | x_x pupils, worried brows | .16 | knocked out, "I'm done" |
| `sleepy` | heavy lids, pupils low | .04 | 3 AM, the boring before |
| `wink` | screen-left eye closed in a happy curve, other eye happy (`flip` for the other) | .10 | the payoff, with a `ting` |
| `sad` | worried lids and brows, big pupils looking down (pair it with `tear`) | .06 | the fail, `womp_womp` |
| `meh` | flat half lids, small pupils | .05 | unimpressed |
| `angry` | lids slanted in, brows down hard | .14 | rage at the printer or software |

`squint` and `pain` are different: squint keeps the pupils, while pain shuts the eyes into chevrons. `wink` (the expression) and `state.wink` (a lid you can add to any expression) are separate.

### Geometry (to plan a layout)

- The visible pair is about **1.7·size wide** (≈ 2·size on `shock` or at squash peaks).
- It runs from about **1.25·size above** the place point (shock brows) to **0.55·size below** it. A falling tear reaches about **1.5·size below**.
- In the demo, size 300 at (540, 960) fits a card from y 470 to 1450 with room for the shock pop.
- `geom` gives `{size, eyeW, eyeH, gap, outline, hw, top, bot, centers}`. The svg box is `2·hw × (top+bot)`, with `top = 1.375·size` and `bot = 1.6·size`, and overflow is visible.
- `lookToward(px, py, range)` turns a page point into a look vector (for "eyes follow the cursor or the file").

---

## 2. `caption.js`: native caption

```js
const hook = makeCaption('POV: انت ملف العرض الساعة ٣ الفجر', { y: 280 });   // y = TOP of the box
const cap2 = makeCaption('ركّز على الحواجب', { y: 280 });
stage.append(hook.el, cap2.el);
// seek(t):
hook.at(t, 0, 1.68, { instant: true, out: 'cut' });   // the HOOK: fully on screen from frame 0, no entrance
cap2.at(t, 1.68, 3.7);                               // pop-in (0.2 s outBack from 0.62) and pop-out (0.1 s)
```

- `makeCaption(text, opts)` returns `{ el, at(t, tIn, tOut=null, {instant=false, out='pop'|'cut'|'none'}), lines, size, w, h, top, bottom, x }`. `at` returns true while visible.
- Opts and defaults:
  - placement: `x` 540 (centre), `y` 260 (top; keep ≥ 240), `maxWidth` 880.
  - type: `size` 62 → `minSize` 48 (shrinks in 2 px steps), `maxLines` 2, `font` `'plex'` (or `'alexandria'` or a CSS family), `weight` 700, `lineHeight` 1.34, `balance` true, `dy` 0.
  - box: `bg` `#FFFFFF`, `color` `#0B0B0B`, `radius` 22, `padX` 28, `padY` 16.
  - motion: `popIn` .2, `popOut` .1, `from` .62, `overshoot` 2.0, `origin` `'50% 50%'`.
- Size: a 1-line caption at 62 px is 115 px tall and a 2-line one is 198 px. So with y 280, the box ends at 395 or 478. Use `cap.bottom` to place things under it.
- Each line gets its own white box, and the boxes merge with convex and concave rounded corners (`stackPath`).
- Breaks fall **between words only**. `\n` forces a break. The text renders **exactly** as given: if the joined lines differ from the text, it logs `console.error`, and if the text needs more than `maxLines` at 48 px, it logs a warning. There is no letter-spacing anywhere.
- Arabic is real DOM text shaped by Chromium, `dir=rtl`. A Latin `POV:` at the start of an Arabic line shows on the **right** with its colon to its left (correct RTL order). Write digits in Arabic lines as Arabic-Indic (٣), since the caption does not convert them.

---

## 3. `dotswipe.js`: the typing-dots wipe

```js
const wipe = makeDotsWipe({ cy: 960 });              // centre of the typing bubble (put it on the character)
stage.appendChild(wipe.el);                          // LAST child: it must cover captions too
// seek(t):
const w = wipe.at(t, T_WIPE);
sceneA.style.display = w.showB ? 'none' : '';  sceneB.style.display = w.showB ? '' : 'none';
```

- `makeDotsWipe(opts)` returns `{ el, at(t, t0) → state, cues(t0) → [{name, t}], WIPE }`. Opts: `width`/`height` 1080×1920, `cx` 540, `cy` 900, `dotR` 26, `gap` 82, `bubble` true (an ink bubble behind the dots, so they read on light scenes; on an ink scene you may set it to false), `ink`, `lime`, `rim` 64.
- `wipeAt(t, t0)` (no DOM) returns `{local, active, phase: 'before'|'typing'|'grow'|'hold'|'open'|'done', cover 0..1, showB, growK[3], openK[3]}`. Index 0 is the **right** dot (Arabic order: right to left).
- `WIPE` timing, in seconds after `t0`. These are the same numbers `cues()` returns.

| key | s | picture | sound (see `demo/audio_demo.py`) |
|---|---|---|---|
| `in` | 0 | bubble and three lime dots pop in | (optional soft `pop`) |
| `ticks` | .16 .25 .34 | each dot's bounce peak, right to left | `tick` at 2200, 2500, 2800 Hz |
| `antic` | .44 | squash (anticipation) | |
| `grow` / `whoosh` | .52 | dots swell into lime-rimmed ink discs (stagger .04; no ink core under 9 px, so no pinhole on a dot's first swell frame) | `whoosh_big(d=.4)` **starting** here (its peak meets the swell) |
| `cover` | .84 | frame fully ink | music A stops here (`until`); duck before it |
| `cut` | .86 | `showB` flips (hidden under the cover) | |
| `open` | .88 | **the DROP**: holes open right to left with lime rims (stagger .05, .32 s) | `impact` plus `khaleeji_trap` placed at this time |
| `end` | 1.3 | fully revealed, `el` hidden | |

---

## 4. `endcard.js`: the end card

```js
const end = makeEndcard({ hero: 'خلّ شغلك يسولف عنك', heroLimeWord: 'يسولف', sub: 'للطلاب',
                          service: 'برزنتيشن، تقارير، بوسترات، فيديو', small: 'POV — EP 01' });
stage.appendChild(end.el);                           // after the scenes and captions (it is full-frame ink)
// seek(t):
const inEnd = end.at(t, T_END);                      // hidden before T_END; you can hide the scenes while inEnd is true
// duration = T_END + EC.duration (2.2 s). Hold longer if you like: the last frame is a composed, static frame.
```

- `makeEndcard(params)` returns `{ el, at(t, t0) → bool, render(τ), cues(t0), duration, layout }`.
- Params:

| param | default | notes |
|---|---|---|
| `hero` | | ≤ 2 lines; Alexandria 800, 92 px, Paper, balanced |
| `heroLimeWord` | | whole word(s) of `hero` shown in Lime; warns if not found |
| `service` | | Plex 500, 44 px; shrinks to fit 780 px |
| `cta` | «دزّ لنا بالخاص» | lime pill |
| `sub` | | optional lime-outline chip, e.g. «للطلاب» |
| `small` | | optional Latin mono label at (72, 236) |
| `logoW` | 380 | |
| `cy` | 860 | stack centre y |
| `heroSize` | 92 | |
| `duration` | 2.2 | |
| `whatsapp` | true | a «واتساب:» row as the FIRST contact row (see below); `false` leaves it out |

- The handles are fixed in code (`HANDLES`), so never retype them:
  - «إنستقرام: ‎@tash.creative.kw»
  - «تيك توك: ‎@tash.creative»

  Each handle is a `<bdi dir=ltr>` that starts with U+200E. The Arabic label stays on the right and @ shows at the left of the handle.
- **WhatsApp row** (option `whatsapp`, default ON): «واتساب: ‎<number>», above the two handles, same type as the handle rows but
  with a Paper label (it is the main contact), the number a `<bdi dir=ltr>` starting with U+200E. The number is **never in this
  repo** (it is public): `endcard.js` reads it at runtime with `fetch('/18-pov-series/common/contact.local.json')`
  (git-ignored, `{"whatsapp": "…", "whatsapp_display": "#### ####"}`; only `whatsapp_display` is used, Latin digits and
  spaces). If that file is missing, unreadable or malformed, the row is skipped silently and the stack re-centres (exported
  `CONTACT` is then `null`). It rises one stagger before the handles (`EC.whatsapp` if set, else `handles[0] − .06` = .62).
  Never type the number into source, captions, SCRIPT.md or logs.
- A `heroSize` above 92 also scales the gap under the hero (a big one-line hero gets more air).
- `layout`: `{wordmark:{x,y,w,h}, top, bottom, Y:{wm, hero, sub, service, cta, wa, ig, tt}, whatsapp}` (`Y.wa` and `whatsapp: true` only when the row is shown). The demo stack (with `sub`) runs from about y 320 to 1400 with the WhatsApp row (350 to 1370 without it). The self-check warns in the render log if the bottom passes 1500, or if anything below y 900 reaches past x 930 (the action rail).
- Animation:
  - The wordmark's three lime dots type once, large (2.1×) at frame centre.
  - They arc into the ش as the body wipes in right to left and slams on the **snap**.
  - The shadda springs in.
  - The lines rise in (the hero words also unblur).
  - A slow 1 → 1.022 push runs underneath. There is no fade-out, so it loops.
- Timing comes from `endcard-cues.json` (exported as `EC`; `sfx.py` reads the same file). All values are seconds after `T_END`:

| key | value |
|---|---|
| dots_in | 0 |
| ticks | .11, .19, .27 |
| whoosh | .20 |
| **snap** | **.34** |
| shadda | .42 |
| shadda_land | .50 |
| hero | .40 |
| sub | .50 |
| service | .56 |
| cta | .62 |
| whatsapp row | .62 (computed) |
| handles | .68 / .74 |
| small | .74 |
| duration | 2.2 |

- Sound: one cue, `dict(sfx='sonic_logo_pov', t=T_END)`, carries dots-in, ticks, whoosh, the طشّ hit on the snap and the shadda pop. Stop the music at `T_END + EC['snap']` and duck it before then (see §5).

---

## 5. `sfx.py`: sound kit

```python
import os, sys; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'common'))
from sfx import *            # SR, SFX, HIT, hit_offset, silly_groove, khaleeji_trap, beat_times, render_pov_mix, EC, ...
T_WIPE, T_END = 9.0, 12.4; WIPE = dict(ticks=[.16, .25, .34], whoosh=.52, cover=.84, drop=.88)
cues = [dict(sfx='flash_charge', t=2.0, align='hit', gain=.5), dict(sfx='flash_pop', t=2.0), dict(sfx='shutter', t=2.03, gain=.6),
        dict(sfx='whip', t=3.1, align='hit', gain=.7), dict(sfx='boing', t=4.0, args=dict(pitch=1.2)),
        *[dict(sfx='tick', t=T_WIPE + x, args=dict(freq=f), gain=.5) for x, f in zip(WIPE['ticks'], (2200, 2500, 2800))],
        dict(sfx='whoosh_big', t=T_WIPE + WIPE['whoosh'], args=dict(d=.4), gain=.8),
        dict(sfx='impact', t=T_WIPE + WIPE['drop'], args=dict(d=1.0, space=.15), gain=.5),
        dict(sfx='ting', t=11.0, gain=.7), dict(sfx='sonic_logo_pov', t=T_END)]
music = [dict(x=silly_groove(120, 5), t=0.0, until=T_WIPE + WIPE['cover']),
         dict(x=khaleeji_trap(150, 2), t=T_WIPE + WIPE['drop'], until=T_END + EC['snap'], gain=.9)]
ducks = [(T_WIPE + WIPE['cover'] - .25, -10, .2), (T_END - .1, -12, .4)]      # air before the drop and before the logo hit
render_pov_mix(T_END + 2.2, cues, music, out_full='_work/full.wav', out_sfx='_work/sfx.wav', ducks=ducks)
```

- **`render_pov_mix(duration, sfx, music=(), out_full=None, out_sfx=None, duck_db=-4.0, music_gain=1.0, ducks=(), target=-14.0, ceiling=-1.5, sfx_verb=0.12)`**
  - It writes FULL (music + SFX) and SFX-ONLY as 48 kHz stereo float WAVs. Each one is mastered **independently** to −14 LUFS with true peak ≤ −1.6 dBTP (it targets ceiling − 0.1 so ffmpeg also reads ≤ −1.5).
  - It returns `{'full': (lufs, tp), 'sfx': (lufs, tp), 'arrays': {...}}`.
  - `sfx` items: `{sfx: name, t, gain=1, pan=0, args={}, align='start'|'hit', verb=1}` or `{x: array, t, gain, pan}`.
  - `music` items: `{x, t, gain=1, until=None, fade_out=.015}`.
  - The music ducks by `duck_db` under every SFX cue (6 ms attack, 120 ms hold, 300 ms release). `ducks=[(t, depth_db, hold_s)]` adds extra dips.
  - The master's limiter look-ahead is compensated, so cue onsets land on the sample (measured lag: 0).
- `align='hit'` subtracts `hit_offset(name, **args)`, so the perceptual hit lands on `t`. This matters for the whooshes, `whip` and `flash_charge`; for everything else the hit is at 0.
- Every SFX reseeds the noise, so it is deterministic. `SFX` is the registry; it also exposes the engine's `tick(freq=2300)`, `pop(f0, f1, d)`, `impact(d=2.2, space=.3)`, `tash_hit()`, `riser(d)` and `downlifter(d)`.

### SFX list

Measured in `common/_work/sfx-demo.json`:
- "length" is the array length.
- "active" is the time to the last sample above −50 dB of its own peak.
- "centroid" is the spectral centroid.
- The catalogue `demo/sfx-demo-spectrogram.png` runs in this table's order, 0.5 s apart.

| name (args) | length / active | hit | centroid | character | use for |
|---|---|---|---|---|---|
| `flash_charge(d=.45)` | .45 / .45 | **at the end** (.45) | 4.1 kHz | thin rising capacitor whine | before `flash_pop` (`align='hit'` at the pop time) |
| `flash_pop()` | .30 / .20 | 0 | 7.4 kHz | hard click, bright "pfft", tiny zap ring | camera flash, the red-eye gag |
| `shutter()` | .12 / .10 | 0 | 5.1 kHz | "ch-chk" | 30 ms after the flash |
| `boing(pitch=1, d=.7)` | .70 / .69 | 0 | 1.4 / 1.6 / 2.0 kHz at pitch .8 / 1 / 1.3 | jaw-harp spring, fast wobble, falling formant | squash pops, bounces, the "shock" stretch |
| `whoosh_fast(d=.28)` | .28 / .28 | .154 (55 %) | 6.2 kHz | quick swish, light low end | snaps, quick moves |
| `whoosh_big(d=.55)` | .55 / .54 | .33 (60 %) | 4.6 kHz | bigger air move | camera push; the wipe (`d=.4`) |
| `whip(d=.18)` | .18 / .18 | .126 (70 %) | 8.0 kHz | very short high whip | head turns, look-snaps |
| `record_scratch(d=.42)` | .42 / .42 | .04 | 5.5 kHz | "rrrip-stop" vinyl scratch | "wait, what" freeze |
| `womp_womp(d_note=.32, last=1.15)` | 2.71 / 2.58 | notes at 0, .32, .64, .96 | 2.2 kHz | sad trombone G3→F#3→F3→E3 (measured 196 → 184 → 174.5 → 165 Hz, ±30 cent wobble, sags to 160 Hz) | the fail. `d_note=.16, last=.4` gives a 1.2 s short version |
| `dizzy_whirl(d=1.2)` | 1.2 / 1.2 | .06 | 1.85 kHz | warbling birdie whistles circling (auto-pan), soft air | `dizzy` |
| `thud(d=.45)` | .45 / .44 | 0 | 183 Hz | soft heavy body plus knock (harmonics so phones hear it) | something hits the desk, `pain` |
| `dust_puff(d=.55)` | .55 / .53 | .02 | 5.9 kHz | soft "poof", wide | `faint`, landing |
| `ting(freq=2350)` | 3.12 / 1.72 | 0 | 4.8 kHz | one bright bell sparkle and octave glint | the wink |
| `slam(d=.6)` | 1.30 / .43 | 0 | 1.9 kHz | crack, body, short rattle, small room | laptop lid, door |
| `click()` | .08 / .04 | 0 | 6.2 kHz | press and release (32 ms) | mouse/trackpad |
| `double_click(gap=.11)` | .19 / .15 | 0 | 4.5 kHz | two clicks | opening a file |
| `caption_pop()` | .06 / .06 | 0 | 0.9 kHz | tiny pop | captions (gain ≤ .5) |
| `sonic_logo_pov()` | 4.2 / 1.6 | 0 = end-card frame 0 | 7.8 kHz | the TASH logo cut to `endcard-cues.json` | `t=T_END` |
| `silly_groove(bpm=120, bars=4, key='F')` | bars·4 beats + .6 s tail | | 2.2 kHz | the "before": oom-pah tuba, pizzicato chords, cheeky marimba with a chromatic climb, rim on 2 and 4, shaker, soft kick. Peak −3 dBFS. | music A |
| `khaleeji_trap(bpm=150, bars=4, root='D')` | bars·4 beats + 1.0 s tail | **array start = the DROP** (tabl and impact) | 2.6 kHz | the "after": half-time 808 trap with mirwas dum/tak, group claps on 3, hat rolls, a Bayati pluck motif (E half-flat). Peak −3 dBFS. | music B at the wipe's `open` |

`beat_times(bpm, bars, start)` returns beat times. These tempi are frame-friendly: 120 bpm (15 frames per beat), 150 (12), 128.57 (14), 112.5 (16).

### Measured (demo files are in `common/_work/`, git-ignored and regenerable)

| file | integrated | LRA | true peak | notes |
|---|---|---|---|---|
| `sfx-demo.wav` (32.15 s) | −14.1 LUFS | 8.8 LU | −1.61 dBTP; ffmpeg peak −1.6 | percussive onsets within +0.0..+2.9 ms of the cue. Whooshes reach −30 dB 25–60 ms after their start by design, which is why `align='hit'` exists. |
| `demo-full.wav` and `demo-sfx.wav` (7.0 s) | −14.02 LUFS (ffmpeg −14.0) | 2.5 LU | −1.65 dBTP (ffmpeg −1.7) | |
| `demo.mp4` | −13.9 LUFS | | −1.5 dBFS | h264 1080×1920 at 30 fps, AAC 48 kHz stereo. Cross-correlation of MP4 audio against the WAV gives a lag of **0 samples**, globally and at 0.96 / 1.68 / 4.5 / 4.8 s. |

To measure your own files: `bash _system/tools/audio-check.sh file.wav spec.png` (loudness, LRA, peak and a spectrogram you should look at). For the picture, run `bash _system/tools/contact.sh ep.mp4 sheet.png 4`. Nobody on the team can listen, so report numbers and what the spectrogram shows, and never say how anything "sounds".

---

## 6. Demo

- `demo/index.html` (7.0 s):
  - 0.00–3.3: all 14 expressions on a Paper card, 0.24 s each, with idle blinks, saccades, dizzy spin and the sad tear. The hook caption is instant from frame 0 to 1.68, then «ركّز على الحواجب».
  - 3.3: the wipe into the Char card with `onDark` eyes. They are `cool`, then wink at 4.5 (with the `ting`).
  - 4.8–7.0: the end card.

  It exposes `window.POV_DEMO` with the cues, the end-card layout and the caption lines.
- To rebuild (from `tash/`):
  1. `python3 18-pov-series/common/demo/audio_demo.py`
  2. `python3 18-pov-series/common/demo/sfx_demo.py`
  3. `node _system/tools/render.mjs --page 18-pov-series/common/demo/index.html --out 18-pov-series/common/_work/demo.mp4 --workers 3 --audio 18-pov-series/common/_work/demo-full.wav`

  The renderer runs at about 45 fps with 3 workers.

---

## 7. Gotchas and limits

1. **`await povFonts()`** before any `makeCaption` or `makeEndcard`, and link `/_system/tokens.css`. Without them, lines are measured with fallback fonts and break wrongly.
2. `endcard.js` uses a **top-level `await fetch`** of `endcard-cues.json` (resolved from `import.meta.url`). Import it from a `type="module"` script that the renderer serves. It does not work over `file://`.
3. **Append order**: scenes, then captions, then the end card, then **the wipe last**. The wipe covers everything at `cover`, and you switch scenes on `w.showB`.
4. **Screen sides**: L/R in poses, `wink` and `brow` mean the screen-left and screen-right eyes. Use `flip: true` on a key for the mirrored cool, dizzy or wink.
5. Use **`onDark: true`** for eyes on Ink or Char backgrounds. Without it, the ink brows, the wink line and the pain chevrons disappear. The eye whites stay Paper.
6. **Two off-brand colours** live inside the character: the pale-blue tear (`#BFE3F0`) and the red-eye pupil. Both are diegetic cartoon gags. If an episode wants a strict palette, pass `tearColor: '#F5F5E9'`; don't use the red preset.
7. Idle blinks fire on any expression. Use `skip: [[a, b]]` for beats where the eyes are shut or meant to stare (pain, wink, faint, a held shock). Blink also closes the dizzy and x_x eyes.
8. `spin` and `tear` are not animated by the rig. Drive them from `t` (`spin: t*540`, `tear: clamp((t-t0)/0.9)`). A full tear fall takes the drop about 1.05·size below the eye, so keep room or end it early (`tear` ≤ .8).
9. Shock pops stretch the eyes by about 19 % for ~0.1 s, and the shock brows reach about 1.25·size above centre. Leave headroom under the caption.
10. Captions never re-letter or re-order. What you pass is what shows. Put the **hook** at `instant: true` from 0. Keep `y ≥ 240`, and keep everything inside x 72..1008, y 220..1500, out of the right 150 px below y 900. Captions at maxWidth 880 centred on 540 stay inside 100..980. Check `cap.bottom`.
11. Arabic copy rules still apply to everything you pass in:
    - use «على» with platform names;
    - no «|» in titles;
    - no «·» next to digits;
    - Arabic-Indic digits in Arabic lines;
    - no emoji.
    
    The kit can't fix copy.
12. The end card warns but does not move anything if the stack breaks the safe zone. Long `service` text shrinks to fit. A 3-line hero will push the stack, so keep the hero ≤ 2 lines and read the render log.
13. **Sound alignment**:
    - whooshes and `whip` peak late, so cue them with `align='hit'`;
    - `flash_charge` *ends* on its hit;
    - `khaleeji_trap`'s first sample *is* the drop, so place it at `T_WIPE + .88`;
    - stop or duck the music before `T_END + EC['snap']` so the logo hit lands in air.
14. FULL and SFX-ONLY are mastered **separately** to −14 LUFS, so relative levels differ between the two files (the SFX-only file is pushed up and limited harder). Balance with `gain` per cue, look at both spectrograms, and keep `caption_pop` and clicks at least 6 dB under the gags.
15. Everything must stay a pure function of `t`: no `Date`, no `Math.random` (use the seeded `rng` from kit.js), no CSS animations or transitions.
