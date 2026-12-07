"""
POV EP2 «طشّ للطلاب» — the one timing table. Writes src/cues.json, read by main.js (picture) and ../audio.py (sound).
Edit times HERE, then:  python3 18-pov-series/ep2-students/src/build_cues.py   (from tash/)
All times in seconds (30 fps: 1 f = 0.0333 s). Strings in COPY are the director's final copy, letter for letter.
"""
import json, os

FPS = 30
HERE = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------- final copy (do not edit: render letter for letter)
COPY = {
    'hook': 'POV: إنت سلايد… والطالب توّه بادي الساعة ٣ الفجر',
    'clock': '٣:٠٠ ص',
    'counter': '١ / ٤٧',
    'notes': 'اضغط هنا وأضف ملاحظات المتحدث',   # the empty speaker-notes field's placeholder (editor UI under the slide)
    'wordart': 'مُقدّمة',
    'bullets': ['• التعريف', '• الأهمية', '• الأهمية (مرة ثانية)', '• شكراً لحسن استماعكم'],
    'watermark': 'SAMPLE',
    'cap_transitions': 'وحط ترانزيشن لكل نقطة…',
    'cap_tash': 'ونفس السلايد… عند طشّ:',
    'title': 'الطاقة الشمسية',
    'subtitle': '٣ أفكار… وبس.',
    'cards': ['ليش؟', 'شلون؟', 'وين؟'],
    'end_hero': 'ارحم سلايدك.',          # owner note (7 Dec): a short hero (the previous line was too long)
    'end_hero_lime': 'ارحم',
    'end_service': 'تصميم برزنتيشن وتنسيق تقارير وبحوث',
    'end_cta': 'دزّ لنا بالخاص… بس مو آخر ليلة.',
    'end_sub': 'للطلاب',
    # the handles are fixed in src/endcard-ep2.js HANDLES: «إنستقرام: ‎@tash.creative.kw» «تيك توك: ‎@tash.creative»;
    # the «واتساب:» row's number is read at runtime from the git-ignored common/contact.local.json (never written here)
}

# ---------------------------------------------------------------- picture timing
T = dict(
    # intro: the sleepy slide, the cursor arrives
    yawn=[0.10, 0.62],            # slow yawn-blink (closing, held, opening)
    cursor_in=0.10, cursor_face=0.48, notice=0.46,
    click1=0.833,                 # f25
    # GAG 1 — WordArt
    wa_fall=0.867, slam=1.0,      # f26 → f30 impact
    shock_hold=[1.0, 1.5],        # reaction hold 0.5 s
    look_up=1.5, deadpan=1.9, cursor_back=2.1,
    # GAG 2 — bullets + fonts, then the clip-art
    bullets=[2.267, 2.5, 2.767, 3.0],   # f68, f75, f83, f90 (uneven 7/8/7 f)
    sweat=[2.72, 3.75],
    clip_exit=3.04, clip_drag=[3.17, 3.47], clip_drop=3.5,   # drop on f105
    plead=[3.5, 4.0],             # the other eye pleads at us (0.5 s hold)
    # GAG 3 — transitions
    hook_out=4.0, cap_transitions=[4.0, 6.83],
    t_spin=[4.22, 4.55], t_flip=[4.62, 4.95], t_checker=[5.02, 5.42],
    t_bounce=[5.47, 6.12], bounce_lands=[5.767, 5.933, 6.067],
    dizzy=[4.62, 6.2],
    # faint
    faint=6.2, tip=[6.25, 6.533], thud=6.533, faint_hold=[6.533, 6.8333], poke=6.7,   # poke f201, then 0.13 s of nothing
    # the turn (FIX 7 Dec: caption + scratch 3 f earlier and the wipe 3 f later, so the turn line reads 1.23 s)
    cap_tash=[6.8333, 8.06], scratch=6.8333,   # f205; out at the wipe's full cover
    wipe=7.22,                    # dots-wipe t0: ticks +.16/.25/.34, swell +.52, cover +.84, hidden cut +.86, DROP +.88 = 8.1
    # THE AFTER (everything +0.1 s with the wipe)
    stand=[8.1, 8.6], cool=8.46, grid=[8.5, 9.8], sun=[8.6, 8.96], rays=[8.96, 9.3],   # sun: disc locked to the face
    title=[8.8, 8.93], subtitle=9.1, cards=[9.3, 9.4, 9.5], icons=[9.4, 9.9],
    admire=9.9, proud=10.25, cursor2=[10.3, 10.7],
    wink=10.9,                    # lid starts to close (2-frame stretch before it); closed by ~11.0
    ting=11.0,                    # the ting lands as the lid lands (f330)
    wink_hold=[10.9, 11.3667],    # the lid opens from 11.367 (0.16 s); ~0.43 s fully shut
    push=[10.95, 11.85],          # a real 7 % push on the face, still moving at the cut
    # END CARD
    end=11.8, end_dur=2.3,        # f354; 14.1 s = 423 frames
)
DUR = round(T['end'] + T['end_dur'], 4)        # 14.3 s = 429 frames
WIPE = dict(ticks=[0.16, 0.25, 0.34], whoosh=0.52, cover=0.84, cut=0.86, drop=0.88, end=1.3)   # = common/dotswipe.js WIPE
EC = json.load(open(os.path.join(HERE, '..', '..', 'common', 'endcard-cues.json')))
TW = T['wipe']
assert abs(TW + WIPE['drop'] - 8.1) < 1e-9, 'the drop must land on f243'

