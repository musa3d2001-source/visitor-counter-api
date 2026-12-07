"""
POV EP2 — shutter motion blur for the transition gag (spin, flip, the yank up), by sub-frame accumulation (Craft
Addendum §3.4 grammar 3, applied to the fastest moves of the film: they ran up to ~55°/frame and strobed).

  _work/picture_raw.mp4  (the normal render.mjs output)
    → for every frame whose 180° shutter window [t − 1/120, t + 1/120] touches a window below, capture N sub-frames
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
W, H, FPS, N = 1080, 1920, 30, 32          # 32 sub-frames: smooth at the spin peak (~55°/frame)
FRAME_BYTES = W * H * 3 // 2
VF = 'scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p'   # = render.mjs
X264 = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-profile:v', 'high', '-tune', 'film', '-color_range', 'tv',
        '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart']   # = render.mjs

C = json.load(open(os.path.join(HERE, 'cues.json'), encoding='utf-8'))
T, nframes = C['T'], C['frames']
WINDOWS = [('spin', *T['t_spin']), ('flip', *T['t_flip']), ('yank', T['t_bounce'][0] - 0.05, T['bounce_lands'][0])]
work = os.path.join(EP, '_work', 'shutter'); subs = os.path.join(work, 'subs'); avg = os.path.join(work, 'avg')
for d in (subs, avg): shutil.rmtree(d, ignore_errors=True); os.makedirs(d)

frames = sorted({f for _, a, b in WINDOWS for f in range(nframes) if f / FPS + 1 / 120 > a and f / FPS - 1 / 120 < b})
times = [[f'f{f:04d}_{j:02d}', round(f / FPS + ((j + 0.5) / N - 0.5) / 60, 6)] for f in frames for j in range(N)]
json.dump(times, open(os.path.join(work, 'times.json'), 'w'))
print(f'shutter: {len(frames)} frames × {N} sub-frames ({frames[0]}…{frames[-1]}): {", ".join(f"{n} {a:.3f}–{b:.3f}" for n, a, b in WINDOWS)}')
subprocess.run(['node', os.path.join(HERE, 'shutter.mjs'), os.path.relpath(os.path.join(HERE, 'index.html'), TASH),
                os.path.join(work, 'times.json'), subs], check=True, cwd=TASH)

patch = {}
for f in frames:
    acc = np.zeros((H, W, 3), np.float64)
    for j in range(N):
        acc += np.asarray(Image.open(os.path.join(subs, f'f{f:04d}_{j:02d}.png')).convert('RGB'), np.float64)
    p = os.path.join(avg, f'f{f:04d}.png')
    im = Image.fromarray(np.clip(np.round(acc / N), 0, 255).astype(np.uint8)); im.save(p)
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
