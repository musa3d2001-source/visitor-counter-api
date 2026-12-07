// POV EP1: "thick glass" for the phone look (the opening on the bed, the flash, the thumb, the post).
// The LAYL glass (layl-scene.js, kept verbatim from the concept ad) is lit for a black studio: on a pale bed it transmits
// the pillow almost untouched and reads as a thin wire outline. This adds, ONLY while uTG = 1 (the phone shots), what a
// phone photo of a heavy perfume bottle shows, from the bottle's own geometry (DIM), so it lines up with the real walls:
//   - the solid wall band between the outer silhouette and the inner cavity: refracted (shifted, lens-like toward the
//     edge), tinted a faint aqua-grey that deepens toward the edge, darker at the edge (total internal reflection);
//   - the inner cavity wall seen edge-on through the front: a dark refraction line with a lit edge beside it;
//   - the heavy base block under the cavity floor: deeper tint, the sheet below refracted into it, a short glow of the
//     amber juice piped down under the cavity floor (it dies out above the label), a bright line along the foot;
//   - a fresnel rim on the bevel and the inner edge of the front face (lit side brighter), soft window streaks.
// The studio shots (uTG = 0) are untouched: that glass is the reference. Pure function of the uniforms.
import * as THREE from 'three';
import { DIM } from './layl-scene.js';

const top = (o) => { const cx = o.a - o.R; return o.hs + Math.sqrt(o.R * o.R - (o.f - cx) * (o.f - cx)); };

// The hot-foil label («ليل» / LAYL / EAU DE PARFUM · No.07, layl-scene.js) is a separate gold decal on the front of the heavy
// base, drawn over the glass. Gold reads on cool glass (pale or dark), not on warm amber: the juice once piped down through
// the whole base turned it amber and erased the print (review round 2). So the juice glow now dies out above the print
// (the glyphs span local y 0.035 … 0.185), and over the print's height (a full-width band, feathered, so no edge crosses
// the base) the dense base tint eases a little. The refraction is not touched there, so the band has no visible seam.
const LABEL = { y0: 0.03, y1: 0.19, feather: 0.045, tintEase: 0.45, juiceFall: 0.03 };

