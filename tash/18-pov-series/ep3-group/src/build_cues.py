"""
POV EP03 «ارحم ملف القروب.» — the one timing table. Writes src/cues.json, read by main.js (picture) and ../audio.py (sound).
Edit times HERE, then:  py -3.12 18-pov-series/ep3-group/src/build_cues.py   (from tash/)
All times in seconds (30 fps: 1 f = 0.0333 s). Strings in COPY are the brief's copy, letter for letter.
"""
import json, os

FPS = 30
HERE = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------- final copy (render letter for letter)
COPY = {
    'hook': 'POV: إنت ملف المشروع الجماعي…\nوالقروب كله فاتحك بنفس اللحظة',   # «/» in the brief = the line break
    'clock': '١١:٠٠ م',
    'counter': '١ / ١٢',
    'win_title': ['المشروع_النهائي', 'المشروع_النهائي_٢', 'المشروع_النهائي_صج_محد_يلمسه', 'المشروع'],
    'slide_title': 'إدارة الوقت',
    'chips': ['أبو الخطوط', 'المنظّم', 'اللي بيقدّم بس', 'واحد ما نعرفه'],   # cursors 1..4
    'view_only': 'عرض فقط',
    'notif': 'القروب: منو بيسوي الخاتمة؟',
    'cap_viewer': 'وواحد فاتحك «عرض فقط»…\nمن أمس',   # review fix: «فاتحك» keeps the hook's 'you' (the brief had «فاتحه»); forced break: never split «عرض فقط»
    'cap_tash': 'ونفس الملف… عند طشّ:',
    'cards': ['خطّط', 'ركّز', 'سلّم بدري'],
    'end_hero': 'ارحم ملف القروب.',
    'end_hero_lime': 'ارحم',
    'end_service': 'تصميم برزنتيشن وتنسيق تقارير',
    'end_cta': 'دزّ لنا بالخاص… بس مو آخر ليلة.',
    'end_sub': 'للطلاب',
    # the handles are fixed in src/endcard-ep3.js HANDLES: «إنستقرام: ‎@tash.creative.kw» «تيك توك: ‎@tash.creative»;
    # the «واتساب:» row's number is read at runtime from the git-ignored common/contact.local.json (never written here)
}

