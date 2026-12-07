"""
POV EP2 — shutter motion blur for the transition gag (spin, flip, the yank up), by sub-frame accumulation (Craft
Addendum §3.4 grammar 3, applied to the fastest moves of the film: they ran up to ~55°/frame and strobed).

  _work/picture_raw.mp4  (the normal render.mjs output)
    → for every frame whose 180° shutter window [t − 1/120, t + 1/120] touches a window below, capture N sub-frames
      over that window's shutter angle (flip, yank: 180°, box average; SPIN: 60°, centre-weighted Gaussian σ = 0.3 of the
      window, plus trail desaturation, see below)
      SPIN, 7 Dec, review 2 (owner's NO-RAINBOW rule): the spin peaks at ~90°/frame (360° inOutCubic over 0.33 s). A 180° box
      (and still the 120° Gaussian of the first owner-notes round) smeared the before-slide's loud colours (WordArt yellow/
      orange, blue extrusion, purple bullet, the green/blue earth clip-art) into concentric multicolour arcs that read as a
      spectrum vortex at frames 130–133 (worst 132, 4.40 s). Now: (1) a 60° shutter (≤ ~15° of rotation per frame), so the
      slide stays a rotated rectangle and the letters stay rotated shapes instead of rings; (2) the motion trails are pulled
      70% toward their luma (Rec.709) where the sub-frames disagree (per-pixel weighted spread over the shutter, ramped from
      3 to 21 code values), scaled by the spin's angular speed (0 at ≤ 25°/frame → full at ≥ 60°/frame, so only frames
      130–133 change and static pixels such as the editor chrome, the thumbnail's orange bar and the caption never do)
      (src/shutter.mjs, same Chromium flags as the renderer), average them in float, pass the result through JPEG q96 4:2:0
      (as the renderer's own frames are) and convert to yuv420p with the renderer's colour chain (bt709, tv range)
    → every other frame is passed through untouched in YUV (no colour round trip), and the whole stream is re-encoded once
      with the renderer's x264 settings
  → _work/picture.mp4

Run from tash/:  python3 18-pov-series/ep2-students/src/shutter.py
"""
import json, os, subprocess, sys, shutil
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
EP = os.path.dirname(HERE)
TASH = os.path.normpath(os.path.join(EP, '..', '..'))
W, H, FPS, N = 1080, 1920, 30, 32          # 32 sub-frames per shutter window (the spin peaks at ~90°/frame)
FRAME_BYTES = W * H * 3 // 2
VF = 'scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p'   # = render.mjs
X264 = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-profile:v', 'high', '-tune', 'film', '-color_range', 'tv',
        '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart']   # = render.mjs

C = json.load(open(os.path.join(HERE, 'cues.json'), encoding='utf-8'))
T, nframes = C['T'], C['frames']
# (name, start, end, shutter angle in degrees, Gaussian σ as a fraction of the shutter window or None for a box average,
#  trail desaturation at full angular speed (0 = none))
WINDOWS = [('spin', *T['t_spin'], 60, 0.3, 0.7), ('flip', *T['t_flip'], 180, None, 0), ('yank', T['t_bounce'][0] - 0.05, T['bounce_lands'][0], 180, None, 0)]
DESAT_SPEED = (25.0, 60.0)       # °/frame: no desaturation at or below the first, full (×0.7) at or above the second
DESAT_SPREAD = (3.0, 21.0)       # per-pixel weighted RGB spread over the shutter (code values): static → moving trail
def in_out_cubic(x): return 4 * x ** 3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2      # = kit.js E.inOutCubic (main.js spin)
def spin_speed(f):               # °/frame of the spin at frame f (main.js: rz = 360 · inOutCubic(seg(t, t_spin)))
    a, b = T['t_spin']; rz = lambda t: 360 * in_out_cubic(min(1.0, max(0.0, (t - a) / (b - a)))); t, h = f / FPS, 1e-3
    return abs(rz(t + h) - rz(t - h)) / (2 * h) / FPS
work = os.path.join(EP, '_work', 'shutter'); subs = os.path.join(work, 'subs'); avg = os.path.join(work, 'avg')
for d in (subs, avg): shutil.rmtree(d, ignore_errors=True); os.makedirs(d)

