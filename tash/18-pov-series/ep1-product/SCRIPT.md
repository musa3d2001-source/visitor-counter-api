# «POV: إنت منتج…» / TASH POV series, episode 1: PRODUCTS
`POV SERIES, EP1: PRODUCT`. **ليل علامة خيالية للعرض** (LAYL is TASH's own fictional demo brand)

9:16, 1080×1920, 30 fps, 14.00 s (420 frames), H.264 + AAC 48 kHz. Picture and sound are our own code
(Three.js + SVG + `tashaudio.py` / `common/sfx.py`). No AI footage, no AI voice, no samples, no paid tools.

Files:
- `TASH-pov-product-9x16.mp4` has the FULL mix (music + SFX).
- `TASH-pov-product-9x16-sfx.mp4` has the SFX-ONLY mix, for posting with a trending sound from the app.
- `poster.png` is the cover. `contact-sheet.png` holds the frames.

---

## ١. الفكرة / The idea

**بالعربي:** المنتج هو البطل، وعنده عيون. قنينة «ليل» على سرير مكركب: شرشف ورد، جوراب، شاحن. وصاحبها قرّر
يصوّرها «بروحه» بكاميرا الجوال. كل غلطة تصوير نعرفها كلنا تصير ضربة على البطل نفسه:

- **الفلاش:** فلاش بالوجه، ضو مسطّح، ظل أسود قاسي، وعيون حمرا.
- **الإبهام:** إبهام وردي مغبّش ماخذ ثلث العدسة، والقنينة تميل تبي تشوف.
- **الزوم والبورتريه:** زوم رقمي مكسّر، ميلان، ووضع «بورتريه» يغبّش الغطا ويخلي الجوراب واضح.
- **البوست:** ٣ لايكات… وحدة منهم أمّه. دمعة ووَمب وَمب.

بعدين خدش أسطوانة، وتجميد، و«ونفس المنتج… عند طشّ:». نقاط طشّ تمسح الشاشة ونطلع بستوديو حقيقي: إضاءة، رذاذ
بالتصوير البطيء، العيون تطلع «كول»، وغمزة ولمعة على الغطا. والخاتمة: «منتجك يستاهل أحسن من فلاش الجوال.»

**English:** A product with eyes lives through every DIY phone-photo sin:
- the harsh flash, with red-eye;
- a thumb over the lens;
- a dutch tilt, a pixelated digital zoom and a portrait mode that blurs the product and keeps the sock sharp;
- the post that gets 3 likes, one of them his mum.

Then a record scratch, the TASH typing-dots wipe, and the same bottle gets the TASH studio treatment: lighting, a
slow-motion mist, a cool look and a wink. The end card says "Your product deserves better than a phone flash."

**Why it can trend:**
- Everyone has taken, or received, *that* photo. The joke is recognition, not a sales pitch.
- The hook is on screen from frame 0, and every gag reads in under a second with the sound off (picture, eyes and
  captions carry it).
- The before and after contrast is the proof of our work, so we never have to claim it.

## ٢. جدول الإيقاع / Beat table (final times, seconds)

Retimed in the FIX pass: the hook is compressed (eyes open at 0.10, the flash at 0.965) and everything after the flash
is 0.5 s earlier than v1, still on the 120 bpm grid before the drop and the 150 bpm grid after it.

| الوقت / time | اللقطة / shot | ما يصير / what happens |
|---|---|---|
| 0.00 | B1 phone | **Hook, instant:** «POV: إنت منتج… / وصاحبك قرّر يصوّرك بروحه» over a cheap phone-camera view: LAYL on a messy bed (floral sheet, sock, cable). Eyes closed, slouched. |
| 0.10 | B1 | Eyes open (pop), 0.1 s ramp. |
| 0.35 | B1 | Straightens up proudly, happy eyes (boing). |
| 0.60 | B1 | The flash icon turns on (click). Eyes go worried and look at it. |
| 0.965 | B1 | **GAG 1, FLASH:** 3 full-white frames (0.967–1.033), then a fast-decaying veil (0.56·e^−(Δt−0.1)/0.045, gone by about 1.2). Shutter at 0.995. |
| 1.065 | B1 | Harsh flash look: flat light, a blown hotspot on the glass, a hard black shadow on the pillow. Squint-pain and recoil (thud). |
| 1.50 | B1 | Red-eye (boing), held to 2.0. The poster is this moment (1.8). |
| 2.00 | B1 | **GAG 2, THUMB:** a blurry pink thumb accelerates in. |
| 2.133 | B1 | The thumb slams onto the lens on frame 64, the same frame as the thud, with a small squash rebound. Shock. |
| 2.50 | B1 | The bottle leans out to peek around the thumb, pivoting on the edge of its base, with a contact shadow on the sheet. |
| 3.00 | B1 | The thumb slides out. |
| 3.25 | B1 | **GAG 3:** dutch tilt (about 15°). |
| 3.50, 3.60, 3.70 | B1 | Digital zoom steps 2x, 3x, 4x: framing 1.06 / 1.13 / 1.4 toward the lower left (4x is an obvious crop), pixel size 3 / 5 / 7 px. |
| 3.58–3.89 | B1 | The AF box appears on the bottle (3.58), jumps to the **sock** (3.72) and locks with two pulses (3.82, 3.89; double click). |
| 3.82 | B1 | "PORTRAIT" turns on. The sock (navy knit, striped cuff, mustard heel and toe) stays crisp. The blur eats the cap (dust puff). |
| 3.95 | B1 | The eyes look up at the blurry cap. |
| 4.25 | B1 | Deadpan, one brow down. |
| 4.50 | B1 | Shutter. The photo freezes. A slow, unimpressed blink (4.51–4.77). |
| 4.75 | P1 post | The photo flies into a generic post card. |
| 5.00 | P1 | The card lands (thud): grey avatar, outline heart, «٣ لايكات». |
| 5.05 | P1 | Caption «٣ لايكات… / وحدة منهم أمّه». |
| 5.20–5.25 | P1 | Sad eyes, womp-womp (5.25). |
| 5.55 | P2 | **Scale cut** onto the face in the post (2x, slow creep). The tear rolls. |
| 6.50 | P2 | **Record scratch.** Freeze punch: 2 frames pushed in 4.5 % and desaturated, then held at +3 %. |
| 6.55 | P2 | Caption 2 is gone and «ونفس المنتج… عند طشّ:» pops in. |
| 6.64 | P2 | A hopeful glance up at the caption. |
| 6.82 | W wipe | The TASH typing-dots wipe. The bubble pops up beside the face (up-left, tail toward it), 3 dots tick, then swell to cover. |
| 7.70 | A1 studio | **The drop** (Khaleeji trap). The holes open onto LAYL in the studio (no lime rims), orbit, gold dust. No eyes: the product is just beautiful. |
| 8.12–8.22 | A1 | Cap press, slow-motion atomiser mist. |
| 9.30 | A2 hero | Hero push-in on the black floor. |
| 10.10 | A2 | **The eyes pop** onto the glass, cool and confident. |
| 10.50 | A2 | **Wink** at the lens (the open eye's pupil looks into the lens), with a four-point star "ting" on the cap, 1.5x bigger than v1. Open again at 10.86. |
| 11.30 | E end | End card, entered 0.12 s into its own timeline (`end_skip`), so its first frame already shows the typing dots. Snap and «طشّ» hit at 11.52. Hero line and CTA hold for about 2.2 s. |
| 14.00 | — | End (420 frames). |

## ٣. كل النصوص على الشاشة / Every on-screen string (rendered letter for letter)

| النص | وين / where | الوقت |
|---|---|---|
| POV: إنت منتج… / وصاحبك قرّر يصوّرك بروحه | hook caption (2 lines, `\n` break) | 0.00–4.75 |
| ٣ لايكات… / وحدة منهم أمّه | caption 2 | 5.05–6.50 |
| ٣ لايكات | post card footer, next to the heart | 4.75 until the wipe covers |
| ونفس المنتج… عند طشّ: | caption 3 | 6.55 until the wipe covers |
| منتجك يستاهل أحسن من فلاش الجوال. | end-card hero line (3 lines, «أحسن» in Lime) | 11.58–14.0 |
| صور إعلانية وريلز لمنتجك | end-card service line | 11.74–14.0 |
| دزّ لنا بالخاص | end-card CTA pill | 11.80–14.0 |
| إنستقرام: ‎@tash.creative.kw | end-card handle (LTR isolate, U+200E before @) | 11.86–14.0 |
| تيك توك: ‎@tash.creative | end-card handle (LTR isolate, U+200E before @) | 11.92–14.0 |
| طشّ | end-card wordmark (kit logo) | 11.52–14.0 |
| ليل: علامة خيالية للعرض | end-card corner note (Smoke, top-right) | 11.92–14.0 |
| ليل: علامة خيالية للعرض | poster only: under the «طشّ» wordmark in the cover chip | poster |
| PORTRAIT, 1x / 2x / 3x / 4x, HD | generic camera UI (Latin, no brand look-alike) | 0–4.75 |
| ليل / LAYL / EAU DE PARFUM · No.07 | the bottle's own label (LAYL asset; tiny, not key text) | throughout |

Notes:
- The digits in Arabic lines are Arabic-Indic (٣).
- There is no «|» in any title and no letter-spacing on Arabic.
- No emoji glyphs: the heart, comment and send icons are SVG outlines, and the star is an SVG path.

## ٤. الصوت / Sound

Two mixes, built from the same `src/cues.json` that drives the picture, AAC 48 kHz stereo. Measured on the MP4s
(ffmpeg ebur128, true peak): FULL **−14.0 LUFS**, **−2.1 dBTP**, LRA 4.4 LU; SFX-ONLY **−14.0 LUFS**, **−2.6 dBTP**,
LRA 5.7 LU.

The WAVs are mixed with `audio_target` −13.85 LUFS and `audio_ceiling` −2.8 dBTP (both in `cues.json`). The AAC encode
reads about 0.15 LU lower. Without the extra headroom, it pushed the flash click about 2.5 dB over the WAV's peak
(+0.8 dBTP at a −1.5 ceiling). For the same reason, the flash pop is low-passed at 9 kHz with a 1.5 ms attack
(`"soften": 9000`).

**Music (FULL mix only):**

| from | to | bed | notes |
|---|---|---|---|
| 0.00 | 5.00 | `silly_groove` (120 bpm, F, plucky) | dies with a 0.38 s tape-stop as the post card lands |
| 5.00 | 7.70 | silence | the womp-womp, scratch and wipe carry it |
| 7.70 | 11.52 | `khaleeji_trap` (150 bpm, D) | the array start is the drop; hard stop on the picture's end-card snap (end − end_skip + 0.34) |
| 11.20 | 11.72 | duck −12 dB | room for the sonic logo |
| 11.52 | 14.00 | `khaleeji_trap` tail | the same beat carries on under the end card: 4-pole low-pass at 500 Hz, −13 dB, 0.2 s fade-in, 15 ms fade at 14.00 |

**SFX (both mixes).** "hit" means the sound's peak lands on the time given.

| t (s) | sfx | align | gain | what |
|---|---|---|---|---|
| 0.10 | `pop` | start | 0.35 | eyes open |
| 0.35 | `boing` | start | 0.55 | straightens up proudly |
| 0.60 | `click` | start | 0.75 | flash icon turns on |
| 0.965 | `flash_charge` | hit | 0.55 | flash charging whine |
| 0.965 | `flash_pop` | start | 1.0 | FLASH (white frames) |
| 0.995 | `shutter` | start | 0.7 | shutter |
| 1.065 | `thud` | start | 0.4 | recoil squash |
| 1.50 | `boing` | start | 0.6 | red-eye pops open |
| 2.1333 | `whoosh_fast` | hit | 0.6 | thumb slides in |
| 2.1333 | `thud` | start | 0.5 | thumb lands on the lens |
| 2.56 | `whip` | hit | 0.5 | lean to peek |
| 2.60 | `boing` | start | 0.4 | lean spring |
| 3.10 | `whoosh_fast` | hit | 0.5 | thumb slides out |
| 3.37 | `whoosh_big` | hit | 0.6 | dutch tilt |
| 3.50 | `click` | start | 0.4 | zoom step 2x |
| 3.60 | `click` | start | 0.4 | zoom step 3x |
| 3.70 | `click` | start | 0.4 | zoom step 4x |
| 3.82 | `double_click` | start | 0.4 | AF locks onto the sock (lock pulse) |
| 3.82 | `dust_puff` | start | 0.5 | portrait blur eats the cap |
| 3.95 | `whip` | hit | 0.3 | eyes look up at the blurry cap |
| 4.25 | `whip` | hit | 0.3 | eyes back to the lens, deadpan |
| 4.50 | `shutter` | start | 0.9 | shutter (the failed photo) |
| 4.96 | `whoosh_big` | hit | 0.55 | photo flies into the post |
| 5.00 | `thud` | start | 0.55 | post card lands |
| 5.05 | `caption_pop` | start | 0.45 | caption 2 |
| 5.25 | `womp_womp` | start | 0.62 | sad trombone (cut by the scratch) |
| 6.50 | `record_scratch` | hit | 1.2 | record scratch, freeze |
| 6.55 | `caption_pop` | start | 0.45 | caption 3 |
| 6.83 | `pop` | start | 0.35 | typing bubble in |
| 6.98 | `tick` | start | 0.5 | dot 1 |
| 7.07 | `tick` | start | 0.5 | dot 2 |
| 7.16 | `tick` | start | 0.5 | dot 3 |
| 7.34 | `whoosh_big` | start | 0.8 | dots swell (starts at grow) |
| 7.70 | `impact` | start | 0.5 | the drop |
| 8.22 | `spray` | start | 0.6 | atomiser mist |
| 10.10 | `pop` | start | 0.45 | eyes pop open on the glass |
| 10.50 | `whip` | hit | 0.3 | wink |
| 10.50 | `ting` | start | 0.75 | sparkle on the cap |
| 11.30 | `sonic_logo_pov` | start | 1.0 | end card: TASH sonic logo |

The sonic logo follows the end card's own clock. The card is entered 0.12 s in, so `audio.py` builds the logo with
every event moved 0.12 s earlier and drops the two the picture never shows (the dots-in pop and tick 1). It plays tick 2
at 11.37, tick 3 at 11.45, the «طشّ» hit at 11.52 (the snap) and the shadda pop at 11.68.

## ٥. شنو الخيالي / What is fictional

- **«ليل» / LAYL** is TASH's own fictional perfume brand, made for the earlier concept ad
  (`05-concept-ads/01-perfume-layl`). The end card says so: «ليل: علامة خيالية للعرض».
- **The post card** is generic: a grey avatar, placeholder bars, outline icons, no app name and no app look-alike. The
  «٣ لايكات» is a joke, not a statistic.
- **The phone camera UI** is a generic drawing (flash icon, PORTRAIT pill, zoom pill, shutter).
- There are no real clients, no reviews and no numbers that promise results. The bed, sock and thumb are 3D and canvas
  drawings made in code. No photos, AI footage or AI voices were used.

## ٦. إعادة الرندر / How to re-render

Run everything from `tash/`.

```bash
# picture (silent), about 8 min on 2 workers (420 frames in 455 s)
node _system/tools/render.mjs --page 18-pov-series/ep1-product/src/index.html \
     --out 18-pov-series/ep1-product/_work/silent.mp4 --workers 2
# sound: writes _work/full.wav and _work/sfx.wav (−13.85 LUFS, TP ≤ −2.8, so the AAC lands at −14.0 / ≤ −1.5) + _work/cues-resolved.json
python3 18-pov-series/ep1-product/audio.py
# mux (picture copied bit for bit, AAC 48 kHz)
cd 18-pov-series/ep1-product
ffmpeg -y -i _work/silent.mp4 -i _work/full.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -movflags +faststart TASH-pov-product-9x16.mp4
ffmpeg -y -i _work/silent.mp4 -i _work/sfx.wav  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -movflags +faststart TASH-pov-product-9x16-sfx.mp4
# checks
bash ../../_system/tools/audio-check.sh TASH-pov-product-9x16.mp4
bash ../../_system/tools/audio-check.sh TASH-pov-product-9x16-sfx.mp4
# stills of any moment
cd ../.. && node _system/tools/render.mjs --page 18-pov-series/ep1-product/src/index.html --stills 1.1,1.8,2.6,3.87,5.6 --stills-dir 18-pov-series/ep1-product/_work/st
# poster (the red-eye moment at 1.8 s, larger hook box, top camera row lowered, wordmark chip with the fictional-brand
# label «ليل: علامة خيالية للعرض», bottom camera controls hidden)
node _system/tools/render.mjs --page "18-pov-series/ep1-product/src/index.html?poster&pt=1.8" --stills 0 --stills-dir 18-pov-series/ep1-product/_work/poster
cp 18-pov-series/ep1-product/_work/poster/still_000.00.png 18-pov-series/ep1-product/poster.png
# contact sheet (4 frames per second)
bash _system/tools/contact.sh 18-pov-series/ep1-product/TASH-pov-product-9x16.mp4 18-pov-series/ep1-product/contact-sheet.png 4
```

Debug: `?noeyes` hides the eyes. `window.POV_EP1` exposes the cues, the wipe and end-card cues, the end-card layout,
the caption lines, `sockBox()` (the sock's projected box, which the AF box and the portrait mask use) and, during the
close-up, `face` (the face centre in stage px).

**Source:**
- `src/cues.json`: the timing for both picture and sound.
- `src/main.js`: the scene, acting, camera UI, post card and captions.
- `src/bed.js`: the bed set (floral sheet, pillow, sock, cable).
- `src/post.js`: the phone and studio looks, and the wrong portrait mask.
- `src/layl-scene.js`: the LAYL bottle and studio, copied verbatim from the concept ad.
- `audio.py`: the two mixes.

The kit in `18-pov-series/common/` and `_system/` is used read-only and was not modified by this episode. Note: the FIX
render picked up a kit change made outside this episode (`common/dotswipe.js`, in commit 3425353: the ink core of each
dot is drawn only once the swell has begun, g > 0, which removes a 6–8 px ink pinhole in each typing dot). If that
change is reverted, the dots in the wipe (6.82–7.3) will differ from this MP4.

## ٧. شنو تغيّر / What changed in the FIX pass (after two reviews)

The v1 files are kept in `_work/prev/` (git-ignored). The copy is unchanged: every string in §٣ is the spec copy.

**Must-fix items:**
- **Fictional-brand label on the cover.** The poster chip now carries «ليل: علامة خيالية للعرض» (IBM Plex Sans Arabic
  500, 28 px, Smoke) under the «طشّ» wordmark.
- **The sock gag.** The sock is redrawn as an unmistakable sock: navy knit, ribbed off-white cuff with two mustard
  stripes, mustard heel and toe, an "L" silhouette lying on the sheet. It is placed so the 4x crop frames it large in the
  lower-left third, clear of the 4x zoom pill. Portrait mode computes its mask at full resolution and de-pixelates the
  subject, so the sock is crisp while the cap is blurred and pixelated. The AF box starts on the bottle, jumps to the
  sock and locks there with two pulses (and a double-click SFX).
- **Blink collisions.** The 0.95, thumbOut+0.32 and sad+0.6 blinks are gone. There is one slow, unimpressed blink
  (4.51–4.77) after the deadpan, at least 0.15 s clear of every expression crossfade (a self-check warns otherwise).
  Lids stay curved mid-blink: an arched lid keeps its arch until late and a flat (deadpan) lid stays flat; neither goes
  boxy or bulges open.

**Should items taken:** the hook is faster (flash at 0.965); the end card is entered 0.12 s in, so its first frame is
not bare ink, and the hero line and CTA hold about 2.2 s; the sonic logo and the trap's stop follow the card's clock;
the trap carries on, low-passed and quiet, under the end card instead of stopping dead; a scale cut onto the face for
the tear; a freeze punch on the record scratch; the typing bubble sits beside the face, and the reveal holes have no
lime rims; the 4x zoom is an obvious crop; an «HD» glyph replaces the concentric "live" icon; the wink looks into the
lens and the star is 1.5x bigger; the thumb lands on the thud frame; the lean pivots on the base edge with a contact
shadow; the flash veil decays fast after the 3 white frames; the poster's top camera row is lowered away from the hook
box; the caption hashtags now say ads (#إعلانات_منتجات #تصميم_إعلانات #ProductAds) and the TikTok line says
«خلّ إعلانك علينا…», because photo shoots are not a TASH service.

**Declined:** changing «فلاش الجوال» to «فلاش التلفون» (the spec copy is final; that is the director's call).
