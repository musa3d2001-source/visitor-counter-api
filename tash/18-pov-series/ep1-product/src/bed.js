// POV EP1: the "before" set. A messy bed seen by a cheap phone camera: a tacky floral bedsheet with real folds,
// a pillow behind (so the flash throws a hard black shadow on it), a crumpled sock, a charger cable snaking by,
// a wall. Everything procedural (canvas textures + displaced geometry), seeded, deterministic.
import * as THREE from 'three';
import { rng } from '/_system/motion/kit.js';

// ---------------------------------------------------------------------------------------- floral print
/** A tacky floral print (big cabbage roses + leaves on mint), tileable. */
function floralTexture(seed = 7) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), r = rng(seed);
  x.fillStyle = '#BFDCCB'; x.fillRect(0, 0, S, S);                    // faded mint ground
  // tiny background sprigs
  for (let i = 0; i < 160; i++) {
    const px = r() * S, py = r() * S, a = r() * Math.PI * 2;
    x.save(); x.translate(px, py); x.rotate(a);
    x.fillStyle = r() < 0.5 ? 'rgba(120,160,120,.55)' : 'rgba(236,236,220,.7)';
    x.beginPath(); x.ellipse(0, 0, 10, 4, 0, 0, Math.PI * 2); x.fill();
    x.restore();
  }
  const wrap = (fn, px, py, rad) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { const X = px + dx, Y = py + dy; if (X > -rad && X < S + rad && Y > -rad && Y < S + rad) fn(X, Y); } };
  const leaf = (X, Y, ang, len) => {
    x.save(); x.translate(X, Y); x.rotate(ang);
    const g = x.createLinearGradient(0, -len * 0.25, 0, len * 0.25); g.addColorStop(0, '#6E9A3E'); g.addColorStop(1, '#3F6B2A');
    x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0); x.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0); x.fill();
    x.strokeStyle = 'rgba(210,230,170,.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(len * 0.05, 0); x.lineTo(len * 0.92, 0); x.stroke();
    x.restore();
  };
  const rose = (X, Y, R, hue) => {
    const pal = hue === 0 ? ['#7E1630', '#B0263F', '#D9476A', '#F07E98', '#FBC2CC'] : hue === 1 ? ['#8A2B10', '#C4471D', '#E97A3A', '#F5A86A', '#FCD8B2'] : ['#5E1F55', '#8E3A7E', '#BE5FA5', '#DE93C6', '#F4CDE4'];
    // outer petals
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * Math.PI * 2 + R * 0.01;
      x.fillStyle = pal[2]; x.beginPath(); x.ellipse(X + Math.cos(a) * R * 0.55, Y + Math.sin(a) * R * 0.55, R * 0.52, R * 0.36, a, 0, Math.PI * 2); x.fill();
      x.strokeStyle = pal[1]; x.lineWidth = 3; x.stroke();
    }
    x.fillStyle = pal[3]; x.beginPath(); x.arc(X, Y, R * 0.72, 0, Math.PI * 2); x.fill();
    // spiral of inner petals (the "cabbage")
    for (let k = 0; k < 7; k++) {
      const rr = R * (0.66 - k * 0.085), a0 = k * 1.9;
      x.strokeStyle = k % 2 ? pal[0] : pal[1]; x.lineWidth = Math.max(2, R * 0.07);
      x.beginPath(); x.arc(X + Math.cos(a0) * R * 0.04, Y + Math.sin(a0) * R * 0.04, Math.max(2, rr), a0, a0 + Math.PI * 1.35); x.stroke();
    }
    x.fillStyle = pal[0]; x.beginPath(); x.arc(X, Y, R * 0.1, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(X - R * 0.25, Y - R * 0.3, R * 0.22, R * 0.1, -0.6, 0, Math.PI * 2); x.fill();
  };
  const roses = [];
  for (let i = 0; i < 9; i++) roses.push({ px: (i % 3) * S / 3 + (r() - 0.5) * 120 + S / 6, py: Math.floor(i / 3) * S / 3 + (r() - 0.5) * 120 + S / 6, R: 92 + r() * 46, hue: Math.floor(r() * 3) });
  for (const ro of roses) for (let k = 0; k < 4; k++) { const a = r() * Math.PI * 2; wrap((X, Y) => leaf(X + Math.cos(a) * ro.R * 0.7, Y + Math.sin(a) * ro.R * 0.7, a, ro.R * 1.15), ro.px, ro.py, ro.R * 2.2); }
  for (const ro of roses) wrap((X, Y) => rose(X, Y, ro.R, ro.hue), ro.px, ro.py, ro.R * 1.3);
  // faded, washed print + weave
  x.fillStyle = 'rgba(245,240,225,.16)'; x.fillRect(0, 0, S, S);
  const id = x.getImageData(0, 0, S, S), d = id.data;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const k = (j * S + i) * 4, w = ((i % 4 < 2) !== (j % 4 < 2) ? 6 : -6) + (r() - 0.5) * 10;
    d[k] = Math.max(0, Math.min(255, d[k] + w)); d[k + 1] = Math.max(0, Math.min(255, d[k + 1] + w)); d[k + 2] = Math.max(0, Math.min(255, d[k + 2] + w));
  }
  x.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

