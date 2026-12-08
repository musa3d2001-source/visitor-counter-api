# EP03 rethink, 8 Dec 2026: concepts v2

**Status:** concepts only. Nothing is built, approved or posted. The owner picks one, then we build. The slot stays Sat 12 Dec 21:07, with his OK needed by Sat 12 18:00.

## Why the first draft was rejected

The owner watched the EP03 draft («ارحم ملف القروب»; the source is in this folder) and said: «شنو فيه مسوي مقطع ميم نفس اللي طاف ؟! وين المضحك بالموضوع».

He is right, for five reasons:

1. **Same skeleton as ep2, and the same slide.** Every episode runs: object with eyes suffers → ugly WordArt → faint → lime dot wipe → clean TASH version → wink → end card. By the third episode, the viewer knows the ending in the first second.
2. **No punchline.** "Group projects are chaos" is a premise, not a joke. Nothing surprising happens.
3. **The jokes are microscopic.** The cursor name chips sit on a slide that fills about a fifth of the screen, for 0.5 s each. They can't be read on a phone.
4. **About half the runtime is the ad** (from roughly 5.5 s to 12.2 s).
5. **The POV is an object, so nobody sees their own friend in it.** That means nobody tags anyone, and shares ÷ reach is our north-star metric.

## How the new concepts were chosen

- **Writers:** six writers worked in parallel, each with a different comedy engine: group-chat timing, twist, escalation, meta, presentation day and hyper-local Kuwaiti. They produced 12 concepts.
- **First judging:** four lens judges scored every concept on comedy (weighted ×2), freshness, craft and Kuwaiti/brand fit.
- **Stress test:** two skeptics tried to sink each of the top 5. Every one failed in its first form, and each skeptic named the single change that would rescue it.
- **Rewrite:** the top 3 were rewritten from the root using those rescues.
- **Final panel:** a blind panel of four ranked the rewrites: a male KU student, a female PAAET student, a Kuwaiti social-media strategist and an "owner's eye" reviewer.

**Final panel results** (laugh score out of 10, one per reviewer in the order above):

| | F1 «أم حمود» | C2 «التقييم السرّي» | E1 «ملاحظات حمود» |
|---|---|---|---|
| Ranked first by | 3 of 4 | 1 of 4 (the female student) | 0 |
| Laugh /10 | 8 · 7 · 7.5 · 8 | 7 · 7.5 · 7 · 7 | 5 · 5.5 · 4.5 · 4 |
| Would share | 4 of 4 | 3 of 4 | 0 of 4 |

E1 is dropped. It is another slide/presentation UI, so it would read as "the same as last time", and its tiny classroom silhouettes don't read on a phone.

## Recommended: F1 «أم حمود دخلت القروب» (~14 s)

- **Format:** a full-screen group chat in our own generic design: cream light mode, ink text, one rose accent for the mum. No WhatsApp green, ticks or logo. Text is about 2× phone scale, with at most 4–5 items on screen at once.
- **Lime:** appears only on the end card.
- **Engine:** the same HTML/SVG kit as before, with new chat components. Build time is about 2 days.