# ---------------------------------------------------------------- picture timing (the brief's beat sheet; see SCRIPT.md)
T = dict(
    open=0.15,                         # sleepy → neutral (pop)
    arrive=[0.25, 0.30, 0.35, 0.40],   # the four cursors land (whip hits), from the four corners
    shock=0.50, darts=[0.62, 0.74, 0.86],
    marquee=[0.52, 0.92],              # «المنظّم» (still unnamed) drags a selection box over the eyes
    poke=0.80,                         # «اللي بيقدّم بس» (still unnamed) pokes the screen-left brow: that eye squints
    # GAG 1: the font war
    c1_click=1.02, ugly1=1.05, back1=1.25, ugly2=1.40, back2=1.60, ugly3=1.80, angry=2.00,
    # «اللي بيقدّم بس» clicks the present ▶ button (review fix: 2.03, so his chip lives 0.9 s before it poofs)
    c3_click=2.03, c3_chip=2.05,
    # GAG 2: the question (review fix: the notification takes the hook's slot at caption size; each poof ≥ 0.55 s after it)
    hook_out=2.25, notif=[2.25, 3.20], poof1=2.80, poof3=2.95,
    cap_viewer=[3.20, 4.52], c4_chip=3.20, turn=[3.20, 3.62],
    glare=3.90, poof4=4.20, tag_pop=4.50,
    sad=4.55, tear=[4.55, 5.12],        # the tear wells 4.55–4.72, falls, and ends on the dizzy switch (5.12)
    # the topper: punch-in on the window title, two renames, dizzy, faint
    # review round 2: rename 1 at 4.70 and rename 2 at 5.12 (was 4.75 / 5.00), so «_٢» holds 0.42 s (was 0.25); the eyes glance up
    # at the chip 4.70→5.12 (sad lids); dizzy 5.12–5.33 (was 5.00); faint 5.33 and thud 5.40 unchanged
    punch=[4.64, 4.80], rename=[4.70, 5.12], look_up=[4.70, 5.12], dizzy=[5.12, 5.35],
    faint=5.33, tip=[5.30, 5.40], thud=5.40,
    scratch=5.60, freeze=[5.60, 5.6667], cap_tash=[5.63, 6.45],
    wipe=6.00,                         # dots wipe t0: ticks +.16/.25/.34, swell +.52, cover +.84, cut +.86, DROP +.88 = 6.88
    # THE AFTER
    stand=[6.88, 7.30], cool=7.18, grid=[7.00, 8.30], sun=[7.16, 7.52], hours=[7.46, 7.86],
    title=[7.30, 7.40], cards=[7.70, 7.80, 7.90], icons=[7.78, 8.30], thumbs=8.00, win_final=8.10,
    chips=[8.40, 8.46, 8.52, 8.58], glance=[8.90, 9.25],   # review round 2: back to camera 8.66, then a HARD side-glance 8.90, held to 9.25
    wink=9.48,                         # the lid starts to close; it lands on the ting
    ting=9.60, wink_hold=[9.48, 10.05],
    push=[9.65, 10.55],
    # END CARD
    end=10.60, end_dur=1.60,
)
DUR = round(T['end'] + T['end_dur'], 4)        # 12.2 s = 366 frames
WIPE = dict(ticks=[0.16, 0.25, 0.34], whoosh=0.52, cover=0.84, cut=0.86, drop=0.88, end=1.3)   # = common/dotswipe.js WIPE
EC = json.load(open(os.path.join(HERE, '..', '..', 'common', 'endcard-cues.json')))
TW = T['wipe']
assert abs(TW + WIPE['drop'] - 6.88) < 1e-9, 'the drop must land on 6.88'
assert int(round(DUR * FPS)) == 366

# ---------------------------------------------------------------- beats (for SCRIPT.md and the review stills)
BEATS = [
    dict(id='B0_swarm', t0=0.0, t1=1.0, buys='ep2\'s slide is the group file at 11 pm; four unlabelled cursors whip in from the four corners; shock; its eyes dart from cursor to cursor'),
    dict(id='B1_fontwar', t0=1.0, t1=2.2, buys='GAG 1: «أبو الخطوط» makes the title loud, «المنظّم» drags it back, twice; then a bigger extruded version wins; pain, then angry'),
    dict(id='B2_question', t0=2.0, t1=3.2, buys='«اللي بيقدّم بس» clicks ▶; GAG 2: «القروب: منو بيسوي الخاتمة؟» replaces the hook; two cursors poof'),
    dict(id='B3_viewer', t0=3.2, t1=4.55, buys='«وواحد فاتحك عرض فقط… من أمس»: the ghost cursor idles; deadpan turn, angry glare (poster 3.95); he poofs, his tag floats up at the eyes and pops'),
    dict(id='B4_topper', t0=4.55, t1=5.6, buys='sad + tear, womp; punch-in on the window title: «المشروع_النهائي_٢» → «المشروع_النهائي_صج_محد_يلمسه»; dizzy; faint, thud'),
    dict(id='B5_turn', t0=5.6, t1=TW + WIPE['drop'], buys='record scratch + freeze punch; «ونفس الملف… عند طشّ:»; the TASH typing-dots wipe'),
    dict(id='B6_after', t0=TW + WIPE['drop'], t1=T['end'], buys='it springs up, cool; one clean deck: clock face (the one lime accent), title, three cards, five matching thumbnails, window «المشروع»; the four chips line up politely; side-eye at «واحد ما نعرفه»; wink'),
    dict(id='B7_end', t0=T['end'], t1=DUR, buys='end card 1.6 s: طشّ + «للطلاب», «ارحم ملف القروب.», service, CTA, WhatsApp row, handles'),
]