# ---------------------------------------------------------------- beats (for SCRIPT.md and the review stills)
BEATS = [
    dict(id='B0_intro', t0=0.0, t1=T['slam'], buys='a sleepy slide at 3 a.m.; the cursor hovers right in its face; its pupils cross on it'),
    dict(id='B1_wordart', t0=T['slam'], t1=T['bullets'][0], buys='GAG 1: loud yellow-orange WordArt «مُقدّمة» with a blue 3D extrusion slams on its forehead; shock hold, then a deadpan look to camera'),
    dict(id='B2_bullets', t0=T['bullets'][0], t1=T['cap_transitions'][0], buys='GAG 2: four ugly bullets shove the face aside, one overflows; pixel clip-art with SAMPLE covers one eye; the other eye pleads'),
    dict(id='B3_transitions', t0=T['cap_transitions'][0], t1=T['faint'], buys='GAG 3: spin, flip, checkerboard, bounce; dizzy spirals'),
    dict(id='B4_faint', t0=T['faint'], t1=T['cap_tash'][0], buys='it tips over backwards, x_x, thud, two small dust puffs at its sides; the cursor pokes it: nothing'),
    dict(id='B5_turn', t0=T['cap_tash'][0], t1=TW + WIPE['drop'], buys='record scratch; «ونفس السلايد… عند طشّ:»; the TASH typing-dots wipe'),
    dict(id='B6_after', t0=TW + WIPE['drop'], t1=T['end'], buys='it stands up refreshed; a TASH slide assembles around its face (the face becomes the sun); it winks at the cursor'),
    dict(id='B7_end', t0=T['end'], t1=DUR, buys='end card: hero, service, CTA, handles, طشّ + «للطلاب»'),
]

