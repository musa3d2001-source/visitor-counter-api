// POV EP1: final output pass with two looks.
//   phone  (the "before"): cool white balance, flat contrast, sensor noise, auto-exposure, digital-zoom pixelation,
//          a fake "portrait mode" blur driven by a WRONG subject mask (eats the cap, keeps the sock sharp), white flash.
//          Once portrait locks, the masked "subject" (bottle body + sock) is sampled at full res, without the zoom pixels.
//   studio (the "after"):  the LAYL grade (ACES, warm lifted blacks, vignette), as in 05-concept-ads/01-perfume-layl.
// Deterministic: noise and dither are hashed from gl_FragCoord + frame index.
import * as THREE from 'three';

const quadVS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export function makeOutput(W, H) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(W, H) }, uExposure: { value: 1 }, uFrame: { value: 0 }, uVig: { value: 1 },
      uStudio: { value: 0 }, uWB: { value: new THREE.Vector3(1, 1, 1) }, uSat: { value: 1 }, uContrast: { value: 1 }, uLift: { value: 0 },
      uNoise: { value: 0 }, uPixel: { value: 1 }, uPortrait: { value: 0 }, uFlash: { value: 0 }, uClip: { value: 0 },
      uMaskA: { value: new THREE.Vector4(0, 0, 1, 1) }, uMaskARot: { value: 0 }, uMaskB: { value: new THREE.Vector4(0, 0, 1, 1) }, uMaskBRot: { value: 0 },
      uCapCut: { value: new THREE.Vector3(0, 1, 0) },
    },
    vertexShader: quadVS, depthTest: false, depthWrite: false,
    fragmentShader: /* glsl */`
      uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uExposure, uFrame, uVig, uStudio, uSat, uContrast, uLift, uNoise, uPixel, uPortrait, uFlash, uClip;
      uniform vec3 uWB; uniform vec4 uMaskA, uMaskB; uniform float uMaskARot, uMaskBRot; uniform vec3 uCapCut;
      varying vec2 vUv;
      vec3 RRT(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
      vec3 ACES(vec3 c, float ex){
        const mat3 I = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
        const mat3 O = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
        c *= ex / 0.6; c = I * c; c = RRT(c); c = O * c; return clamp(c, 0.0, 1.0); }
      vec3 toSRGB(vec3 v){ return mix(pow(v, vec3(0.41666)) * 1.055 - vec3(0.055), v * 12.92, vec3(lessThanEqual(v, vec3(0.0031308)))); }
      float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
      // ellipse mask in top-down pixel space: 1 inside, soft edge
      float ell(vec2 p, vec4 e, float rot, float feather){
        vec2 d = p - e.xy; float c = cos(rot), s = sin(rot); d = vec2(c * d.x + s * d.y, -s * d.x + c * d.y);
        float r = length(d / e.zw);
        return 1.0 - smoothstep(1.0 - feather, 1.0 + feather, r);
      }
      vec3 tap(vec2 uv){ return texture2D(tDiffuse, uv).rgb; }
      void main(){
        vec2 fc0 = gl_FragCoord.xy, fc = fc0;
        if (uPixel > 1.01) fc = (floor(fc / uPixel) + 0.5) * uPixel;      // digital zoom: chunky pixels
        vec2 uv = fc / uRes;
        vec3 c = tap(uv);
        if (uPortrait > 0.001) {
          vec2 p = vec2(fc0.x, uRes.y - fc0.y);                               // top-down px (full res: smooth mask edges)
          // the WRONG subject mask: bottle body (cut off above the shoulder → the cap blurs) + the sock
          float wob = (hash(floor(p / 9.0)) - 0.5) * 0.10;                    // ragged segmentation edge
          float mA = ell(p, uMaskA, uMaskARot, 0.05 + wob);
          vec2 q = p - uCapCut.xy; float side = q.x * sin(uCapCut.z) + q.y * cos(uCapCut.z);   // signed distance across the cut line
          mA *= smoothstep(-6.0, 10.0, side + wob * 60.0);
          float mB = ell(p, uMaskB, uMaskBRot, 0.08 + wob);
          float sharp = max(mA, mB);
          float k = clamp(uPortrait * 1.6, 0.0, 1.0);
          // the "subject" is rendered crisp at full res (no zoom pixels): the sock reads razor sharp against the mush
          vec3 subj = mix(c, tap(fc0 / uRes), k);
          float R = uPortrait * 34.0; vec3 acc = vec3(0.0); float ang = 0.0, rad = 1.0;
          for (int i = 0; i < 40; i++) { acc += tap(uv + vec2(cos(ang), sin(ang)) * rad / uRes); ang += 2.39996323; rad = R * sqrt(float(i + 1) / 40.0); }
          vec3 blur = acc / 40.0;
          c = mix(blur, subj, mix(1.0, sharp, k));
        }
        c *= uWB;
        if (uStudio > 0.5) {
          vec2 q = (vUv - 0.5); float v = smoothstep(0.98, 0.30, length(q * vec2(1.05, 0.82)) * 1.25);
          c *= mix(1.0, mix(0.74, 1.0, v), uVig);
          c = toSRGB(ACES(c, uExposure));
          c = vec3(0.010, 0.008, 0.006) + c * 0.988;                          // LAYL grade: warm lifted blacks
        } else {
          // phone: blunt tone curve that clips (cheap sensor), flat contrast, lifted shadows, cool cast
          c *= uExposure;
          vec3 hard = clamp(c * 1.25, 0.0, 1.0);
          vec3 soft = ACES(c, 1.0);
          c = toSRGB(mix(soft, hard, uClip));
          float L = dot(c, vec3(0.299, 0.587, 0.114));
          c = mix(vec3(L), c, uSat);
          c = (c - 0.5) * uContrast + 0.5 + uLift;
          vec2 q = (vUv - 0.5); float v = smoothstep(0.95, 0.25, length(q * vec2(1.0, 0.78)) * 1.25);
          c *= mix(1.0, mix(0.62, 1.0, v), uVig);
          // sensor noise: luma grain + blotchy chroma, stronger in the dark
          vec2 g = gl_FragCoord.xy + vec2(uFrame * 37.0, uFrame * 91.0);
          float n = (hash(g) + hash(g + 13.7) - 1.0);
          vec2 gc = floor(gl_FragCoord.xy / 3.0) + vec2(uFrame * 7.0, uFrame * 3.0);
          vec3 cn = vec3(hash(gc + 1.3), hash(gc + 7.1), hash(gc + 3.9)) - 0.5;
          float dark = 1.0 - smoothstep(0.0, 0.7, L);
          c += n * uNoise * (0.4 + 0.9 * dark) + cn * uNoise * 0.9 * dark;
        }
        c = mix(c, vec3(1.0), uFlash);
        vec2 fd = gl_FragCoord.xy + vec2(uFrame * 17.0, uFrame * 31.0);
        c += (hash(fd) + hash(fd + 71.3) - 1.0) / 255.0;
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); const qs = new THREE.Scene(); qs.add(quad);
  const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    mat,
    render(renderer, src, u) {
      mat.uniforms.tDiffuse.value = src.texture;
      for (const k in u) {
        const U = mat.uniforms[k]; if (!U) continue;
        if (U.value && U.value.set && Array.isArray(u[k])) U.value.set(...u[k]); else U.value = u[k];
      }
      renderer.setRenderTarget(null); renderer.render(qs, qc);
    },
  };
}
