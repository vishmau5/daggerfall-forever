import{t as e}from"./glProgram-BzEJvude.js";import{s as t}from"./wind-BOhAu9DB.js";import{It as n,Mt as r,kt as i}from"./nodeMarks-DYqZ0aY4.js";import{L as a,R as o}from"./bossBody-DUC70R8y.js";import{t as s}from"./labGrass-DlXoDron.js";import{r as c}from"./duelWall-EWfm6y1x.js";var l=1400,u=2.6,d=.45,f=e=>e<=0?0:e>=1400?1:1-(1-e/l)**3;function p(){let e=t(208754593),n=[],r=[],i=[],s=(e,t,a,o)=>{let s=[t[0]-e[0],t[1]-e[1],t[2]-e[2]],c=[a[0]-e[0],a[1]-e[1],a[2]-e[2]],l=[s[1]*c[2]-s[2]*c[1],s[2]*c[0]-s[0]*c[2],s[0]*c[1]-s[1]*c[0]],u=Math.hypot(...l)||1;for(let s of[e,t,a])n.push(s[0],s[1],s[2]),r.push(l[0]/u,l[1]/u,l[2]/u),i.push(o[0],o[1],o[2],o[3])},c=(e,t,n,r,i,a,o)=>{let c=Math.hypot(...t),l=t.map(e=>e/c),u=Math.abs(l[1])<.9?[0,1,0]:[1,0,0],d=[l[1]*u[2]-l[2]*u[1],l[2]*u[0]-l[0]*u[2],l[0]*u[1]-l[1]*u[0]],f=Math.hypot(...d);d=d.map(e=>e/f);let p=[l[1]*d[2]-l[2]*d[1],l[2]*d[0]-l[0]*d[2],l[0]*d[1]-l[1]*d[0]],m=(t,n,r)=>{let i=n/a*Math.PI*2+o;return[e[0]+l[0]*t+(d[0]*Math.cos(i)+p[0]*Math.sin(i))*r,e[1]+l[1]*t+(d[1]*Math.cos(i)+p[1]*Math.sin(i))*r,e[2]+l[2]*t+(d[2]*Math.cos(i)+p[2]*Math.sin(i))*r]},h=[e[0]+l[0]*(r+i)*.45,e[1]+l[1]*(r+i)*.45,e[2]+l[2]*(r+i)*.45],g=[h[0],h[1],h[2],o],_=[e[0]+l[0]*(r+i),e[1]+l[1]*(r+i),e[2]+l[2]*(r+i)];for(let e=0;e<a;e++){let t=m(-.25,e,n*.9),i=m(-.25,e+1,n*.9),a=m(r,e,n),o=m(r,e+1,n);s(t,i,o,g),s(t,o,a,g),s(a,o,_,g)}};c([0,0,0],[.08,1,.05],o*.55,a*.72,a*.28,6,.3);for(let t=0;t<5;t++){let n=t/5*Math.PI*2+e()*.6,r=.35+e()*.3,i=.45+e()*.45,s=[Math.cos(n)*o*r,0,Math.sin(n)*o*r],l=a*(.28+e()*.3);c(s,[Math.cos(n)*i,1,Math.sin(n)*i],o*(.18+e()*.14),l*.72,l*.28,5+t%2,1+t*1.7+e())}return{positions:new Float32Array(n),normals:new Float32Array(r),pieces:new Float32Array(i),count:n.length/3}}var m=`#version 300 es
precision highp float;
precision highp int;
`,h=`
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x), u.y);
}`,g=m+`layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNrm;
layout(location = 2) in vec4 aPiece;   // the piece's centre (its local frame) and its seed
uniform mat4 uVP;
uniform vec3 uAt;       // the crystal's foot in the scene
uniform float uYaw;
uniform float uGrow;    // how far grown, 0..1
uniform float uBroke;   // seconds since it broke, < 0 standing
uniform float uScale;   // its size against the Court's (DELVE II's are a room's)
out vec3 vNrm;
out vec3 vLocal;
out vec3 vWorld;
void main() {
  vec3 p = aPos;
  // grown up out of the stone: its height with the growth, its girth fuller than its height, its foot under the floor
  p.xz *= 0.35 + 0.65 * uGrow;
  p.y = p.y * uGrow - (1.0 - uGrow) * 0.4;
  if (uBroke >= 0.0) {
    // shattered: each piece flies out from the heart along its own bearing, tumbling and shrinking to nothing
    vec3 c = aPiece.xyz * vec3(0.35 + 0.65 * uGrow, uGrow, 0.35 + 0.65 * uGrow);
    float seed = aPiece.w, t = uBroke;
    vec3 dir = normalize(vec3(c.x + 0.3 * sin(seed * 5.1), 0.7 + 0.6 * fract(seed * 7.1), c.z + 0.3 * cos(seed * 3.7)));
    float speed = 5.5 + 4.5 * fract(seed * 3.3);
    vec3 off = dir * speed * t + vec3(0.0, -6.0 * t * t, 0.0);
    float sh = clamp(1.0 - t / ${(900/1e3).toFixed(3)}, 0.0, 1.0);
    float a = t * (5.0 + 7.0 * fract(seed * 5.7));
    vec3 lp = p - c;
    lp = vec3(lp.x * cos(a) - lp.y * sin(a), lp.x * sin(a) + lp.y * cos(a), lp.z) * sh;
    p = c + lp + off;
  }
  p *= uScale;
  float cy = cos(uYaw), sy = sin(uYaw);
  vec3 w = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  vNrm = vec3(aNrm.x * cy + aNrm.z * sy, aNrm.y, -aNrm.x * sy + aNrm.z * cy);
  vLocal = aPos;
  vWorld = uAt + w;
  gl_Position = uVP * vec4(vWorld, 1.0);
}`,_=m+`in vec3 vNrm;
in vec3 vLocal;
in vec3 vWorld;
uniform vec3 uEye;
uniform vec3 uColor;    // his aspect's colour (world/gate/gateBoss.js crystalColor)
uniform float uHp;      // its health's share, 0..1
uniform float uFlash;   // struck: 1 at the blow, falling
uniform float uSeed;
uniform float uTime;    // duelClock's seconds
uniform vec3 uFogColor;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
out vec4 o;
${s}
${h}
void main() {
  vec3 N = normalize(vNrm), V = normalize(uEye - vWorld);
  if (dot(N, V) < 0.0) N = -N;   // a facet seen from inside a broken piece lights as its outside does
  float facing = clamp(dot(N, V), 0.0, 1.0);
  float fres = pow(1.0 - facing, 2.5);
  float h = clamp(vLocal.y / ${a.toFixed(2)}, 0.0, 1.0);
  // its heart: white-hot low in the cluster, his colour toward the points, breathing, dimming as it is broken down
  float breathe = 0.8 + 0.2 * sin(uTime * 6.283185307179586 + uSeed * 6.0);
  vec3 core = mix(uColor, vec3(1.0, 0.86, 0.92), 0.45 * (1.0 - h));
  vec3 heart = core * (0.75 + 0.6 * (1.0 - h)) * breathe * (0.3 + 0.7 * uHp);
  // the facets: a key light from above catching each one, the heart's light scattering out through the thin edges
  float lam = 0.3 + 0.7 * max(dot(N, normalize(vec3(0.25, 1.0, 0.35))), 0.0);
  float spec = pow(max(dot(reflect(-V, N), normalize(vec3(0.25, 1.0, 0.35))), 0.0), 24.0);
  float shimmer = smoothstep(0.8, 1.0, vnoise(vec2(vLocal.x * 2.3 + vLocal.z * 1.7, vLocal.y * 1.5 - uTime * 0.8)));
  // cracks spreading through it as its health goes, burning white
  float crackAmt = clamp((1.0 - uHp) * 1.3, 0.0, 1.0);
  float crack = crackAmt * (1.0 - smoothstep(0.0, 0.05, abs(vnoise(vec2(vLocal.x * 3.3 + vLocal.y * 1.9, vLocal.z * 3.1 - vLocal.y * 0.7)) - 0.5)));
  vec3 c = uColor * 0.22 * lam + heart * (0.55 + 0.6 * (1.0 - facing)) + uColor * fres * 1.4 + vec3(1.0, 0.94, 0.97) * spec * 0.7
    + core * shimmer * 0.35 + mix(uColor, vec3(1.0), 0.6) * crack * 1.8;
  c += vec3(1.0, 0.95, 0.9) * uFlash * 0.9;
  float f = fogFactorAt(vWorld);
  o = vec4(mix(uFogColor, c, f), 1.0);
}`,v=m+`layout(location = 0) in vec2 aP;   // x across -1..1, y 0..1
uniform mat4 uVP;
uniform int uKind;
uniform vec3 uA;        // the pool's centre, or the beam's foot (the crystal's crown)
uniform vec3 uB;        // the beam's head (his chest)
uniform float uW;       // the pool's radius, or the beam's width
uniform vec3 uEye;
out vec2 vUv;
out vec3 vWorld;
void main() {
  vUv = aP;
  vec3 w;
  if (uKind == 0) {
    w = uA + vec3(aP.x * uW, 0.06, (aP.y * 2.0 - 1.0) * uW);
  } else {
    vec3 d = uB - uA, mid = uA + d * aP.y;
    vec3 side = normalize(cross(d, uEye - mid));
    w = mid + side * aP.x * uW * 0.5;
  }
  vWorld = w;
  gl_Position = uVP * vec4(w, 1.0);
}`,ee=m+`in vec2 vUv;
in vec3 vWorld;
uniform int uKind;
uniform vec3 uColor;
uniform float uAlpha;
uniform float uTime;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
out vec4 o;
${s}
void main() {
  float light;
  if (uKind == 0) {
    float r = length(vec2(vUv.x, vUv.y * 2.0 - 1.0));
    if (r > 1.0) discard;
    float ring = exp(-pow((r - 0.55) * 5.0, 2.0)) * (0.6 + 0.4 * sin(uTime * 6.283185307179586 * 1.0 - r * 6.0));
    light = (1.0 - r) * (1.0 - r) * 0.55 + ring * 0.35;
  } else {
    float across = 1.0 - abs(vUv.x);
    float flow = 0.55 + 0.45 * sin((vUv.y * 9.0 - uTime * 2.0) * 6.283185307179586);
    light = (across * across * (0.5 + 0.7 * flow) + pow(across, 8.0) * 0.8) * (0.7 + 0.5 * vUv.y);   // a white-hot thread down its middle
  }
  vec3 col = mix(uColor, vec3(1.0, 0.9, 0.95), uKind == 1 ? 0.25 : 0.0);
  o = vec4(col * light * uAlpha * fogFactorAt(vWorld), 1.0);
}`,y=new Float32Array([0,1]),b=Object.freeze([]),x=e=>!!e&&Array.isArray(e.at)&&Number.isFinite(e.at[0])&&Number.isFinite(e.at[1])&&Number.isFinite(e.at[2])&&e.grow>.001&&!(e.broke>=900/1e3);function S(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}var C=Object.freeze([[g,_],[v,ee]]),w=class{constructor(t){this.gl=t;let[n,r]=C;this.program=e(t,n[0],n[1],`crystal`),this.glowProgram=e(t,r[0],r[1],`crystal glow`),this.u={},this.g={};for(let e of[`uVP`,`uAt`,`uYaw`,`uGrow`,`uBroke`,`uScale`,`uEye`,`uColor`,`uHp`,`uFlash`,`uSeed`,`uTime`,`uFogColor`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`])this.u[e]=t.getUniformLocation(this.program,e);for(let e of[`uVP`,`uKind`,`uA`,`uB`,`uW`,`uEye`,`uColor`,`uAlpha`,`uTime`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`])this.g[e]=t.getUniformLocation(this.glowProgram,e);let i=p();this.count=i.count,this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),this.bufs=[[i.positions,0,3],[i.normals,1,3],[i.pieces,2,4]].map(([e,n,r])=>{let i=t.createBuffer();return t.bindBuffer(t.ARRAY_BUFFER,i),t.bufferData(t.ARRAY_BUFFER,e,t.STATIC_DRAW),t.enableVertexAttribArray(n),t.vertexAttribPointer(n,r,t.FLOAT,!1,0,0),i}),this.glowVao=t.createVertexArray(),t.bindVertexArray(this.glowVao),this.glowBuf=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.glowBuf),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,0,1,0,1,1,-1,0,1,1,-1,1]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,8,0),t.bindVertexArray(null),this._vp=new Float32Array(16),this._items=[],this.drawn=0,this.glowed=0}draw(e,t,n,r,i,o=null){if(this.drawn=0,this.glowed=0,!this.gl)return;let s=this._items;s.length=0;for(let t of Array.isArray(e)?e:b)s.length<8&&x(t)&&s.push(t);if(!s.length)return;let l=this.gl,f=this.u,p=this.g,m=c(i),h=r??s[0].at;S(this._vp,t,n),l.useProgram(this.program),l.uniformMatrix4fv(f.uVP,!1,this._vp),l.uniform3f(f.uEye,h[0],h[1],h[2]),l.uniform1f(f.uTime,m),l.uniform3fv(f.uFogColor,o?.color??[.32,.05,.02]),l.uniform1i(f.uFogMode,o?o.mode:0),l.uniform1f(f.uFogDensity,o?.density??0),l.uniform2fv(f.uFogRange,o?.range??y),l.uniform3fv(f.uCamPos,o?.camPos??h),l.bindVertexArray(this.vao),l.enable(l.DEPTH_TEST),l.depthMask(!0),l.disable(l.BLEND),l.disable(l.CULL_FACE);for(let e of s)l.uniform3f(f.uAt,e.at[0],e.at[1],e.at[2]),l.uniform1f(f.uYaw,e.yaw??0),l.uniform1f(f.uGrow,Math.min(1,e.grow)),l.uniform1f(f.uBroke,Number.isFinite(e.broke)?e.broke:-1),l.uniform1f(f.uScale,e.scale>0?e.scale:1),l.uniform3fv(f.uColor,e.color),l.uniform1f(f.uHp,Math.max(0,Math.min(1,e.hp??1))),l.uniform1f(f.uFlash,Math.max(0,Math.min(1,e.flash??0))),l.uniform1f(f.uSeed,e.seed??0),l.drawArrays(l.TRIANGLES,0,this.count),this.drawn++;l.useProgram(this.glowProgram),l.uniformMatrix4fv(p.uVP,!1,this._vp),l.uniform3f(p.uEye,h[0],h[1],h[2]),l.uniform1f(p.uTime,m),l.uniform1i(p.uFogMode,o?o.mode:0),l.uniform1f(p.uFogDensity,o?.density??0),l.uniform2fv(p.uFogRange,o?.range??y),l.uniform3fv(p.uCamPos,o?.camPos??h),l.bindVertexArray(this.glowVao),l.enable(l.BLEND),l.blendFunc(l.ONE,l.ONE),l.depthMask(!1);for(let e of s){if(e.broke>=0)continue;let t=Math.min(1,e.grow)*(.35+.65*Math.max(0,Math.min(1,e.hp??1)));l.uniform3fv(p.uColor,e.color),l.uniform1i(p.uKind,0),l.uniform3f(p.uA,e.at[0],e.at[1],e.at[2]),l.uniform1f(p.uW,u*(e.scale>0?e.scale:1)),l.uniform1f(p.uAlpha,t),l.drawArrays(l.TRIANGLES,0,6),this.glowed++,Array.isArray(e.beam)&&e.beam.every(Number.isFinite)&&(l.uniform1i(p.uKind,1),l.uniform3f(p.uA,e.at[0],e.at[1]+a*.9*Math.min(1,e.grow),e.at[2]),l.uniform3f(p.uB,e.beam[0],e.beam[1],e.beam[2]),l.uniform1f(p.uW,d),l.uniform1f(p.uAlpha,t*.9),l.drawArrays(l.TRIANGLES,0,6),this.glowed++)}l.bindVertexArray(null),l.depthMask(!0),l.disable(l.BLEND),l.enable(l.CULL_FACE)}destroy(){let e=this.gl;if(e){this.gl=null;for(let t of[this.vao,this.glowVao])t&&e.deleteVertexArray(t);for(let t of[...this.bufs??[],this.glowBuf])t&&e.deleteBuffer(t);for(let t of[this.program,this.glowProgram])t&&e.deleteProgram(t);this.vao=null,this.glowVao=null,this.bufs=[],this.glowBuf=null,this.program=null,this.glowProgram=null}}},T=e=>(e%120+120)%120,te=.05,E=.5,D=.35,O=.92,k=0-r,A=1.6,j=1200,M=Object.freeze([1,.24,.07]),N=.25,P=.3,ne=.006,F=(e,t,n)=>Number(((e+t)/n).toFixed(4)),I=Object.freeze({scale:1,tint:Object.freeze([1,1,1]),below:400,height:j,foot:F(400,15,j),color:M});function L(e){let t=I,n=e?.beacon??null,r=(e,t)=>Number.isFinite(e)&&e>0?e:t,i=(e,t)=>Array.isArray(e)&&e.length===3&&e.every(Number.isFinite)?e:t;if(!n&&e?.scale==null&&e?.tint==null)return t;let a=r(n?.below,t.below),o=r(n?.height,t.height);return{scale:r(e?.scale,t.scale),tint:i(e?.tint,t.tint),below:a,height:o,foot:n&&Number.isFinite(n.start)?F(a,n.start,o):t.foot,color:i(n?.color,t.color)}}var R=`#version 300 es
precision highp float;
`,z=`uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
`,B=(e,t)=>R+`layout(location = 0) in vec2 aXY;   // the quad: x across the arch (metres), y up it (metres, the gate's frame)
uniform mat4 uVP;
uniform vec3 uOrigin;   // the gate's foot in the scene (its rise already in y)
uniform float uYaw;     // the gate's turn about y
${e}out vec2 vLocal;
out vec3 vWorld;
void main() {
  float c = cos(uYaw), s = sin(uYaw);
  vec3 p = uOrigin + vec3(aXY.x * c, aXY.y, -aXY.x * s)${t};
  vLocal = aXY;
  vWorld = p;
  gl_Position = uVP * vec4(p, 1.0);
}`;B(``,``);var V=B(`uniform float uScale;   // EG-F: the stone's scale, per draw
`,` * uScale`),H=(e,t)=>R+`in vec2 vLocal;
in vec3 vWorld;
uniform float uProfile[24];
uniform float uTime;    // gateClock's seconds
uniform float uOpen;    // 0 sealed .. 1 open
uniform float uFade;    // 0 gone .. 1 standing (the rise and the collapse)
uniform float uSpin;    // AUDIT WB C6: the vortex's turn, in turns - accumulated by the host at the open's own rate
uniform vec3 uFogColor; // AUDIT WB C2: the frame's fog colour - a fogged membrane becomes the fog, not a hole in it
${e}${z}out vec4 o;
${s}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int k = 0; k < 4; k++) { v += a * vnoise(p); p *= 2.03; a *= 0.5; } return v; }
float halfW(float y) {
  float t = clamp((y - ${0 .toFixed(4)}) / ${(i-0).toFixed(4)}, 0.0, 1.0) * ${23 .toFixed(1)};
  int i = int(floor(t));
  int j = min(i + 1, 23);
  return mix(uProfile[i], uProfile[j], fract(t));
}
void main() {
  if (vLocal.y < ${k.toFixed(4)} || vLocal.y > ${i.toFixed(4)}) discard;   // AUDIT GATE-FBX E5: down to the soles - the ground cuts it
  float inside = halfW(vLocal.y) - abs(vLocal.x);   // metres from the stone, inward
  if (inside <= 0.0) discard;
  // THE VORTEX WITHOUT AN ANGLE: the point is turned about the centre by an angle that grows inward and with time,
  // and the noise read at the turned point - an atan's branch cut would stand in the fire as a seam
  vec2 c = (vLocal - vec2(0.0, ${n.toFixed(4)})) / vec2(1.0, 1.7);
  float r = length(c);
  float ang = -uSpin * 6.283185307179586 + 2.2 / (0.6 + r);   // AUDIT WB C6: never time x a rate that moves - the rate's change would spin it through turns at once
  vec2 q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * c;
  float n = fbm(q * 1.35 + vec2(0.0, -uTime * ${E.toFixed(2)}));
  float rim = 1.0 - smoothstep(0.0, 1.1, inside);
  vec3 dark = vec3(0.16, 0.015, 0.01), mid = vec3(0.92, 0.22, 0.05), hot = vec3(1.0, 0.72, 0.3);
  vec3 col = mix(dark, mid, smoothstep(0.25, 0.75, n));
  col = mix(col, hot, pow(clamp(n, 0.0, 1.0), 3.0) * (0.35 + 0.65 * uOpen));
  col += hot * rim * (0.35 + 0.5 * uOpen);
${t}  float glow = mix(0.45, 1.25, uOpen);
  float alpha = mix(${D.toFixed(2)}, ${O.toFixed(2)}, uOpen) * (0.75 + 0.25 * n) * smoothstep(0.0, 0.25, inside);
  float f = fogFactorAt(vWorld);
  // AUDIT WB C2: premultiplied, the fog takes the colour AND stands in for it - fading the colour alone left the alpha
  // hiding the fogged world behind it, a black hole in a fog bank
  o = vec4(mix(uFogColor * alpha, col * glow, f) * uFade, alpha * uFade);
}`;H(``,``);var U=H(`uniform vec3 uTint;     // EG-F: the fire's colour, per draw
`,`  col *= uTint;   // EG-F
`),W=(e,t,n)=>R+`layout(location = 0) in vec2 aUV;   // x around 0..1, y up 0..1
uniform mat4 uVP;
uniform vec3 uOrigin;
uniform vec3 uEye;
uniform float uRadius;
${e}out vec2 vUV;
out vec3 vWorld;
void main() {
  float a = aUV.x * 6.283185307179586;
  // never thinner than a few pixels: far off, the column widens with its distance, so a gate kilometres away is
  // still a line on the sky and not a hair the screen cannot hold
  float rad = max(uRadius, length(uEye.xz - uOrigin.xz) * ${ne.toFixed(4)});
  vec3 p = uOrigin + vec3(cos(a) * rad, -${t} + aUV.y * ${n}, sin(a) * rad);
  vUV = aUV;
  vWorld = p;
  gl_Position = uVP * vec4(p, 1.0);
}`,G=W(``,400 .toFixed(1),j.toFixed(1)),K=W(`uniform float uBelow;   // EG-F: per draw
uniform float uHeight;  // EG-F: per draw
`,`uBelow`,`uHeight`),q=(e,t)=>R+`in vec2 vUV;
in vec3 vWorld;
uniform vec3 uOrigin;
uniform float uTime;
uniform float uFade;
uniform vec3 uColor;
${e}${z}out vec4 o;
${s}
void main() {
  float h = vUV.y;
  float foot = ${t};   // the column leaves the gate from its crown
  float above = clamp((h - foot) / (1.0 - foot), 0.0, 1.0);
  float bands = 0.6 + 0.4 * sin((above * 38.0 - uTime * ${N.toFixed(2)}) * 6.283185307179586);
  float fall = pow(1.0 - above, 1.6);            // brightest over the gate, gone toward the top
  float rise = smoothstep(foot, foot + 0.01, h); // it grows out of the crown rather than starting on a line
  // soft across its width: brightest where the eye looks through the column's heart, faint at its edge
  vec3 axis = vec3(uOrigin.x, vWorld.y, uOrigin.z);
  float core = abs(dot(normalize(vWorld - axis), normalize(uCamPos - vWorld)));
  float light = (0.25 + 0.75 * fall) * bands * rise * core * core;
  float f = max(fogFactorAt(vWorld), ${P.toFixed(2)});
  o = vec4(uColor * light * f * uFade, 1.0);
}`,J=q(``,(415/j).toFixed(4)),Y=q(`uniform float uFoot;    // EG-F: per draw
`,`uFoot`),X=Object.freeze([[V,U],[K,Y]]);function re(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}function ie(){let e=k,t=i;return new Float32Array([-5,e,5,e,5,t,-5,e,5,t,-5,t])}function Z(e=24){let t=new Float32Array(e*12),n=0;for(let r=0;r<e;r++){let i=r/e,a=(r+1)/e;for(let[e,r]of[[i,0],[a,0],[a,1],[i,0],[a,1],[i,1]])t[n++]=e,t[n++]=r}return t}var ae=new Float32Array([0,1]),oe=new Float32Array(4),se=new Float32Array(8),Q=new Float32Array([1,1,1]),ce=new Float32Array([0,0,0]),$=e=>te+.2*Math.max(0,Math.min(1,e)),le=(e,t)=>{let n=e*$(t);return n-Math.floor(n)},ue=class{constructor(t,n){this.gl=t;let[r,i]=X;this.membrane=e(t,r[0],r[1],`gate membrane`),this.beacon=e(t,i[0],i[1],`gate beacon`);let a=[`uVP`,`uOrigin`,`uEye`,`uYaw`,`uRadius`,`uProfile`,`uTime`,`uOpen`,`uFade`,`uSpin`,`uFogColor`,`uColor`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`,`uFocus`,`uJungleHaze`,`uScale`,`uTint`,`uBelow`,`uHeight`,`uFoot`];this.mu={},this.bu={};for(let e of a)this.mu[e]=t.getUniformLocation(this.membrane,e),this.bu[e]=t.getUniformLocation(this.beacon,e);let o=e=>{let n=t.createVertexArray();t.bindVertexArray(n);let r=t.createBuffer();return t.bindBuffer(t.ARRAY_BUFFER,r),t.bufferData(t.ARRAY_BUFFER,e,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,8,0),t.bindVertexArray(null),{vao:n,count:e.length/2}};this.quad=o(ie()),this.column=o(Z()),this.profile=Float32Array.from(n??new Float32Array(24)),this._vp=new Float32Array(16),this.drawn=0}_fog(e,t,n){let r=this.gl;r.uniform1i(e.uFogMode,t?t.mode:0),r.uniform1f(e.uFogDensity,t?.density??0),r.uniform2fv(e.uFogRange,t?.range??ae),r.uniform3fv(e.uCamPos,t?.camPos??n??Q),e.uFocus&&r.uniform4fv(e.uFocus,t?.focus??oe),e.uJungleHaze&&r.uniform4fv(e.uJungleHaze,t?.haze??se)}draw(e,t,n,r,i,a=null){this.drawn=0;let o=(Array.isArray(e)?e:[]).filter(e=>e&&Array.isArray(e.origin)&&e.origin.length===3&&e.origin.every(Number.isFinite)&&Number.isFinite(e.yaw)&&e.fade>.001).slice(0,4);if(!o.length)return;let s=this.gl;re(this._vp,t,n);let c=T(i);s.enable(s.BLEND),s.depthMask(!1),s.disable(s.CULL_FACE),s.useProgram(this.beacon),s.uniformMatrix4fv(this.bu.uVP,!1,this._vp),s.uniform1f(this.bu.uTime,c),s.uniform1f(this.bu.uRadius,A),s.uniform3fv(this.bu.uEye,r??a?.camPos??Q),this._fog(this.bu,a,r),s.blendFunc(s.ONE,s.ONE),s.bindVertexArray(this.column.vao);for(let e of o){if(e.fireOnly)continue;let t=L(e);s.uniform3fv(this.bu.uColor,t.color),s.uniform1f(this.bu.uBelow,t.below),s.uniform1f(this.bu.uHeight,t.height),s.uniform1f(this.bu.uFoot,t.foot),s.uniform3f(this.bu.uOrigin,e.origin[0],e.origin[1],e.origin[2]),s.uniform1f(this.bu.uFade,Math.min(1,e.fade)),s.drawArrays(s.TRIANGLES,0,this.column.count),this.drawn++}s.useProgram(this.membrane),s.uniformMatrix4fv(this.mu.uVP,!1,this._vp),s.uniform1f(this.mu.uTime,c),s.uniform1fv(this.mu.uProfile,this.profile),this._fog(this.mu,a,r),s.uniform3fv(this.mu.uFogColor,a?.color??ce),s.blendFunc(s.ONE,s.ONE_MINUS_SRC_ALPHA),s.bindVertexArray(this.quad.vao);for(let e of o){if(e.beaconOnly)continue;let t=L(e);s.uniform1f(this.mu.uScale,t.scale),s.uniform3fv(this.mu.uTint,t.tint),s.uniform3f(this.mu.uOrigin,e.origin[0],e.origin[1],e.origin[2]),s.uniform1f(this.mu.uYaw,e.yaw),s.uniform1f(this.mu.uOpen,Math.max(0,Math.min(1,e.open??0))),s.uniform1f(this.mu.uFade,Math.min(1,e.fade)),s.uniform1f(this.mu.uSpin,Number.isFinite(e.spin)?e.spin:le(c,e.open??0)),s.drawArrays(s.TRIANGLES,0,this.quad.count),e.fireOnly&&this.drawn++}s.bindVertexArray(null),s.enable(s.CULL_FACE),s.depthMask(!0),s.disable(s.BLEND)}};export{G as a,Z as c,l as d,C as f,A as i,T as l,f as m,K as n,X as o,w as p,J as r,ue as s,Y as t,$ as u};