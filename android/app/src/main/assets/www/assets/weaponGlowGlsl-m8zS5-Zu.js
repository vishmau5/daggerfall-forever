var e=e=>Math.min(8,Math.max(.5,e/200)),t=Object.freeze([4.75,3.25,2,1]),n=1.8,r=.6,i=Object.freeze([6,7.5,9]),a=e=>e===`fire`?Math.max(t[0]*n,...i):t[0];function o(t,n){let r=a(t),i=0;for(let t=0;t<4;t++)i=Math.ceil(r*e(n+2*i))+1;return i}var s=.999,c=1e-4,l=-1e-5,u=1.999/2-2/65535,d=Object.freeze({fire:7.35,frost:6.1,shock:10,arcane:2.8,brand:3.4,edge:3.4,gilded:3.2}),f=e=>d[e]+(e===`fire`?3:0),p=Object.freeze(Object.fromEntries([`fire`,`frost`,`shock`,`arcane`,`brand`,`edge`,`gilded`].map(e=>{let t=d[e],i=f(e);return[e,Object.freeze(e===`fire`?[Math.floor(i),Math.floor(t*r),Math.floor(i*n)]:[Math.floor(i),Math.floor(i),Math.floor(i)])]}))),m=`
uniform vec3 uRamp[4];
float gwHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
// value noise, periodic in y over py lattice rows - a scroll of exactly py rows a clock period wraps seamlessly
float gwNoise(vec2 x, float py) {
  vec2 i = floor(x);
  vec2 f = x - i;
  vec2 u = f * f * (3.0 - 2.0 * f);
  float y0 = mod(i.y, py);
  float y1 = mod(i.y + 1.0, py);
  float a = gwHash(vec2(i.x, y0));
  float b = gwHash(vec2(i.x + 1.0, y0));
  float c = gwHash(vec2(i.x, y1));
  float d = gwHash(vec2(i.x + 1.0, y1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
// the distance a texel is from a solid one, in the look's own metric (o: from the texel to the solid, y up)
float gwMetric(int look, vec2 o) {
  if (look == 1) return length(vec2(o.x, o.y * (o.y < 0.0 ? ${(1/n).toFixed(6)} : ${(1/r).toFixed(6)})));
  if (look == 2) return max(abs(o.x), abs(o.y));
  if (look == 3) return abs(o.x) + abs(o.y);
  return length(o);
}
// how far the band stands off the edge here, now
float gwReach(int look, vec2 c, float t, float lv) {
  if (look == 1) {
    float n1 = gwNoise(vec2(c.x * 0.45, c.y * 0.3 - t * 2.0), 480.0);
    float n2 = gwNoise(vec2(c.x * 0.9 + 17.0, c.y * 0.6 - t * 4.0), 960.0);
    return (1.2 + 1.0 * lv) * (0.5 + n1 * (0.75 + 0.5 * n2));
  }
  if (look == 2) {
    float spike = step(0.86, gwHash(floor(c) + 31.0));
    float breath = 0.5 + 0.5 * sin(t * 2.0943951);
    return 0.8 + 0.8 * lv + spike * (0.6 + 0.6 * lv) + 0.5 * breath;
  }
  if (look == 3) {
    float s = floor(t * 12.0);
    float arc = gwNoise(floor(c * 0.5) * 0.9 + vec2(s * 3.7, s * 1.3), 4096.0);
    float surge = step(0.8, gwHash(vec2(floor(t * 3.0), 7.0)));
    return 1.6 + 0.3 * lv + smoothstep(0.55, 0.85, arc) * (2.0 + 1.5 * lv) + surge;
  }
  if (look == 5) {   // ARMORY: the Brand of the Breach - molten fire running DOWN the weapon, drips hanging off it, a gout
    // of it falling down each column in turn
    float n = gwNoise(vec2(c.x * 0.5, c.y * 0.35 + t * 2.0), 480.0);
    float drip = step(0.82, gwHash(vec2(floor(c.x * 0.5), 3.0))) * (0.5 + 0.5 * gwNoise(vec2(c.x, c.y * 0.2 + t * 1.0), 240.0));
    float fall = pow(fract(c.y * 0.05 + t * 0.5 + gwHash(vec2(floor(c.x * 0.33), 5.0))), 6.0);
    return (1.0 + 0.7 * lv) * (0.6 + 0.8 * max(max(n, drip), fall));
  }
  if (look == 6) {   // ARMORY: the Eternal Edge - a crisp line round the blade, a light running along it and a fainter one back
    float run = pow(0.5 + 0.5 * sin(t * 1.5707963 - (c.x + c.y) * 0.18), 8.0);
    float back = pow(0.5 + 0.5 * sin(t * 1.0471976 + (c.x + c.y) * 0.11), 12.0);
    return 1.0 + 0.4 * lv + 1.6 * max(run, 0.6 * back);
  }
  if (look == 7) {   // GILDED-GLOW: a slow regal pulse - the halo swells every 4 s, a crest of light walks round it every 6 s
    float beat = 0.5 + 0.5 * sin(t * 1.5707963);
    float crest = pow(0.5 + 0.5 * sin(t * 1.0471976 - (c.x - c.y) * 0.14), 6.0);
    return 1.2 + 0.4 * lv + 0.6 * beat + 0.6 * crest;
  }
  float w = 0.5 + 0.5 * sin(t * 1.5707963 + c.x * 0.15 + c.y * 0.1);
  return 1.6 + 0.6 * lv * (0.7 + 0.3 * w);
}
// the band's colour at h (1 at the edge, 0 at the reach) - four steps of the ramp; alpha 0 is a gap
vec4 gwShade(int look, float h, vec2 c, float t, float lv) {
  int q = int(clamp(floor(h * 4.0 - 0.5), 0.0, 3.0));
  vec3 col = uRamp[q];
  float a = 0.55 + 0.45 * h;
  if (look == 2 && gwHash(floor(c) + floor(t * 5.0) * 7.31) > 0.972) { col = uRamp[3]; a = 1.0; }
  if (look == 3 && gwHash(floor(c * 0.5) + floor(t * 12.0) * 13.0) < 0.18) return vec4(0.0);
  if (look == 6 && h > 0.7) { col = uRamp[3]; a = 1.0; }   // ARMORY: the Edge's line white-hot at the blade
  if ((look == 5 || look == 6) && gwHash(floor(c) + floor(t * 6.0) * 3.17) > 0.982) { col = uRamp[3]; a = 1.0; }   // ARMORY: a spark caught in the band
  if (look == 7) col = uRamp[int(clamp(floor(h * 4.0 + 0.5), 0.0, 3.0))];   // GILDED-GLOW: a step hotter - crimson by the blade, its core at the swell
  if (look == 7 && gwHash(floor(c) + floor(t * 4.0) * 2.71) > 0.988) { col = uRamp[3]; a = 1.0; }   // GILDED-GLOW: a jewel's glint, slower
  return vec4(col, a * (0.75 + 0.083 * lv));
}
// an ember over a flame: rising a cell a step, six steps a second
bool gwEmber(vec2 c, float t, float lv) {
  return gwHash(vec2(floor(c.x), mod(floor(c.y) - floor(t * 6.0), 1440.0))) > 0.993 - 0.002 * lv;
}
// the weapon's own edge, lit by its element: x the colour's share
vec4 gwRim(int look, vec2 c, float t, float lv) {
  float k = 0.3;
  if (look == 1) k = 0.25 + 0.35 * gwNoise(vec2(c.x * 0.6, c.y * 0.6 - t * 3.0), 720.0);
  else if (look == 2) k = 0.3 + 0.2 * (0.5 + 0.5 * sin(t * 2.0943951));
  else if (look == 3) k = gwHash(floor(c * 0.5) + floor(t * 12.0) * 5.0) > 0.5 ? 0.65 : 0.15;
  else if (look == 5) k = 0.3 + 0.35 * gwNoise(vec2(c.x * 0.6, c.y * 0.6 + t * 2.0), 480.0);
  else if (look == 6) k = 0.4 + 0.45 * pow(0.5 + 0.5 * sin(t * 1.5707963 - (c.x + c.y) * 0.18), 8.0);
  else if (look == 7) k = 0.3 + 0.25 * (0.5 + 0.5 * sin(t * 1.5707963));   // GILDED-GLOW: the edge breathes with the halo
  return vec4(uRamp[2], k * (0.7 + 0.1 * lv));
}
// the Morrowind charge's pattern on the surface, 0..1: fire boils up the screen, frost is facets that glint in turn,
// shock is veins that jump twelve times a second, arcane a slow swirl
float gwSurface(int look, vec2 uv, vec2 c, float t) {
  if (look == 1) return smoothstep(0.4, 0.95, gwNoise(vec2(c.x * 0.5, c.y * 0.35 - t * 2.5), 600.0));
  if (look == 2) {
    float f = gwHash(floor(uv * 24.0));
    return pow(0.5 + 0.5 * sin(t * 2.0943951 + f * 6.2831853), 6.0);
  }
  if (look == 3) {
    float s = floor(t * 12.0);
    return 1.0 - smoothstep(0.0, 0.07, abs(gwNoise(c * 0.6 + vec2(s * 5.1, s * 2.3), 4096.0) - 0.5));
  }
  if (look == 5) return max(smoothstep(0.45, 0.95, gwNoise(vec2(c.x * 0.5, c.y * 0.35 + t * 2.0), 480.0)), 0.6 * (1.0 - smoothstep(0.0, 0.05, abs(gwNoise(c * 0.4 + 9.0, 4096.0) - 0.5))));   // ARMORY: the Brand's fire runs down its cracks
  if (look == 6) return max(pow(0.5 + 0.5 * sin(t * 1.5707963 - uv.y * 12.0), 10.0), step(0.985, gwHash(floor(uv * 32.0) + floor(t * 4.0) * 5.71)));   // ARMORY: a light sweeping the Edge's length, a glint here and there
  if (look == 7) return max(0.35 * (0.5 + 0.5 * sin(t * 1.5707963)), pow(0.5 + 0.5 * sin(t * 1.0471976 - uv.y * 8.0), 8.0));   // GILDED-GLOW: a sheen walking the blade over the halo's beat
  float a = t * 0.2617994;
  return gwNoise(uv * 8.0 + vec2(sin(a), cos(a)) * 2.0, 4096.0);
}
`,h=`#version 300 es
layout(location=0) in vec2 aPos;
uniform vec4 uDst;
uniform vec2 uCanvas;
uniform vec4 uPad;
uniform ivec2 uArt;
uniform vec4 uRot;
uniform int uRotOn;
out vec2 vQ;
void main() {
  vec2 p = aPos * 0.5 + 0.5;
  vec2 art = vec2(uArt);
  vec2 q = mix(-uPad.xy / art, 1.0 + uPad.zw / art, p);
  vQ = q;
  vec2 px = uDst.xy + q * uDst.zw;
  if (uRotOn == 1) {
    vec2 d = px - uRot.zw;
    px = uRot.zw + vec2(d.x * uRot.x - d.y * uRot.y, d.x * uRot.y + d.y * uRot.x);
  }
  gl_Position = vec4(px.x / uCanvas.x * 2.0 - 1.0, 1.0 - px.y / uCanvas.y * 2.0, 0.0, 1.0);
}`,g=`#version 300 es
layout(location=0) in vec2 aPos;
uniform mat4 uVP;
uniform vec3 uOrigin;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec2 uSize;
uniform vec4 uPad;
uniform ivec2 uArt;
uniform float uPull;
out vec2 vQ;
out vec3 vWorld;
// a place on the picture (q: 0..1 across, 0..1 down from its top) in the world, on the billboard's own basis
vec3 gwWorld(vec2 q) {
  return uOrigin + uRight * ((q.x - 0.5) * uSize.x) + uUp * ((1.0 - q.y) * uSize.y);
}
void main() {
  vec2 p = aPos * 0.5 + 0.5;
  vec2 art = vec2(uArt);
  vec2 q = mix(-uPad.xy / art, 1.0 + uPad.zw / art, vec2(p.x, 1.0 - p.y));
  vQ = q;
  vWorld = gwWorld(q);
  gl_Position = uVP * vec4(vWorld, 1.0);
  gl_Position.z += uPull * gl_Position.w;
}`,_=`#version 300 es
layout(location=0) in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`,v=`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uTex;
uniform ivec2 uArt;
uniform ivec4 uFieldPad;
uniform ivec3 uWin;
uniform ivec3 uCut;
uniform int uLook;
uniform float uDmax;
uniform int uFlipY;   // BACK-HOLSTER GLOW: a world picture's rows run bottom-up (color32) - its row 0 is the frame's foot
out vec4 outColor;
${m}
bool gwCell(ivec2 a) {
  if (uCut.x == 1 && a.x < 0) a.x = 0;
  if (uCut.y == 1 && a.x >= uArt.x) a.x = uArt.x - 1;
  if (uCut.z == 1 && a.y >= uArt.y) a.y = uArt.y - 1;
  if (a.x < 0 || a.y < 0 || a.x >= uArt.x || a.y >= uArt.y) return false;
  if (uFlipY == 1) a.y = uArt.y - 1 - a.y;
  vec2 k = vec2(textureSize(uTex, 0)) / vec2(uArt);
  return texelFetch(uTex, ivec2((vec2(a) + 0.5) * k), 0).a >= 0.5;
}
void main() {
  ivec2 a = ivec2(gl_FragCoord.xy) - uFieldPad.xy;
  if (gwCell(a)) {
    bool inner = gwCell(a + ivec2(1, 0)) && gwCell(a - ivec2(1, 0)) && gwCell(a + ivec2(0, 1)) && gwCell(a - ivec2(0, 1));
    outColor = vec4(1.0, 0.0, inner ? 1.0 : 0.5, 1.0);
    return;
  }
  float d = uDmax;
  bool below = false;
  for (int y = -uWin.y; y <= uWin.z; y++) {
    for (int x = -uWin.x; x <= uWin.x; x++) {
      if (!gwCell(a + ivec2(x, y))) continue;
      float m = gwMetric(uLook, vec2(float(x), -float(y)));
      if (m < d) { d = m; below = y > 0; }
    }
  }
  outColor = vec4(d / uDmax, below ? 1.0 : 0.0, 0.0, 1.0);
}`,y=`#version 300 es
precision highp float;
precision highp int;
in vec2 vQ;
uniform sampler2D uTex;
uniform sampler2D uField;
uniform vec4 uSrc;
uniform ivec2 uArt;
uniform ivec2 uFieldAt;
uniform int uLook;
uniform float uLevel;
uniform float uTime;
uniform float uDmax;
uniform float uReachMax;
uniform int uFlipY;   // BACK-HOLSTER GLOW: the world picture's bottom-up rows, its cells counted from its top as the field's are
out vec4 outColor;
${m}
void main() {
  vec2 uv = mix(uSrc.xy, uSrc.zw, vQ);
  ivec2 ts = textureSize(uTex, 0);
  ivec2 tc = ivec2(floor(uv * vec2(ts)));
  bool solid = tc.x >= 0 && tc.y >= 0 && tc.x < ts.x && tc.y < ts.y && texelFetch(uTex, tc, 0).a >= 0.5;
  ivec2 a = ivec2(floor(uv * vec2(uArt)));
  if (uFlipY == 1) a.y = uArt.y - 1 - a.y;
  vec4 f = texelFetch(uField, clamp(a + uFieldAt, ivec2(0), textureSize(uField, 0) - 1), 0);
  vec2 c = vec2(float(a.x), -float(a.y));
  float t = uTime;
  float lv = uLevel;
  if (solid) {
    if (f.b < 0.25 || f.b > 0.75) discard;
    vec4 r = gwRim(uLook, c, t, lv);
    outColor = vec4(r.rgb * r.a, r.a * 0.5);
    return;
  }
  if (f.b > 0.25 || f.r >= 0.999) discard;
  float d = f.r * uDmax;
  float reach = min(gwReach(uLook, c, t, lv), uReachMax);
  float h = 1.0 - d / max(reach, 0.25);
  if (h <= 0.0) {
    if (uLook == 1 && f.g > 0.5 && d < reach + ${3 .toFixed(1)} && gwEmber(c, t, lv)) { outColor = vec4(uRamp[2], 1.0); return; }
    discard;
  }
  vec4 s = gwShade(uLook, h, c, t, lv);
  if (s.a <= 0.0) discard;
  outColor = vec4(s.rgb * s.a, s.a);
}`;function b(e,t){let n=`out vec4 outColor;`,r=/\bvoid main\(\) \{/g,i=e.split(n).length-1,a=e.match(r)?.length??0;if(i!==1||a!==1)throw Error(`BACK-HOLSTER GLOW: the outline's shader needs one "${n}" and one main (has ${i} and ${a})`);let o=`${n}\nin vec3 vWorld;\nuniform int uFogMode;\nuniform float uFogDensity;\nuniform vec2 uFogRange;\nuniform vec3 uCamPos;\n`;return`${e.replace(n,()=>o+t).replace(r,e=>e.replace(`main`,`gwPaint`))}
float gwFog() { return fogFactorAt(vWorld); }
void main() {
  gwPaint();
  outColor *= gwFog();
}`}function x(e){let t=`out vec3 vEmissive;`,n=`gl_Position = uProj * uView * world;`,r=t=>e.split(t).length-1;if(r(t)!==1||r(n)!==1)throw Error(`WEAPON-GLOW1: the character vertex shader needs one "${t}" and one "${n}" (has ${r(t)} and ${r(n)})`);return e.replace(t,`${t}\nout vec3 vViewPos;\nflat out float vRingD;\nuniform vec4 uGlowDraw[64];\nuniform int uGlowInstanced;\nuniform float uGlowPull;`).replace(n,`${n}\n  vViewPos = (uView * world).xyz;\n  vec4 gwD = uGlowInstanced == 1 ? uGlowDraw[gl_InstanceID] : vec4(0.0);\n  gl_Position.xy += gwD.xy * gl_Position.w;\n  gl_Position.z = gwD.z > 0.0 ? gwD.z * gl_Position.w : gl_Position.z + uGlowPull * gl_Position.w;\n  vRingD = gwD.w;`)}var S=`#version 300 es
precision highp float;
precision highp int;
in vec2 vUV;
in vec3 vViewPos;
flat in float vRingD;
uniform sampler2D uTex;
uniform float uUseTex;
uniform float uAlphaCut;
uniform int uLook;
uniform float uLevel;
uniform float uTime;
uniform float uMode;
uniform float uUnit;
uniform vec2 uGlowOrigin;
out vec4 outColor;
${m}
void main() {
  vec3 dx = dFdx(vViewPos);
  vec3 dy = dFdy(vViewPos);
  if (uUseTex > 0.5 && uAlphaCut > 0.0 && texture(uTex, vUV).a < uAlphaCut) discard;
  vec2 c = (gl_FragCoord.xy - uGlowOrigin) / uUnit;
  float t = uTime;
  float lv = uLevel;
  if (uMode < 0.5) {
    if (vRingD < 0.0) {
      if (!gwEmber(c, t, lv)) discard;
      outColor = vec4(uRamp[2], 1.0);
      return;
    }
    float h = 1.0 - vRingD / max(gwReach(uLook, c, t, lv), 0.25);
    if (h <= 0.0) discard;
    vec4 s = gwShade(uLook, h, c, t, lv);
    if (s.a <= 0.0) discard;
    outColor = vec4(s.rgb, 1.0);
    return;
  }
  vec3 n = normalize(cross(dx, dy));
  vec3 v = normalize(-vViewPos);
  float rim = pow(1.0 - abs(dot(n, v)), 2.0);
  float pat = gwSurface(uLook, vUV, c, t);
  float k = (0.06 + 0.4 * rim + 0.3 * pat) * (0.45 + 0.12 * lv);
  outColor = vec4(mix(uRamp[1], uRamp[3], pat) * k, 0.0);
}`;function C(e){let a=[];for(let i of t)for(let t=0;t<12;t++){let o=t*2*Math.PI/12,l=Math.cos(o),u=Math.sin(o);e===`fire`&&(u*=u>0?n:r),a.push(Object.freeze({shift:Object.freeze([l*i,u*i]),ring:i,far:s+i*c}))}if(e===`fire`)for(let e of i)for(let t of[-.6,0,.6])a.push(Object.freeze({shift:Object.freeze([t,e]),ring:-1,far:s}));return Object.freeze(a)}export{S as a,h as c,f as d,x as f,b as g,e as h,_ as i,p as l,C as m,u as n,d as o,o as p,v as r,y as s,l as t,g as u};