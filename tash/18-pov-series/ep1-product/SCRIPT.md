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
بالتصوير البطيء، العيون تطلع «كول»، وغمزة ولمعة على الغطا. والخاتمة (توقيع السلسلة): «ارحم منتجك.»

**English:** A product with eyes lives through every DIY phone-photo sin:
- the harsh flash, with red-eye;
- a thumb over the lens;
- a dutch tilt, a pixelated digital zoom and a portrait mode that blurs the product and keeps the sock sharp;
- the post that gets 3 likes, one of them his mum.

Then a record scratch, the TASH typing-dots wipe, and the same bottle gets the TASH studio treatment: lighting, a
slow-motion mist, a cool look and a wink. The end card signs off with the series line «ارحم منتجك.» ("have mercy on
your product"), then the WhatsApp row and the two handles.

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
| 11.30 | E end | End card, entered 0.12 s into its own timeline (`end_skip`), so its first frame already shows the typing dots. Snap and «طشّ» hit at 11.52. Hero «ارحم منتجك.» at 11.58, then the service line, the CTA and the contact rows (WhatsApp 11.80, Instagram 11.86, TikTok 11.92); everything holds to the end. |
| 14.00 | — | End (420 frames). |

## ٣. كل النصوص على الشاشة / Every on-screen string (rendered letter for letter)

| النص | وين / where | الوقت |
|---|---|---|
| POV: إنت منتج… / وصاحبك قرّر يصوّرك بروحه | hook caption (2 lines, `\n` break) | 0.00–4.75 |
| ٣ لايكات… / وحدة منهم أمّه | caption 2 | 5.05–6.50 |
| ٣ لايكات | post card footer, next to the heart | 4.75 until the wipe covers |
| ونفس المنتج… عند طشّ: | caption 3 | 6.55 until the wipe covers |
| ارحم منتجك. | end-card hero line (1 line, Alexandria 800 at 136 px, «ارحم» in Lime) | 11.58–14.0 |
| صور إعلانية وريلز | end-card service line | 11.74–14.0 |
| دزّ لنا بالخاص | end-card CTA pill | 11.80–14.0 |
| واتساب: ‎(number) | end-card FIRST contact row, Paper label; the number is an LTR isolate with U+200E before it. WhatsApp row read at runtime from common/contact.local.json (git-ignored; the number is never written in this repo) | 11.80–14.0 |
| إنستقرام: ‎@tash.creative.kw | end-card handle (LTR isolate, U+200E before @) | 11.86–14.0 |
| تيك توك: ‎@tash.creative | end-card handle (LTR isolate, U+200E before @) | 11.92–14.0 |
| طشّ | end-card wordmark (kit logo) | 11.52–14.0 |
| ليل: علامة خيالية للعرض | end-card corner note (Smoke, top-right) | 11.92–14.0 |
| ليل: علامة خيالية للعرض | poster only: under the «طشّ» wordmark in the cover chip | poster |
| PORTRAIT, 1x / 2x / 3x / 4x, HD | generic camera UI (Latin, no brand look-alike) | 0–4.75 |
| ليل / LAYL / EAU DE PARFUM · No.07 | the bottle's own label (LAYL asset; small, not key text, but legible in every shot, §٩) | throughout |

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
# picture (silent), about 7 min on 2 workers (420 frames in 419 s)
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
# contact sheet (4 frames per second). The tracked sheet is made from a copy with the WhatsApp row covered by an ink bar
# (this repo is public); the uncovered sheet stays in the git-ignored _work/
ffmpeg -loglevel error -y -i 18-pov-series/ep1-product/TASH-pov-product-9x16.mp4 -an \
  -vf "drawbox=x=350:y=1150:w=380:h=82:color=0x2C2C29@1:t=fill:enable='gte(t,11.75)'" \
  -c:v libx264 -crf 12 -preset fast 18-pov-series/ep1-product/_work/contact-redacted.mp4
bash _system/tools/contact.sh 18-pov-series/ep1-product/_work/contact-redacted.mp4 18-pov-series/ep1-product/contact-sheet.png 4
bash _system/tools/contact.sh 18-pov-series/ep1-product/TASH-pov-product-9x16.mp4 18-pov-series/ep1-product/_work/contact-sheet-full.png 4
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
- `src/glass.js`: the thick-glass look of that bottle in the phone shots, and the contact-shadow texture (owner-notes pass);
  its label band keeps the gold print legible over the heavy base (review round 2, §٩).
- `audio.py`: the two mixes.

`_system/` is used read-only. The owner-notes pass (§٨) changed two kit files: `common/endcard.js` (the WhatsApp row option,
default ON, and a hero gap that scales with `heroSize`) and `common/dotswipe.js` (no ink core under 9 px). Earlier note: the FIX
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

**Declined:** changing «فلاش الجوال» to «فلاش التلفون» (the spec copy is final; that is the director's call). Superseded in §٨:
the owner replaced the whole hero line with «ارحم منتجك.».

## ٨. ملاحظات المالك / What changed in the owner-notes pass (7 Dec)

The previous finals (both MP4s, `silent.mp4`, poster, contact sheet, SCRIPT, caption, audio.py, src/ and the kit files)
are kept in `_work/prev2/` (git-ignored). The sound was not remixed: `_work/full.wav` and `_work/sfx.wav` were re-muxed as
they were, with the §٦ mux lines.

**1. End-card hero.** The hero line is now «ارحم منتجك.» on one line at 136 px (fits the 900 px measure), with «ارحم» in
lime. The service line is now «صور إعلانية وريلز». The CTA «دزّ لنا بالخاص» and the corner label «ليل: علامة خيالية للعرض»
are unchanged. `src/cues.json` never quoted the hero; `caption.md` does not quote it either (it is unchanged).

**2. WhatsApp row.** The end card now has a WhatsApp row, the first contact row (above Instagram): «واتساب:» in Paper,
then the display number as an LTR isolate with U+200E, in the same type as the handle rows, rising at 11.80 just before
the handles (11.86, 11.92). No logo. WhatsApp row read at runtime from common/contact.local.json (git-ignored); the
number is not in this repo. If that file is missing or unreadable the row is skipped and the stack re-centres. This
comes from the kit: `common/endcard.js` has a new `whatsapp` option (default ON). The kit also now scales the gap under
the hero with `heroSize`, so a large one-line hero does not crowd the next line.

**3. Thick glass in the opening shot (0–0.6 s, and all phone shots).** New `src/glass.js` patches the LAYL glass shader
for the phone shots only (the studio hero shot is untouched). It gives a visible wall band around the outline, the
inner cavity line, a heavy tinted base, a fresnel rim and a bevel highlight weighted by the light, window streaks in
room light, slight refraction (the normal is tilted toward the edges and in the base), a sea-glass tint that grows with
thickness, and the juice reflected in the base (cut back in §٩, because it erased the label). A new contact shadow (a dense core under the foot plus a wide soft
penumbra) replaces the old round decal; it is kept in the opaque pass so it also shows through the glass base. The
face and eye timing is unchanged. Before/after at 0.05, 0.3, 0.55 and the flash: `_work/glass-before-after.png`.

**4. Dots wipe.** At 2x zoom, frames 221–223 showed ink specks inside three lime dots (an ink core under 9 px that reads
as a pinhole). `common/dotswipe.js` now draws no ink core under 9 px (`CORE_MIN`). Larger cores, the kit's ring look,
are unchanged, so ep2 is only affected where it had the same specks. Through the full-cover frames (7.60–7.70) no scene
pixel shows: no holes and no seams.

**5. Kept from the FIX pass:** the navy and mustard sock, the sharp portrait mask, the red-eye poster with «ليل: علامة
خيالية للعرض», and everything else in §٧.

**Files:** `src/main.js` (end-card copy, glass hook, contact shadow), new `src/glass.js`, `common/endcard.js`,
`common/dotswipe.js`, `common/README.md`, this file, and the deliverables.

**Deliverables after this pass (md5; superseded by §٩, the files are kept in `_work/prev3/`):**

| File | md5 | Notes |
|---|---|---|
| `TASH-pov-product-9x16.mp4` | `d77b10b8a7130a6ac47d78a6ee58f513` | 1080×1920, 30 fps, 420 frames, 14.000 s, H.264 High + AAC LC 48 kHz stereo |
| `TASH-pov-product-9x16-sfx.mp4` | `61c23de8e97f4f7da9de613167035ba2` | same picture, SFX-only mix |
| `poster.png` | `7a3d6edfdb09c6a8c91e011ff57c19ca` | the red-eye moment (1.8 s), thick glass, fictional-brand chip; no end card |
| `contact-sheet.png` | `effee970af4ed5c08ba813007e3a280e` | 4 fps; the WhatsApp row is covered by an ink bar from 11.75 s |
| `_work/silent.mp4` | `72a95de1c3bdbff7ad50e7c70e084441` | video stream is copied bit for bit into both MP4s |

**Loudness (ebur128, true peak):** FULL −14.0 LUFS, −2.1 dBTP, LRA 4.4 LU. SFX −14.0 LUFS, −2.6 dBTP, LRA 5.7 LU.
**blackdetect:** 7.667–7.733 (the wipe's full-ink hold) and 11.30–11.60 (the end card's ink before the dots), both by
design. **freezedetect** (n 0.003, 0.5 s): none.

## ٩. مراجعة الجولة الثانية / Review round 2 (7 Dec)

The owner-notes finals are kept in `_work/prev3/` (git-ignored: both MP4s, `silent.mp4`, poster, contact sheet, SCRIPT,
caption, the round-1 `src/glass.js`, `main.js` and `cues.json`). The copy is unchanged (every string in §٣, the end card
included), and so is the timing, so the sound was not remixed: `_work/full.wav` and `_work/sfx.wav` were re-muxed as they
were, with the §٦ mux lines. The kit (`common/`) was not touched in this round.

**Must-fix: the LAYL label was unreadable in every phone shot (a regression from §٨.3).** The label is a separate gold-foil
decal drawn over the glass, and gold reads on cool glass (pale or dark), not on warm amber. §٨.3 piped the amber juice down
through the whole base (with a 0.12 floor everywhere) and darkened the base with its dense tint, so the print sat on cream
and amber and vanished: at 0.30 and 0.567 s «LAYL» and «EAU DE PARFUM · No.07» were gone and «ليل» lost its dots; at 1.8 s
(the poster) only a ghost of «ليل» was left; at 4.17 s (4x portrait) it read as an olive smear; in the tear close-up
(5.67 s, the longest held shot) it was low-contrast olive on amber.

**Fix (only `src/glass.js`, phone shots only):**
- The juice glow in the base now stays a short glow under the cavity floor (fall-off 0.03 instead of 0.05, no floor) and
  dies out above the print (the glyphs span local y 0.035–0.185).
- Over the print's height, a full-width feathered band eases the dense base tint by 45 %, so the gold sits on cool
  sea-glass: pale in room light, dark under the flash, as the label was designed.
- The refraction is not changed in the band, so it has no edge and no seam. A first try that cleared a rectangular window
  behind the label left a hard-edged patch, with refracted juice showing at its top, and was dropped.
- Everything else in the thick-glass look is unchanged: the walls, the cavity line, the rims, the heavy tinted base, the
  foot line and the contact shadow. The studio shots (uTG = 0) are untouched.

**Checked against `_work/prev2/`** at 0.30, 0.567, 1.8 (and the re-rendered poster), 4.17 and 5.67, on stills and on frames
pulled from the final MP4: «ليل» (with both dots of the ي), «LAYL» and «EAU DE PARFUM · No.07» read in all five, at least
as clearly as in prev2. The flash frames (1.1, 1.3), the thumb, the lean, the zoom steps and the post were checked too.
Sheet (prev2 | round 1 | round 2): `_work/label-r2-check.png`.

**Deliverables (md5):**

| File | md5 | Notes |
|---|---|---|
| `TASH-pov-product-9x16.mp4` | `19dd7bb625ca007ebb977f0d99326075` | 1080×1920, 30 fps, 420 frames, 14.000 s, H.264 High + AAC LC 48 kHz stereo |
| `TASH-pov-product-9x16-sfx.mp4` | `284e83e2abb50346d150e76a5e8f4863` | same picture, SFX-only mix |
| `poster.png` | `dcb55871845d46f6e85e27c4481a19fb` | the red-eye moment (1.8 s), the label legible, fictional-brand chip; no end card |
| `contact-sheet.png` | `c882393a21d360ad54760c350a3812dc` | 4 fps; the WhatsApp row is covered by an ink bar from 11.75 s |
| `_work/silent.mp4` | `f67cb0df218765858125923cec3e6f59` | its video stream is copied bit for bit into both MP4s (framemd5 identical) |

**Loudness (ebur128, true peak):** FULL −14.0 LUFS, −2.1 dBTP, LRA 4.4 LU. SFX −14.0 LUFS, −2.6 dBTP, LRA 5.7 LU.
**blackdetect:** 7.667–7.733 (the wipe's full-ink hold) and 11.30–11.60 (the end card's ink before the dots), both by
design. **freezedetect** (n 0.003, 0.5 s): none.

## ١٠. اللمسة الأخيرة / Director's final pass (7 Dec, after review round 2)

- **CTA pill (kit, `common/endcard.js`):** the shadda of «دزّ» touched the pill's top edge. The padding is now
  `calc(0.3em + 10px) 0.9em calc(0.44em + 2px)` (was `0.3em 0.9em 0.44em`), the same fix as ep2's own copy. The width does not
  change; the stack re-centres on cy. Checked at full size: lime above the shadda, nothing clipped.
- **Fictional-brand note «ليل: علامة خيالية للعرض»** (`.fict` in `src/style.css`): 26 → 32 px and top 232 → 262, so it is
  readable at phone size and sits clear of the safe top.
- Re-rendered (`--workers 4`, 420 frames in 340 s) and re-muxed with the unchanged `_work/full.wav` and `_work/sfx.wav`.
  The poster is unchanged (1.8 s, no end card). The contact-sheet ink bar is now `x=350:y=1150:w=380:h=82` from 11.75 s
  (checked on four end-card frames: the WhatsApp row is fully covered).
- Previous finals in `_work/prev4/`.

| File | md5 |
|---|---|
| `TASH-pov-product-9x16.mp4` | `952a5f9cf3b626228f641ddf2945edab` |
| `TASH-pov-product-9x16-sfx.mp4` | `592c31dc50975abd68d484c958852a9e` |
| `poster.png` | `dcb55871845d46f6e85e27c4481a19fb` (unchanged) |
| `contact-sheet.png` | `6d6234ef1ead50c8795ae2b5f268c9b9` |
| `_work/silent.mp4` | `135bf962a362aaa9471822cc89c9d10c` |
| `_work/contact-sheet-full.png` | `e0e32d2aad2dbb85766d45cace9546d7` |

Loudness unchanged: FULL −14.0 LUFS / −2.1 dBTP, SFX −14.0 LUFS / −2.6 dBTP. blackdetect: 7.667–7.733 and 11.30–11.60
(both by design). The md5 table in §٩ is superseded by this one.

**Open (craft, not blocking; from review round 2):** in the close shots (3.5–7.6 s) the thick glass can read a little
chrome-like; the inner cavity line peaks under the neck; a dark refraction blob sits under the neck in the first 0.6 s;
the «^» chevron overlaps the PORTRAIT pill at 3.73 s.
