#!/usr/bin/env python3
"""Assemble 'Hamoudi and the Magic Fridge' (EP1) from MAGI-2 shots, voice lines, SFX and music.

Run from the hamoudi/ folder:  python3 build_episode.py
Outputs final/hamoudi_ep01_magic_fridge.mp4 (1080x1920, 25fps, H.264/AAC, -14 LUFS).
"""
import json
import os
import subprocess

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)
W, H, FPS = 1080, 1920, 25
FONT_BOLD = "/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf"   # titles (no punctuation)
FONT_SUB = "/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf"    # captions (has ! ؟ ،)
OUT_DIR = "final"
TMP = "build_tmp"
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(TMP, exist_ok=True)

# ---- Picture edit: (clip, in, out) -------------------------------------------------------
SHOTS = [
    ("clips/shot1.mp4", 0.0, 5.0),   # fridge shakes
    ("clips/shot2.mp4", 0.0, 5.0),   # door opens, candy world
    ("clips/shot3.mp4", 0.0, 6.1),   # broccoli appears
    ("clips/shot4.mp4", 0.0, 4.3),   # chase + jump (cut before 4.4s morph)
    ("clips/shot5.mp4", 0.0, 5.2),   # cat in cream cake
    ("clips/shot6.mp4", 0.0, 6.12),  # healthy dinner deal
    ("clips/shot7.mp4", 0.0, 5.2),   # back in kitchen, mom calls
    ("clips/shot8.mp4", 0.0, 5.2),   # broccoli punchline
]
starts, t = [], 0.0
for _, a, b in SHOTS:
    starts.append(t)
    t += b - a
TOTAL = t

# ---- Dialogue: (file, shot index, offset inside shot, gain dB, subtitle) ------------------
VO = [
    ("audio/proc/s1_hamoudi_a.wav", 0, 1.0, 0, "مشمش! ثلاجتنا تتحرك!"),
    ("audio/proc/s2_hamoudi_a.wav", 1, 1.6, 0, "واااو! جبلٌ من الحلوى!"),
    ("audio/proc/s3_broccoli_a.wav", 2, 0.8, 0, "ومن سمح لك بأكل الحلوى قبل العشاء؟!"),
    ("audio/proc/s3_hamoudi_a.wav", 2, 4.35, 0, "بروكلي يتكلم؟!"),
    ("audio/proc/s4_hamoudi_a.wav", 3, 0.4, 0, "اهرب يا مشمش!"),
    ("audio/proc/s5_laugh_a.wav", 4, 0.5, -3, None),
    ("audio/proc/s6_broccoli.wav", 5, 0.35, 0, "العشاء أولًا، والحلوى بعده!"),
    ("audio/proc/s6_hamoudi.wav", 5, 3.95, 0, "حسنًا، اتفقنا!"),
    ("audio/proc/s7_mom.wav", 6, 1.2, -4, "الأم: حمّودي! هل تناولت عشاءك؟"),
    ("audio/proc/s7_hamoudi.wav", 6, 3.55, 0, "سآكله الآن يا أمي!"),
    ("audio/proc/s8_broccoli.wav", 7, 2.1, 0, "وأنت أيضًا يا مشمش!"),
]

# ---- SFX: (file, shot index, offset, trim_start, length, gain dB) --------------------------
SFX = [
    ("audio/sfx/fridge_rattle.mp3", 0, 0.0, 2.0, 4.6, -10),
    ("audio/sfx/magic_shimmer.mp3", 0, 0.1, 0.0, 4.0, -14),
    ("audio/sfx/magic_shimmer.mp3", 1, 0.2, 0.0, 4.9, -9),
    ("audio/sfx/swooshes.mp3", 1, 3.3, 0.0, 1.2, -10),
    ("audio/sfx/boing_comic.mp3", 2, 0.2, 0.0, 1.5, -10),
    ("audio/sfx/run_feet.mp3", 3, 0.0, 0.0, 3.4, -9),
    ("audio/sfx/swooshes.mp3", 3, 2.9, 1.5, 1.0, -11),
    ("audio/sfx/splash.mp3", 3, 3.25, 0.0, 1.05, -8),
    ("audio/sfx/splat.mp3", 4, 0.0, 0.0, 1.5, -7),
    ("audio/sfx/meow.mp3", 4, 3.0, 0.0, 1.9, -6),
    ("audio/sfx/magic_shimmer.mp3", 5, 4.6, 0.0, 2.6, -14),
    ("audio/sfx/fridge_close.mp3", 6, 0.15, 0.0, 1.4, -6),
    ("audio/sfx/eating.mp3", 7, 0.0, 1.0, 3.0, -20),
    ("audio/sfx/fridge_close.mp3", 7, 0.3, 0.0, 0.6, -12),
    ("audio/sfx/boing_comic.mp3", 7, 1.75, 0.0, 1.2, -12),
    ("audio/sfx/cat_surprised.mp3", 7, 3.25, 0.0, 1.6, -6),
    ("audio/sfx/boing_jump.mp3", 7, 3.3, 0.0, 1.6, -9),
]

