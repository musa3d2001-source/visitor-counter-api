// POV EP1: PRODUCT. «POV: إنت منتج… وصاحبك قرّر يصوّرك بروحه»
// The LAYL bottle (TASH's own fictional brand) on a messy bed, shot by a cheap phone camera (flash, thumb, tilt,
// portrait-mode fail) → a sad 3-like post → the TASH dots wipe → the real LAYL studio look → a wink → end card.
// The page is a pure function of t. Timing: ./cues.json (shared with ../audio.py).  Debug: ?t=3.2  ?noeyes
import * as THREE from 'three';
import { boot, clamp, lerp, E, spring, grain, css } from '/_system/motion/kit.js';
import { makeEyes, exprAt, lookAt, pose, blinkShape, makeCaption, povFonts, makeDotsWipe, makeEndcard, WIPE, EC } from '/18-pov-series/common/index.js';
import { makeStudio, makeBottle, makeFloor, makeBackdrop, makeParticles, makePost, DIM } from './layl-scene.js';
import { makeBed, sheetH } from './bed.js';
import { makeOutput } from './post.js';
import { thickGlass, contactShadowTexture } from './glass.js';
import { wordmarkSVG } from '/_system/brand/logo.mjs';

const CUES = await (await fetch(new URL('./cues.json', import.meta.url))).json();
const B = CUES.beats;
const W = 1080, H = 1920, FPS = CUES.fps, DURATION = CUES.duration;
const q = new URLSearchParams(location.search);
// poster mode (?poster&pt=2.3): the cover. Every t shows the moment pt, with a larger hook box (same copy), the bottom camera
// controls hidden and a small طشّ wordmark in their place. Key content stays inside the 3:4 grid crop (y 240..1680).
const POSTER = q.has('poster'), P_T = q.has('pt') ? +q.get('pt') : 1.8;
const NS = 'http://www.w3.org/2000/svg';
const T_WIPE = B.wipe, T_END = B.end, T_SHOWB = T_WIPE + WIPE.cut;
// the kit end card is entered END_SKIP s in, so its first frame already shows the typing dots (no bare-ink frame) and the
// wordmark snaps sooner; audio.py trims the sonic logo by the same amount
const END_SKIP = CUES.end_skip ?? 0, T_EC0 = T_END - END_SKIP;
// the sad close-up: a scale cut onto the bottle's face inside the post at the tear (face → G, zoom Z), a slow creep, and a
// 2-frame freeze punch on the record scratch (×1.045 + desaturate), then held (×1.03, desaturated) under the turn
const CUT = { z: 2.0, gx: 540, gy: 1030, creep: 0.035, punch: 1.045, hold: 1.03 };
// the typing bubble of the dots wipe = the bottle's own speech bubble, up-left of its face (the tail points down-right at it)
const BUBBLE = { cx: 240, cy: 700 };
// end-card hero size: «ارحم منتجك.» is short, so it lands big on one line (≤ 900 px wide)
const HERO_PX = 136;

// ------------------------------------------------------------------------------------------ fonts
const fontsReady = (async () => {
  await povFonts();
  await Promise.all(['300 120px Alexandria', '300 60px Archivo', '400 60px Archivo', '600 26px "JetBrains Mono"', '600 40px "IBM Plex Sans Arabic"', '500 26px "IBM Plex Sans Arabic"']
    .map(f => document.fonts.load(f, 'ليل LAYL 1x ٣ لايكات')));
  await document.fonts.ready;
})();
await fontsReady;

// ------------------------------------------------------------------------------------------ DOM
const stage = document.getElementById('stage'), feed = document.getElementById('feed'), post = document.getElementById('post');
const card = document.getElementById('card'), photo = document.getElementById('photo'), cam = document.getElementById('cam'), flashEl = document.getElementById('flash');

// ------------------------------------------------------------------------------------------ 3D
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.domElement.id = 'gl'; cam.appendChild(renderer.domElement);

const scene = new THREE.Scene(); scene.background = new THREE.Color(0, 0, 0);
const camera = new THREE.PerspectiveCamera(60, W / H, 0.05, 60);

const bottle = makeBottle(); scene.add(bottle.group);
const TG = thickGlass(bottle.mats.glass);   // phone shots only: real thick-glass walls, heavy base, rim (see glass.js)
bottle.group.traverse(o => { if (o.isMesh && ['glass', 'liquid', 'cap', 'nozzleRing'].includes(o.name)) o.castShadow = true; });
const FRONT_Z = DIM.depth / 2 + DIM.bevel;
const BASE_HW = DIM.body.a + DIM.bevel;                    // half-width of the base (the lean pivots on its edge)

// blown flash highlight on the glass shoulder (additive decal, phone look only)
const hotTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.22, 'rgba(255,255,255,.95)'); g.addColorStop(0.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
})();
const hotMat = new THREE.MeshBasicMaterial({ map: hotTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
const hotspot = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.26), hotMat);
hotspot.position.set(-0.16, 1.3, FRONT_Z + 0.004); hotspot.rotation.z = 0.35; bottle.group.add(hotspot);
const hotspot2 = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.42), hotMat);
hotspot2.position.set(0.33, 0.62, FRONT_Z + 0.004); bottle.group.add(hotspot2);

const bed = makeBed(); scene.add(bed.group);
// soft contact shadow under the bottle's base (a dark decal on the sheet's dent; the sheet is flat there at y −0.02): a dense
// core at the foot + a wide penumbra. Blended but kept in the OPAQUE list (transparent: false + custom blending), so the
// transmission pass sees it too: through the heavy glass base the sheet reads shadowed, as it is under a real bottle.
const aoMat = new THREE.MeshBasicMaterial({ map: contactShadowTexture(), color: 0x000000, transparent: false, opacity: 0.9, depthWrite: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  polygonOffset: true, polygonOffsetFactor: -2 });
const ao = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), aoMat); ao.rotation.x = -Math.PI / 2; ao.position.set(0, -0.017, 0); ao.renderOrder = 1; scene.add(ao);
const floor = makeFloor(W, H); scene.add(floor);
const backdrop = makeBackdrop(); scene.add(backdrop);
const studio = makeStudio(renderer);
// an extra env "strip": the phone flash, a small square at the camera's direction (glints on the bevels)
{
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide, map: studio.soft }));
  fm.userData.home = { pos: [0.1, 1.9, 3.8], look: [0, 0.8, 0] }; studio.env.add(fm); studio.strips.flash = fm;
  // the room's walls: a grey sphere around the env centre (three's PMREM background box assumes the origin, so we draw our own)
  const rb = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 16), new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.BackSide }));
  rb.userData.home = { pos: [0, 0.8, 0], look: [0, 0.8, -1] }; studio.env.add(rb); studio.strips.roomBg = rb;
}

// lights: LAYL studio key/rim (after) + room hemi/dir + phone flash (before)
const key = new THREE.SpotLight(0xffd2a0, 0, 12, 0.55, 0.8, 1.5); key.position.set(-2.4, 3.0, 2.6); key.target.position.set(0, 0.9, 0);
const rim = new THREE.DirectionalLight(0xbcd4ff, 0); rim.position.set(2.5, 2.2, -2.5); rim.target.position.set(0, 0.8, 0);
const hemi = new THREE.HemisphereLight(0xdfe8ff, 0x8a7d70, 0);
const room = new THREE.DirectionalLight(0xe6eeff, 0); room.position.set(-1.6, 4.5, 1.4); room.target.position.set(0, 0.5, -0.3);
room.castShadow = true; room.shadow.mapSize.set(2048, 2048); room.shadow.radius = 7; room.shadow.bias = -0.0006;
Object.assign(room.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 12 }); room.shadow.camera.updateProjectionMatrix();
const flashL = new THREE.SpotLight(0xf4f8ff, 0, 0, 0.75, 0.15, 2); flashL.castShadow = true;
flashL.shadow.mapSize.set(2048, 2048); flashL.shadow.radius = 1.2; flashL.shadow.bias = -0.0004; flashL.shadow.camera.near = 0.3; flashL.shadow.camera.far = 14;
scene.add(key, key.target, rim, rim.target, hemi, room, room.target, flashL, flashL.target);