export function thickGlass(mat) {
  const U = {
    uTG: { value: 0 },                                   // 0 studio (untouched) … 1 phone thick-glass look
    uTGFlash: { value: 0 },                              // 0 room light (top-left window), 1 on-camera flash (frontal)
    uTGLight: { value: new THREE.Vector2(-0.55, 0.83) }, // the room light's direction in the glass plane (local x, y)
    uTGStreak: { value: 0.34 },                          // window streaks on the front face (room light only)
    uTGJuice: { value: new THREE.Color(0.80, 0.34, 0.08) },  // the juice as the walls reflect it (linear; the phone curve compresses it)
  };
  const b = DIM.body, c = DIM.cav, f = x => x.toFixed(5);
  const DEFS = `
    #define TG_BA ${f(b.a)}
    #define TG_BHS ${f(b.hs)}
    #define TG_BR ${f(b.R)}
    #define TG_BTOP ${f(top(b))}
    #define TG_BY0 ${f(b.y0)}
    #define TG_CA ${f(c.a)}
    #define TG_CHS ${f(c.hs)}
    #define TG_CR ${f(c.R)}
    #define TG_CTOP ${f(top(c))}
    #define TG_CY0 ${f(c.y0)}
    #define TG_CB ${f(DIM.cavBevel)}
    #define TG_FILL ${f(DIM.fill)}
    #define TG_LY0 ${f(LABEL.y0)}
    #define TG_LY1 ${f(LABEL.y1)}
    #define TG_LF ${f(LABEL.feather)}
    #define TG_LTINT ${f(LABEL.tintEase)}
    #define TG_LJF ${f(LABEL.juiceFall)}
    varying vec3 vGL; varying vec3 vGN;
    uniform float uTG, uTGFlash, uTGStreak; uniform vec2 uTGLight; uniform vec3 uTGJuice;
    // signed distance (xy, local units) to the pointed arch: two arcs above the spring line hs, straight sides below
    float tgArch(vec2 p, float a, float hs, float R, float yTop, float y0) {
      vec2 q = vec2(abs(p.x), p.y); float cx = a - R;
      float d = q.y > hs ? length(q - vec2(cx, hs)) - R : q.x - a;
      return max(d, max(y0 - q.y, q.y - yTop));
    }
    float tgO(vec2 p) { return tgArch(p, TG_BA, TG_BHS, TG_BR, TG_BTOP, TG_BY0); }           // < 0: inside the flat front face
    float tgC(vec2 p) { return tgArch(p, TG_CA, TG_CHS, TG_CR, TG_CTOP, TG_CY0) - TG_CB; }   // < 0: inside the cavity silhouette
    vec2 tgGrad(vec2 p, bool outer) {
      vec2 e = vec2(0.003, 0.0);
      vec2 g = outer ? vec2(tgO(p + e) - tgO(p - e), tgO(p + e.yx) - tgO(p - e.yx)) : vec2(tgC(p + e) - tgC(p - e), tgC(p + e.yx) - tgC(p - e.yx));
      return g / max(length(g), 1e-5);
    }`;

  const TRANSMISSION = /* glsl */`
    #ifdef USE_TRANSMISSION
      material.transmission = transmission;
      material.transmissionAlpha = 1.0;
      material.thickness = thickness;
      material.attenuationDistance = attenuationDistance;
      material.attenuationColor = attenuationColor;
      vec3 pos = vWorldPosition;
      vec3 v = normalize( cameraPosition - pos );
      vec3 n = inverseTransformDirection( normal, viewMatrix );
      // ---- thick glass (phone look) ------------------------------------------------------------------------
      vec2 gp = vGL.xy;
      float tdO = tgO(gp), tdC = tgC(gp);
      vec2 gO = tgGrad(gp, true), gC = tgGrad(gp, false);
      float tgFront = smoothstep(0.45, 0.85, vGN.z);                                   // the flat front (and the inner bevel)
      float tgWall = smoothstep(-0.003, 0.004, tdC) * (1.0 - smoothstep(0.0, 0.012, tdO));   // solid glass seen through the front
      float tgS = clamp(tdC / max(tdC - tdO, 1e-3), 0.0, 1.0);                         // 0 at the cavity wall … 1 at the outer edge
      float tgBase = tgWall * smoothstep(TG_CY0 + 0.01, TG_CY0 - 0.05, gp.y);           // the heavy base block under the cavity floor
      float tgK = uTG * tgFront;
      // the label band (the height of the foil print, full width): the base's tint eases there, so the gold print sits on
      // cool clear glass (see LABEL above)
      float tgL = smoothstep(TG_LY0 - TG_LF, TG_LY0, gp.y) * (1.0 - smoothstep(TG_LY1, TG_LY1 + TG_LF, gp.y));
      float tgBL = tgBase * (1.0 - TG_LTINT * tgL);                                     // the base's tint and depth, eased behind the label
      vec3 tgWO = normalize((modelMatrix * vec4(gO, 0.0, 0.0)).xyz), tgUp = normalize((modelMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
      vec3 n2 = n + tgK * tgWall * (1.0 - tgBase) * tgWO * (0.05 + 0.36 * tgS * tgS)    // the walls bend the room like a lens edge
                  + tgK * tgBase * tgUp * 0.30;                                         // the base looks down into the sheet
      n2 = normalize(n2);
      vec4 transmitted = getIBLVolumeRefraction(
        n2, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
        pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
        material.attenuationColor, material.attenuationDistance );
      vec3 tr = transmitted.rgb;
      if (uTG > 0.0) {
        // body tint: faint aqua-grey, deeper toward the edge (longer path) and in the base
        vec3 tint = mix(vec3(0.90, 0.96, 0.95), vec3(0.70, 0.83, 0.80), tgS);
        tint = mix(tint, vec3(0.46, 0.57, 0.55), tgBL) * (1.0 - 0.28 * tgBL * smoothstep(0.13, 0.03, gp.y));   // denser toward the foot
        tr *= mix(vec3(1.0), tint, uTG * tgWall);
        // total internal reflection darkens the outer edge of the wall and the bevel ring
        float ring = smoothstep(-0.002, 0.012, tdO);
        tr *= 1.0 - uTG * (0.45 * tgWall * smoothstep(0.55, 1.0, tgS) * (1.0 - tgBase) + 0.34 * ring);
        // the cavity wall seen edge-on: a dark refraction line all round the inner bottle
        tr *= 1.0 - uTG * tgFront * 0.6 * exp(-pow((tdC - 0.006) / 0.0055, 2.0));
        // the juice reflected inside the walls next to it, and piped a short way down into the base (not over the label)
        float under = smoothstep(TG_CA + 0.07, TG_CA - 0.03, abs(gp.x));
        float tgJ = tgWall * (1.0 - tgBase) * exp(-max(tdC, 0.0) / 0.026) * smoothstep(TG_FILL + 0.01, TG_FILL - 0.04, gp.y) * smoothstep(TG_CY0 - 0.02, TG_CY0 + 0.06, gp.y);
        float tgJB = tgBase * under * exp(-max(TG_CY0 - gp.y - 0.01, 0.0) / TG_LJF) * smoothstep(TG_LY1 - 0.02, TG_LY1 + 0.04, gp.y);   // dies out above the label
        tr += uTG * tgFront * uTGJuice * (0.8 * tgJ + 2.2 * tgJB * (1.0 - 0.45 * uTGFlash));   // the flash already lights the juice hard
      }
      material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
      totalDiffuse = mix( totalDiffuse, tr, material.transmission );
    #endif`;

  const HIGHLIGHTS = /* glsl */`
    #ifdef USE_TRANSMISSION
    if (uTG > 0.0) {
      // light from the room's window (top-left) or from the flash (frontal, all round)
      float lit = clamp(dot(gO, uTGLight) * 0.5 + 0.5, 0.0, 1.0), litC = clamp(dot(gC, uTGLight) * 0.5 + 0.5, 0.0, 1.0);
      float kO = mix(0.18 + 0.82 * lit * lit, 0.8, uTGFlash), kC = mix(0.12 + 0.6 * litC * litC, 0.45, uTGFlash);
      vec3 hl = vec3(0.0);
      // fresnel rim: on the bevel ring and on the inner edge of the flat face (two bright lines = a thick edge)
      hl += vec3(1.0, 0.98, 0.95) * (0.75 * exp(-pow((tdO - 0.024) / 0.007, 2.0)) + 0.55 * tgFront * exp(-pow((tdO + 0.007) / 0.004, 2.0))) * kO;
      // the lit edge of the inner cavity wall (on the glass side of its dark line)
      hl += vec3(1.0, 0.96, 0.9) * tgFront * exp(-pow((tdC - 0.018) / 0.0045, 2.0)) * kC;
      // window streaks on the flat front (room light only): a soft wide one left, a thin one right
      float s1 = smoothstep(-0.44, -0.41, gp.x) * (1.0 - smoothstep(-0.37, -0.33, gp.x)) * smoothstep(0.30, 0.55, gp.y) * (1.0 - smoothstep(1.02, 1.22, gp.y));
      float s2 = exp(-pow((gp.x - 0.385) / 0.011, 2.0)) * smoothstep(0.40, 0.62, gp.y) * (1.0 - smoothstep(0.92, 1.12, gp.y));
      hl += vec3(0.92, 0.96, 1.0) * uTGStreak * (1.0 - uTGFlash) * tgFront * (1.0 - smoothstep(-0.006, 0.0, tdO)) * (s1 + 0.7 * s2);
      // the foot: a bright line where the base's bottom edge catches the light
      hl += vec3(1.0, 0.97, 0.92) * tgFront * exp(-pow((gp.y - 0.016) / 0.007, 2.0)) * (1.0 - smoothstep(TG_BA - 0.06, TG_BA, abs(gp.x))) * mix(0.32, 0.55, uTGFlash);
      outgoingLight += uTG * hl;
    }
    #endif
    #include <opaque_fragment>`;

  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGL; varying vec3 vGN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGL = position; vGN = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + DEFS)
      .replace('#include <transmission_fragment>', TRANSMISSION)
      .replace('#include <opaque_fragment>', HIGHLIGHTS);
  };
  mat.customProgramCacheKey = () => 'tash-pov-thick-glass-2';
  mat.needsUpdate = true;
  return U;
}

/** A soft contact shadow for the base on the duvet: a dense core right under the foot + a wide penumbra.
 *  The texture maps a 1.6 × 0.8 plane (x ±0.8, z ±0.4); the base's footprint is x ±0.52, z ±0.21. */
export function contactShadowTexture() {
  const PX = 160, w = Math.round(1.6 * PX), h = Math.round(0.8 * PX);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  const rr = (hw, hd, r, blur, a) => {
    x.save(); x.filter = `blur(${blur}px)`; x.fillStyle = `rgba(0,0,0,${a})`;
    x.beginPath(); x.roundRect(w / 2 - hw * PX, h / 2 - hd * PX, 2 * hw * PX, 2 * hd * PX, r * PX); x.fill(); x.restore();
  };
  rr(0.62, 0.31, 0.15, 16, 0.5);     // penumbra (the room light is a big soft source)
  rr(0.56, 0.255, 0.08, 7, 0.6);     // occlusion near the foot
  rr(0.53, 0.225, 0.05, 2.5, 0.8);   // contact: a dark sliver right at the foot's edge
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace;
  return t;
}