# ---------------------------------------------------------------- sound cues (sfx names from common/sfx.py)
B = T['bullets']
SFX = [
    # intro
    dict(sfx='whip', t=0.44, align='hit', gain=0.20, note='cursor glides in'),
    dict(sfx='pop', t=0.47, args=dict(f0=520, f1=980, d=0.05), gain=0.22, note='eyes snap open (worried)'),
    dict(sfx='click', t=T['click1'], gain=0.42, note='the click'),
    # GAG 1
    dict(sfx='whoosh_fast', t=T['slam'] - 0.02, align='hit', args=dict(d=0.2), gain=0.42, pan=0.0, note='WordArt falls'),
    dict(sfx='slam', t=T['slam'], gain=0.95, note='WordArt SLAM (hero hit 1)'),
    dict(sfx='boing', t=T['slam'] + 0.02, args=dict(pitch=0.75), gain=0.55, note='the slide squashes'),
    dict(sfx='whip', t=T['look_up'] + 0.05, align='hit', gain=0.16, note='eyes roll up to the WordArt'),
    # GAG 2
    *[dict(sfx='double_click', t=b - 0.15, gain=0.30 - 0.02 * i, pan=0.15, note=f'frantic double-click {i + 1}') for i, b in enumerate(B)],
    *[dict(sfx='pop', t=b, args=dict(f0=360 * k, f1=880 * k, d=0.07), gain=g, note=f'bullet {i + 1} lands')
      for i, (b, k, g) in enumerate(zip(B, (1.0, 1.12, 1.26, 1.42), (0.55, 0.5, 0.48, 0.55)))],
    dict(sfx='boing', t=B[3] + 0.02, args=dict(pitch=0.68, d=0.6), gain=0.5, note='the slide strains (overflow)'),
    dict(sfx='whip', t=T['clip_exit'] + 0.06, align='hit', gain=0.22, pan=0.2, note='cursor dashes off to grab'),
    dict(sfx='whoosh_fast', t=T['clip_drag'][1] - 0.05, align='hit', gain=0.4, args=dict(pan_from=-0.6, pan_to=0.0), note='clip-art dragged in'),
    dict(sfx='thud', t=T['clip_drop'], gain=0.5, note='clip-art drops on the eye'),
    dict(sfx='pop', t=T['clip_drop'] + 0.01, args=dict(f0=300, f1=700, d=0.06), gain=0.35),
    dict(sfx='womp_womp', t=T['clip_drop'] + 0.06, args=dict(d_note=0.16, last=0.42), gain=0.6, note='sad trombone: the pleading eye'),
    # GAG 3
    dict(sfx='caption_pop', t=T['cap_transitions'][0], gain=0.35),
    dict(sfx='click', t=4.1, gain=0.36, pan=-0.15, note='cursor clicks the transitions button'),
    dict(sfx='whoosh_big', t=(T['t_spin'][0] + T['t_spin'][1]) / 2 + 0.02, align='hit', args=dict(d=0.4), gain=0.6, note='SPIN'),
    dict(sfx='whoosh_fast', t=(T['t_flip'][0] + T['t_flip'][1]) / 2, align='hit', gain=0.5, args=dict(pan_from=0.6, pan_to=-0.6), note='FLIP'),
    dict(sfx='boing', t=T['t_flip'][1], args=dict(pitch=1.15, d=0.5), gain=0.42, note='flip settles'),
    *[dict(sfx='tick', t=round(T['t_checker'][0] + k * 0.065, 3), args=dict(freq=(2600 if k % 2 == 0 else 3100)), gain=0.34 - 0.025 * k,
           pan=(0.3 if k % 2 == 0 else -0.3), note='CHECKERBOARD tiles') for k in range(6)],
    dict(sfx='whip', t=T['t_bounce'][0] + 0.1, align='hit', gain=0.4, args=dict(pan_from=0.0, pan_to=0.0), note='yanked up'),
    *[dict(sfx='boing', t=tl, args=dict(pitch=p), gain=g, note=f'BOUNCE land {i + 1}')
      for i, (tl, p, g) in enumerate(zip(T['bounce_lands'], (0.9, 1.05, 1.22), (0.6, 0.45, 0.32)))],
    dict(sfx='dizzy_whirl', t=T['dizzy'][0], args=dict(d=T['dizzy'][1] - T['dizzy'][0]), gain=0.42, note='dizzy spirals'),
    # faint
    dict(sfx='whoosh_fast', t=T['thud'] - 0.03, align='hit', args=dict(d=0.26, pan_from=0.0, pan_to=0.0), gain=0.3, note='tipping over'),
    dict(sfx='thud', t=T['thud'], gain=1.0, note='THUD (hero hit 2)'),
    dict(sfx='dust_puff', t=T['thud'] + 0.02, gain=0.42, note='two small side puffs'),
    dict(sfx='click', t=T['poke'], gain=0.34, pan=0.2, note='the cursor pokes it: nothing'),
    # the turn
    dict(sfx='record_scratch', t=T['scratch'], gain=0.8, note='record scratch: the silly groove stops'),
    dict(sfx='caption_pop', t=T['cap_tash'][0] + 0.01, gain=0.3),
    dict(sfx='pop', t=TW + 0.01, args=dict(f0=300, f1=700, d=0.08), gain=0.3, note='typing bubble'),
    *[dict(sfx='tick', t=round(TW + x, 3), args=dict(freq=f), gain=0.5, note=f'typing dot {i + 1}') for i, (x, f) in enumerate(zip(WIPE['ticks'], (2200, 2500, 2800)))],
    dict(sfx='whoosh_big', t=TW + WIPE['whoosh'], args=dict(d=0.4), gain=0.75, note='dots swell'),
    dict(sfx='impact', t=TW + WIPE['drop'], args=dict(d=1.0, space=0.15), gain=0.5, note='THE DROP (hero hit 3)'),
    # the after
    dict(sfx='whoosh_fast', t=T['stand'][0] + 0.25, align='hit', gain=0.32, note='stands up'),
    dict(sfx='pop', t=T['cool'], args=dict(f0=480, f1=1000, d=0.05), gain=0.26, note='eyes open, cool'),
    dict(sfx='click', t=T['grid'][0] + 0.02, gain=0.4, note='grid snaps'),
    dict(sfx='pop', t=T['sun'][0] + 0.06, args=dict(f0=260, f1=760, d=0.1), gain=0.32, note='the sun'),
    *[dict(sfx='tick', t=c, args=dict(freq=f), gain=0.3 - 0.02 * i, pan=(0.25, 0.0, -0.25)[i], note=f'card {i + 1}')
      for i, (c, f) in enumerate(zip(T['cards'], (2200, 2500, 2800)))],
    dict(sfx='whip', t=T['proud'] + 0.04, align='hit', gain=0.16, note='brow up (proud)'),
    dict(sfx='whip', t=T['cursor2'][1] - 0.08, align='hit', gain=0.18, args=dict(pan_from=0.5, pan_to=0.1), note='cursor returns'),
    dict(sfx='ting', t=T['ting'], gain=0.75, note='THE WINK (lid lands); 3 ms fade-in applied in audio.py'),
    # end card
    dict(sfx='sonic_logo_pov', t=T['end'], note='TASH sonic logo (cut to endcard-cues.json)'),
]
for c in SFX: c['t'] = round(c['t'], 4)

MUSIC = [
    dict(name='silly_groove', args=dict(bpm=120, bars=4), t=0.0, until=round(T['scratch'] + 0.05, 4), gain=1.0,
         note='the before: light, plucky, silly; stopped by the record scratch'),
    dict(name='khaleeji_trap', args=dict(bpm=150, bars=3), t=round(TW + WIPE['drop'], 4), until=round(T['end'] + EC['snap'], 4), gain=0.9,
         note='the after: confident Khaleeji trap; array start = the drop; stops on the end-card snap'),
]
DUCKS = [  # (t, depth dB, hold s): extra music dips
    (T['slam'] - 0.02, -6, 0.22),           # room for the slam
    (T['thud'] - 0.3, -9, 0.6),              # the fall + thud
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