// particles (after): gold dust + atomiser mist, drawn after DOF
const fx = new THREE.Scene();
const dustNear = makeParticles({ count: 420, kind: 0, seed: 11, color: '#f3c46a', size: 0.010, opacity: 0.9, box: [-1.6, 1.6, -0.1, 2.6, -1.6, 2.2] });
const dustFar = makeParticles({ count: 260, kind: 0, seed: 23, color: '#d99a3c', size: 0.012, opacity: 0.6, box: [-3.5, 3.5, -0.1, 3.0, -4.0, -1.0] });
const mistDrops = makeParticles({ count: 5200, kind: 1, seed: 31, color: '#ffe2b0', size: 0.0032, opacity: 0.55 });
const mistCloud = makeParticles({ count: 900, kind: 2, seed: 37, color: '#c98a45', size: 0.06, opacity: 0.018 });
fx.add(dustFar, dustNear, mistCloud, mistDrops);
const PARTS = [dustNear, dustFar, mistDrops, mistCloud];

const post3d = makePost(renderer, W, H);
const output = makeOutput(W, H);

// ------------------------------------------------------------------------------------------ helpers
const imp = (t, t0, amp, per = 0.34, dec = 0.13) => { const d = t - t0; return d >= 0 && d < 0.9 ? amp * Math.sin(2 * Math.PI * d / per) * Math.exp(-d / dec) : 0; };
const sp = (t, t0, dur = 0.6, o = {}) => (t <= t0 ? 0 : spring(clamp((t - t0) / dur), { freq: 2.0, damp: 7, ...o }));
const V3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const shake = (t, f, ph) => Math.sin(t * f * 6.283 + ph) * 0.6 + Math.sin(t * f * 2.71 * 6.283 + ph * 1.7) * 0.3 + Math.sin(t * f * 5.13 * 6.283 + ph * 2.3) * 0.1;
const cruise = k => k * (0.82 + 0.18 * k * k);
const _v = new THREE.Vector3();
function proj(x, y, z, obj = bottle.group) { _v.set(x, y, z); obj.localToWorld(_v); _v.project(camera); return [(_v.x + 1) / 2 * W, (1 - _v.y) / 2 * H]; }

const WARM = [1.0, 0.78, 0.52], COOL = [0.72, 0.84, 1.0], NEUTRAL = [1, 0.95, 0.88], AMBER = [1.0, 0.55, 0.16], COLDW = [0.86, 0.92, 1.0];
const STUDIO = { keyL: [...WARM, 2.6], keyR: [...NEUTRAL, 1.0], sideL: [...WARM, 1.8], sideR: [...COOL, 2.0], rimL: [...WARM, 1.0], rimR: [...COOL, 1.4],
  top: [...NEUTRAL, 1.1], fill: [...WARM, 1.2], back: [...AMBER, 1.4], frontL: [...NEUTRAL, 0], frontR: [...NEUTRAL, 0] };
const HERO = { ...STUDIO, frontL: [...NEUTRAL, 4.0], frontR: [...NEUTRAL, 2.6], pos: { frontL: [-0.60, 1.0, 4.6], frontR: [-0.10, 1.0, 4.6] } };
const ORBIT = { ...STUDIO, frontL: [...NEUTRAL, 6], frontR: [...NEUTRAL, 4] };
const ROOM = { roomBg: [0.30, 0.32, 0.36, 1], top: [...COLDW, 2.2], keyL: [...COLDW, 0.5], keyR: [...COLDW, 0.35], sideL: [...COLDW, 0.5], sideR: [...NEUTRAL, 0.35], fill: [...NEUTRAL, 0.35], back: [...COLDW, 0.5], rimL: [...COLDW, 0.3], rimR: [...COLDW, 0.3] };
const FLASHENV = { flash: [1, 1, 1, 22], top: [...COLDW, 0.35], back: [...COLDW, 0.12], fill: [...NEUTRAL, 0.1] };

// ------------------------------------------------------------------------------------------ the phone (before) spec
// digital zoom steps (label 2x / 3x / 4x): framing 1.06 / 1.13 / 1.4 (the 4x step is an obvious crop), pixel size 3 / 5 / 7 px.
// The crop drifts down-left toward the "subject" the phone wrongly picks: the sock ends up big in the lower-left third.
const ZOOMS = [[B.zoom1, 1.06, 3], [B.zoom2, 1.13, 5], [B.zoom3, 1.4, 7]], ZMAX = 1.4;
const Z_TARGET = [-0.42, 0.82, 0.0];
function phoneSpec(t) {
  const s = { mode: 'phone' };
  // handheld camera + auto-exposure hunting + dutch tilt + digital zoom
  const hx = shake(t, 0.55, 1.1) * 0.014, hy = shake(t, 0.47, 2.3) * 0.011, hr = shake(t, 0.38, 0.7) * 0.007;
  const tilt = 0.27 * E.outBack(clamp((t - B.tilt) / 0.22), 1.8);
  let zoom = 1, pixel = 1;
  for (const [tz, z, px] of ZOOMS) { const k = E.outCubic(clamp((t - tz) / 0.06)); if (k > 0) { zoom = lerp(zoom, z, k); pixel = lerp(pixel, px, k); } }
  const base = { pos: [0.06, 1.42, 4.0], target: [0.0, 0.93, 0.0] };
  const zk = (zoom - 1) / (ZMAX - 1);
  s.cam = { pos: [base.pos[0] + hx, base.pos[1] + hy, base.pos[2]], target: V3(base.target, Z_TARGET, zk), fov: 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(64) / 2) / zoom) * 180 / Math.PI, roll: hr + tilt };
  s.pixel = pixel;
  // flash: pre-flash (metering) glow, 3 white frames, then the harsh flash look for the rest of the "before"
  const preF = clamp((t - (B.flash - 0.3)) / 0.06) * (t < B.flash ? 1 : 0);
  const fk = t >= B.flash + 0.1 ? 1 : 0;   // the photo look (after the white frames; the white veil decays over it, see flashVeil)
  s.fk = fk;
  // auto exposure: hunts at the start, re-meters after the flash and after the tilt
  const ae = 1 + 0.42 * Math.exp(-t / 0.32) * Math.cos(t * 2 * Math.PI / 0.62) - 0.12 * preF;
  const ae2 = 1 + 0.25 * Math.exp(-Math.max(0, t - B.flash - 0.1) / 0.18) * (t > B.flash + 0.1 ? 1 : 0);
  s.exposure = fk ? 1.0 * ae2 : 0.92 * ae;
  s.env = fk ? FLASHENV : ROOM; s.envKey = fk ? 'flash' : 'room';
  s.hemi = fk ? 0.03 : 0.95; s.room = fk ? 0 : 1.5; s.flashI = fk ? 30 : 4 * preF;
  s.wb = fk ? [0.9, 0.97, 1.12] : [0.84, 0.95, 1.16];
  s.clip = fk ? 0.75 : 0.3; s.contrast = fk ? 1.22 : 0.9; s.sat = fk ? 0.92 : 0.82; s.lift = fk ? -0.02 : 0.035; s.vig = fk ? 1.0 : 0.45;
  s.noise = fk ? 0.045 : 0.06; s.hot = fk ? 1 : 0.25 * preF;
  s.glow = fk ? 0.62 : 0.55;
  s.portrait = E.outCubic(clamp((t - B.portrait) / 0.14));

  // the bottle acts (pivot = base): slouch → proud; recoil from the flash; lean to peek past the thumb
  let sy = 1, sx = 1, rz = 0, rx = 0, px = 0;
  const wake = sp(t, B.proud, 0.7, { freq: 1.8, damp: 6 });
  sy = lerp(0.95, 1.0, wake); sx = lerp(1.03, 1.0, wake); rz = lerp(0.05, 0, wake);
  const sq = imp(t, B.proud, -0.07) + imp(t, B.pain, 0.11, 0.4, 0.16) + imp(t, B.red, -0.06) + imp(t, B.thumbHit, -0.07) + imp(t, B.peek, 0.05)
    + imp(t, B.lookCap, 0.04) + imp(t, B.deadpan, 0.03) + imp(t, B.flashArm, 0.03);
  sy *= 1 - sq; sx *= 1 + sq * 0.55;
  const recoil = (t >= B.pain ? 1 : 0) * (1 - sp(t, B.pain + 0.25, 0.9, { freq: 1.4, damp: 5 }));
  rx = -0.13 * E.outCubic(clamp((t - B.pain) / 0.06)) * recoil;
  const lean = sp(t, B.peek, 0.55, { freq: 1.6, damp: 5.5 }) * (1 - sp(t, B.thumbOut + 0.05, 0.6, { freq: 1.5, damp: 6 }));
  rz += -0.34 * lean; px = 0.03 * lean;
  const dodge = clamp((t - B.thumbHit) / 0.08) * (1 - clamp((t - B.peek) / 0.1));   // flinch right as the thumb lands
  rz += -0.05 * dodge;
  // tip about the base EDGE on the side it leans to (not the base centre), so no corner sinks into the sheet
  const pivX = (rz < 0 ? 1 : -1) * BASE_HW * sx;
  const py = -pivX * Math.sin(rz);
  px += pivX * (1 - Math.cos(rz));
  s.bottle = { sx, sy, rz, rx, px, py, lean };
  s.key = Math.round(t * FPS);
  return s;
}