# ---------------------------------------------------------------- sound cues (sfx names from common/sfx.py; dust_puff_hi is local, see audio.py)
A = T['arrive']
NON_WIPE_TICK = 2350   # every tick outside the wipe and the logo stays on ONE pitch (the rising 2200/2500/2800 run is the signature)
SFX = [
    dict(sfx='pop', t=T['open'], args=dict(f0=480, f1=1000, d=0.05), gain=0.24, note='eyes open'),
    *[dict(sfx='whip', t=a, align='hit', gain=0.34 - 0.03 * i, args=dict(pan_from=pf, pan_to=pt), note=f'cursor {i + 1} whips in')
      for i, (a, (pf, pt)) in enumerate(zip(A, ((0.8, 0.25), (-0.8, -0.25), (-0.7, -0.2), (0.7, 0.2))))],
    dict(sfx='boing', t=T['shock'], args=dict(pitch=1.0), gain=0.42, note='SHOCK (stretch); 0.42 not 0.55: at 0.55 the AAC encode overshot this saw-wave twang to +0.8 dBTP'),
    dict(sfx='click', t=T['marquee'][0], gain=0.22, pan=-0.3, note='a cursor presses to drag a selection box over the eyes'),
    dict(sfx='click', t=T['poke'], gain=0.34, pan=-0.25, note='a cursor pokes the brow (that eye squints)'),
    # GAG 1: font war
    dict(sfx='click', t=T['c1_click'], gain=0.45, pan=0.2, note='«أبو الخطوط» clicks the title'),
    dict(sfx='pop', t=T['ugly1'], args=dict(f0=340, f1=900, d=0.07), gain=0.55, note='ugly title 1 (pain)'),
    dict(sfx='whip', t=T['back1'], align='hit', gain=0.4, args=dict(pan_from=-0.5, pan_to=0.1), note='«المنظّم» drags it back'),
    dict(sfx='pop', t=T['ugly2'], args=dict(f0=380, f1=1000, d=0.07), gain=0.55, note='ugly again (pain)'),
    dict(sfx='whip', t=T['back2'], align='hit', gain=0.38, args=dict(pan_from=-0.5, pan_to=0.1), note='back again'),
    dict(sfx='slam', t=T['ugly3'], gain=0.85, note='the BIG extruded title lands (pain, hero hit 1)'),
    dict(sfx='boing', t=T['ugly3'] + 0.02, args=dict(pitch=0.75), gain=0.45, note='the slide squashes'),
    # «اللي بيقدّم بس»
    dict(sfx='click', t=T['c3_click'], gain=0.4, pan=-0.35, note='«اللي بيقدّم بس» clicks ▶ (his chip pops)'),
    # GAG 2: the question
    dict(sfx='whoosh_fast', t=T['notif'][0] + 0.05, align='hit', args=dict(d=0.22, pan_from=0.0, pan_to=0.0), gain=0.26, note='notification drops (soft whoosh)'),
    dict(sfx='caption_pop', t=T['notif'][0], gain=0.4, note='notification'),
    dict(sfx='dust_puff', t=T['poof1'], gain=0.5, pan=0.3, note='«أبو الخطوط» poofs'),
    dict(sfx='whip', t=T['poof1'] + 0.02, align='hit', gain=0.16, args=dict(pan_from=0.0, pan_to=0.4), note='eyes follow the poof'),
    dict(sfx='dust_puff_hi', t=T['poof3'], gain=0.5, pan=-0.4, note='«اللي بيقدّم بس» poofs (pitched higher)'),
    dict(sfx='whip', t=T['poof3'] + 0.02, align='hit', gain=0.16, args=dict(pan_from=0.0, pan_to=-0.4), note='eyes follow the poof'),
    dict(sfx='caption_pop', t=T['cap_viewer'][0], gain=0.36, note='caption 2 + the viewer\'s chip (the notification cuts on the same frame)'),
    dict(sfx='dust_puff', t=T['poof4'], gain=0.3, pan=0.35, note='the viewer finally poofs (small)'),
    # review round 2: the laugh beat. A real pop ON the visible burst (4.55; the tag swells 4.50→4.53, the burst shows from 4.53),
    # louder, with its own short music dip (the caption_pop at 4.50 sat on a silly_groove beat, +1.3 dB over the music in its band)
    dict(sfx='pop', t=T['tag_pop'] + 0.05, args=dict(f0=300, f1=900, d=0.08), gain=0.55, note='his «عرض فقط» tag bursts'),
    dict(sfx='womp_womp', t=4.60, args=dict(d_note=0.16, last=0.4), gain=0.6, note='short sad trombone'),
    # the topper
    dict(sfx='whoosh_fast', t=T['punch'][0] + 0.08, align='hit', args=dict(d=0.2, pan_from=0.0, pan_to=0.0), gain=0.3, note='punch-in on the window title'),
    dict(sfx='click', t=T['rename'][0], gain=0.45, note='rename 1: «المشروع_النهائي_٢»'),
    # review round 2: the punchline click (0.8, was 0.5; off the beat now at 5.12, with its own −8 dB music dip, see DUCKS)
    dict(sfx='click', t=T['rename'][1], gain=0.8, note='rename 2: «…_صج_محد_يلمسه» (the punchline)'),
    # the whirl starts 0.04 s after the click (the whistles do not sit on it) and is 0.3 s (was 0.4) so it ends with the faint
    dict(sfx='dizzy_whirl', t=T['dizzy'][0] + 0.04, args=dict(d=0.3), gain=0.4, note='short dizzy whirl'),
    dict(sfx='whoosh_fast', t=T['thud'] - 0.02, align='hit', args=dict(d=0.2, pan_from=0.0, pan_to=0.0), gain=0.28, note='tipping back'),
    dict(sfx='thud', t=T['thud'], gain=1.0, note='THUD (hero hit 2)'),
    dict(sfx='dust_puff', t=5.42, gain=0.42, note='side puffs'),
    # the turn
    dict(sfx='record_scratch', t=T['scratch'], gain=0.8, note='record scratch: the silly groove stops (freeze punch)'),
    dict(sfx='caption_pop', t=T['cap_tash'][0], gain=0.3),
    dict(sfx='pop', t=TW + 0.01, args=dict(f0=300, f1=700, d=0.08), gain=0.3, note='typing bubble'),
    *[dict(sfx='tick', t=round(TW + x, 3), args=dict(freq=f), gain=0.5, note=f'typing dot {i + 1}') for i, (x, f) in enumerate(zip(WIPE['ticks'], (2200, 2500, 2800)))],
    dict(sfx='whoosh_big', t=TW + WIPE['whoosh'], args=dict(d=0.4), gain=0.75, note='dots swell'),
    dict(sfx='impact', t=TW + WIPE['drop'], args=dict(d=1.0, space=0.15), gain=0.5, note='THE DROP (hero hit 3)'),
    # the after
    dict(sfx='boing', t=6.96, args=dict(pitch=1.2), gain=0.42, note='springs upright'),
    dict(sfx='pop', t=T['cool'], args=dict(f0=480, f1=1000, d=0.05), gain=0.24, note='eyes open, cool'),
    dict(sfx='pop', t=T['sun'][0] + 0.06, args=dict(f0=260, f1=760, d=0.1), gain=0.3, note='the clock face blooms (lime)'),
    *[dict(sfx='tick', t=c, args=dict(freq=NON_WIPE_TICK), gain=0.3 - 0.02 * i, pan=(0.25, 0.0, -0.25)[i], note=f'card {i + 1} (one pitch)')
      for i, c in enumerate(T['cards'])],
    dict(sfx='whoosh_fast', t=T['thumbs'] + 0.1, align='hit', args=dict(d=0.22, pan_from=0.4, pan_to=-0.4), gain=0.18, note='thumbnails line up'),
    dict(sfx='tick', t=T['win_final'], args=dict(freq=NON_WIPE_TICK), gain=0.3, note='window title → «المشروع» (one pitch)'),
    *[dict(sfx='pop', t=c, args=dict(f0=420, f1=1000, d=0.05), gain=0.26, pan=(0.3, 0.1, -0.1, -0.3)[i], note=f'chip {i + 1} lines up (one pitch)')
      for i, c in enumerate(T['chips'])],
    dict(sfx='whip', t=T['glance'][0] + 0.03, align='hit', gain=0.2, args=dict(pan_from=0.0, pan_to=-0.4), note='meh side-glance at «واحد ما نعرفه»'),
    dict(sfx='whip', t=T['glance'][1] + 0.03, align='hit', gain=0.12, args=dict(pan_from=-0.3, pan_to=0.0), note='back to camera'),
    dict(sfx='ting', t=T['ting'], gain=0.75, note='THE WINK (lid lands); 3 ms fade-in applied in audio.py'),
    # end card
    dict(sfx='sonic_logo_pov', t=T['end'], note='TASH sonic logo (cut to endcard-cues.json)'),
]
for c in SFX: c['t'] = round(c['t'], 4)