/** Fine weave normal map (tileable). */
function weaveNormal() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const id = x.createImageData(S, S), d = id.data;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const k = (j * S + i) * 4;
    const u = Math.sin(i / S * Math.PI * 2 * 64), v = Math.sin(j / S * Math.PI * 2 * 64);
    const nx = 0.22 * Math.cos(i / S * Math.PI * 2 * 64) * (v > 0 ? 1 : 0.4), ny = 0.22 * Math.cos(j / S * Math.PI * 2 * 64) * (u > 0 ? 0.4 : 1);
    d[k] = 128 + nx * 127; d[k + 1] = 128 + ny * 127; d[k + 2] = 255; d[k + 3] = 255;
  }
  x.putImageData(id, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace;
  return t;
}

// ---------------------------------------------------------------------------------------- sheet height field
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Height of the sheet at (x, z). The bottle stands at the origin on a slight dent; folds radiate around it. */
export function sheetH(x, z) {
  const r = Math.hypot(x * 0.9, z * 1.6);
  // long soft folds (duvet bunching), a few sharp creases, small wrinkles
  let h = 0.055 * Math.sin(x * 1.3 + z * 0.6 + 0.4) + 0.04 * Math.sin(-x * 0.7 + z * 1.9 + 1.7) + 0.03 * Math.sin(x * 2.3 - z * 1.1 + 2.2);
  h += 0.05 * Math.pow(Math.abs(Math.sin(x * 0.9 - z * 1.4 + 0.3)), 6) + 0.035 * Math.pow(Math.abs(Math.sin(x * 1.7 + z * 0.8 - 1.0)), 8);
  h += 0.008 * Math.sin(x * 9.0 + z * 3.0) * Math.sin(z * 7.0 - x * 2.0);
  // radiating wrinkles pulled toward the bottle's weight
  const a = Math.atan2(z, x);
  h += 0.022 * Math.pow(Math.abs(Math.sin(a * 5 + 0.6)), 3) * smooth(0.5, 0.75, r) * (1 - smooth(0.9, 1.9, r));
  // flat dent under the bottle, a bunched ring around the base
  const flat = smooth(0.42, 0.95, r);
  h = h * flat - 0.02 * (1 - flat) + 0.018 * Math.exp(-Math.pow((r - 0.56) / 0.1, 2));
  return h;
}