// ------------------------------------------------------------------------------------------ the studio (after) spec (LAYL look)
function studioSpec(t) {
  const s = { mode: 'studio', key: 0, rim: 0, glow: 0.85, glowY: 2, floor: true, refl: 0.55, pool: 1, backdrop: 1, dust: 1, mist: 0, sim: 0, refr: 0.35,
    focus: 5, aperture: 10, capPress: 0, bloom: 0.07, exposure: 1.0 };
  s.sim = Math.max(0, t - B.spray) * 0.3;
  if (t < B.cutHero) {
    const k = clamp((t - B.drop) / (B.cutHero - B.drop));
    const a = lerp(-0.6, -0.16, cruise(k)), r = lerp(4.9, 4.45, k);
    s.cam = { pos: [r * Math.sin(a), 1.32, r * Math.cos(a)], target: [0, 1.0, 0], fov: 36, shiftY: 0.05 };
    s.env = ORBIT; s.envKey = 'orbit'; s.key = 1.0; s.rim = 1.0; s.glow = 0.85; s.dust = 1; s.focus = r; s.aperture = 12;
    s.mist = t >= B.spray - 0.02 ? 1 : 0;
    const press = clamp((t - (B.spray - 0.10)) / 0.10), rel = clamp((t - (B.spray + 0.55)) / 0.3);
    s.capPress = E.outCubic(press) * (1 - E.inOutSine(rel));
  } else {
    const kk = clamp((t - B.cutHero) / (T_END - B.cutHero));
    const a = lerp(0.085, 0.05, kk), r = lerp(5.5, 4.75, E.outQuad(kk));
    s.cam = { pos: [r * Math.sin(a), 0.42, r * Math.cos(a)], target: [0, 0.42, 0], fov: 40, shiftY: 0.36 };
    s.env = HERO; s.envKey = 'hero'; s.key = 1.1; s.rim = 1.1; s.glow = 0.9; s.dust = 0.7; s.focus = r; s.aperture = 6; s.refl = 0.6;
    s.mist = 0.55 * (1 - clamp((t - B.cutHero) / 1.2));
  }
  s.key2 = Math.round(t * FPS);
  return s;
}

// ------------------------------------------------------------------------------------------ render one GL frame
function applyCamera(c) {
  camera.fov = c.fov; camera.position.set(...c.pos); camera.up.set(0, 1, 0); camera.lookAt(...c.target);
  if (c.roll) camera.rotateZ(c.roll);
  camera.updateProjectionMatrix();
  if (c.shiftY) { camera.projectionMatrix.elements[9] = c.shiftY; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); }
  camera.updateMatrixWorld();
}

let lastKey = null;
function renderGL(t, s, glKey, frameNo) {
  applyCamera(s.cam);
  const phone = s.mode === 'phone';
  bed.group.visible = phone; floor.visible = !phone; backdrop.visible = !phone;
  scene.environment = studio.build(s.env, s.envKey); scene.environmentIntensity = 1.0;
  for (const m of [bed.mats.sheet, bed.mats.pillow]) m.envMapIntensity = phone && s.fk ? 0.12 : 0.6;
  bottle.mats.brass.envMapIntensity = phone && !s.fk ? 3.2 : 1.25;
  // bottle pose (phone) or still (studio)
  const bp = phone ? s.bottle : { sx: 1, sy: 1, rz: 0, rx: 0, px: 0, py: 0, lean: 0 };
  bottle.group.scale.set(bp.sx, bp.sy, bp.sx); bottle.group.rotation.set(bp.rx, 0, bp.rz); bottle.group.position.set(bp.px, bp.py, 0);
  // contact shadow on the sheet: under the whole base, slides to the pivot edge and narrows while it tips
  ao.visible = phone;
  if (phone) { const k = clamp(Math.abs(bp.rz) / 0.34); ao.position.x = Math.sign(-bp.rz || 1) * k * BASE_HW * 0.62; ao.scale.set(lerp(1, 0.42, k), 1, lerp(1, 0.8, k)); aoMat.opacity = lerp(0.9, 0.94, k); }
  bottle.group.updateMatrixWorld(true);
  TG.uTG.value = phone ? 1 : 0; TG.uTGFlash.value = phone && s.fk ? 1 : 0;   // thick glass: phone shots only (the studio glass is the reference)
  bottle.liqUniforms.uGlow.value = s.glow; bottle.liqUniforms.uGlowY.value = phone ? 2 : (s.glowY ?? 2);
  bottle.liqUniforms.uRefr.value = phone ? 0.3 : s.refr; bottle.liqUniforms.uStripX.value = 9; bottle.liqUniforms.uStripI.value = 0;
  bottle.cap.position.y = DIM.plateau - 0.004 - (phone ? 0 : s.capPress) * 0.014;
  hotMat.opacity = phone ? s.hot : 0; hotspot.visible = hotspot2.visible = phone && s.hot > 0.001;
  if (phone) {
    key.intensity = 0; rim.intensity = 0;
    hemi.intensity = s.hemi; room.intensity = s.room; room.castShadow = s.room > 0;
    // the flash sits a little left of and above the lens (cheap phone), aimed at the bottle → hard shadow on the pillow
    const cp = camera.position, right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    flashL.position.copy(cp).addScaledVector(right, -0.42).addScaledVector(up, 0.22);
    flashL.target.position.set(0, 0.8, 0); flashL.target.updateMatrixWorld();
    flashL.intensity = s.flashI; flashL.visible = s.flashI > 0; flashL.castShadow = s.flashI > 1;
    renderer.toneMappingExposure = 1;
  } else {
    hemi.intensity = 0; room.intensity = 0; room.castShadow = false; flashL.visible = false; flashL.intensity = 0;
    key.intensity = s.key * 38; rim.intensity = s.rim * 2.2;
    floor.material.uniforms.uRefl.value = s.refl; floor.material.uniforms.uPool.value = s.pool;
    backdrop.material.uniforms.uAmt.value = s.backdrop;
  }
  // particles
  const nozzle = bottle.nozzleWorld();
  for (const p of PARTS) {
    const u = p.material.uniforms;
    u.uTime.value = t; u.uFocus.value = s.focus ?? 3; u.uAperture.value = s.aperture ?? 0; u.uPx.value = H / (2 * Math.tan(THREE.MathUtils.degToRad(s.cam.fov) / 2));
    u.tDepth.value = post3d.rtMain.depthTexture; u.uNear.value = camera.near; u.uFar.value = camera.far;
    u.uSim.value = s.sim || 0; u.uOrigin.value.copy(nozzle).add(new THREE.Vector3(-0.012, 0, 0));
    u.uDirMist.value.set(-1, 0.16, 0.12).normalize(); u.uLightDir.value.set(-0.45, 0.25, -1).normalize();
  }
  const dust = phone ? 0 : s.dust, mist = phone ? 0 : s.mist;
  dustNear.visible = dustFar.visible = dust > 0; dustNear.material.uniforms.uOpacity.value = 0.9 * dust; dustFar.material.uniforms.uOpacity.value = 0.6 * dust;
  mistDrops.visible = mist > 0; mistCloud.visible = mist > 0;
  mistDrops.material.uniforms.uOpacity.value = 0.7 * mist; mistCloud.material.uniforms.uOpacity.value = 0.024 * mist;

  if (glKey !== lastKey) {
    renderer.setRenderTarget(post3d.rtMain); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, camera);
    let target;
    if (!phone && s.aperture > 0) target = post3d.dof.run(renderer, post3d.rtMain, camera, s.focus, s.aperture);
    else target = post3d.dof.copy(renderer, post3d.rtMain);
    if (!phone) { renderer.setRenderTarget(target); renderer.autoClear = false; renderer.render(fx, camera); renderer.autoClear = true; }
    if (!phone && s.bloom > 0) { post3d.bloom.strength = s.bloom; post3d.bloom.render(renderer, null, target, 0, false); }
    const U = { uExposure: s.exposure, uFrame: frameNo, uStudio: phone ? 0 : 1, uVig: phone ? s.vig : 1 };
    if (phone) {
      Object.assign(U, { uWB: s.wb, uSat: s.sat, uContrast: s.contrast, uLift: s.lift, uNoise: s.noise, uPixel: s.pixel, uPortrait: s.portrait, uFlash: 0, uClip: s.clip });
      if (s.portrait > 0) Object.assign(U, portraitMask());
    } else Object.assign(U, { uWB: [1, 1, 1], uPixel: 1, uPortrait: 0, uFlash: 0 });
    output.render(renderer, target, U);
    renderer.setRenderTarget(null);
    lastKey = glKey;
  }
}