MUSIC = [
    dict(name='silly_groove', args=dict(bpm=120, bars=3), t=0.0, until=round(T['scratch'] + 0.03, 4), gain=1.0,
         note='the before: light, plucky, silly; stopped by the record scratch at 5.60'),
    dict(name='khaleeji_trap', args=dict(bpm=150, bars=3), t=round(TW + WIPE['drop'], 4), until=round(T['end'] + EC['snap'], 4), gain=0.9, fade_out=0.04,
         note='the after: confident Khaleeji trap; array start = the drop; stops on the end-card snap'),
]
DUCKS = [  # (t, depth dB, hold s): extra music dips
    (T['ugly3'] - 0.02, -6, 0.2),            # room for the big title slam
    (T['cap_viewer'][0], -10, 1.00),         # DEADPAN (review fix): full −10 dB from 3.20 (0.02 attack + 1.00 hold) to 4.22, so the
                                             # small poof at 4.20 lands in the dip; release 4.22–4.34 under the floating tag
    (T['tag_pop'] + 0.03, -6, 0.06),         # review round 2: room for the tag burst pop at 4.55 (the laugh beat)
    (T['rename'][1] - 0.02, -8, 0.06),       # review round 2: room for the punchline click at 5.12 (full depth from 5.12: 20 ms attack)
    (T['thud'] - 0.12, -8, 0.24),            # the tip + thud
    (T['end'] - 0.1, -12, 0.4),              # air before the logo hit
]

cues = dict(
    _note='Generated by src/build_cues.py. One source of truth: main.js (picture) and audio.py (sound) both read this file.',
    fps=FPS, duration=DUR, frames=int(round(DUR * FPS)),
    copy=COPY, T=T, wipe=dict(t0=TW, **{k: round(TW + v, 4) if not isinstance(v, list) else [round(TW + x, 4) for x in v] for k, v in WIPE.items()}),
    end=dict(t0=T['end'], **{k: round(T['end'] + EC[k], 4) for k in ('snap', 'shadda_land', 'hero', 'cta')}, ticks=[round(T['end'] + x, 4) for x in EC['ticks']]),
    beats=BEATS, sfx=SFX, music=MUSIC, ducks=DUCKS,
)
with open(os.path.join(HERE, 'cues.json'), 'w', encoding='utf-8') as f:
    json.dump(cues, f, ensure_ascii=False, indent=1)
print(f'wrote cues.json: {DUR} s = {cues["frames"]} frames, {len(SFX)} sfx cues, {len(BEATS)} beats')