# ---- Music: (file, start time, trim_start, length, fade_in, fade_out, gain dB) -----------
MUSIC = [
    ("audio/music_a.mp3", 0.0, 0.0, 12.0, 0.0, 2.5, -14),
    ("audio/music_b.mp3", starts[3] - 0.1, 0.0, 9.5, 0.1, 0.6, -15),
    ("audio/music_c.mp3", starts[5], 0.0, TOTAL - starts[5], 0.8, 0.3, -15),
]


def run(cmd):
    subprocess.run(cmd, check=True)


def text_png(text, path, size=62, pad=26, max_w=940, bg=(0, 0, 0, 150), fg=(255, 255, 255, 255),
             stroke=(0, 0, 0, 255)):
    """Render an RTL caption (wrapped to max_w) as a rounded-box PNG."""
    font = ImageFont.truetype(FONT_SUB, size, layout_engine=ImageFont.Layout.RAQM)
    d = ImageDraw.Draw(Image.new("RGBA", (10, 10)))

    def width(t):
        b = d.textbbox((0, 0), t, font=font, direction="rtl", stroke_width=3)
        return b[2] - b[0]

    lines, cur = [], ""
    for word in text.split():
        trial = f"{cur} {word}".strip()
        if cur and width(trial) > max_w - 2 * pad:
            lines.append(cur)
            cur = word
        else:
            cur = trial
    lines.append(cur)
    if len(lines) == 2 and len(lines[1].split()) == 1 and len(lines[0].split()) > 2:  # balance
        w0 = lines[0].split()
        lines = [" ".join(w0[:-1]), w0[-1] + " " + lines[1]]
    line_h = int(size * 1.45)
    tw = max(width(l) for l in lines)
    img = Image.new("RGBA", (tw + 2 * pad, line_h * len(lines) + 2 * pad - int(size * 0.2)), (0, 0, 0, 0))
    d2 = ImageDraw.Draw(img)
    if bg:
        d2.rounded_rectangle([0, 0, img.width - 1, img.height - 1], radius=28, fill=bg)
    for i, l in enumerate(lines):
        b = d2.textbbox((0, 0), l, font=font, direction="rtl", stroke_width=3)
        x = (img.width - (b[2] - b[0])) / 2 - b[0]
        d2.text((x, pad + i * line_h - b[1] + 4), l, font=font, fill=fg, direction="rtl", stroke_width=3,
                stroke_fill=stroke)
    img.save(path)
    return img.size


def title_png(path):
    font = ImageFont.truetype(FONT_BOLD, 86, layout_engine=ImageFont.Layout.RAQM)
    small = ImageFont.truetype(FONT_BOLD, 50, layout_engine=ImageFont.Layout.RAQM)
    img = Image.new("RGBA", (W, 330), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for txt, f, y, col in (("مغامرات حمّودي", small, 20, (255, 214, 64, 255)),
                           ("الثلاجة السحرية", font, 95, (255, 255, 255, 255))):
        bb = d.textbbox((0, 0), txt, font=f, direction="rtl", stroke_width=6)
        d.text(((W - (bb[2] - bb[0])) / 2 - bb[0], y), txt, font=f, fill=col, direction="rtl",
               stroke_width=6, stroke_fill=(90, 30, 140, 255))
    img.save(path)


def build_video():
    """Trim, grade and concatenate the shots into a silent picture track."""
    parts = []
    for i, (src, a, b) in enumerate(SHOTS):
        out = f"{TMP}/v{i}.mp4"
        vf = ("scale=1080:1920:flags=lanczos,setsar=1,fps=25,"
              "eq=contrast=1.04:saturation=1.07:gamma=1.01,"
              "unsharp=5:5:0.35:5:5:0,vignette=PI/6")
        dur = b - a
        if i == 5:   # magic flash out of the candy world
            vf += f",fade=t=out:st={dur-0.2:.2f}:d=0.2:color=white"
        if i == 6:   # flash back into the kitchen
            vf += ",fade=t=in:st=0:d=0.3:color=white"
        run(["ffmpeg", "-v", "error", "-y", "-ss", str(a), "-i", src, "-t", f"{dur:.3f}", "-an", "-vf", vf,
             "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-pix_fmt", "yuv420p", out])
        parts.append(out)
    with open(f"{TMP}/list.txt", "w") as fh:
        fh.writelines(f"file '{os.path.basename(p)}'\n" for p in parts)
    run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{TMP}/list.txt", "-c", "copy",
         f"{TMP}/picture.mp4"])


