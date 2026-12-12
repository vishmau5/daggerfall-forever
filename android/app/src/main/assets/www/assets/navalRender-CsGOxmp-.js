import{Gn as e,Jn as t,Un as n,gt as r}from"./snowCapGlsl-DVN2PSgT.js";import{d as i}from"./renderTarget-ARA6ixun.js";import{G as a,h as o,s}from"./renderer-DwZCOtVi.js";import{a as c,i as l,t as u}from"./glProgram-BzEJvude.js";import{r as d}from"./uiPrefs-BuY4rgsM.js";import{t as f}from"./labGrass-DlXoDron.js";import{i as p,n as m,r as h}from"./nodeGlow-BDnNGj3v.js";var g=.75,_=1.5,v=.35,y=.05,b=.6,x=1.5,S=1080,C=.35,w=Object.freeze({core:.9,ray:.5,bloom:.3,sheen:.14}),T=Object.freeze([1,.95,.84]),E=.35,D=.6,O=.3,k=.15,A=.5,j=.4,ee=.55,te=`resourceHighlights`,M=Object.freeze({glint:Object.freeze({glint:!0,ring:!1}),outline:Object.freeze({glint:!1,ring:!0}),both:Object.freeze({glint:!0,ring:!0})}),ne=e=>M[e]??M.glint,re=2.5,ie=1.5,ae=.95,oe=.12,se=.25,ce=.08,N=.001,P=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)},le=(e,t)=>{let n=e/S;return Math.max(x,Math.min(14*n,Math.max(4*n,C*t)))},ue=e=>Math.max(x,14*e/S),de=(e,t)=>Math.min(2,Math.max(1,(t/(14/C*(e/S)))**(2/3))),fe=(e,t)=>Math.round(6*de(e,t)),pe=(e,t)=>le(e,t)*de(e,t),me=(e,t,n,r,i,a)=>t>.001?Math.sqrt(n*Math.abs(e[0])*i/(2*t)*(r*Math.abs(e[5])*a/(2*t))):1/0,he=(e,t)=>{for(let n=0;n<3;n++)t[n]=T[n]+(e[n]-T[n])*E;return t},ge=e=>Math.max(ie,re*e/S),_e=(e,t=!1)=>t?1:1-oe*.5*(1-Math.cos(2*Math.PI*se*e)),ve=e=>w.sheen*P(6,18,e),ye=e=>e[1]+.299*(e[0]-e[1])+.114*(e[2]-e[1]),be=e=>P(j,ee,e),xe=o({head:`uniform vec4 uMaskRect;   // NODE-OUTLINE: the node's rectangle in NDC - its centre (xy), one over its half size (zw)`,main:`  if (!gone) gl_Position.xy = (gl_Position.xy - uMaskRect.xy * gl_Position.w) * uMaskRect.zw;   // NODE-OUTLINE (render/nodeGlint.js): the rectangle over the tile`}),Se=`#version 300 es
precision highp float;
in vec2 vUV;
in vec3 vShade;
in float vAlpha;
in float vFade;
uniform sampler2D uTex;
out vec4 o;
${i}
void main() {
  vec4 tex = texture(uTex, vUV);   // sampled before any branch (SPRITE-GRAD's law)
  float a = tex.a;
  if (vFade < 1.5 && (vUV.x < 0.0 || vUV.x > 1.0 || vUV.y < 0.0 || vUV.y > 1.0)) a = 0.0;   // a flat's margin clear; a tree's uv wraps
  a = vAlpha > 0.0 ? a * vAlpha : 1.0;
  if (vFade < 1.0 ? bayer4(gl_FragCoord.xy) + 0.03125 >= vFade : (vFade > 1.5 && vFade < 3.0 && bayer4(gl_FragCoord.xy) + 0.03125 < 3.0 - vFade)) discard;
  if (a < 0.5) discard;
  o = vec4(0.0);
}`,F=Array.from({length:12},(e,t)=>t),I=e=>e.toFixed(4),L=`uint glintHash(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16; return x; }
float glintRand(uint x) { return float(glintHash(x) >> 8) * (1.0 / 16777216.0); }
float maskAt(vec2 at, ivec2 lo, ivec2 hi) { return texelFetch(uMask, clamp(ivec2(floor(at)), lo, hi), 0).r; }`,R=`const float PI = 3.141592653589793;
uint glintSeed() { return uint(uSeed * 1009.0 + 0.5) * 2654435761u; }   // each node its own glints
float glintLife(int i, uint seed, float tm, out uint life) {
  uint ui = uint(i);
  float lives = ${I(v*60)} + float(i) * ${I(y*60)};   // a glint's lives a period - whole
  float cyc = tm * lives / 60.0 + glintRand(seed ^ (ui * 0x9e3779b9u));
  float c = mod(floor(cyc), lives);
  float env = uStill > 0.5 ? ${I(b)} : pow(max(sin(PI * fract(cyc)), 0.0), ${I(3)});
  life = glintHash(seed + ui * 0x85ebca6bu + uint(c) * 0xc2b2ae35u);
  return env;
}
float glintTurn(uint life) {   // a life's own turn, within 17 degrees
  return (glintRand(life ^ 0x5bd1e995u) - 0.5) * 0.6;
}`,Ce=`#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec2 aP;
uniform highp sampler2D uMask;   // the atlas (depth)
uniform vec4 uRect;              // the rectangle's NDC centre (xy) and half size (zw)
uniform vec4 uTile;              // its tile in the atlas: the corner (xy) and the size (zw), in texels
uniform float uHold;             // how far inside the silhouette a spot must stand, in the tile's texels
uniform float uSeed;             // the node's own (0..1)
uniform float uTime;             // the glow's wrapped clock (s)
uniform float uStill;            // 1 under reduced motion: every glint at its first life, steady
uniform mat4 uVP;
uniform vec3 uRight;             // the frame's billboard basis - the plane a picture stands in
uniform vec3 uUp;
uniform vec4 uAnchor[16];   // each picture a glint may stand on: its base (xyz) and width (w); its height (x), and 1 (y) a flat its own picture judges
uniform int uAnchors;
uniform sampler2D uFlatTex;      // the node's flats' own picture (its first batch's)
uniform int uCount;              // NODE-CROWN: its glints - a flat's GLINT_COUNT, a big crown's more
${F.map(e=>`flat out vec4 vGlint${e};`).join(`
`)}
${L}
${R}
// a point of a flat its own picture holds - judged at the flat's own texel, so it holds as the eye moves (the mask's
// pixels came and went under it a frame at a time)
bool opaque(vec2 uv) { return textureLod(uFlatTex, uv, 0.0).a >= 0.5; }
bool holds(vec2 at, ivec2 lo, ivec2 hi) {
  return maskAt(at + vec2(uHold, 0.0), lo, hi) < 1.0 && maskAt(at - vec2(uHold, 0.0), lo, hi) < 1.0
    && maskAt(at + vec2(0.0, uHold), lo, hi) < 1.0 && maskAt(at - vec2(0.0, uHold), lo, hi) < 1.0;
}
vec4 glintOf(int i, uint seed, float tm) {
  if (i >= uCount) return vec4(0.0, 0.0, 1.0, 0.0);   // NODE-CROWN: past the node's own count, none
  uint life;
  float env = glintLife(i, seed, tm, life);
  if (env < 0.004) return vec4(0.0, 0.0, 1.0, 0.0);
  if (uAnchors < 1) return vec4(0.0, 0.0, 1.0, 0.0);   // no picture to stand on
  ivec2 lo = ivec2(uTile.xy), hi = ivec2(uTile.xy + uTile.zw) - 1;
  for (int j = 0; j < 6; j++) {
    uint h = glintHash(life + uint(j) * 0x27d4eb2fu), g = glintHash(h ^ 0x68e31da4u);
    int k = int(h % uint(max(uAnchors, 1)));
    vec4 a = uAnchor[2 * k], b = uAnchor[2 * k + 1];
    vec2 uv = vec2(float(g & 0xffffu), float(g >> 16)) / 65535.0;   // a point of the picture, its own
    vec4 cp = uVP * vec4(a.xyz + uRight * ((uv.x - 0.5) * a.w) + uUp * (uv.y * b.x), 1.0);
    if (cp.w <= ${I(N)}) continue;   // behind the eye
    vec2 spot = (cp.xy / cp.w - uRect.xy) / uRect.zw * 0.5 + 0.5;   // the rectangle's shares
    if (spot.x < 0.0 || spot.y < 0.0 || spot.x > 1.0 || spot.y > 1.0) continue;   // off the screen
    if (b.y > 0.5) {   // a flat: its own picture judges the point, and its depth is the point's own
      if (opaque(uv)) return vec4(spot, cp.z / cp.w * 0.5 + 0.5, env);
      continue;
    }
    vec2 at = uTile.xy + spot * uTile.zw;   // a 3D tree's crown: the silhouette judges it
    float d = maskAt(at, lo, hi);
    if (d < 1.0 && holds(at, lo, hi)) return vec4(spot, d, env);
  }
  return vec4(0.0, 0.0, 1.0, 0.0);   // no try held: this life is dark
}
void main() {
  gl_Position = vec4(uRect.xy + aP * uRect.zw, 0.0, 1.0);
  float tm = uTime * (1.0 - uStill);
  uint seed = glintSeed();
${F.map(e=>`  vGlint${e} = glintOf(${e}, seed, tm);`).join(`
`)}
}`,we=`#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D uMask;   // the atlas (depth)
uniform vec4 uRect;              // the rectangle's NDC centre (xy) and half size (zw)
uniform vec4 uTile;              // its tile in the atlas: the corner (xy) and the size (zw), in texels
uniform vec4 uInner;             // the picture's own box in the rectangle, as its shares: x0, y0, x1, y1
uniform vec4 uViewport;          // the frame's viewport, in pixels
uniform float uGlint;            // a glint's reach, in pixels
uniform vec3 uColor;             // the light (glintTint)
uniform float uAlpha;            // its kindling, its distance's fade and the light where it stands (GLINT-LIGHT)
uniform float uSeed;             // the node's own (0..1)
uniform float uSheen;            // the sheen's gain (glintSheen - none near; glintSheenLight - none in the dark)
uniform float uTime;             // the glow's wrapped clock (s)
uniform float uStill;            // 1 under reduced motion: the glints held, no sheen
uniform mat4 uInvVP;
uniform mat4 uVP;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
${F.map(e=>`flat in vec4 vGlint${e};`).join(`
`)}
out vec4 o;
${f}
${L}
${R}
// a glint's star about its spot: a white-hot core in a soft bloom, and four thin rays turned by its own turn
void glintAt(vec4 g, int i, uint seed, float tm, vec2 q, vec2 rectPx, inout vec3 parts, inout float best, inout float bestDepth) {
  if (g.w <= 0.0) return;   // a dark life
  vec2 off = (q - g.xy) * rectPx;
  if (dot(off, off) > uGlint * uGlint) return;
  uint life;
  glintLife(i, seed, tm, life);   // NODE-CROWN: the life the vertex stage stood it at, its turn its own
  float th = glintTurn(life);
  off = mat2(cos(th), sin(th), -sin(th), cos(th)) * off;
  float w = max(0.75, 0.08 * uGlint), cr = max(1.0, 0.22 * uGlint), br = max(1.5, 0.4 * uGlint);
  vec2 a = max(1.0 - abs(off) / uGlint, 0.0);
  float co = exp(-dot(off, off) / (cr * cr)) * g.w;
  float ry = (exp(-off.y * off.y / (w * w)) * a.x * a.x + exp(-off.x * off.x / (w * w)) * a.y * a.y) * g.w;
  float bl = exp(-dot(off, off) / (br * br)) * g.w;
  parts += vec3(co, ry, bl);
  if (co + ry + bl > best) { best = co + ry + bl; bestDepth = g.z; }
}
void main() {
  vec2 ndc = (gl_FragCoord.xy - uViewport.xy) / uViewport.zw * 2.0 - 1.0;
  vec2 q = (ndc - uRect.xy) / uRect.zw * 0.5 + 0.5;
  ivec2 lo = ivec2(uTile.xy), hi = ivec2(uTile.xy + uTile.zw) - 1;
  vec2 rectPx = uRect.zw * uViewport.zw;
  uint seed = glintSeed();
  float tm = uTime * (1.0 - uStill);
  float here = maskAt(uTile.xy + q * uTile.zw, lo, hi);
  // THE SHEEN: a soft band rising across the picture's own box, lit only where the silhouette is
  float sheen = 0.0;
  if (here < 1.0 && uStill < 0.5) {
    vec2 qi = (q - uInner.xy) / max(uInner.zw - uInner.xy, vec2(1e-4));
    float pos = mix(-0.4, 1.4, fract(tm * ${I(k)} + uSeed) / ${I(A)});   // from below the picture to past its crown, then dark
    float k = (qi.y * 0.8 + qi.x * 0.2 - pos) * 6.0;
    sheen = exp(-k * k) * uSheen;
  }
  // THE GLINTS: each its star about the spot its life stands at
  vec3 parts = vec3(0.0);   // core, rays, bloom
  float best = 0.0, bestDepth = 1.0;
${F.map(e=>`  glintAt(vGlint${e}, ${e}, seed, tm, q, rectPx, parts, best, bestDepth);`).join(`
`)}
  float lit = sheen + ${I(w.ray)} * parts.y + ${I(w.bloom)} * parts.z + ${I(w.core)} * parts.x;
  if (lit * uAlpha < 0.002) discard;   // nothing lit here
  float dep = min(here, bestDepth);   // the nearer picture: the fragment's own, or its strongest glint's
  vec4 wp = uInvVP * vec4(ndc, dep * 2.0 - 1.0, 1.0);
  vec3 at3 = wp.xyz / wp.w;
  vec3 away = at3 - uCamPos;
  float far = length(away);
  vec4 cp = uVP * vec4(at3 - away * (min(${I(O)}, 0.5 * far) / max(far, 1e-4)), 1.0);   // stood toward the eye, never past half its way
  gl_FragDepth = clamp(cp.z / cp.w * 0.5 + 0.5, 0.0, 1.0);
  vec3 light = uColor * (sheen + ${I(w.ray)} * parts.y + ${I(w.bloom)} * parts.z) + mix(uColor, vec3(1.0), ${I(D)}) * ${I(w.core)} * parts.x;
  o = vec4(dwWaterFogAdd(light * uAlpha * fogFactorAt(at3), at3), 1.0);   // AUDIT NODE-GLINT: and the sea's murk, as an added light takes it (render/duelWall.js)
}`,Te=`#version 300 es
layout(location = 0) in vec2 aP;
uniform vec4 uRect;
void main() { gl_Position = vec4(uRect.xy + aP * uRect.zw, 0.0, 1.0); }`,Ee=Array.from({length:8},(e,t)=>[Math.cos(2*Math.PI*t/8),Math.sin(2*Math.PI*t/8)]),De=`#version 300 es
precision highp float;
uniform highp sampler2D uMask;   // the atlas (depth)
uniform vec4 uRect;              // the rectangle's NDC centre (xy) and half size (zw)
uniform vec4 uTile;              // its tile in the atlas: the corner (xy) and the size (zw), in texels
uniform vec4 uViewport;          // the frame's viewport, in pixels
uniform float uRing;             // the ring's width, in the tile's texels
uniform vec4 uOutlineColor;      // rgb, and the ring's opacity (its kindling, its distance's fade and its breath)
uniform mat4 uInvVP;
uniform mat4 uVP;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
out vec4 o;
${f}
float maskAt(vec2 at, ivec2 lo, ivec2 hi) { return texelFetch(uMask, clamp(ivec2(floor(at)), lo, hi), 0).r; }
void main() {
  vec2 ndc = (gl_FragCoord.xy - uViewport.xy) / uViewport.zw * 2.0 - 1.0;
  vec2 at = uTile.xy + ((ndc - uRect.xy) / uRect.zw * 0.5 + 0.5) * uTile.zw;
  ivec2 lo = ivec2(uTile.xy), hi = ivec2(uTile.xy + uTile.zw) - 1;
  if (maskAt(at, lo, hi) < 1.0) discard;   // the node itself
  // a node FITTED into its tile (fewer texels than pixels): a texel is its centre's sample, so a pixel of the picture's edge
  // can fall in an empty one - the node's if any of the four texel centres round it is, and the reach half a texel more
  bool fitted = any(lessThan(uTile.zw, uRect.zw * uViewport.zw - 0.5));
  if (fitted && min(min(maskAt(at + vec2(-0.5, -0.5), lo, hi), maskAt(at + vec2(0.5, -0.5), lo, hi)), min(maskAt(at + vec2(-0.5, 0.5), lo, hi), maskAt(at + vec2(0.5, 0.5), lo, hi))) < 1.0) discard;
  float reach = uRing + (fitted ? 0.5 : 0.0);
  float d = 1.0;
${Ee.map(([e,t])=>`  d = min(d, min(maskAt(at + vec2(${e.toFixed(6)}, ${t.toFixed(6)}) * reach, lo, hi), maskAt(at + vec2(${e.toFixed(6)}, ${t.toFixed(6)}) * (0.5 * reach), lo, hi)));`).join(`
`)}
  if (d >= 1.0) discard;   // no silhouette within the ring's reach
  vec4 w = uInvVP * vec4(ndc, d * 2.0 - 1.0, 1.0);
  vec3 at3 = w.xyz / w.w;
  vec3 away = at3 - uCamPos;
  vec4 c = uVP * vec4(at3 + away * (${ce.toFixed(4)} / max(length(away), 1e-4)), 1.0);   // stood behind the silhouette it borders
  gl_FragDepth = clamp(c.z / c.w * 0.5 + 0.5, 0.0, 1.0);
  o = vec4(dwWaterFog(uOutlineColor.rgb, at3), uOutlineColor.a * fogFactorAt(at3));
}`,Oe=[`uProj`,`uView`,`uRight`,`uUp`,`uOrigin`,`uSize`,`uFlatWind`,`uSway`,`uWindfallSway`,`uWindfallAxis`,`uTip`,`uFacePoint`,`uElitePad`,`uTex`,`uMesh`,`uMeshScale`,`uMeshColor`,`uMeshAlpha`,`uLptCut`,`uLptBand`,`uLptSun`,`uMaskRect`],ke=`uMask.uRect.uTile.uInner.uHold.uRight.uUp.uAnchor.uAnchors.uCount.uFlatTex.uViewport.uGlint.uColor.uAlpha.uSeed.uSheen.uTime.uStill.uInvVP.uVP.uFogMode.uFogDensity.uFogRange.uCamPos.uFocus.uJungleHaze.uDwFog`.split(`.`),Ae=[`uMask`,`uRect`,`uTile`,`uViewport`,`uRing`,`uOutlineColor`,`uInvVP`,`uVP`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`,`uFocus`,`uJungleHaze`,`uDwFog`],z=new Float32Array([0,1]),B=new Float32Array(4),V=new Float32Array(20),H=new Float32Array(4),U=Object.freeze([0,0,0]),W=e=>typeof e==`object`&&!!e&&e.length>=3;function G(e,t,n,r){if(!e.center||!e.entry)return null;for(let i of[e.entry.lowPolyTrees,e.entry.jungleTrees]){if(!i?.trees||!i.centers)continue;let a=n.get(i.centers);if(!a){a=new Map;for(let e=0;e<i.centers.length;e++)a.set(i.centers[e],e);n.set(i.centers,a)}let o=a.get(e.center);if(o===void 0)continue;let s=o*6,c=i.handles[i.trees[s]];for(let e of t){if(!e?.cut?.has(c))continue;let t=e.runs.find(e=>e.run.handle===c);return t?(r[0]=i.trees[s+1]+i.ox,r[1]=i.trees[s+2]+i.oy,r[2]=i.trees[s+3]+i.oz,r[3]=i.trees[s+5],r[4]=i.trees[s+4],{frame:e,run:t}):null}return null}return null}var K=new Float64Array(24),je=Object.freeze([0,1,2,3,4,5,6,7].flatMap(e=>[1,2,4].filter(t=>!(e&t)).map(t=>[e,e|t])));function Me(e,t,n,r){let i=1/0,a=1/0,o=-1/0,s=-1/0,c=(e,t,n)=>{let r=e/n,c=t/n;r<i&&(i=r),r>o&&(o=r),c<a&&(a=c),c>s&&(s=c)};for(let r=0;r<t;r++){let t=e[r];for(let e=0;e<8;e++){let r=e&1?t[3]:t[0],i=e&2?t[4]:t[1],a=e&4?t[5]:t[2];K[e*3]=n[0]*r+n[4]*i+n[8]*a+n[12],K[e*3+1]=n[1]*r+n[5]*i+n[9]*a+n[13],K[e*3+2]=n[3]*r+n[7]*i+n[11]*a+n[15],K[e*3+2]>.001&&c(K[e*3],K[e*3+1],K[e*3+2])}for(let[e,t]of je){let n=K[e*3+2],r=K[t*3+2];if(n>.001==r>.001)continue;let i=(N-n)/(r-n);c(K[e*3]+i*(K[t*3]-K[e*3]),K[e*3+1]+i*(K[t*3+1]-K[e*3+1]),N)}}return o>-1&&i<1&&s>-1&&a<1?(i=Math.max(-2,i),a=Math.max(-2,a),o=Math.min(2,o),s=Math.min(2,s),r[0]=(i+o)/2,r[1]=(a+s)/2,r[2]=(o-i)/2,r[3]=(s-a)/2,r):null}function Ne(e,t,n){let r=Math.max(-1,e[0]-e[2]-t[0]),i=Math.min(1,e[0]+e[2]+t[0]),a=Math.max(-1,e[1]-e[3]-t[1]),o=Math.min(1,e[1]+e[3]+t[1]);return n[0]=(r+i)/2,n[1]=(a+o)/2,n[2]=(i-r)/2,n[3]=(o-a)/2,n}function Pe(e,t,n){let r=Math.floor((e[0]-e[2]+1)*.5*t),i=Math.ceil((e[0]+e[2]+1)*.5*t),a=Math.floor((e[1]-e[3]+1)*.5*n),o=Math.ceil((e[1]+e[3]+1)*.5*n);return e[0]=(r+i)/t-1,e[2]=(i-r)/t,e[1]=(a+o)/n-1,e[3]=(o-a)/n,e}function Fe(e,t,n){let r=t[0]-t[2],i=t[1]-t[3],a=2*t[2],o=2*t[3];return n[0]=(e[0]-e[2]-r)/a,n[1]=(e[1]-e[3]-i)/o,n[2]=(e[0]+e[2]-r)/a,n[3]=(e[1]+e[3]-i)/o,n}function Ie(e,t){let[n,r,i,a,o,s,c,l,u,d,f,p,m,h,g,_]=e,v=n*s-r*o,y=n*c-i*o,b=n*l-a*o,x=r*c-i*s,S=r*l-a*s,C=i*l-a*c,w=u*h-d*m,T=u*g-f*m,E=u*_-p*m,D=d*g-f*h,O=d*_-p*h,k=f*_-p*g,A=v*k-y*O+b*D+x*E-S*T+C*w;if(!A)return null;let j=1/A;return t[0]=(s*k-c*O+l*D)*j,t[1]=(i*O-r*k-a*D)*j,t[2]=(h*C-g*S+_*x)*j,t[3]=(f*S-d*C-p*x)*j,t[4]=(c*E-o*k-l*T)*j,t[5]=(n*k-i*E+a*T)*j,t[6]=(g*b-m*C-_*y)*j,t[7]=(u*C-f*b+p*y)*j,t[8]=(o*O-s*E+l*w)*j,t[9]=(r*E-n*O-a*w)*j,t[10]=(m*S-h*b+_*v)*j,t[11]=(d*b-u*S-p*v)*j,t[12]=(s*T-o*D-c*w)*j,t[13]=(n*D-r*T+i*w)*j,t[14]=(h*y-m*x-g*v)*j,t[15]=(u*x-d*y+f*v)*j,t}function Le(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)n[r*4+i]=e[i]*t[r*4]+e[4+i]*t[r*4+1]+e[8+i]*t[r*4+2]+e[12+i]*t[r*4+3];return n}var q=Object.freeze([[xe,Se],[Ce,we],[Te,De]]),Re=class t{constructor(e){this.gl=e;let[t,n,r]=q,i=[];try{i.push(this.mask=u(e,t[0],t[1],`node glint mask`)),i.push(this.light=u(e,n[0],n[1],`node glint light`)),i.push(this.ring=u(e,r[0],r[1],`node outline ring`))}catch(t){for(let t of i)e.deleteProgram(t);throw t}this.um={};for(let t of Oe)this.um[t]=e.getUniformLocation(this.mask,t);this.ul={};for(let t of ke)this.ul[t]=e.getUniformLocation(this.light,t);this.ur={};for(let t of Ae)this.ur[t]=e.getUniformLocation(this.ring,t);let a=1024;this.atlas=e.createTexture(),e.bindTexture(e.TEXTURE_2D,this.atlas),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,a,a),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.bindTexture(e.TEXTURE_2D,null),this.fb=e.createFramebuffer(),e.bindFramebuffer(e.FRAMEBUFFER,this.fb),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,this.atlas,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),e.bindFramebuffer(e.FRAMEBUFFER,null),this.quad=e.createVertexArray(),e.bindVertexArray(this.quad),this.quadVb=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.quadVb),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),e.bindVertexArray(null),this.inst=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.inst),e.bufferData(e.ARRAY_BUFFER,20,e.DYNAMIC_DRAW),e.bindBuffer(e.ARRAY_BUFFER,null),this._row=new Float32Array(5),this._viewScratch=null,this._vaos=new WeakMap,this._made=[],this._rows=new WeakMap,this._nodes=Array.from({length:16},()=>({g:null,inner:[0,0,0,0],rect:[0,0,0,0],tile:[0,0,0,0],share:[0,0,0,0],glint:1,count:6,hold:1,ring:1,boxes:[],spans:[],anchors:new Float32Array(64),anchorN:0,flatTex:null})),this._vp=new Float32Array(16),this._inv=new Float32Array(16),this._pad=[0,0],this._tint=[0,0,0],this._lit=[1,1,1],this.drawn=0,this.trees=0,this.ringed=0}_vaoFor(e){let t=this._vaos.get(e);if(t)return t;let n=this.gl;return t=n.createVertexArray(),n.bindVertexArray(t),n.bindBuffer(n.ARRAY_BUFFER,e.vb),n.enableVertexAttribArray(0),n.vertexAttribPointer(0,3,n.FLOAT,!1,32,0),n.enableVertexAttribArray(2),n.vertexAttribPointer(2,3,n.FLOAT,!1,32,12),n.enableVertexAttribArray(1),n.vertexAttribPointer(1,2,n.FLOAT,!1,32,24),n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,e.ib),n.bindBuffer(n.ARRAY_BUFFER,this.inst),n.enableVertexAttribArray(3),n.vertexAttribPointer(3,4,n.FLOAT,!1,20,0),n.vertexAttribDivisor(3,1),n.enableVertexAttribArray(4),n.vertexAttribPointer(4,1,n.FLOAT,!1,20,16),n.vertexAttribDivisor(4,1),n.bindVertexArray(null),n.bindBuffer(n.ARRAY_BUFFER,null),this._vaos.set(e,t),this._made.push(t),t}static _span(e,t,n,r,i,a,o,s){let c=e[t]??=[0,0,0,0,0,0];c[0]=n,c[1]=r,c[2]=i,c[3]=a,c[4]=o,c[5]=s}static _box(e,t,n,r,i,a,o,s){let c=e[t]??=[0,0,0,0,0,0];c[0]=n,c[1]=r,c[2]=i,c[3]=a,c[4]=o,c[5]=s}draw(i,o,c,l=!1,u=M.glint){this.drawn=0,this.trees=0,this.ringed=0;let d=this.gl;if(!i.length||!o._proj||!o._view||!W(o._camPos)||!(u.glint||u.ring))return 0;let f=Le(o._proj,o._view,this._vp),p=`_frameFbo`in o,m=p?o._frameFbo??null:d.getParameter(d.FRAMEBUFFER_BINDING),h;p?o._worldViewportPx?h=o._worldViewportPx:(h=this._viewScratch??=[0,0,0,0],h[0]=0,h[1]=0,h[2]=d.drawingBufferWidth,h[3]=d.drawingBufferHeight):h=d.getParameter(d.VIEWPORT);let v=Math.max(1,h[2]),y=Math.max(1,h[3]),b=ue(y)+2,x=ge(y),S=o.lptDrawnFrames?.()??[],C=0;for(let e of i){if(C>=16)break;let n=e.mark?.pictures;if(!n?.length||!(e.alpha>.001))continue;let i=this._nodes[C],a=0,s=0;i.flatTex=null;for(let c of n){let n=c.batch,l=c.center?G(c,S,this._rows,this._row):null,u=!l&&n?.vao&&!n._dead&&c.count>0?o.textures?.get(r(n))??null:null;u&&!i.flatTex&&(i.flatTex=u);let d=u&&u===i.flatTex?1:0;if(!l&&n?.size&&c.centers?.length){let r=n.origin||e.mark.origin||U;for(let e=0;e<c.centers.length;e++){let o=c.centers[e],s=n._scales?.[c.first+e]??1,l=n.size.w*.5*s,u=n.size.h*s;t._span(i.spans,a,o[0]+r[0],o[1]+r[1],o[2]+r[2],2*l,u,d),t._box(i.boxes,a++,o[0]+r[0]-l,o[1]+r[1],o[2]+r[2]-l,o[0]+r[0]+l,o[1]+r[1]+u,o[2]+r[2]+l)}}if(l){let e=this._row,n=l.run.size[0]*g*e[4],r=l.run.size[1]*e[4];t._span(i.spans,a,e[0],e[1],e[2],2*n,r,0),t._box(i.boxes,a++,e[0]-n,e[1],e[2]-n,e[0]+n,e[1]+r,e[2]+n),s=Math.max(s,me(o._proj,f[3]*e[0]+f[7]*e[1]+f[11]*e[2]+f[15],l.run.size[0]*e[4],r,v,y))}}if(!a||!Me(i.boxes,a,f,i.inner))continue;i.anchorN=Math.min(a,8);for(let e=0;e<i.anchorN;e++){let t=i.spans[Math.floor(e*a/i.anchorN)],n=e*8;i.anchors[n]=t[0],i.anchors[n+1]=t[1],i.anchors[n+2]=t[2],i.anchors[n+3]=t[3],i.anchors[n+4]=t[4],i.anchors[n+5]=t[5]}s>0?(i.count=fe(y,s),i.glint=pe(y,s)):(i.count=6,i.glint=le(y,Math.max(i.inner[2]*v,i.inner[3]*y)));let c=u.glint?Math.max(b,i.glint+2):Math.ceil(x)+2;this._pad[0]=2*c/v,this._pad[1]=2*c/y,Pe(Ne(i.inner,this._pad,i.rect),v,y),Fe(i.inner,i.rect,i.share);let l=Math.round(i.rect[2]*v),d=Math.round(i.rect[3]*y),p=Math.min(1,256/Math.max(l,d));i.tile[0]=C%4*256,i.tile[1]=Math.floor(C/4)*256,i.tile[2]=Math.max(1,Math.min(256,Math.ceil(l*p))),i.tile[3]=Math.max(1,Math.min(256,Math.ceil(d*p))),i.hold=Math.max(1,_*p),i.ring=Math.max(1,x*p),i.g=e,C++}if(!C)return 0;let w=this.um,T=p?!!o._scissor:d.isEnabled(d.SCISSOR_TEST);T&&d.disable(d.SCISSOR_TEST),d.bindFramebuffer(d.FRAMEBUFFER,this.fb),d.viewport(0,0,1024,1024),d.disable(d.BLEND),d.enable(d.DEPTH_TEST),d.depthFunc(d.LESS),d.depthMask(!0),d.disable(d.CULL_FACE),d.clearDepth(1),d.clear(d.DEPTH_BUFFER_BIT),d.useProgram(this.mask),d.uniformMatrix4fv(w.uProj,!1,o._proj),d.uniformMatrix4fv(w.uView,!1,o._view),d.uniform3fv(w.uRight,o._bbRight),d.uniform3fv(w.uUp,o._bbUp),d.uniform4fv(w.uFlatWind,o._flatWind??H),w.uWindfallAxis&&(d.uniform4fv(w.uWindfallSway,o._windfallSway??H),d.uniform4fv(w.uWindfallAxis,o._windfallAxis??H)),d.uniform4f(w.uFacePoint,0,0,0,0),d.uniform4f(w.uElitePad,0,0,0,0),d.uniform1i(w.uTex,0),d.uniform3f(w.uMeshColor,1,1,1),d.uniform4f(w.uLptSun,0,1,0,0),d.activeTexture(d.TEXTURE0);let E=e(o._windfall),D,O=e=>{e!==D&&(D=e,d.uniform4f(w.uLptCut,e?e.eye[0]:0,e?e.eye[1]:0,e?e.eye[2]:0,e?e.radius:0),d.uniform1f(w.uLptBand,e?e.band:0))};for(let e=0;e<C;e++){let t=this._nodes[e];d.viewport(t.tile[0],t.tile[1],t.tile[2],t.tile[3]),d.uniform4f(w.uMaskRect,t.rect[0],t.rect[1],1/t.rect[2],1/t.rect[3]);for(let e of t.g.mark.pictures){let i=e.batch,s=i?.vao&&!i._dead&&e.count>0?o.textures?.get(r(i))??null:null;if(s){d.bindTexture(d.TEXTURE_2D,s),d.uniform1f(w.uMesh,0),d.uniform2f(w.uSize,i.size.w,i.size.h);let r=i.origin||t.g.mark.origin||U;d.uniform3f(w.uOrigin,r[0],r[1],r[2]),d.uniform1f(w.uSway,n(i,E));let o=i.tip;d.uniform3f(w.uTip,o?o[0]:0,o?o[1]:0,o?o[2]:0),O(i.lptProto?S.find(e=>e?.cut&&a(e.cut,i.lptProto))??null:null),d.bindVertexArray(i.vao),d.drawElements(d.TRIANGLES,6*e.count,d.UNSIGNED_INT,(i._ibOff|0)+e.first*24)}let c=e.center?G(e,S,this._rows,this._row):null;if(!c)continue;let{frame:l,run:u}=c;d.bindBuffer(d.ARRAY_BUFFER,this.inst),d.bufferSubData(d.ARRAY_BUFFER,0,this._row),d.bindVertexArray(this._vaoFor(l.gpu)),d.uniform1f(w.uMesh,1),d.uniform3f(w.uTip,0,0,0),d.uniform3f(w.uOrigin,0,0,0),d.uniform3f(w.uMeshScale,u.scale[0],u.scale[1],u.scale[2]),d.uniform2f(w.uSize,u.size[0],u.size[1]),d.uniform1f(w.uSway,n(u,E)),O(l);for(let e of u.subs)e.tex&&(d.bindTexture(d.TEXTURE_2D,e.tex),d.uniform1f(w.uMeshAlpha,e.alpha),d.drawElementsInstanced(d.TRIANGLES,e.count,d.UNSIGNED_INT,e.offset,1));this.trees++}}if(d.bindVertexArray(null),d.bindBuffer(d.ARRAY_BUFFER,null),d.uniform1f(w.uMesh,0),d.bindFramebuffer(d.FRAMEBUFFER,m),d.viewport(h[0],h[1],h[2],h[3]),T&&d.enable(d.SCISSOR_TEST),u.ring&&this._rings(C,o,f,h,v,y,c,l),!u.glint){for(let e=0;e<C;e++)this._nodes[e].g=null;return this._handBack(),this.drawn=C,C}let k=this.ul;d.useProgram(this.light),d.bindTexture(d.TEXTURE_2D,this.atlas),d.uniform1i(k.uMask,0),d.uniform1i(k.uFlatTex,1),d.uniform4f(k.uViewport,h[0],h[1],v,y),d.uniformMatrix4fv(k.uInvVP,!1,Ie(f,this._inv)??this._inv),d.uniformMatrix4fv(k.uVP,!1,f),d.uniform3fv(k.uRight,o._bbRight),d.uniform3fv(k.uUp,o._bbUp),d.uniform1f(k.uTime,c),d.uniform1f(k.uStill,+!!l),d.uniform1i(k.uFogMode,o._fogMode??0),d.uniform1f(k.uFogDensity,o._fogDensity??0),d.uniform2fv(k.uFogRange,o._fogRange??z),d.uniform3fv(k.uCamPos,o._camPos),k.uFocus&&d.uniform4fv(k.uFocus,o._focus??B),k.uJungleHaze&&d.uniform4fv(k.uJungleHaze,o._haze),k.uDwFog&&d.uniform4fv(k.uDwFog,o._dwFog??V),d.bindVertexArray(this.quad),d.enable(d.BLEND),d.blendFunc(d.ONE,d.ONE),d.depthMask(!1);let A=o._camPos;for(let e=0;e<C;e++){let t=this._nodes[e],n=t.g;d.uniform4f(k.uRect,t.rect[0],t.rect[1],t.rect[2],t.rect[3]),d.uniform4f(k.uTile,t.tile[0],t.tile[1],t.tile[2],t.tile[3]),d.uniform4f(k.uInner,t.share[0],t.share[1],t.share[2],t.share[3]),d.uniform1f(k.uHold,t.hold),d.uniform4fv(k.uAnchor,t.anchors,0,t.anchorN*8),d.uniform1i(k.uAnchors,t.anchorN),d.activeTexture(d.TEXTURE1),d.bindTexture(d.TEXTURE_2D,t.flatTex),d.activeTexture(d.TEXTURE0),d.uniform1f(k.uGlint,t.glint),d.uniform1i(k.uCount,t.count);let r=he(n.rgb,this._tint);d.uniform3f(k.uColor,r[0],r[1],r[2]);let i=o.flatLightAt?ye(o.flatLightAt(W(n.at)?n.at:null,s,this._lit)):1;d.uniform1f(k.uAlpha,Math.min(1,n.alpha)*i),d.uniform1f(k.uSeed,Number.isFinite(n.seed)?n.seed:0),d.uniform1f(k.uSheen,W(n.at)?ve(Math.hypot(n.at[0]-A[0],n.at[1]-A[1],n.at[2]-A[2]))*be(i):0),d.drawArrays(d.TRIANGLES,0,6),t.g=null}return this._handBack(),this.drawn=C,C}_handBack(){let e=this.gl;e.bindVertexArray(null),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,null),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,null),e.disable(e.BLEND),e.depthMask(!0),e.enable(e.CULL_FACE)}_rings(e,t,n,r,i,a,o,s){let c=this.gl,l=this.ur;c.useProgram(this.ring),c.activeTexture(c.TEXTURE0),c.bindTexture(c.TEXTURE_2D,this.atlas),c.uniform1i(l.uMask,0),c.uniform4f(l.uViewport,r[0],r[1],i,a),c.uniformMatrix4fv(l.uInvVP,!1,Ie(n,this._inv)??this._inv),c.uniformMatrix4fv(l.uVP,!1,n),c.uniform1i(l.uFogMode,t._fogMode??0),c.uniform1f(l.uFogDensity,t._fogDensity??0),c.uniform2fv(l.uFogRange,t._fogRange??z),c.uniform3fv(l.uCamPos,t._camPos),l.uFocus&&c.uniform4fv(l.uFocus,t._focus??B),l.uJungleHaze&&c.uniform4fv(l.uJungleHaze,t._haze),l.uDwFog&&c.uniform4fv(l.uDwFog,t._dwFog??V),c.bindVertexArray(this.quad),c.enable(c.BLEND),c.blendFunc(c.SRC_ALPHA,c.ONE_MINUS_SRC_ALPHA),c.depthMask(!1);let u=_e(o,s);for(let t=0;t<e;t++){let e=this._nodes[t],n=e.g;c.uniform4f(l.uRect,e.rect[0],e.rect[1],e.rect[2],e.rect[3]),c.uniform4f(l.uTile,e.tile[0],e.tile[1],e.tile[2],e.tile[3]),c.uniform1f(l.uRing,e.ring),c.uniform4f(l.uOutlineColor,n.rgb[0],n.rgb[1],n.rgb[2],ae*Math.min(1,n.alpha)*u),c.drawArrays(c.TRIANGLES,0,6)}this.ringed=e}dispose(){let e=this.gl;e.deleteProgram(this.mask),e.deleteProgram(this.light),e.deleteProgram(this.ring),e.deleteFramebuffer(this.fb),e.deleteTexture(this.atlas),e.deleteVertexArray(this.quad),e.deleteBuffer(this.quadVb),e.deleteBuffer(this.inst);for(let t of this._made)e.deleteVertexArray(t);this._made.length=0,this.mask=null,this.light=null,this.ring=null,this.fb=null,this.atlas=null,this.quad=null,this.quadVb=null,this.inst=null}};function ze(){let e=-1/0,t=!1;return n=>{if(n-e>1){e=n;try{t=!!globalThis.matchMedia?.(`(prefers-reduced-motion: reduce)`)?.matches}catch{t=!1}}return t}}var Be=e=>globalThis.requestIdleCallback?globalThis.requestIdleCallback(e,{timeout:1e3}):setTimeout(e,0);function Ve(e,{glow:t,now:n=()=>performance.now()/1e3,build:r=e=>new Re(e),start:i=e=>c(e,q),idle:a=Be,reduced:o=ze(),look:s=()=>ne(d(te))}={}){let u=t===void 0?m(e):t,f=h(),g=[],_=[],v=[],y=null,b=!1,x=!1,S=!1,C=null,w=()=>{if(!x)try{y=r(e.gl)}catch(t){S=!0,console.warn(`[prof] the nodes' glint would not build`,t?.message??t),y=null,l(e.gl,q)}};return{draw(t){if(_.length=0,v.length=0,t)for(let e of t)(S||!e?.pictures?.length?_:v).push(e);u?.draw(t?_:null);let r=n();if(!b&&v.length&&(C??=i(e.gl))()&&(b=!0,a(w)),!p(t?v:null,e._camPos,r,f,g).length||!y)return 0;let c=y.draw(g,e,r%60,o(r),s());return e.markForeignPass(),c},dispose(){x=!0,b=!0,y?.dispose(),y=null,t===void 0&&u?.dispose?.()},get pass(){return y}}}var He=1600,Ue=.45,We=1.7,Ge=1.1,Ke=.003,qe=.35;function Je(e){return e?.ready===!1?J.idle:e?.hot?J.hot:J.laid}var J=Object.freeze({laid:Object.freeze({zone:[.98,.84,.46,.42],arc:[1,.86,.55,.4],post:[1,.84,.5,.3],strike:[1,.8,.45,.5]}),hot:Object.freeze({zone:[.95,.18,.12,.55],arc:[1,.35,.22,.55],post:[1,.3,.2,.36],strike:[1,.26,.16,.8]}),idle:Object.freeze({zone:[.62,.64,.66,.3],arc:[.62,.64,.66,.22],post:[.6,.62,.64,.16],strike:[.62,.64,.66,.35]})});function Ye(e,t,n){let r=e[0]-t[0],i=e[2]-t[2],a=Math.hypot(r,i)||1;return[-i/a*n,0,r/a*n]}var Xe=`#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aUv;
layout(location = 2) in vec4 aColor;
layout(location = 3) in float aLit;
uniform mat4 uProj;
uniform mat4 uView;
out vec2 vUv;
out vec4 vColor;
out float vLit;
out vec3 vWorldPos;
void main() {
  vUv = aUv;
  vColor = aColor;
  vLit = aLit;
  vWorldPos = aPos;
  gl_Position = uProj * uView * vec4(aPos, 1.0);
}`,Ze=`#version 300 es
precision highp float;
in vec2 vUv;
in vec4 vColor;
in float vLit;
in vec3 vWorldPos;
uniform sampler2D uTex;
uniform int uAdd;
uniform vec3 uAmbient;
uniform vec3 uSunColor;
uniform float uSunScale;
uniform vec3 uLightDir;
uniform vec3 uCamPos;
uniform vec3 uFogColor;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
out vec4 outColor;
${t}
void main() {
  float a = texture(uTex, vUv).a * vColor.a;
  if (a < 0.002) discard;
  vec3 c = vColor.rgb;
  if (vLit > 0.5) c *= clamp(uAmbient + uSunColor * (uSunScale * (0.35 + 0.65 * max(uLightDir.y, 0.0))), vec3(0.0), vec3(1.4));
  float f = fogFactorAt(vWorldPos);
  if (uAdd == 1) {
    outColor = vec4(dwWaterFogAdd(c * a * f, vWorldPos), 0.0);
  } else {
    vec3 col = dwWaterFog(mix(uFogColor, c, f), vWorldPos);
    outColor = vec4(col * a, a);
  }
}`,Qe=Object.freeze([Object.freeze([Xe,Ze])]);function $e(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=Math.imul(t^t>>>15,t|1);return e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function Y(e,t=64){let n=new Uint8Array(t*t*4);for(let r=0;r<t;r++)for(let i=0;i<t;i++){let a=(i+.5)/t*2-1,o=(r+.5)/t*2-1,s=(r*t+i)*4;n[s]=255,n[s+1]=255,n[s+2]=255,n[s+3]=Math.round(255*Math.max(0,Math.min(1,e(a,o))))}return{width:t,height:t,data:n}}var et=()=>Y((e,t)=>{let n=Math.min(1,Math.hypot(e,t));return(1-n)*(1-n)});function tt(){let e=$e(23054),t=Array.from({length:9},()=>({x:(e()-.5)*1.1,y:(e()-.5)*1.1,r:.3+e()*.35}));return Y((e,n)=>{let r=0;for(let i of t){let t=Math.hypot(e-i.x,n-i.y)/i.r;r=Math.max(r,Math.max(0,1-t*t))}let i=Math.max(0,1-Math.hypot(e,n));return r*i*1.15})}var nt=()=>Y((e,t)=>{let n=Math.hypot(e,t);return Math.max(0,1-Math.abs(n-.7)/.28)*+(n<1)}),rt=()=>Y((e,t)=>Math.max(0,Math.min(1,(1-Math.hypot(e,t))*12))),it=()=>({...Y((e,t)=>Math.max(0,Math.min(1,(.97-Math.abs(t))/.3))*(e<0?1:qe)),repeatS:!0}),at=Object.freeze({soft:et,smoke:tt,ring:nt,disc:rt,line:it}),X=Object.freeze({soft:Object.freeze([0,0]),smoke:Object.freeze([1,0]),ring:Object.freeze([0,1]),disc:Object.freeze([1,1])}),Z=66;function ot(e){let[t,n]=X[e]??X.soft,r=t*Z+1,i=n*Z+1;return{u0:r/132,u1:(r+64)/132,v0:i/132,v1:(i+64)/132}}var Q=Object.freeze(Object.fromEntries(Object.keys(X).map(e=>[e,Object.freeze(ot(e))])));function st(){let e=new Uint8Array(69696);for(let t=0;t<e.length;t+=4)e[t]=255,e[t+1]=255,e[t+2]=255;for(let[t,[n,r]]of Object.entries(X)){let i=at[t](),a=n*Z+1,o=r*Z+1;for(let t=0;t<i.height;t++)e.set(i.data.subarray(t*i.width*4,(t+1)*i.width*4),((o+t)*132+a)*4)}return{width:132,height:132,data:e}}var ct=Object.freeze({sheet:st,line:it}),lt=e=>e.kind===`smoke`?`smoke`:e.kind===`foam`?`ring`:e.solid?`disc`:`soft`,ut=1.2,dt=.45;function ft(e,t){let n=e.gun===`heavy`?.34:e.gun===`swivel`?.16:.26,r=[.07,.07,.08,1],i=(e,t,n=r)=>({pos:e,size:t,color:n,rot:0,blend:`alpha`,solid:!0,kind:`ball`}),a=(e,t,n)=>({pos:e,size:t,color:n,rot:0,blend:`add`,solid:!1,kind:`flash`}),o=(t,n)=>[e.pos[0]+t[0]*n,e.pos[1]+t[1]*n,e.pos[2]+t[2]*n],s=t.right,c=t.up,l=e=>[s[0]*Math.cos(e)+c[0]*Math.sin(e),s[1]*Math.cos(e)+c[1]*Math.sin(e),s[2]*Math.cos(e)+c[2]*Math.sin(e)];if(e.shot===`grape`){let t=.08+.37*Math.min(1,Math.max(0,e.age??0)/ut),r=[];for(let a=0;a<5;a++)r.push(i(o(l((e.spin??0)*.08+a*2*Math.PI/5),t*(.7+.3*(a*7%3)/2)),n*.42,[.15,.15,.17,1]));return r}if(e.shot===`chain`){let t=l(e.spin??0);return[i(o(t,dt),n*.8),i(o(t,-.45),n*.8),...[-.5,0,.5].map(e=>i(o(t,dt*e),n*.24,[.13,.13,.14,1]))]}if(e.shot===`heated`){let t=e.vel??[0,0,0],r=Math.hypot(t[0],t[1],t[2])||1,s=[-t[0]/r,-t[1]/r,-t[2]/r];return[i(e.pos,n,[.6,.18,.05,1]),a(e.pos,n*3.4,[1,.42,.12,.85]),...[1,2,3].map(e=>a(o(s,e*.7),n*2.6*(1-e*.2),[1,.38,.1,.5/e]))]}return[i(e.pos,n)]}function $(e,t,n,r,i,a,o,s=0,c=1,l=0,u=1){for(let[d,f]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){let p=t*10;e[p]=n[0]+r[0]*d+i[0]*f,e[p+1]=n[1]+r[1]*d+i[1]*f,e[p+2]=n[2]+r[2]*d+i[2]*f,e[p+3]=s+(c-s)*(d+1)/2,e[p+4]=l+(u-l)*(1-f)/2,e[p+5]=a[0],e[p+6]=a[1],e[p+7]=a[2],e[p+8]=a[3],e[p+9]=+!!o,t++}return t}function pt(e){return{right:[e[0],e[4],e[8]],up:[e[1],e[5],e[9]]}}function mt(e,t){let n=e.size*.5,r=Math.cos(e.rot??0),i=Math.sin(e.rot??0),a=n*(e.aspect??1);if(e.flat)return{ax:[r*a,0,i*a],ay:[-i*n,0,r*n]};let{right:o,up:s}=t;return{ax:[(o[0]*r+s[0]*i)*n,(o[1]*r+s[1]*i)*n,(o[2]*r+s[2]*i)*n],ay:[(-o[0]*i+s[0]*r)*n,(-o[1]*i+s[1]*r)*n,(-o[2]*i+s[2]*r)*n]}}function ht(e,t,n,r,i,a,{vh:o=0,period:s=0,offset:c=0}={}){let l=0;for(let u=0;u+1<n.length;u++){let d=n[u],f=n[u+1],p=[f[0]-d[0],f[1]-d[1],f[2]-d[2]],m=Math.hypot(p[0],p[1],p[2]);if(m<1e-6)continue;let h=[(d[0]+f[0])/2,(d[1]+f[1])/2,(d[2]+f[2])/2],g=[r[0]-h[0],r[1]-h[1],r[2]-h[2]],_=[p[1]*g[2]-p[2]*g[1],p[2]*g[0]-p[0]*g[2],p[0]*g[1]-p[1]*g[0]],v=Math.hypot(_[0],_[1],_[2])||1,y=o>0?i*o*Math.hypot(g[0],g[1],g[2]):i;_=[_[0]/v*y/2,_[1]/v*y/2,_[2]/v*y/2];let b=s>0?(l-c)/s:0,x=s>0?(l+m-c)/s:1;l+=m,t=$(e,t,h,[p[0]/2,p[1]/2,p[2]/2],_,a,!1,b,x)}return t}var gt=[`uAmbient`,`uSunColor`,`uSunScale`,`uLightDir`,`uCamPos`,`uFogColor`,`uFogMode`,`uFogDensity`,`uFogRange`,`uDwFog`,`uFocus`,`uJungleHaze`],_t=class{constructor(e){this.renderer=e,this.gl=e.gl,this._p=null,this._tex=new Map,this.data=new Float32Array(He*6*10),this.drawn=0}_ensure(){if(this._p)return this._p;let e=this.gl,t=u(e,Xe,Ze,`naval effects`),n=Object.fromEntries([`uProj`,`uView`,`uTex`,`uAdd`,...gt].map(n=>[n,e.getUniformLocation(t,n)])),r=e.createVertexArray(),i=e.createBuffer();e.bindVertexArray(r),e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,this.data.byteLength,e.DYNAMIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,3,e.FLOAT,!1,40,0),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,2,e.FLOAT,!1,40,12),e.enableVertexAttribArray(2),e.vertexAttribPointer(2,4,e.FLOAT,!1,40,20),e.enableVertexAttribArray(3),e.vertexAttribPointer(3,1,e.FLOAT,!1,40,36),e.bindVertexArray(null);for(let[t,n]of Object.entries(ct)){let r=n(),i=e.createTexture();e.bindTexture(e.TEXTURE_2D,i),e.pixelStorei(e.UNPACK_ALIGNMENT,1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,r.width,r.height,0,e.RGBA,e.UNSIGNED_BYTE,r.data),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,r.repeatS?e.REPEAT:e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),this._tex.set(t,i)}return e.bindTexture(e.TEXTURE_2D,null),this._p={p:t,u:n,vao:r,vbo:i},this._p}_uniforms(e){let t=this.gl,n=this.renderer;t.uniformMatrix4fv(e.uProj,!1,n._proj),t.uniformMatrix4fv(e.uView,!1,n._view),t.uniform3fv(e.uAmbient,n._ambient),t.uniform3fv(e.uSunColor,n._sunColor),t.uniform1f(e.uSunScale,n._sunScale??0),t.uniform3fv(e.uLightDir,n._lightDir),t.uniform3fv(e.uCamPos,n._camPos),t.uniform3fv(e.uFogColor,n._fogColor),t.uniform1i(e.uFogMode,n._fogMode),t.uniform1f(e.uFogDensity,n._fogDensity),t.uniform2fv(e.uFogRange,n._fogRange),n._dwFog&&t.uniform4fv(e.uDwFog,n._dwFog),e.uFocus&&t.uniform4fv(e.uFocus,n._focus),e.uJungleHaze&&n._haze&&t.uniform4fv(e.uJungleHaze,n._haze)}draw(e){this.drawn=0;let t=this.renderer;if(!t?._proj||!t?._view)return;let n=t._camPos??[0,0,0],r=pt(t._view),i={alpha:[],add:[]},a=(e,t,n)=>{if(l<=n)return;let r=i[e],a=r[r.length-1];a&&a[0]===t&&a[2]===n?a[2]=l:r.push([t,n,l])},o=[],s=[];for(let t of e.particles??[])(t.blend===`add`?s:o).push(t);for(let t of e.balls??[])for(let e of ft(t,r))(e.blend===`add`?s:o).push(e);for(let t of e.floaters??[]){let e=t.kind===`flotsam`&&!!t.wreck;o.push({pos:[t.pos[0],t.pos[1]+(e?.25:.35),t.pos[2]],size:e?1.4:.9,color:t.kind===`barrel`?[.45,.2,.08,1]:e?[.66,.54,.36,1]:[.52,.38,.2,1],rot:0,blend:`alpha`,solid:!0,kind:t.kind})}let c=e=>(e.pos[0]-n[0])**2+(e.pos[1]-n[1])**2+(e.pos[2]-n[2])**2;o.sort((e,t)=>c(t)-c(e));let l=0,u=He*6,d=e.aim,f=d?(d.zone?.length??0)*(d.posts?2:1)+(d.strikes?.length??0)+(d.arcs??[]).reduce((e,t)=>e+(t?.length??0),0):0,p=u-Math.min(u,f*6),m=o.length+s.length-p/6;m>0&&o.splice(0,Math.min(o.length,m));let h=(e,t)=>{let n=l;for(let n of e){if(l+6>p)break;let{ax:e,ay:i}=mt(n,r),a=Q[lt(n)];l=$(this.data,l,n.pos,e,i,n.color,t===`alpha`&&n.kind!==`flash`,a.u0,a.u1,a.v0,a.v1)}a(t,`sheet`,n)};h(o,`alpha`);let g=Je(d);if(d?.zone?.length){let e=l,t=Q.ring;for(let e of d.zone){if(l+6>u)break;l=$(this.data,l,[e[0],e[1]+.06,e[2]],[d.radius??2.2,0,0],[0,0,d.radius??2.2],g.zone,!1,t.u0,t.u1,t.v0,t.v1)}a(`alpha`,`sheet`,e)}if(h(s,`add`),d?.posts&&d.zone?.length){let e=l,t=Q.soft;for(let e of d.zone){if(l+6>u)break;let r=Ye(e,n,Ue);l=$(this.data,l,[e[0],e[1]+We,e[2]],r,[0,We,0],g.post,!1,t.u0,t.u1,t.v0,t.v1)}a(`add`,`sheet`,e)}if(d?.strikes?.length){let e=l,t=Q.soft,n=Ge;for(let e of d.strikes){if(l+6>u)break;l=$(this.data,l,e,[r.right[0]*n,r.right[1]*n,r.right[2]*n],[r.up[0]*n,r.up[1]*n,r.up[2]*n],g.strike,!1,t.u0,t.u1,t.v0,t.v1)}a(`add`,`sheet`,e)}if(d?.arcs?.length){let r=l,i=2/(t._proj[5]||1),o=(e.time??0)*9;for(let e of d.arcs){if(l+e.length*6>u)break;l=ht(this.data,l,e,n,Ke,g.arc,{vh:i,period:6,offset:o})}a(`add`,`line`,r)}if(!l)return;let _=this.gl,v=this._ensure();_.useProgram(v.p),this._uniforms(v.u),_.bindVertexArray(v.vao),_.bindBuffer(_.ARRAY_BUFFER,v.vbo),_.bufferSubData(_.ARRAY_BUFFER,0,this.data.subarray(0,l*10)),_.enable(_.DEPTH_TEST),_.depthFunc(_.LEQUAL),_.depthMask(!1),_.disable(_.CULL_FACE),_.enable(_.BLEND),_.activeTexture(_.TEXTURE0),_.uniform1i(v.u.uTex,0);let y=null;for(let e of[`alpha`,`add`]){_.uniform1i(v.u.uAdd,+(e===`add`)),_.blendFunc(_.ONE,e===`add`?_.ONE:_.ONE_MINUS_SRC_ALPHA);for(let[t,n,r]of i[e])y!==t&&(_.bindTexture(_.TEXTURE_2D,this._tex.get(t)),y=t),_.drawArrays(_.TRIANGLES,n,r-n)}_.bindVertexArray(null),_.bindTexture(_.TEXTURE_2D,null),_.disable(_.BLEND),_.depthMask(!0),_.depthFunc(_.LESS),_.enable(_.CULL_FACE),this.drawn=l/6,t.markForeignPass?.()}dispose(){let e=this.gl;this._p&&=(e.deleteProgram(this._p.p),e.deleteBuffer(this._p.vbo),e.deleteVertexArray(this._p.vao),null);for(let t of this._tex.values())e.deleteTexture(t);this._tex.clear()}};export{Ve as i,_t as n,q as r,Qe as t};