| t (s) | On screen | Text |
|---|---|---|
| 0.0–1.6 | Hook band; header «مشروع التسويق 📊 · التسليم باجر ٨ الصبح ⚠️», member counter ٤; at 0.6 a system pill slams in and the counter goes ٤→٥ | «حمود أخيراً رد على القروب…» · فهد: «@حمود عايش؟ 😭» · «حمود · آخر ظهور قبل ٩ أيام» · pill «حمود أضاف ~أم حمود 🌸» |
| 1.6–3.4 | The mum's voice note shows a huge duration and a big transcript box underneath | 🎤 ٤:٣٢ · «هلا يمه، أخذت تلفون حمود… نايم 🌸 شنو عليه؟» |
| 3.4–4.6 | Badr's bubble | «عليه السلايدات يا خالتي 😅» |
| 4.6–6.2 | The mum's bubble, which plants Azooz | «ولا يهمكم يمه، عزوز ولد أختي يعرف بالكمبيوتر 🌸» |
| 6.2–7.8 | Time chip, then a big file card, then the admin pill in the same beat | «١١:٤٧ م» · «جزء_حمود_النهائي.pptx ✅» · pill «بدر عيّن ~أم حمود مشرفة 👑» |
| 7.8–9.2 | Hamood comes online for the first time in 9 days. Nothing else moves | «شصاير؟؟ ليش أمي بالقروب 😭» |
| 9.2–11.4 | **Punch:** 0.3 s of stillness, then a 2× pill slams in. Hamood greys out and the counter goes ٥→٤ | «~أم حمود 🌸 أزالت حمود» |
| 11.4–12.6 | **Kicker:** a second pill lands under the first and the counter goes ٤→٥. Both hold still | «~أم حمود 🌸 أضافت ~عزوز 🎨» |
| 12.6–14.0 | End card | «ما عندك ولد خالة يعرف ديزاين؟ 👀» · «طشّ للطلاب» · @tash.creative.kw |

- **Where the laugh is:** everything says the mum is covering for her son. She takes his phone, gets his part done at 11:47 and is made admin. The moment he finally speaks, she removes him from his own project and gives his seat to his cousin. The punch lands at about 68% of the runtime and reads with the sound off.
- **Caption first line:** «منشن حمود قروبكم… قبل لا تدخل أمه 🌸»
- **Story poll:** «قروبكم فيه حمود؟ 👀» with the options «إي، بمنشنه 😭» and «أنا حمود 🫣».
- **Panel fixes already applied:**
  - The add pill now shows at 0.6 s.
  - The mum says she took his phone, so it's clear he didn't add her himself.
  - «ولد أختي عزوز» replaces «ولد خالته», because she is talking about her own nephew. This also plants Azooz's name before the kicker.
  - «بدر عيّن» replaces «خلّى», because system messages are formal.
  - The admin beat is merged into the file beat, so the punch comes about 2 s earlier.
- **Risk:** fake-chat reels are common, so the UI has to look premium, not like a text-generator template.
- **Knock-on:** EP04's planned gag (the shop owner's nephew who "knows Photoshop") now overlaps this cousin trope. Rethink EP04 the same way.

## Backup: C2 «التقييم السرّي» (~15 s, aimed at girls)

- **Setup:** a girl who did the whole project fills in the "confidential" peer evaluation. For each teammate she types the truth, deletes it and types something sweet:
  - Dana: «كانت بلندن طول الكورس ✈️» becomes «حبيبتي ما قصّرت 🤍».
  - Shahad: «مسحت الملف الساعة ٤ الفجر 🗑️» becomes «فديتها 😍».
  - Then she ticks «إي أكيد» to working with them again.
- **Reveal:** the camera pulls back. She has been sharing her screen in the group's video call the whole time.
- **Kicker:** nobody is upset. They just correct the details: «ترى كنت بباريس مو لندن 🙄» and «ترى مسحته ٣:٥٩ مو ٤ 🙂».
- **Panel fixes to apply if chosen:**
  - Open straight on Dana's honest line.
  - Use «الكورس», not «الفصل».
  - Change the end tag to «المرة الجاية لا تشيلينه بروحج… طشّ يشيله وياج».
- **Risk:** "type the truth, then delete it" and "forgot I was screen-sharing" are known tropes. Only the corrections make them fresh.

## Rule from now on (all episodes)

- Every reel needs setup → escalation → a surprising last beat that reframes it.
- Show a person the viewer recognises.
- Use a different format or skeleton each time.
- Keep TASH to ≤2 s, or put it inside the joke.
- Pitch the concept to the owner before building a render.

The planned EP04–EP06 rows still use the old skeleton, so rethink them before building.
