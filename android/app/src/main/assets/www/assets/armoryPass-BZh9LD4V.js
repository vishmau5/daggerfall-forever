import{n as e,t}from"./glProgram-BzEJvude.js";import{cg as n,fp as r,og as i,sp as a,ug as o}from"./professionLaw-CLLeexm-.js";import{t as s}from"./labGrass-DlXoDron.js";import{c,t as l}from"./guildArmsBook-CU2FMu-D.js";import{E as u,g as d,p as f,r as p}from"./auraRing-BG5ZqPVZ.js";import{i as m,r as h}from"./guildCrestArt-B_OvfGMu.js";import{c as g,n as _,r as v}from"./armoryPose-DEVI4BT2.js";var y=.035,b=2.5,x=.8,S=Object.freeze({beat:1,halo:1/6,sigil:1/8,orbit:1/24,spark:1/4,crest:1/6,band:1/4,prism:1/20,glint:1/5}),C=Object.freeze({burningcrown:Object.freeze({brow:.015,band:.05,r:.13,flame:.27,tip:.075}),eternalhalo:Object.freeze({lift:.05,r:.165,tilt:.3,orbit:1.12,bob:.03,mote:.013})}),w=Object.freeze([`torso`,`arms`,`legs`]),T=0,E=1,D=2,O=Object.freeze(Object.fromEntries(a.map((e,t)=>[e.key,t]))),k=Object.freeze({at:_.at,tall:.07,r:.066,size:.058,off:.004,halo:.09,lift:.03}),A=O.insigniaarmlet,j=Object.freeze([Object.freeze({seg:`upper`,at:.28,len:.08,r:.018,turn:.1,lean:.7}),Object.freeze({seg:`upper`,at:.55,len:.11,r:.022,turn:.65,lean:.55}),Object.freeze({seg:`upper`,at:.8,len:.065,r:.015,turn:-.5,lean:.85}),Object.freeze({seg:`fore`,at:.3,len:.095,r:.019,turn:.35,lean:.6}),Object.freeze({seg:`fore`,at:.62,len:.07,r:.016,turn:-.3,lean:.8})]),M=.045,N=Object.freeze([Object.freeze([.55,.32,1]),Object.freeze([.22,.85,.95]),Object.freeze([1,.38,.72])]),P=.85,F=O.crystalspurs,ee=j.map(e=>Math.tan(e.turn)),I=e=>`vec3(${e.map(e=>e.toFixed(3)).join(`, `)})`,L=e=>{let t=Math.round(1/e);return Math.abs(t*e-1)<1e-12?`/ ${t.toFixed(1)}`:`* ${e}`},R=`#version 300 es
precision highp float;
precision highp int;
`,z=`
const float TAU = 6.283185307179586;
uniform int uPiece;
uniform int uMesh;
uniform int uPart;
uniform vec3 uA, uB, uN, uU, uVel;
uniform vec2 uR;
uniform float uTime, uSeed, uScale, uSize, uGain, uFace;
float hk(float p) { p = fract(p * 0.1031 + uSeed); p *= p + 33.33; p *= p + p; return fract(p); }
`,te=`${R}layout(location = 0) in vec2 aP;
uniform mat4 uVP;
uniform vec3 uCamPos, uCamRight, uCamUp;
uniform float uLift;
uniform vec4 uTrail[8];
out vec2 vArm;   // the surface's point; the fragment hands it on as vP
out vec3 vWorld;
out vec4 vS;
${z}${`
vec2 lifeOf(float k, float L) { float x = (uTime + hk(k + 1.0) * L) / L; return vec2(fract(x), mod(floor(x), ${120 .toFixed(1)} / L)); }
vec3 ringOut(vec3 up, float ang) { vec3 n1 = normalize(uN - up * dot(uN, up)); vec3 n2 = cross(up, n1); return n1 * cos(ang) + n2 * sin(ang); }
vec4 cardAt(float k, out vec4 info) {
  info = vec4(0.0, 0.0, 1.0, 0.0);
  if (uPiece == 0 || uPiece == 5) {
    if (uPart == 1) { info = vec4(0.0, 1.0, 1.0, 0.0); return vec4(uA, uSize * (0.85 + 0.15 * sin(TAU * uTime ${L(S.spark)}))); }   // the Origin's spark
    if (uPiece == 0) {   // embers lifting off the horns' points
      float L = 2.0 + mod(k, 3.0); vec2 lf = lifeOf(k, L);
      float ang = TAU * floor(hk(lf.y * 7.0 + k * 3.1) * 7.0) / 7.0;
      vec3 drift = (cross(uU, uN) * sin(k * 1.7 + lf.x * 3.0) + uN * cos(k * 2.3 + lf.x * 2.0)) * 0.05 * lf.x;
      info = vec4(lf.x, 0.0, 1.0 - lf.x, 0.0);
      return vec4(uA + ringOut(uU, ang) * uR.x * 0.62 + uU * (uR.y * 0.85 + lf.x * 0.32 * uScale) + drift * uScale, 0.02 * uScale * (1.0 - 0.5 * lf.x));
    }
    float ang = TAU * (k / ${12 .toFixed(1)} * 1.5 + uTime ${L(S.orbit)});   // motes orbiting the halo
    info = vec4(0.5, 0.0, 0.6 + 0.4 * sin(TAU * (uTime ${L(S.halo)} + k / 8.0)), 0.0);
    return vec4(uA + ringOut(uU, ang) * uR.x * ${C.eternalhalo.orbit.toFixed(2)} + uU * ${C.eternalhalo.bob.toFixed(2)} * uScale * sin(TAU * (uTime ${L(S.halo)} + k / 8.0)), ${C.eternalhalo.mote.toFixed(3)} * uScale);
  }
  if (uPiece == 1 || uPiece == 6) {
    if (uPart == 1) { info = vec4(0.0, 1.0, 1.0, 0.0); return vec4(uA, uSize); }   // the glow at the heart
    float age = fract(uTime ${L(S.beat)} + uSeed), beat = mod(floor(uTime ${L(S.beat)} + uSeed), ${(120*S.beat).toFixed(1)});
    float ang = TAU * (k / 8.0 + hk(beat + k) * 0.12);
    vec3 right = normalize(cross(uU, uN));
    vec3 dir = normalize(right * cos(ang) + uU * sin(ang) * 0.8 + uN * 0.9);
    info = vec4(age, 0.0, age < 0.7 ? (1.0 - age / 0.7) : 0.0, 0.0);
    return vec4(uA + (dir * age * 0.22 + uU * age * age * 0.06) * uScale, 0.016 * uScale * (1.0 - age));
  }
  if (uPiece == 2 || uPiece == 7) {
    float L = uPiece == 2 ? 2.0 + mod(k, 3.0) : 1.5 + 0.5 * mod(k, 2.0); vec2 lf = lifeOf(k, L);
    if (uPiece == 2) {   // ash falling off the chains
      vec3 base = mix(uA, uB, hk(lf.y * 5.3 + k * 1.9)) + ringOut(normalize(uB - uA), hk(k + lf.y) * TAU) * uR.x;
      info = vec4(lf.x, 0.0, 1.0 - lf.x, 0.0);
      return vec4(base + (vec3(0.0, -lf.x * 0.42, 0.0) + uN * 0.03 * sin(lf.x * 6.0 + k)) * uScale, 0.015 * uScale);
    }
    vec3 axis = normalize(uB - uA);   // wisps trailing the bands
    vec3 base = mix(uA, uB, 0.5) + ringOut(axis, TAU * (k / 8.0 + hk(lf.y + k))) * uR.x;
    info = vec4(lf.x, 0.0, (1.0 - lf.x) * (0.45 + 0.55 * uGain), 0.0);
    return vec4(base + (-uVel * lf.x * 0.3 + vec3(0.0, lf.x * 0.12, 0.0)) * uScale, 0.02 * uScale * (1.0 - 0.6 * lf.x));
  }
  if (uPiece == 3 && uPart == 1) {   // the footfall embers
    vec4 tr = uTrail[int(k)];
    if (tr.w < 0.0 || tr.w > 1.0) return vec4(0.0);
    info = vec4(tr.w, 2.0, 1.0 - tr.w, 0.0);
    return vec4(tr.xyz + vec3(0.0, 0.02, 0.0), 0.07 * uScale * (1.0 - 0.6 * tr.w));
  }
  if (uPiece == 3 || uPiece == 8) {   // sparks rising off the shins
    float L = 1.0 + mod(k, 2.0); vec2 lf = lifeOf(k, L);
    vec3 axis = normalize(uB - uA);
    vec3 base = mix(uA, uB, hk(lf.y * 3.7 + k) * 0.7) + ringOut(axis, hk(k * 1.3 + lf.y) * TAU) * uR.x * 1.1;
    info = vec4(lf.x, 0.0, (1.0 - lf.x) * (0.35 + 0.65 * uGain), 0.0);
    return vec4(base + vec3(0.0, lf.x * 0.36, 0.0) * uScale + uN * 0.03 * sin(k + lf.x * 5.0) * uScale, 0.013 * uScale);
  }
  return vec4(0.0);
}
`}
void main() {
  vec3 p;
  if (uMesh == ${T}) {   // a tube round the segment uA..uB, its radius uR.x at uA and uR.y at uB, u = 0 toward uN
    vec3 ax = uB - uA; float L = max(length(ax), 1e-4); vec3 t = ax / L;
    vec3 n1 = uN - t * dot(uN, t);
    n1 = length(n1) > 1e-3 ? normalize(n1) : normalize(cross(t, abs(t.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
    vec3 n2 = cross(t, n1);
    float a = aP.x * TAU;
    vec3 nrm = n1 * cos(a) + n2 * sin(a);
    p = uA + ax * aP.y + nrm * mix(uR.x, uR.y, aP.y);
    vArm = aP;
    vS = vec4(dot(nrm, normalize(uCamPos - p)), L, 0.0, 0.0);
  } else {
    float k = floor(aP.x * 0.5); vec2 c = vec2(aP.x - 2.0 * k, aP.y) * 2.0 - 1.0;
    vArm = c;
    if (uMesh == ${D}) {   // a decal facing uN, its up uU, a half-width uSize
      vec3 right = normalize(cross(uU, uN)), up = normalize(cross(uN, right));
      p = uA + (right * c.x + up * c.y) * uSize;
      vS = vec4(0.0);
    } else {
      vec4 info; vec4 cs = cardAt(k, info);
      p = cs.xyz + (uCamRight * c.x + uCamUp * c.y) * cs.w;
      vS = info;
    }
  }
  p += normalize(uCamPos - p) * uLift;   // THE CARD LAW: a sprite's pieces on the card's near side
  vWorld = p;
  gl_Position = uVP * vec4(p, 1.0);
}
`,ne=`
vec3 eternalRamp(float v) {
  vec3 c = mix(${I(f.deep)}, ${I(f.blue)}, smoothstep(0.08, 0.4, v));
  c = mix(c, ${I(f.violet)}, smoothstep(0.4, 0.65, v));
  c = mix(c, ${I(f.heart)}, smoothstep(0.65, 0.85, v));
  return mix(c, ${I(f.core)}, smoothstep(0.85, 1.0, v));
}
vec3 ramp(float v) { return uPiece < 5 ? fireRamp(v) : eternalRamp(v); }
float beatAt(float ph, float c, float w) { float d = abs(fract(ph - c + 0.5) - 0.5); return exp(-d * d / (w * w)); }
float heartBeat() { float ph = fract(uTime ${L(S.beat)} + uSeed); return beatAt(ph, 0.08, 0.07) + 0.6 * beatAt(ph, 0.32, 0.08); }   // each wearer's heart its own beat
// a soft round card: an ember, a mote, a spark; a star for the Origin's spark
vec3 cardLight() {
  float d = length(vP);
  if (vS.y > 0.5 && vS.y < 1.5) {
    if (uPiece == 5) { float star = max(exp(-abs(vP.x) * 14.0 - abs(vP.y) * 2.6), exp(-abs(vP.y) * 14.0 - abs(vP.x) * 2.6)) + exp(-d * d * 9.0); return ramp(0.92) * star * 0.9; }
    float g = exp(-d * d * 4.0) * (1.0 - smoothstep(0.7, 1.0, d));
    float beat = uPiece == 1 ? heartBeat() : 0.6;
    return ramp(0.55 + 0.2 * beat) * g * (0.18 + 0.22 * beat) * uFace;
  }
  float e = pow(max(1.0 - d, 0.0), 2.0) * vS.z;
  if (uPiece == 2) return mix(vec3(0.1, 0.09, 0.085), fireRamp(0.62), (1.0 - smoothstep(0.2, 0.75, vS.x))) * e * 0.8;   // ash: an ember greying as it falls
  if (vS.y > 1.5) return fireRamp(0.85 - 0.55 * vS.x) * e * (0.85 + 0.15 * sin(TAU * (uTime * 2.0 + vS.x))) * 0.9;   // a footfall ember burning out
  return ramp(0.95 - 0.55 * vS.x) * e * (uPiece == 1 ? uFace : 1.0);
}
// two nearest cell distances of a periodic Voronoi lattice - the edges between its cells are where d.y - d.x is small
vec2 cellsP(vec2 p, vec2 per) {
  vec2 i = floor(p), f = fract(p), d = vec2(8.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)), c = mod(i + g, per);
    float e = length(g + vec2(h21(c), h21(c + 17.3)) * 0.8 + 0.1 - f);
    d = e < d.x ? vec2(e, d.x) : vec2(d.x, min(d.y, e));
  }
  return d;
}
float lineAt(float d, float w) { return 1.0 - smoothstep(w * 0.4, w, abs(d)); }
// CROWN OF THE BURNING DOOR: a circlet of molten iron (part 0) - two rims, rivets, a glint running round - and over it
// horns of flame, tall and short by turns (part 2), with the Door itself at the brow: a pointed arch of white fire, the
// Deadlands burning through it
vec3 crownLight() {
  float u = vP.x, v = vP.y;
  float n = fbmP(vec2(u * 28.0, v * 2.5 - uTime * 2.4), vec2(28.0, 288.0));
  float uf = abs(fract(u + 0.5) - 0.5);   // 0 at the brow, 0.5 at the back
  if (uPart == 0) {
    float rims = exp(-pow((v - 0.14) / 0.08, 2.0)) + exp(-pow((v - 0.86) / 0.08, 2.0));
    float rivet = pow(max(cos(TAU * 14.0 * u), 0.0), 30.0) * exp(-pow((v - 0.5) / 0.14, 2.0)) * smoothstep(0.03, 0.06, uf);
    float gd = abs(fract(u - uTime ${L(S.spark)} + 0.5) - 0.5), glint = exp(-gd * gd * 900.0) * (0.4 + 0.6 * rims);
    float key = exp(-pow(uf / 0.025, 2.0)) * (1.0 - smoothstep(0.6, 1.0, v));   // the Door's sill, the circlet's front
    float heat = 0.28 + 0.16 * n + 0.42 * rims + 0.5 * rivet + 0.45 * glint + 0.4 * key;
    return fireRamp(clamp(heat, 0.0, 1.0)) * (0.55 + 0.45 * (1.0 - abs(vS.x))) * (0.35 + 0.65 * smoothstep(0.25, 0.6, heat));
  }
  float circ = TAU * (0.133 - 0.058 * v), y = v * 0.27, x = uf * circ;   // metres across from the brow and up the horns
  float wob = (n - 0.5) * 0.35 * v;
  float dT = abs(fract(u * 7.0 + 0.5 + wob) - 0.5) / 7.0, dS = abs(fract(u * 7.0 + wob) - 0.5) / 7.0;   // the nearest tall horn, and short
  float hT = 0.8 + 0.2 * vnoiseP(vec2(floor(u * 7.0 + 0.5), uTime * 1.5), vec2(7.0, 180.0));
  float hS = 0.42 + 0.14 * vnoiseP(vec2(floor(u * 7.0) + 11.0, uTime * 1.5), vec2(7.0, 180.0));
  float wT = 0.034 * pow(max(1.0 - v / hT, 0.0), 0.75) + 0.002, wS = 0.026 * pow(max(1.0 - v / hS, 0.0), 0.8) + 0.002;
  float tall = (1.0 - smoothstep(wT * 0.25, wT, dT)) * step(v, hT) * smoothstep(0.05, 0.09, x);   // none where the Door stands
  float stub = (1.0 - smoothstep(wS * 0.25, wS, dS)) * step(v, hS);
  float core = max(tall * (1.0 - smoothstep(0.0, wT * 0.45, dT)), stub * (1.0 - smoothstep(0.0, wS * 0.45, dS)));
  float low = (1.0 - smoothstep(0.0, 0.32, v)) * (0.35 + 0.65 * n);
  float heat = max(max(tall * (0.82 - 0.62 * v / hT), stub * (0.72 - 0.55 * v / hS)) * (0.75 + 0.3 * n) + 0.22 * core, low * 0.6);
  // THE DOOR: straight jambs to 0.09 m, then a pointed arch to 0.17 m; its frame white-hot, the Deadlands swirling in it
  float jamb = 0.042 * (y < 0.09 ? 1.0 : pow(max(1.0 - (y - 0.09) / 0.08, 0.0), 0.6));
  float frame = lineAt(x - jamb, 0.007) * step(y, 0.17) + lineAt(y - 0.006, 0.006) * step(x, 0.042);
  float inside = step(x, jamb) * step(y, 0.17);
  float swirl = fbmP(vec2(u * 56.0 + v * 6.0, v * 5.0 - uTime * 2.4), vec2(56.0, 288.0));
  heat = max(heat * (1.0 - inside), max(frame * (0.88 + 0.12 * n), inside * (0.25 + 0.55 * swirl * swirl)));
  return fireRamp(clamp(heat, 0.0, 1.0)) * smoothstep(0.02, 0.15, heat) * 0.85;
}
// EMBER HEART: a coal crusted in plates, molten in their cracks, beating; veins of fire running out from it across the
// ribs, a pulse along them each beat, and fine capillaries off them
vec3 heartLight() {
  float r = length(vP), a = atan(vP.y, vP.x) / TAU + 0.5;
  float beat = heartBeat();
  float coal = 1.0 - smoothstep(0.08, 0.36, r);
  vec2 cd = cellsP(vec2(a * 9.0, r * 7.0), vec2(9.0, 64.0));
  float crack = 1.0 - smoothstep(0.02, 0.1, cd.y - cd.x);
  float plate = 0.32 + 0.18 * vnoiseP(vec2(a * 24.0, r * 6.0), vec2(24.0, 64.0));
  float coalHeat = mix(plate * (0.7 + 0.3 * beat), 0.72 + 0.28 * beat, crack) + 0.35 * (1.0 - smoothstep(0.0, 0.14, r)) * beat;
  float ridge = 1.0 - abs(2.0 * vnoiseP(vec2(a * 9.0, r * 4.0 + 3.0), vec2(9.0, 64.0)) - 1.0);
  float fine = 1.0 - abs(2.0 * vnoiseP(vec2(a * 23.0, r * 9.0 + 7.0), vec2(23.0, 128.0)) - 1.0);
  float reach = (1.0 - smoothstep(0.3, 0.98, r)) * smoothstep(0.14, 0.32, r);
  float veins = pow(ridge, 9.0) * reach, caps = pow(fine, 22.0) * (1.0 - smoothstep(0.35, 0.9, r)) * smoothstep(0.2, 0.4, r);
  float wave = pow(0.5 + 0.5 * cos(TAU * (r * 1.6 - uTime ${L(S.beat)} - uSeed)), 3.0);
  float ribY = vP.y + 0.42 * vP.x * vP.x, ribs = exp(-pow((fract(ribY * 3.4) - 0.5) / 0.05, 2.0)) * smoothstep(0.32, 0.55, abs(vP.x)) * (1.0 - smoothstep(0.75, 0.95, r));
  float heat = max(coal * coalHeat, max(veins * (0.3 + 0.45 * wave + 0.25 * beat), max(caps * (0.22 + 0.4 * wave), ribs * wave * 0.32)));
  return fireRamp(heat) * smoothstep(0.03, 0.12, heat) * uFace * 0.92;
}
// ASHBOUND BRACERS: a chain of iron wound round the limb - its links by turns flat (an oval) and edge-on (a bar) -
// molten inside, a fire running along it; here and there a link gone to dull coal, and a smoulder on the limb between
vec3 chainLight() {
  float u = vP.x, v = vP.y, L = vS.y;
  float turns = max(1.0, floor(L / 0.075));
  float p = u + v * turns, across = fract(p) - 0.5, S = (u - floor(p)) * 14.0;   // across the strand in pitches; along it in links
  float le = S - 2.0 * floor(S * 0.5 + 0.5), lo = S - 1.0 - 2.0 * floor((S - 1.0) * 0.5 + 0.5);
  float ed = length(vec2(le / 1.05, across / 0.36));
  float ring = lineAt(ed - 0.8, 0.22), rim = lineAt(ed - 0.8, 0.08);
  float bar = (1.0 - smoothstep(0.06, 0.11, abs(across))) * (1.0 - smoothstep(0.7, 0.9, abs(lo)));
  float link = floor(S * 0.5 + 0.5) * 2.0 + (bar > ring ? 1.0 : 0.0);
  float cool = step(0.84, h21(vec2(link, floor(p))));
  float run = 0.5 + 0.5 * cos(TAU * (S / 28.0 - uTime / 2.0));
  float n = vnoiseP(vec2(u * 16.0, v * 8.0 - uTime * 1.5), vec2(16.0, 180.0));
  float chain = max(ring, bar);
  float heat = chain * mix(0.42 + 0.3 * run + 0.18 * n, 0.24 + 0.06 * n, cool) + 0.22 * max(rim, bar * 0.7) * (1.0 - cool) + 0.05 * n;
  return fireRamp(clamp(heat, 0.0, 1.0)) * (chain * 1.1 + 0.06 * n) * (0.6 + 0.4 * (1.0 - abs(vS.x)));
}
// CINDERSTRIDE: a ring of cracked coal at the ankle and two sheets of flame licking up the shin from it, a hot core
// in each tongue. ETERNAL GREAVES: blue-violet flame from the foot to the knee, under a lattice of light winding up the
// leg and a band at the knee with the Origin's spark at its front
vec3 legLight() {
  float u = vP.x, v = vP.y;
  bool eternal = uPiece == 8;
  float twist = eternal ? v * 0.6 : 0.0;
  float n = fbmP(vec2((u + twist) * 20.0, v * 2.0 - uTime * 2.4), vec2(20.0, 288.0));
  float n2 = fbmP(vec2((u - twist) * 13.0 + 5.0, v * 1.5 - uTime * 2.4), vec2(13.0, 288.0));
  float tongues = pow(0.5 + 0.5 * cos(TAU * ((u + twist) * 7.0 + n * 0.6)), 1.5);
  float h = (eternal ? 0.95 : 0.72) * (0.42 + 0.5 * tongues * n + 0.3 * n);
  float h2 = (eternal ? 0.7 : 0.55) * (0.4 + 0.6 * n2);   // the second sheet, lower and slower
  float edge = h - v, edge2 = h2 - v;
  float flame = smoothstep(0.0, 0.12, edge) * smoothstep(0.0, 0.14, v);   // none of it where the leg meets the ground
  float flame2 = smoothstep(0.0, 0.1, edge2) * smoothstep(0.0, 0.14, v) * 0.55;
  float core = pow(tongues, 3.0) * smoothstep(0.1, 0.4, edge) * 0.25;
  float top = eternal ? 0.68 : 0.95;   // AUDIT ARMORY: the greaves short of the Eternal's white core - their near and far sides add
  float heat = clamp(max(edge / max(h, 0.05) * (eternal ? 0.8 : 1.05) + 0.15 * n + core, edge2 / max(h2, 0.05) * 0.7), 0.0, top);
  vec3 c = ramp(heat) * max(flame, flame2) * (eternal ? 0.6 : 0.8);
  if (!eternal) {
    vec2 cd = cellsP(vec2(u * 26.0, v * 9.0), vec2(26.0, 64.0));
    float ring = exp(-pow((v - 0.17) / 0.05, 2.0)), crack = 1.0 - smoothstep(0.02, 0.09, cd.y - cd.x);
    c += fireRamp(0.3 + 0.55 * crack + 0.12 * n) * ring * (0.3 + 0.7 * crack) * 0.7;
  } else {
    float l1 = lineAt(fract(u * 3.0 + v * 2.2 + 0.5) - 0.5, 0.035), l2 = lineAt(fract(u * 3.0 - v * 2.2 + 0.5) - 0.5, 0.035);
    float lattice = max(l1, l2) * smoothstep(0.12, 0.2, v) * (1.0 - smoothstep(0.82, 0.88, v));
    float knee = lineAt(v - 0.9, 0.035), uf = abs(fract(u + 0.5) - 0.5);
    float star = exp(-pow(uf / 0.012, 2.0) - pow((v - 0.9) / 0.09, 2.0) * 0.4) + exp(-pow(uf / 0.05, 2.0) - pow((v - 0.9) / 0.02, 2.0));
    float dd = abs(fract(u * 3.0 + v * 2.2 - uTime ${L(S.halo)} + 0.5) - 0.5);
    c += eternalRamp(0.58 + 0.2 * exp(-dd * dd * 60.0)) * lattice * 0.38 + eternalRamp(0.6) * knee * 0.45 + eternalRamp(0.85) * min(star, 1.0) * 0.5;
  }
  return c;
}
// ETERNAL HALO: a band of blue-violet fire between two bright rims, the Origin's runes round it, a comet of light running
// round with its tail. ETERNAL ARMLETS: the same band low on the arm, a chain of diamonds engraved on it, flames licking
// up off its upper rim
vec3 ringLight() {
  float u = vP.x, v = vP.y;
  bool halo = uPiece == 5;
  float n = fbmP(vec2(u * 40.0, v * 2.0 - uTime * 2.4), vec2(40.0, 288.0));
  float s = fract(u - uTime ${L(S.halo)});
  float comet = exp(-s * 14.0) * 0.85 + exp(-pow(min(s, 1.0 - s) / 0.012, 2.0)) * 0.6;
  if (halo) {
    float rims = lineAt(v - 0.12, 0.1) + lineAt(v - 0.88, 0.1);
    float g = floor(u * 36.0), gx = fract(u * 36.0) - 0.5, gy = v - 0.5, kind = floor(h21(vec2(g, 3.0)) * 3.0);
    float rune = kind < 1.0 ? lineAt(gx, 0.09) * (1.0 - smoothstep(0.18, 0.26, abs(gy)))   // a stroke
      : kind < 2.0 ? lineAt(abs(gx) * 1.6 + abs(gy) - 0.28, 0.07)   // a diamond
      : exp(-(gx * gx + gy * gy) / 0.006);   // a point
    float heat = 0.26 + 0.2 * n + 0.32 * rims + 0.34 * rune + 0.5 * comet;
    return eternalRamp(clamp(heat, 0.0, 1.0)) * (0.45 + 0.55 * (1.0 - abs(vS.x))) * 0.85;
  }
  float bandV = v / 0.4, inBand = step(v, 0.4);
  float rims = lineAt(bandV - 0.12, 0.12) + lineAt(bandV - 0.88, 0.12);
  float dx = abs(fract(u * 16.0) - 0.5), diamond = lineAt(dx * 1.5 + abs(bandV - 0.5) - 0.32, 0.08);
  float band = inBand * (0.22 + 0.18 * n + 0.38 * rims + 0.32 * diamond + 0.42 * comet);
  float flick = smoothstep(0.36, 0.44, v) * (1.0 - smoothstep(0.44, 0.66 + 0.34 * n, v));   // flames licking up off the band
  float heat = max(band, flick * (0.3 + 0.32 * n + 0.3 * comet));
  return eternalRamp(clamp(heat, 0.0, 0.9)) * max(inBand, flick) * (0.45 + 0.55 * (1.0 - abs(vS.x))) * 0.62;
}
// ETERNAL SIGIL: the Origin's ouroboros - a dragon of light in scales biting its own tail, its eye bright - round the
// spark, a ring of runes inside it and rays turning slowly out from the spark; ticks at the rim. On the chest and the back
vec3 sigilLight() {
  float r = length(vP), a = atan(vP.y, vP.x) / TAU + 0.5;
  float ga = fract(a - 0.25 + 0.5) - 0.5;   // round from the mouth: the head just past it, the tail just before
  float head = exp(-pow((ga - 0.06) / 0.03, 2.0)), taper = (1.0 - smoothstep(-0.22, -0.02, ga)) * step(ga, 0.0) + step(0.0, ga);
  float w = 0.055 * (0.35 + 0.65 * taper + 0.7 * head) * step(0.012, abs(ga) + step(0.0, ga) * 0.02);
  float across = (r - 0.62) / max(w, 1e-3);
  float body = 1.0 - smoothstep(0.7, 1.0, abs(across));
  float t = a * 48.0, sx = fract(t) - 0.5, scale = lineAt(across - (-0.6 + 1.1 * (1.0 - 4.0 * sx * sx)), 0.2) * body;
  float edgeL = lineAt(abs(across) - 0.85, 0.2) * body;
  float eye = exp(-(pow((ga - 0.075) * 3.9 / 0.08, 2.0) + pow((across - 0.35) / 0.25, 2.0)));
  float dd = abs(fract(a - uTime ${L(S.sigil)} + 0.5) - 0.5), run = exp(-dd * dd * 120.0);
  float ring = body * (0.32 + 0.3 * run) + scale * 0.32 + edgeL * 0.35 + eye * 1.1;
  float ticks = exp(-pow((r - 0.82) / 0.03, 2.0)) * pow(max(cos(TAU * 12.0 * a), 0.0), 24.0);
  float rg = floor(a * 24.0), rx = fract(a * 24.0) - 0.5, ry = (r - 0.44) / 0.05;
  float runes = (h21(vec2(rg, 9.0)) < 0.5 ? lineAt(rx, 0.12) * (1.0 - smoothstep(0.6, 0.9, abs(ry))) : lineAt(abs(rx) * 1.4 + abs(ry) * 0.5 - 0.3, 0.1)) * (1.0 - smoothstep(0.9, 1.3, abs(ry)));
  float ra = fract(a * 8.0 + uTime ${L(S.orbit)}) - 0.5, rays = exp(-pow(ra / 0.02, 2.0)) * smoothstep(0.08, 0.16, r) * (1.0 - smoothstep(0.2, 0.36, r));
  float star = max(exp(-abs(vP.x) * 16.0 - abs(vP.y) * 3.5), exp(-abs(vP.y) * 16.0 - abs(vP.x) * 3.5)) * (1.0 - smoothstep(0.0, 0.5, r));
  float heat = ring + ticks * 0.6 + runes * 0.4 + rays * 0.35 + star * (0.75 + 0.25 * sin(TAU * uTime ${L(S.spark)}));
  return eternalRamp(0.3 + 0.7 * min(heat, 1.0)) * min(heat, 1.2) * uFace * 0.85;
}
// THANKS-POST: CRYSTAL SPURS - a cone of crystal, six facets round it lit by the eye, its colour turning slowly through the
// prism from root to tip (each spur its own phase, uPart), its tip brightest, a glint running up its edges now and then
vec3 prism(float h) {
  float x = fract(h) * 3.0;
  vec3 a = ${I(N[0])}, b = ${I(N[1])}, c = ${I(N[2])};
  return x < 1.0 ? mix(a, b, smoothstep(0.0, 1.0, x)) : x < 2.0 ? mix(b, c, smoothstep(1.0, 2.0, x)) : mix(c, a, smoothstep(2.0, 3.0, x));
}
vec3 crystalLight() {
  float f = vP.x * 6.0, facet = floor(f);
  float lit = 0.3 + 0.7 * clamp(vS.x, 0.0, 1.0) * (0.75 + 0.25 * sin(facet * 2.1 + 1.3));
  float edge = lineAt(min(fract(f), 1.0 - fract(f)), 0.08);
  float h = uTime ${L(S.prism)} + uSeed + float(uPart) * 0.17 + vP.y * 0.35;
  float tip = smoothstep(0.5, 1.0, vP.y);
  float run = fract(uTime ${L(S.glint)} + float(uPart) * 0.29), g = (vP.y - run * 1.4 + 0.2) / 0.08, glint = exp(-g * g) * edge;   // AUDIT lane 3: never pow() of a negative
  return (prism(h) * (lit * (0.45 + 0.55 * tip) + edge * 0.25) + vec3(1.0) * glint * 0.6) * ${P.toFixed(2)};
}
`,B=`${R}in vec2 vArm;
vec2 vP;   // the point every look answers (main sets it)
in vec3 vWorld;
in vec4 vS;
uniform float uKindle;
uniform sampler2D uArms;
uniform float uMirror;   // AUDIT GUILD-SHOP R3: -1 under a mirrored projection (the game's mirrorProjectionX), so the crest reads true
uniform vec3 uInk, uField;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform float uPixel;   // 1 the light cut to the auras' levels - the pass sets it; 0 as drawn
uniform vec4 uClip;     // a sprite's arm piece kept where uClip.xyz . p + uClip.w >= 0 (armClip) - 0 keeps all
out vec4 o;
${s}${p}${u}${z}${ne}
/** GUILD-SHOP: the Insignia Armlet - a gilt band with the guild's field enamelled between its rims and its ink run round
 *  the middle, the crest (the arms on a gilt shield, uArms) on the band's outer face, and a soft glow of the ink behind
 *  it. Colour over what is behind (alpha), the glow alone added (alpha 0). */
vec4 insigniaLight() {
  if (uMesh == ${T}) {
    if (vS.x < -0.05) discard;   // the band's far side, behind the arm
    float shade = 0.45 + 0.55 * clamp(vS.x, 0.0, 1.0), y = vP.y;
    float rim = clamp(step(y, 0.24) + step(0.76, y), 0.0, 1.0);
    float bead = clamp(lineAt(y - 0.24, 0.05) + lineAt(y - 0.76, 0.05), 0.0, 1.0);
    float engrave = 0.5 + 0.5 * sin(vP.x * TAU * 24.0 + step(0.5, y) * 1.6);
    vec3 gold = mix(vec3(0.5, 0.32, 0.08), vec3(1.0, 0.82, 0.42), 0.65 + 0.35 * engrave);
    vec3 enamel = mix(uField, uInk, lineAt(y - 0.5, 0.06));
    vec3 c = mix(enamel, gold, max(rim, bead)) * shade;
    float glint = pow(max(0.0, sin((vP.x - uTime ${L(S.band)} + uSeed) * TAU)), 24.0) * rim;
    return vec4(c + vec3(1.0, 0.95, 0.8) * glint * 0.8 * shade, 1.0);
  }
  if (uPart == 2) {
    float pulse = 0.75 + 0.25 * sin((uTime ${L(S.crest)} + uSeed) * TAU);
    float g = (1.0 - smoothstep(0.35, 1.0, length(vP))) * 0.22 * pulse * uFace;
    return vec4(mix(uInk, vec3(1.0, 0.85, 0.5), 0.35) * g, 0.0);
  }
  vec2 uv = vec2(vP.x * uMirror * 0.5 + 0.5, 0.5 - vP.y * 0.5);
  vec4 t = texture(uArms, uv);
  float sheen = lineAt(fract((uv.x + uv.y) * 0.5 - uTime ${L(S.crest)} + uSeed) - 0.5, 0.08) * 0.35;
  float seen = smoothstep(0.0, 0.25, uFace);   // AUDIT GUILD-SHOP R7: from behind the arm, none of it
  return vec4(t.rgb * (0.7 + 0.3 * uFace) + t.a * sheen * vec3(1.0, 0.95, 0.8), t.a) * seen;
}
void armoryLook() {
  vec3 c;
  if (uPiece == ${A}) {   // GUILD-SHOP
    vec4 a = insigniaLight();
    float k = uKindle * fogFactorAt(vWorld);
    o = vec4(max(a.rgb, vec3(0.0)) * k, a.a * k);
    return;
  }
  if (uMesh == ${E}) c = cardLight();
  else if (uPiece == 0) c = crownLight();
  else if (uPiece == 1) c = heartLight();
  else if (uPiece == 2) c = chainLight();
  else if (uPiece == 3 || uPiece == 8) c = legLight();
  else if (uPiece == 5 || uPiece == 7) c = ringLight();
  else if (uPiece == 6) c = sigilLight();
  else if (uPiece == ${F}) c = crystalLight();   // THANKS-POST
  else c = vec3(0.0);   // the weapon's pieces are the weapon glow's (systems/weaponGlow.js law 7), never drawn here
  o = vec4(max(c, vec3(0.0)) * uKindle * fogFactorAt(vWorld), 1.0);
}
// the armlet covers (its crest's colour kept, its cover cut); every other piece adds light
void main() {
  if (dot(uClip.xyz, vWorld) + uClip.w < 0.0) discard;   // past the painted arm's inner edge
  vP = vArm;
  armoryLook();
  // a piece is a hand's breadth of fine work (links, veins, facets) - snapped even to half a flat's pixel its detail was
  // noise at the body's own distance, so it takes the levels alone, dithered on the screen's
  if (uPixel > 0.5) { auraCell = floor(gl_FragCoord.xy); o = auraPixel(o, uPiece == ${A}); }
}
`,V=new Map;function H(e){let t=V.get(e);if(!t){let n=t=>{if(t.split(`uniform int uPiece;`).length!==2)throw Error(`armory: uPiece not declared exactly once`);return t.replace(`uniform int uPiece;`,`const int uPiece = ${e|0};`)};V.set(e,t=Object.freeze([Object.freeze([n(te),n(B)])]))}return t}var re=Object.freeze(a.filter(e=>e.slot!==`weapon`).map(e=>e.key)),ie=Object.freeze(re.flatMap(e=>H(a.findIndex(t=>t.key===e)))),ae=Object.freeze(`uVP.uCamPos.uCamRight.uCamUp.uLift.uTrail.uMesh.uPart.uA.uB.uN.uU.uVel.uR.uTime.uSeed.uScale.uSize.uGain.uFace.uKindle.uFogMode.uFogDensity.uFogRange.uFocus.uJungleHaze.uArms.uInk.uField.uMirror.uPixel.uClip`.split(`.`));function U(e=32,t=6){let n=[];for(let r=0;r<t;r++)for(let i=0;i<e;i++){let a=i/e,o=(i+1)/e,s=r/t,c=(r+1)/t;n.push(a,s,o,s,o,c,a,s,o,c,a,c)}return new Float32Array(n)}function oe(e=12){let t=[];for(let n=0;n<e;n++)for(let[e,r]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]])t.push(n*2+e,r);return new Float32Array(t)}var W=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],G=(e,t,n=1)=>[e[0]+t[0]*n,e[1]+t[1]*n,e[2]+t[2]*n],K=e=>{let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]},q=(e,t,n)=>[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n],J=Object.freeze([0,1,0]);function se(e){let t=r(e?.kit).head,n=e?.pose;if(!t||!n)return null;let i=n.scale>0?n.scale:1,a=e.at??[0,0,0],o=Number.isFinite(e.yaw)?e.yaw:0,s=e=>g(n,e,a,o,[0,0,0]),c=s(`head`),l=K(W(c,s(`neck`))),u=Math.sqrt(Math.max(0,1-l[1]*l[1]));if(t===`burningcrown`){let e=C.burningcrown;return c[1]+l[1]*(e.brow+e.band+e.flame)*i+e.tip*u*i}if(t===`eternalhalo`){let e=C.eternalhalo,t=K(G(l,[Math.sin(o),0,Math.cos(o)],-e.tilt));return G(s(`crown`),l,e.lift*i)[1]+(e.orbit*e.r*Math.sqrt(Math.max(0,1-t[1]*t[1]))+e.bob+e.mote)*i}return null}function ce(e,t,n,r,i=`left`){let a=i===`left`?`L`:`R`;if(!e?.card)return a;let o=r[0]-n[0],s=r[2]-n[2],c=Math.hypot(o,s)||1,l=(o*t[0]+s*t[2])/c;return(i===`left`?1:-1)*(o*t[2]-s*t[0])/c>X&&(l<0||e.armsTurned&&l<X)?null:e.armsTurned?a:l>0==(i===`left`)?`R`:`L`}function Y(e,t,n,r,i=`left`){let a=ce(e,t,n,r,i);if(!a||!e?.card||e.armsTurned||e.bands?.[a])return a;let o=r[0]-n[0],s=r[2]-n[2],c=Math.hypot(o,s)||1;return(i===`left`?1:-1)*(o*t[2]-s*t[0])/c>X?null:a}function le(e,t,n,r,i,a){let o=q(e,t,.5),s=Math.sign((r[0]-o[0])*i[0]+(r[2]-o[2])*i[2])||1,c=[e[0]+i[0]*s*n,e[1],e[2]+i[2]*s*n],l=W(t,e),u=W(c,a),d=[l[1]*u[2]-l[2]*u[1],l[2]*u[0]-l[0]*u[2],l[0]*u[1]-l[1]*u[0]],f=Math.hypot(d[0],d[1],d[2]);if(!(f>1e-9))return null;let p=W(o,a),m=d[0]*p[0]+d[1]*p[1]+d[2]*p[2]>=0?1/f:-1/f;return d=d.map(e=>e*m),[d[0],d[1],d[2],-(d[0]*a[0]+d[1]*a[1]+d[2]*a[2])]}var X=Math.sin(Math.PI/8);function ue(e,t,n,r,i=null){let o=t.pose,s=o.scale>0?o.scale:1,c=t.at,l=Number.isFinite(t.yaw)?t.yaw:0,u=e=>g(o,e,c,l,[0,0,0],0,o.card?i:null),d=[Math.sin(l),0,Math.cos(l)],f=o.card?0:.35,p=(e,t)=>{let r=K(W(n,e));return Math.max(0,Math.min(1,(t[0]*r[0]+t[1]*r[1]+t[2]*r[2])*1.6+f))},m=[],h=(e,t,n,r,i,a=d,o=!1)=>m.push({mesh:T,part:e,A:t,B:n,N:a,U:J,r:[r*s,i*s],size:0,count:0,face:1,gain:1,...o?{spike:!0}:{}}),_=(e,t,n,i,a,o=[0,0],s=0,c=1,l=1,u=!1)=>{(r||u)&&m.push({mesh:E,part:e,A:n,B:i,N:d,U:a,r:o,size:s,count:t,face:c,gain:l})},y=(e,t,n,r,i)=>m.push({mesh:D,part:e,A:t,B:t,N:n,U:J,r:[0,0],size:r,count:0,face:i,gain:1}),b=a[O[e]]?.slot;if(o.sunk&&b!==`head`||t.mounted&&b===`legs`)return m;let x=o.limbs===`full`,S=Math.min(1,Math.hypot(t.vel?.[0]??0,t.vel?.[2]??0)/4),w=u(`head`),A=K(W(w,u(`neck`))),N=(e,t)=>{let r=Y(o,d,u(`chest`),n,e);if(!r)return null;let a=u(`sh${r}`),l=u(`el${r}`),f=a,p=l,m=null,h=e=>e,g=o.card&&i?o.bands?.[r]:null,_=o.card&&o.armsTurned&&i?o.flank:null;if(g&&i){m=[c[0]+i[0]*g.dx,c[1]+g.y,c[2]+i[2]*g.dx];let e=q(f,p,(m[1]-f[1])/(p[1]-f[1]||1)),t=[m[0]-e[0],0,m[2]-e[2]];f=G(f,t),p=G(p,t)}else if(_&&i){let e=d[0]*i[0]+d[2]*i[2]<0?_.hi:_.lo;h=t=>{let r=[c[0]+i[0]*e,t[1],c[2]+i[2]*e],a=K(W(n,r));return G(r,a,(t[0]-c[0])*a[0]+(t[2]-c[2])*a[2])},f=h(a),p=h(l)}let y=e=>_&&!g?h(q(a,l,e)):q(f,p,e),b=g?g.w/(2*t*s):1,x=G(u(`chest`),d,-o.pts[v.chest+2]);return{side:r,sh:f,el:p,mid:m,along:y,k:b,clip:o.card&&i?le(f,p,b*t*s,x,i,n):null}},P=(e,t)=>{if(t)for(let n=e;n<m.length;n++)m[n].clip=t};if(e===`burningcrown`){let e=C.burningcrown,t=G(w,A,e.brow*s),n=e.r*s,r=G(t,A,e.band*s);h(0,t,r,e.r,.133),h(2,G(r,A,-.005*s),G(r,A,e.flame*s),.133,e.tip),_(2,10,r,r,A,[n,e.flame*s])}else if(e===`eternalhalo`){let e=C.eternalhalo,t=K(G(A,d,-e.tilt)),n=G(u(`crown`),A,e.lift*s),r=e.r*s;h(0,G(n,t,-.012*s),G(n,t,.012*s),e.r,e.r),_(1,1,G(n,d,r),n,t,[r,0],.075*s,1,1,!0),_(2,8,n,n,t,[r,0])}else if(e===`emberheart`||e===`eternalsigil`){let t=o.pts[v.chest+2],r=e=>{let r=G(u(`chest`),d,-t),i=K(W(n,r));return G(r,i,e*(d[0]*i[0]+d[2]*i[2]))},a=o.card?r(t):u(`chest`),c=p(a,d),l=e=>{let t=o.chestSpan,r=[`left`,`right`].map(e=>Y(o,d,u(`chest`),n,e)).filter(Boolean);if(!t||!i||r.length!==1)return e;let a=r[0],c=o.dx[v.chest/3],l=o.bands?.[a],f=l?l.dx:(o.dx[v[`sh${a}`]/3]+o.dx[v[`el${a}`]/3])/2,p=l?l.w/2:.06*s,m=Math.sign(c-f)||1,h=Math.max(t[0],Math.min(t[1],f+m*p));return G(e,i,((m>0?t[1]:t[0])+h)/2-c)};if(y(0,a,d,(e===`emberheart`?.14:.12)*s,c),_(1,1,a,a,J,[0,0],(e===`emberheart`?.3:.2)*s,c,1,!0),e===`emberheart`)_(2,8,a,a,J,[0,0],0,c);else{let e=o.card?l(r(t-.24*s)):G(a,d,-(o.back>0?o.back:.27*s)),n=[-d[0],0,-d[2]];y(0,e,n,.13*s,p(e,n))}}else if(e===`ashbound`||e===`eternalarmlets`)for(let t of[`left`,`right`]){let n=N(t,e===`ashbound`?.06:.064),r=m.length;if(!n)continue;let i=o.arm>0?o.arm:1,{sh:a,el:c}=n,l=n.k*i,d=u(`wa${n.side}`);if(e===`ashbound`)h(0,a,c,.065*l,.056*l),x&&h(0,c,d,.054*i,.046*i),_(1,8,a,x?d:c,J,[.06*s*l,0]);else{let e=K(W(c,a)),t=n.mid??n.along(.45);if(h(0,G(t,e,.03*l*s),G(t,e,-.08*l*s),.062*l,.066*l),_(1,8,G(t,e,.03*l*s),G(t,e,-.03*l*s),e,[.07*l*s,0],0,1,S),x){let e=K(W(d,c)),t=q(c,d,.82);h(0,G(t,e,.025*s),G(t,e,-.06*s),.056*i,.06*i)}}P(r,n.clip)}else if(e===`cinderstride`||e===`eternalgreaves`){for(let t of[`L`,`R`]){let n=u(`ft${t}`),r=o.hock?[n[0],c[1]+.1*s,n[2]]:G(n,J,-.06*s),i=o.hock?n:u(`kn${t}`);h(0,r,i,.088,.07),_(e===`cinderstride`?2:1,8,r,i,J,[.08*s,0],0,1,e===`cinderstride`?.4+.6*S:S)}e===`cinderstride`&&_(1,8,c,c,J)}else if(e===`crystalspurs`){let e=u(`chest`);for(let t of[`left`,`right`]){let n=N(t,M),r=m.length;if(!n)continue;let{sh:i,el:a}=n,o=u(`wa${n.side}`),c=W(i,e);j.forEach((e,t)=>{if(e.seg===`fore`&&!x)return;let r=e.seg===`upper`,[l,u]=r?[i,a]:[a,o],f=K(W(u,l)),p=r?n.along(e.at):q(l,u,e.at),m=[c[0],0,c[2]],g=m[0]*f[0]+m[2]*f[2],_=K(G(G(K(W(m,[f[0]*g,f[1]*g,f[2]*g])),[-d[0],0,-d[2]],ee[t]),f,e.lean)),v=G(p,_,M*(r?n.k:1)*s);h(t,v,G(v,_,e.len*s),e.r,.0015,d,!0)}),P(r,n.clip)}}else if(e===`insigniaarmlet`){let e=k,t=N(`left`,e.r);if(!t)return m;let{sh:r,el:i,k:a}=t,c=K(W(i,r)),l=[-c[0],-c[1],-c[2]],f=t.mid??t.along(e.at);h(0,G(f,c,e.tall*a/2*s),G(f,c,-e.tall*a/2*s),e.r*a,e.r*a*1.04);let g=W(r,u(`chest`)),_=[-d[2],0,d[0]],v=Math.sign(g[0]*_[0]+g[2]*_[2])||1,y=[_[0]*v,0,_[2]*v],b=y[0]*c[0]+y[2]*c[2],x=K(W(y,[c[0]*b,c[1]*b,c[2]*b])),S=K(W(n,f)),C=o.card?S:K(G(x,d,.35)),w=G(f,C,e.r*a*s),T=p(w,C);m.push({mesh:D,part:2,A:G(w,C,e.off/2*s),B:w,N:C,U:l,r:[0,0],size:e.halo*a*s,count:0,face:T,gain:1}),m.push({mesh:D,part:1,A:G(w,C,e.off*s),B:w,N:C,U:l,r:[0,0],size:e.size*a*s,count:0,face:T,gain:1}),P(0,t.clip)}return m}var de=new Float32Array([0,1]),fe=new Float32Array(4),pe=new Float32Array(8),me=new Float32Array(4);function he(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[i*4+r]=t[r]*n[i*4]+t[4+r]*n[i*4+1]+t[8+r]*n[i*4+2]+t[12+r]*n[i*4+3];return e}function Z(e,t,n){n.length=0;for(let r of e)r&&r.kit&&Array.isArray(r.at)&&r.pose&&(r._d=Math.hypot(r.at[0]-t[0],r.at[1]-t[1],r.at[2]-t[2]),r._d<=60&&n.push(r));return n.sort((e,t)=>e._d-t._d),n.length>24&&(n.length=24),n}function ge(e,t){let n=g(e.pose,`head`,e.at,Number.isFinite(e.yaw)?e.yaw:0,[0,0,0]);return Math.hypot(n[0]-t[0],n[1]-t[1],n[2]-t[2])<.45*(e.pose.scale>0?e.pose.scale:1)}function _e(e,t,n=null){let r=e.motion??={t:null,at:[0,0,0],walked:0,foot:0},i=e.vel??=[0,0,0],a=e.trail??=new Float32Array(32).fill(-1),o=r.t===null?0:t-r.t;if(r.t!==null&&o>0&&o<.5){let s=e.at[0]-r.at[0],c=e.at[1]-r.at[1],l=e.at[2]-r.at[2],u=Math.hypot(s,l);if(u<Math.max(.5,30*o)){let d=1-Math.exp(-o/.15);i[0]+=(s/o-i[0])*d,i[1]+=(c/o-i[1])*d,i[2]+=(l/o-i[2])*d,r.walked+=Math.abs(c)<.3?u:0;let f=x*(e.pose?.scale>0?e.pose.scale:1);if(r.walked>=f&&e.pose&&!e.mounted){r.walked-=f,r.foot=1-r.foot;let i=g(e.pose,r.foot?`ftR`:`ftL`,e.at,Number.isFinite(e.yaw)?e.yaw:0,[0,0,0],0,e.pose.card?n:null),o=0;for(let e=1;e<8;e++)a[e*4+3]<a[o*4+3]&&(o=e);a[o*4]=i[0],a[o*4+1]=e.at[1],a[o*4+2]=i[2],a[o*4+3]=t}r.walked>3&&(r.walked=0)}}else(r.t===null||o>=.5||o<0)&&(i.fill(0),r.walked=0);return r.t=t,r.at[0]=e.at[0],r.at[1]=e.at[1],r.at[2]=e.at[2],e}function ve(e){let t=o(e?.heraldry),r=(e,t)=>e?[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)/255):t;return{field:r(t?i(t.field)?.hex:void 0,[.9,.9,.9]),ink:r(t?i(n(t))?.hex:void 0,[.54,.54,.54])}}function Q(e){return e[0]*(e[5]*e[10]-e[9]*e[6])-e[4]*(e[1]*e[10]-e[9]*e[2])+e[8]*(e[1]*e[6]-e[5]*e[2])>0}function $(e,t){let n=e&&Q(e)?-1:1;return[t[0]*n,t[4]*n,t[8]*n]}function ye(e){let t=globalThis.document?.createElement?.(`canvas`),n=t?.getContext?.(`2d`);return n?(t.width=128,t.height=128,h(n,e,m(e?.logo))?t:null):null}var be=class{constructor(e,{crest:t=ye}={}){this.gl=e,this._crests=new Map,this._crestPaint=t,this._doors=new Map,this._frame=0,this.tubeVao=e.createVertexArray(),e.bindVertexArray(this.tubeVao),this.tubeBuf=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.tubeBuf),e.bufferData(e.ARRAY_BUFFER,U(),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),this.spikeVao=e.createVertexArray(),e.bindVertexArray(this.spikeVao),this.spikeBuf=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.spikeBuf),e.bufferData(e.ARRAY_BUFFER,U(6,1),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),this.cardVao=e.createVertexArray(),e.bindVertexArray(this.cardVao),this.cardBuf=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.cardBuf),e.bufferData(e.ARRAY_BUFFER,oe(),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),e.bindVertexArray(null),this._vp=new Float32Array(16),this._trail=new Float32Array(32),this.drawn=0,this.pixel=!0}programOf(n,r=!1){let i=this._doors.get(n);if(!i){let r=this.gl;i=e(r,H(n),()=>{let[[e,i]]=H(n),a=t(r,e,i,`armory`),o={};for(let e of ae)o[e]=r.getUniformLocation(a,e);return{prog:a,u:o,frame:-1}},e=>console.warn(`[armory] piece ${n} would not build`,e?.message??e)),this._doors.set(n,i)}return i(r)}draw(e,t,n,i,o,s=null,c=!1){if(this.drawn=0,!Array.isArray(e)||!e.length)return;let l=this.gl;he(this._vp,t,n),this._frame++;let u=$(t,n),f=[n[1],n[5],n[9]],p=d(o);l.enable(l.BLEND),l.blendFunc(l.ONE,l.ONE),l.depthMask(!1),l.disable(l.CULL_FACE);try{for(let t of e)t._pieces=r(t.kit);for(let t=0;t<a.length;t++){let n=a[t].key,r=a[t].slot;if(r===`weapon`)continue;let d=null;for(let a of e){if(a._pieces[r]!==n)continue;let e=Math.max(0,Math.min(1,Number.isFinite(a.kindle)?a.kindle:1))*(a.torn>=0&&(a.pose?.card||!w.includes(r))?0:1);if(!(e>0)||a.atHead)continue;let m=ue(n,a,i,!(a._d>25),u);if(!m.length)continue;if(!d){if(d=this.programOf(t,c),!d)break;l.useProgram(d.prog),d.frame!==this._frame&&this._bind(d,u,f,p,i,s),n===`insigniaarmlet`&&l.blendFunc(l.ONE,l.ONE_MINUS_SRC_ALPHA)}let h=d.u,g=n===`insigniaarmlet`?this._armletOf(h,a,o):null;l.uniform1f(h.uSeed,Number.isFinite(a.seed)?a.seed:0),l.uniform1f(h.uKindle,e),l.uniform1f(h.uLift,a.pose.card?y*(a.pose.scale>0?a.pose.scale:1):0),l.uniform1f(h.uScale,a.pose.scale>0?a.pose.scale:1),l.uniform3f(h.uVel,a.vel?.[0]??0,a.vel?.[1]??0,a.vel?.[2]??0),n===`cinderstride`&&l.uniform4fv(h.uTrail,this._trailOf(a,o));for(let e of m)(n!==`insigniaarmlet`||e.mesh!==D||e.part!==1||g)&&(l.uniform1i(h.uMesh,e.mesh),l.uniform1i(h.uPart,e.part),l.uniform3fv(h.uA,e.A),l.uniform3fv(h.uB,e.B),l.uniform3fv(h.uN,e.N),l.uniform3fv(h.uU,e.U),l.uniform2fv(h.uR,e.r),l.uniform1f(h.uSize,e.size),l.uniform1f(h.uFace,e.face),l.uniform1f(h.uGain,e.gain),h.uClip&&l.uniform4fv(h.uClip,e.clip??me),n===`insigniaarmlet`&&l.uniform1f(h.uLift,((a.pose.card?y:0)+(e.mesh===D?k.lift:0))*(a.pose.scale>0?a.pose.scale:1)),e.mesh===T?(l.bindVertexArray(e.spike?this.spikeVao:this.tubeVao),l.drawArrays(l.TRIANGLES,0,(e.spike?6:192)*6)):(l.bindVertexArray(this.cardVao),l.drawArrays(l.TRIANGLES,0,(e.mesh===D?1:Math.min(e.count,12))*6)));this.drawn++}d&&n===`insigniaarmlet`&&l.blendFunc(l.ONE,l.ONE)}this._pruneCrests(o)}finally{l.bindVertexArray(null),this._crestBound&&=(l.bindTexture(l.TEXTURE_2D,null),!1),l.enable(l.CULL_FACE),l.depthMask(!0),l.blendFunc(l.ONE,l.ONE),l.disable(l.BLEND)}}_armletOf(e,t,n){let r=this.gl,i=t.arms===void 0?c():t.arms,{field:a,ink:o}=ve(i);r.uniform3fv(e.uField,a),r.uniform3fv(e.uInk,o);let s=`${l(i)}|${i?.logo&&m(i.logo)?1:0}`,u=this._crests.get(s);if(!u){let e=this._crestPaint(i),t=null;e&&(t=r.createTexture(),r.bindTexture(r.TEXTURE_2D,t),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),r.texImage2D(r.TEXTURE_2D,0,r.RGBA,r.RGBA,r.UNSIGNED_BYTE,e),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),r.generateMipmap(r.TEXTURE_2D),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR_MIPMAP_LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE)),this._crests.set(s,u={tex:t,at:n})}return u.at=n,u.tex?(r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,u.tex),r.uniform1i(e.uArms,0),this._crestBound=!0,u.tex):null}_pruneCrests(e){for(let[t,n]of this._crests)e-n.at>120&&(n.tex&&this.gl.deleteTexture(n.tex),this._crests.delete(t))}_bind(e,t,n,r,i,a){let o=this.gl,s=e.u;e.frame=this._frame,o.uniformMatrix4fv(s.uVP,!1,this._vp),s.uMirror&&o.uniform1f(s.uMirror,Q(this._vp)?-1:1),o.uniform3fv(s.uCamPos,a?.camPos??i),o.uniform3f(s.uCamRight,t[0],t[1],t[2]),o.uniform3f(s.uCamUp,n[0],n[1],n[2]),o.uniform1f(s.uTime,r),o.uniform1i(s.uFogMode,a?a.mode:0),o.uniform1f(s.uFogDensity,a?.density??0),o.uniform2fv(s.uFogRange,a?.range??de),s.uFocus&&o.uniform4fv(s.uFocus,a?.focus??fe),s.uJungleHaze&&o.uniform4fv(s.uJungleHaze,a?.haze??pe),s.uPixel&&o.uniform1f(s.uPixel,this.pixel===!1?0:1)}_trailOf(e,t){let n=this._trail;n.fill(-1);let r=e.trail;if(!r)return n;for(let e=0;e<8;e++){let i=r[e*4+3],a=i<0?-1:(t-i)/b;a<0||a>1||(n[e*4]=r[e*4],n[e*4+1]=r[e*4+1],n[e*4+2]=r[e*4+2],n[e*4+3]=a)}return n}dispose(){let e=this.gl;e.deleteBuffer(this.tubeBuf),e.deleteBuffer(this.cardBuf),e.deleteBuffer(this.spikeBuf),e.deleteVertexArray(this.tubeVao),e.deleteVertexArray(this.cardVao),e.deleteVertexArray(this.spikeVao);for(let t of this._crests.values())t.tex&&e.deleteTexture(t.tex);this._crests.clear()}};export{se as a,$ as c,ge as i,ie as n,_e as o,be as r,Z as s,C as t};