/** A point on the sheet next to the sock's centre line (the tube is lifted by sheetH + 0.05), projected to stage px. */
function sockPt(x, z) { return proj(x, sheetH(x, z) + 0.06, z, bed.group); }
/** The sock's projected bounding box (AF box + sharp mask), tube width included. */
function sockBox() {
  const P = [];
  for (let i = 0; i <= 20; i++) {
    const u = i / 20, p = bed.sockPath.getPointAt(u), tg = bed.sockPath.getTangentAt(u), r = bed.sockR * 1.15;
    P.push(sockPt(p.x - tg.z * r, p.z + tg.x * r), sockPt(p.x + tg.z * r, p.z - tg.x * r));
  }
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { c: [(x0 + x1) / 2, (y0 + y1) / 2], w: x1 - x0, h: y1 - y0 };
}

/** The WRONG subject mask for the portrait-mode fail: the bottle body below the shoulder (the cap gets blurred) + the sock. */
function portraitMask() {
  const c = proj(0, 0.5, FRONT_Z), ax = proj(0.62, 0.5, FRONT_Z), ay = proj(0, 1.28, FRONT_Z);
  const rx = Math.hypot(ax[0] - c[0], ax[1] - c[1]), ry = Math.hypot(ay[0] - c[0], ay[1] - c[1]), rot = Math.atan2(ax[1] - c[1], ax[0] - c[0]);
  const l = proj(-0.6, 1.02, FRONT_Z), r = proj(0.6, 1.02, FRONT_Z);
  const ang = Math.atan2(r[1] - l[1], r[0] - l[0]);
  const sk = sockBox();                                       // the whole sock (tube radius included) stays sharp
  const sc = sk.c, srx = sk.w / 2 * 1.08 + 30, sry = sk.h / 2 * 1.25 + 36, srot = 0;
  return { uMaskA: [c[0], c[1], rx, ry], uMaskARot: rot, uCapCut: [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2, -ang],
    uMaskB: [sc[0], sc[1], srx, sry], uMaskBRot: srot };
}

// ------------------------------------------------------------------------------------------ eyes (2D, locked to the glass)
const EYE_PX = 200, EYE_W = 0.36;                           // eye height: 200 svg px = 0.34 world units
const EYE_ANCHOR = [0, 0.6, FRONT_Z + 0.002];
const eyesSvg = document.createElementNS(NS, 'svg');
eyesSvg.setAttribute('width', W); eyesSvg.setAttribute('height', H); eyesSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
css(eyesSvg, { position: 'absolute', left: '0', top: '0', overflow: 'visible', pointerEvents: 'none' });
const eyesWrap = document.createElementNS(NS, 'g'); eyesSvg.appendChild(eyesWrap);
const eyes = makeEyes({ size: EYE_PX });
eyesWrap.appendChild(eyes.g);
// the sparkle star on the cap (the wink "ting"): one small four-point star
const star = document.createElementNS(NS, 'path');
star.setAttribute('d', 'M0,-1 C0.1,-0.18 0.18,-0.1 1,0 C0.18,0.1 0.1,0.18 0,1 C-0.1,0.18 -0.18,0.1 -1,0 C-0.18,-0.1 -0.1,-0.18 0,-1 Z');
star.setAttribute('fill', '#F5F5E9'); eyesSvg.appendChild(star);
cam.appendChild(eyesSvg);

function eyesMatrix() {
  const [ax, ay, az] = EYE_ANCHOR, e = 0.1;
  const p0 = proj(ax, ay, az), px = proj(ax + e, ay, az), py = proj(ax, ay - e, az);
  const k = EYE_W / EYE_PX;
  const a = (px[0] - p0[0]) / e * k, b = (px[1] - p0[1]) / e * k, c = (py[0] - p0[0]) / e * k, d = (py[1] - p0[1]) / e * k;
  return { m: `matrix(${a.toFixed(5)} ${b.toFixed(5)} ${c.toFixed(5)} ${d.toFixed(5)} ${p0[0].toFixed(2)} ${p0[1].toFixed(2)})`, p0, scale: Math.hypot(a, b) };
}

// custom poses
const mod = (name, f, extra = {}) => { const p = pose(name); p.L = { ...p.L, ...f.all, ...f.L }; p.R = { ...p.R, ...f.all, ...f.R }; Object.assign(p, extra); return p; };
const WORRIED = mod('neutral', { all: { browY: -0.3, browAngle: -0.34, browArch: 0.22, upper: 0.04 } }, { pop: 0.06, name: 'worried' });
const ANNOYED = mod('meh', { all: { browY: -0.34, browAngle: 0.14, browArch: 0.12, upper: 0.42, pupil: 0.9 } }, { pop: 0.1, name: 'annoyed' });
const DEADPAN = mod('meh', { all: { upper: 0.5, pupil: 0.86 }, L: { browY: -0.12, browAngle: -0.04, browArch: 0.06 }, R: { browY: 0.26, browAngle: 0.34, browArch: -0.02 } }, { pop: 0.05, name: 'deadpan' });
const HOPE = mod('sad', { all: { lookY: 0, browY: -0.22 } }, { pop: 0.04, name: 'hope' });
const PEEKUP = mod('shock', { all: { scale: 1.06, pupil: 0.6, browY: -0.4 } }, { pop: -0.12, name: 'peekup' });