frames = sorted({f for _, a, b, *_ in WINDOWS for f in range(nframes) if f / FPS + 1 / 120 > a and f / FPS - 1 / 120 < b})
WIN = {f: next(w for w in WINDOWS if f / FPS + 1 / 120 > w[1] and f / FPS - 1 / 120 < w[2]) for f in frames}
U = [(j + 0.5) / N - 0.5 for j in range(N)]                       # sub-frame offsets in units of the shutter window
def weights(sig):
    w = np.ones(N) if sig is None else np.exp(-0.5 * (np.array(U) / sig) ** 2)
    return w / w.sum()
times = [[f'f{f:04d}_{j:02d}', round(f / FPS + U[j] * (WIN[f][3] / 360) / FPS, 6)] for f in frames for j in range(N)]
json.dump(times, open(os.path.join(work, 'times.json'), 'w'))
desc = ', '.join(f'{n} {a:.3f}–{b:.3f} {ang}° ' + (f'gauss σ{sg}' if sg else 'box') + (f' trail desat ×{ds}' if ds else '')
                 for n, a, b, ang, sg, ds in WINDOWS)
print(f'shutter: {len(frames)} frames × {N} sub-frames ({frames[0]}…{frames[-1]}): {desc}')
subprocess.run(['node', os.path.join(HERE, 'shutter.mjs'), os.path.relpath(os.path.join(HERE, 'index.html'), TASH),
                os.path.join(work, 'times.json'), subs], check=True, cwd=TASH)

patch = {}
LUMA = np.array([0.2126, 0.7152, 0.0722])
for f in frames:
    acc = np.zeros((H, W, 3), np.float64); acc2 = np.zeros((H, W, 3), np.float64)
    for j, wj in enumerate(weights(WIN[f][4])):
        x = np.asarray(Image.open(os.path.join(subs, f'f{f:04d}_{j:02d}.png')).convert('RGB'), np.float64)
        acc += wj * x; acc2 += wj * x * x
    if WIN[f][5] and WIN[f][0] == 'spin':
        sp = spin_speed(f); k = min(1.0, max(0.0, (sp - DESAT_SPEED[0]) / (DESAT_SPEED[1] - DESAT_SPEED[0])))
        if k > 0:   # pull the motion trails toward their luma (no multicolour arcs); static pixels are left alone
            spread = np.sqrt(np.maximum(acc2 - acc * acc, 0)).mean(-1, keepdims=True)
            m = np.clip((spread - DESAT_SPREAD[0]) / (DESAT_SPREAD[1] - DESAT_SPREAD[0]), 0, 1)
            acc += WIN[f][5] * k * m * ((acc @ LUMA)[..., None] - acc)
            print(f'shutter: f{f} spin {sp:.1f}°/frame, trail desaturation ×{WIN[f][5] * k:.2f}')
    p = os.path.join(avg, f'f{f:04d}.png')
    im = Image.fromarray(np.clip(np.round(acc), 0, 255).astype(np.uint8)); im.save(p)
    # through JPEG q96 4:2:0 like the renderer's own frames (Chromium CDP JPEG), so dark chroma matches the neighbours
    jp = os.path.join(work, 'tmp.jpg'); im.save(jp, quality=96, subsampling=2)
    yuv = subprocess.run(['ffmpeg', '-v', 'error', '-i', jp, '-vf', VF, '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-'], check=True, capture_output=True).stdout
    assert len(yuv) == FRAME_BYTES, (f, len(yuv))
    patch[f] = yuv
shutil.rmtree(subs); os.remove(os.path.join(work, 'tmp.jpg'))

src, dst = os.path.join(EP, '_work', 'picture_raw.mp4'), os.path.join(EP, '_work', 'picture.mp4')
dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-'], stdout=subprocess.PIPE)
enc = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-s', f'{W}x{H}', '-framerate', str(FPS),
                        '-i', '-', *X264, dst], stdin=subprocess.PIPE)
n = 0
while True:
    buf = dec.stdout.read(FRAME_BYTES)
    if not buf: break
    assert len(buf) == FRAME_BYTES
    enc.stdin.write(patch.get(n, buf)); n += 1
enc.stdin.close(); enc.wait(); dec.wait()
assert n == nframes, (n, nframes)
assert enc.returncode == 0 and dec.returncode == 0
print(f'shutter: wrote {dst} ({n} frames, {len(patch)} with shutter blur); averaged frames kept in {avg}')