// ---------------------------------------------------------------------------------------- the set
export function makeBed() {
  const g = new THREE.Group(); g.name = 'bed';
  const floral = floralTexture(7), weave = weaveNormal();
  floral.repeat.set(2.1, 2.1); weave.repeat.set(26, 26);

  // sheet: dense displaced plane (centre offset so the camera sees mostly sheet in front and behind)
  const W = 9, D = 7, NX = 360, NZ = 280;
  const geo = new THREE.PlaneGeometry(W, D, NX, NZ); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -0.6);
  const P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); P.setY(i, sheetH(x, z)); }
  geo.computeVertexNormals();
  const sheetMat = new THREE.MeshPhysicalMaterial({ map: floral, normalMap: weave, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.86, metalness: 0,
    sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color('#ffffff'), envMapIntensity: 0.6 });
  const sheet = new THREE.Mesh(geo, sheetMat); sheet.name = 'sheet'; sheet.receiveShadow = true; g.add(sheet);

  // pillow behind the bottle (plain off-white case: the flash shadow lands on it)
  const pg = new THREE.SphereGeometry(1, 120, 80); const PP = pg.attributes.position;
  for (let i = 0; i < PP.count; i++) {
    const x = PP.getX(i), y = PP.getY(i), z = PP.getZ(i);
    const sp = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
    const X = sp(x, 0.32), Z = sp(z, 0.32);
    const puff = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(X), 4)), 0.6) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(Z), 4)), 0.6);
    const wr = 1 + 0.03 * Math.sin(X * 9 + Z * 4) * (1 - puff);
    PP.setXYZ(i, X * 1.55 * wr, y * 0.3 * (0.08 + 0.92 * puff), Z * 0.85 * wr);
  }
  pg.computeVertexNormals();
  const pillowMat = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#EDE7DC'), normalMap: weave, normalScale: new THREE.Vector2(0.25, 0.25), roughness: 0.9,
    sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffffff'), envMapIntensity: 0.6 });
  const pillow = new THREE.Mesh(pg, pillowMat); pillow.name = 'pillow';
  pillow.position.set(0.15, 0.45, -1.25); pillow.rotation.set(1.05, 0.06, 0.03);
  pillow.castShadow = true; pillow.receiveShadow = true; g.add(pillow);

  // wall + headboard
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ color: new THREE.Color('#BDB3A4'), roughness: 0.95, envMapIntensity: 0.5 }));
  wall.position.set(0, 2.5, -2.4); wall.receiveShadow = true; wall.name = 'wall'; g.add(wall);
  const hb = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.1, 0.12, 1, 1, 1), new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#6B4A36'), roughness: 0.45, clearcoat: 0.4, envMapIntensity: 0.6 }));
  hb.position.set(0, 0.75, -2.25); hb.receiveShadow = true; hb.castShadow = true; hb.name = 'headboard'; g.add(hb);

  // the sock (front-left of the bottle): an unmistakable sock silhouette lying on the sheet. A dark navy knit sock
  // (darker than the mint sheet), ribbed off-white cuff with two mustard stripes, mustard heel and toe patches, an
  // "L" (leg runs from the open cuff toward the camera, the heel turns, the foot points at the bottle). Placed so that
  // the portrait-mode zoom (4x) frames it big in the lower-left third, where the AF box locks onto it.
  const sockPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.97, 0, -0.08), new THREE.Vector3(-0.88, 0, 0.2), new THREE.Vector3(-0.78, 0, 0.45),
    new THREE.Vector3(-0.66, 0, 0.63), new THREE.Vector3(-0.52, 0, 0.68), new THREE.Vector3(-0.4, 0, 0.6),
    new THREE.Vector3(-0.33, 0, 0.5),
  ]);
  const SOCK_R = 0.14, HEEL_U = 0.66;
  const sg = new THREE.TubeGeometry(sockPath, 200, SOCK_R, 48, false);
  const SP = sg.attributes.position, SU = sg.attributes.uv, rs = rng(91), bumps = Array.from({ length: 10 }, () => [0.1 + rs() * 0.8, rs() * 6.28, 0.2 + rs() * 0.4]);
  const sockMid = new THREE.Vector3();
  for (let i = 0; i < SP.count; i++) {
    const u = SU.getX(i), v = SU.getY(i);
    sockPath.getPointAt(Math.min(1, u), sockMid);
    let dx = SP.getX(i) - sockMid.x, dy = SP.getY(i) - sockMid.y, dz = SP.getZ(i) - sockMid.z;
    // radius profile: ribbed open cuff (slightly wider) → leg → heel pocket bulge → foot → rounded toe
    let rad = 1 + 0.08 * (1 - Math.min(1, u / 0.12)) + 0.2 * Math.exp(-Math.pow((u - HEEL_U) / 0.05, 2));
    rad *= u > 0.9 ? Math.sqrt(Math.max(0.0, 1 - Math.pow((u - 0.9) / 0.1, 2))) : 1;
    let crump = 1; for (const [bu, bv, ba] of bumps) crump += 0.1 * ba * Math.exp(-Math.pow((u - bu) / 0.05, 2)) * Math.cos(v * 6.28 * 2 + bv);
    crump += (u < 0.13 ? 0.03 : 0.012) * Math.sin(v * 6.28 * 18);                                  // knit ribs (strong on the cuff)
    const k = rad * crump;
    dx *= k; dy *= k; dz *= k;
    const y = sockMid.y + dy * 0.34;                // flattened: it lies on the sheet
    SP.setXYZ(i, sockMid.x + dx, y, sockMid.z + dz);
  }
  for (let i = 0; i < SP.count; i++) { const x = SP.getX(i), z = SP.getZ(i); SP.setY(i, SP.getY(i) + sheetH(x, z) + 0.05); }
  sg.computeVertexNormals();
  const sc = document.createElement('canvas'); sc.width = 1024; sc.height = 128; const sx = sc.getContext('2d');
  const U_ = u => u * 1024;
  sx.fillStyle = '#262C3D'; sx.fillRect(0, 0, 1024, 128);                                        // dark navy knit
  const rr = rng(5); for (let i = 0; i < 9000; i++) { const v = 40 + rr() * 34; sx.fillStyle = `rgba(${v},${v + 4},${v + 18},.5)`; sx.fillRect(rr() * 1024, rr() * 128, 3, 1); }   // heather
  // cuff: off-white ribbing with two mustard stripes
  sx.fillStyle = '#EDE9DF'; sx.fillRect(0, 0, U_(0.135), 128);
  sx.fillStyle = '#E39A2A'; sx.fillRect(U_(0.03), 0, U_(0.022), 128); sx.fillRect(U_(0.07), 0, U_(0.022), 128);
  for (let j = 0; j < 128; j += 4) { sx.fillStyle = 'rgba(0,0,0,.10)'; sx.fillRect(0, j, U_(0.135), 2); }   // rib shading
  // heel + toe patches (mustard), with a darker seam line
  const patch = (u0, u1) => { sx.fillStyle = '#E39A2A'; sx.fillRect(U_(u0), 0, U_(u1 - u0), 128); sx.fillStyle = 'rgba(120,60,10,.55)'; sx.fillRect(U_(u0), 0, 5, 128); };
  patch(HEEL_U - 0.075, HEEL_U + 0.07); patch(0.885, 1.0);
  const sockTex = new THREE.CanvasTexture(sc); sockTex.colorSpace = THREE.SRGBColorSpace; sockTex.anisotropy = 8;
  const sockMat = new THREE.MeshPhysicalMaterial({ map: sockTex, normalMap: weave, normalScale: new THREE.Vector2(0.7, 0.7), roughness: 0.95, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color('#9aa3c0'), envMapIntensity: 0.6, side: THREE.DoubleSide });
  const sock = new THREE.Mesh(sg, sockMat); sock.name = 'sock'; sock.castShadow = true; sock.receiveShadow = true; g.add(sock);
  // dark opening of the cuff
  const cuff = new THREE.Mesh(new THREE.CircleGeometry(SOCK_R * 0.9, 32), new THREE.MeshBasicMaterial({ color: 0x14130f }));
  const c0 = sockPath.getPointAt(0), c1 = sockPath.getPointAt(0.02);
  cuff.position.set(c0.x, sheetH(c0.x, c0.z) + 0.05, c0.z - 0.004); cuff.lookAt(c0.x * 2 - c1.x, cuff.position.y, c0.z * 2 - c1.z); cuff.scale.set(1, 0.34, 1);
  g.add(cuff);

  // charger cable snaking across the sheet (front-right → behind-left), with a plug
  const cr = 0.017;
  const cpts = [[2.6, 1.9], [1.7, 1.25], [1.25, 0.6], [0.95, 0.15], [0.72, -0.25], [0.95, -0.6], [0.6, -0.95], [-0.3, -0.75], [-1.2, -0.9], [-2.4, -0.7]]
    .map(([x, z]) => new THREE.Vector3(x, sheetH(x, z) + cr + 0.004, z));
  const cableCurve = new THREE.CatmullRomCurve3(cpts, false, 'centripetal');
  // resample so it hugs the folds
  const dense = cableCurve.getSpacedPoints(300).map(p => new THREE.Vector3(p.x, sheetH(p.x, p.z) + cr + 0.004, p.z));
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dense), 600, cr, 12, false),
    new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#EEEDE8'), roughness: 0.32, clearcoat: 0.4, envMapIntensity: 0.9 }));
  cable.name = 'cable'; cable.castShadow = true; cable.receiveShadow = true; g.add(cable);
  const plug = new THREE.Group();
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.04, 0.16, 2, 2, 2), new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#F2F1EC'), roughness: 0.3, clearcoat: 0.5 }));
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.016, 0.07), new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#B8BAC0'), metalness: 1, roughness: 0.25 }));
  tip.position.z = -0.11; plug.add(housing, tip);
  const pEnd = dense[0], pNext = dense[3];
  plug.position.set(pEnd.x, pEnd.y + 0.004, pEnd.z); plug.lookAt(pEnd.x * 2 - pNext.x, pEnd.y + 0.004, pEnd.z * 2 - pNext.z); plug.rotateY(Math.PI);
  housing.castShadow = tip.castShadow = true; g.add(plug);

  return { group: g, sheet, pillow, sock, cable, wall, headboard: hb, sockPath, sockR: SOCK_R, mats: { sheet: sheetMat, pillow: pillowMat } };
}
