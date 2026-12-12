import{$n as e,$t as t,A as n,B as r,It as i,Jn as a,Q as ee,Qn as o,S as te,Sn as s,T as c,U as l,Wt as u,Xn as d,Yn as ne,Zn as re,_ as ie,d as ae,et as f,fn as oe,ft as p,ht as se,i as ce,in as le,n as ue,nn as m,ot as de,p as fe,qn as h,rn as pe,rt as me,st as g,tn as he,tt as _,u as ge,y as _e,z as ve}from"./snowCapGlsl-DVN2PSgT.js";import{d as ye,f as v,p as be,u as xe}from"./renderTarget-ARA6ixun.js";import{_ as y}from"./onlineLane-DFnFhb69.js";import{r as b}from"./uiPrefs-BuY4rgsM.js";import{o as x}from"./uiSkin-BEyP8OlQ.js";import{c as S,d as C,f as w,l as T,s as E,t as D,u as O}from"./bloodArt-DxD48M0G.js";import{n as k,r as A,t as j}from"./hitFlash-DZYuYlzw.js";var M=.55,Se=.8,Ce=.1,we=1024,Te=.5,Ee=.2,N=.22,P=Object.freeze([.96,.995]),De=1347765316,Oe=.45,ke=.28,Ae=1.25,je=.14,F=.32,Me=.08,Ne=.85,Pe=.9,I=g,L=`
uniform vec4 uWet;   // WET1: x the ground's wetness, y the puddles' fill, z seconds (the ripples' clock), w the rain now
float wetHash(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }
// one drop a cell; each remake picks centre, size and width (uniform rings read as stamps)
vec2 wetRipple(vec2 m) {
  vec2 q = m / ${I(ke)}, c = floor(q);
  float h = wetHash(c);
  if (h > uWet.w) return vec2(0.0);
  float phase = uWet.z * ${I(Ae)} + h * 7.0;
  float age = fract(phase), tick = floor(phase);
  vec2 d = q - (c + 0.25 + 0.5 * vec2(wetHash(c + vec2(tick, 19.0)), wetHash(c + vec2(23.0, tick))));
  float r = length(d);
  float sz = mix(0.5, 1.55, wetHash(c + vec2(tick, 41.0)));
  float wid = ${I(je)} * mix(0.6, 1.45, wetHash(c + vec2(13.0, tick)));
  float amp = mix(0.55, 1.3, wetHash(c + vec2(tick, 7.0)));
  float rad = (${I(Me)} + ${I(Ne)} * age) * sz;
  float x = (r - rad) / max(wid, 1e-3);
  // fade only in the last quarter of life - earlier cut killed the wave mid-spread
  float ring = sin(x * 3.14159) * exp(-x * x * 0.5) * (1.0 - smoothstep(0.78, 1.0, age)) * amp;
  return r > 1e-4 ? d / r * ring : vec2(0.0);
}
vec3 wetAlbedo(vec3 a, vec2 w, float dark) { return a * mix(1.0, dark, w.x) * mix(1.0, ${I(Ce)}, w.y); }
// a wall takes half the rain a roof does, and stands no puddle
vec2 wetWall(vec3 n) { return vec2(uWet.x * mix(0.5, 1.0, max(n.y, 0.0)), 0.0); }
float wetGloss(vec2 w) { return max(w.x * ${I(Ee)}, w.y); }
// WET1f: ground mirrors only in a road/paving puddle - soil and dry stone stay matte
float wetGlossGround(vec2 w, float road) {
  return w.y * road;
}
// a puddle's face is level, and rings where drops fall near the eye
vec3 wetNormal(vec3 n, vec2 w, vec2 m, float dist) {
  if (w.y <= 0.0) return n;
  float near = 1.0 - smoothstep(${I(12)}, ${I(30)}, dist);
  vec2 r = (uWet.w > 0.0 && near > 0.001) ? wetRipple(m) * (uWet.w * near) : vec2(0.0);
  return normalize(mix(n, normalize(vec3(-r.x * ${I(F)}, 1.0, -r.y * ${I(F)})), w.y));
}
// the sun in the wet, V toward the eye: a lobe that tightens from a sheen's to a puddle's, normalised so the tight one
// is a bright point
vec3 wetSunGlint(vec3 n, vec3 V, float sunVis, float gloss) {
  if (gloss <= 0.0 || sunVis <= 0.0 || uSunScale <= 0.0) return vec3(0.0);
  vec3 H = normalize(uLightDir + V);
  float s = mix(24.0, 256.0, gloss);
  return uSunColor * (uSunScale * sunVis * gloss * pow(max(dot(n, H), 0.0), s) * (s + 2.0) / 8.0 * wetFresnel(dot(V, H)));
}
// water running down a roof and off its low edge: threads moving downhill while it rains. A flat roof has no slope, so
// the flow takes one fixed heading. A wall (n.y low) is left alone.
vec3 roofRunoff(vec3 a, vec3 n, vec3 wp) {
  float roof = smoothstep(0.4, 0.72, n.y) * uWet.w;
  if (roof <= 0.001) return a;
  vec2 xz = -n.xz;
  vec3 down = normalize(vec3(length(xz) > 0.08 ? xz : vec2(1.0, 0.15), 0.0));
  float across = dot(wp.xz, vec2(down.z, -down.x));
  float along = dot(wp, down);
  float lane = smoothstep(0.78, 0.96, fract(across * 1.6));
  float bead = smoothstep(0.2, 0.85, fract(along * 0.45 - uWet.z * 1.1));
  return mix(a, a * 0.5 + vec3(0.55, 0.62, 0.7), roof * lane * bead);
}
// the sky in the wet, on the finished display colour - fog alone is black at night, so the ambient rides with it
vec3 wetSky(vec3 col, vec3 n, vec3 V, float gloss) {
  if (gloss <= 0.0) return col;
  vec3 mir = max(uFogColor, uAmbient * ${I(Te)});
  return mix(col, mir, min(wetFresnel(dot(n, V)) * gloss, ${I(Pe)}));
}
`,Fe=`
vec2 wetGround(vec2 local, vec3 n, float snow, float fw, float road) {
  // wet and puddle dry on their own clocks - a soaked puddle outlasts the sheen
  float wet = uWet.x * (1.0 - snow);
  float pud = 0.0;
  if (uWet.y > 0.0 && road > 0.001 && snow < 1.0) {
    vec2 lt = local / ${I(p)};
    float a = clamp(2.0 - 2.0 * fw, 0.0, 1.0);
    float p = mix(0.5, 0.6 * snowNoise(lt, 1, ${De}u) + 0.4 * snowNoise(lt, 4, 1347765317u), a);
    float th = 1.0 - ${I(Oe)} * uWet.y;
    pud = smoothstep(th - ${I(N)} * 0.35, th + ${I(N)}, p) * smoothstep(${I(P[0])}, ${I(P[1])}, n.y) * (1.0 - snow);
    pud *= smoothstep(0.2, 0.55, road);   // soil and verge - wet dark, no puddle mirror
  }
  return vec2(wet, pud);
}
`,R=1.4,z=.35,Ie=1/40;function Le(e=globalThis.location?.search??``){return y(`volumetrics`,e)!==`off`}function Re(e=globalThis.location?.search??``){return y(`haze`,e)!==`off`}var ze=.12;function Be(e,t){if(!Number.isInteger(t)||t<1)throw Error(`powChainGlsl: the exponent must be a positive integer, got ${t}`);let n=[],r=[],i=`x`;for(let e=1;t&e&&r.push(i),!(e*2>t);e*=2){let t=`x${e*2}`;n.push(`float ${t} = ${i} * ${i};`),i=t}return`float ${e}(float x) { ${n.length?`${n.join(` `)} `:``}return ${r.reverse().join(` * `)}; }`}var Ve=.6,He=.35,B=.55,V=.35,H=Object.freeze([1,.72,.42]);function U(e=globalThis.location?.search??``){return x()&&!!b(`enhancedLighting`)&&y(`lighting`,e)!==`classic`}function Ue(e=globalThis.location?.search??``){return x(e)&&!!b(`foliageBacklight`)&&y(`foliagebacklight`,e)!==`off`}function We(e=globalThis.location?.search??``){return x(e)&&!!b(`filmicGrading`)&&y(`filmic`,e)!==`off`}function W(e=globalThis.location?.search??``){let t=Number(y(`exposure`,e));return Number.isFinite(t)&&t>0?t:R}function G(e){return e<=.04045?e/12.92:((e+.055)/1.055)**2.4}function Ge(e,t){return t[0]=G(e[0]),t[1]=G(e[1]),t[2]=G(e[2]),t}function Ke(e,t,n){for(let r=0;r<n*3;r++)t[r]=G(e[r]);return t.subarray?t.subarray(0,n*3):t}function qe(e,t,n,r){return e===1?1/Math.max(r-n,1e-4):e===2||e===3?t:0}var K=`
uniform float uTonemap;   // STAGE3: 1 = AgX filmic tonemapping, 0 = Reinhard-Jodie
vec3 elTonemap(vec3 x) {
  return x * (1.0 + x / 4.0 / 4.0) / (1.0 + x);
}
vec3 agxDefaultContrastApprox(vec3 x) {
  vec3 x2 = x * x;
  vec3 x4 = x2 * x2;
  return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
}
vec3 agxTonemap(vec3 lin) {
  const mat3 agx_mat = mat3(
    0.842479062253094, 0.0423282422610123, 0.0423756549057051,
    0.0784335999999992, 0.878468636469772, 0.0784336,
    0.0792237451477643, 0.0791661274605434, 0.879142973793104
  );
  const mat3 agx_mat_inv = mat3(
    1.19687900512017, -0.0528968517574562, -0.0529716355144438,
    -0.0980208811401368, 1.15190312990417, -0.0980434501171241,
    -0.0990297440797205, -0.0989611768448433, 1.15107367264116
  );
  vec3 val = agx_mat * (lin * 0.86);
  val = (log2(max(val, vec3(1e-6))) + 12.47393) / 16.5;
  val = clamp(val, 0.0, 1.0);
  val = agxDefaultContrastApprox(val);
  val = max(val, vec3(0.0));
  val = pow(val, vec3(1.16));
  float l = dot(val, vec3(0.2126, 0.7152, 0.0722));
  val = max(vec3(l) + 1.12 * (val - vec3(l)), vec3(0.0));
  val = agx_mat_inv * val;
  val = pow(clamp(val, 0.0, 1.0), vec3(2.2));
  float peak = max(lin.r, max(lin.g, lin.b));
  return mix(lin, val, smoothstep(0.0, 0.035, peak));
}
// HQ1: the colour through the curve - the luminance's curve keeps the hue, the per-channel curve desaturates the
// highlights, mixed by the per-channel result (elTonemapRGB in enhancedLighting.js, term for term)
vec3 elTonemapRGB(vec3 c) {
  c = max(c, vec3(0.0));
  if (uTonemap > 0.5) return agxTonemap(c);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float tl = (l * (1.0 + l / 4.0 / 4.0) / (1.0 + l));
  vec3 tc = elTonemap(c);
  vec3 hue = l > 0.0 ? c * (tl / l) : vec3(0.0);
  return mix(hue, tc, clamp(tc, 0.0, 1.0));
}
`,q=`
// the single-scattering integral (elScatter in enhancedLighting.js), for
// one light at L (relative to the eye) along the unit ray dir to dist
// AUDIT VOL1: over the ray's CHORD through the light's sphere, not a slab of the range either side of the closest
// point - a ray that misses the sphere glowed a little from air the light never reaches, and the march (which sums
// this integrand) walked its eight steps across every such slab
float elScatter(vec3 L, float range, vec3 dir, float dist) {
  float t0 = dot(L, dir);
  vec3 hv = L - dir * t0;
  float h2 = dot(hv, hv);
  float chord = range * range - h2;
  if (chord <= 0.0) return 0.0;
  chord = sqrt(chord);
  float h = max(sqrt(h2), 0.25);
  float ta = max(0.0, t0 - chord), tb = min(dist, t0 + chord);
  if (tb <= ta) return 0.0;
  return (atan((tb - t0) / h) - atan((ta - t0) / h)) / h;
}
`,J=`vec3 elDecode(vec3 c) {
  vec3 lo = c / 12.92;
  vec3 hi = pow((c + 0.055) / 1.055, vec3(2.4));
  return mix(hi, lo, step(c, vec3(0.04045)));
}
vec3 elEncode(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
  return mix(hi, lo, step(c, vec3(0.0031308)));
}`,Y=`float elAttenuation(float d, float range) {
  float x = d / max(range, 1e-4);
  float x2 = x * x;
  float win = clamp(1.0 - x2 * x2, 0.0, 1.0);
  win *= win;
  return 2.0 / (1.0 + 16.0 * x2) * win;
}`,X=`
uniform float uELExposure;   // EL1: scene exposure before the tonemap
uniform float uELScatter;    // EL1: in-scatter gain x the fog's density (0 = no fog, no glow; VOL1: 0 on a world frame the air pass glows for)
${ye}
${ee}
${J}
${Y}
${K}
${q}
`,Je=`
uniform highp usampler2D uClusterGrid;   // LC1: (offset, count) per cell, texel (x + y * CLUSTER_X, z)
uniform highp usampler2D uClusterList;   // LC1: the light indices, 256 to a row
uniform vec4 uClusterRect;               // LC1: the world viewport's x, y, and CLUSTER_X / w, CLUSTER_Y / h
uniform vec2 uClusterZ;                  // LC1: 1 / CLUSTER_NEAR, CLUSTER_Z / log(FAR / NEAR)
uniform vec4 uCamFwd;                    // LC1: the view's third row negated - dot(xyz, wp) + w is a point's view depth
uniform int uClusterOn;                  // LC1: 1 on a world frame with a grid built; 0 walks every light
// the fragment's cell as (offset, count) into the list - or (0, uPointCount) with the grid off. AUDIT FLICKER F4: highp
// throughout - a dense night street's offsets pass 32767, past what a fragment shader's default (mediump) int holds
highp uvec2 elCluster(vec3 wp) {
  if (uClusterOn == 0) return uvec2(0u, uint(uPointCount));
  ivec2 t = clamp(ivec2((gl_FragCoord.xy - uClusterRect.xy) * uClusterRect.zw), ivec2(0), ivec2(15, 8));
  float depth = dot(uCamFwd.xyz, wp) + uCamFwd.w;
  int z = clamp(int(log(max(depth * uClusterZ.x, 1.0)) * uClusterZ.y), 0, 23);
  return texelFetch(uClusterGrid, ivec2(t.x + t.y * 16, z), 0).rg;
}
// the j-th light of a cell - the list's byte, or j itself with the grid off
int elClusterLight(highp uvec2 cell, int j) {
  if (uClusterOn == 0) return j;
  highp int at = int(cell.x) + j;
  return int(texelFetch(uClusterList, ivec2(at & 255, at >> ${Math.log2(256)}), 0).r);
}
`,Z=(e,t=!1)=>`
${Je}
${u({atten:`elAttenuation(rl, r)`,shadow:e,wetGlint:t})}
// BLOOD2f / BLOOD AUDIT 5: the lantern loop with a WET surface's glint
// beside the diffuse - ONE loop, ONE shadow answer for both (a mark in a
// contact shadow is glint-shadowed as it is diffuse-shadowed), the
// highlight at the wet gloss skipped where it is zero, which is nearly
// all of a mark. \'wet\' zero is the plain loop; \'glint\' is the light's
// colour, not the surface's - the lamp seen in the wet.
// AUDIT BLOOD3 F5: SCHLICK FOR A SPECULAR LOBE IS F(V.H), NOT F(N.V).
// BLOOD3 shipped the latter, hoisted out in front of every light - and
// a (N.H)^64 lobe peaks where the half-vector lines up with the normal,
// which is a different regime from where N.V grazes. The two together
// took a mark underfoot with a torch at head height down by 82x: not
// "less shiny", but not wet at all. The angle belongs beside the lobe
// it scales, once per light, against that light's own half-vector.
float wetFresnel(float vdoth) {
  return ${g(E)} + ${g(1-E)} * pow(1.0 - clamp(vdoth, 0.0, 1.0), 5.0);
}
// LA-COST4: the glint's lobe, x^EL_SPEC_GLOSS by repeated squaring (powChainGlsl) - no pow() per light
${Be(`elSpecLobe`,24)}
float elSpecK = 1.0;   // the ground turns this down in the rain; every other caller leaves it
float elWetPow = 64.0;   // a puddle tightens the wet lobe to a mirror's; every other caller leaves it
vec3 elPointLitWet(vec3 wp, vec3 n, float wet, out vec3 glint) {
  vec3 acc = vec3(0.0);
  glint = vec3(0.0);
  highp uvec2 cell = elCluster(wp);   // LC1
  int cellCount = int(cell.y);
  // LA-COST4: the eye's direction ONCE a fragment - it was normalised again for every light in range, the same vector
  // each time - and not at all where the cell holds no light (the loop is then empty and never reads it)
  vec3 V = cellCount > 0 ? normalize(uCamPos - wp) : vec3(0.0);
  for (int j = 0; j < 48; j++) {
    if (j >= cellCount) break;
    int i = elClusterLight(cell, j);
    vec3 L = uPointLights[i].xyz - wp;
    float r = uPointLights[i].w;
    float d2 = dot(L, L);
    if (d2 >= r * r) continue;   // EL5: outside the window the term is exactly zero - no shadow taps, no glint, no pow for it
    float d = sqrt(d2);
    vec3 Ln = L / max(d, 1e-4);
    // LIGHT-REACH: a surface turned from the light takes none of it, and pays for no shadow taps. AUDIT LIGHT-REACH S2:
    // its diffuse was zero, but its glint and wet glint were not - an eye grazing it from the far side of the lamp has
    // N.H near 1 - so a lamp behind a wall glinted on its face. The skip closes that leak; it is not free of pixels.
    float ndl = dot(n, Ln);
    if (ndl <= 0.0) continue;
    int k = uCasterOf[i];   // EL8: the light's caster slot in one lookup
    // EL2: the lantern's map; EL8: every other lantern a contact shadow off the previous frame's depth;
    // F3/MAC-T1: never for the light in the hand - by name, -2 in the caster table (LIGHT-NEAR1: and no longer by its distance to the camera, which dropped the lamp overhead too);
    // F5: and only within the share of the range where the light is worth a shadow
    // LA-COST5: ...EASED OUT over the last of that share (EL_CONTACT_FADE_START to the edge) - a hard edge there was a
    // shell of fragments a flickering lamp's range carried in and out of the march fourteen times a second
    float sh = k >= 0 ? casterShadowAt(k, uPointLights[i], wp, n)   // DISC15: a 512 slot or a lo one - indoors, every light has one
      : (k == -2 || d > uPointLights[i].w * ${g(_)}) ? 1.0   // MAC-T1: -2 is the hand's light, by name
      : mix(contactShadow(wp, n, Ln, d), 1.0, smoothstep(uPointLights[i].w * ${g(Ve)}, uPointLights[i].w * ${g(_)}, d));
    // EL4: a glint - Blinn-Phong, a low gloss for stone and wood, a twelfth of the light: wet stone under a torch
    vec3 H = normalize(Ln + V);
    float spec = elSpecLobe(max(dot(n, H), 0.0)) * ${ze};
    spec *= elSpecK;   // 1 everywhere but wet ground
    float att = sh * elAttenuation(d, r);
    acc += att * (ndl + spec) * uPointColors[i];
    if (wet > 0.0) {
      float g = pow(max(dot(n, H), 0.0), elWetPow);
      // Blinn on flat ground stretches a lamp into a column; squeeze along the view on the plane
      if (g > 0.0 && elWetPow > 200.0) {
        vec3 t = V - n * dot(V, n);
        float t2 = dot(t, t);
        if (t2 > 1e-6) { float a = dot(H, t); g *= exp(-a * a / t2 * ${g(9)}); }
      }
      if (g > 0.0) glint += att * g * wetFresnel(dot(V, H)) * uPointColors[i];   // AUDIT BLOOD3 F5: this light's own angle, beside this light's own lobe
    }
  }
  glint *= ${g(B)} * wet;
  return acc + winLit(wp, n, 0.0, 1.0);   // WL1: the windows' light, through their glass
}
vec3 elPointLit(vec3 wp, vec3 n) { vec3 g; return elPointLitWet(wp, n, 0.0, g); }
// a flat's lantern term, attenuation only; its shadow is read at the
// flat's base (one value for the whole sprite - a sprite in its own map
// would shadow itself). AUDIT FLICKER P1: read from a point LIFTED toward the
// lamp (EL_FLAT_LAMP_LIFT, never past half the way there), with no normal
// offset. Each lamp's map holds a flat as a card turned to face that lamp
// through this same upright line, drawn where the flat stood a frame to three
// ago (the replay's records are a frame old; a lamp past the nearest two
// redraws every third frame): a flat walking away from its lamp read its
// own late card nearer the lamp than itself and lost that lamp's light whole
// - the player's own sprite in third person at 60 Hz, a townsman at 20 Hz.
vec3 elPointFlat(vec3 wp, vec3 base, float flatSun) {   // WL1: flatSun the flat's sun map word, read once a quad (vBBSunVis)
  vec3 acc = vec3(0.0);
  highp uvec2 cell = elCluster(wp);   // LC1
  int cellCount = int(cell.y);
  for (int j = 0; j < 48; j++) {
    if (j >= cellCount) break;
    int i = elClusterLight(cell, j);
    float d = length(uPointLights[i].xyz - wp);
    if (d >= uPointLights[i].w) continue;   // EL5
    vec3 toL = uPointLights[i].xyz - base;
    float tl = length(toL);
    vec3 at = base + toL * (min(${g(He)}, tl * 0.5) / max(tl, 1e-4));   // AUDIT FLICKER P1: off the flat's own (late) card
    float sh = shadowOfLight(i, uPointLights[i], at, vec3(0.0));   // EL2; EL5: any caster's; DISC15: either tier
    acc += sh * elAttenuation(d, uPointLights[i].w) * uPointColors[i];
  }
  return acc + winLit(wp, vec3(0.0), 1.0, flatSun);   // WL1: a flat takes the windows' light by its attenuation alone, as a lantern's - its sun through glass by the quad's one read (LA-COST3)
}
vec3 elIndirectLit(vec3 wp, vec3 n) {
  vec3 iL = uIndirect.xyz - wp;
  float iD = length(iL);
  float iAtt = clamp(1.0 - iD / max(uIndirect.w, 1e-4), 0.0, 1.0);
  return iAtt * iAtt * max(dot(n, iL / max(iD, 1e-4)), 0.0) * uIndirectColor;
}
vec3 elIndirectFlat(vec3 wp) {
  float iD = length(uIndirect.xyz - wp);
  float iAtt = clamp(1.0 - iD / max(uIndirect.w, 1e-4), 0.0, 1.0);
  return iAtt * iAtt * uIndirectColor;
}
// the glow of the medium between the eye and wp, every lantern summed
vec3 elInScatter(vec3 wp) {
  if (uELScatter <= 0.0) return vec3(0.0);
  vec3 ray = wp - uCamPos;
  float dist = length(ray);
  vec3 dir = ray / max(dist, 1e-4);
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 48; i++) {
    if (i >= uPointCount) break;
    vec3 rel = uPointLights[i].xyz - uCamPos;
    if (length(rel) > dist + uPointLights[i].w) continue;   // EL6: a lantern farther than the ray reaches plus its range glows on no part of it
    acc += elScatter(rel, uPointLights[i].w, dir, dist) * uPointColors[i];
  }
  return acc * uELScatter;
}
// the lane's output: tonemap the lit surface, encode it, blend the fog
// colour in DISPLAY space as the classic lane does, add the glow
vec3 elFinish(vec3 lit, vec3 wp) {
  float ex = uELExposure * elAdapt();   // EL4: the eye's own multiplier rides the scene's exposure
  vec3 tm = elTonemapRGB(lit * ex);   // HQ1: the colour through the curve
  // EL-DISTANCE (2026-09-25, Mac: "It almost gives this weird darkness/foggy look to distant terrian which I really
  // dont like"): THE FOG IS BLENDED WHERE THE CLASSIC LANE BLENDS IT. This mixed the decoded fog colour into the
  // LINEAR surface and encoded the sum. The ramp is the same fogFactorAt, but a mix in linear lands far nearer the
  // fog colour once encoded - a surface at display 60 under a mid-grey-blue fog, 42% fogged, read 115 on the
  // classic lane and ~140 here - so the lane's distant ground went to the fog's colour a long way before the
  // classic lane's did: pale and flat by day, dark at dusk and at night when the fog colour is dark. Mixed in
  // display space the lane's ground fades exactly as the classic ground does, and a fully fogged fragment is still
  // bit for bit the fog colour (the sky's horizon). The fog colour is used as the host sends it, so no fragment
  // decodes it (PERF-FOG's decoded uniform is gone with the need for it).
  float ff = fogFactorAt(wp);
  vec3 col = mix(uFogColor, elEncode(tm), ff);
  if (uSunFogDir.w > 0.0 && ff < 0.9999) col = clamp(col + atmoFogDelta(wp, uFogColor) * (1.0 - ff), 0.0, 1.0);
  // HQ1's lantern glow in the fog is light the medium ADDS, not a surface the fog covers: added in linear on top.
  // No lantern in reach answers exactly black, and then the frame pays nothing for it.
  // LA-COST4: ...and with no glow asked for (uELScatter 0: the fog off, or a WORLD frame the air pass glows for -
  // VOL1 - which is every world frame the lane draws) nothing here runs at all. elInScatter answered black at once
  // there, but the colour curve still ran over that black in every fragment, for a sum it knew would be zero.
  if (uELScatter > 0.0) {
    vec3 glow = elTonemapRGB(elInScatter(wp) * ex);
    if (glow.r + glow.g + glow.b > 0.0) col = elEncode(elDecode(col) + glow);
  }
  return dwWaterFog(col, wp) + (bayer4(gl_FragCoord.xy) - ${v}) / 255.0;   // EL6: dithered at the byte, zero-mean - a lantern's falloff on a dark floor is bands without it   // DW-C: the sea's distance fog on the DISPLAY colour - the mod's post effect reads the camera's finished image
}
`,Q=Z(!0),Ye=Z(!0,!0),Xe=Z(`flat`),Ze=`#version 300 es
precision highp float;
in vec3 vNormal;
in vec2 vUV;
in vec3 vWorldPos;
uniform sampler2D uTex;
uniform sampler2D uEmissionTex;
uniform vec3 uLightDir;
uniform vec3 uAmbient;
uniform vec3 uAmbientSky;
uniform vec3 uAmbientGround;
uniform float uTrilight;
uniform float uSunScale;
uniform vec3 uSunColor;
uniform vec3 uMoonDir;
uniform float uMoonScale;
uniform vec3 uMoonColor;
uniform vec3 uLight3Dir;
uniform float uLight3Scale;
uniform vec3 uLight3Color;
uniform vec3 uEmissionColor;
uniform int uPointCount;
uniform vec4 uPointLights[48];
uniform vec3 uPointColors[48];
uniform vec4 uIndirect;
uniform vec3 uIndirectColor;
uniform vec3 uFogColor;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform float uClipY;
uniform float uAutomapMode;
uniform float uAutomapWaterLevel;
uniform vec4 uAutomapWaterColor;
uniform float uSurfaceDetail;   // STAGE3: near-camera procedural micro-bump & roughness
uniform float uSunContact;      // STAGE4: screen-space sun contact shadows
${o}
${X}
${r}
${f}
${a}
${h}
${oe(`elDecode(c)`)}
${Q}
${be}
${i}
out vec4 outColor;
${L}
void main() {
${m}
  int amMode = int(uAutomapMode + 0.5);
  if (amMode >= 3) { if (vWorldPos.y <= uClipY) discard; }
  else if (vWorldPos.y > uClipY) discard;
  dissolveCut();   // SHIP-FADE: a ship sailing into the world or out of it, her share of her fragments (orderedDither.js)
  vec4 tex = texture(uTex, vUV);
${he}
  vec3 ng = normalize(vNormal);
  vec3 n = ng;
  vec3 sdDpx = dFdx(vWorldPos), sdDpy = dFdy(vWorldPos);
  vec2 sdDux = dFdx(vUV), sdDuy = dFdy(vUV);
  vec3 camVec = uCamPos - vWorldPos;
  float sdDist = length(camVec);
  vec3 wetV = camVec / max(sdDist, 1e-4);
  float sdRough = 0.72, sdCav = 1.0;
  if (uSurfaceDetail > 0.5 && sdDist < 40.0 && amMode == 0) {
    vec2 ts = 1.0 / vec2(textureSize(uTex, 0));
    float fp = max(length(sdDux / ts), length(sdDuy / ts));
    float fade = (1.0 - smoothstep(18.0, 40.0, sdDist)) * (1.0 - smoothstep(1.2, 3.6, fp));
    vec3 luma = vec3(0.2126, 0.7152, 0.0722);
    float l0 = dot(tex.rgb, luma);
    if (fade > 0.001) {
      float lR = dot(textureLod(uTex, vUV + vec2(ts.x, 0.0), 0.0).rgb, luma);
      float lL = dot(textureLod(uTex, vUV - vec2(ts.x, 0.0), 0.0).rgb, luma);
      float lU = dot(textureLod(uTex, vUV + vec2(0.0, ts.y), 0.0).rgb, luma);
      float lD = dot(textureLod(uTex, vUV - vec2(0.0, ts.y), 0.0).rgb, luma);
      vec2 dl = clamp(vec2(lR - lL, lU - lD) * 0.5, vec2(-0.35), vec2(0.35));
      float uvDet = sdDux.x * sdDuy.y - sdDuy.x * sdDux.y;
      if (abs(uvDet) > 1e-10 && dot(dl, dl) > 0.0) {
        vec3 tu = (sdDuy.y * sdDpx - sdDux.y * sdDpy) / uvDet;
        vec3 tv = (sdDux.x * sdDpy - sdDuy.x * sdDpx) / uvDet;
        if (dot(tu, tu) > 1e-10 && dot(tv, tv) > 1e-10) {
          n = normalize(n - (dl.x * normalize(tu) + dl.y * normalize(tv)) * (2.6 * fade));
        }
      }
    }
    sdRough = mix(0.90, 0.28, smoothstep(0.18, 0.65, l0));
    sdCav = mix(0.76, 1.0, smoothstep(0.08, 0.38, l0));
  }
  float ndl = max(dot(n, uLightDir), 0.0);
  float diff = (uSunScale > 0.0 && ndl > 0.0) ? ndl * cloudShadowAt(vWorldPos) * sunShadowAt(vWorldPos, ng) : 0.0;   // EL2: the sun map
  if (uSunContact > 0.5 && diff > 0.0 && sdDist < 28.0 && amMode == 0) {
    diff *= mix(contactShadow(vWorldPos, ng, uLightDir, 1.0), 1.0, smoothstep(16.0, 28.0, sdDist));
  }
  float mdiff = uMoonScale > 0.0 ? max(dot(n, uMoonDir), 0.0) : 0.0;
  float l3diff = uLight3Scale > 0.0 ? max(dot(n, uLight3Dir), 0.0) : 0.0;
  // emission cancels other light (DaggerfallDefault.shader:83-85), in linear
  vec3 emRaw = dot(uEmissionColor, uEmissionColor) > 0.0 ? texture(uEmissionTex, vUV).rgb : vec3(0.0);
  vec3 emission = dot(emRaw, emRaw) > 0.0 ? elDecode(emRaw) * uEmissionColor : vec3(0.0);
${pe}
  vec2 wetW = wetWall(n);   // WET1: render/wetGlsl.js
  float wetG = wetGloss(wetW);
  vec3 albedo = roofRunoff(wetAlbedo(max(elDecode(tex.rgb) - emission, vec3(0.0)), wetW, ${g(Se)}), n, vWorldPos) * sdCav;   // WET1c: water down the roof
  vec3 ambient = uTrilight > 0.5 ? (n.y >= 0.0 ? mix(uAmbient, uAmbientSky, n.y) : mix(uAmbient, uAmbientGround, -n.y)) : uAmbient;   // EL6: the crevice loses its light at the resolve, off the frame's depth
  vec3 wetGlint;
  vec3 lit = albedo * (ambient + uSunColor * (uSunScale * diff) + uMoonColor * (uMoonScale * mdiff)
    + uLight3Color * (uLight3Scale * l3diff) + elPointLitWet(vWorldPos, n, wetG, wetGlint) + elIndirectLit(vWorldPos, n));
  lit += wetGlint + wetSunGlint(n, wetV, diff / max(ndl, 1e-4), wetG);
  if (uSurfaceDetail > 0.5 && wetG < 0.35) {
    float dryK = 1.0 - wetG;
    if (diff > 0.0) {
      vec3 H = normalize(uLightDir + wetV);
      float ndh = max(dot(n, H), 0.0);
      if (ndh > 0.0) {
        float spec = pow(ndh, mix(14.0, 34.0, 1.0 - sdRough)) * (0.22 * (1.0 - sdRough) * dryK);
        lit += uSunColor * (uSunScale * (diff / max(ndl, 1e-4)) * spec);
      }
    }
    float upK = smoothstep(-0.15, 0.65, n.y);
    if (upK > 0.0) {
      float fres = pow(1.0 - clamp(dot(n, wetV), 0.0, 1.0), 3.6);
      lit += albedo * (uTrilight > 0.5 ? uAmbientSky : uAmbient) * (fres * 0.26 * dryK * upK);
    }
  }
  if (uDwFog[0].x > 0.5 && uCausticTime > 0.0 && uSunScale > 0.0 && n.y > 0.05) {
    float subDepth = uDwFog[0].y - vWorldPos.y;
    if (subDepth > 0.05) {
      float c = waterCausticAt(vWorldPos.xz, uCausticTime, vec2(0.7, 0.7)) * max(n.y, 0.0) * smoothstep(0.05, 0.5, subDepth) * exp(-subDepth * 0.14) * exp(-sdDist * 0.045) * uSunScale * cloudShadowAt(vWorldPos);
      lit += albedo * uSunColor * (c * 0.75);
    }
  }
${le}
  outColor = vec4(elFinish(lit + emission, vWorldPos), meshAlphaOf(tex.a));   // POI-2: alpha 1 but in a translucent draw (render/meshAlpha.js)
  outColor.rgb = wetSky(outColor.rgb, n, wetV, wetG * max(n.y, 0.0));   // WET1: the sky on a wet roof
  if (amMode > 0) {
    if (vWorldPos.y <= uAutomapWaterLevel) {
      outColor.rgb = mix(outColor.rgb, uAutomapWaterColor.rgb, uAutomapWaterColor.a);
    }
    if (amMode >= 5) outColor = (amMode >= 6) ? vec4(0.25, 0.25, 0.25, 0.6) : vec4(0.9, 0.9, 0.7, 0.6);
    else if (amMode >= 3) outColor.a = 0.75;
    float sliceDist = distance(min(vWorldPos.y, uClipY), uClipY);
    outColor.rgb *= 1.0 - clamp(sliceDist / 20.0, 0.0, 0.6);
    if (amMode % 2 == 0) {
      float grayValue = dot(outColor.rgb, vec3(0.3, 0.59, 0.11));
      outColor.rgb = vec3(grayValue);
    }
  }
}`,Qe=`#version 300 es
precision highp float;
in vec2 vUV;
in vec3 vBBWorld;
${ne}
in vec3 vBBBase;   // EL2: the flat's placement base (BB_VS)
flat in float vBBSunVis;   // LA-COST3: the sun map's word at that base, read once a quad by the lane's vertex shader (EL_BB_VS_EXT)
uniform sampler2D uTex;
uniform sampler2D uEmissionTex;
uniform int uSpectral;
uniform vec4 uConceal;
uniform float uHitFlash;   // HITFLASH1
uniform float uEliteGlow;  // ELITE FOES
uniform float uEliteTime;  // ELITE FOES: the embers' clock
uniform vec4 uGlint;  // TELL2: a wind-up's glint (render/renderer.js BB_FS) - rgb in display colour, decoded below
uniform vec4 uDissolve;  // DISSOLVE: the burn's share and its edge (systems/dissolve.js)
uniform vec2 uCrack;  // VEIN-CRACKS: a worked vein's share and its seed (systems/veinCrack.js)
uniform vec3 uBatchTint;  // ARENA5: the batch's own wash (batch.tint), in display colour - decoded below as every colour the lane takes
uniform float uBatchDye;  // VEIN-HUE: how far the wash is the flat's colour (render/renderer.js BB_FS)
uniform vec3 uTint;
uniform vec3 uBBSun;
uniform int uPointCount;
uniform vec4 uPointLights[48];
uniform vec3 uPointColors[48];
uniform vec4 uIndirect;
uniform vec3 uIndirectColor;
uniform vec3 uFogColor;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform vec3 uLightDir;         // STAGE1: foliage backlighting sun direction
uniform float uFoliageBacklight; // STAGE1: 1 on flora batches/3D trees when enabled
${o}
${X}
${r}
${f}
${a}
${Xe}
${s}
${A}
${j}
${k}
${n}
${c}
out vec4 outColor;
void main() {
  vec2 uv = vUV;
  if (uConceal.x == 1.0) uv.x += sin(vUV.y * 28.0 + uConceal.z * 7.0 + uConceal.w) * 0.008;
  // SPRITE-GRAD (render/renderer.js BB_FS): both maps sampled before any branch or discard - a mip level picked
  // inside non-uniform control flow is undefined, and on Apple's GPUs it drew a dark box round every flat
  vec4 tex = texture(uTex, uv);
  vec3 emissionTexel = texture(uEmissionTex, uv).rgb;
${d}  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) tex = vec4(0.0);   // ELITE FOES: the widened quad's margin is empty; ECV1: nor the ripple's reach past the edge
${re}  if (tex.a < ((uSpectral == 1 || uConceal.x > 0.0) ? 0.1 : 0.5)) {
    // TELL2: a wind-up's glint outlines the sprite in its blow's colour, in display colour as the elite rim (over it while it lasts)
    if (uGlint.a > 0.0 && uConceal.x == 0.0 && uDissolve.x <= 0.0 && eliteRim(uTex, uv) > 0.0) { outColor = vec4(dwColumn(dwWaterFog(mix(uFogColor, glintRimColor(uGlint), fogFactorAt(vBBWorld)), vBBWorld), vBBWorld), 1.0); return; }
    // ELITE FOES: the rim and the embers, bright enough in linear light for the bloom to catch
    if (uEliteGlow != 0.0 && uConceal.x == 0.0 && uDissolve.x <= 0.0) {   // negative: an elite's corpse - the rim alone; DISSOLVE: none round a body burning away or through a portal
      if (eliteRim(uTex, uv) > 0.0) { outColor = vec4(dwColumn(dwWaterFog(mix(uFogColor, min(eliteRimColor(eliteRimK(uEliteGlow, uEliteTime)), vec3(1.0)), fogFactorAt(vBBWorld)), vBBWorld), vBBWorld), 1.0); return; }   // in DISPLAY colour, past the exposure: through the tone curve a dark dungeon's exposure took it to white (Mac's screenshot) - this is the classic lane's blue
      float em = uEliteGlow > 0.0 ? eliteEmber(uTex, uv, uEliteTime) : 0.0;
      if (em > 0.0) { outColor = vec4(dwColumn(dwWaterFog(mix(uFogColor, min(eliteRimColor(uEliteGlow) * (0.55 + 0.6 * em), vec3(1.0)), fogFactorAt(vBBWorld)), vBBWorld), vBBWorld), 1.0); return; }   // display colour, as the rim
    }
    discard;
  }
  if (dissolveGone(uv)) discard;   // DISSOLVE: burnt away, or not yet through its portal
  vec3 emission = dot(emissionTexel, emissionTexel) > 0.0 ? elDecode(emissionTexel) : vec3(0.0);   // SPRITE-GRAD: sampled above the cut
  vec3 albedo = max(elDecode(tex.rgb * veinCrackShade(uv)) - emission, vec3(0.0));   // VEIN-CRACKS: a worked vein's seams, the classic lane's law - AUDIT GATHER-FEEL V4: the shade the texel's display colour takes there, then decoded with it (on the linear albedo a seam stood at half the classic's dark)
  vec3 base = vBBBase + vec3(0.0, 0.5, 0.0);   // EL2: the shadow is read a half unit up the sprite's base, once for the whole flat
  // PERF-SUN2: a flat has no normal, so there is no n.L to gate on - but
  // there is still uBBSun, which is the sun's whole share of the tint
  // and is ZERO at night. A uniform branch, so every sprite in the world
  // stops paying nine shadow compares for a term that is not there.
  // TREES1: sunShadowSOFTat - a flat reads its shadow ONCE for the whole
  // sprite, so the kernel is the only gradation it gets and the far
  // cascade's one-tap trade does not apply to it.
  // LA-COST3 (2026-09-27, Mac: "performance improvements"): ONCE FOR THE
  // WHOLE SPRITE WAS THE LAW AND NOT THE COST. The point is one per quad,
  // and every fragment of the quad still ran the read - the cascade pick, a
  // mat4 and four compare taps - for the same answer: a tree's hundreds of
  // fragments, every flat in a town or a wood by day. The lane's billboard
  // vertex shader (EL_BB_VS_EXT) reads it at that same point, with the same
  // function, at each corner - the four agree - and hands it here flat.
  vec3 sunLit = dot(uBBSun, uBBSun) > 0.0 ? uBBSun * cloudShadowAt(vBBWorld) * vBBSunVis : vec3(0.0);
  if (uFoliageBacklight > 0.5 && dot(uBBSun, uBBSun) > 0.0) {
    vec3 ray = vBBWorld - uCamPos;
    float rl = length(ray);
    if (rl > 1e-4) {
      float bk = max(dot(ray / rl, uLightDir), 0.0);
      sunLit += sunLit * (vec3(0.92, 1.15, 0.42) * (0.65 * bk * bk * bk));
    }
  }
  vec3 lit = albedo * (uTint + sunLit + elPointFlat(vBBWorld, base, vBBSunVis) + elIndirectFlat(vBBWorld)) + emission;
  if (any(notEqual(uBatchTint, vec3(1.0)))) {
    vec3 bt = elDecode(uBatchTint);
    if (uBatchDye > 0.0) {
      float undyed = dot(lit, vec3(0.2126, 0.7152, 0.0722));
      lit = mix(lit * bt, undyed * bt, uBatchDye);
    } else {
      lit *= bt;
    }
  } else if (uBatchDye > 0.0) {
    float undyed = dot(lit, vec3(0.2126, 0.7152, 0.0722));
    lit = mix(lit, vec3(undyed), uBatchDye);
  }
  if (uConceal.x == 2.0) lit *= ${ve};   // AUDIT-EL F14: a uniform nothing uploaded read 0 - every shade a black cut-out
  if (uConceal.x == 5.0) lit = mix(lit, vec3(0.95, 0.06, 0.04), uConceal.z);   // PEERFX3's mode, which this lane never drew
  if (uEliteGlow > 0.0) lit = eliteGlowLit(lit, albedo + emission, uEliteGlow);   // ELITE FOES (never a corpse)
  if (uGlint.a > 0.0) lit = glintLit(lit, albedo + emission, vec4(elDecode(uGlint.rgb), uGlint.a));   // TELL2: the body lifted toward its blow's colour, in the lane's linear light
  if (uHitFlash > 0.0) lit = hitFlashLit(lit, albedo + emission, uHitFlash);   // HITFLASH1: a struck body's red - the lane had no flash at all
  if (uDissolve.x > 0.0) lit = dissolveLit(lit, uv, elDecode(uDissolve.yzw));   // DISSOLVE: the burning edge, its colour decoded into the lane's linear light (the bloom catches it)
  if (uConceal.x == 4.0) lit = vec3(0.0);
  float alpha = uSpectral == 1 ? tex.a : 1.0;
  if (uConceal.x > 0.0) alpha = tex.a * uConceal.y;
  // DW-F: the column's share on the finished DISPLAY colour, as the sea's own programs take it - after elFinish's
  // dwWaterFog, which is off whenever the share is on (the camera over the sea; the fog is the camera under it)
  outColor = vec4(dwColumn(elFinish(lit, vBBWorld), vBBWorld), alpha);
}`,$e=Object.freeze({head:`
precision mediump int;   // LA-COST3: the fragment stage's default, so the uniforms both stages declare agree
uniform vec3 uCamPos;
uniform vec3 uBBSun;
uniform float uSunLift;   // AUDIT BANTHA1 TREE-2: the share of the drawn height the sun is read at - 0 the root's half unit (every flat, every Low Poly Tree); a jungle tree's crown
uniform int uWinOn;   // WL1: 2 while a window's sun stands in the sun map - indoors, where uBBSun is none (render/windowLight.js)
flat out float vBBSunVis;   // LA-COST3: the sun map's word at the flat's base, one value for the whole quad
${r}`,main:`
  vec3 sunAt = vBBBase + vec3(0.0, max(0.5, uSunLift * uSize.y * (uMesh > 0.5 ? aScale : abs(aCorner.x) * 2.0)), 0.0);   // AUDIT BANTHA1 TREE-2: a jungle tree reads its sun at its crown, near and far alike - at its root under a closed canopy every crown, an emergent's in full sun, stood in its neighbours' shade
  vBBSunVis = (dot(uBBSun, uBBSun) > 0.0 || uWinOn == 2) ? (uMesh > 0.5 ? sunShadowAt(sunAt, vec3(0.0, 1.0, 0.0)) : sunShadowSoftAt(sunAt, vec3(0.0, 1.0, 0.0), uSize.y)) : 1.0;   // LA-COST3: EL2's point, TREES1's kernel, PERF-SUN2's gate; AUDIT FLICKER S1: its height, off its own card; AUDIT LPT B4: a low-poly tree's every VERTEX runs this, so one tap at its root`}),et=`#version 300 es
precision highp float;
in vec2 vUV; in vec4 vColor; in vec3 vWorld; in float vWet;
uniform sampler2D uTex;
uniform vec3 uTint;
uniform vec3 uDecalSun;
uniform int uPointCount;
uniform vec4 uPointLights[48];
uniform vec3 uPointColors[48];
uniform vec4 uIndirect;
uniform vec3 uIndirectColor;
uniform vec3 uFogColor;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform vec3 uLightDir;
uniform vec3 uDecalMoon;   // BLOOD AUDIT 5: the moon, by N.L as the mesh takes it (W4 folded its half into the ambient)
uniform vec3 uMoonDir;
uniform float uTrilight;   // BLOOD AUDIT 5: and the trilight ambient the mesh takes
uniform vec3 uAmbientSky;
uniform vec3 uAmbientGround;
uniform float uPicture;   // WEAPON-MOUNT: a mounted PICTURE (the decorator's hung weapons and armour), not a film of blood
${o}
${X}
${r}
${f}
${a}
${Q}
out vec4 outColor;
void main() {
  vec4 t = texture(uTex, vUV);
  // A DEGENERATE SLOT still rasterises nothing, but a live one whose
  // texel is fully clear must not draw a black square either.
  if (t.a < 0.01) discard;
  // BLOOD3 (Mac: "the blood is too shiny and flat"): THE MARK IS A
  // FILM. The atlas's alpha is a THICKNESS - its shapes fall off at
  // their rims because there is less blood there - and the albedo read
  // it as coverage alone, so every texel of a pool was the same red and
  // the mark was a coloured sticker. Beer-Lambert through the film
  // instead, anchored at the deep end (at thick = 1 the factor is 1, so
  // the colour a full mark already had does not move): blood absorbs
  // green and blue far harder than red, so a thinning rim brightens and
  // turns toward orange while the body stays a deep maroon. See
  // combat/blood/bloodArt.js BLOOD_ABSORB / filmColour.
  //
  // THE THICKNESS IS COVERAGE TIMES DENSITY (bloodArt.js filmThickness).
  // Alpha alone cancels itself out - it is also what the mark is blended
  // by, so the thin rim the law brightens is the rim that is fading out,
  // and the solid middle has no variation left to read. The ink carries
  // the rest: the shape's shade and its grain, which vary ACROSS a mark
  // at full coverage and were being spent as a flat darkener.
  // AUDIT BLOOD3 F1: THE INK IS THE THICKNESS, INVERTED. The sheet
  // stores '1 - INK_DEPTH * thickness' (bloodArt.js), the range and the
  // sense the hand-painted shade always had, so the lens that draws the
  // same sheet through the plain 2D quad is untouched. Undo that one
  // line and the film has a real depth to run on - 0 at a rim, 1 at a
  // heart, the whole range ACROSS a mark at full coverage, which is
  // what BLOOD3 wanted and read backwards.
  float thick = t.a * clamp((1.0 - t.r) / ${g(T)}, 0.0, 1.0);
  // ...and the ink is NOT an albedo factor any more. It was the shape's
  // depth painted as a grey darkening; the film is that same darkening
  // done properly, per channel, so multiplying by both spent it twice
  // in opposite directions. The tint is decoded on its own (BLOOD1
  // AUDIT 3: the curve is not linear, so a tinted mark would be the
  // wrong colour on this lane alone). AUDIT BLOOD3 F5: and a WET mark
  // is DARKER - the light goes into the film before it comes back.
  // That, not a highlight, is what reads as wet from above.
  vec3 albedo = elDecode(vColor.rgb)
    * exp(vec3(${g(D[0])}, ${g(D[1])}, ${g(D[2])}) * (1.0 - thick))
    * mix(1.0, ${g(O)}, clamp(vWet, 0.0, 1.0));
  // WEAPON-MOUNT (2026-09-26, Mac: "weapons dont show in houses properly"): a picture's albedo IS its texel,
  // decoded as every texel on this lane is - and it is flat: no film, no relief, no sheen. The blood law above read a
  // hung sword's red channel as a thickness and drew it as a pale silhouette of itself.
  if (uPicture > 0.5) { albedo = elDecode(t.rgb * vColor.rgb); thick = 0.0; }
  // the mark's own surface, from its own quad, facing the eye - and a
  // quad seen edge-on has no derivative to speak of, so it takes up
  // rather than NaN (BLOOD1 AUDIT 3)
  vec3 dpx = dFdx(vWorld), dpy = dFdy(vWorld);   // AUDIT BLOOD3 F2: taken ONCE, out here - GLSL ES 3.0 leaves a derivative in non-uniform control flow undefined, and the meniscus below wanted these inside its branch
  vec3 c = cross(dpx, dpy);
  vec3 n = dot(c, c) > 1e-12 ? normalize(c) : vec3(0.0, 1.0, 0.0);
  if (dot(n, uCamPos - vWorld) < 0.0) n = -n;
  // BLOOD3: AND THE MARK IS A HEIGHT FIELD, NOT A PLANE. A mark lit by
  // one flat normal is lit the same at its edge as at its middle, which
  // is the other half of "flat". Its thickness IS a height, so the
  // gradient of that thickness is the surface's own slope, and the
  // normal tilts away from the rise wherever the blood stands deeper.
  //
  // AUDIT BLOOD3 F10: and it is the WHOLE mark, not a rim lip. This was
  // recorded as "a pool has a raised edge" until a picture was finally
  // made of it (BLOOD_MENISCUS on against off, under a grazing sun):
  // the change is TWICE as strong in the body as in the rim band, mean
  // 10.7 against 4.95 of 255, because a pool's thickness is a smoothstep
  // and a smoothstep's gradient peaks in the MIDDLE of its ramp. The
  // rim is one case of the relief, not the point of it. Two taps, one texel along each axis of the atlas; a cell
  // keeps a clear two-texel border and its UV rect is inset by one, so
  // a tap at the outer edge reads the border's zero - a thinning edge,
  // which is the truth - and never the neighbouring cell. The tangent
  // frame is the quad's own derivatives solved for d(world)/d(uv), so
  // the tilt is in the surface, whatever the mark is stuck to.
  // AUDIT BLOOD3 F1: and BOTH taps read the SAME field the centre does.
  // They used to read the bare alpha and subtract 't.a * t.r', which is
  // not a difference at all - it left a constant pedestal of
  // alpha * (1 - ink) over a mark's whole body, where the true gradient
  // is zero. That is a fixed tilt along one atlas diagonal on every
  // mark, several times the rim signal it was meant to measure, and it
  // fed the diffuse, the shadow lookup, the ambient and the Fresnel.
  vec2 ts = 1.0 / vec2(textureSize(uTex, 0));
  vec4 tU = texture(uTex, vUV + vec2(ts.x, 0.0));
  vec4 tV = texture(uTex, vUV + vec2(0.0, ts.y));
  vec2 duv = vec2(tU.a * clamp((1.0 - tU.r) / ${g(T)}, 0.0, 1.0),
                  tV.a * clamp((1.0 - tV.r) / ${g(T)}, 0.0, 1.0)) - vec2(thick);
  vec2 dux = dFdx(vUV), duy = dFdy(vUV);
  float uvDet = dux.x * duy.y - duy.x * dux.y;
  // AUDIT BLOOD3 F2: the WORLD frame is guarded too. dot(c, c) is the
  // same test line 616 already makes before it falls back to world up -
  // without it a quad whose world derivatives are parallel hands
  // normalize() a zero vector and throws that fallback away as NaN.
  if (uPicture > 0.5) duv = vec2(0.0);   // WEAPON-MOUNT: a picture is flat - no relief off its red channel
  if (dot(c, c) > 1e-12 && abs(uvDet) > 1e-12 && dot(duv, duv) > 0.0) {
    vec3 tu = (duy.y * dpx - dux.y * dpy) / uvDet;
    vec3 tv = (dux.x * dpy - duy.x * dpx) / uvDet;
    vec3 slope = duv.x * normalize(tu) + duv.y * normalize(tv);
    n = normalize(n - slope * ${g(S)});
  }
  // BLOOD AUDIT 4: THE SURFACE'S TERMS, not the flat's. The normal was
  // read here since AUDIT 3 and spent on the shadow lookups alone; the
  // sun still came as the flat's Lambert-average half, and the lanterns
  // attenuation-only - so a mark on a sunlit floor and one on a shaded
  // wall were the same brightness while the surfaces under them were
  // not. The mark lies ON the mesh, so it takes MESH_FS's law: the sun
  // by N.L under the cloud and the sun map, the lanterns and the
  // indirect through elPointLit / elIndirectLit (N.L, the lantern's
  // map, the contact shadow, the glint - wet blood glints).
  float ndl = max(dot(n, uLightDir), 0.0);
  // BLOOD AUDIT 5: the sun's visibility ONCE - the cloud and the nine-tap
  // sun map - for the diffuse and the glint both; the moon by N.L and the
  // trilight ambient, as the mesh under the mark takes them.
  float sunVis = (dot(uDecalSun, uDecalSun) > 0.0 && ndl > 0.0) ? cloudShadowAt(vWorld) * sunShadowAt(vWorld, n) : 0.0;
  vec3 sunLit = uDecalSun * (ndl * sunVis);
  vec3 moonLit = uDecalMoon * max(dot(n, uMoonDir), 0.0);
  vec3 ambient = uTrilight > 0.5 ? (n.y >= 0.0 ? mix(uTint, uAmbientSky, n.y) : mix(uTint, uAmbientGround, -n.y)) : uTint;
  // BLOOD3: THE SHEEN IS THE DEPTH, AND THEN THE ANGLE. A mark does not
  // dry evenly - the thin rim goes first and the deep middle holds the
  // wet - so how much of a mark is wet at all is its wetness gated on
  // its own thickness. That is this number, and it carries no angle:
  // AUDIT BLOOD3 F5 moved the angle to where it belongs, beside each
  // light's own half-vector (wetFresnel). One gate for both glints.
  float sheen = vWet * smoothstep(${g(w)}, ${g(C)}, thick);
  vec3 glint;
  vec3 lit = albedo * (ambient + sunLit + moonLit + elPointLitWet(vWorld, n, sheen, glint) + elIndirectLit(vWorld, n));
  // BLOOD2f: THE WET SHEEN. A fresh mark is wet, and wet is a glint: the
  // lamp seen in it, and the sun - Blinn-Phong at the wet gloss, on top
  // of the lit blood (a highlight is the light's colour, not the
  // surface's), scaled by the mark's own wetness, which the dry pass
  // takes away stage by stage. A dry mark is exactly the line above.
  vec3 sunGlint = vec3(0.0);
  if (sheen > 0.0) {
    vec3 V = normalize(uCamPos - vWorld);
    vec3 H = normalize(uLightDir + V);
    sunGlint = uDecalSun * (pow(max(dot(n, H), 0.0), 64.0) * ${g(B)} * sheen * wetFresnel(dot(V, H)) * sunVis);
  }
  lit += glint + sunGlint;
  outColor = vec4(elFinish(lit, vWorld), t.a * vColor.a);
}`,tt=`#version 300 es
precision highp float;
precision highp usampler2D;
precision highp sampler2DArray;
in vec3 vNormal;
in vec3 vWorldPos;
in vec2 vLocalXZ;
uniform sampler2DArray uTileArr;
uniform usampler2D uTilemap;
uniform float uTileSize;
uniform vec3 uLightDir;
uniform vec3 uAmbient;
uniform float uSunScale;
uniform float uSunContact;      // STAGE4: screen-space sun contact shadows
uniform vec3 uSunColor;
uniform vec3 uMoonDir;
uniform float uMoonScale;
uniform vec3 uMoonColor;
uniform int uPointCount;
uniform vec4 uPointLights[48];
uniform vec3 uPointColors[48];
uniform vec4 uIndirect;
uniform vec3 uIndirectColor;
uniform vec3 uFogColor;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform vec4 uFadeTint;   // MID-RING: a just-built pixel's tint (rgb, linear) and its share left (a)
uniform float uWetProxy;   // WET1e: 1 while Full puddle colour owns the mirror (kills winGlint doubles)
uniform float uSurfaceDetail;   // STAGE3: terrain micro-bump, dry sheen & snow sparkle
${o}
${X}
${r}
${f}
${a}
${h}
${Ye}
${ce(`elDecode`)}
${se(`elDecode`)}
${ue(`elDecode`,p)}
${L}
${Fe}
out vec4 outColor;
const mat2 ROT[4] = mat2[4](
  mat2(1.0, 0.0, 0.0, 1.0),
  mat2(0.0, -1.0, 1.0, 0.0),
  mat2(-1.0, 0.0, 0.0, -1.0),
  mat2(0.0, 1.0, -1.0, 0.0));
const vec2 TRANS[4] = vec2[4](
  vec2(0.0, 0.0), vec2(0.0, 1.0), vec2(1.0, 1.0), vec2(1.0, 0.0));
${ie(`elDecode`)}
${fe(`elDecode`)}   // COAST-LOOK: a transition's two kinds, the sea's cut on their line (render/groundEdgeGlsl.js)
${ge}
void main() {
  vec2 unwrapped = vLocalXZ / uTileSize;
  ivec2 cell = clamp(ivec2(floor(unwrapped)), ivec2(0), ivec2(127));
  uint data = texelFetch(uTilemap, cell, 0).r;
  int layer = int(data >> 2u);
  int t = int(data & 3u);
  vec2 tileUV = fract(unwrapped);
  vec2 tuv = ROT[t] * tileUV + TRANS[t];
  // GRAIN1 (2026-09-19, Mac: "distance terrian has a weird grain look"):
  // THE TILE ARRAY IS MIPMAPPED, AND THE GRADIENT IS THE UNWRAPPED ONE.
  //
  // The grain is minification aliasing: past a few tiles out a screen
  // pixel covers many texels and NEAREST picks one of them, so the ground
  // boils as the camera moves. The cure is a mipmap - and the reason
  // there was none is right here. tileUV is fract(unwrapped), so it
  // jumps 1 -> 0 at every tile edge, and texture() picks its mip from
  // the screen-space derivative of the coordinate it is handed: at each
  // of those jumps the derivative is a whole tile wide, the hardware
  // reads that as "this pixel covers the entire texture", and it samples
  // the coarsest mip. That is a blurred line drawn around all 16,384
  // tiles of every pixel - far worse than the grain.
  //
  // unwrapped does not jump. Its derivative is the true footprint, and
  // ROT[t] is constant across the fragment, so rotating it gives the
  // footprint in the rotated tile's own frame. textureGrad takes that
  // directly and the seams cannot happen. One sample either way.
  vec2 gx = ROT[t] * dFdx(unwrapped);
  vec2 gy = ROT[t] * dFdy(unwrapped);
  vec3 tex = elDecode(textureGrad(uTileArr, vec3(tuv, float(layer)), gx, gy).rgb);
  // COAST-LOOK (render/groundEdgeGlsl.js): a transition is its two kinds' own ground, each its own picture at its share,
  // each taking the border's sets (ECOTONE1) and the snow's winter twin by the same
  highp uint geA, geB; float geS;
  bool ge = groundMix(data, tileUV, unwrapped, geA, geB, geS);
  vec2 dux = transpose(ROT[t]) * gx, duy = transpose(ROT[t]) * gy;   // the coordinate's own gradient (ROT is orthonormal)
  vec4 ew = ecoWeights(vLocalXZ);   // ECOTONE1: the border's shares, once (AUDIT PRECIP GROUND-6: the snow crosses it by the same)
  if (ge) tex = mix(ecotone(geBase(geA, tileUV, dux, duy), ew, vec3(tileUV, float(geA)), dux, duy), ecotone(geBase(geB, tileUV, dux, duy), ew, vec3(tileUV, float(geB)), dux, duy), geS);
  tex = roadEdge(tex, data, unwrapped, gx, gy, t);   // ROAD-LOOK: a road's edge blended into its ground, its neighbour decoded as its own
  if (!ge) tex = ecotone(tex, ew, vec3(tuv, float(layer)), gx, gy);   // ECOTONE1: a border's ground, its neighbours' share
  float snowC = snowCover(vLocalXZ, vWorldPos.y, gx, gy);   // PRECIP4: the snow the ground keeps (the bed below reads it too)
  snowC = snowFace(tex, snowC, vLocalXZ, vWorldPos.y, normalize(vNormal), tuv, gx, gy);   // PEAKS1: a steep face over the cap's line is bare rock (render/snowCapGlsl.js)
  tex = ge ? mix(snowGround(tex, ew, snowC, vec3(tileUV, float(geA)), dux, duy), snowGround(tex, ew, snowC, vec3(tileUV, float(geB)), dux, duy), geS) : snowGround(tex, ew, snowC, vec3(tuv, float(layer)), gx, gy);
  ${ae(e=>`elDecode(${e})`)}
  vec2 wetAt = vec2(snowC, max(length(gx), length(gy)));   // WET1: the decode's snow and footprint (render/snowfallGlsl.js declares its own)
  tex = mix(tex, uFadeTint.rgb, uFadeTint.a);   // MID-RING: out of the middle ring's tint, a just-built pixel's
  float road = roadAmt(data, unwrapped);   // WET1d: soil↔stones smeared at the paving's edge (roadEdgeGlsl); snowTerrainFs sets 0
  vec2 sdBump = vec2(0.0);
  vec3 camVec = uCamPos - vWorldPos;
  float sdDist = length(camVec);
  vec3 wetV = camVec / max(sdDist, 1e-4);
  if (uSurfaceDetail > 0.5 && sdDist < 38.0) {
    float fade = (1.0 - smoothstep(16.0, 38.0, sdDist)) * (1.0 - smoothstep(0.035, 0.14, wetAt.y)) * (1.0 - 0.65 * snowC);
    if (fade > 0.001) {
      vec2 ts = 1.0 / vec2(textureSize(uTileArr, 0).xy);
      vec3 luma = vec3(0.2126, 0.7152, 0.0722);
      float lR = dot(textureLod(uTileArr, vec3(fract(tuv + vec2(ts.x, 0.0)), float(layer)), 0.0).rgb, luma);
      float lL = dot(textureLod(uTileArr, vec3(fract(tuv - vec2(ts.x, 0.0)), float(layer)), 0.0).rgb, luma);
      float lU = dot(textureLod(uTileArr, vec3(fract(tuv + vec2(0.0, ts.y)), float(layer)), 0.0).rgb, luma);
      float lD = dot(textureLod(uTileArr, vec3(fract(tuv - vec2(0.0, ts.y)), float(layer)), 0.0).rgb, luma);
      vec2 dl = clamp(vec2(lR - lL, lU - lD) * 0.5, vec2(-0.35), vec2(0.35));
      sdBump = (transpose(ROT[t]) * dl) * (2.4 * fade);
    }
  }
  vec3 n = normalize(vNormal);
  vec3 ng = n;
  vec2 wetW = wetGround(vLocalXZ, n, wetAt.x, wetAt.y, road);   // WET1f: puddles only on paving
  float wetG = wetGlossGround(wetW, road);   // WET1f: mirror gloss only in a road puddle
  tex = wetAlbedo(tex, wetW, ${g(M)});
  n = wetNormal(n, wetW, vLocalXZ, sdDist);
  if (dot(sdBump, sdBump) > 0.0) n = normalize(n - vec3(sdBump.x, 0.0, sdBump.y));
  // the stone's own highlight is one lobe on every tile; in the rain a puddle keeps a tight glint and drops that lobe
  elSpecK = mix(1.0, mix(0.22, 0.5, road) * (1.0 - wetW.y) + 0.06 * wetW.y, step(0.02, wetW.x));
  elWetPow = mix(64.0, ${g(we)}, wetW.y);   // WET1d: a lamp in a puddle is a point, not a pool
  float ndl = max(dot(n, uLightDir), 0.0);
  float diff = (uSunScale > 0.0 && ndl > 0.0) ? ndl * cloudShadowAt(vWorldPos) * sunShadowAt(vWorldPos, ng) : 0.0;   // EL2: the sun map
  if (uSunContact > 0.5 && diff > 0.0 && sdDist < 28.0) {
    diff *= mix(contactShadow(vWorldPos, ng, uLightDir, 1.0), 1.0, smoothstep(16.0, 28.0, sdDist));
  }
  float mdiff = uMoonScale > 0.0 ? max(dot(n, uMoonDir), 0.0) : 0.0;
  vec3 wetGlint;
  vec3 lit = tex * (uAmbient + uSunColor * (uSunScale * diff) + uMoonColor * (uMoonScale * mdiff)
    + elPointLitWet(vWorldPos, n, wetG, wetGlint) + elIndirectLit(vWorldPos, n));   // EL3: the ambient under the AO image
  // WET1d: soil is always more scattered than stone - dimmer glints, softer panes (scatter into winGlint)
  float soilK = mix(0.1, 1.0, road);
  float soilScatter = (1.0 - road) * 0.4;   // WET1d: soil scatters more than stone, but not 3x mush
  // WET1f: lamp/window/sky mirrors only in road puddles; Full proxy kills the glint doubles
  float pudGlint = wetW.y * road * (1.0 - uWetProxy);
  lit += wetGlint * mix(soilK, ${g(5)} * soilK, pudGlint) + wetSunGlint(n, wetV, diff / max(ndl, 1e-4), wetG);
  if (uSurfaceDetail > 0.5) {
    if (wetAt.x > 0.15 && sdDist < 32.0) {
      vec2 spCell = floor(vWorldPos.xz * 14.0);
      vec2 spH = fract(sin(vec2(dot(spCell, vec2(127.1, 311.7)), dot(spCell, vec2(269.5, 183.3)))) * 43758.5453) * 2.0 - 1.0;
      vec3 spN = normalize(n + vec3(spH.x * 0.42, 0.0, spH.y * 0.42));
      float spFade = smoothstep(0.15, 0.55, wetAt.x) * (1.0 - smoothstep(16.0, 32.0, sdDist));
      if (uSunScale > 0.0 && diff > 0.0) {
        vec3 spHVec = normalize(uLightDir + wetV);
        float spD = max(dot(spN, spHVec), 0.0);
        float sp2 = spD * spD; float sp4 = sp2 * sp2; float sp8 = sp4 * sp4; float sp16 = sp8 * sp8; float sp32 = sp16 * sp16;
        float spark = sp32 * sp32 * sp32;
        lit += uSunColor * (uSunScale * (diff / max(ndl, 1e-4)) * spark * spFade * 3.2);
      } else if (uMoonScale > 0.0) {
        vec3 spHVec = normalize(uMoonDir + wetV);
        float spD = max(dot(spN, spHVec), 0.0);
        float sp2 = spD * spD; float sp4 = sp2 * sp2; float sp8 = sp4 * sp4; float sp16 = sp8 * sp8; float sp32 = sp16 * sp16;
        float spark = sp32 * sp32 * sp32;
        lit += uMoonColor * (uMoonScale * spark * spFade * 1.4);
      }
    }
    if (uSunScale > 0.0 && diff > 0.0 && road > 0.1 && wetG < 0.35) {
      vec3 H = normalize(uLightDir + wetV);
      float dh = max(dot(n, H), 0.0);
      float dh2 = dh * dh; float dh4 = dh2 * dh2; float dh8 = dh4 * dh4; float dh16 = dh8 * dh8;
      float drySpec = (dh16 * dh4) * (0.20 * road * (1.0 - wetG));
      lit += uSunColor * (uSunScale * (diff / max(ndl, 1e-4)) * drySpec);
    }
  }
  // puddle gate: without it every ground pixel marched every lit pane (same TDR class as ungated SSR)
  if (pudGlint > 0.0) lit += winGlint(vWorldPos, n, wetV, elWetPow, soilScatter)
    * (${g(3)} * pudGlint * soilK);
  if (uDwFog[0].x > 0.5 && uCausticTime > 0.0 && uSunScale > 0.0 && n.y > 0.05) {
    float subDepth = uDwFog[0].y - vWorldPos.y;
    if (subDepth > 0.05) {
      float c = waterCausticAt(vWorldPos.xz, uCausticTime, vec2(0.7, 0.7)) * max(n.y, 0.0) * smoothstep(0.05, 0.5, subDepth) * exp(-subDepth * 0.14) * exp(-sdDist * 0.045) * uSunScale * cloudShadowAt(vWorldPos);
      lit += tex * uSunColor * (c * 0.75);
    }
  }
  outColor = vec4(elFinish(lit, vWorldPos), 1.0);
  outColor.rgb = wetSky(outColor.rgb, n, wetV, wetG * 0.35);   // WET1f: wetG is already puddle×road
}`,nt=`#version 300 es
precision highp float;
in vec3 vColor;
in vec3 vNormal;
in vec3 vWorldPos;
in vec2 vUV;
uniform sampler2D uTex;
uniform float uUseTex;
uniform float uAlphaCut;
uniform vec3 uLightDir;
uniform vec3 uAmbient;
uniform vec3 uAmbientSky;     // STAGE1: Trilight ambient on 3D characters
uniform vec3 uAmbientGround;
uniform float uTrilight;
uniform float uCharShade;     // STAGE1: 1 = enhanced character shading (trilight + rim + dry spec)
uniform float uSurfaceDetail; // STAGE3: near-camera micro-bump on 3D characters
uniform float uSunContact;    // STAGE4: screen-space sun contact shadows
uniform float uSunScale;
uniform vec3 uSunColor;
uniform vec3 uMoonDir;
uniform float uMoonScale;
uniform vec3 uMoonColor;
uniform int uPointCount;
uniform vec4 uPointLights[48];
uniform vec3 uPointColors[48];
uniform vec4 uIndirect;
uniform vec3 uIndirectColor;
uniform vec3 uFogColor;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
${o}
${X}
${r}
${f}
${a}
${Q}
out vec4 outColor;
void main() {
  vec3 ng = normalize(vNormal);
  vec3 n = ng;
  vec3 sdDpx = dFdx(vWorldPos), sdDpy = dFdy(vWorldPos);
  vec2 sdDux = dFdx(vUV), sdDuy = dFdy(vUV);
  vec4 texel = uUseTex > 0.5 ? texture(uTex, vUV) : vec4(1.0);
  if (uAlphaCut > 0.0 && texel.a < uAlphaCut) discard;
  vec3 camVec = uCamPos - vWorldPos;
  float sdDist = length(camVec);
  if (uSurfaceDetail > 0.5 && uUseTex > 0.5 && sdDist < 22.0) {
    vec2 ts = 1.0 / vec2(textureSize(uTex, 0));
    float fp = max(length(sdDux / ts), length(sdDuy / ts));
    float fade = (1.0 - smoothstep(10.0, 22.0, sdDist)) * (1.0 - smoothstep(1.2, 3.6, fp));
    if (fade > 0.001) {
      vec3 luma = vec3(0.2126, 0.7152, 0.0722);
      float lR = dot(textureLod(uTex, vUV + vec2(ts.x, 0.0), 0.0).rgb, luma);
      float lL = dot(textureLod(uTex, vUV - vec2(ts.x, 0.0), 0.0).rgb, luma);
      float lU = dot(textureLod(uTex, vUV + vec2(0.0, ts.y), 0.0).rgb, luma);
      float lD = dot(textureLod(uTex, vUV - vec2(0.0, ts.y), 0.0).rgb, luma);
      vec2 dl = clamp(vec2(lR - lL, lU - lD) * 0.5, vec2(-0.35), vec2(0.35));
      float uvDet = sdDux.x * sdDuy.y - sdDuy.x * sdDux.y;
      if (abs(uvDet) > 1e-10 && dot(dl, dl) > 0.0) {
        vec3 tu = (sdDuy.y * sdDpx - sdDux.y * sdDpy) / uvDet;
        vec3 tv = (sdDux.x * sdDpy - sdDuy.x * sdDpx) / uvDet;
        if (dot(tu, tu) > 1e-10 && dot(tv, tv) > 1e-10) {
          n = normalize(n - (dl.x * normalize(tu) + dl.y * normalize(tv)) * (1.8 * fade));
        }
      }
    }
  }
  vec3 albedo = elDecode(vColor * texel.rgb);
  float ndl = max(dot(n, uLightDir), 0.0);
  float diff = (uSunScale > 0.0 && ndl > 0.0) ? ndl * cloudShadowAt(vWorldPos) * sunShadowAt(vWorldPos, ng) : 0.0;   // EL2: the sun map
  if (uSunContact > 0.5 && diff > 0.0 && sdDist < 22.0) {
    diff *= mix(contactShadow(vWorldPos, ng, uLightDir, 1.0), 1.0, smoothstep(12.0, 22.0, sdDist));
  }
  float mdiff = uMoonScale > 0.0 ? max(dot(n, uMoonDir), 0.0) : 0.0;
  vec3 trilightLift = (uCharShade > 0.5 && uTrilight > 0.5)
    ? ((n.y >= 0.0 ? mix(uAmbient, uAmbientSky, n.y) : mix(uAmbient, uAmbientGround, -n.y)) - uAmbient)
    : vec3(0.0);
  vec3 lit = albedo * (uAmbient + uSunColor * (uSunScale * diff) + uMoonColor * (uMoonScale * mdiff)
    + trilightLift + elPointLit(vWorldPos, n) + elIndirectLit(vWorldPos, n));   // EL3
  if (uCharShade > 0.5) {
    vec3 V = camVec / max(sdDist, 1e-4);
    float f1 = 1.0 - clamp(dot(n, V), 0.0, 1.0);
    float fres = f1 * f1 * f1;
    vec3 skyTint = uTrilight > 0.5 ? uAmbientSky : uAmbient;
    lit += albedo * skyTint * (fres * (0.22 + 0.38 * clamp(uSunScale, 0.0, 1.0)) * smoothstep(-0.2, 0.7, n.y));
    if (diff > 0.0) {
      vec3 H = normalize(uLightDir + V);
      float lum = dot(albedo, vec3(0.2126, 0.7152, 0.0722));
      float nh = max(dot(n, H), 0.0);
      float nh2 = nh * nh; float nh4 = nh2 * nh2; float nh8 = nh4 * nh4; float nh16 = nh8 * nh8;
      float spec = (nh16 * nh8 * nh4) * mix(0.05, 0.24, smoothstep(0.08, 0.45, lum));
      lit += uSunColor * (uSunScale * (diff / max(ndl, 1e-4)) * spec);
    }
  }
  outColor = vec4(elFinish(lit, vWorldPos), 1.0);
}`,rt=`#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vColor;
in float vDist;
uniform vec3 uLightDir;
uniform vec3 uAmbient;
uniform float uSunScale;
uniform vec3 uSunColor;
uniform vec3 uMoonDir;
uniform float uMoonScale;
uniform vec3 uMoonColor;
uniform vec3 uFogColor;
uniform float uFogStart;
uniform float uFogEnd;
uniform float uRimStart;
uniform float uRimEnd;
uniform float uHazeHold;
uniform vec4 uSunFogDir;      // STAGE1: xyz unit dir toward sun, w glow strength
uniform vec3 uSunFogColor;    // STAGE1: display-space warm sun scatter colour
uniform vec3 uSeaAmbient;     // AUDIT FAR-SEA1 L1: the frame's light as the host gave it - the water surface's own space
uniform vec3 uSeaSunColor;
uniform vec3 uSeaMoonColor;
${te}
${e}
${xe}
${_e}
${X}
out vec4 outColor;
void main() {
  // PERF2 / AUDIT FAR-SEA1 P1: at the far plane by the pass's depthRange(1, 1) - the depth test runs before the shader
  float ex = uELExposure * elAdapt();   // EL4
  vec3 n = normalize(vNormal);
  float diff = max(dot(n, uLightDir), 0.0);
  float mdiff = uMoonScale > 0.0 ? max(dot(n, uMoonDir), 0.0) : 0.0;
  float sun = ringSun();   // OW-HORIZON: the clouds' shadow where their map knows the ground, the far law past it
  vec3 lit = mix(elDecode(vColor) * (uAmbient + uSunColor * (sun * diff) + uMoonColor * (uMoonScale * mdiff)), elDecode(vCanopy) * floraLight(uAmbient, uSunColor, sun, uMoonColor, uMoonScale) * floraGrain(vWorld.xz), vFlora);   // FAR-FLORA: the canopy over the ground, lit as the trees are near
  vec3 shown = elEncode(elTonemapRGB(lit * ex));   // HQ1
  // FAR-SEA1: the sea is the water's own - and the water surface is a classic-space program on every lane, so the sea
  // beside it is summed in the same space, from the same light (AUDIT FAR-SEA1 L1: its body and its glints, not the
  // ground's through the tonemap and the eye); the land pays nothing for it
  float sea = vSea * uSeaLook;
  if (sea > 0.0) shown = mix(shown, ringSea(uSeaAmbient, uSeaSunColor, uSeaMoonColor, sun), sea);
  // EL-DISTANCE: the ring fades into the fog in DISPLAY space, as elFinish and the classic ring do - mixed in linear
  // it reached the fog colour long before the streamed ground beside it (FAR-SEA1: the horizon's one law)
  float rh = ringHaze(horizonHazeOf(uFogLaw, vDist, uFogStart, uFogEnd, uRimStart, uRimEnd, summitHold(uHazeHold, vDist)));
  vec3 col = mix(shown, uFogColor, rh);   // BANTHA1: and the jungle's haze; AUDIT FB1031 L2: a weather's own factor
  if (uSunFogDir.w > 0.0) {
    vec3 rdir = normalize(vWorld - uEye);
    float s = max(dot(rdir, uSunFogDir.xyz), 0.0);
    float s2 = s * s; float s4 = s2 * s2;
    col = clamp(col + (uSunFogColor - uFogColor) * (s4 * s4 * uSunFogDir.w * rh), 0.0, 1.0);
  }
  outColor = vec4(col + (bayer4(gl_FragCoord.xy) - ${v}) / 255.0, 1.0);   // EL6: the ring's sky gradient, dithered at the byte
}`,$=Object.freeze({key:`enhanced-lighting`,meshFs:Ze,bbFs:Qe,bbVs:$e,terrainFs:tt,charFs:nt,decalFs:et,farRingFs:rt,shadows:!0,air:!0,maxLights:48,decode3:Ge,decodeN:Ke,scatterDensity:qe,scatter:z,scatterDensityMax:Ie,tonemapGlsl:K,scatterGlsl:q});function it(e,n=globalThis.location?.search??``){let r=U(n);return e.setLightingLane(r?$:null),r&&(e.setExposure(W(n)),e.setAir(me(n)),e.setContact?.(de(n)),e.setClusters?.(t(n)),e.setShadowCache?.(l(n)),e.setVolumetrics?.(Le(n)),e.setHaze?.(Re(n))),r}function at(e,t){return e?new Float32Array([t[0]*V,t[1]*V,t[2]*V]):t}function ot(e,t,n=null){if(!e||!t?.color)return t;let r=t.color;if(n){n.mode=t.mode,n.density=t.density,n.start=t.start,n.end=t.end;for(let e=0;e<3;e++)n.color[e]=r[e]*V;return n}return{...t,color:[r[0]*V,r[1]*V,r[2]*V]}}function st(e,t,n=null){if(!e||!t)return t;if(n){for(let e=0;e<3;e++)n.sky[e]=t.sky[e]*V,n.equator[e]=t.equator[e]*V,n.ground[e]=t.ground[e]*V;return n}let r=e=>[e[0]*V,e[1]*V,e[2]*V];return{sky:r(t.sky),equator:r(t.equator),ground:r(t.ground)}}function ct(e,t){if(!e)return t;let n=t[1];return new Float32Array([H[0]*n,H[1]*n,H[2]*n])}var lt=.5,ut=Object.freeze({adaptKey:.12,adaptMax:1.2});function dt(e,t,n){if(!e)return[t[0]*n,t[1]*n,t[2]*n];let r=t[0]===1&&t[1]===1&&t[2]===1?H:t,i=n*lt;return[r[0]*i,r[1]*i,r[2]*i]}function ft(e){return e?ut:null}export{it as _,$ as a,ot as c,W as d,We as f,ct as g,dt as h,X as i,st as l,ft as m,J as n,K as o,Ue as p,R as r,at as s,Y as t,U as u};