const KEYS_B = [
  { t: 0, expr: 'sleepy' },
  { t: B.proud, expr: 'happy', dur: 0.14 },
  { t: B.flashArm + 0.04, expr: WORRIED, dur: 0.1, pop: 0.06 },
  { t: B.pain, expr: 'pain', dur: 0.06 },
  { t: B.red, expr: 'red', dur: 0.08 },
  { t: B.thumbHit, expr: 'shock', dur: 0.06 },
  { t: B.peek + 0.05, expr: ANNOYED, dur: 0.12, pop: 0.1 },
  { t: B.thumbOut + 0.1, expr: 'neutral', dur: 0.12 },
  { t: B.tilt + 0.06, expr: 'squint', dur: 0.1 },
  { t: B.lookCap, expr: PEEKUP, dur: 0.08, pop: -0.12 },
  { t: B.deadpan, expr: DEADPAN, dur: 0.1, pop: 0.05 },
  { t: B.sad, expr: 'sad', dur: 0.2 },
  { t: B.glance, expr: HOPE, dur: 0.1, pop: 0.04 },
];
const WINK_LOOK = [-0.12, -0.42];
const LOOK_B = [
  { t: 0, x: -0.2, y: 0.35 }, { t: 0.2, x: 0.35, y: 0.25, dur: 0.1 }, { t: B.proud, x: 0, y: 0, dur: 0.1 },
  { t: B.flashArm + 0.04, x: -0.75, y: -0.55, dur: 0.08 }, { t: B.red, x: 0, y: 0 },
  { t: B.thumbHit, x: -0.85, y: 0.15, dur: 0.06 }, { t: B.peek + 0.05, x: 0.1, y: -0.05 }, { t: B.thumbOut + 0.1, x: 0, y: 0 },
  { t: B.tilt + 0.06, x: 0.3, y: 0.1 }, { t: B.lookCap, x: -0.05, y: -1, dur: 0.08 }, { t: B.deadpan, x: 0, y: 0, dur: 0.1 },
  { t: B.sad, x: 0.05, y: 0.55, dur: 0.2 }, { t: B.glance, x: 0, y: -1, dur: 0.07 },
];
const KEYS_A = [{ t: B.eyesPop, expr: 'cool' }, { t: B.wink, expr: 'wink', dur: 0.07 }, { t: B.winkOpen, expr: 'cool', dur: 0.12 }];
// the wink is AT the viewer: the open eye's pupil sits centred and a touch up in the visible part of the eye
// (the wink pose pushes the lower lid up, so a (0,0) look reads as looking down)
const LOOK_A = [{ t: B.eyesPop, x: 0.35, y: -0.1 }, { t: B.eyesPop + 0.2, x: 0, y: 0, dur: 0.1 }, { t: B.wink - 0.03, x: WINK_LOOK[0], y: WINK_LOOK[1], dur: 0.06 },
  { t: B.winkOpen + 0.05, x: 0, y: 0, dur: 0.1 }];
// blinks: closed at frame 0 (asleep), and one slow unimpressed blink after the deadpan stare. Every blink stays at least
// 0.15 s clear of an expression key (KEYS_B): a blink on top of an expression crossfade breaks the lid shapes.
const BLINK_SLOW = { close: 0.09, hold: 0.05, open: 0.12 };
const BLINKS_B = [{ t: B.deadpan + 0.26, opts: BLINK_SLOW }];   // lands on the shutter (4.51) and is open again by the cut to the post (4.75)
function blinkB(t) {
  if (t < B.eyesOpen) return 1;
  let b = t < B.eyesOpen + 0.1 ? 1 - E.outQuad((t - B.eyesOpen) / 0.1) : 0;
  for (const k of BLINKS_B) b = Math.max(b, blinkShape(t - k.t, k.opts));
  return b;
}
{ // self-check: no blink window within 0.15 s of an expression key's crossfade
  for (const k of BLINKS_B) {
    const o = { close: 0.055, hold: 0.03, open: 0.115, ...(k.opts || {}) }, t1 = k.t + o.close + o.hold + o.open;
    for (const e of KEYS_B) { const e1 = e.t + (e.dur ?? 0.12); if (k.t < e1 + 0.15 && t1 > e.t - 0.15) console.warn(`blink at ${k.t} is within 0.15 s of the key at ${e.t}`); }
  }
}
/** Lids stay curved mid-blink: the kit's lid line blends the open arch (upperCurve) into the closed «‿» line (-0.3) linearly,
 *  so an arched lid goes straight (boxy) halfway. Here the visible arch E keeps the expression's own arch and bends to the
 *  closed line only late (kc³): an arched lid stays arched, a flat (deadpan) lid stays flat and never bulges open.
 *  The kit draws arch (1-kc)·upperCurve - 0.3·kc, so upperCurve = (E + 0.3·kc) / (1 - kc). Continuous at kc = 1. */
function curvedBlink(p, b) {
  if (b <= 0.001) return p;
  for (const S of [p.L, p.R]) {
    if (S.squeeze > 0.3) continue;
    const kc = Math.max(clamp(S.close), b);
    if (kc >= 0.995) continue;
    const E = lerp(S.upperCurve, -0.3, kc * kc * kc);
    S.upperCurve = Math.min(40, (E + 0.3 * kc) / (1 - kc));
  }
  return p;
}

