import{w as e,x as t}from"./snowCapGlsl-DVN2PSgT.js";import{t as n}from"./glProgram-BzEJvude.js";import{a as r,o as i}from"./terrainSampler-QiuZ27Y2.js";import{i as a,s as o}from"./mat4-CuDlCH0c.js";import{t as s}from"./tamrielFrame-Cgg41PG6.js";import{_ as c,f as l,g as u,h as d,m as f,p,r as m,t as h}from"./ghostfence-40KpyvzB.js";var g=p,_=Object.freeze({period:90,lake:.92,lakeOver:3,river:.42,riverOver:1.5,widen:.0012,crust:Object.freeze([.06,.03,.025]),molten:Object.freeze([1,.34,.05]),glow:1.6,hazeHold:.35,plume:Object.freeze({height:8500,footR:850,topR:9e3,swell:.6,lean:Object.freeze([6500,2600]),foot:150,billow:Object.freeze([900,2600]),lump:.45,rise:2}),ash:Object.freeze([.22,.2,.19]),alpha:.92,lightMin:.06,shade:.45,hazeFloor:.5,ember:Object.freeze([1,.32,.08]),emberM:1100,emberGlow:2.2,dayGlow:.2,profile:128,steps:24,margin:Object.freeze({lava:110,plume:0}),hide:g.rim+2e4,stop:300,crown:64,segments:32,rows:48,ringSegments:48}),v=i/128,y=e=>Number(e).toFixed(5),b=e=>`vec3(${e.map(y).join(`, `)})`,x=Object.freeze({ash:Object.freeze([58,52,49]),rock:Object.freeze([96,58,44]),full:600,rockFrom:2200,rockTo:3800,rockShare:.7});function S(e,t){if(!(t>0))return e;let n=x,r=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)},i=r(0,n.full,t),a=r(n.rockFrom,n.rockTo,t)*n.rockShare,o=[0,0,0];for(let t=0;t<3;t++){let r=e[t]+(n.ash[t]-e[t])*i;o[t]=Math.round(r+(n.rock[t]-r)*a)}return o}var C=e=>(e/(_.profile-1))**2*f;function w(){let e=new Float32Array(_.profile);for(let t=0;t<_.profile;t++){let n=C(t)-g.rim;if(n>=0){e[t]=d(n);continue}let r=Math.min(1,-n/(g.rim-g.floor)),i=r*r*(3-2*r);e[t]=g.lift-g.depth*i}return e}function T(){let e=new Float32Array(_.crown);for(let t=0;t<_.crown;t++){let[n,r]=u(t/_.crown);e[t]=c(n,r)}return e}function E(e,t){let n=Math.floor(e.bx),i=Math.floor(e.by),a=t.floor*r;return{px:n,py:i,centre:[(e.cx-n*128)*v,a,(e.cy-(s-i)*128)*v],base:a-(g.lift-g.depth)}}var D=(e,t,n,r)=>[t[0]+(e.px-n)*i+e.centre[0],t[2]-(e.py-r)*i+e.centre[2],t[1]+e.base];function ee(e,t){let n=E(e,t),{px:i,py:a}=n,o=i*128,c=(s-a)*128,l=(e,t)=>[(e-o)*v,(t-c)*v],u=[],d=(e,t,n,r,i,a,o,s,c)=>u.push(e,t,n,r,0,i,a,o,s,c),[f,p,m]=n.centre,h=p+_.lakeOver,y=g.floor*_.lake,b=_.ringSegments;for(let e=0;e<b;e++){let t=e/b*2*Math.PI,n=(e+1)/b*2*Math.PI;d(f,h,m,0,0,0,0,y,0),d(f+Math.cos(t)*y,h,m+Math.sin(t)*y,0,0,1,0,y,0),d(f+Math.cos(n)*y,h,m+Math.sin(n)*y,0,0,1,0,y,0)}return e.foyada.forEach((e,n)=>{let i=t.chan[n],a=e.s.length,o=e.s[a-1],s=o*g.trough.lava,c=[];for(let t=0;t<a&&e.s[t]<=s;t++){let[n,u]=l(e.pts[2*t],e.pts[2*t+1]),d=Math.min(a-1,t+1),f=Math.max(0,t-1),p=e.pts[2*d]-e.pts[2*f],m=e.pts[2*d+1]-e.pts[2*f+1],h=Math.hypot(p,m)||1,v=(g.trough.halfTop+(g.trough.halfFoot-g.trough.halfTop)*(e.s[t]/o))*_.river;c.push({x:n,z:u,y:i[t]*r+_.riverOver,sx:-m/h,sz:p/h,half:v,along:e.s[t]/s})}for(let e=0;e+1<c.length;e++){let t=c[e],n=c[e+1],r=(e,t)=>d(e.x+e.sx*e.half*t,e.y,e.z+e.sz*e.half*t,e.sx*t,e.sz*t,e.along,t,e.half,1);r(t,-1),r(n,-1),r(n,1),r(t,-1),r(n,1),r(t,1)}}),{...n,lava:new Float32Array(u),count:u.length/10}}function te(e=_.segments,t=_.rows){let n=new Float32Array(e*t*12),r=0;for(let i=0;i<t;i++){let a=i/t,o=(i+1)/t;for(let t=0;t<e;t++){let i=t/e,s=(t+1)/e;for(let[e,t]of[[i,a],[s,a],[s,o],[i,a],[s,o],[i,o]])n[r++]=e,n[r++]=t}}return n}var O=`#version 300 es
precision highp float;
`,k=`uniform vec4 uCone;
uniform vec4 uDepth;
uniform float uProf[${_.profile}];
uniform vec4 uCrown[${_.crown/4}];
uniform vec3 uEye;
float crownAt(vec2 v) {
  float f = fract(atan(v.y, v.x) / 6.283185307179586) * ${y(_.crown)};
  int i = int(floor(f)), j = (i + 1) % ${_.crown};
  return mix(uCrown[i / 4][i % 4], uCrown[j / 4][j % 4], fract(f));
}
// the cone's height at xz: the profile crowned on the flank; in the crater the crowned rim falling to the one floor
float coneAt(vec2 xz) {
  vec2 v = xz - uCone.xy;
  float r = length(v), f = sqrt(r / ${y(f)}) * ${y(_.profile-1)};   // profileR's inverse
  if (f >= ${y(_.profile-1)}) return -1e9;
  int i = int(floor(f));
  float p = mix(uProf[i], uProf[min(i + 1, ${_.profile-1})], fract(f)), c = r > 1.0 ? crownAt(v) : 1.0;
  if (r >= ${y(g.rim)}) return uCone.z + p * c;
  float s = (${y(g.lift)} - p) / ${y(g.depth)};
  return uCone.z + ${y(g.lift)} * c * (1.0 - s) + ${y(g.lift-g.depth)} * s;
}
// is p hidden from the eye by the cone itself: the ray stepped against its profile within hide's reach of its centre,
// and at its crossings of the rim (the crest a step would miss), stopping short of p by stop; the profile stands on the
// land at the centre, so what it stands over the eye's own ground is its error there, given back at the eye and none by
// the rim (AUDIT RED-MOUNTAIN F1: given back the whole ray, a far eye saw through the summit)
bool under(vec3 q, float m) { return q.y < coneAt(q.xz) - m; }
float crestAt(vec3 p, float t, float m) { return mix(uEye, p, t).y - (uCone.z + ${y(g.lift)} * crownAt(mix(uEye.xz, p.xz, t) - uCone.xy) - m); }
bool hidden(vec3 p, float margin) {
  if (uCone.w < 0.5 || (p.x > uDepth.x && p.x < uDepth.z && p.z > uDepth.y && p.z < uDepth.w)) return false;
  float slack = max(0.0, coneAt(uEye.xz) - uEye.y);
  vec2 o = uEye.xz - uCone.xy, d = p.xz - uEye.xz;
  float a = dot(d, d), b = dot(o, d), c0 = dot(o, o);
  if (a < 1.0) return false;
  float stop = 1.0 - ${y(_.stop)} / sqrt(a), far = max(sqrt(c0) - ${y(g.rim)}, 1.0);
  float disc = b * b - a * (c0 - ${y(_.hide*_.hide)});
  if (disc <= 0.0) return false;
  float s = sqrt(disc), t0 = max((-b - s) / a, 0.0), t1 = min((-b + s) / a, stop);
  if (t1 <= t0) return false;
  for (int k = 0; k <= ${_.steps}; k++) {
    vec3 q = mix(uEye, p, mix(t0, t1, float(k) / ${y(_.steps)}));
    if (under(q, margin + slack * clamp((length(q.xz - uCone.xy) - ${y(g.rim)}) / far, 0.0, 1.0))) return true;
  }
  float rd = b * b - a * (c0 - ${y(g.rim*g.rim)});
  if (rd <= 0.0) return false;
  float rs = sqrt(rd), ta = (-b - rs) / a, tb = (-b + rs) / a;
  return (ta > 0.0 && ta < stop && crestAt(p, ta, margin) < 0.0) || (tb > 0.0 && tb < stop && crestAt(p, tb, margin) < 0.0);
}
`,A=`float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 q) {
  vec2 i = floor(q), f = fract(q), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 q) { return 0.55 * vnoise(q) + 0.3 * vnoise(q * 2.03 + 7.1) + 0.15 * vnoise(q * 4.11 + 3.3); }
// two layers half a period apart, each carried by its own phase and crossfaded at its wrap: the flow never jumps
float flow(vec2 q, vec2 dir, float t) {
  float p0 = fract(t), p1 = fract(t + 0.5), w = abs(p0 - 0.5) * 2.0;
  return mix(fbm(q - dir * p0), fbm(q - dir * p1 + 17.3), w);
}
`,j=`uniform vec3 uFogColor;
uniform vec4 uHaze;   // the world fog's start and end, the ring's rim ramp's start and end
uniform vec3 uHold;   // the ring's haze hold, its origin's height, the streamed grid's edge (metres out)
uniform vec2 uFogLaw;   // AUDIT FB1031 II G1: a weather row's law and density (horizonHazeOf), x 0 the linear ramp
uniform vec3 uHazeFrom;   // AUDIT FB1031 II G1: where the haze is measured from - the eye, a weather's traveller (TV1)
uniform float uSplit;   // the far draw's: the world's far plane (0 in the near draw)
${t}${e}
float hazeAt(float d, float y) { return horizonHazeOf(uFogLaw, d, uHaze.x, uHaze.y, uHaze.z, uHaze.w, summitHoldAt(uHold.x, y - uHold.y, d, uHold.z)); }
float hazeOf(vec3 p) { return hazeAt(distance(p, uHazeFrom), p.y); }
// a look's own share, clear, kept through the draw distance's haze; under a weather row its share is the land's (weather)
float clearOr(float clear, float weather) { return uFogLaw.x < 0.5 ? clear : weather; }
bool nearDrawn() { return 1.0 / gl_FragCoord.w < uSplit; }
`,M=O+`layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aSide;
layout(location = 2) in vec4 aInfo;
uniform mat4 uVP;
uniform vec3 uOrigin;
uniform vec3 uEye;
out vec3 vWorld;
out vec4 vInfo;
out vec2 vLocal;
void main() {
  vec3 p = uOrigin + aPos;
  // a river never thinner than a few pixels: widened across by the eye's distance
  float extra = max(0.0, distance(p, uEye) * ${y(_.widen)} - aInfo.z);
  p += aSide * extra;
  vWorld = p;
  vInfo = aInfo;
  vLocal = aPos.xz;
  gl_Position = uVP * vec4(p, 1.0);
}`,N=O+`in vec3 vWorld;
in vec4 vInfo;
in vec2 vLocal;
uniform float uTime;
${k}${j}out vec4 o;
${A}void main() {
  if (nearDrawn() || hidden(vWorld, ${y(_.margin.lava)})) discard;
  bool lake = vInfo.w < 0.5;
  // the lake churns slowly; a river runs down its line, faster than the lake, hottest at its source
  float n = lake ? flow(vLocal / 160.0, vec2(0.7, 0.4), uTime) : flow(vec2(vInfo.y * 1.3, vInfo.x * 40.0), vec2(0.0, 3.0), uTime * 2.0);
  float hot = lake ? 0.85 : mix(0.95, 0.45, vInfo.x);
  float melt = smoothstep(0.62 - 0.3 * hot, 0.78 - 0.2 * hot, n) * (lake ? 1.0 : 1.0 - 0.5 * abs(vInfo.y));
  vec3 col = mix(${b(_.crust)}, ${b(_.molten)} * ${y(_.glow)}, melt);
  float hz = hazeOf(vWorld);
  col = mix(col, uFogColor, clearOr(hz * ${y(_.hazeHold)} * (1.0 - 0.6 * melt), hz));   // AUDIT FB1031 II G1: a weather's whole, as the land's
  o = vec4(col, 1.0);
}`,P=`float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vnoise3(vec3 q) {
  vec3 i = floor(q), f = fract(q), u = f * f * (3.0 - 2.0 * f);
  float a = mix(hash3(i), hash3(i + vec3(1.0, 0.0, 0.0)), u.x), b = mix(hash3(i + vec3(0.0, 1.0, 0.0)), hash3(i + vec3(1.0, 1.0, 0.0)), u.x);
  float c = mix(hash3(i + vec3(0.0, 0.0, 1.0)), hash3(i + vec3(1.0, 0.0, 1.0)), u.x), d = mix(hash3(i + vec3(0.0, 1.0, 1.0)), hash3(i + vec3(1.0, 1.0, 1.0)), u.x);
  return mix(mix(a, b, u.y), mix(c, d, u.y), u.z);
}
float fbm3(vec3 q) { return 0.55 * vnoise3(q) + 0.3 * vnoise3(q * 2.03 + 7.1) + 0.15 * vnoise3(q * 4.11 + 3.3); }
float billows(vec3 rel, float h, float t) {
  vec3 q = rel / mix(${y(_.plume.billow[0])}, ${y(_.plume.billow[1])}, h);
  float p0 = fract(t), p1 = fract(t + 0.5), w = abs(p0 - 0.5) * 2.0;
  return mix(fbm3(q - vec3(0.0, p0 * ${y(_.plume.rise)}, 0.0)), fbm3(q - vec3(0.0, p1 * ${y(_.plume.rise)}, 0.0) + 17.3), w);
}
`,F=O+`layout(location = 0) in vec2 aUV;   // x around 0..1, y up 0..1
uniform mat4 uVP;
uniform vec3 uFoot;   // the plume's foot, on the lake
uniform vec3 uEye;
uniform float uTime;
out vec2 vUV;
out vec3 vWorld;
out vec3 vNormal;
${P}vec3 axisAt(float h) { return uFoot + vec3(${y(_.plume.lean[0])} * h * h, h * ${y(_.plume.height)}, ${y(_.plume.lean[1])} * h * h); }   // scene z is north
vec3 placeAt(vec2 uv) {
  float a = uv.x * 6.283185307179586, h = clamp(uv.y, 0.0, 1.0);
  vec3 dir = vec3(cos(a), 0.0, sin(a)), c = axisAt(h);
  float up = clamp((h - ${y(g.depth/_.plume.height)}) / ${y(1-g.depth/_.plume.height)}, 0.0, 1.0);   // over the rim
  float r0 = mix(${y(_.plume.footR)}, ${y(_.plume.topR)}, pow(up, ${y(_.plume.swell)}));
  float r = r0 * (1.0 + ${y(_.plume.lump)} * (billows(c - uFoot + dir * r0, h, uTime) - 0.5) * 2.0);
  return c + dir * max(r, distance(uEye.xz, uFoot.xz) * 0.006);
}
void main() {
  vec3 p = placeAt(aUV);
  vec2 e = vec2(${y(.25/_.segments)}, ${y(.25/_.rows)});
  vec3 n = normalize(cross(placeAt(aUV + vec2(0.0, e.y)) - placeAt(aUV - vec2(0.0, e.y)), placeAt(aUV + vec2(e.x, 0.0)) - placeAt(aUV - vec2(e.x, 0.0))));
  vNormal = dot(n, p - axisAt(clamp(aUV.y, 0.0, 1.0))) < 0.0 ? -n : n;   // outward
  vUV = aUV;
  vWorld = p;
  gl_Position = uVP * vec4(p, 1.0);
}`,I=O+`in vec2 vUV;
in vec3 vWorld;
in vec3 vNormal;
uniform float uTime;
uniform float uLight;
uniform vec3 uLightDir;
uniform vec3 uFoot;
uniform float uFace;   // -1 its far side, drawn first; 1 its near side, over it
${k}${j}out vec4 o;
${P}${`// the ash's puffs at billow noise n, seen at facing (|N.V|): thin at the column's edge
float puffOf(float n, float facing) { return smoothstep(0.32, 0.62, n) * smoothstep(0.0, 0.5, facing); }
// the column by height (0 its foot, 1 its top): faded in over its foot, out over its top
float bodyOf(float h) { return smoothstep(0.0, ${y(_.plume.foot/_.plume.height)}, h) * (1.0 - smoothstep(0.6, 1.0, h)); }
// lit as the frame is (light 0..1), its side to the sun (sunward, N.L) brighter
float litOf(float light, float sunward) { return max(light, ${y(_.lightMin)}) * mix(${y(_.shade)}, 1.0, max(sunward, 0.0)); }
// the crater's fire lighting the ash from under it at height h: light added, falling with height, outshone by day
vec3 emberOf(float h, float puff, float body, float light) {
  float night = 1.0 - ${y(1-_.dayGlow)} * clamp(light, 0.0, 1.0);
  return ${b(_.ember)} * (${y(_.emberGlow)} * exp(-h * ${y(_.plume.height/_.emberM)}) * (0.35 + 0.65 * puff) * body * night);
}
`}void main() {
  vec3 N = normalize(vNormal);
  if (dot(N, uEye - vWorld) * uFace < 0.0 || nearDrawn() || hidden(vWorld, ${y(_.margin.plume)})) discard;
  float h = vUV.y, puff = puffOf(billows(vWorld - uFoot, h, uTime), abs(dot(N, normalize(uEye - vWorld)))), body = bodyOf(h);
  float a = clamp(puff * body * ${y(_.alpha)}, 0.0, 1.0);
  float dist = distance(vWorld, uEye), hz = hazeOf(vWorld);
  a *= max(1.0 - hz, clearOr(${y(_.hazeFloor)}, 0.0)) * (1.0 - smoothstep(uHaze.z, uHaze.w, dist));   // closed by the rim as the land is (F7)
  // AUDIT FB1031 II G1: under a weather row its ash, its colour and its fire fog whole, as the land does
  vec3 ash = mix(${b(_.ash)} * litOf(uLight, dot(N, uLightDir)), uFogColor, hz * clearOr(0.7, 1.0));
  o = vec4(ash * a + emberOf(h, puff, body, uLight) * (1.0 - hz * clearOr(0.5, 1.0)), a);
}`,ne=Object.freeze({HEAD:O,HIDE:k,NOISE:A,HAZE:j}),re=Object.freeze([[M,N],[F,I]]),ie=_.plume.topR*(1+_.plume.lump)+Math.hypot(_.plume.lean[0],_.plume.lean[1]);function ae(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}var oe=null,se=()=>oe??={profile:w(),crown:T()},ce=new Float32Array([1,1,-1,-1]);function L(e,t,n,r,i,a){e.uniformMatrix4fv(t.uVP,!1,i),e.uniform3fv(t.uEye,n.eye),e.uniform4f(t.uCone,a?.[0]??0,a?.[1]??0,a?.[2]??0,+!!a);let o=!r&&n.depth?n.depth:ce;e.uniform4f(t.uDepth,o[0],o[1],o[2],o[3]),e.uniform3fv(t.uFogColor,n.fog.color),e.uniform4f(t.uHaze,n.fog.start,n.fog.end,n.rim[0],n.rim[1]),e.uniform3f(t.uHold,n.hold,n.ringOrigin[1],n.summitFrom??0),e.uniform2f(t.uFogLaw,n.fog.law??0,n.fog.density??0);let s=n.hazeFrom??n.eye;e.uniform3f(t.uHazeFrom,s[0],s[1],s[2]),e.uniform1f(t.uSplit,r?n.worldFar:0)}function R(e,t,n){let r=Object.fromEntries(n.map(n=>[n,e.getUniformLocation(t,n)])),{profile:i,crown:a}=se();return e.useProgram(t),e.uniform1fv(r.uProf,i),e.uniform4fv(r.uCrown,a),r}var z=Object.freeze([`uVP`,`uEye`,`uCone`,`uDepth`,`uProf`,`uCrown`,`uFogColor`,`uHaze`,`uHold`,`uFogLaw`,`uHazeFrom`,`uSplit`]),le=class{constructor(e){this.gl=e,this.lavaProgram=n(e,M,N,`red mountain lava`),this.plumeProgram=n(e,F,I,`red mountain plume`);let t=[...z,`uOrigin`,`uTime`,`uFoot`,`uFace`,`uLight`,`uLightDir`];this.lu=R(e,this.lavaProgram,t),this.pu=R(e,this.plumeProgram,t),e.useProgram(null);let r=te();this.plumeVao=e.createVertexArray(),e.bindVertexArray(this.plumeVao),this.plumeBuf=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.plumeBuf),e.bufferData(e.ARRAY_BUFFER,r,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),e.bindVertexArray(null),this.plumeCount=r.length/2,this.lavaVao=null,this.lavaBuf=null,this.mesh=null,this._key=null,this._vp=new Float32Array(16),this._origin=new Float32Array(3),this._foot=new Float32Array(3),this._lensKey=``,this._lens=null,this.drawn=0}update(e,t){if(!e||!t){this.mesh=null;return}if(this._key&&this._key[0]===e&&this._key[1]===t)return;let n=this.gl;this.mesh=ee(e,t),this._key=[e,t],this.lavaVao||(this.lavaVao=n.createVertexArray(),this.lavaBuf=n.createBuffer()),n.bindVertexArray(this.lavaVao),n.bindBuffer(n.ARRAY_BUFFER,this.lavaBuf),n.bufferData(n.ARRAY_BUFFER,this.mesh.lava,n.STATIC_DRAW),n.enableVertexAttribArray(0),n.vertexAttribPointer(0,3,n.FLOAT,!1,40,0),n.enableVertexAttribArray(1),n.vertexAttribPointer(1,3,n.FLOAT,!1,40,12),n.enableVertexAttribArray(2),n.vertexAttribPointer(2,4,n.FLOAT,!1,40,24),n.bindVertexArray(null)}draw(e){this.drawn=0;let t=this.mesh,{ringOrigin:n,baseX:r,baseY:s,view:c,worldProj:l,fovY:u,aspect:d,far:f,eye:p,light:m,lightDir:h,seconds:g}=e;if(!t||!p||!l)return;let v=this.gl,y=this._origin,b=this._foot;if(y[0]=n[0]+(t.px-r)*i,y[1]=n[1],y[2]=n[2]-(t.py-s)*i,b[0]=y[0]+t.centre[0],b[1]=y[1]+t.centre[1]+_.lakeOver,b[2]=y[2]+t.centre[2],Math.hypot(p[0]-b[0],p[2]-b[2])-ie>f)return;let x=`${u},${d},${f},${e.worldFar}`;x!==this._lensKey&&(this._lens=a(o(u,d,e.worldFar*.98,f)),this._lensKey=x);let S=(g%_.period+_.period)%_.period/_.period,C=D(t,n,r,s);v.depthMask(!1),v.enable(v.DEPTH_TEST),v.depthFunc(v.LEQUAL),v.disable(v.CULL_FACE);for(let n of[!0,!1]){ae(this._vp,n?this._lens:l,c),v.depthRange(+!!n,1),v.disable(v.BLEND),v.useProgram(this.lavaProgram),L(v,this.lu,e,n,this._vp,C),v.uniform1f(this.lu.uTime,S),v.uniform3fv(this.lu.uOrigin,y),v.bindVertexArray(this.lavaVao),v.drawArrays(v.TRIANGLES,0,t.count),v.enable(v.BLEND),v.blendFunc(v.ONE,v.ONE_MINUS_SRC_ALPHA),v.useProgram(this.plumeProgram),L(v,this.pu,e,n,this._vp,C),v.uniform1f(this.pu.uTime,S),v.uniform3fv(this.pu.uFoot,b),v.uniform1f(this.pu.uLight,Math.max(0,Math.min(1,m))),v.uniform3fv(this.pu.uLightDir,h),v.bindVertexArray(this.plumeVao);for(let e of[-1,1])v.uniform1f(this.pu.uFace,e),v.drawArrays(v.TRIANGLES,0,this.plumeCount);this.drawn++}v.bindVertexArray(null),v.disable(v.BLEND),v.depthRange(0,1)}dispose(){let e=this.gl;for(let t of[this.plumeBuf,this.lavaBuf])t&&e.deleteBuffer(t);for(let t of[this.plumeVao,this.lavaVao])t&&e.deleteVertexArray(t);e.deleteProgram(this.lavaProgram),e.deleteProgram(this.plumeProgram),this.plumeBuf=this.lavaBuf=null,this.plumeVao=this.lavaVao=null,this.mesh=null}},B=38331,V=Object.freeze({stone:0,orb:1}),H=Object.freeze({sink:3,plinth:Object.freeze([2.4,2.1]),plinthTop:1.6,cap:Object.freeze([2.3,.5]),shaft:Object.freeze({from:2.1,to:20,r:Object.freeze([1.25,.8]),sides:8}),band:Object.freeze({at:11,half:.4,r:1.15}),collar:Object.freeze({to:21.4,r:1.6,rim:.6}),horns:Object.freeze({base:1.2,mid:Object.freeze([1.6,25.2]),tip:Object.freeze([.3,28.6]),thick:Object.freeze([.35,.2])}),orb:Object.freeze({at:24.8,r:1.25})}),U=Object.freeze({from:-4,to:20}),W=Object.freeze({sink:8,half:17,passage:5,depth:6,height:30,cornice:1.5,top:Object.freeze([5,3,5.5]),lintel:Object.freeze([12,17]),orb:Object.freeze({over:1.6,r:1.6})});function G(){let e=[],t=[],n=[],r=new Map,i=(e,...t)=>(r.get(e)??r.set(e,[]).get(e)).push(...t),a=(r,i,a)=>(e.push(r[0],r[1],r[2]),t.push(i[0],i[1],i[2]),n.push(a[0],a[1]),e.length/3-1),o=(e,t,n,r)=>{let[o,s,c]=t,l=[s[0]-o[0],s[1]-o[1],s[2]-o[2]],u=[c[0]-o[0],c[1]-o[1],c[2]-o[2]],d=[l[1]*u[2]-l[2]*u[1],l[2]*u[0]-l[0]*u[2],l[0]*u[1]-l[1]*u[0]],f=t.reduce((e,n)=>[e[0]+n[0]/t.length,e[1]+n[1]/t.length,e[2]+n[2]/t.length],[0,0,0]),p=t.map((e,t)=>t);(f[0]-r[0])*d[0]+(f[1]-r[1])*d[1]+(f[2]-r[2])*d[2]<0&&(p=p.reverse(),d=d.map(e=>-e));let m=Math.hypot(d[0],d[1],d[2])||1,h=[d[0]/m,d[1]/m,d[2]/m],g=p.map(e=>a(t[e],h,n[e]));i(e,g[0],g[1],g[2]),g.length===4&&i(e,g[0],g[2],g[3])};return{face:o,frustum:(e,{cx:t=0,cz:n=0,sides:r,r0:i,r1:a,y0:s,y1:c,turn:l=.5,top:u=!1,foot:d=!1})=>{let f=(e,i,a)=>{let o=(e+l)/r*2*Math.PI;return[t+i*Math.cos(o),a,n+i*Math.sin(o)]},p=[t,(s+c)/2,n],m=2*i*Math.sin(Math.PI/r);for(let t=0;t<r;t++)o(e,[f(t,i,s),f(t+1,i,s),f(t+1,a,c),f(t,a,c)],[[t*m/2,s/2],[(t+1)*m/2,s/2],[(t+1)*m/2,c/2],[t*m/2,c/2]],p);let h=(i,a,s)=>{let c=[t,a,n],l=[t,a+(s?1:-1),n];for(let s=0;s<r;s++){let r=f(s,i,a),u=f(s+1,i,a);o(e,[c,r,u],[[t/2,n/2],[r[0]/2,r[2]/2],[u[0]/2,u[2]/2]],l)}};u&&h(a,c,!1),d&&h(i,s,!0)},box:(e,t,n,r,i,a,s)=>{let c=[(t+n)/2,(r+i)/2,(a+s)/2],l=.5,u=(e,t,n)=>[e,t,n];o(e,[u(t,r,a),u(n,r,a),u(n,i,a),u(t,i,a)],[[t*l,r*l],[n*l,r*l],[n*l,i*l],[t*l,i*l]],c),o(e,[u(t,r,s),u(n,r,s),u(n,i,s),u(t,i,s)],[[t*l,r*l],[n*l,r*l],[n*l,i*l],[t*l,i*l]],c),o(e,[u(t,r,a),u(t,r,s),u(t,i,s),u(t,i,a)],[[a*l,r*l],[s*l,r*l],[s*l,i*l],[a*l,i*l]],c),o(e,[u(n,r,a),u(n,r,s),u(n,i,s),u(n,i,a)],[[a*l,r*l],[s*l,r*l],[s*l,i*l],[a*l,i*l]],c),o(e,[u(t,i,a),u(n,i,a),u(n,i,s),u(t,i,s)],[[t*l,a*l],[n*l,a*l],[n*l,s*l],[t*l,s*l]],c),o(e,[u(t,r,a),u(n,r,a),u(n,r,s),u(t,r,s)],[[t*l,a*l],[n*l,a*l],[n*l,s*l],[t*l,s*l]],c)},ball:(t,n,r,o=10,s=6)=>{let c=e.length/3;for(let e=0;e<=s;e++){let t=e/s*Math.PI,i=Math.cos(t),c=Math.sin(t);for(let t=0;t<=o;t++){let l=t/o*2*Math.PI,u=[c*Math.cos(l),i,c*Math.sin(l)];a([n[0]+r*u[0],n[1]+r*u[1],n[2]+r*u[2]],u,[t/o,e/s])}}for(let e=0;e<s;e++)for(let n=0;n<o;n++){let r=c+e*(o+1)+n,a=r+1,s=r+o+1,l=s+1;i(t,r,a,s),i(t,a,l,s)}},done:()=>{let i=[],a=[];for(let e of[...r.keys()].sort((e,t)=>e-t)){let t=r.get(e);a.push({textureArchive:B,textureRecord:e,startIndex:i.length,primitiveCount:t.length/3}),i.push(...t)}return{positions:new Float32Array(e),normals:new Float32Array(t),uvs:new Float32Array(n),indices:new Uint32Array(i),subMeshes:a}}}}var ue=(()=>{let e=null;return()=>{if(e)return e;let t=G(),n=V.stone,r=H;t.frustum(n,{sides:4,r0:r.plinth[0]*Math.SQRT2,r1:r.plinth[1]*Math.SQRT2,y0:-r.sink,y1:r.plinthTop,turn:.5}),t.frustum(n,{sides:4,r0:r.cap[0]*Math.SQRT2,r1:r.cap[0]*Math.SQRT2,y0:r.plinthTop,y1:r.plinthTop+r.cap[1],turn:.5,top:!0,foot:!0}),t.frustum(n,{sides:r.shaft.sides,r0:r.shaft.r[0],r1:r.shaft.r[1],y0:r.shaft.from,y1:r.shaft.to}),t.frustum(n,{sides:r.shaft.sides,r0:r.band.r,r1:r.band.r,y0:r.band.at-r.band.half,y1:r.band.at+r.band.half,top:!0,foot:!0}),t.frustum(n,{sides:r.shaft.sides,r0:(e=>r.shaft.r[0]+(r.shaft.r[1]-r.shaft.r[0])*((e-r.shaft.from)/(r.shaft.to-r.shaft.from)))(r.shaft.to),r1:r.collar.r,y0:r.shaft.to,y1:r.collar.to}),t.frustum(n,{sides:r.shaft.sides,r0:r.collar.r,r1:r.collar.r*.94,y0:r.collar.to,y1:r.collar.to+r.collar.rim,top:!0});let i=r.horns,a=r.collar.to+r.collar.rim;for(let[e,r]of[[1,1],[-1,1],[-1,-1],[1,-1]]){let o=(t,n)=>[e*t/Math.SQRT2,n,r*t/Math.SQRT2],s=(e,r,i,a)=>{let o=[r[0]-e[0],r[1]-e[1],r[2]-e[2]],s=Math.hypot(...o),c=Math.abs(o[1])/s>.9?[1,0,0]:[0,1,0],l=[o[1]*c[2]-o[2]*c[1],o[2]*c[0]-o[0]*c[2],o[0]*c[1]-o[1]*c[0]],u=Math.hypot(...l),d=[o[1]*l[2]-o[2]*l[1],o[2]*l[0]-o[0]*l[2],o[0]*l[1]-o[1]*l[0]],f=Math.hypot(...d),p=(e,t)=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([n,r])=>[0,1,2].map(i=>e[i]+l[i]/u*n*t+d[i]/f*r*t)),m=p(e,i),h=p(r,a),g=[(e[0]+r[0])/2,(e[1]+r[1])/2,(e[2]+r[2])/2];for(let e=0;e<4;e++)t.face(n,[m[e],m[(e+1)%4],h[(e+1)%4],h[e]],[[0,0],[.5,0],[.5,s/2],[0,s/2]],g);t.face(n,h,[[0,0],[.5,0],[.5,.5],[0,.5]],e)};s(o(i.base,a),o(i.mid[0],i.mid[1]),i.thick[0],i.thick[1]),s(o(i.mid[0],i.mid[1]),o(i.tip[0],i.tip[1]),i.thick[1],.04)}return t.ball(V.orb,[0,r.orb.at,0],r.orb.r),e=t.done()}})(),de=(()=>{let e=null;return()=>{if(e)return e;let t=G(),n=H;t.box(0,-n.cap[0],n.cap[0],-n.sink,n.plinthTop+n.cap[1],-n.cap[0],n.cap[0]);let r=n.shaft.r[0]*Math.cos(Math.PI/n.shaft.sides);return t.box(0,-r,r,n.plinthTop,n.collar.to+n.collar.rim,-r,r),e=t.done()}})();function fe(e){let t=H,n=t.plinth[0],r=-t.sink+.25,i=-t.sink-e,a=G(),o=G();return a.box(V.stone,-n,n,i,r,-n,n),o.box(0,-n,n,i,r,-n,n),{model:a.done(),solid:o.done()}}var pe=(()=>{let e=null;return()=>{if(e)return e;let t=G(),n=V.stone,r=W;for(let e of[-1,1]){let i=e*r.passage,a=e*r.half,o=(i+a)/2,s=Math.abs(a-i)/2;t.box(n,Math.min(i,a),Math.max(i,a),-r.sink,r.height,-r.depth,r.depth),t.box(n,o-s-.4,o+s+.4,r.height,r.height+r.cornice,-r.depth-.4,r.depth+.4);let c=r.height+r.cornice;t.frustum(n,{cx:o,sides:4,r0:r.top[0]*Math.SQRT2,r1:r.top[1]*Math.SQRT2,y0:c,y1:c+r.top[2],turn:.5,top:!0}),t.ball(V.orb,[o,c+r.top[2]+r.orb.over,0],r.orb.r)}return t.box(n,-r.passage,r.passage,r.lintel[0],r.lintel[1],-r.depth*.7,r.depth*.7),e=t.done()}})(),me=(()=>{let e=null;return()=>{if(e)return e;let t=G(),n=W;for(let e of[-1,1])t.box(0,Math.min(e*n.passage,e*n.half),Math.max(e*n.passage,e*n.half),-n.sink,n.height+n.cornice,-n.depth,n.depth);return t.box(0,-n.passage,n.passage,n.lintel[0],n.lintel[1],-n.depth*.7,n.depth*.7),e=t.done()}})(),K=(e,t,n)=>{let r=Math.imul(e,374761393)+Math.imul(t,668265263)+Math.imul(n,2246822519)|0;return r=Math.imul(r^r>>>13,1274126177),((r^r>>>16)>>>0)/4294967296};function he(){let e=new Uint8Array(16384);for(let t=0;t<64;t++)for(let n=0;n<64;n++){let r=(t*64+n)*4,i=.6*K(n,t,1)+.4*K(n>>2,t>>2,2),a=(t%16==0||(n+(t>>4&1)*16)%32==0?.62:.85+.3*i)*(1-.08*((n>>3)+(t>>3)&1));e[r]=Math.round(58*a),e[r+1]=Math.round(50*a),e[r+2]=Math.round(50*a),e[r+3]=255}let t=new Uint8Array(1024);for(let e=0;e<16;e++)for(let n=0;n<16;n++){let r=(e*16+n)*4,i=1-.45*Math.min(1,Math.hypot(n-7.5,e-7.5)/9);t[r]=Math.round(176*i),t[r+1]=Math.round(255*i),t[r+2]=Math.round(226*i),t[r+3]=255}return{stone:{width:64,height:64,data:e},orb:{width:16,height:16,data:t}}}var q=i/128,J=e=>Number(e).toFixed(5),Y=e=>`vec3(${e.map(J).join(`, `)})`,X=Object.freeze({ghost:Object.freeze([.5,1,.82]),curtain:.55,halo:1.4,dayGlow:.3,haloR:3.2,haloPx:2.5,haloFloor:.3,fade:Object.freeze([4e3,12e3,45e3]),period:40,reach:6e4,margin:250});function ge(e=globalThis.location?.search){try{return/[?&]fenceglow=off\b/.test(e??``)}catch{return!1}}var _e=new Map,ve=0;function ye(e,t){_e.set(e,t),ve++}var be=()=>({map:_e,stamp:ve}),xe=(e,t,n,r,i,a)=>i>=a?e+i*(t-e)+a*(r-t):e+a*(n-e)+i*(r-n);function Se(e,{feet:t=null,built:n=null,mid:r=null,ring:a=null}){let o=new Map,c=new Map;if(t&&n)for(let[r,i]of t.map)i.frame===e&&n.has(r)&&(i.idx.forEach((e,t)=>o.set(e,i.seats[t])),i.points.forEach((e,t)=>c.set(e,i.heights[t])));let l=(e,t)=>{if(!a)return null;let n=e-.5-a.baseX+a.radius,r=t-.5-a.baseY+a.radius,i=Math.floor(n),o=Math.floor(r);if(i<0||o<0||i+1>=a.side||o+1>=a.side)return null;let s=(e,t)=>a.ground?a.ground[t*a.side+e]:a.positions[(t*a.side+e)*3+1];return xe(s(i,o),s(i+1,o),s(i,o+1),s(i+1,o+1),n-i,r-o)},u=(e,t)=>{if(!r)return null;let n=(2*r.radius+1)*r.sub+1,a=i/r.sub,o=(e-r.baseX)*i/a+r.radius*r.sub,s=(r.baseY+1-t)*i/a+r.radius*r.sub,c=Math.floor(o),l=Math.floor(s);if(c<0||l<0||c+1>=n||l+1>=n)return null;let u=r.heights,d=(e,t)=>u[t*n+e];return xe(d(c,l),d(c+1,l),d(c,l+1),d(c+1,l+1),o-c,s-l)},d=(e,t,n)=>{let r=new Float32Array(e),i=new Float32Array(e),a=new Uint8Array(e);for(let o=0;o<e;o++){let[e,c]=t(o),d=e/128,f=s+1-c/128,p=l(d,f),m=n.has(o)?null:u(d,f);i[o]=p??0,n.has(o)?r[o]=n.get(o):m===null?p===null?a[o]=2:r[o]=p:(r[o]=m,a[o]=1)}return{fine:r,coarse:i,kind:a}};return{pylons:d(e.n,t=>[e.pts[2*t],e.pts[2*t+1]],o),points:d(e.n*9,t=>m(e,Math.floor(t/9),t%9),c)}}function Ce(e){let[t,n]=l(e.cx,e.cy),r=t*128,i=(s-n)*128,a=(e,t)=>[(e-r)*q,(t-i)*q],o=e.n,c=[],u=[];for(let t=0;t<o;t++)for(let n=0;n<8;n++){let[r,i]=a(...m(e,t,n)),[o,s]=a(...m(e,t,n+1)),l=(t+n/8)*h.spacing,d=(t+(n+1)/8)*h.spacing,f=t*9+n,p=f+1;for(let[e,t,n,a,m]of[[r,i,l,0,f],[o,s,d,0,p],[o,s,d,1,p],[r,i,l,0,f],[o,s,d,1,p],[r,i,l,1,f]])c.push(e,t,n,a),u.push(m)}let d=[],f=[],p=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]],g=(e,t,n,r)=>{let[i,o]=a(e,t);for(let[e,t]of p)d.push(i,o,e,t,n),f.push(r)},_=W.height+W.cornice+W.top[2]+W.orb.over,v=(W.passage+W.half)/2/q;for(let t=0;t<o;t++){let n=e.pts[2*t],r=e.pts[2*t+1];if(t!==e.gate)g(n,r,H.orb.at,t);else for(let i of[-1,1])g(n+i*e.tan[2*t]*v,r+i*e.tan[2*t+1]*v,_,t)}return{px:t,py:n,curtain:new Float32Array(c),curtainOf:Int32Array.from(u),halo:new Float32Array(d),haloOf:Int32Array.from(f)}}var we=`uniform mat4 uVP;
uniform vec3 uOrigin;
uniform vec3 uMorph;      // the middle ring's ease: its band (metres, Chebyshev from uMorphFrom) and 1 to ease
uniform vec3 uMorphFrom;
float footOf(vec3 h, vec2 xz) {
  if (h.z > 0.5 && uMorph.z > 0.5) { vec2 d = abs(xz - uMorphFrom.xz); return mix(h.x, h.y, smoothstep(uMorph.x, uMorph.y, max(d.x, d.y))); }
  return h.x;
}
`,{HEAD:Z,HIDE:Te,NOISE:Ee,HAZE:De}=ne,Oe=`float nightOf(float light) { return 1.0 - ${J(1-X.dayGlow)} * clamp(light, 0.0, 1.0); }
`,Q=Z+`layout(location = 0) in vec4 aCorner;   // x, z; metres along the fence; 0 foot, 1 top
layout(location = 1) in vec3 aFoot;     // fine, coarse, eased
${we}out vec2 vSide;
out vec3 vWorld;
void main() {
  if (aFoot.z > 1.5) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }   // on no ring: dropped (past the clip)
  vec3 w = uOrigin + vec3(aCorner.x, 0.0, aCorner.y);
  w.y += footOf(aFoot, w.xz) + mix(${J(U.from)}, ${J(U.to)}, aCorner.w);
  vSide = aCorner.zw;
  vWorld = w;
  gl_Position = uVP * vec4(w, 1.0);
}`,ke=Z+`in vec2 vSide;
in vec3 vWorld;
uniform float uTime;
uniform float uLight;
${Te}${De}${Oe}out vec4 o;
${Ee}// strands of the ancestors' light climbing the curtain at side (metres along it, 0 foot .. 1 top) on its flow, rise:
// thickest low, gone at its foot and its top
float curtainOf(vec2 side, float rise) {
  float strands = 0.5 + 0.5 * sin(side.x * 0.8 + rise * 6.0);
  float body = smoothstep(0.08, 0.35, side.y) * (1.0 - smoothstep(0.7, 1.0, side.y));
  return body * (0.2 + 0.8 * smoothstep(0.3, 0.8, rise)) * mix(0.55, 1.0, strands);
}
void main() {
  float d = distance(vWorld, uEye), fade = 1.0 - smoothstep(${J(X.fade[0])}, ${J(X.fade[1])}, d);
  if (fade <= 0.0 || nearDrawn() || hidden(vWorld, ${J(X.margin)})) discard;   // the fade's test first: the walk is the dear part
  float a = curtainOf(vSide, flow(vec2(vSide.x / 7.0, vSide.y * 2.4), vec2(0.0, 1.6), uTime));
  o = vec4(${Y(X.ghost)} * (a * ${J(X.curtain)} * nightOf(uLight) * fade * (1.0 - hazeOf(vWorld))), 0.0);
}`,Ae=Z+`layout(location = 0) in vec4 aCorner;   // x, z; the quad's corner
layout(location = 1) in float aLift;
layout(location = 2) in vec3 aFoot;
${we}uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uEye;
uniform float uPx;   // a pixel's angle (radians)
out vec2 vCorner;
out vec3 vWorld;
out float vShare;   // its own light's share once it is drawn wider than itself (its neighbours' halos overlap it)
void main() {
  if (aFoot.z > 1.5) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }   // on no ring: dropped
  vec3 c = uOrigin + vec3(aCorner.x, 0.0, aCorner.y);
  c.y += footOf(aFoot, c.xz) + aLift;
  float r = max(${J(X.haloR)}, distance(c, uEye) * uPx * ${J(X.haloPx)});
  vShare = clamp(${J(X.haloR*1.8)} / r, ${J(X.haloFloor)}, 1.0);
  vCorner = aCorner.zw;
  vWorld = c;
  gl_Position = uVP * vec4(c + (uRight * aCorner.z + uUp * aCorner.w) * r, 1.0);
}`,$=Z+`in vec2 vCorner;
in vec3 vWorld;
in float vShare;
uniform float uLight;
${Te}${De}${Oe}out vec4 o;
void main() {
  float q = dot(vCorner, vCorner), d = distance(vWorld, uEye), fade = 1.0 - smoothstep(${J(X.fade[1])}, ${J(X.fade[2])}, d);
  if (q >= 1.0 || fade <= 0.0 || nearDrawn() || hidden(vWorld, ${J(X.margin)})) discard;
  float a = (1.0 - q) * (1.0 - q) * vShare;
  o = vec4(${Y(X.ghost)} * (a * ${J(X.halo)} * nightOf(uLight) * fade * (1.0 - hazeOf(vWorld))), 0.0);
}`,je=Object.freeze([[Q,ke],[Ae,$]]);function Me(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}var Ne=class{constructor(e){this.gl=e,this.curtainProgram=n(e,Q,ke,`ghostfence curtain`),this.haloProgram=n(e,Ae,$,`ghostfence halo`);let t=[...z,`uOrigin`,`uMorph`,`uMorphFrom`,`uTime`,`uLight`,`uRight`,`uUp`,`uPx`];this.cu=R(e,this.curtainProgram,t),this.hu=R(e,this.haloProgram,t),e.useProgram(null),this.mesh=null,this._frame=null,this._groundKey=null,this._vp=new Float32Array(16),this._origin=new Float32Array(3),this._lensKey=``,this._lens=null,this._bufs=[],this._vaos=[],this.drawn=0}update(e){if(!e){this.mesh=null,this._frame=null;return}if(e===this._frame)return;this._frame=e,this._groundKey=null,this._free();let t=this.gl,n=Ce(e),r=(e,n)=>{let r=t.createBuffer();return t.bindBuffer(t.ARRAY_BUFFER,r),t.bufferData(t.ARRAY_BUFFER,e,n),this._bufs.push(r),r},i=()=>{let e=t.createVertexArray();return t.bindVertexArray(e),this._vaos.push(e),e};this.curtainVao=i(),r(n.curtain,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,4,t.FLOAT,!1,16,0),this.curtainFoot=r(new Float32Array(n.curtainOf.length*3),t.DYNAMIC_DRAW),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,3,t.FLOAT,!1,12,0),this.haloVao=i(),r(n.halo,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,4,t.FLOAT,!1,20,0),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,1,t.FLOAT,!1,20,16),this.haloFoot=r(new Float32Array(n.haloOf.length*3),t.DYNAMIC_DRAW),t.enableVertexAttribArray(2),t.vertexAttribPointer(2,3,t.FLOAT,!1,12,0),t.bindVertexArray(null),this.mesh=n}_feetFor(e){let t=[e.feet?.stamp,e.built?.changes??e.built?.size,e.mid,e.ring];if(this._groundKey&&t.every((e,t)=>e===this._groundKey[t]))return;this._groundKey=t;let n=this.gl,r=this.mesh,i=Se(this._frame,e),a=(e,t,r)=>{let i=new Float32Array(e.length*3);for(let n=0;n<e.length;n++){let r=e[n];i[3*n]=t.fine[r],i[3*n+1]=t.coarse[r],i[3*n+2]=t.kind[r]}for(let n=0;n<e.length;n+=6){let r=!1;for(let i=0;i<6;i++)r||=t.kind[e[n+i]]===2;if(r)for(let e=0;e<6;e++)i[3*(n+e)+2]=2}n.bindBuffer(n.ARRAY_BUFFER,r),n.bufferData(n.ARRAY_BUFFER,i,n.DYNAMIC_DRAW)};a(r.curtainOf,i.points,this.curtainFoot),a(r.haloOf,i.pylons,this.haloFoot)}draw(e){this.drawn=0;let t=this.mesh,{ringOrigin:n,baseX:r,baseY:c,view:l,worldProj:u,fovY:d,aspect:f,far:p,eye:m,light:h,seconds:g,cone:_,ground:v,morph:y}=e;if(!t||!m||!u||!v?.ring)return;let b=this.gl,x=this._origin;x[0]=n[0]+(t.px-r)*i,x[1]=n[1],x[2]=n[2]-(t.py-c)*i;let S=this._frame,C=x[0]+(S.cx-t.px*128)*q,w=x[2]+(S.cy-(s-t.py)*128)*q;if(Math.hypot(m[0]-C,m[2]-w)>X.reach)return;this._feetFor(v);let T=`${d},${f},${p},${e.worldFar}`;T!==this._lensKey&&(this._lens=a(o(d,f,e.worldFar*.98,p)),this._lensKey=T);let E=(g%X.period+X.period)%X.period/X.period,D=2*Math.tan(d/2)/Math.max(1,b.drawingBufferHeight);b.depthMask(!1),b.enable(b.DEPTH_TEST),b.depthFunc(b.LEQUAL),b.disable(b.CULL_FACE),b.enable(b.BLEND),b.blendFunc(b.ONE,b.ONE);for(let n of _?[!0,!1]:[!1]){Me(this._vp,n?this._lens:u,l),b.depthRange(+!!n,1);let r=t=>{L(b,t,e,n,this._vp,_),b.uniform3fv(t.uOrigin,x),b.uniform3f(t.uMorph,y?.start??0,y?.end??0,y?.from&&v.mid?1:0),y?.from&&b.uniform3f(t.uMorphFrom,y.from[0],y.from[1],y.from[2]),b.uniform1f(t.uTime,E),b.uniform1f(t.uLight,Math.max(0,Math.min(1,h)))};b.useProgram(this.curtainProgram),r(this.cu),b.bindVertexArray(this.curtainVao),b.drawArrays(b.TRIANGLES,0,t.curtainOf.length),b.useProgram(this.haloProgram),r(this.hu),b.uniform3f(this.hu.uRight,l[0],l[4],l[8]),b.uniform3f(this.hu.uUp,l[1],l[5],l[9]),b.uniform1f(this.hu.uPx,D),b.bindVertexArray(this.haloVao),b.drawArrays(b.TRIANGLES,0,t.haloOf.length),this.drawn++}b.bindVertexArray(null),b.disable(b.BLEND),b.depthRange(0,1),b.depthMask(!0),b.depthFunc(b.LESS),b.enable(b.CULL_FACE)}_free(){let e=this.gl;for(let t of this._bufs)e.deleteBuffer(t);for(let t of this._vaos)e.deleteVertexArray(t);this._bufs=[],this._vaos=[]}dispose(){this._free(),this.gl.deleteProgram(this.curtainProgram),this.gl.deleteProgram(this.haloProgram),this.mesh=null,this._frame=null}};export{re as _,ye as a,D as b,B as c,he as d,pe as f,de as g,ue as h,ge as i,W as l,fe as m,Ne as n,U as o,me as p,be as r,V as s,je as t,H as u,le as v,E as x,S as y};