def build_audio():
    inputs, filters, labels = [], [], []
    idx = 0

    def add(path, at, trim0=0.0, length=None, gain=0.0, extra="", fin=0.0, fout=0.0):
        nonlocal idx
        inputs.extend(["-i", path])
        chain = f"[{idx}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=start={trim0}"
        if length:
            chain += f":duration={length}"
        chain += ",asetpts=PTS-STARTPTS"
        if fin:
            chain += f",afade=t=in:d={fin}"
        if fout and length:
            chain += f",afade=t=out:st={max(0, length - fout):.3f}:d={fout}"
        chain += f"{extra},volume={gain}dB,adelay={int(at * 1000)}|{int(at * 1000)}[a{idx}]"
        filters.append(chain)
        labels.append(f"[a{idx}]")
        idx += 1
        return f"[a{idx - 1}]"

    vo_l, sfx_l, mus_l = [], [], []
    for f, s, off, g, _ in VO:
        extra = ""
        if "mom" in f:  # off-screen, from another room
            extra = ",highpass=f=250,lowpass=f=5200,aecho=0.8:0.55:45:0.25"
        vo_l.append(add(f, starts[s] + off, gain=g, extra=extra))
    for f, s, off, t0, ln, g in SFX:
        sfx_l.append(add(f, starts[s] + off, t0, ln, g, fout=min(0.3, ln / 3)))
    for f, at, t0, ln, fi, fo, g in MUSIC:
        mus_l.append(add(f, at, t0, ln, g, fin=fi, fout=fo))

    n = len
    filters.append(f"{''.join(vo_l)}amix=inputs={n(vo_l)}:normalize=0,asplit=2[vo][vokey]")
    filters.append(f"{''.join(sfx_l)}amix=inputs={n(sfx_l)}:normalize=0[sfx]")
    filters.append(f"{''.join(mus_l)}amix=inputs={n(mus_l)}:normalize=0[mus]")
    # duck music under dialogue
    filters.append("[mus][vokey]sidechaincompress=threshold=0.04:ratio=6:attack=30:release=350:makeup=1[musd]")
    filters.append(f"[vo][sfx][musd]amix=inputs=3:normalize=0,atrim=duration={TOTAL:.3f},"
                   "acompressor=threshold=0.25:ratio=2.5:attack=10:release=200[mix]")
    run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(filters), "-map", "[mix]",
         "-c:a", "pcm_f32le", f"{TMP}/premix.wav"])
    # two-pass EBU R128 normalisation to YouTube's -14 LUFS / -1.5 dBTP
    target = "I=-14:TP=-1.5:LRA=11"
    log = subprocess.run(["ffmpeg", "-hide_banner", "-i", f"{TMP}/premix.wav", "-af",
                          f"loudnorm={target}:print_format=json", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    m = json.loads(log[log.rindex("{"):log.rindex("}") + 1])
    run(["ffmpeg", "-v", "error", "-y", "-i", f"{TMP}/premix.wav", "-af",
         f"loudnorm={target}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
         f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample=48000",
         "-c:a", "pcm_s16le", f"{TMP}/mix.wav"])


def finalize():
    """Overlay title + burned Arabic captions, mux with the mix."""
    title_png(f"{TMP}/title.png")
    overlays = [("title", f"{TMP}/title.png", 0.0, 2.6, "(W-w)/2", "150")]
    for k, (f, s, off, _, sub) in enumerate(VO):
        if not sub:
            continue
        dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                             "-of", "csv=p=0", f]).decode())
        p = f"{TMP}/sub{k}.png"
        text_png(sub, p)
        st = starts[s] + off - 0.1
        overlays.append((f"s{k}", p, st, st + dur + 0.45, "(W-w)/2", "1330"))
    inputs = ["-i", f"{TMP}/picture.mp4"]
    for _, p, *_ in overlays:
        inputs += ["-loop", "1", "-i", p]
    inputs += ["-i", f"{TMP}/mix.wav"]
    fc, last = [], "[0:v]"
    for j, (name, _, st, en, x, y) in enumerate(overlays, start=1):
        fc.append(f"[{j}:v]format=rgba,fade=t=in:st={st:.2f}:d=0.15:alpha=1,"
                  f"fade=t=out:st={en - 0.2:.2f}:d=0.2:alpha=1[o{j}]")
        fc.append(f"{last}[o{j}]overlay=x={x}:y={y}:enable='between(t,{st:.2f},{en:.2f})':shortest=1[v{j}]")
        last = f"[v{j}]"
    out = f"{OUT_DIR}/hamoudi_ep01_magic_fridge.mp4"
    run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(fc), "-map", last,
         "-map", f"{len(overlays) + 1}:a", "-t", f"{TOTAL:.3f}", "-c:v", "libx264", "-preset", "slow",
         "-crf", "17", "-profile:v", "high", "-pix_fmt", "yuv420p", "-r", "25", "-c:a", "aac", "-b:a", "192k",
         "-movflags", "+faststart", out])
    print(json.dumps({"output": out, "duration": round(TOTAL, 2),
                      "shot_starts": [round(s, 2) for s in starts]}, ensure_ascii=False))


if __name__ == "__main__":
    build_video()
    build_audio()
    finalize()