// ------------------------------------------------------------------------------------------ the thumb (out of focus, over a third of the lens)
const thumbCv = document.createElement('canvas'); thumbCv.width = W; thumbCv.height = H;
(() => {
  const x = thumbCv.getContext('2d');
  x.save(); x.translate(-60, 2040); x.rotate(0.3);
  const L = 1560, R = 250;
  const g = x.createLinearGradient(-R, 0, R, 0);
  g.addColorStop(0, '#9E5A4C'); g.addColorStop(0.18, '#D08A78'); g.addColorStop(0.5, '#EDB3A0'); g.addColorStop(0.8, '#DE9A86'); g.addColorStop(1, '#B4695A');
  x.fillStyle = g;
  x.beginPath(); x.moveTo(-R, 0); x.lineTo(-R, -L + R); x.arc(0, -L + R, R, Math.PI, 0); x.lineTo(R, 0); x.closePath(); x.fill();
  // light bleeding through the fingertip edge (warm, translucent)
  const rg = x.createRadialGradient(0, -L + R * 0.9, R * 0.5, 0, -L + R, R * 1.05);
  rg.addColorStop(0, 'rgba(255,170,150,0)'); rg.addColorStop(0.85, 'rgba(255,150,125,.55)'); rg.addColorStop(1, 'rgba(255,140,120,0)');
  x.fillStyle = rg; x.beginPath(); x.arc(0, -L + R, R * 1.05, 0, Math.PI * 2); x.fill();
  // the nail (a hint): paler rounded plate near the tip, a soft gloss
  x.fillStyle = 'rgba(248,214,202,.9)'; x.beginPath(); x.ellipse(10, -L + R * 1.25, R * 0.56, R * 0.78, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = 'rgba(255,240,235,.55)'; x.beginPath(); x.ellipse(-50, -L + R * 1.05, R * 0.16, R * 0.38, 0.1, 0, Math.PI * 2); x.fill();
  // knuckle crease (very soft)
  x.strokeStyle = 'rgba(150,80,70,.35)'; x.lineWidth = 26; x.beginPath(); x.moveTo(-R * 0.8, -L * 0.42); x.quadraticCurveTo(0, -L * 0.45, R * 0.8, -L * 0.42); x.stroke();
  x.restore();
})();
css(thumbCv, { position: 'absolute', left: '0', top: '0', filter: 'blur(34px)', display: 'none', pointerEvents: 'none' });
cam.appendChild(thumbCv);

// ------------------------------------------------------------------------------------------ generic phone camera UI
const ui = document.createElementNS(NS, 'svg');
ui.setAttribute('width', W); ui.setAttribute('height', H); ui.setAttribute('viewBox', `0 0 ${W} ${H}`);
css(ui, { position: 'absolute', left: '0', top: '0', overflow: 'visible', pointerEvents: 'none', filter: 'drop-shadow(0 2px 6px rgba(0,0,0,.35))' });
const UI_Y = POSTER ? 612 : 548, PILL_Y = 1452, SHUT_Y = 1618;   // poster: the top row sits lower, clear of the bigger hook box
ui.innerHTML = `
  <g class="grid" stroke="#FFFFFF" stroke-opacity=".38" stroke-width="2">
    <line x1="360" y1="0" x2="360" y2="1920"/><line x1="720" y1="0" x2="720" y2="1920"/>
    <line x1="0" y1="640" x2="1080" y2="640"/><line x1="0" y1="1280" x2="1080" y2="1280"/></g>
  <g class="flashIcon" transform="translate(126 ${UI_Y})">
    <circle class="fbg" r="38" fill="none" stroke="#FFFFFF" stroke-width="4"/>
    <path class="bolt" d="M4,-24 L-14,4 L-2,4 L-6,24 L14,-6 L2,-6 Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>
    <g class="rays" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"></g></g>
  <g class="chev" transform="translate(540 ${UI_Y})"><path d="M-18,8 L0,-8 L18,8" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>
  <g class="pmode" transform="translate(540 ${UI_Y})" opacity="0">
    <rect x="-112" y="-26" width="224" height="52" rx="26" fill="#FFFFFF"/>
    <text x="0" y="9" text-anchor="middle" font-family="JetBrains Mono" font-weight="600" font-size="24" letter-spacing="4" fill="#0B0B0B">PORTRAIT</text></g>
  <g class="hd" transform="translate(954 ${UI_Y})"><rect x="-38" y="-24" width="76" height="48" rx="12" fill="none" stroke="#FFFFFF" stroke-width="4"/>
    <text x="0" y="9" text-anchor="middle" font-family="JetBrains Mono" font-weight="700" font-size="25" fill="#FFFFFF">HD</text></g>
  <g class="af" opacity="0" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round"><path class="afp"/></g>
  <g class="bot"${POSTER ? ' display="none"' : ''}>
  <g class="pill" transform="translate(540 ${PILL_Y})">
    <circle r="40" fill="#0B0B0B" fill-opacity=".45"/>
    <text class="zt" x="0" y="10" text-anchor="middle" font-family="JetBrains Mono" font-weight="600" font-size="28" fill="#FFFFFF">1x</text></g>
  <g class="shutter" transform="translate(540 ${SHUT_Y})"><circle r="74" fill="none" stroke="#FFFFFF" stroke-width="9"/><circle class="sin" r="60" fill="#FFFFFF"/></g>
  <rect x="150" y="${SHUT_Y - 44}" width="88" height="88" rx="18" fill="#2C2C29" stroke="#FFFFFF" stroke-width="3"/>
  <g transform="translate(886 ${SHUT_Y})"><circle r="44" fill="#0B0B0B" fill-opacity=".45"/>
    <path d="M-18,-6 A20,20 0 0 1 16,-10 M18,6 A20,20 0 0 1 -16,10" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
    <path d="M10,-18 L17,-10 L7,-6 M-10,18 L-17,10 L-7,6" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
cam.appendChild(ui);
const uiQ = s => ui.querySelector(s);
const U = { flashIcon: uiQ('.flashIcon'), fbg: uiQ('.fbg'), bolt: uiQ('.bolt'), rays: uiQ('.rays'), chev: uiQ('.chev'), pmode: uiQ('.pmode'), af: uiQ('.af'), afp: uiQ('.afp'),
  zt: uiQ('.zt'), sin: uiQ('.sin'), pill: uiQ('.pill') };
for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, l = document.createElementNS(NS, 'line'); l.setAttribute('x1', (Math.cos(a) * 50).toFixed(1)); l.setAttribute('y1', (Math.sin(a) * 50).toFixed(1)); l.setAttribute('x2', (Math.cos(a) * 64).toFixed(1)); l.setAttribute('y2', (Math.sin(a) * 64).toFixed(1)); U.rays.appendChild(l); }

function renderUI(t) {
  // flash icon: arms at flashArm (fills, pops, rays), fires, then stays on
  const arm = t >= B.flashArm;
  const pop = arm ? 1 + 0.35 * Math.exp(-(t - B.flashArm) / 0.09) * Math.cos((t - B.flashArm) * 30) : 1;
  U.flashIcon.setAttribute('transform', `translate(126 ${UI_Y}) scale(${pop.toFixed(3)})`);
  U.fbg.setAttribute('fill', arm ? '#FFFFFF' : 'none'); U.bolt.setAttribute('fill', arm ? '#0B0B0B' : '#FFFFFF'); U.bolt.setAttribute('stroke', arm ? '#0B0B0B' : '#FFFFFF');
  const rayK = arm && t < B.flash + 0.3 ? 0.5 + 0.5 * Math.cos((t - B.flashArm) * 2 * Math.PI / 0.25) : 0;
  U.rays.setAttribute('opacity', rayK.toFixed(3));
  // portrait mode pill replaces the chevron
  const pm = clamp((t - (B.portrait - 0.1)) / 0.08);
  U.pmode.setAttribute('opacity', pm.toFixed(3)); U.chev.setAttribute('opacity', (1 - pm).toFixed(3));
  // zoom pill text
  const z = t >= B.zoom3 ? '4x' : t >= B.zoom2 ? '3x' : t >= B.zoom1 ? '2x' : '1x';
  U.zt.textContent = z;
  const zp = Math.max(...[B.zoom1, B.zoom2, B.zoom3].map(tz => (t >= tz ? Math.exp(-(t - tz) / 0.05) : 0)));
  U.pill.setAttribute('transform', `translate(540 ${PILL_Y}) scale(${(1 + 0.18 * zp).toFixed(3)})`);
  // shutter press
  const press = Math.max(...[B.flash, B.shutter2].map(ts => (t >= ts - 0.02 && t < ts + 0.14 ? Math.sin(clamp((t - ts + 0.02) / 0.16) * Math.PI) : 0)));
  U.sin.setAttribute('r', (60 - 12 * press).toFixed(1));
  // AF box: first on the bottle (the right subject), then it JUMPS to the sock and locks there with a pulse
  // (portrait mode picks the wrong subject). Lock = the double click in the sound.
  const AF_ON = B.portrait - 0.24, AF_JUMP = B.portrait - 0.1;
  if (t >= AF_ON && t < B.toPost) {
    const bc = proj(0, 0.72, FRONT_Z), sk = sockBox();
    const bBox = [bc[0], bc[1], 150, 190], sBox = [sk.c[0], sk.c[1], sk.w / 2 + 26, sk.h / 2 + 30];
    const j = E.outExpo(clamp((t - AF_JUMP) / 0.09));
    let [cx, cy, hw, hh] = bBox.map((v, i) => lerp(v, sBox[i], j));
    const appear = E.outBack(clamp((t - AF_ON) / 0.1), 2);
    const pulse = [0, 0.07].reduce((a, d) => { const dt = t - (B.portrait + d); return a + (dt >= 0 ? 0.16 * Math.exp(-dt / 0.05) : 0); }, 0);
    const sc = lerp(1.3, 1, appear) * (1 + pulse);
    hw *= sc; hh *= sc;
    const L = 36;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => `M${(cx + sx * hw).toFixed(1)},${(cy + sy * hh - sy * L).toFixed(1)} L${(cx + sx * hw).toFixed(1)},${(cy + sy * hh).toFixed(1)} L${(cx + sx * hw - sx * L).toFixed(1)},${(cy + sy * hh).toFixed(1)}`).join(' ');
    U.afp.setAttribute('d', corners);
    U.af.setAttribute('stroke-width', (5 + 22 * pulse).toFixed(2));
    const blinkOff = t >= B.portrait + 0.03 && t < B.portrait + 0.05 ? 0.25 : 1;   // one quick blink between the two clicks
    U.af.setAttribute('opacity', (clamp((t - AF_ON) / 0.04) * blinkOff).toFixed(3));
  } else U.af.setAttribute('opacity', '0');
}

// ------------------------------------------------------------------------------------------ the post card (generic, no app branding)
const PH = { x: 212, y: 600, w: 656, h: 820 };                        // the photo window in the card (4:5)
const CARD = { x: 190, y: 512, w: 700, h: 998 };
const CROP_TOP = 330;                                                  // cam-frame y shown at the top of the photo
css(card, { left: CARD.x + 'px', top: CARD.y + 'px', width: CARD.w + 'px', height: CARD.h + 'px' });
card.innerHTML = `
  <svg width="${CARD.w}" height="${CARD.h}" viewBox="0 0 ${CARD.w} ${CARD.h}" style="position:absolute;left:0;top:0;overflow:visible">
    <circle cx="${CARD.w - 56}" cy="44" r="26" fill="#8E9088"/>
    <rect x="${CARD.w - 330}" y="30" width="230" height="14" rx="7" fill="#8E9088" fill-opacity=".75"/>
    <rect x="${CARD.w - 260}" y="54" width="160" height="10" rx="5" fill="#2C2C29"/>
    <g fill="#8E9088"><circle cx="40" cy="44" r="5"/><circle cx="58" cy="44" r="5"/><circle cx="76" cy="44" r="5"/></g>
    <g transform="translate(${CARD.w - 58} ${PH.y + PH.h - CARD.y + 46})" fill="none" stroke="#F5F5E9" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">
      <path d="M0,14 C-8,8 -22,-1 -22,-12 C-22,-20 -16,-25 -10,-25 C-5,-25 -2,-22 0,-18 C2,-22 5,-25 10,-25 C16,-25 22,-20 22,-12 C22,-1 8,8 0,14 Z" transform="translate(0 6)"/></g>
    <g transform="translate(62 ${PH.y + PH.h - CARD.y + 46})" fill="none" stroke="#F5F5E9" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-20,-18 L20,-18 Q24,-18 24,-14 L24,8 Q24,12 20,12 L-4,12 L-14,21 L-14,12 L-20,12 Q-24,12 -24,8 L-24,-14 Q-24,-18 -20,-18 Z"/></g>
    <g transform="translate(128 ${PH.y + PH.h - CARD.y + 46})" fill="none" stroke="#F5F5E9" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-22,-4 L22,-20 L8,22 L0,4 Z M0,4 L22,-20"/></g>
  </svg>`;
const likes = document.createElement('div'); likes.className = 'pc-likes'; likes.lang = 'ar'; likes.dir = 'rtl'; likes.textContent = '٣ لايكات';
card.appendChild(likes);
{ // measure + place «٣ لايكات» to the left of the heart
  card.style.display = 'block'; const w = likes.offsetWidth; card.style.display = 'none';
  css(likes, { left: (CARD.w - 98 - w) + 'px', top: (PH.y + PH.h - CARD.y + 30) + 'px' });
}

// ------------------------------------------------------------------------------------------ captions, end card, wipe
const hook = makeCaption('POV: إنت منتج…\nوصاحبك قرّر يصوّرك بروحه', POSTER ? { y: 268, size: 76, maxWidth: 960 } : { y: 260 });
const cap2 = makeCaption('٣ لايكات…\nوحدة منهم أمّه', { y: 260 });
const cap3 = makeCaption('ونفس المنتج… عند طشّ:', { y: 260 });
stage.append(hook.el, cap2.el, cap3.el);
// the series sign-off (owner, 7 Dec): «ارحم منتجك.» on one line, big; the WhatsApp row (kit option, default ON) is read at
// runtime from the git-ignored common/contact.local.json and skipped if that file is missing
const end = makeEndcard({ hero: 'ارحم منتجك.', heroLimeWord: 'ارحم', heroSize: HERO_PX, service: 'صور إعلانية وريلز',
  duration: DURATION - T_EC0 });   // the slow push runs to the last frame (no dead hold before the loop)
stage.appendChild(end.el);
const fict = document.createElement('div'); fict.className = 'fict'; fict.lang = 'ar'; fict.dir = 'rtl'; fict.textContent = 'ليل: علامة خيالية للعرض';
stage.appendChild(fict);
const wipe = makeDotsWipe({ cx: BUBBLE.cx, cy: BUBBLE.cy });
stage.appendChild(wipe.el);
// no lime rims on the reveal holes: the first "after" frames are a clean luxury image (the set-up of the serious ad)
wipe.el.querySelector('.rims').style.display = 'none';
if (POSTER) {
  const wm = document.createElement('div');
  css(wm, { position: 'absolute', left: '0', top: '1452px', width: '1080px', height: '228px', display: 'flex', alignItems: 'center', justifyContent: 'center' });
  const chip = document.createElement('div');
  css(chip, { background: '#0B0B0B', borderRadius: '34px', padding: '24px 40px 20px', lineHeight: '0', display: 'flex', flexDirection: 'column', alignItems: 'center' });
  chip.innerHTML = wordmarkSVG({ width: 170 });
  // the fictional-brand label on the cover too (BRIEF §3.4): LAYL is TASH's own demo brand
  const lab = document.createElement('div'); lab.lang = 'ar'; lab.dir = 'rtl'; lab.textContent = 'ليل: علامة خيالية للعرض';
  css(lab, { marginTop: '14px', fontFamily: '"IBM Plex Sans Arabic"', fontWeight: '500', fontSize: '28px', lineHeight: '1.3', color: '#8E9088', letterSpacing: '0', whiteSpace: 'nowrap', direction: 'rtl' });
  chip.appendChild(lab);
  wm.appendChild(chip); stage.appendChild(wm);
}
const grainCv = document.createElement('canvas'); grainCv.id = 'grain'; grainCv.width = W; grainCv.height = H; stage.appendChild(grainCv);

window.POV_EP1 = { sockBox: () => sockBox(), cues: CUES, wipe: wipe.cues(T_WIPE), end: end.cues(T_END), layout: end.layout, captions: [hook.lines, cap2.lines, cap3.lines], caps: [hook, cap2, cap3].map(c => ({ top: c.top, bottom: c.bottom, w: c.w, size: c.size })) };

// ------------------------------------------------------------------------------------------ seek
function seek(t) {
  const frameNo = Math.round(t * FPS);
  const w = wipe.at(t, T_WIPE);
  const inEnd = t >= T_END ? end.at(t, T_EC0) : (end.at(-1, 0), false);
  if (inEnd) css(fict, { display: 'block', opacity: clamp((t - T_EC0 - EC.small) / 0.2).toFixed(3) }); else fict.style.display = 'none';
  const showB = w.showB;
  const covered = w.phase === 'hold' || (w.phase === 'grow' && w.cover > 0.999);
  const before = !showB;

  // captions (one at a time)
  hook.at(t, 0, B.toPost, { instant: true, out: 'pop' });
  cap2.at(t, B.cap2, B.scratch, { out: 'cut' });
  cap3.at(t, B.scratch, T_SHOWB, { out: 'cut' });

  // the camera flash: 3 white frames, then the white veil decays exponentially (≈5 frames) over the harsh photo look
  const ps = before && t < B.toPost ? phoneSpec(Math.min(t, B.shutter2)) : null;
  const fdt = t - B.flash, veil = fdt >= 0.1 ? 0.56 * Math.exp(-(fdt - 0.1) / 0.045) : 0;
  const fw = before && fdt >= 0 && t < B.toPost ? (fdt < 0.1 ? 1 : veil > 0.02 ? veil : 0) : 0;
  flashEl.style.display = fw > 0 && !inEnd ? 'block' : 'none'; flashEl.style.opacity = fw.toFixed(3);

  // post card transition (5.25 → 5.5) and hold; freeze at the scratch
  const pk = before ? E.outCubic(clamp((t - B.toPost) / (B.postLand - B.toPost))) : 0;
  const inPost = before && t >= B.toPost;
  feed.style.display = inPost && !inEnd ? 'block' : 'none';
  card.style.display = inPost && !inEnd ? 'block' : 'none';
  card.style.opacity = clamp((t - B.toPost - 0.08) / 0.14).toFixed(3);
  const s = lerp(1, PH.w / W, pk);
  const rx = lerp(0, PH.x, pk), ry = lerp(0, PH.y, pk), rw = lerp(W, PH.w, pk), rh = lerp(H, PH.h, pk);
  css(photo, { left: rx.toFixed(2) + 'px', top: ry.toFixed(2) + 'px', width: rw.toFixed(2) + 'px', height: rh.toFixed(2) + 'px', borderRadius: (16 * pk).toFixed(1) + 'px' });
  css(cam, { transform: pk > 0 ? `translate(0px, ${(-CROP_TOP * PH.w / W * pk).toFixed(2)}px) scale(${s.toFixed(5)})` : 'none' });
  ui.style.display = before && t < B.toPost + 0.12 ? 'block' : 'none';
  ui.style.opacity = (1 - clamp((t - B.toPost) / 0.1)).toFixed(3);
  // (the camera UI is drawn after the GL pass below: the AF box projects through this frame's camera)

  // thumb: accelerates in and SLAMS onto the lens exactly at thumbHit (the thud), then a small squash rebound
  const kin = clamp((t - B.thumbIn) / (B.thumbHit - B.thumbIn)), tin = 0.3 * kin + 0.7 * kin * kin;
  const tout = E.inCubic(clamp((t - B.thumbOut) / 0.2));
  const tk = tin * (1 - tout), reb = imp(t, B.thumbHit, 1, 0.22, 0.07);
  thumbCv.style.display = before && tk > 0.001 && t < B.toPost ? 'block' : 'none';
  if (tk > 0.001) css(thumbCv, { transform: `translate(${(lerp(-640, 0, tk) - 18 * reb).toFixed(1)}px, ${(lerp(520, 0, tk) + 14 * reb).toFixed(1)}px)` });

  // GL
  photo.style.display = inEnd ? 'none' : 'block';
  if (!inEnd && !covered) {
    let spec, glKey;
    if (before) {
      const ts = Math.min(t, B.shutter2);                                   // the photo freezes at the shutter
      spec = ps || phoneSpec(ts); glKey = 'p' + Math.round(ts * FPS);
      renderGL(ts, spec, glKey, Math.round(ts * FPS));
    } else {
      spec = studioSpec(t); glKey = 's' + frameNo;
      renderGL(t, spec, glKey, frameNo);
    }
  }

  if (before && t < B.toPost) renderUI(t);

  // eyes (projected onto the glass every frame; the camera/bottle state is the one used for the GL frame)
  let eyesOn = false;
  if (!inEnd && !q.has('noeyes')) {
    if (before) {
      eyesOn = true;
      const { m } = eyesMatrix();
      eyesWrap.setAttribute('transform', m);
      const bl = blinkB(t);
      eyes.set({ expr: curvedBlink(exprAt(t, KEYS_B), bl), blink: bl, look: lookAt(t, LOOK_B), tear: clamp((t - B.tear) / 1.0) });
    } else if (t >= B.eyesPop) {
      eyesOn = true;
      const { m } = eyesMatrix();
      eyesWrap.setAttribute('transform', m);
      const popK = E.outBack(clamp((t - B.eyesPop + 1 / FPS) / 0.22), 2.4);   // already visible on the pop's own frame (no 2-dot frame)
      eyes.set({ expr: exprAt(t, KEYS_A), look: lookAt(t, LOOK_A), scale: Math.max(0.001, popK), blink: 0 });
    }
  }
  eyesWrap.style.display = eyesOn ? '' : 'none';

  // the post: landing wobble + slow push (card), then the scale cut onto the face at the tear, the freeze punch on the scratch
  let postT = 'none', postF = 'none';
  if (inPost && !inEnd) {
    if (t < B.tearCut) {
      const land = t >= B.postLand ? 1 + 0.035 * Math.exp(-(t - B.postLand) / 0.08) * Math.cos((t - B.postLand) * 34) : 1;
      // slow push-in on the card while it sinks in (pinned at y 1340, so the «٣ لايكات» line stays above y 1500)
      const push = t >= B.postLand ? 1 + 0.012 * clamp((t - B.postLand) / (B.tearCut - B.postLand)) : 1;
      const sc_ = land * push, dy_ = (1340 - 1010) * (1 - sc_);
      if (sc_ !== 1) postT = `translate(0px, ${dy_.toFixed(2)}px) scale(${sc_.toFixed(4)})`;
    } else {
      const { p0 } = eyesMatrix(), s1 = PH.w / W;                          // the face in the card, in stage px (frozen photo)
      const F = [PH.x + p0[0] * s1, PH.y + (p0[1] - CROP_TOP) * s1];
      let Z = CUT.z * (1 + CUT.creep * clamp((Math.min(t, B.scratch) - B.tearCut) / (B.scratch - B.tearCut)));
      const ft = t - B.scratch;
      if (ft >= 0) Z *= ft < 1.5 / FPS ? CUT.punch : CUT.hold;
      const O = [540, 1010], tx = CUT.gx - O[0] - Z * (F[0] - O[0]), ty = CUT.gy - O[1] - Z * (F[1] - O[1]);
      postT = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${Z.toFixed(4)})`;
      if (ft >= 0) postF = ft < 1.5 / FPS ? 'saturate(0.45) contrast(1.06)' : 'saturate(0.75)';
      window.POV_EP1.face = F;
    }
  }
  post.style.transform = postT; post.style.filter = postF;
  // the sparkle on the cap at the wink
  const stK = t - B.wink;
  if (!inEnd && showB && stK >= 0 && stK < 0.5) {
    const c = proj(0.21, DIM.plateau + 0.33, 0.13);
    const sc = 78 * Math.sin(Math.PI * clamp(stK / 0.5)) * (1 + 0.25 * Math.exp(-stK / 0.06));   // 1.5x: reads at phone size
    star.setAttribute('transform', `translate(${c[0].toFixed(1)} ${c[1].toFixed(1)}) rotate(${(stK * 160).toFixed(1)}) scale(${sc.toFixed(2)})`);
    star.style.display = '';
  } else star.style.display = 'none';

  // grain (film finish; the phone noise itself lives in the GL output pass)
  grainCv.style.opacity = inEnd ? '0.04' : '0.05';
  grain(grainCv, frameNo, { amount: 22, scale: 2 });
}

boot({ width: W, height: H, fps: FPS, duration: DURATION, seek: POSTER ? () => seek(P_T) : seek, ready: fontsReady });
