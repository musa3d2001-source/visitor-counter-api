"""EP03 v2 «التقييم السرّي» — the single source of timing, copy and sound cues. Writes ./cues.json (the picture and ../audio.py read it).
Run:  py -3.12 18-pov-series/ep3-review/src/build_cues.py"""
import json, os, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
DUR = 14.95

copy = {
    'hook': 'سوّيتي المشروع كله بروحج…\nوالحين التقييم السرّي',
    'portal': 'بوابة الطالب',
    'title': 'تقييم الزميلات',
    'secret_pill': 'سرّي',
    'secret_note': 'إجاباتك سرّية ولن يطّلع عليها أحد',
    'field_label': 'مساهمة الزميلة في المشروع:',
    'progress': ['١ من ٢', '٢ من ٢'],
    'names': ['دانة', 'شهد'],
    'initials': ['د', 'ش'],
    'honest': ['ولا شي. كانت بلندن طول الكورس ✈️', 'مسحت الملف كله الساعة ٤ الفجر 🗑️'],
    'sweet': ['حبيبتي ما قصّرت ❤️', 'فديتها 😍'],
    'send': 'إرسال',
    'sent': 'تم الإرسال',
    'clock': '١١:٤٨',
    'call_title': 'قروب المشروع',
    'call_timer0': [47, 12],
    'banner': 'أنتِ تشاركين شاشتك',
    'my_tile': 'شاشتك',
    'course': 'مقرر ٢١٠ · المشروع النهائي',
    'deadline': 'يُغلق التقييم ١١:٥٩ م',
    'next': 'التالي',
    'kb_rows': ['ض ص ث ق ف غ ع ه خ ح ج', 'ش س ي ب ل ا ت ن م ك ط', 'ئ ء ؤ ر لا ى ة و ز ظ د'],
    'kb_space': 'مسافة',
    'say': ['ترى كنت بباريس مو لندن 🙄', 'ترى مسحته ٣:٥٩ مو ٤ 🙂'],
}

T = {
    'hook': [0.0, 5.06],
    'type1': [0.30, 1.00], 'del1': [3.00, 3.40], 'type2': [3.46, 3.86],
    'next_tap': 4.86, 'swipe': [5.06, 5.38],
    'type3': [5.42, 6.08], 'del3': [7.70, 7.90], 'shake': [7.70, 7.92], 'type4': [7.96, 8.10],
    'kb_down': [8.15, 8.40],
    'tap': 8.65, 'sent': 8.73,
    'reveal': [9.45, 10.20], 'banner': 9.91,
    'say1': 11.25, 'say2': 12.85,
    'mark_in': [5.06, 5.36],
    'poster': 2.40,
}


def units(s):
    """Typed units ≈ grapheme clusters: combining marks (shadda…) and VS16 join the previous unit."""
    n = 0
    for ch in s:
        if unicodedata.category(ch) == 'Mn' or ch in '️‍':
            continue
        n += 1
    return n


sfx = []
def key_clicks(t0, t1, text, every=2, gain=0.20, bright=0.8, seed=100):
    n = units(text)
    for i in range(0, n, every):
        t = t0 + (t1 - t0) * (i + 1) / n
        sfx.append({'sfx': 'click', 't': round(t, 3), 'gain': gain, 'pan': 0.0, 'args': {'bright': bright, 'seed_': seed + i}})

def del_ticks(t0, t1, count, gain=0.16, seed=300):
    for i in range(count):
        t = t0 + (t1 - t0) * i / max(1, count - 1)
        sfx.append({'sfx': 'tick', 't': round(t, 3), 'gain': gain, 'pan': 0.0})

key_clicks(*T['type1'], copy['honest'][0], seed=100)
del_ticks(*T['del1'], 6)
key_clicks(*T['type2'], copy['sweet'][0], seed=160)
sfx.append({'sfx': 'click', 't': T['next_tap'], 'gain': 0.45, 'args': {'bright': 1.0, 'seed_': 402}})
sfx.append({'sfx': 'whoosh_fast', 't': T['swipe'][0] + 0.12, 'gain': 0.45, 'align': 'hit', 'args': {'pan_from': -0.4, 'pan_to': 0.4}})
key_clicks(*T['type3'], copy['honest'][1], seed=200)
del_ticks(*T['del3'], 7, gain=0.22, seed=340)
sfx.append({'sfx': 'thud', 't': T['shake'][0] + 0.02, 'gain': 0.35})
key_clicks(*T['type4'], copy['sweet'][1], every=1, seed=260)
sfx.append({'sfx': 'whoosh_fast', 't': T['kb_down'][0] + 0.12, 'gain': 0.18, 'align': 'hit', 'args': {'d': 0.22, 'pan_from': 0.0, 'pan_to': 0.0}})
sfx.append({'sfx': 'click', 't': T['tap'], 'gain': 0.55, 'args': {'bright': 1.0, 'seed_': 401}})
sfx.append({'sfx': 'ting', 't': T['sent'], 'gain': 0.30})
sfx.append({'sfx': 'whoosh_big', 't': T['reveal'][0] + 0.32, 'gain': 0.55, 'align': 'hit', 'args': {'d': 0.55, 'pan_from': 0.0, 'pan_to': 0.0}})
sfx.append({'sfx': 'thud', 't': T['banner'], 'gain': 0.55})
sfx.append({'sfx': 'pop', 't': T['say1'], 'gain': 0.26})
sfx.append({'sfx': 'pop', 't': T['say2'], 'gain': 0.30})

# light plucky bed under the form; it stops dead on the reveal → the rest plays in silence (deadpan)
music = [{'name': 'silly_groove', 'args': {'bpm': 120, 'bars': 5, 'key': 'F'}, 't': 0.0, 'until': T['reveal'][0], 'gain': 0.55, 'fade_out': 0.02}]  # bars 5 @120 = 10 s > reveal
ducks = []

out = {'duration': DUR, 'fps': 30, 'copy': copy, 'T': T, 'sfx': sfx, 'music': music, 'ducks': ducks}
json.dump(out, open(os.path.join(HERE, 'cues.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'cues.json: {len(sfx)} sfx, duration {DUR}s')
