import{G as e,Z as t}from"./snowCapGlsl-DVN2PSgT.js";import{d as n,h as r}from"./renderTarget-ARA6ixun.js";import{t as i}from"./glProgram-BzEJvude.js";import{tm as a}from"./professionLaw-CLLeexm-.js";import{$s as o,Bs as s,Fa as c,Gs as l,Ia as u,Js as d,La as f,Ls as p,Vs as m,Xa as h,do as ee,fo as te,io as ne,oo as re,qa as ie,za as g,zs as _}from"./curatedRecords-Bot-x-rV.js";import{Cit as v,Sit as y,Tit as b,Wit as x,bit as ae,ert as oe,trt as se,wit as S,xit as C,xrt as ce}from"./worldTick-CtDralj3.js";import{t as w}from"./labGrass-DlXoDron.js";import{ot as le,rt as ue}from"./gateBoss-CLbIeF-i.js";import{u as T}from"./gateTelegraph-BD6UJyqJ.js";import{A as de,M as fe,N as E,at as D,b as pe,it as me,lt as he,rt as O,tt as ge,ut as k}from"./sdHall-BPNukUkg.js";import{A as _e,D as ve,G as ye,J as be,P as xe,T as A,k as Se,q as j}from"./dungeonLights-6IXYHNfL.js";import{t as Ce}from"./sdReceipt-BbGuHg10.js";var M=Object.freeze({dust:320,sparks:360,hour:300,shards:240}),we=M.dust+M.sparks+M.hour+M.shards,N=Object.freeze({dust:[24,40],sparks:[60,110],hour:[6,12],shards:[20,36]}),Te=Object.freeze({r:_.r+4,y:[.4,7]}),P=Object.freeze({halfW:14,z:[ce.z,0],y:[-26,1.5]}),F=Object.freeze({r:[4,p.r+4],y:[1,12]}),Ee=Object.freeze({r:140,y:[14,46]}),De=()=>Number.isFinite(se)?se:p.z-p.r;function Oe(e=381260){let t=e>>>0,n=()=>(t=Math.imul(t,1664525)+1013904223>>>0,t/4294967296),r=[];return[M.dust,M.sparks,M.hour,M.shards].forEach((e,t)=>{for(let i=0;i<e;i++)r.push(t,n(),n(),n())}),new Float32Array(r)}var I=e=>Number.isInteger(e)?e.toFixed(1):String(e),ke=`#version 300 es
precision highp float;
layout(location = 0) in vec4 aSeed;   // kind, three draws in [0, 1)
uniform mat4 uVP;
uniform vec3 uOrigin;      // the realm's origin in the dungeon's frame (net/superDungeon/sdBrain.js SD_REALM_ORIGIN)
uniform float uTime;       // the Hour's clock, wrapped at the period
uniform float uPxPerM;     // pixels a metre at one metre off
out float vHeat;
out float vAlpha;
out float vKind;
out vec3 vWorld;
const float PERIOD = ${I(720)};
const float TAU = 6.283185307179586;
float turnsOf(vec2 s, float u) { return floor(s.x + u * (s.y - s.x)); }
void main() {
  float a = aSeed.y, b = aSeed.z, c = aSeed.w, T = uTime;
  vec3 p; float size;
  if (aSeed.x < 0.5) {
    float life = PERIOD / turnsOf(vec2(${I(N.dust[0])}, ${I(N.dust[1])}), a), u = mod(T + b * life, life) / life;
    float ang = c * TAU - T / PERIOD * TAU, rad = sqrt(a) * ${I(Te.r)};
    float y = ${I(Te.y[0])} + ${I(Te.y[1]-Te.y[0])} * (0.5 + 0.5 * sin(u * TAU + c * 9.0));
    p = vec3(${I(_.x)} + cos(ang) * rad, y, ${I(_.z)} + sin(ang) * rad);
    size = 0.05 + 0.05 * b; vAlpha = 0.35 + 0.35 * sin(u * 3.141592653589793); vHeat = 0.3;
  } else if (aSeed.x < 1.5) {
    float life = PERIOD / turnsOf(vec2(${I(N.sparks[0])}, ${I(N.sparks[1])}), a), u = mod(T + b * life, life) / life;
    float x = (c * 2.0 - 1.0) * ${I(P.halfW)} + sin(u * TAU + a * 20.0) * 0.8;
    float y = ${I(P.y[0])} + ${I(P.y[1]-P.y[0])} * u;
    p = vec3(x, y, ${I(P.z[0])} + ${I(De()-P.z[0])} * fract(a * 7.31 + b * 3.7));
    size = 0.12 + 0.12 * c; vAlpha = min(1.0, u * 8.0) * (1.0 - u) * (1.0 - u); vHeat = 1.0 - u;
  } else if (aSeed.x < 2.5) {
    float turns = turnsOf(vec2(${I(N.hour[0])}, ${I(N.hour[1])}), a), ang = c * TAU + T / PERIOD * turns * TAU;
    float rad = ${I(F.r[0])} + ${I(F.r[1]-F.r[0])} * sqrt(b);
    float y = ${I(F.y[0])} + ${I(F.y[1]-F.y[0])} * fract(a * 5.17 + c * 2.3);
    p = vec3(${I(p.x)} + cos(ang) * rad, y, ${I(p.z)} + sin(ang) * rad);
    size = 0.16 + 0.1 * a; vAlpha = 0.4 + 0.3 * sin(T / PERIOD * turns * 4.0 * TAU + b * 11.0); vHeat = 0.55;
  } else {
    float life = PERIOD / turnsOf(vec2(${I(N.shards[0])}, ${I(N.shards[1])}), a), u = mod(T + b * life, life) / life;
    float ang = c * TAU, rad = sqrt(fract(a * 13.7 + c)) * ${I(Ee.r)};
    p = vec3(cos(ang) * rad, ${I(Ee.y[1])} - u * ${I(Ee.y[1]-Ee.y[0])}, ${I((_.z+p.z)/2)} + sin(ang) * rad);
    size = 0.3 + 0.3 * b; vAlpha = min(1.0, u * 10.0) * (1.0 - u); vHeat = 0.15;
  }
  vKind = aSeed.x;
  vWorld = uOrigin + p;
  vec4 cp = uVP * vec4(vWorld, 1.0);
  gl_Position = cp;
  // a mote under SD_MOTE_MIN_PX across is drawn that wide and faded by how much smaller it is: a one-pixel point whose
  // pixel's centre fell outside its disc was dropped, so the far air flickered and thinned (the probe's measure)
  float px = size * uPxPerM / max(cp.w, 0.1);
  gl_PointSize = clamp(px, ${I(2)}, 32.0);
  vAlpha *= clamp(px / ${I(2)}, 0.0, 1.0);
}`,Ae=`#version 300 es
precision highp float;
in float vHeat;
in float vAlpha;
in float vKind;
in vec3 vWorld;
uniform float uGain;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
out vec4 o;
${w}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = dot(q, q);
  if (d > 1.0 || vAlpha <= 0.001) discard;
  float core = exp(-d * 5.0), halo = exp(-d * 1.6) * 0.35;
  // brass going to gold as it warms; the Hour's own a gold-green (the Mantella's); the shards' a pale glint
  vec3 col = mix(vec3(0.55, 0.36, 0.14), vec3(1.0, 0.82, 0.42), vHeat);
  if (vKind > 1.5 && vKind < 2.5) col = vec3(0.72, 0.95, 0.55);
  if (vKind > 2.5) col = vec3(0.86, 0.84, 0.74);
  o = vec4(col * (core * 1.3 + halo) * vAlpha * fogFactorAt(vWorld) * uGain, 1.0);
}`;function je(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}var Me=class{constructor(e){this.gl=e,this.prog=i(e,ke,Ae),this.u={};for(let t of[`uVP`,`uOrigin`,`uTime`,`uPxPerM`,`uGain`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`])this.u[t]=e.getUniformLocation(this.prog,t);this.count=we,this.vao=e.createVertexArray(),e.bindVertexArray(this.vao),this.vbo=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.vbo),e.bufferData(e.ARRAY_BUFFER,Oe(),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,16,0),e.bindVertexArray(null),this._vp=new Float32Array(16),this.drawn=0}draw(e,t,n,r=null,i=1,a=0){let o=this.gl;if(this.drawn=0,!Number.isFinite(n))return!1;let s=this.u;return o.useProgram(this.prog),o.uniformMatrix4fv(s.uVP,!1,je(this._vp,e,t)),o.uniform3fv(s.uOrigin,m),o.uniform1f(s.uTime,(n%720+720)%720),o.uniform1f(s.uPxPerM,Math.max(1,a||o.drawingBufferHeight||720)*e[5]/2),o.uniform1f(s.uGain,i),o.uniform1i(s.uFogMode,r?r.mode:0),o.uniform1f(s.uFogDensity,r?.density??0),o.uniform2fv(s.uFogRange,r?.range??[0,1]),o.uniform3fv(s.uCamPos,r?.camPos??[0,0,0]),o.bindVertexArray(this.vao),o.enable(o.DEPTH_TEST),o.depthMask(!1),o.enable(o.BLEND),o.blendFunc(o.ONE,o.ONE),o.drawArrays(o.POINTS,0,this.count),o.bindVertexArray(null),o.depthMask(!0),o.disable(o.BLEND),this.drawn=this.count,!0}},Ne=Object.freeze({in:0,back:1,home:2,cast:3}),Pe=.3,Fe=.42,Ie=.33,Le=.012,Re=Object.freeze({cols:8,rows:5,s:1.4});function ze(e,t){let n=Math.max(0,e);if(t===Ne.in||t===Ne.cast){let e=n<3?n/2:3/2+(n-3)/6;return-Math.PI*2*e}return Math.PI*2*1.2*(1-Math.exp(-n*.7))}var Be=(e,t)=>Math.floor(Math.abs(ze(e,t))/(Math.PI/2)+1e-9),L=e=>e.toFixed(4),Ve=`#version 300 es
precision highp float;
uniform vec2 uRes;       // the canvas, pixels
uniform float uTime;     // seconds since the veil began
uniform float uCover;    // how much of the screen the blades have taken (render/gate/gateVeil.js veilAt)
uniform float uShut;     // seconds the veil has stood shut (the hand's clock; 0 before)
uniform float uOpening;  // 0..1 through its opening (0 before)
uniform vec2 uCentre;    // the Rift on the screen, screen radii (the corners at 1)
uniform float uMode;     // SD_VEIL_MODE
uniform float uMend;     // the way home's crack mending, 0..1
uniform float uShatter;  // the forced shatter, 0..1
uniform float uReduce;   // 1: reduced motion - nothing spins, a dither wipes
out vec4 o;
const float PI = 3.141592653589793;
const float TAU = 6.283185307179586;
const float NB = ${12 .toFixed(1)};
${n}${ge}
float vh(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float handAt(float t, float mode) {
  float s = max(0.0, t);
  if (mode < 0.5 || mode > 2.5) {
    float turns = s < ${L(3)} ? s / ${L(2)} : ${L(3/2)} + (s - ${L(3)}) / ${L(6)};
    return -TAU * turns;
  }
  return TAU * 1.2 * (1.0 - exp(-s * 0.7));
}
float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
// a hand at angle a (clockwise from XII), its spade near its tip
float hand(vec2 p, float a, float len, float w) {
  vec2 d = vec2(sin(a), cos(a)), side = vec2(d.y, -d.x), tip = d * len * 0.84;
  float core = step(seg(p, vec2(0.0), d * len), w);
  float spade = step(abs(dot(p - tip, d)) / (len * 0.12) + abs(dot(p - tip, side)) / (w * 3.4), 1.0);
  return max(core, spade);
}
// the crack across the face: a jagged line through it
float crack(vec2 p) {
  vec2 d = normalize(vec2(0.86, 0.5)), n = vec2(-d.y, d.x);
  float x = dot(p, d), y = dot(p, n);
  return abs(y - 0.035 * sin(x * 23.0) - 0.018 * sin(x * 61.0 + 1.3) - 0.01 * sign(sin(x * 9.0)));
}
// the dial: what the shut iris shows - its numerals, its hand, the Break's ghosts, the crack
vec3 face(vec2 p, float mode, float t, out float lit) {
  float r = length(p), a = atan(p.x, p.y);
  bool silver = mode > 0.5 && mode < 2.5;
  vec3 base = silver ? vec3(0.32, 0.34, 0.38) : vec3(0.36, 0.25, 0.1);
  vec3 ink = silver ? vec3(0.86, 0.9, 1.0) : vec3(1.0, 0.82, 0.48);
  if (mode > 1.5 && mode < 2.5) { base = mix(base, vec3(0.62, 0.55, 0.38), uMend); ink = mix(ink, vec3(1.0, 0.94, 0.7), uMend); }
  if (mode > 2.5) { base = vec3(0.3, 0.12, 0.08); ink = vec3(1.0, 0.45, 0.35); }
  vec3 c = base * (0.75 + 0.25 * step(0.5, fract(r * 30.0)));
  lit = 0.0;
  // the numerals at their hours, upright and on whole pixels - a glyph's cell a whole number of the canvas's pixels, so
  // each reads crisp at the canvas's third
  int hr = int(mod(floor(mod(a + TAU, TAU) / (TAU / 12.0) + 0.5), 12.0));
  float phi = float(hr) * TAU / 12.0, unit = 0.5 * length(uRes), cellPx = max(1.0, floor(uRes.y * ${L(Le)} + 0.5));
  vec2 at = floor(0.5 * uRes + (uCentre + ${L(Ie)} * vec2(sin(phi), cos(phi))) * unit);
  vec2 lc = (floor(0.5 * uRes + (p + uCentre) * unit) - at) / cellPx;   // p's own pixel: a shard carries its numerals
  int cx = int(floor(lc.x + float(numeralWidth(hr)) * 0.5)), cy = int(floor(3.5 - lc.y));
  if (cx >= 0 && cx < numeralWidth(hr) && numeralLit(hr, cx, cy) > 0.5) { c = ink; lit = 1.0; }
  // the hand, and past its first turn into the Hour the Dragon Break's six ghost pairs
  float ha = handAt(t, mode);
  if (hand(p, ha, 0.28, 0.011) > 0.5) { c = ink * 1.1; lit = 1.0; }
  if (mode < 0.5 && t >= ${L(2)}) {
    for (int k = 0; k < 6; k++) {
      float sp = 1.0 + 0.13 * float(k), g = ha * sp + 0.07 * float(k);
      if (hand(p, g, 0.26, 0.006) > 0.5) { c = mix(c, (k & 1) == 0 ? vec3(1.0, 0.8, 0.42) : vec3(0.8, 0.86, 1.0), 0.6); lit = max(lit, 0.6); }
    }
  }
  // the crack: in the Break into the Hour, always on the way back, mending on the way home, red when forced
  float w = mode < 0.5 ? 0.008 * step(${L(2)}, t) : mode < 1.5 ? 0.008 : mode < 2.5 ? 0.008 * (1.0 - uMend) : 0.012;
  if (crack(p) < w) { c = mode > 2.5 ? vec3(1.0, 0.32, 0.26) : vec3(0.05, 0.03, 0.02); lit = mode > 2.5 ? 1.0 : 0.0; }
  // the hub: a boss of brass, and in it the Mantella's green - the Hour's heart
  if (r < 0.03) { c = r < 0.017 ? vec3(0.45, 1.0, 0.62) * (r < 0.008 ? 1.2 : 0.8) : ink * 0.8; lit = 1.0; }
  return c;
}
// the blades at p, closed by the cover (twist its turn): their brass, engraved minute ticks, a rivet at each pivot, light
// along each leading edge and gold pouring through the gap behind it
vec3 blades(vec2 p, float twist, float mode) {
  float r = length(p), a = atan(p.x, p.y), sector = TAU / NB;
  bool gold = mode < 0.5;
  vec3 lo = gold ? vec3(0.34, 0.23, 0.09) : mode > 2.5 ? vec3(0.3, 0.12, 0.08) : vec3(0.3, 0.32, 0.36);
  vec3 hi = gold ? vec3(0.85, 0.62, 0.27) : mode > 2.5 ? vec3(0.62, 0.3, 0.2) : vec3(0.75, 0.79, 0.86);
  vec3 edge = gold ? vec3(1.0, 0.82, 0.45) : mode > 2.5 ? vec3(1.0, 0.4, 0.3) : vec3(0.85, 0.9, 1.0);
  if (mode > 1.5 && mode < 2.5) { hi = mix(hi, vec3(1.0, 0.92, 0.66), uMend); edge = mix(edge, vec3(1.0, 0.9, 0.55), uMend); }
  float s = (a - twist) / sector + 0.55 * r, along = fract(s);
  vec3 c = mix(lo, hi, 0.25 + 0.5 * along);
  if (along > 0.3 && along < 0.8 && fract(r * 34.0) < 0.12) c *= 0.7;
  // two rivets down each blade's spine
  for (int i = 0; i < 2; i++) {
    float rr = i == 0 ? 0.62 : 0.95, k = (floor(s) + 0.5 - 0.55 * rr) * sector + twist;
    vec2 d = p - vec2(sin(k), cos(k)) * rr;
    if (length(d) < 0.016) c = d.x - d.y < 0.0 ? hi * 1.2 : lo * 0.8;
  }
  if (along < 0.02) c = mix(c, edge * 1.2, 0.85);
  if (along > 0.975) c = mix(c, edge * 1.4, 0.7);
  return c;
}
// the veil stood shut at p: the dial inside its face, the blades round it
vec3 shutAt(vec2 p, float mode, float t) {
  float lit;
  return length(p) < ${L(Fe)} ? face(p, mode, t, lit) : blades(p, ${L(Pe)} * TAU * (mode < 0.5 ? 1.0 : -1.0), mode);
}
vec4 px(vec3 c, float alpha) {
  c = floor(c * 6.0 + bayer4(gl_FragCoord.xy)) / 6.0;   // six levels through the ordered dither - pixel art
  return vec4(c * alpha, alpha);
}
void main() {
  vec2 q = (gl_FragCoord.xy - 0.5 * uRes) / (0.5 * length(uRes));
  vec2 p = q - uCentre;
  float r = length(p), a = atan(p.x, p.y);
  float cover = clamp(uCover, 0.0, 1.0), reach = 1.6 + length(uCentre);
  float dither = bayer4(gl_FragCoord.xy) + 0.03125;
  // REDUCED MOTION: nothing spins, nothing shatters - the shut face, its hand still at XII, wiped in and out by the dither
  if (uReduce > 0.5) {
    float shown = uMode > 2.5 ? 1.0 - uShatter : cover;
    o = px(shutAt(p, uMode, 0.0), step(dither, shown));
    return;
  }
  // FORCED: the whole face at once, cracked red - then it shatters into pieces that spin and fall away, the cells
  // above first, revealing where you land
  if (uMode > 2.5) {
    vec2 g = vec2(${Re.cols.toFixed(1)}, ${Re.rows.toFixed(1)});
    vec2 uv = gl_FragCoord.xy / uRes;
    vec2 home = floor(uv * g);
    for (int dy = 0; dy <= 5; dy++) {
      for (int dx = -1; dx <= 1; dx++) {
        vec2 cell = home + vec2(float(dx), float(dy));
        if (cell.y > g.y || cell.x < -1.0 || cell.x > g.x) continue;   // a piece of the screen, or just past its edges
        float h = vh(cell + 7.0), tt = max(0.0, uShatter * ${L(Re.s)} - h * 0.45);
        vec2 seed = (cell + 0.3 + 0.4 * vec2(vh(cell), vh(cell + 3.1))) / g;
        float spin = (vh(cell + 9.2) - 0.5) * 6.0 * tt;
        vec2 rel = uv - seed - vec2((h - 0.5) * 0.3 * tt, -2.4 * tt * tt);
        vec2 src = seed + vec2(cos(spin) * rel.x - sin(spin) * rel.y, sin(spin) * rel.x + cos(spin) * rel.y);
        // whether the screen point it came from is this piece's - nearest its seed of the jittered grid
        vec2 sc = floor(src * g), bc = sc;
        float best = 1e9, next = 1e9;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec2 c2 = sc + vec2(float(i), float(j)), s2 = (c2 + 0.3 + 0.4 * vec2(vh(c2), vh(c2 + 3.1))) / g;
          vec2 e = (src - s2) * vec2(uRes.x / uRes.y, 1.0);
          float d2 = dot(e, e);
          if (d2 < best) { next = best; best = d2; bc = c2; } else if (d2 < next) next = d2;
        }
        if (bc == cell) {
          vec2 fq = (src * uRes - 0.5 * uRes) / (0.5 * length(uRes));
          vec3 c = shutAt(fq - uCentre, uMode, uShut);
          if (sqrt(next) - sqrt(best) < 0.008) c = vec3(1.0, 0.32, 0.26);   // its cracks, alight in red
          o = px(c * (1.0 - 0.4 * clamp(tt, 0.0, 1.0)), 1.0);
          return;
        }
      }
    }
    o = vec4(0.0);
    return;
  }
  // THE BLADES: an iris whose aperture is the cover, pivoting on the Rift on the screen, turned as it closes (into the
  // Hour sunwise, out of it widdershins)
  float ra = (1.0 - cover) * reach;
  float twist = cover * ${L(Pe)} * TAU * (uMode < 0.5 ? 1.0 : -1.0);
  float sector = TAU / NB;
  float poly = ra * cos(PI / NB) / cos(mod(a - twist, sector) - PI / NB);
  bool shut = cover > 0.985 && uOpening <= 0.0;
  // OPENING: the face broken along its cracks - twelve hours by three rings - its shards flung outward, each turning a
  // little its own way, fading; a dark seam round each
  if (uOpening > 0.0) {
    float u2 = uOpening * uOpening, aw = mod(a + TAU, TAU), hw = TAU / 12.0, ring = ${L(Fe/3)};
    float hr = floor(aw / hw), fade = 1.0 - smoothstep(0.35, 0.9, uOpening);
    for (int j = -1; j <= 1; j++) {
      float hs = hr + float(j);
      for (int k = 0; k < 3; k++) {
        vec2 id = vec2(mod(hs + 12.0, 12.0), float(k));
        float sa = aw - (vh(id + 5.3) - 0.5) * 0.9 * u2;                 // its turn
        float sr = r - u2 * (0.7 + 0.6 * vh(id + 2.7)) * 1.4;            // flung outward
        float r0 = float(k) * ring;
        if (sr < r0 || sr >= r0 + ring || sr <= 0.0 || floor(sa / hw) != hs || dither >= fade) continue;
        float lit;
        vec2 sp = vec2(sin(sa), cos(sa)) * sr;
        vec3 c = face(sp, uMode, uShut, lit);
        if (min(sr - r0, r0 + ring - sr) < 0.006 || min(fract(sa / hw), 1.0 - fract(sa / hw)) * sr * hw < 0.006) c *= 0.35;
        o = px(c, 1.0);
        return;
      }
    }
  }
  if (r > poly || shut) {
    float lit;
    vec3 c = shut && r < ${L(Fe)} ? face(p, uMode, uShut, lit) : blades(p, twist, uMode);
    o = px(c, 1.0);
    return;
  }
  // what the blades have not yet taken: tinted toward the Hour's brass (silver, out of it) as they close
  o = px((uMode < 0.5 ? vec3(0.22, 0.15, 0.04) : vec3(0.14, 0.15, 0.18)), cover * 0.5);
}`,He=class{constructor(e){this.gl=e,this.prog=i(e,`#version 300 es
layout(location = 0) in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`,Ve,`sd veil`),this.u={};for(let t of[`uRes`,`uTime`,`uCover`,`uShut`,`uOpening`,`uCentre`,`uMode`,`uMend`,`uShatter`,`uReduce`])this.u[t]=e.getUniformLocation(this.prog,t);this.vao=e.createVertexArray(),e.bindVertexArray(this.vao),this.vbo=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.vbo),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),e.bindVertexArray(null)}draw(e,t,n,r,i){let a=this.gl,o=this.u;a.viewport(0,0,e,t),a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT),a.useProgram(this.prog),a.uniform2f(o.uRes,e,t),a.uniform1f(o.uTime,n),a.uniform1f(o.uCover,r.cover),a.uniform1f(o.uShut,i.shut??0),a.uniform1f(o.uOpening,i.opening??0),a.uniform2f(o.uCentre,i.centre?.[0]??0,i.centre?.[1]??0),a.uniform1f(o.uMode,i.mode??Ne.in),a.uniform1f(o.uMend,i.mend??0),a.uniform1f(o.uShatter,i.shatter??0),a.uniform1f(o.uReduce,+!!i.reduce),a.bindVertexArray(this.vao),a.drawArrays(a.TRIANGLES,0,3),a.bindVertexArray(null)}destroy(){let e=this.gl;e.deleteBuffer(this.vbo),e.deleteVertexArray(this.vao),e.deleteProgram(this.prog)}},Ue=Object.freeze({n:8,from:1.6,to:p.r-1.2,steps:14,jag:.55,size:256,reach:2}),R=Object.freeze({front_s:.4,fade_s:1.2}),We=Object.freeze({r:p.r-2.1,cell:.16}),Ge=.08;function Ke(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function qe(e=23846){let t=Ue,n=Ke(e),r=[];for(let e=0;e<t.n;e++){let i=(e+.5)/t.n*Math.PI*2+(n()-.5)*.35,a=[],o=0;for(let e=0;e<=t.steps;e++){let r=t.from+(t.to-t.from)*e/t.steps;o=e===0?0:Math.max(-1.6,Math.min(1.6,o+(n()-.5)*2*t.jag));let s=i+o/r;a.push([Math.sin(s)*r,Math.cos(s)*r])}r.push(a)}return r}function Je(e=qe()){let t=Ue,n=t.size,r=p.r,i=new Uint8Array(n*n),a=e.flatMap(e=>e.slice(1).map((t,n)=>[e[n],t]));for(let e=0;e<n;e++)for(let o=0;o<n;o++){let s=(o+.5)/n*2*r-r,c=(e+.5)/n*2*r-r,l=1/0;for(let[e,t]of a){let n=t[0]-e[0],r=t[1]-e[1],i=Math.max(0,Math.min(1,((s-e[0])*n+(c-e[1])*r)/(n*n+r*r)));l=Math.min(l,Math.hypot(s-e[0]-n*i,c-e[1]-r*i))}i[e*n+o]=Math.round(Math.min(1,l/t.reach)*255)}return{size:n,data:i}}var z=c.reset,Ye=c.pulse,Xe=c.end;function Ze(e,t,n){if(n.flood=-1,n.floodK=0,n.reset=-1,n.end=0,!e||!(e.fi>0)||e.fell)return n;let r=e.clk;r&&r.a===Ye.id&&r.at>(n.pulseAt??-1/0)&&(n.pulseAt=r.at);let i=(t-(n.pulseAt??-1/0))/1e3;i>=0&&i<R.front_s+R.fade_s&&(n.flood=Math.min(1,i/R.front_s)*p.r,n.floodK=i<R.front_s?1:1-(i-R.front_s)/R.fade_s);let a=e.rem?.atk;if(a&&a.a===z.id&&t<a.at+z.active&&!(e.su>t)){let e=a.at-z.windup;n.reset=t>=a.at?12:Math.max(0,Math.min(12,Math.floor((t-e)/z.windup*12)+1))}return(e.lost||r&&r.a===Xe.id||Number.isFinite(e.ends)&&t>=e.ends-Xe.windup)&&(n.end=1),n}function Qe(e,t,n){if(n[0]=D.none,n[1]=0,n[2]=0,n[3]=0,!e||!(e.fi>0)||e.fell||!(t>=e.op))return n;let r=e.rem?.atk;return e.lost||e.clk?.a===Xe.id||Number.isFinite(e.ends)&&t>=e.ends-Xe.windup?n[0]=D.end:r&&r.a===z.id&&t<r.at&&!(e.su>t)?(n[0]=D.reset,n[1]=Math.max(0,Math.min(1,(t-(r.at-z.windup))/z.windup))):(e.ec??[]).some(e=>e.h>0)?n[0]=D.break:Number.isFinite(e.ends)&&e.ends>e.op&&(n[0]=D.fight,n[1]=Math.max(0,Math.min(1,(t-e.op)/(e.ends-e.op))),n[2]=+(e.ends-t<=6e4)),n}var $e=`#version 300 es
precision highp float;
`,et=$e+`layout(location = 0) in vec2 aDisc;
uniform mat4 uView, uProj, uModel;
uniform float uR;
out vec2 vP;
out vec3 vWorld;
void main() {
  vP = aDisc * uR;
  vec4 w = uModel * vec4(vP.x, 0.015, vP.y, 1.0);
  vWorld = w.xyz;
  gl_Position = uProj * uView * w;
}`,tt=$e+`in vec2 vP;
in vec3 vWorld;
uniform sampler2D uField;
uniform float uR;
uniform vec2 uFlood;     // the Pulse's front (m, < 0 none) and its strength
uniform float uReset;    // the Reset's numerals lit (-1 none)
uniform float uEnd;      // the Hour ends: red
uniform float uSteps;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform vec3 uFogColor;
out vec4 o;
${n}${r}${w}${ge}
const float TAU = 6.283185307179586;
const vec3 MANTELLA = vec3(0.45, 1.0, 0.6);
const vec3 SOUL = vec3(0.6, 1.0, 0.82);
const vec3 EMBER = vec3(1.0, 0.376, 0.157);
const vec3 RED = vec3(1.0, 0.32, 0.26);
const vec3 BRASS = vec3(0.85, 0.62, 0.27);
// numeral h's glyph at p (m, the arena's frame): foot to the boss, on the rim's ring
float numeralAt(vec2 p, int h) {
  float a = float(h) * TAU / 12.0;
  vec2 out_ = vec2(sin(a), cos(a)), side = vec2(cos(a), -sin(a));
  vec2 q = p - out_ * ${We.r.toFixed(3)};
  vec2 lc = vec2(dot(q, side), dot(q, out_)) / ${We.cell.toFixed(3)};
  int cx = int(floor(lc.x + float(numeralWidth(h)) * 0.5)), cy = int(floor(3.5 - lc.y));
  return (cx >= 0 && cx < numeralWidth(h)) ? numeralLit(h, cx, cy) : 0.0;
}
void main() {
  vec2 cell = floor(vP / ${Ge.toFixed(3)});
  vec2 p = (cell + 0.5) * ${Ge.toFixed(3)};
  float r = length(p);
  if (r > uR) discard;
  vec3 col = vec3(0.0);
  float alpha = 0.0;
  // the fissures: a dark crack, the Mantella barely alight in it - flooded by the Pulse, red when the Hour ends
  float d = texture(uField, p / (2.0 * uR) + 0.5).r * ${Ue.reach.toFixed(2)};
  float crack = 1.0 - smoothstep(0.16, 0.34, d), core = 1.0 - smoothstep(0.02, 0.14, d);
  if (crack > 0.0) {
    alpha = 0.6 * crack;
    col = MANTELLA * 0.12 * core;
    if (uFlood.x >= 0.0 && r <= uFlood.x) {
      float lip = 1.0 - smoothstep(0.0, 1.6, uFlood.x - r);   // the front brightest
      col += MANTELLA * uFlood.y * (0.75 * core + 0.35 * crack + 0.5 * lip * crack);
    }
    if (uEnd > 0.5) col = max(col, RED * (0.55 * core + 0.25 * crack));
  }
  // the rim's numerals: a brass glint; the Reset counts on them; red when the Hour ends
  if (abs(r - ${We.r.toFixed(3)}) < 0.8) {
    int h = int(mod(floor(mod(atan(p.x, p.y) + TAU, TAU) / (TAU / 12.0) + 0.5), 12.0));
    if (numeralAt(p, h) > 0.5) {
      // the count: I first, XII last (it lands as XII lights)
      int order = h == 0 ? 12 : h;
      vec3 g = BRASS * 0.22;
      if (uReset >= 0.0 && float(order) <= uReset) g = order > 10 ? EMBER : SOUL;
      if (uEnd > 0.5) g = RED;
      col = g; alpha = 0.0;
    }
  }
  col *= fogFactorAt(vWorld);
  o = vec4(sdPixel(col, cell, uSteps), alpha);
}`,nt=class{constructor(e){this.gl=e,this.prog=i(e,et,tt,`sd arena glow`),this.u={};for(let t of[`uView`,`uProj`,`uModel`,`uR`,`uField`,`uFlood`,`uReset`,`uEnd`,`uSteps`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`,`uFogColor`])this.u[t]=e.getUniformLocation(this.prog,t);let t=[];for(let e=0;e<64;e++){let n=e/64*Math.PI*2,r=(e+1)/64*Math.PI*2;t.push(0,0,Math.sin(r),Math.cos(r),Math.sin(n),Math.cos(n))}this.count=t.length/2,this.vao=e.createVertexArray(),e.bindVertexArray(this.vao),this.vbo=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.vbo),e.bufferData(e.ARRAY_BUFFER,new Float32Array(t),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),e.bindVertexArray(null);let n=Je();this.field=e.createTexture(),e.bindTexture(e.TEXTURE_2D,this.field),e.pixelStorei(e.UNPACK_ALIGNMENT,1),e.texImage2D(e.TEXTURE_2D,0,e.R8,n.size,n.size,0,e.RED,e.UNSIGNED_BYTE,n.data),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.bindTexture(e.TEXTURE_2D,null),this._flood=new Float32Array(2)}draw(e,t,n,r,i=null,a=10){let o=this.gl,s=this.u;return o.enable(o.DEPTH_TEST),o.depthMask(!1),o.disable(o.CULL_FACE),o.enable(o.BLEND),o.blendFunc(o.ONE,o.ONE_MINUS_SRC_ALPHA),o.useProgram(this.prog),o.uniformMatrix4fv(s.uView,!1,t),o.uniformMatrix4fv(s.uProj,!1,e),o.uniformMatrix4fv(s.uModel,!1,n),o.uniform1f(s.uR,p.r),this._flood[0]=r.flood,this._flood[1]=r.floodK,o.uniform2fv(s.uFlood,this._flood),o.uniform1f(s.uReset,r.reset),o.uniform1f(s.uEnd,r.end),o.uniform1f(s.uSteps,a),o.uniform1i(s.uFogMode,i?i.mode:0),o.uniform1f(s.uFogDensity,i?.density??0),o.uniform2fv(s.uFogRange,i?.range??[0,1]),o.uniform3fv(s.uCamPos,i?.camPos??[0,0,0]),o.uniform3fv(s.uFogColor,i?.color??[0,0,0]),o.activeTexture(o.TEXTURE0),o.bindTexture(o.TEXTURE_2D,this.field),o.uniform1i(s.uField,0),o.bindVertexArray(this.vao),o.drawArrays(o.TRIANGLES,0,this.count),o.bindVertexArray(null),o.disable(o.BLEND),o.depthMask(!0),o.enable(o.CULL_FACE),!0}destroy(){let e=this.gl;e.deleteTexture(this.field),e.deleteBuffer(this.vbo),e.deleteVertexArray(this.vao),e.deleteProgram(this.prog)}},rt=Object.freeze({h:.6,segs:64,max:3,color:Object.freeze([1,.7,.26])}),it=Object.freeze({h:1.1,k:.75,out:.15,color:Object.freeze([1,.78,.4])}),at=Object.freeze({tall:40,low:6,holdMs:1e4,settleMs:2e3,r:.32,k:.55,color:Object.freeze([.8,.86,1]),column:Object.freeze({r:1.3,k:.3,closeMs:400})});function ot(e,t,n=0){let r=at,i=r.column,a=Math.max(0,Math.min(1,(e-r.holdMs)/r.settleMs)),o=a*a*(3-2*a);if(t.y0=n,t.h=r.tall+(r.low-r.tall)*o,t.r=r.r,t.k=r.k,t.color=r.color,t.beacon=!0,e<0){let a=Math.max(0,Math.min(1,(e+i.closeMs)/i.closeMs)),o=a*a*(3-2*a);t.y0=n*o,t.r=i.r+(r.r-i.r)*o,t.k=i.k+(r.k-i.k)*o}return t}var st=Object.freeze({x:0,z:0,r:p.r+it.out,k:it.k,h:it.h,color:it.color}),ct=c.stomp;function lt(e,t,n){if(!e||e.a!==ct.id)return!1;let r=te(e,t);if(r==null)return!1;let i=(t-e.at)/ct.active;return n.x=e.x,n.z=e.z,n.r=r,n.k=i>.8?Math.max(0,(1-i)/.2):1,!0}function ut(e,t,n){let r=0;if(!e||e.fell)return 0;lt(e.rem?.atk,t,n[r])&&r++;let i=e.ec??[];for(let e=0;e<i.length&&r<n.length;e++)i[e].h>0&&lt(i[e].atk,t,n[r])&&r++;return r}var dt=()=>Array.from({length:rt.max},()=>({x:0,z:0,r:0,k:0})),ft=`#version 300 es
precision highp float;
`,pt=ft+`layout(location = 0) in vec2 aP;   // round it (0..1), up it (0..1)
uniform mat4 uVP;
uniform vec3 uC;     // its centre on the floor (the scene's frame)
uniform float uR;
uniform float uH;    // its height (m)
out vec2 vP;
out vec3 vWorld;
void main() {
  float a = aP.x * 6.283185307179586;
  vec3 p = uC + vec3(sin(a) * uR, aP.y * uH, cos(a) * uR);
  vP = aP;
  vWorld = p;
  gl_Position = uVP * vec4(p, 1.0);
}`,mt=ft+`in vec2 vP;
in vec3 vWorld;
uniform vec3 uColor;
uniform float uK;
uniform int uBeacon;   // 1: the way home's beacon - its light falling off up it
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
out vec4 o;
${w}
void main() {
  float v = vP.y;
  // banded, rising to its lip: four steps of light up it, the top a bright brass edge
  float k = floor((0.45 + 0.6 * v) * 4.0) / 4.0;
  if (v > 0.86) k = 1.25;
  // the beacon: brightest at its foot, falling off up it in the same four steps
  if (uBeacon == 1) k = v < 0.03 ? 1.25 : floor((1.0 - v) * (1.0 - v) * 4.0 + 0.5) / 4.0;
  o = vec4(uColor * k * uK * fogFactorAt(vWorld), 1.0);
}`;function ht(e=rt.segs){let t=[];for(let n=0;n<e;n++){let r=n/e,i=(n+1)/e;t.push(r,0,i,0,i,1,r,0,i,1,r,1)}return new Float32Array(t)}var gt=class{constructor(e){this.gl=e,this.program=i(e,pt,mt,`sd stomp wall`),this.u={};for(let t of[`uVP`,`uC`,`uR`,`uH`,`uColor`,`uK`,`uBeacon`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`])this.u[t]=e.getUniformLocation(this.program,t);let t=ht();this.count=t.length/2,this.vao=e.createVertexArray(),e.bindVertexArray(this.vao),this.vbo=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.vbo),e.bufferData(e.ARRAY_BUFFER,t,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),e.bindVertexArray(null),this._vp=new Float32Array(16),this.drawn=0}draw(e,t,n,r,i=null){if(this.drawn=0,!(t>0))return!1;let a=this.gl,o=this.u,s=this._vp;for(let e=0;e<4;e++)for(let t=0;t<4;t++)s[e*4+t]=n[t]*r[e*4]+n[4+t]*r[e*4+1]+n[8+t]*r[e*4+2]+n[12+t]*r[e*4+3];a.useProgram(this.program),a.uniformMatrix4fv(o.uVP,!1,s),a.uniform1i(o.uFogMode,i?i.mode:0),a.uniform1f(o.uFogDensity,i?.density??0),a.uniform2fv(o.uFogRange,i?.range??vt),a.uniform3fv(o.uCamPos,i?.camPos??yt),a.bindVertexArray(this.vao),a.enable(a.BLEND),a.blendFunc(a.ONE,a.ONE),a.depthMask(!1),a.disable(a.CULL_FACE);let c=_t;for(let n=0;n<t&&n<e.length;n++){let t=e[n];t.k>.001&&t.r>0&&(a.uniform3f(o.uC,c[0]+t.x,c[1]+.02+(t.y0??0),c[2]+t.z),a.uniform1f(o.uR,t.r),a.uniform1f(o.uK,t.k),a.uniform1f(o.uH,t.h??rt.h),a.uniform3fv(o.uColor,t.color??rt.color),a.uniform1i(o.uBeacon,+!!t.beacon),a.drawArrays(a.TRIANGLES,0,this.count),this.drawn++)}return a.bindVertexArray(null),a.enable(a.CULL_FACE),a.depthMask(!0),a.disable(a.BLEND),this.drawn>0}destroy(){let e=this.gl;e.deleteBuffer(this.vbo),e.deleteVertexArray(this.vao),e.deleteProgram(this.program)}},_t=o(p.x,0,p.z),vt=new Float32Array([0,1]),yt=new Float32Array(3),bt=Math.round(C.r*32),B=Object.freeze({shaftW:1,reach:13,spade0:11,spade1:18,spadeW:3.2,tail:5,weight:2.3,boss:2.2}),V=Object.freeze({bezel:2.2,tick0:3.2,tick1:7,tickW:.9,quarterW:1.6});Object.freeze({off:-1,enamel:0,bezel:1,tick:2,hand:3,boss:4});var H=Object.freeze({size:1.1,coreW:.1,coreH:.17,core:1.5,glow:.55}),U=Object.freeze({bezel:.26,tick:.3,hand:.62,boss:.4,enamel:.6}),xt=Object.freeze({hood:.34,cornice:.22}),St=`#version 300 es
precision highp float;
`,Ct=St+`layout(location = 0) in vec3 aAt;
layout(location = 1) in vec2 aQ;
layout(location = 2) in float aKind;
uniform mat4 uView, uProj;
out vec2 vQ;
out float vKind;
out vec3 vWorld;
void main() {
  vQ = aQ; vKind = aKind; vWorld = aAt;
  if (aKind > 15.5 && aKind < 19.5) {
    vec4 c = uView * vec4(aAt, 1.0);   // a lantern's flame: camera-facing about its centre
    c.xy += aQ * ${H.size.toFixed(3)};
    gl_Position = uProj * c;
  } else gl_Position = uProj * uView * vec4(aAt, 1.0);
}`,wt=St+`in vec2 vQ;
in float vKind;
in vec3 vWorld;
uniform float uHands[16];
uniform float uDim;      // the Reset's dimming: 1 at rest, down to 0.4
uniform float uEnd;      // the Hour ends: the dials red
uniform float uGain;     // the flames' glow: 1 on the classic set, half on the lane
uniform float uSteps;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform vec3 uFogColor;
out vec4 o;
${n}${r}${w}
const float TAU = 6.283185307179586;
const float N = ${bt.toFixed(1)};
const vec3 GOLD = vec3(1.0, 0.78, 0.4);
const vec3 HOT = vec3(1.0, 0.92, 0.62);
const vec3 RED = vec3(1.0, 0.32, 0.26);
// what of a dial stands at cell centre c (cells from its centre, u right and v up), its hand at angle a (0 at XII, a
// quarter at III): -1 off the dial, 0 enamel, 1 bezel, 2 a tick, 3 the hand, 4 its boss
float dialPart(vec2 c, float a) {
  float r = length(c);
  if (r > N) return -1.0;
  vec2 dir = vec2(sin(a), cos(a)), side = vec2(cos(a), -sin(a));
  float along = dot(c, dir), off = abs(dot(c, side));
  if (r <= ${B.boss.toFixed(2)}) return 4.0;
  float spade = (along - ${B.spade0.toFixed(1)}) / ${(B.spade1-B.spade0).toFixed(1)};
  if (spade >= 0.0 && spade <= 1.0 && off <= ${B.spadeW.toFixed(2)} * (1.0 - abs(spade * 2.0 - 1.0)) + 0.5) return 3.0;
  if (along >= -${B.tail.toFixed(1)} && along <= ${B.reach.toFixed(1)} && off <= ${B.shaftW.toFixed(2)}) return 3.0;
  if (length(c + dir * ${B.tail.toFixed(1)}) <= ${B.weight.toFixed(2)}) return 3.0;
  if (r > N - ${V.bezel.toFixed(2)}) return 1.0;
  if (r > N - ${V.tick1.toFixed(1)} && r < N - ${V.tick0.toFixed(1)}) {
    float h = floor(mod(atan(c.x, c.y) + TAU, TAU) / (TAU / 12.0) + 0.5);
    float ha = h * TAU / 12.0;
    float w = mod(h, 3.0) < 0.5 ? ${V.quarterW.toFixed(2)} : ${V.tickW.toFixed(2)};
    if (abs(dot(c, vec2(cos(ha), -sin(ha)))) <= w) return 2.0;
  }
  return 0.0;
}
void main() {
  float fog = fogFactorAt(vWorld);
  if (vKind < 15.5) {
    vec2 cell = floor(vQ * N), c = cell + 0.5;
    float part = dialPart(c, uHands[int(vKind + 0.5)]);
    if (part < -0.5) discard;
    vec3 tone = uEnd > 0.5 ? RED : GOLD;
    vec3 col = vec3(0.0);
    float alpha = ${U.enamel.toFixed(2)};
    if (part > 3.5) { col = tone * ${U.boss.toFixed(2)}; alpha = 1.0; }
    else if (part > 2.5) { col = (uEnd > 0.5 ? RED : HOT) * ${U.hand.toFixed(2)}; alpha = 1.0; }
    else if (part > 1.5) { col = tone * ${U.tick.toFixed(2)}; alpha = 1.0; }
    else if (part > 0.5) {
      float lit = dot(normalize(c), vec2(-0.7071, 0.7071));   // the bezel lit from the top-left, as the paint box bevels
      col = tone * ${U.bezel.toFixed(2)} * (0.8 + 0.35 * lit); alpha = 1.0;
    }
    o = vec4(sdPixel(col * uDim * fog, cell, uSteps), alpha * fog);
    return;
  }
  if (vKind > 19.5) {
    // the lantern's light on its housing, from its middle out, in three steps
    bool hood = vKind < 23.5;
    vec2 cell = floor(vQ * 25.0);
    float k = clamp(1.0 - length((cell + 0.5) / 25.0) / 1.3, 0.0, 1.0);
    k = floor(k * k * 3.0 + bayer4(cell) * 0.85) / 3.0;
    o = vec4(GOLD * (hood ? ${xt.hood.toFixed(2)} : ${xt.cornice.toFixed(2)}) * k * uDim * fog, 0.0);
    return;
  }
  // a lantern's flame: the core, then the glow in four steps
  float r = length(vQ);
  if (r >= 1.0) discard;
  vec2 q = vQ * ${H.size.toFixed(3)};
  vec2 cell = floor(q / 0.03125);
  vec2 qc = (cell + 0.5) * 0.03125;
  float core = (qc.x * qc.x) / ${(H.coreW**2).toFixed(5)} + ((qc.y + 0.03) * (qc.y + 0.03)) / ${(H.coreH**2).toFixed(5)};
  float k = (1.0 - r) * (1.0 - r);
  k = floor(k * 4.0 + bayer4(gl_FragCoord.xy) * 0.85) / 4.0;
  vec3 col = GOLD * ${H.glow.toFixed(2)} * k * uGain;
  if (core <= 1.0) col = max(col, HOT * ${H.core.toFixed(2)} * (1.0 - 0.35 * core));
  o = vec4(col * uDim * fog, 0.0);
}`;function Tt(){let e=b(),t=S(),n=C.r,r=[],i=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];e.forEach((e,t)=>{for(let[a,o]of i)r.push(e.at[0]+e.right[0]*a*n,e.at[1]+o*n,e.at[2]+e.right[2]*a*n,a,o,t)}),t.forEach((e,t)=>{for(let[n,a]of i)r.push(e[0],e[1],e[2],n,a,16+t)});let a=y;return[[a.lantern.y1-.004,a.roof.w-.01],[a.cornice.y1+.004,a.cornice.w-.01]].forEach(([e,n],a)=>t.forEach((t,o)=>{for(let[s,c]of i)r.push(t[0]+s*n,t[1]-ae.flameY+e,t[2]+c*n,s,c,16+4*(1+a)+o)})),new Float32Array(r)}var Et=class{constructor(e){this.gl=e,this.prog=i(e,Ct,wt,`sd pillars`),this.u={};for(let t of[`uView`,`uProj`,`uHands`,`uDim`,`uEnd`,`uGain`,`uSteps`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`,`uFogColor`])this.u[t]=e.getUniformLocation(this.prog,t);let t=Tt();this.count=t.length/6,this.vao=e.createVertexArray(),e.bindVertexArray(this.vao),this.vbo=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.vbo),e.bufferData(e.ARRAY_BUFFER,t,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,3,e.FLOAT,!1,24,0),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,2,e.FLOAT,!1,24,12),e.enableVertexAttribArray(2),e.vertexAttribPointer(2,1,e.FLOAT,!1,24,20),e.bindVertexArray(null)}draw(e,t,n,r=null,i=10,a=1){let o=this.gl,s=this.u;return o.enable(o.DEPTH_TEST),o.depthMask(!1),o.disable(o.CULL_FACE),o.enable(o.BLEND),o.blendFunc(o.ONE,o.ONE_MINUS_SRC_ALPHA),o.useProgram(this.prog),o.uniformMatrix4fv(s.uView,!1,t),o.uniformMatrix4fv(s.uProj,!1,e),o.uniform1fv(s.uHands,n.hands),o.uniform1f(s.uDim,n.k[0]),o.uniform1f(s.uEnd,n.k[1]),o.uniform1f(s.uGain,a),o.uniform1f(s.uSteps,i),o.uniform1i(s.uFogMode,r?r.mode:0),o.uniform1f(s.uFogDensity,r?.density??0),o.uniform2fv(s.uFogRange,r?.range??[0,1]),o.uniform3fv(s.uCamPos,r?.camPos??[0,0,0]),o.uniform3fv(s.uFogColor,r?.color??[0,0,0]),o.bindVertexArray(this.vao),o.drawArrays(o.TRIANGLES,0,this.count),o.bindVertexArray(null),o.disable(o.BLEND),o.depthMask(!0),o.enable(o.CULL_FACE),!0}destroy(){let e=this.gl;e.deleteBuffer(this.vbo),e.deleteVertexArray(this.vao),e.deleteProgram(this.prog)}},Dt=1200,Ot=.55,kt=1.2;function At(e,t,n=kt){let r=s/2+n;for(let[n,i]of ie){let a=e-n,o=t-i;Math.abs(a)>=r||Math.abs(o)>=r||(r-Math.abs(a)<r-Math.abs(o)?e=n+(a<0?-r:r):t=i+(o<0?-r:r))}return[e,t]}var jt=Object.freeze({centre:Object.freeze(o(p.x,0,p.z)),r:p.r-2,floorY:o(0,0,0)[1]});function Mt({link:e,pool:t,slot:n,receipt:r,level:i,feet:a=()=>null,say:s=()=>{}}){let c=0,l=0;return{frame(){let u=e?.state?.(),d=e?.now?.()??0,f=n();if(u?.fell&&f!=null&&c!==u.fi&&d>=u.fell.at+1200){let n=r(f),m=n?Ce(n):null;if(m&&m.d===f){c=u.fi;let e=_e(u,u.fell.at+Dt),[n,r]=At(e.x,e.z,.3),l=o(p.x+n,Math.max(1,h.h*Ot-e.sink),p.z+r),d=a(),f=d?Math.atan2(d[0]-l[0],d[2]-l[2]):e.yw,ee=pe(i(),m.l);t.spew({day:fe(m.d),seed:m.c,level:ee,at:l,bearing:f,acct:m.s,keep:jt,roll:()=>E(m.c,ee)})&&s(de.spilled)}else l!==u.fi&&d>=u.fell.at+4e3&&e.counted?.()&&(l=u.fi,s(de.none))}t.frame()},leave(){return c=0,l=0,t.gather()},state:()=>({spewedFi:c,saidFi:l})}}var Nt=1.6,Pt=Object.freeze({to:.4,inMs:1500,outMs:400}),Ft=Object.freeze({remnant:xe.stomp,echoes:A.echo}),It=c.reset,Lt=It.id,Rt=It.windup,zt=Math.PI*2,W=Pt.to,Bt=Pt.inMs,Vt=Pt.outMs,Ht=be(!0),Ut=m[0]+p.x,Wt=m[1],Gt=m[2]+p.z,Kt={x:0,z:0,yw:0,sink:0,shown:!1},qt=new Float64Array(3),G=new Float64Array(3),Jt=NaN,Yt=[0,1,2,3].map(e=>{let[t,n]=v(e);return[t-p.x,n-p.z]}),Xt={how:0,one:new Float64Array(3),echo:new Float64Array(6),up:new Uint8Array(2)};function Zt(e,t){let n=Xt;if(e.fi>0&&e.fell&&!e.lost){if(e.fell.at!==Jt){Jt=e.fell.at;let[t,n]=At(e.rem.x,e.rem.z);G[0]=Ut+t,G[1]=Wt+Nt,G[2]=Gt+n}return n.one[0]=G[0],n.one[1]=G[1],n.one[2]=G[2],n.how=1,n}let r=_e(e,t,Kt);if(r.shown)return n.one[0]=Ut+r.x,n.one[1]=Wt+j.heartY-r.sink,n.one[2]=Gt+r.z,n.how=1,n;n.how=0;for(let r=0;r<2;r++){let i=Se(e,r,t,Kt);n.up[r]=+!!i.shown,i.shown&&(n.echo[3*r]=Ut+i.x,n.echo[3*r+1]=Wt+j.heartY*Ht-i.sink,n.echo[3*r+2]=Gt+i.z,n.how=2)}return n}function Qt(e,t,n){if(e.how===1)return n[0]=e.one[0],n[1]=e.one[1],n[2]=e.one[2],!0;if(e.how===0)return!1;let r=Ut+Yt[t][0],i=Gt+Yt[t][1],a=1/0,o=-1;for(let t=0;t<2;t++){if(!e.up[t])continue;let n=e.echo[3*t]-r,s=e.echo[3*t+2]-i,c=n*n+s*s;c<a&&(a=c,o=t)}return n[0]=e.echo[3*o],n[1]=e.echo[3*o+1],n[2]=e.echo[3*o+2],!0}var $t=(e,t)=>Math.atan2((t[0]-e.at[0])*e.right[0]+(t[2]-e.at[2])*e.right[2],t[1]-e.at[1]),en=new Float64Array(16),tn=new Float64Array(16),nn=new Uint8Array(4),rn=new Uint8Array(4),an=null,on=NaN;function sn(e,t,n,r){let i=b(),a=Zt(e,t);for(let e=0;e<4;e++){r[e]=+!!Qt(a,e,qt);for(let t=0;t<4;t++)n[4*e+t]=r[e]?$t(i[4*e+t],qt):0}}function cn(e,t,n){if(!e)return n.fill(0),n;let r=Math.floor(t/1e3);(e!==an||r!==on)&&(e===an&&r===on+1?(en.set(tn),nn.set(rn)):sn(e,(r-1)*1e3,en,nn),an=e,on=r,sn(e,r*1e3,tn,rn));let i=x(t/1e3)-r;for(let e=0;e<16;e++){let t=e>>2,r=tn[e]-en[e],a=r-zt*Math.round(r/zt);n[e]=rn[t]?nn[t]?en[e]+a*i:tn[e]:0}return n}function ln(e,t,n){if(n[0]=1,!e||!(e.fi>0)||e.lost||e.fell)return n;let r=-1,i=1,a=0;if(e.su>t&&e.stunAt>0)t-e.stunAt<Vt&&(r=(t-e.stunAt)/Vt,i=W,a=1-W);else{let o=e.rem?.atk;if(!o||o.a!==Lt)return n;let s=o.at,c=s-Rt;if(t<c)return n;if(t<s){if(t-c<Bt)r=(t-c)/Bt,a=W-1;else return n[0]=W,n}else t-s<Vt&&(r=(t-s)/Vt,i=W,a=1-W)}if(r>=0){let e=r>1?1:r;n[0]=i+a*e*e*(3-2*e)}return n}function un(e,t,n,r=null){return cn(e,t,n.hands),ln(e,t,n.k),n.k[1]=+!!r?.end,n}var dn=()=>({hands:new Float32Array(16),k:Float64Array.of(1,0)}),fn=[T([0,0],0,Ft.remnant,h.r),T([0,0],0,Ft.echoes[0],g.r),T([0,0],0,Ft.echoes[1],g.r)],pn=[null,null,null],mn=[[],[null],[null,null],[null,null,null]],hn=e=>e.shown&&e.sink<=1.600001;function gn(e,t){let n=0;if(e&&!e.fell&&!(e.fi>0&&e.lost>0)){let r=_e(e,t,Kt);if(hn(r)){let e=fn[0];e.origin[0]=r.x,e.origin[1]=r.z,e.yaw=r.yw,pn[n++]=e}for(let r=0;r<2;r++){if(!(e.ec?.[r]?.h>0))continue;let i=Se(e,r,t,Kt);if(hn(i)){let e=fn[1+r];e.origin[0]=i.x,e.origin[1]=i.z,e.yaw=i.yw,pn[n++]=e}}}let r=mn[n];for(let e=0;e<n;e++)r[e]=pn[e];return r}var _n=1.2,vn=1.7,yn=.5,bn=.22,xn=Object.freeze([.02,.16]),K=1.4,Sn=-.55,Cn=.9,wn=.8,Tn=e=>Math.max(0,Math.min(1,e));function En(e,t,n=Sn){let r=1.95,i=K,a=0;if(e===`closing`){let e=Tn(t/_n);i=K-r*e**1.6,a=Cn*Tn((e-.55)/.45)}else if(e===`shut`)i=Sn,a=Cn*(.85+.15*Math.sin(Math.max(0,t)*wn*2*Math.PI));else if(e===`opening`){let e=Tn(t/vn),r=Math.max(Sn,Math.min(K,Number.isFinite(n)?n:Sn));i=r+(K-r)*(1-(1-e)**2.2),a=Cn*(1-e)**2}return{front:i,cover:Tn((K-i)/r),heat:a}}var Dn=`#version 300 es
precision highp float;
`,On=`#version 300 es
layout(location = 0) in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`,kn=Dn+`uniform vec2 uRes;      // the canvas, pixels
uniform float uTime;    // seconds since the veil began - the whirl's own clock
uniform float uFront;   // the fire's inner edge, screen radii
uniform float uCover;   // how much the fire has taken - the tint on what it has not
uniform float uHeat;    // the eye's heat
uniform float uTheme;   // AUDIT SD II (L6 F8): 0 Dagon's fire, 1 the Shattered Hour's brass (the Mantella's green its eye)
out vec4 o;
float vh(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
// value noise tiled every per cells in x - round the circle, with no seam where the angle wraps
float pn(vec2 p, float per) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float x0 = mod(i.x, per), x1 = mod(i.x + 1.0, per);
  return mix(mix(vh(vec2(x0, i.y)), vh(vec2(x1, i.y)), u.x), mix(vh(vec2(x0, i.y + 1.0)), vh(vec2(x1, i.y + 1.0)), u.x), u.y);
}
float pfbm(vec2 p, float per) {
  float v = 0.0, a = 0.5;
  for (int k = 0; k < 5; k++) { v += a * pn(p, per); p = p * 2.0 + vec2(0.0, 17.31); per *= 2.0; a *= 0.5; }
  return v;
}
void main() {
  vec2 q = (gl_FragCoord.xy - 0.5 * uRes) / (0.5 * length(uRes));   // screen radii: the corners at 1
  float r = length(q);
  float a = atan(q.y, q.x) / 6.2831853;
  float lr = log(max(r, 1e-3));
  float turn = a + lr * 0.32 + uTime * 0.11;   // the arms: a log spiral, turning
  const float ARMS = 6.0;
  float f1 = pfbm(vec2(turn * ARMS, lr * 2.6 - uTime * 1.9), ARMS);   // pouring inward
  float f2 = pfbm(vec2((turn + 0.37) * ARMS * 2.0, lr * 5.1 - uTime * 3.3), ARMS * 2.0);
  float flame = clamp((f1 * 0.72 + f2 * 0.48 - 0.24) * 1.75, 0.0, 1.0);
  float tongue = pn(vec2(turn * ARMS * 4.0, lr * 7.0 - uTime * 4.5), ARMS * 4.0);
  float edge = uFront + (f1 - 0.5) * ${yn.toFixed(2)} + (tongue - 0.5) * ${bn.toFixed(2)};   // the front, ragged with tongues of flame
  float fire = smoothstep(edge - ${xn[0].toFixed(2)}, edge + ${xn[1].toFixed(2)}, r);
  float th = clamp(uTheme, 0.0, 1.0);
  vec3 col = mix(mix(vec3(0.04, 0.003, 0.0), vec3(0.03, 0.022, 0.004), th), mix(vec3(0.42, 0.04, 0.006), vec3(0.34, 0.21, 0.04), th), smoothstep(0.1, 0.42, flame));   // soot to ember (to dark brass)
  col = mix(col, mix(vec3(0.98, 0.3, 0.03), vec3(0.94, 0.7, 0.24), th), smoothstep(0.42, 0.74, flame));                          // to flame (to brass)
  col = mix(col, mix(vec3(1.0, 0.72, 0.34), vec3(1.0, 0.94, 0.72), th), smoothstep(0.84, 1.0, flame));                           // to the white of it
  col += mix(vec3(1.0, 0.45, 0.1), vec3(1.0, 0.8, 0.38), th) * exp(-abs(r - edge - 0.05) * 16.0) * 0.9 * fire;                 // the burning front
  col *= 1.0 - 0.5 * exp(-(r - 0.3) * (r - 0.3) * 30.25) * uHeat;                               // the throat (AUDIT SD II: squared, never a pow of a negative - 5.5 squared)
  col += mix(vec3(1.0, 0.84, 0.56), vec3(0.5, 1.0, 0.66), th) * exp(-r * 6.0) * uHeat * 1.7;                                    // the eye (the Mantella's green)
  vec2 sc = vec2(turn * 200.0, lr * 26.0 - uTime * 22.0);
  float spark = step(0.993, vh(floor(sc))) * (1.0 - smoothstep(0.15, 0.5, abs(fract(sc.x) - 0.5))) * (1.0 - smoothstep(0.25, 0.5, abs(fract(sc.y) - 0.5))) * smoothstep(0.05, 0.3, r);
  col += mix(vec3(1.0, 0.76, 0.38), vec3(1.0, 0.9, 0.58), th) * spark * fire * 2.2;                                             // embers streaking in
  col *= 1.0 - 0.35 * smoothstep(0.75, 1.05, r);                                                 // darker at the corners
  float tint = clamp(uCover, 0.0, 1.0) * 0.5;
  o = vec4(col * fire + mix(vec3(0.3, 0.03, 0.0), vec3(0.22, 0.15, 0.03), th) * tint * (1.0 - fire), fire + tint * (1.0 - fire));   // premultiplied
}`,An=Object.freeze([[On,kn]]),jn=class{constructor(e){this.gl=e;let[[t,n]]=An;this.prog=i(e,t,n,`gate veil`),this.u={};for(let t of[`uRes`,`uTime`,`uFront`,`uCover`,`uHeat`,`uTheme`])this.u[t]=e.getUniformLocation(this.prog,t);this.vao=e.createVertexArray(),e.bindVertexArray(this.vao),this.vbo=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.vbo),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),e.bindVertexArray(null)}draw(e,t,n,r,i=0){let a=this.gl;a.viewport(0,0,e,t),a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT),a.useProgram(this.prog),a.uniform2f(this.u.uRes,e,t),a.uniform1f(this.u.uTime,n),a.uniform1f(this.u.uFront,r.front),a.uniform1f(this.u.uCover,r.cover),a.uniform1f(this.u.uHeat,r.heat),a.uniform1f(this.u.uTheme,i),a.bindVertexArray(this.vao),a.drawArrays(a.TRIANGLES,0,3),a.bindVertexArray(null)}destroy(){let e=this.gl;e.deleteBuffer(this.vbo),e.deleteVertexArray(this.vao),e.deleteProgram(this.prog)}},Mn=e=>a(e?.mk)?.light??X.heart,q=(e,t,n,r=null)=>Object.freeze({share:e,power:t,grit:n,...r?{light:Object.freeze(r)}:{}}),J=Object.freeze({stomp:q(.8,1.15,!0,[1.2,9]),ring:q(.18,.4,!0),hand:q(.45,.8,!1,[1,8]),volley:q(.4,.75,!0,[.8,5]),pulse:q(.7,1.3,!1,[2,30]),reset:q(1,1.6,!1,[3,40]),end:q(1,2,!1,[4,45]),echoRise:q(.6,.9,!1,[1,8]),echoFall:q(.9,1.3,!0,[1.5,10]),heartRise:q(.3,.45,!1),heartBreak:q(.5,.8,!1,[1,6]),stun:q(.6,.9,!1,[1.2,12]),wake:q(.7,.9,!0),slip:q(.45,.7,!0),fall:q(1,2,!1),column:q(.7,1.2,!0),home:q(.5,.7,!1,[1,8])}),Nn=q(.75,.55,!1,[1.4,7]),Y=Object.freeze({fell:1.5,landed:.6,chest:1,gap:500}),Pn=q(.4,.55,!1,[1.2,8]),Fn=Object.freeze({ahead:.8,up:2.2}),In=Object.freeze(o(0,Fn.up,-5+Fn.ahead)),Ln=o(l.x,0,l.z)[1],Rn=Object.freeze([o(l.x,0,l.z)[0],o(l.x,0,l.z)[2],l.r]),zn=e=>Object.freeze(e.checkpoints.map(e=>{let t=o(e.x,e.y,e.z);return Object.freeze([t[0],t[2],e.r])})),Bn=zn(oe);function Vn(e,t,n,r,i=oe){if(!(e<-30+Y.fell))return-1;let a=i.checkpoints;for(let e=0;e<a.length;e++){let i=a[e];if(Math.abs(t-i.x)<Y.landed&&Math.abs(r-i.z)<Y.landed&&Math.abs(n-i.y)<Y.landed)return e}return-1}var X=Object.freeze({brass:Object.freeze([1,.68,.28]),gold:Object.freeze([1,.82,.35]),silver:Object.freeze([.82,.88,1]),mantella:Object.freeze([.45,1,.6]),reset:Object.freeze([.7,1,.85]),end:Object.freeze([1,.32,.26]),heart:Object.freeze([.6,1,.8]),pale:Object.freeze([.85,.9,1])}),Hn=Object.freeze({stomp:Object.freeze([2.5,14]),volley:Object.freeze([1.2,6]),pulse:Object.freeze([1.5,0]),reset:Object.freeze([3,0]),end:Object.freeze([5,0]),fall:Object.freeze([4,0]),echoFall:Object.freeze([1.5,10]),wake:Object.freeze([2,0]),stun:Object.freeze([1.5,20])}),Un=(e,t)=>{let n=Hn[e];return n?n[1]>0?n[0]*Math.max(0,1-t/n[1]):n[0]:0},Z=Object.freeze({n:3,at:1500,step:250}),Wn=Object.freeze({n:6,after:400}),Gn=o(p.x,0,p.z)[1],Kn=Object.freeze([o(p.x,0,p.z)[0],o(p.x,0,p.z)[2],p.r]),qn=Object.freeze(o(p.x,6,p.z)),Jn=Object.freeze([0,0]),Yn=1.2;function Xn({link:n,feet:r=()=>null,shake:i=()=>{},arrived:a=()=>{},ready:s=()=>!0,course:te=oe}){let ie=te===oe?Bn:zn(te),_=[],v=null,y=null,b=!1,x=-1/0,ae=NaN,se=-1/0,S=!1,C=[],ce=[],w=[],T=0,de=(t,n,r,i,a,o,s,c)=>{let l=w[T];l||(l={x:0,y:0,z:0,range:0,color:[0,0,0]},w[T]=l),l.x=n,l.y=r,l.z=i,l.range=a,l.color[0]=o,l.color[1]=s,l.color[2]=c,e(l,t),ce[T++]=l},fe={},E=(e,t,n)=>o(p.x+e,t,p.z+n),D=(e,n,r,i,a=Gn)=>{let o=_.length<16?null:_.reduce((e,t)=>t.at0<e.at0?t:e);return o?(o.edge=Kn,t(o)):(o={at:[0,0,0],at0:0,t:0,kind:r,color:i,floor:NaN,edge:Kn},_.push(o)),o.at[0]=e[0],o.at[1]=e[1],o.at[2]=e[2],o.at0=n,o.kind=r,o.color=i,o.floor=a,o},pe=(e,t,n)=>{D([e[0],e[1]+Y.chest,e[2]],n,Nn,X.gold,e[1]).edge=ie[t]},me=e=>{D(In,e,Pn,X.brass,Ln).edge=Rn},he=()=>{let e=r();if(!e)return null;let t=d(e[0],e[1],e[2]);return[t[0]-p.x,t[2]-p.z]},O=(e,t,n)=>{let r=he();if(!r||!(Hn[e]?.[1]>0)&&!re(r[0],r[1],1.5))return;let a=Un(e,Math.hypot(r[0]-t,r[1]-n));a>=.05&&i(a)},ge=(e,t)=>t===f.remnant?e.rem:t===f.hour?null:e.ec?.[t-f.gold],k=e=>e===f.gold?X.gold:e===f.silver?X.silver:X.brass,_e=e=>{let t=[];return e.rem?.atk&&t.push([f.remnant,e.rem.atk]),(e.ec??[]).forEach((e,n)=>{e.h>0&&e.atk&&t.push([f.gold+n,e.atk])}),e.clk&&t.push([f.hour,e.clk]),t},be=(e,t)=>({fi:e.fi,awake:t>=e.op,stun:t<e.su,fell:!!e.fell,slipped:e.m>0&&e.h/e.m<.2,column:Z.n,home:!0,ec:(e.ec??[]).map(e=>e.h>0),cx:e.cx?e.cx.i:null,hearts:e.cx?e.cx.c.map(e=>e[2]):[],cxc:e.cx?e.cx.c:[],blows:new Set(_e(e).filter(([,e])=>t>=e.at).map(([,e])=>e.i))});function xe(e,t,n,r){let i=u[n.a];if(!i)return;let a=ge(e,t),[o,s]=a?ye(a,n.at):[0,0],l=k(t);if(i===c.stomp){D(E(n.x,.1,n.z),n.at,J.stomp,l);let e=ee(n,n.at+Wn.after);for(let t=0;t<Wn.n;t++){let r=t/Wn.n*Math.PI*2,i=n.x+Math.sin(r)*e,a=n.z+Math.cos(r)*e;Math.hypot(i,a)<=p.r&&D(E(i,.1,a),n.at+Wn.after,J.ring,l)}O(`stomp`,n.x,n.z)}else if(i===c.hand){let e=ne(n,n.at)??n.yw??0,r=(t===f.remnant?h.r:g.r)+Yn;D(E(o+Math.sin(e)*r,(t===f.remnant?h.h:g.h)*.55,s+Math.cos(e)*r),n.at,J.hand,t===f.remnant?X.gold:l)}else if(i===c.volley){for(let e of n.tg??[])D(E(e[0],.1,e[1]),n.at,J.volley,l);let e=he();e&&(n.tg??[]).length&&O(`volley`,...n.tg.reduce((t,n)=>Math.hypot(n[0]-e[0],n[1]-e[1])<Math.hypot(t[0]-e[0],t[1]-e[1])?n:t))}else i===c.pulse?(D(E(0,2,0),n.at,J.pulse,X.mantella),O(`pulse`,0,0)):i===c.reset?e.su>n.at||(D(E(0,3,0),n.at,J.reset,X.reset),O(`reset`,0,0)):i===c.end&&(D(E(0,3,0),n.at,J.end,X.end),O(`end`,0,0))}let A={p:[0,0,0],x:0,z:0},Se=[0,0],j=(e,t,n)=>{let r=e.rem?ye(e.rem,t,Se):Jn;return A.x=r[0],A.z=r[1],A.p=E(r[0],n,r[1]),A},Ce=(e,t,n,r)=>D(E(n[0],1.2,n[1]),t,r,Mn(e)),M=(e,t,n,r)=>{v.blows.has(n.i)||r<n.at||(v.blows.add(n.i),v.blows.size>48&&v.blows.delete(v.blows.values().next().value),r-n.at<500&&xe(e,t,n,r))};return{frame(){let e=n?.state?.(),t=n?.now?.();for(let e=_.length-1;e>=0;e--)Number.isFinite(t)&&t-_[e].at0>1300&&_.splice(e,1);let i=r();if(i){let e=i[0]-m[0],n=i[1]-m[1],r=i[2]-m[2],o=t-se<Y.gap?Vn(ae,e,n,r,te):-1;o>=0&&pe(i,o,t),!S&&s()&&(Number.isFinite(t)&&Math.hypot(e-l.x,r-l.z)<l.r&&(me(t),a()),S=!0),ae=n,se=Number.isFinite(t)?t:-1/0}else ae=NaN,S=!1;if(!e||!(e.fi>0)||!Number.isFinite(t)){v=null;return}if(!v||v.fi!==e.fi){v=be(e,t);return}if(e.fell&&!v.fell&&(v.fell=!0,t-e.fell.at<1500)){let n=j(e,t,h.h*.5);D(n.p,e.fell.at,J.fall,X.gold),x=e.fell.at,O(`fall`,n.x,n.z),v.column=0,v.home=!1}if(e.fell){let n=t-e.fell.at,[r,i]=e.rem?ye(e.rem,e.fell.at):[0,0];for(;v.column<Z.n&&n>=Z.at+v.column*Z.step;v.column++)D(E(r,.1,i),e.fell.at+Z.at+v.column*Z.step,J.column,X.brass);if(!v.home&&n>=4e3){v.home=!0;let[t,n]=At(r,i);D(E(t,.1,n),e.fell.at+ve,J.home,X.pale)}return}if(e.lost)return;let o=t>=e.op;if(o&&!v.awake&&t-e.op<1500){let n=j(e,t,.1);D(n.p,e.op,J.wake,X.brass),O(`wake`,n.x,n.z)}v.awake=o;let c=t<e.su;if(c&&!v.stun){let n=j(e,t,h.h*.6);D(n.p,t,J.stun,Mn(e)),O(`stun`,n.x,n.z)}v.stun=c,!v.slipped&&e.m>0&&e.h/e.m<.2&&(v.slipped=!0,D(j(e,t,h.h*.5).p,t,J.slip,X.brass));let u=e.ec;if(u)for(let e=0;e<u.length;e++){let n=u[e],r=n.h>0;if(r!==(v.ec[e]??!1)){let[i,a]=ye(n,t),o=e===0?X.gold:X.silver;r?D(E(i,g.h*.5,a),t,J.echoRise,o):(D(E(i,g.h*.5,a),t,J.echoFall,o),O(`echoFall`,i,a))}v.ec[e]=r}else v.ec.length&&(v.ec=[]);let d=e.cx;if(d&&d.i!==v.cx){v.cx=d.i,v.hearts=d.c.map(e=>e[2]),v.cxc=d.c;for(let n=0;n<d.c.length;n++)Ce(e,t,d.c[n],J.heartRise)}else if(d){for(let n=0;n<d.c.length;n++){let r=d.c[n];(v.hearts[n]??0)>0&&!(r[2]>0)&&Ce(e,t,r,J.heartBreak),v.hearts[n]=r[2]}v.cxc=d.c}else if(v.cx!==null||v.hearts.length||v.cxc.length){if(v.cx!==null)for(let n=0;n<v.cxc.length;n++)(v.hearts[n]??0)>0&&Ce(e,t,v.cxc[n],J.heartBreak);v.cx=null,v.hearts=[],v.cxc=[]}if(e.rem?.atk&&M(e,f.remnant,e.rem.atk,t),u)for(let n=0;n<u.length;n++)u[n].h>0&&u[n].atk&&M(e,f.gold+n,u[n].atk,t);e.clk&&M(e,f.hour,e.clk,t)},bursts(e){C.length=0;for(let t of _)t.t=(e-t.at0)/1e3,t.kind===Nn&&(t.t=t.t>=0?ue/1e3-t.t:-1),t.t>=0&&t.t<1100/1e3&&C.push(t);return C},lights(e){T=0;for(let t=0;t<_.length;t++){let n=_[t],r=n.kind?.light,i=e-n.at0;if(!r||!(i>=0&&i<450))continue;let a=r[0]*(1-i/450),o=n.kind===Nn,s=o?r[0]-a:a;de(n,n.at[0],n.at[1]+ +!o,n.at[2],r[1],n.color[0]*s,n.color[1]*s,n.color[2]*s)}if(e>=x&&e-x<400){let t=4*(1-(e-x)/400);de(fe,qn[0],qn[1],qn[2],40,t,t*.9,t*.7)}return ce.length=T,ce},warm(e){if(!b&&e){b=!0;try{y=new le(e)}catch(e){console.warn(`[sd] the blows' sparks would not build`,e?.message??e),y=null}}},draw(e,t,n,r,i,a=null,o=0){let s=this.bursts(i);if(!s.length)return!1;if(!b&&e){b=!0;try{y=new le(e)}catch(e){console.warn(`[sd] the blows' sparks would not build`,e?.message??e),y=null}}return y?(y.draw(s,null,t,n,r,i/1e3,a,o),y.bursts>0):!1},leave(){v=null,_.length=0,x=-1/0,S=!1},away(){S=!1,ae=NaN},rewind(e,t){let n=te.checkpoints[e];n&&pe(o(n.x,n.y,n.z),e,t)},exhale(e){me(e)}}}var Zn=.08,Q=Object.freeze({deep:9,half:2.6,ceil:3.8,texel:.0625,course:8,block:16}),Qn=2.6,$n=1.5,$=`#version 300 es
precision highp float;
`,er=`uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform vec3 uFogColor;
`,tr=$+`layout(location = 0) in vec2 aDisc;
uniform mat4 uView, uProj, uModel;
uniform vec2 uSize;   // the opening's half-size across and up (m) - a disc's radius twice, an arch's own
out vec2 vDisc;
out vec3 vWorld;
void main() {
  vDisc = aDisc;
  vec4 w = uModel * vec4(aDisc * uSize, 0.0, 1.0);
  vWorld = w.xyz;
  gl_Position = uProj * uView * w;
}`,nr=$+`in vec2 vDisc;
in vec3 vWorld;
uniform mat4 uModel;
uniform mat3 uToLocal;   // the world's directions into the ring's frame
uniform vec2 uSize;
uniform vec3 uEye;
uniform float uLight;    // the state's light, 0..1
uniform float uEmber;    // a refusal's ember, 0..1
uniform vec4 uRipple;    // a step through: its point (disc coords), its strength, its age (s)
uniform float uSteps;
${er}out vec4 o;
${me}${k}${n}${r}${w}
const vec3 GOLD = vec3(1.0, 0.78, 0.4);
const vec3 HOUR_AIR = vec3(0.2, 0.15, 0.07);   // the Hour's own haze (world/superDungeon/sdRealm.js SD_REALM_FOG) - its air seen through
const vec3 LIP = vec3(1.0, 0.92, 0.62);
const vec3 EMBER = vec3(1.0, 0.376, 0.157);
// the window's ray at its point g (-1..1 across): a step through ripples it from its point, inward; then the eye's own ray
// through the point, MAGNIFIED about the ring's heart (a window into another place shows more of it than its opening
// would: the whole face from the hall, true parallax kept), turned into the ring's frame
vec3 windowRay(vec2 g) {
  vec2 rp = g - uRipple.xy;
  float wave = uRipple.z > 0.0 ? uRipple.z * exp(-uRipple.w * 2.5) * sin(length(rp) * 18.0 - uRipple.w * 14.0) * exp(-length(rp) * 2.0) : 0.0;
  vec3 wp = (uModel * vec4(g * uSize * (1.0 + 0.04 * wave), 0.0, 1.0)).xyz;
  vec3 rc = normalize((uModel * vec4(0.0, 0.0, 0.0, 1.0)).xyz - uEye), rw = normalize(wp - uEye);
  return uToLocal * normalize(rc + (rw - rc) * ${Qn.toFixed(2)});
}
void main() {
  vec2 cell = floor((vDisc * 0.5 + 0.5) * ${128 .toFixed(1)});
  vec2 g = (cell + 0.5) / ${128 .toFixed(1)} * 2.0 - 1.0;
  float r = length(g);
  if (r > 1.0) discard;
  float ang = atan(g.x, g.y);
  vec3 ray = windowRay(g);
  vec3 col = sdSkyAt(ray) * ${$n.toFixed(2)} + HOUR_AIR * (0.35 + 0.4 * r);
  // the gold dragged inward from the rim, spiralling slowly
  float lr = log(max(r, 1e-3));
  float flow = dnoise(vec2(ang * 3.0 + lr * 4.0 + uTime * 0.35, lr * 7.0 - uTime * 0.9)) * 0.6 + dnoise(vec2(ang * 7.0 - lr * 3.0, lr * 13.0 - uTime * 1.6)) * 0.4;
  float fil = step(0.68, flow) * smoothstep(0.55, 0.95, r);
  col = mix(col, GOLD * (0.55 + 0.45 * r), fil * 0.85);
  col = mix(col, LIP, step(0.955, r));
  col += GOLD * 0.35 * (1.0 - smoothstep(0.0, 0.32, r));   // the core
  col = mix(col, EMBER * (0.4 + 0.5 * dnoise(g * 6.0 + uTime)), uEmber * 0.85);
  col *= uLight;
  col = mix(uFogColor, col, fogFactorAt(vWorld));
  o = vec4(sdPixel(col, cell, uSteps), 1.0);
}`,rr=$+`in vec2 vDisc;
in vec3 vWorld;
uniform mat4 uModel;
uniform mat3 uToLocal;
uniform vec2 uSize;
uniform vec3 uEye;
uniform float uFloor;    // the floor under the ring's heart, in the ring's frame (m, below it)
uniform float uLight;
uniform float uTime;
uniform float uSteps;
${er}out vec4 o;
${k}${n}${r}${w}
const vec3 GOLD = vec3(1.0, 0.78, 0.4);
const vec3 LIP = vec3(1.0, 0.92, 0.62);
const vec3 MOON = vec3(0.85, 0.9, 1.0);
// the classic dungeon's brown stone, three tones and its mortar
const vec3 STONE0 = vec3(0.32, 0.25, 0.18), STONE1 = vec3(0.4, 0.31, 0.22), STONE2 = vec3(0.26, 0.2, 0.15), MORTAR = vec3(0.12, 0.09, 0.07);
// a face of coursed stone at (u, v) metres: courses SD_HOLLOW_ROOM.course texels high, blocks .block long, every other
// course half a block over, a 1-texel joint; three tones by hash, a little grain
vec3 stone(vec2 uv, float seed) {
  vec2 tx = floor(uv / ${Q.texel.toFixed(4)});
  float row = floor(tx.y / ${Q.course.toFixed(1)});
  float col = floor((tx.x + mod(row, 2.0) * ${(Q.block/2).toFixed(1)}) / ${Q.block.toFixed(1)});
  float jx = mod(tx.x + mod(row, 2.0) * ${(Q.block/2).toFixed(1)}, ${Q.block.toFixed(1)}), jy = mod(tx.y, ${Q.course.toFixed(1)});
  if (jx < 1.0 || jy < 1.0) return MORTAR;
  float h = dhash(vec2(col, row) + seed);
  vec3 c = h < 0.33 ? STONE0 : h < 0.66 ? STONE1 : STONE2;
  if (jy > ${(Q.course-1.5).toFixed(1)}) c *= 1.18;   // each block's top edge catches the light
  return c * (0.88 + 0.24 * dhash(tx * 0.37 + seed));
}
// the eye's ray into the room behind the ring (+z, away from the eye), and where it meets the room: its colour there
vec3 hollowAt(vec2 g) {
  vec3 o3 = vec3(g * uSize, 0.0);
  vec3 e = uToLocal * (uEye - (uModel * vec4(0.0, 0.0, 0.0, 1.0)).xyz);
  vec3 wp = (uModel * vec4(g * uSize, 0.0, 1.0)).xyz;
  vec3 d = uToLocal * normalize(wp - uEye);
  if (e.z > 0.0) { d.z = -d.z; d.x = -d.x; }   // the room is always behind the ring as the eye stands (its right the eye's right)
  d.z = max(d.z, 0.05);
  float W = ${Q.half.toFixed(2)}, D = ${Q.deep.toFixed(2)}, F = -uFloor, C = -uFloor + ${Q.ceil.toFixed(2)};
  float tx = ((d.x > 0.0 ? W : -W) - o3.x) / (abs(d.x) < 1e-4 ? 1e-4 : d.x);
  float ty = ((d.y > 0.0 ? C : F) - o3.y) / (abs(d.y) < 1e-4 ? 1e-4 : d.y);
  float tz = (D - o3.z) / d.z;
  float t = min(tx, min(ty, tz));
  vec3 h = o3 + d * t;
  vec3 c;
  float face;   // the face's light from the front: walls and the floor lit, the ceiling least
  if (t == tz) {
    c = stone(vec2(h.x + 7.0, h.y - F), 1.0); face = 1.0;
    // a doorway in the far wall, round-headed, black beyond: the hall goes on
    vec2 dq = vec2(h.x, h.y - F);
    if (abs(dq.x) < 0.8 && (dq.y < 2.0 || length(vec2(dq.x, dq.y - 2.0)) < 0.8)) c = vec3(0.015, 0.012, 0.01);
    else if (abs(dq.x) < 0.95 && (dq.y < 2.0 || length(vec2(dq.x, dq.y - 2.0)) < 0.95)) c *= 1.35;   // its dressed jambs
  }
  else if (t == tx) { c = stone(vec2(h.z, h.y - F), d.x > 0.0 ? 2.0 : 3.0); face = 0.8; }
  else if (d.y < 0.0) { c = stone(vec2(h.x * 0.5 + 9.0, h.z * 2.0), 4.0) * 0.9; face = 0.9; }
  else { c = stone(vec2(h.x, h.z), 5.0) * 0.6; face = 0.4; }
  // lit only from the front, in the Rift's gold, falling off into the dark; the Return's silver on the right wall
  float fall = 1.0 / (1.0 + h.z * h.z * 0.06);
  vec3 lit = c * GOLD * (0.3 + 1.5 * fall * face);
  if (t == tx && d.x > 0.0) {
    vec2 q = vec2((h.z - 4.5) / 1.3, (h.y - F - 1.6) / 1.6);
    lit += c * MOON * 1.1 * (1.0 - smoothstep(0.0, 1.0, length(q)));
  }
  return lit;
}
void main() {
  vec2 cell = floor((vDisc * 0.5 + 0.5) * ${128 .toFixed(1)});
  vec2 g = (cell + 0.5) / ${128 .toFixed(1)} * 2.0 - 1.0;
  float r = length(g);
  if (r > 1.0) discard;
  vec3 col = hollowAt(g);
  // the ring's own gold at its rim, the white-gold lip, as the Rift's
  float ang = atan(g.x, g.y), lr = log(max(r, 1e-3));
  float fil = step(0.7, dnoise(vec2(ang * 3.0 - lr * 4.0 - uTime * 0.35, lr * 7.0 + uTime * 0.9))) * smoothstep(0.7, 0.98, r);
  col = mix(col, GOLD * 0.8, fil * 0.7);
  col = mix(col, LIP, step(0.955, r));
  col *= uLight;
  col = mix(uFogColor, col, fogFactorAt(vWorld));
  o = vec4(sdPixel(col, cell, uSteps), 1.0);
}`,ir=$+`layout(location = 0) in vec2 aDisc;
uniform mat4 uView, uProj, uModel;
uniform float uReach;
out vec2 vP;
out vec3 vWorld;
void main() {
  vP = aDisc * uReach;
  vec4 w = uModel * vec4(vP.x, 0.02, vP.y, 1.0);
  vWorld = w.xyz;
  gl_Position = uProj * uView * w;
}`,ar=$+`in vec2 vP;
in vec3 vWorld;
uniform float uRadii[8];   // the hall's edge along each bearing (m), the first along +x, turning toward +z
uniform float uCrater;   // the crater's rim (m) - the light seeps from it
uniform float uGear;     // the gear's turn (radians)
uniform float uPulse;    // the toll's wave: how far out it has run (m), < 0 none
uniform vec3 uColor;     // the light's colour at its state
uniform float uSteps;
${er}out vec4 o;
${k}${n}${r}${w}
const float TAU = 6.283185307179586;
void main() {
  vec2 cell = floor(vP / ${Zn.toFixed(3)});
  vec2 p = (cell + 0.5) * ${Zn.toFixed(3)};
  float r = length(p), a = mod(atan(p.y, p.x) + TAU, TAU);
  float f = a / TAU * ${8 .toFixed(1)};
  int i0 = int(floor(f)) % 8, i1 = (i0 + 1) % 8;
  float edge = mix(uRadii[i0], uRadii[i1], fract(f));
  if (r > edge || r < uCrater * 0.85) discard;
  float t = (r - uCrater) / max(edge - uCrater, 0.1);
  float base = 0.32 * (1.0 - smoothstep(0.0, 1.0, t)) * (1.0 - smoothstep(0.85, 1.0, r / edge));
  // twelve hour ticks seeping from the crater, and six cracks running to the walls
  float ha = mod(atan(p.x, p.y) + TAU, TAU);
  float tick = step(abs(fract(ha / TAU * 12.0 + 0.5) - 0.5), 0.035) * (1.0 - smoothstep(0.0, 0.45, t));
  float jag = (dnoise(vec2(r * 2.2, 3.0)) - 0.5) * 0.12;
  float crack = step(abs(fract((ha + jag) / TAU * 6.0 + 0.25) - 0.5), 0.012 + 0.01 * (1.0 - t));
  // the gear's teeth turning across it - a gobo of 36 spokes
  float spoke = 0.55 + 0.45 * step(0.5, fract((ha - uGear) / TAU * 36.0));
  float pulse = uPulse > 0.0 ? exp(-(r - uPulse) * (r - uPulse) * 3.0) * (1.0 - smoothstep(0.0, 1.0, uPulse / max(edge, 0.1))) : 0.0;
  float k = (base * spoke + 0.45 * tick + 0.35 * crack * (1.0 - t * 0.6)) + 0.25 * pulse;
  vec3 col = uColor * k * fogFactorAt(vWorld);
  o = vec4(sdPixel(col, cell, uSteps), 1.0);
}`,or=$+`in vec2 vDisc;
in vec3 vWorld;
uniform vec2 uSize;
uniform float uHour;     // the game's hour, 0..24
uniform float uClouds;   // the clouds' drift (s)
uniform float uFade;     // its going out, 0 (clear) .. 1 (clouded over)
uniform float uSteps;
${er}out vec4 o;
${k}${n}${r}${w}${O}
const vec3 DAY_LO = vec3(0.361, 0.549, 0.824);
const vec3 DAY_HI = vec3(0.588, 0.745, 0.922);
const vec3 DUSK_LO = vec3(0.824, 0.471, 0.235);
const vec3 DUSK_HI = vec3(0.353, 0.235, 0.431);
const vec3 NIGHT = vec3(0.055, 0.078, 0.173);
void main() {
  vec2 cell = floor((vDisc * 0.5 + 0.5) * vec2(48.0, 80.0));
  vec2 g = (cell + 0.5) / vec2(48.0, 80.0);   // 0..1 across, 0..1 up
  // the hour: day 7-17, dusk 17-20 and 5-7, night otherwise
  float h = mod(uHour, 24.0);
  float day = smoothstep(5.5, 7.5, h) * (1.0 - smoothstep(17.0, 19.0, h));
  float dusk = (smoothstep(4.5, 6.0, h) * (1.0 - smoothstep(6.0, 7.5, h))) + (smoothstep(16.5, 18.0, h) * (1.0 - smoothstep(19.0, 20.5, h)));
  vec3 sky = mix(DAY_LO, DAY_HI, g.y) * day + mix(DUSK_LO, DUSK_HI, g.y) * dusk;
  float night = clamp(1.0 - day - dusk, 0.0, 1.0);
  sky += NIGHT * night;
  // the clouds: two sheets of value noise on the window's grid
  float c = dnoise(vec2(g.x * 5.0 + uClouds * 0.02, g.y * 3.0)) * 0.6 + dnoise(vec2(g.x * 11.0 - uClouds * 0.035, g.y * 6.0 + 3.0)) * 0.4;
  float cloud = step(0.62, c) * (0.4 + 0.6 * g.y);
  sky = mix(sky, mix(vec3(0.85, 0.86, 0.9), vec3(0.3, 0.3, 0.4), night) * (0.6 + 0.4 * day), cloud * 0.8);
  // at night the stars, red Masser and pale Secunda
  if (night > 0.3) {
    if (dhash(cell * 0.71 + 3.1) > 0.985) sky += vec3(0.8, 0.82, 0.9) * night;
    if (length((g - vec2(0.3, 0.72)) * vec2(1.0, 1.66)) < 0.11) sky = mix(sky, vec3(0.85, 0.3, 0.25), night);
    if (length((g - vec2(0.68, 0.8)) * vec2(1.0, 1.66)) < 0.065) sky = mix(sky, vec3(0.85, 0.86, 0.9), night);
  }
  // the city along the sill, right way up: Daggerfall's towers (v down from their tops reads up the window)
  if (g.y < 0.42) {
    float v = g.y / 0.42;   // up from the sill: the ground along it, the towers rising, their spires
    float m = skyline0(g.x * 2.0 - 1.0, v);
    vec3 town = vec3(0.04, 0.035, 0.05);
    if (m > 0.5 && g.y > 0.05 && fract(g.y * 40.0) < 0.5 && fract(g.x * 24.0) < 0.5 && dhash(floor(vec2(g.x * 24.0, g.y * 40.0)) + 7.0) > 0.78) town = vec3(1.0, 0.7, 0.32) * (0.4 + 0.6 * night);
    sky = mix(sky, town, m);
  }
  // going out: clouded over from the top, in a dither
  float fade = step(1.0 - uFade * 1.15 + bayer4(cell) * 0.15, g.y);
  sky = mix(sky, vec3(0.22, 0.22, 0.24), fade);
  sky = mix(uFogColor, sky, fogFactorAt(vWorld));
  o = vec4(sdPixel(sky * 0.85, cell, uSteps), 1.0);
}`;function sr(e){let t=[];for(let n=0;n<e;n++){let r=n/e*Math.PI*2,i=(n+1)/e*Math.PI*2;t.push(0,0,Math.sin(r),Math.cos(r),Math.sin(i),Math.cos(i))}return new Float32Array(t)}function cr(e,t){let n=[];for(let r=0;r+1<e.length;r++){let i=e[r],a=e[r+1];n.push(0,0,i[0]/t[0],i[1]/t[1],a[0]/t[0],a[1]/t[1])}return new Float32Array(n)}var lr=[`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`,`uFogColor`];function ur(e,t,n){e.uniform1i(t.uFogMode,n?n.mode:0),e.uniform1f(t.uFogDensity,n?.density??0),e.uniform2fv(t.uFogRange,n?.range??[0,1]),e.uniform3fv(t.uCamPos,n?.camPos??[0,0,0]),e.uniform3fv(t.uFogColor,n?.color??[0,0,0])}var dr=new Float32Array(4),fr=class{constructor(e){this.gl=e;let t=(t,n,r,a)=>{let o=i(e,t,n,r),s={};for(let t of a)s[t]=e.getUniformLocation(o,t);return{prog:o,u:s}};this.win=t(tr,nr,`sd rift window`,[`uView`,`uProj`,`uModel`,`uSize`,`uToLocal`,`uEye`,`uLight`,`uEmber`,`uRipple`,`uSteps`,`uSkyMap`,`uTime`,`uGain`,`uClock`,...lr]),this.floor=t(ir,ar,`sd rift floor`,[`uView`,`uProj`,`uModel`,`uReach`,`uRadii`,`uCrater`,`uGear`,`uPulse`,`uColor`,`uSteps`,...lr]),this.bay=t(tr,or,`sd return window`,[`uView`,`uProj`,`uModel`,`uSize`,`uHour`,`uClouds`,`uFade`,`uSteps`,...lr]),this.hollow=t(tr,rr,`sd way back window`,[`uView`,`uProj`,`uModel`,`uSize`,`uToLocal`,`uEye`,`uFloor`,`uLight`,`uTime`,`uSteps`,...lr]);let n=t=>{let n=e.createVertexArray();return e.bindVertexArray(n),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,t,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),e.bindVertexArray(null),{vao:n,count:t.length/2}};this.disc=n(sr(48)),this._arches=new Map,this._vao=n,this._radii=new Float32Array(8),this._size=new Float32Array(2),this.drawn=0}archOf(e,t,n){let r=this._arches.get(e);return r||(r=this._vao(cr(t,n)),this._arches.set(e,r)),r}_common(e,t,n,r,i){let a=this.gl;a.uniformMatrix4fv(e.uView,!1,n),a.uniformMatrix4fv(e.uProj,!1,t),a.uniformMatrix4fv(e.uModel,!1,r),ur(a,e,i)}draw(e,t,n,r=null,i=10){let a=this.gl,o=0;if(a.enable(a.DEPTH_TEST),a.depthMask(!1),a.disable(a.CULL_FACE),n.window?.hollow){let s=n.window,c=this.hollow,l=c.u;a.disable(a.BLEND),a.useProgram(c.prog),this._common(l,e,t,s.model,r),this._size[0]=this._size[1]=s.radius,a.uniform2fv(l.uSize,this._size),a.uniformMatrix3fv(l.uToLocal,!1,s.toLocal),a.uniform3fv(l.uEye,s.eye),a.uniform1f(l.uFloor,s.hollow.floor),a.uniform1f(l.uLight,s.light??1),a.uniform1f(l.uTime,he(s.sky?.seconds??0)),a.uniform1f(l.uSteps,i),a.bindVertexArray(this.disc.vao),a.drawArrays(a.TRIANGLES,0,this.disc.count),o++}else if(n.window?.sky?.map){let s=n.window,c=this.win,l=c.u;a.disable(a.BLEND),a.useProgram(c.prog),this._common(l,e,t,s.model,r),this._size[0]=this._size[1]=s.radius,a.uniform2fv(l.uSize,this._size),a.uniformMatrix3fv(l.uToLocal,!1,s.toLocal),a.uniform3fv(l.uEye,s.eye),a.uniform1f(l.uLight,s.light??1),a.uniform1f(l.uEmber,s.ember??0),a.uniform4fv(l.uRipple,s.ripple??[0,0,0,9]),a.uniform1f(l.uSteps,i),a.uniform1f(l.uTime,he(s.sky.seconds)),a.uniform1f(l.uGain,s.sky.gain??1),a.uniform4fv(l.uClock,s.sky.clock??dr),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,s.sky.map),a.uniform1i(l.uSkyMap,0),a.bindVertexArray(this.disc.vao),a.drawArrays(a.TRIANGLES,0,this.disc.count),o++}if(n.bay){let s=n.bay,c=this.bay,l=c.u,u=this.archOf(s.key,s.outline,s.half);a.disable(a.BLEND),a.useProgram(c.prog),this._common(l,e,t,s.model,r),this._size[0]=s.half[0],this._size[1]=s.half[1],a.uniform2fv(l.uSize,this._size),a.uniform1f(l.uHour,s.hour??12),a.uniform1f(l.uClouds,s.clouds??0),a.uniform1f(l.uFade,s.fade??0),a.uniform1f(l.uSteps,i),a.bindVertexArray(u.vao),a.drawArrays(a.TRIANGLES,0,u.count),o++}if(n.floor){let s=n.floor,c=this.floor,l=c.u;a.enable(a.BLEND),a.blendFunc(a.ONE,a.ONE),a.useProgram(c.prog),this._common(l,e,t,s.model,r);for(let e=0;e<8;e++)this._radii[e]=s.radii?.[e]??s.reach;a.uniform1f(l.uReach,s.reach),a.uniform1fv(l.uRadii,this._radii),a.uniform1f(l.uCrater,s.crater),a.uniform1f(l.uGear,s.gear??0),a.uniform1f(l.uPulse,s.pulse??-1),a.uniform3fv(l.uColor,s.color),a.uniform1f(l.uSteps,i),a.bindVertexArray(this.disc.vao),a.drawArrays(a.TRIANGLES,0,this.disc.count),a.disable(a.BLEND),o++}return a.bindVertexArray(null),a.depthMask(!0),a.enable(a.CULL_FACE),this.drawn=o,o>0}};export{Ze as C,Be as D,He as E,Me as O,nt as S,Ne as T,st as _,_n as a,dt as b,vn as c,ln as d,dn as f,Et as g,Mt as h,jn as i,En as l,At as m,Xn as n,Sn as o,un as p,An as r,K as s,fr as t,gn as u,gt as v,Qe as w,ut as x,ot as y};