import{G as e}from"./snowCapGlsl-DVN2PSgT.js";import{d as t,h as n,o as r,t as i}from"./renderTarget-ARA6ixun.js";import{a,n as o,r as s,t as c}from"./glProgram-BzEJvude.js";import{G as l}from"./textManager-CYUoU-tF.js";import{n as u}from"./meshReader-DvJxhGCD.js";import{n as d}from"./mat4-CuDlCH0c.js";import{s as f}from"./wind-BOhAu9DB.js";import{t as p}from"./touchDevice-5D3lZdzc.js";import{Ht as m}from"./modDataSync-si7Xe6PM.js";import{f as h}from"./textureReplacement-DEoSINbP.js";import{H as g}from"./loot-oFObL8AK.js";import{s as _}from"./soundClips-BBUzgMV0.js";import{i as v}from"./color32Order-XBVosQHw.js";import{Ai as y,c as b}from"./statMods-xJb6SnR7.js";import{si as x}from"./tactics-IZsgWcDR.js";import{ot as S,st as C}from"./spellcast-C2ayBJhv.js";import{$s as w,Hs as T,Js as E,Vs as D,Zs as ee,ec as O,nc as k,rc as te,zs as A}from"./curatedRecords-Bot-x-rV.js";import{Rt as j}from"./nodeMarks-DYqZ0aY4.js";import{A as M,Ait as N,Ant as P,Art as ne,Bet as F,Bit as I,Brt as re,Cnt as L,Crt as R,Dnt as z,Drt as ie,Eit as ae,Ent as B,Ert as oe,Fit as se,Fnt as ce,Frt as le,Get as ue,Grt as de,Hit as V,Hrt as fe,Irt as pe,Jnt as H,Krt as me,Lit as he,Lnt as ge,Lrt as _e,Mit as U,Mnt as ve,Mrt as ye,Nnt as be,Nrt as xe,Oit as Se,Ont as Ce,Ort as we,Pit as Te,Pnt as Ee,Prt as De,Qnt as Oe,Qrt as ke,Rit as Ae,Rnt as je,Rrt as Me,Snt as Ne,Tnt as Pe,Trt as Fe,Urt as Ie,Vrt as Le,Wnt as W,Wrt as Re,Xnt as ze,Y6 as Be,Ynt as Ve,Yrt as He,Z6 as Ue,ZD as We,Znt as Ge,_X as Ke,_nt as qe,_rt as Je,bnt as Ye,brt as Xe,crt as Ze,dX as Qe,drt as $e,ert as et,frt as tt,gX as nt,gnt as rt,grt as it,hX as at,hrt as ot,jit as st,jnt as ct,jrt as lt,kit as ut,knt as dt,krt as ft,lrt as pt,mX as mt,mrt as ht,nrt as gt,pit as G,prt as _t,qet as vt,qrt as yt,rrt as bt,stt as xt,urt as St,vU as Ct,vX as wt,vnt as Tt,vrt as Et,wnt as Dt,wrt as Ot,x$ as kt,xX as At,xnt as jt,ynt as Mt,znt as Nt}from"./worldTick-CtDralj3.js";import{_ as Pt}from"./festivalArt-DM8tw8u6.js";import{Cn as Ft,Wn as It,wn as Lt}from"./bossBody-DUC70R8y.js";import{t as Rt}from"./labGrass-DlXoDron.js";import{h as zt}from"./gateTelegraph-BD6UJyqJ.js";import{Rt as Bt,m as Vt}from"./effects-XL1YU-0h.js";import{a as Ht,i as Ut,n as Wt,o as Gt,r as Kt,s as qt}from"./egPay-CLup8J2H.js";import{E as Jt,Tt as Yt,dt as Xt,mn as Zt,sn as Qt,tn as $t,z as en}from"./realmTradeLaw-BBTihI0A.js";import{ht as tn,p as nn,vt as rn}from"./gilded-DTkppVWh.js";import{t as an}from"./flatAnimation-2KDv1Rp4.js";import{n as on}from"./rmbFlats-r58zlzPQ.js";import{k as sn,t as cn}from"./enhancedStyle-ZGAt0_qa.js";import{n as ln,r as un}from"./spoilsGlow-ChcGaLZa.js";import{A as dn,B as fn,C as pn,D as mn,E as hn,F as gn,G as _n,H as vn,I as yn,J as bn,K as xn,L as Sn,M as Cn,N as wn,O as Tn,P as En,Q as Dn,R as On,S as kn,T as An,U as jn,V as Mn,W as Nn,X as Pn,Y as Fn,Z as In,_ as Ln,a as Rn,b as zn,d as Bn,g as Vn,h as Hn,i as Un,j as Wn,k as Gn,l as Kn,m as qn,n as Jn,o as Yn,q as Xn,r as Zn,t as Qn,u as $n,v as er,w as tr,x as nr,y as rr,z as ir}from"./handheldTorches-BcKzZkqJ.js";import{t as ar}from"./giftLaw-BEvIWQDQ.js";var K=Object.freeze({px:2,hand:.9,lift:.02,color:I.gold,base:.45,peak:1.1,rise:.3}),or=e=>e.steps.filter(e=>e.kind===`beat`||e.kind===`crumble`),sr=Object.freeze(or(et)),cr=sr.length,lr=10,ur=6;function dr(e=sr,{max:t=cr,slab:n=!1}={}){let r=e.slice(0,t),i=new Float32Array(r.length*(78+(n?ur:0))*lr),a=0,o=(e,t,n,r)=>{for(let[o,s]of[[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]])i[a++]=e[0],i[a++]=e[1],i[a++]=e[2],i[a++]=t[0],i[a++]=t[1],i[a++]=t[2],i[a++]=n,i[a++]=o,i[a++]=s,i[a++]=r};return r.forEach((e,t)=>{let r=ge(e.kind);for(let[e,n]of r)o(e,n,t,0);if(o([0,0,0],[0,0,0],t,1),!n)return;let s=[r[0][0],r[1][0],r[2][0],r[3][0]];for(let e of[0,3,2,0,2,1])i[a++]=s[e][0],i[a++]=s[e][1],i[a++]=s[e][2],i[a++]=0,i[a++]=0,i[a++]=0,i[a++]=t,i[a++]=0,i[a++]=0,i[a++]=2}),i}var fr=(e=cr,t=!1)=>`#version 300 es
precision highp float;
layout(location = 0) in vec3 aA;
layout(location = 1) in vec3 aB;
layout(location = 2) in vec4 aM;   // its ghost, its side (-1, 1), its end (0, 1), whether it is the hand
uniform mat4 uVP;
uniform vec4 uStep[${e}];    // each ghost's top centre (the scene's frame)
uniform vec4 uState[${e}];   // alpha (0: none), the hand's share of a turn (1 at XII), brightness${t?`, its slab's fill`:``}
uniform vec2 uViewport;      // px
uniform float uWidth;        // px
out float vK;
out vec3 vWorld;
const float LIFT = ${K.lift.toFixed(3)}, HAND = ${K.hand.toFixed(3)};
void main() {
  int i = int(aM.x + 0.5);
  vec4 st = uState[i];
  vK = 0.0; vWorld = vec3(0.0);
  if (st.x <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }   // no ghost: outside every clip${t?`
  if (aM.w > 1.5) {   // EG-ZL: its slab's top, lit while a peer stands on it
    if (st.w <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    vWorld = uStep[i].xyz + aA + vec3(0.0, LIFT, 0.0);
    gl_Position = uVP * vec4(vWorld, 1.0);
    vK = st.x * st.z * st.w;
    return;
  }`:``}
  vec3 A = aA, B = aB;
  // the hand: clockwise from XII (+z) as the eye sees it from above (+x on the right through the camera's one mirror)
  if (aM.w > 0.5) { float a = st.y * 6.283185307179586; A = vec3(0.0, LIFT, 0.0); B = vec3(sin(a) * HAND, LIFT, cos(a) * HAND); }
  vec3 wa = uStep[i].xyz + A, wb = uStep[i].xyz + B;
  vec4 ca = uVP * vec4(wa, 1.0), cb = uVP * vec4(wb, 1.0);
  const float E = 0.01;   // an end behind the eye: the segment cut at the near side
  if (ca.w < E && cb.w < E) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  if (ca.w < E) { float k = (E - ca.w) / (cb.w - ca.w); ca = mix(ca, cb, k); wa = mix(wa, wb, k); }
  else if (cb.w < E) { float k = (E - cb.w) / (ca.w - cb.w); cb = mix(cb, ca, k); wb = mix(wb, wa, k); }
  vec2 h = uViewport * 0.5, sa = ca.xy / ca.w * h, sb = cb.xy / cb.w * h, d = sb - sa;
  float L = length(d);
  d = L > 1e-4 ? d / L : vec2(1.0, 0.0);
  vec2 n = vec2(-d.y, d.x);
  bool far = aM.z > 0.5;
  vec4 c = far ? cb : ca;
  c.xy += (n * aM.y + d * (far ? 1.0 : -1.0)) * (uWidth * 0.5) / h * c.w;   // square caps: the corners meet
  gl_Position = c;
  vK = st.x * st.z;
  vWorld = far ? wb : wa;
}`,pr=fr(),mr=(e=!1)=>`#version 300 es
precision highp float;
in float vK;
in vec3 vWorld;
uniform vec3 uColor;
uniform float uSteps;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;${e?`
uniform vec3 uFogFloor;   // floor, within, ease (m)`:``}
out vec4 o;
${Rt}${t}${n}
void main() {
  if (vK <= 0.0) discard;${e?`
  float kept = uFogFloor.x * (1.0 - smoothstep(uFogFloor.y, uFogFloor.y + uFogFloor.z, distance(vWorld, uCamPos)));
  o = vec4(sdPixel(uColor * vK, floor(gl_FragCoord.xy), uSteps) * max(fogFactorAt(vWorld), kept), 1.0);`:`
  o = vec4(sdPixel(uColor * vK, floor(gl_FragCoord.xy), uSteps) * fogFactorAt(vWorld), 1.0);`}
}`,hr=mr(),gr=({max:e=cr,slab:t=!1,fogFloor:n=null}={})=>[[e===cr&&!t?pr:fr(e,t),n?mr(!0):hr]],_r=class{constructor(e,t=sr,{max:n=cr,slab:r=!1,fogFloor:i=null}={}){this.gl=e,this.n=n,this.fogFloor=i;let[[a,o]]=gr({max:n,slab:r,fogFloor:i});this.program=c(e,a,o,`sd steps ghosts`),this.u={};for(let t of[`uVP`,`uStep`,`uState`,`uViewport`,`uWidth`,`uColor`,`uSteps`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`,`uFogFloor`])this.u[t]=e.getUniformLocation(this.program,t);this.slab=r;let s=dr(t,{max:n,slab:r});this.count=s.length/lr,this.vao=e.createVertexArray(),e.bindVertexArray(this.vao),this.vbo=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.vbo),e.bufferData(e.ARRAY_BUFFER,s,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,3,e.FLOAT,!1,40,0),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,3,e.FLOAT,!1,40,12),e.enableVertexAttribArray(2),e.vertexAttribPointer(2,4,e.FLOAT,!1,40,24),e.bindVertexArray(null),this._vp=new Float32Array(16),this._viewport=new Float32Array(2),this.drawn=!1}draw(e,t,n,r,i=null,a=10,o=0,s=0,c=K.color){this.drawn=!1;let l=!1;for(let e=0;e<this.n;e++)if(r[e*4]>0){l=!0;break}if(!l)return!1;let u=this.gl,d=this.u,f=this._vp;for(let n=0;n<4;n++)for(let r=0;r<4;r++)f[n*4+r]=e[r]*t[n*4]+e[4+r]*t[n*4+1]+e[8+r]*t[n*4+2]+e[12+r]*t[n*4+3];let p=s||u.drawingBufferHeight;return this._viewport[0]=o||u.drawingBufferWidth,this._viewport[1]=p,u.useProgram(this.program),u.uniformMatrix4fv(d.uVP,!1,f),u.uniform4fv(d.uStep,n),u.uniform4fv(d.uState,r),u.uniform2fv(d.uViewport,this._viewport),u.uniform1f(d.uWidth,K.px*zt(p)),u.uniform3f(d.uColor,c[0],c[1],c[2]),u.uniform1f(d.uSteps,a),u.uniform1i(d.uFogMode,i?i.mode:0),u.uniform1f(d.uFogDensity,i?.density??0),u.uniform2fv(d.uFogRange,i?.range??vr),u.uniform3fv(d.uCamPos,i?.camPos??yr),this.fogFloor&&u.uniform3f(d.uFogFloor,this.fogFloor.floor,this.fogFloor.within,this.fogFloor.ease),u.bindVertexArray(this.vao),u.enable(u.DEPTH_TEST),u.depthMask(!1),u.disable(u.CULL_FACE),u.enable(u.BLEND),u.blendFunc(u.ONE,u.ONE),u.drawArrays(u.TRIANGLES,0,this.count),u.bindVertexArray(null),u.depthMask(!0),u.disable(u.BLEND),u.enable(u.CULL_FACE),this.drawn=!0,!0}ghosts(e){let t=this.gl,n=dr(e,{max:this.n,slab:this.slab});this.count=n.length/lr,t.bindBuffer(t.ARRAY_BUFFER,this.vbo),t.bufferData(t.ARRAY_BUFFER,n,t.STATIC_DRAW),t.bindBuffer(t.ARRAY_BUFFER,null)}destroy(){let e=this.gl;e.deleteBuffer(this.vbo),e.deleteVertexArray(this.vao),e.deleteProgram(this.program)}},vr=new Float32Array([0,1]),yr=new Float32Array(3),br=e=>(e%600+600)%600;function xr({perf:e,wall:t,slackMs:n=1e3}){let r=null;return()=>{let i=e(),a=t();return(r===null||Math.abs(r+i-a)>n)&&(r=a-i),(r+i)/1e3}}var q=Object.freeze({az:.2,foot:-.02,top:.36,w:.05}),Sr=Object.freeze([Object.freeze({az:-1.25,foot:-.01,top:.14,w:.022}),Object.freeze({az:1.55,foot:-.01,top:.11,w:.018}),Object.freeze({az:2.55,foot:-.01,top:.17,w:.026}),Object.freeze({az:-2.35,foot:-.01,top:.095,w:.016})]),Cr=.78,wr=2*Math.PI,Tr=.42,Er=e=>(e/600*2*Math.PI).toFixed(6),Dr=Object.freeze([Object.freeze({base:.012,rise:.05,freq:5,sharp:1.6,haze:.62}),Object.freeze({base:-.004,rise:.07,freq:8,sharp:2.2,haze:.38}),Object.freeze({base:-.02,rise:.11,freq:13,sharp:3,haze:.14})]),Or=Object.freeze([260,450]),kr=Object.freeze([60,110]),Ar=Object.freeze([90,150]),jr=Object.freeze([10,16]),Mr=Object.freeze([27,95]),Nr=1.4;function Pr(e){let t=br(e)/600*2*2*Math.PI;return[Math.cos(t)*Nr,Math.sin(t)*Nr]}var Fr=7.5;600/Fr;var Ir=.55,Lr=Object.freeze([350,2600]),Rr=Object.freeze({sky:Object.freeze([.34,.1,.07]),equator:Object.freeze([.3,.1,.06]),ground:Object.freeze([.72,.3,.1])}),zr=Object.freeze({scale:.55,dir:Object.freeze((()=>{let e=.55,t=q.az;return[Math.sin(t)*Math.cos(e),Math.sin(e),-Math.cos(t)*Math.cos(e)]})()),color:Object.freeze([1,.46,.22])}),Br=Object.freeze({sky:.62,equator:.3,key:1.25,color:Object.freeze([1,.8,.64])});function Vr(e=null){let t=Math.max(0,Math.min(1,Number(e?.strength)||0)),n=(e,n)=>e.map((e,r)=>e+t*n*Br.color[r]),r={sky:n(Rr.sky,Br.sky),equator:n(Rr.equator,Br.equator),ground:[...Rr.ground]};if(!(t>0)||!Number.isFinite(e.az)||!Number.isFinite(e.elev))return{tri:r,key:{scale:zr.scale,dir:[...zr.dir],color:[...zr.color]}};let i=t*Br.key/(t*Br.key+zr.scale),a=[Math.sin(e.az)*Math.cos(e.elev),Math.sin(e.elev),-Math.cos(e.az)*Math.cos(e.elev)],o=zr.dir.map((e,t)=>e+(a[t]-e)*i),s=Math.hypot(o[0],o[1],o[2]);return{tri:r,key:{scale:zr.scale+t*Br.key,dir:s>1e-6?o.map(e=>e/s):a,color:zr.color.map((e,t)=>e+(Br.color[t]-e)*i)}}}var Hr=e=>{let t=Math.imul((e|0)^2654435769,2246822507);return t^=t>>>13,t=Math.imul(t,3266489909),t^=t>>>16,(t>>>0)/4294967296};function Ur(e){let t=(Math.floor(e)%80+80)%80;return Hr(t*3+1)<.45?null:{slot:t,at:t*Fr+Hr(t*3+2)*6.95,az:(Hr(t*3+3)*2-1)*Math.PI,elev:.25+Hr(t*7+5)*.5,dist:Lr[0]+Hr(t*11+7)*(Lr[1]-Lr[0])}}function Wr(e){let t=br(e),n=Ur(t/Fr);if(!n)return null;let r=(t-n.at)/Ir;if(r<0||r>=1)return null;let i=r<.18?1:r<.3?.25:r<.46?.8:(1-r)*.9;return{strength:Math.max(0,Math.min(1,i)),az:n.az,elev:n.elev,slot:n.slot}}var Gr=`#version 300 es
precision highp float;
`,Kr=`float dhash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float dnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(dhash(i), dhash(i + vec2(1.0, 0.0)), u.x), mix(dhash(i + vec2(0.0, 1.0)), dhash(i + vec2(1.0, 1.0)), u.x), u.y);
}
const mat2 DROT = mat2(0.8, -0.6, 0.6, 0.8);
float dfbm(vec2 p, int oct) { float v = 0.0, a = 0.5; for (int k = 0; k < 6; k++) { if (k >= oct) break; v += a * dnoise(p); p = DROT * p * 2.03 + 11.7; a *= 0.5; } return v; }
`,qr=`vec3 deadHorizon(vec3 d) {
  float e = asin(clamp(d.y, -1.0, 1.0));
  vec3 glow = vec3(0.86, 0.3, 0.075) * uGain;
  float band = exp(-abs(e) * 9.0);
  vec3 c = mix(uHaze, glow, 0.55 * band);
  // far below the eye the glow gives way to the haze over the sea
  return mix(c, uHaze * 1.1, smoothstep(0.02, 0.35, -e));
}
`,Jr=Gr+`layout(location = 0) in vec2 aPos;
uniform vec3 uRight, uUp, uFwd;
uniform vec4 uProj;   // proj[0], proj[5], proj[8], proj[9] - the lens, and its offset if it has one
out vec3 vRay;
void main() {
  vRay = uRight * ((aPos.x + uProj.z) / uProj.x) + uUp * ((aPos.y + uProj.w) / uProj.y) + uFwd;
  gl_Position = vec4(aPos, 1.0, 1.0); }`,Yr=(e,t)=>`float ${e}(float az, float e) {
  return tower(az, e, ${t.az.toFixed(4)}, ${t.foot.toFixed(4)}, ${t.top.toFixed(4)}, ${t.w.toFixed(4)});
}
`,Xr=Gr+`in vec3 vRay;
uniform float uTime;     // deadClock's seconds
uniform vec3 uHaze;      // the frame's fog colour: the air everything far fades into
uniform float uGain;     // the court's light against its own at full (the lane scales a dungeon's fog)
uniform vec4 uFlash;     // lightning: its azimuth, its elevation, its strength, -
out vec4 o;
const float PI = 3.141592653589793;
const float TAU = 6.283185307179586;
${Kr}
${qr}
float adiff(float a, float b) { float d = a - b; return d - TAU * floor((d + PI) / TAU); }
// a ridge's height round the horizon - the noise read round a circle, so -PI and PI meet with no seam
float ridge(float az, float freq, float seed, float sharp) {
  vec2 c = vec2(cos(az), sin(az)) * freq + seed;
  float n = dfbm(c, 4);
  float r = 1.0 - abs(2.0 * n - 1.0);
  return pow(r, sharp);
}
// inside a half-width, softened over the pixel's own width (no stair on a silhouette)
float inside(float x, float hw, float aa) { return 1.0 - smoothstep(hw - aa, hw + aa, x); }
// a Daedric tower on the sky: a spire narrowing to its crown, two horns out and up from its waist, a crown of claws
float tower(float az, float e, float at, float foot, float top, float w) {
  float x = adiff(az, at) * cos(e);
  float H = top - foot;
  float h = (e - foot) / H;
  if (h < 0.0 || h > 1.12 || abs(x) > w * 3.0) return 0.0;
  float aa = max(fwidth(x), 1e-5);
  float body = w * pow(max(1.0 - h, 0.0), 1.35) * (1.0 + 0.25 * sin(h * 23.0));
  float m = inside(abs(x), body, aa);
  // the horns: from the waist out and up, curling in at their tips
  if (h > 0.42 && h < 0.78) {
    float t = (h - 0.42) / 0.36;
    float cx = w * (0.35 + 1.9 * sin(t * 1.9));
    float th = w * 0.32 * (1.0 - t);
    m = max(m, inside(abs(abs(x) - cx), th, aa));
  }
  // the crown: short claws round the spire's top
  float ch = (h - 0.86) / 0.26;
  if (ch > 0.0 && ch < 1.0) {
    float claws = abs(sin(x / w * 7.5)) * (1.0 - ch * 0.6);
    m = max(m, inside(abs(x), w * 0.55, aa) * (1.0 - smoothstep(claws - 0.05, claws + 0.05, ch)));
  }
  return m;
}
${Yr(`sigil`,q)}${Sr.map((e,t)=>Yr(`lesser${t}`,e)).join(``)}
void main() {
  vec3 d = normalize(vRay);
  float e = asin(clamp(d.y, -1.0, 1.0));
  float az = atan(d.x, -d.z);
  float t = uTime;

  // ── the air: black-red at the top, the fire's glow at the horizon
  vec3 zenith = vec3(0.075, 0.01, 0.008) * uGain;
  vec3 mid = vec3(0.3, 0.045, 0.022) * uGain;
  vec3 col = mix(mid, zenith, smoothstep(0.08, 1.2, e));
  col = mix(col, deadHorizon(d), 1.0 - smoothstep(0.0, 0.22, e));   // AUDIT SD III (V14): edges rising - reversed ones are undefined in GLSL

  // ── the clouds: a deck over the court, read where the ray meets it, turned into the vortex
  float up = max(d.y, 0.0);
  vec3 V = vec3(sin(${q.az.toFixed(4)}) * cos(${Cr.toFixed(4)}), sin(${Cr.toFixed(4)}), -cos(${q.az.toFixed(4)}) * cos(${Cr.toFixed(4)}));
  vec2 p = d.xz / (up + 0.09) * 0.55;
  vec2 pv = V.xz / (V.y + 0.09) * 0.55;
  vec2 rel = p - pv;
  float r = length(rel);
  // THE DECK: domain-warped, drifting once round a closed loop a period
  float loop = t * ${Er(1)};
  vec2 drift = vec2(cos(loop), sin(loop)) * 5.0;
  vec2 warp = vec2(dfbm(p * 0.55 + drift * 0.35 + 3.1, 3), dfbm(p * 0.55 - drift * 0.3 + 7.7, 3));
  float n = dfbm(p * 1.05 + warp * 1.5 + drift, 5);
  n += (dfbm(p * 4.2 + warp * 2.2 + drift * 1.3, 3) - 0.5) * 0.2;   // the smoke's own grain over the masses
  // THE VORTEX: a spiral that turns WHOLE (no shear piles up as the clock runs) and pours inward - two layers read at
  // a scale that doubles over each cycle, half a cycle apart, each faded out as it wraps (the endless-zoom law)
  float sw = exp(-r * 0.85);
  float spin = t * ${Er(12)};
  vec2 vr = rel;
  if (sw > 0.02) {
    float ang = spin + 2.4 / (r + 0.28);
    vr = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * rel;
    float ph = fract(t * ${(75/600).toFixed(6)});
    float s1 = exp2(ph), s2 = exp2(fract(ph + 0.5));
    float k1 = 1.0 - abs(2.0 * ph - 1.0);
    float v1 = dfbm(vr * 1.6 * s1 + 2.3, 4), v2 = dfbm(vr * 1.6 * s2 + 9.1, 4);
    float nv = mix(v2, v1, k1);
    n = mix(n, nv, sw);
  }
  float cover = smoothstep(0.36, 0.64, n);
  float rim = smoothstep(0.3, 0.44, n) * (1.0 - smoothstep(0.44, 0.62, n));
  // lit from below: by the fire at the horizon, by the vortex's eye, by the lightning
  float eye = exp(-r * 3.2);
  float fromBelow = 0.35 + 0.65 * exp(-e * 5.0);
  vec3 cloudDark = vec3(0.06, 0.011, 0.009) * uGain;
  vec3 cloudLit = vec3(0.95, 0.36, 0.085) * uGain;
  float lit = clamp(rim * 1.05 * fromBelow + eye * 1.1 + (1.0 - cover) * 0.12 * fromBelow, 0.0, 1.5);
  vec3 cloud = mix(cloudDark, cloudLit, min(lit, 1.0)) + cloudLit * max(lit - 1.0, 0.0);
  if (uFlash.z > 0.0) {
    vec3 F = vec3(sin(uFlash.x) * cos(uFlash.y), sin(uFlash.y), -cos(uFlash.x) * cos(uFlash.y));
    float near = pow(max(dot(d, F), 0.0), 18.0);
    cloud += vec3(1.0, 0.82, 0.7) * uGain * uFlash.z * near * (0.35 + 0.9 * n);
    col += vec3(0.5, 0.22, 0.12) * uGain * uFlash.z * near * 0.3;
  }
  float deck = smoothstep(0.015, 0.2, e);
  col = mix(col, cloud, cover * deck * 0.92);
  // the eye itself: a furnace in the middle of the turning
  col += vec3(1.0, 0.62, 0.26) * uGain * pow(eye, 3.0) * 1.3 * deck;
  // its arms: the brighter streaks that wind into it
  float arms = sin(atan(vr.y, vr.x) * 3.0 + 6.0 / (r + 0.4));
  col += vec3(0.9, 0.3, 0.06) * uGain * smoothstep(0.55, 1.0, arms) * exp(-r * 1.4) * 0.35 * deck;

  // ── the beam: from the great tower's crown up into the eye, bands of fire climbing it
  {
    float x = adiff(az, ${q.az.toFixed(4)}) * cos(e);
    float wb = 0.0045 + 0.004 * max(e - ${q.top.toFixed(4)}, 0.0);
    float along = smoothstep(${(q.top+.01).toFixed(4)}, ${(q.top+.05).toFixed(4)}, e) * (1.0 - smoothstep(${.7000000000000001.toFixed(4)}, ${.8.toFixed(4)}, e));
    float core = exp(-pow(x / wb, 2.0));
    float halo = exp(-abs(x) / (wb * 6.0));
    float bands = 0.75 + 0.25 * sin(e * 140.0 - t * ${Er(300)});
    col += (vec3(1.0, 0.62, 0.3) * core * bands + vec3(0.9, 0.25, 0.05) * halo * 0.35) * along * uGain;
  }

  // ── the horizon's ranges, far to near, and the towers stood among them (none above RIDGES_TOP - AUDIT WB D9)
  if (e < ${Tr.toFixed(4)}) {
  ${Dr.map((e,t)=>`{
    float hgt = ${e.base.toFixed(4)} + ${e.rise.toFixed(4)} * ridge(az, ${e.freq.toFixed(2)}, ${(t*17.3+4.1).toFixed(2)}, ${e.sharp.toFixed(2)});
    float aa = fwidth(e) * 1.5;
    float m = 1.0 - smoothstep(hgt - aa, hgt + aa, e);
    ${t===0?`m = max(m, lesser0(az, e)); m = max(m, lesser3(az, e));`:``}${t===1?`m = max(m, lesser1(az, e)); m = max(m, lesser2(az, e));`:``}${t===2?`m = max(m, sigil(az, e));`:``}
    vec3 rock = vec3(0.028, 0.006, 0.005) * uGain;
    float crest = smoothstep(hgt - 0.012, hgt, e) * (1.0 - smoothstep(hgt, hgt + 0.002, e));   // the ridge's own crest, never a tower's face
    float foot = exp(-max(e + 0.02, 0.0) * 40.0);
    vec3 land = rock + vec3(0.55, 0.14, 0.03) * uGain * (crest * 0.35 + foot * 0.8);
    ${t===2?`{
      // falls of fire down the near range: a thread at a few high places, widening as it falls, pouring (its grain
      // slides down with the clock) into a glow at the foot
      float cell = az * 22.0;
      float id = floor(cell);
      float on = step(0.82, dhash(vec2(id, 7.0)));
      float lip = hgt - 0.012, sole = ${Dr[2].base.toFixed(4)} + 0.004;   // from under the crest to the range's foot
      float drop = clamp((lip - e) / max(lip - sole, 0.01), 0.0, 1.0);
      float cx = 0.3 + 0.4 * dhash(vec2(id, 3.0)) + 0.012 * sin(e * 140.0 + id);
      float hw = 0.015 + 0.04 * drop;                                  // in cells: a thread that spreads as it falls
      float thread = 1.0 - smoothstep(hw * 0.5, hw, abs(fract(cell) - cx));
      float fph = fract(t * ${(180/600).toFixed(6)});
      float fk = 1.0 - abs(2.0 * fph - 1.0);
      float fg = mix(dnoise(vec2(id * 3.1 + 41.0, e * 260.0 + fract(fph + 0.5) * ${wr.toFixed(6)})), dnoise(vec2(id * 3.1, e * 260.0 + fph * ${wr.toFixed(6)})), fk);
      float pour = 0.55 + 0.45 * fg;
      float span = step(e, lip) * step(sole, e) * smoothstep(0.0, 0.12, drop);
      float pool = exp(-max(e - sole, 0.0) * 160.0) * (1.0 - smoothstep(0.0, 0.35, abs(fract(cell) - cx))) * step(sole - 0.004, e);
      land += vec3(1.0, 0.45, 0.1) * uGain * on * (thread * pour * span * (0.45 + 0.55 * drop) + pool * 0.6);
    }`:``}
    land = mix(land, deadHorizon(d), ${e.haze.toFixed(3)});
    col = mix(col, land, m);
  }`).join(`
  `)}
  }
  // the great tower's heart: a thread of fire up its spine, pulsing
  {
    float x = adiff(az, ${q.az.toFixed(4)}) * cos(e);
    float h = (e - ${q.foot.toFixed(4)}) / ${(q.top-q.foot).toFixed(4)};
    float spine = exp(-pow(x / 0.0018, 2.0)) * step(0.08, h) * step(h, 0.95) * sigil(az, e);
    col += vec3(1.0, 0.5, 0.15) * uGain * spine * (0.55 + 0.45 * sin(h * 30.0 - t * ${Er(240)}));
  }
  o = vec4(col, 1.0);
}`,Zr=Gr+`layout(location = 0) in vec2 aXZ;   // metres from the court's centre
uniform mat4 uVP;
uniform vec3 uCentre;   // the court's centre on the sea's plane (its y the sea's)
out vec3 vWorld;
out vec2 vLocal;
void main() {
  vec3 p = uCentre + vec3(aXZ.x, 0.0, aXZ.y);
  vWorld = p;
  vLocal = aXZ;
  gl_Position = uVP * vec4(p, 1.0);
}`,Qr=Gr+`in vec3 vWorld;
in vec2 vLocal;
uniform float uTime;
uniform vec3 uHaze;
uniform float uGain;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
out vec4 o;
const float TAU = 6.283185307179586;
${Kr}
${qr}
${Rt}
void main() {
  vec2 uv = vLocal;
  float loop = uTime * ${Er(2)};
  vec2 drift = vec2(cos(loop), sin(loop)) * 6.0;
  vec2 warp = vec2(dfbm(uv * 0.018 + drift * 0.2 + 5.0, 3), dfbm(uv * 0.018 - drift * 0.2 - 3.0, 3));
  float n = dfbm(uv * 0.045 + warp * 2.4 + drift * 0.35, 4);
  // crust plates over molten channels, and fine cracks glowing in the plates
  float crust = smoothstep(0.445, 0.49, n);
  float cr = 1.0 - abs(2.0 * dfbm(uv * 0.22 + warp * 3.0, 3) - 1.0);
  float crack = smoothstep(0.9, 0.985, cr) * crust;
  float core = 1.0 - smoothstep(0.21, 0.33, n);                      // the hottest of the channels, far from any plate
  float edge = 1.0 - smoothstep(0.0, 0.035, abs(n - 0.462));  // where the melt meets a plate it burns brightest
  float pulse = 0.86 + 0.14 * sin(uTime * ${Er(60)} + n * 11.0);
  vec3 molten = mix(vec3(0.8, 0.17, 0.025), vec3(1.0, 0.7, 0.26), core) * pulse;
  vec3 plate = vec3(0.05, 0.01, 0.008) + vec3(0.12, 0.02, 0.005) * (1.0 - smoothstep(0.49, 0.6, n));   // a plate's own edge still warm
  vec3 col = mix(molten, plate, crust) + vec3(1.0, 0.5, 0.12) * edge * 0.55 + vec3(1.0, 0.38, 0.06) * crack * 0.9;
  col *= uGain;
  // the frame's own fog, then the rim become the horizon itself
  col = mix(uHaze, col, fogFactorAt(vWorld));
  float rimT = smoothstep(${Or[0].toFixed(1)}, ${Or[1].toFixed(1)}, length(vLocal));
  col = mix(col, deadHorizon(normalize(vWorld - uCamPos)), rimT);
  o = vec4(col, 1.0);
}`;function $r(e=36,t=96,n=460){let r=[],i=t=>n*(t/e)**1.6;for(let n=0;n<e;n++){let e=i(n),a=i(n+1);for(let i=0;i<t;i++){let o=i/t*Math.PI*2,s=(i+1)/t*Math.PI*2,c=[Math.cos(o)*e,Math.sin(o)*e],l=[Math.cos(s)*e,Math.sin(s)*e],u=[Math.cos(o)*a,Math.sin(o)*a],d=[Math.cos(s)*a,Math.sin(s)*a];r.push(...c,...d,...u),n>0&&r.push(...c,...l,...d)}}return new Float32Array(r)}function ei(e=932837,t=6){let n=e>>>0,r=()=>(n=Math.imul(n,1664525)+1013904223>>>0,n/4294967296),i=[];for(let e=0;e<520;e++)i.push(0,r(),r(),r());for(let e=0;e<16*t;e++)i.push(1,(Math.floor(e/16)+.5)/t,r(),r());for(let e=0;e<280;e++)i.push(2,r(),r(),r());return new Float32Array(i)}var ti=Gr+`layout(location = 0) in vec4 aSeed;   // kind, three draws in [0, 1)
uniform mat4 uVP;
uniform vec3 uCentre;      // the court's centre on its floor, in the dungeon's frame
uniform float uTime;       // deadClock's seconds
uniform float uPxPerM;     // pixels a metre at one metre off (the viewport's height over the lens)
uniform vec3 uBraziers[6];   // the fire beds, the court's frame
uniform int uBrazierCount;
uniform vec2 uWind;        // the air's drift, metres a second (turning once round a period - deadlandsWind)
out float vHeat;
out float vAlpha;
out vec3 vWorld;
const float PERIOD = ${600 .toFixed(1)};
const float TAU = 6.283185307179586;
void main() {
  float a = aSeed.y, b = aSeed.z, c = aSeed.w;
  vec3 p; float size;
  if (aSeed.x < 0.5) {
    // an ember off the sea: from past the court's edge, rising and wandering, cooling as it goes
    float life = PERIOD / floor(${kr[0].toFixed(1)} + a * ${(kr[1]-kr[0]).toFixed(1)});
    float age = mod(uTime + b * life, life), u = age / life;
    float ang = c * TAU, rad = ${Mr[0].toFixed(1)} + pow(fract(a * 7.31 + b * 3.7), 0.8) * ${(Mr[1]-Mr[0]).toFixed(1)};
    float rise = 3.0 + c * 4.0;
    vec2 wander = vec2(sin(age * 1.3 + a * 20.0), cos(age * 1.1 + b * 20.0)) * (0.6 + age * 0.35) + uWind * age;
    p = vec3(cos(ang) * rad + wander.x, ${(-36).toFixed(1)} + 1.0 + age * rise, sin(ang) * rad + wander.y);
    size = 0.35 + 0.4 * b;
    vHeat = 1.0 - u;
    vAlpha = smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.65, 1.0, u));
  } else if (aSeed.x < 1.5) {
    // an ember off a brazier: up out of its fire bed, a short life
    int bi = int(floor(a * ${6 .toFixed(1)}));
    float live = bi < uBrazierCount ? 1.0 : 0.0;
    vec3 bed = uBraziers[min(bi, 5)];
    float life = PERIOD / floor(${Ar[0].toFixed(1)} + b * ${(Ar[1]-Ar[0]).toFixed(1)});
    float age = mod(uTime + c * life, life), u = age / life;
    vec2 wander = vec2(sin(age * 2.1 + b * 30.0), cos(age * 1.7 + c * 30.0)) * (0.15 + age * 0.3) + uWind * age * 0.6;
    p = bed + vec3(wander.x, 1.2 + age * (1.6 + b * 1.6), wander.y);
    size = 0.14 + 0.14 * c;
    vHeat = 1.0 - u * 0.8;
    vAlpha = live * smoothstep(0.0, 0.1, u) * (1.0 - smoothstep(0.6, 1.0, u));
  } else {
    // ash: drifting down over the court from far above, swaying, to the sea below
    float life = PERIOD / floor(${jr[0].toFixed(1)} + a * ${(jr[1]-jr[0]).toFixed(1)});
    float age = mod(uTime + b * life, life), u = age / life;
    float ang = c * TAU, rad = sqrt(fract(a * 13.7 + c)) * ${60 .toFixed(1)};
    vec2 sway = vec2(sin(age * 0.7 + a * 9.0), cos(age * 0.5 + b * 9.0)) * 2.5 + uWind * (age - life * 0.5) * 0.5;
    p = vec3(cos(ang) * rad + sway.x, ${45 .toFixed(1)} - u * ${81 .toFixed(1)}, sin(ang) * rad + sway.y);
    size = 0.1 + 0.1 * b;
    vHeat = 0.0;
    vAlpha = smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.9, 1.0, u));
  }
  vWorld = uCentre + p;
  vec4 cp = uVP * vec4(vWorld, 1.0);
  gl_Position = cp;
  gl_PointSize = clamp(size * uPxPerM / max(cp.w, 0.1), 1.0, 40.0);
}`,ni=Gr+`in float vHeat;
in float vAlpha;
in vec3 vWorld;
uniform int uAsh;          // 0 the embers (added), 1 the ash (laid over)
uniform float uGain;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
out vec4 o;
${Rt}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d = dot(q, q);
  if (d > 1.0 || vAlpha <= 0.001) discard;
  float f = fogFactorAt(vWorld);
  if (uAsh == 1) {
    float k = (1.0 - d) * 0.55 * vAlpha * f;
    o = vec4(vec3(0.075, 0.06, 0.055) * uGain * k, k);   // premultiplied: a dark flake, the fog thinning it
    return;
  }
  float core = exp(-d * 5.0), halo = exp(-d * 1.6) * 0.35;
  vec3 hot = mix(vec3(0.9, 0.22, 0.04), vec3(1.0, 0.86, 0.5), vHeat * vHeat);
  o = vec4(hot * (core * 1.4 + halo) * vAlpha * f * uGain, 1.0);
}`;function ri(e,t){return{right:[e[0],e[4],e[8]],up:[e[1],e[5],e[9]],fwd:[-e[2],-e[6],-e[10]],lens:[t[0],t[5],t[8],t[9]]}}function ii(e,t){let n=t?.[0]??0,r=e?.[0]??0;return n>0&&r>0?Math.min(1.5,r/n):1}function ai(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}var oi=class{constructor(e){this.gl=e,this.sky=c(e,Jr,Xr),this.sea=c(e,Zr,Qr),this.us={};for(let t of[`uRight`,`uUp`,`uFwd`,`uProj`,`uTime`,`uHaze`,`uGain`,`uFlash`])this.us[t]=e.getUniformLocation(this.sky,t);this.ue={};for(let t of[`uVP`,`uCentre`,`uTime`,`uHaze`,`uGain`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`])this.ue[t]=e.getUniformLocation(this.sea,t);this.skyVao=e.createVertexArray(),e.bindVertexArray(this.skyVao),this.skyVbo=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.skyVbo),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0);let t=$r();this.seaCount=t.length/2,this.seaVao=e.createVertexArray(),e.bindVertexArray(this.seaVao),this.seaVbo=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.seaVbo),e.bufferData(e.ARRAY_BUFFER,t,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),e.bindVertexArray(null),this.life=c(e,ti,ni),this.ul={};for(let t of[`uVP`,`uCentre`,`uTime`,`uPxPerM`,`uBraziers`,`uBrazierCount`,`uWind`,`uAsh`,`uGain`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`])this.ul[t]=e.getUniformLocation(this.life,t);let n=ei();this.emberCount=616,this.ashCount=280,this.lifeVao=e.createVertexArray(),e.bindVertexArray(this.lifeVao),this.lifeVbo=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.lifeVbo),e.bufferData(e.ARRAY_BUFFER,n,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,4,e.FLOAT,!1,16,0),e.bindVertexArray(null),this._vp=new Float32Array(16),this._beds=new Float32Array(18),this.drawn=[],this.lifeDrawn=[]}drawLife(e,t,n,r,i=null,a=1,o=[],s=0){let c=this.gl;if(this.lifeDrawn=[],!Array.isArray(n)||n.length!==3||!n.every(Number.isFinite))return!1;let l=this.ul;c.useProgram(this.life),ai(this._vp,e,t),c.uniformMatrix4fv(l.uVP,!1,this._vp),c.uniform3fv(l.uCentre,n),c.uniform1f(l.uTime,br(r)),c.uniform2fv(l.uWind,Pr(r)),c.uniform1f(l.uPxPerM,Math.max(1,s||c.drawingBufferHeight||720)*e[5]/2);let u=(Array.isArray(o)?o:[]).filter(e=>Array.isArray(e)&&e.length===3&&e.every(Number.isFinite)).slice(0,6);return this._beds.fill(0),u.forEach((e,t)=>this._beds.set(e,t*3)),c.uniform3fv(l.uBraziers,this._beds),c.uniform1i(l.uBrazierCount,u.length),c.uniform1f(l.uGain,a),c.uniform1i(l.uFogMode,i?i.mode:0),c.uniform1f(l.uFogDensity,i?.density??0),c.uniform2fv(l.uFogRange,i?.range??[0,1]),c.uniform3fv(l.uCamPos,i?.camPos??[0,0,0]),c.bindVertexArray(this.lifeVao),c.enable(c.DEPTH_TEST),c.depthMask(!1),c.enable(c.BLEND),c.blendFunc(c.ONE,c.ONE_MINUS_SRC_ALPHA),c.uniform1i(l.uAsh,1),c.drawArrays(c.POINTS,this.emberCount,this.ashCount),this.lifeDrawn.push(`ash`),c.blendFunc(c.ONE,c.ONE),c.uniform1i(l.uAsh,0),c.drawArrays(c.POINTS,0,this.emberCount),this.lifeDrawn.push(`embers`),c.bindVertexArray(null),c.depthMask(!0),c.disable(c.BLEND),!0}draw(e,t,n,r,i=null,a=1){let o=this.gl,s=br(r),c=i?.color??[.32,.05,.02],l=ri(t,e),u=Wr(s);if(this.drawn=[],o.disable(o.BLEND),o.disable(o.CULL_FACE),Array.isArray(n)&&n.length===3&&n.every(Number.isFinite)){o.enable(o.DEPTH_TEST),o.depthMask(!0),o.useProgram(this.sea);let r=this.ue;ai(this._vp,e,t),o.uniformMatrix4fv(r.uVP,!1,this._vp),o.uniform3fv(r.uCentre,n),o.uniform1f(r.uTime,s),o.uniform3fv(r.uHaze,c),o.uniform1f(r.uGain,a),o.uniform1i(r.uFogMode,i?i.mode:0),o.uniform1f(r.uFogDensity,i?.density??0),o.uniform2fv(r.uFogRange,i?.range??[0,1]),o.uniform3fv(r.uCamPos,i?.camPos??[0,0,0]),o.bindVertexArray(this.seaVao),o.drawArrays(o.TRIANGLES,0,this.seaCount),this.drawn.push(`sea`)}o.useProgram(this.sky);let d=this.us;return o.uniform3fv(d.uRight,l.right),o.uniform3fv(d.uUp,l.up),o.uniform3fv(d.uFwd,l.fwd),o.uniform4fv(d.uProj,l.lens),o.uniform1f(d.uTime,s),o.uniform3fv(d.uHaze,c),o.uniform1f(d.uGain,a),o.uniform4f(d.uFlash,u?u.az:0,u?u.elev:0,u?u.strength:0,0),o.depthMask(!1),o.enable(o.DEPTH_TEST),o.depthFunc(o.LEQUAL),o.bindVertexArray(this.skyVao),o.drawArrays(o.TRIANGLES,0,3),this.drawn.push(`sky`),o.depthFunc(o.LESS),o.depthMask(!0),o.bindVertexArray(null),o.enable(o.CULL_FACE),!0}},si=e=>(e%720+720)%720,ci=Object.freeze({az:0,elev:.2,r:.34,hourTurns:1,minuteTurns:12}),li=Object.freeze([Object.freeze({name:`daggerfall`,az:2.2,halfW:.42,depth:.32,turns:1}),Object.freeze({name:`sentinel`,az:-2.1,halfW:.38,depth:.26,turns:-1}),Object.freeze({name:`wayrest`,az:3.05,halfW:.5,depth:.22,turns:2}),Object.freeze({name:`orsinium`,az:1.05,halfW:.36,depth:.24,turns:-1}),Object.freeze({name:`underking`,az:-1,halfW:.22,depth:.3,turns:1}),Object.freeze({name:`blades`,az:-3,halfW:.34,depth:.28,turns:-2})]),ui=.035,di=ci.elev+ci.r*1.035+.05+Math.max(...li.map(e=>e.depth)),fi=Object.freeze({low:.62,high:1.3,turns:3}),pi=Object.freeze({from:.6,full:1.3}),mi=Object.freeze({lane:10,classic:8}),hi=Object.freeze({minutes:.915,numerals:.74,cell:.03,signs:.43,sign:.3}),gi=Object.freeze({none:0,fight:1,reset:2,break:3,end:4,collapse:5}),_i=`#version 300 es
precision highp float;
`,vi=_i+`layout(location = 0) in vec2 aPos;
uniform vec3 uRight, uUp, uFwd;
uniform vec4 uProj;
out vec3 vRay;
void main() {
  vRay = uRight * ((aPos.x + uProj.z) / uProj.x) + uUp * ((aPos.y + uProj.w) / uProj.y) + uFwd;
  gl_Position = vec4(aPos, 1.0, 1.0); }`,J=e=>e.toFixed(4),yi=e=>e.toFixed(6),bi=Object.freeze((()=>{let{az:e,elev:t}=ci;return{centre:Object.freeze([Math.cos(t)*Math.sin(e),Math.sin(t),Math.cos(t)*Math.cos(e)]),right:Object.freeze([Math.cos(e),0,-Math.sin(e)]),up:Object.freeze([-Math.sin(t)*Math.sin(e),Math.cos(t),-Math.sin(t)*Math.cos(e)])}})()),xi=`vec2 octEncode(vec3 d) {
  vec3 n = d / (abs(d.x) + abs(d.y) + abs(d.z));
  vec2 p = n.xz;
  if (n.y < 0.0) p = (1.0 - abs(n.zx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.z >= 0.0 ? 1.0 : -1.0);
  return p * 0.5 + 0.5;
}
vec3 octDecode(vec2 uv) {
  vec2 f = uv * 2.0 - 1.0;
  vec3 n = vec3(f.x, 1.0 - abs(f.x) - abs(f.y), f.y);
  float t = max(-n.y, 0.0);
  n.x += n.x >= 0.0 ? -t : t;
  n.z += n.z >= 0.0 ? -t : t;
  return normalize(n);
}
`,Si=`const vec3 FACE_CENTRE = vec3(${bi.centre.map(yi).join(`, `)});
const vec3 FACE_RIGHT = vec3(${bi.right.map(yi).join(`, `)});
const vec3 FACE_UP = vec3(${bi.up.map(yi).join(`, `)});
vec2 clockFaceAt(vec3 d) {
  vec2 t = vec2(dot(d, FACE_RIGHT), dot(d, FACE_UP));
  return t * (acos(clamp(dot(d, FACE_CENTRE), -1.0, 1.0)) / max(length(t), 1e-6)) / ${yi(ci.r)};
}
vec3 faceDir(vec2 p) {
  float l = length(p), th = l * ${yi(ci.r)};
  if (l < 1e-6) return FACE_CENTRE;
  return cos(th) * FACE_CENTRE + sin(th) * (p.x * FACE_RIGHT + p.y * FACE_UP) / l;
}
`,Ci=`float box(float u, float v, float c, float w, float h) { return step(abs(u - c), w) * step(v, h); }
// DAGGERFALL: towers of uneven height hanging from the shard's edge, each ending in a spire (pointing down)
float skyline0(float u, float v) {
  float m = 0.0;
  for (int i = 0; i < 7; i++) {
    float c = -0.82 + float(i) * 0.27, w = 0.06 + 0.03 * fract(float(i) * 0.618), h = 0.35 + 0.45 * fract(float(i) * 0.371 + 0.2);
    m = max(m, box(u, v, c, w, h));
    m = max(m, step(v, h + (w - abs(u - c)) * 2.2) * step(abs(u - c), w) * step(h, v));   // the spire
  }
  return max(m, step(v, 0.12));   // the ground they stand on, above them
}
// SENTINEL: domes bulging down from the edge, a minaret beside each
float skyline1(float u, float v) {
  float m = step(v, 0.1);
  for (int i = 0; i < 4; i++) {
    float c = -0.66 + float(i) * 0.44, w = 0.13 + 0.05 * fract(float(i) * 0.5);
    float d = length(vec2((u - c) / w, (v - 0.1) / (w * 1.6)));
    m = max(m, step(d, 1.0) * step(0.1, v));
    m = max(m, box(u, v, c + w * 1.35, 0.022, 0.62 + 0.15 * fract(float(i) * 0.77)));
  }
  return m;
}
// WAYREST: its bridge - the deck along the edge, its spans' arches bowed toward it between the piers, two gate towers
float skyline2(float u, float v) {
  float m = step(v, 0.08);                         // the city's edge
  float cell = fract((u + 1.0) * 2.0);             // four spans across the shard
  float arch = 2.0 * cell - 1.0;                   // AUDIT SD II (L2 F12): squared by itself - negative over half a span,
  float curve = 0.14 + 0.36 * arch * arch;         // where GLSL ES leaves a power of it undefined (D3D answers NaN)
  m = max(m, step(v, curve) * step(0.08, v));      // the deck, and the piers thickening to its arches' feet
  m = max(m, box(u, v, -0.5, 0.05, 0.62));
  m = max(m, box(u, v, 0.5, 0.05, 0.62));
  return m;
}
// SD-LOOK - ORSINIUM: a thick crenellated wall, and two great tusks curving down from it
float skyline3(float u, float v) {
  float m = step(v, 0.3) * step(abs(u), 0.9);
  m = max(m, step(v, 0.38) * step(0.5, fract(u * 6.0)) * step(abs(u), 0.9));   // the merlons
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? -1.0 : 1.0, t = clamp((v - 0.3) / 0.6, 0.0, 1.0), c = s * (0.45 - 0.25 * t * t);
    m = max(m, step(abs(u - c), 0.12 * (1.0 - t)) * step(0.3, v) * step(v, 0.9));
  }
  return m;
}
// SD-LOOK - THE UNDERKING: a spire of bone, its ribs reaching out either side
float skyline4(float u, float v) {
  float m = step(v, 0.1) * step(abs(u), 0.7);
  m = max(m, step(abs(u), 0.16 * (1.0 - v)) * step(v, 0.95));
  for (int i = 0; i < 4; i++) {
    float y = 0.22 + float(i) * 0.16, reach = 0.55 - float(i) * 0.1;
    m = max(m, step(abs(v - y - abs(u) * 0.35), 0.025) * step(abs(u), reach));
  }
  return m;
}
// SD-LOOK - THE BLADES: a keep, its roof's dragon wings spread, two small towers
float skyline5(float u, float v) {
  float m = step(v, 0.1) * step(abs(u), 0.85);
  m = max(m, box(u, v, 0.0, 0.25, 0.55));
  m = max(m, step(v, 0.55 + (0.7 - abs(u)) * 0.45) * step(0.55, v) * step(abs(u), 0.7) * step(abs(u), 0.25 + (v - 0.55) * 1.6));
  m = max(m, box(u, v, -0.62, 0.07, 0.42));
  m = max(m, box(u, v, 0.62, 0.07, 0.42));
  return m;
}
`,wi=`const int GLYPH_I[7] = int[7](${Te.I.rows.join(`, `)});
const int GLYPH_V[7] = int[7](${Te.V.rows.join(`, `)});
const int GLYPH_X[7] = int[7](${Te.X.rows.join(`, `)});
float glyphBit(int g, int cx, int cy) {
  int row = g == 0 ? GLYPH_I[cy] : g == 1 ? GLYPH_V[cy] : GLYPH_X[cy];
  int w = g == 0 ? 1 : 5;
  return float((row >> (w - 1 - cx)) & 1);
}
int numeralWidth(int h) {
  ${se.map((e,t)=>`if (h == ${t}) return ${he(e)};`).join(` `)}
  return 0;
}
float numeralLit(int h, int cx, int cy) {
  if (cy < 0 || cy > 6 || cx < 0) return 0.0;
${se.map((e,t)=>{let n=0;return`  if (h == ${t}) { ${[...e].map(e=>{let t=Te[e],r=e===`I`?0:e===`V`?1:2,i=n;return n+=t.w+1,`if (cx >= ${i} && cx < ${i+t.w}) return glyphBit(${r}, cx - ${i}, cy);`}).join(` `)} return 0.0; }`}).join(`
`)}
  return 0.0;
}
`,Ti=li.map((e,t)=>`  { float c = ${J(e.az)} + ${J(e.turns)} * TAU * uTime / PERIOD; float du = wrapPi(az - c) / ${J(e.halfW)}; float dv = (${J(di)} - e) / ${J(e.depth)};
    if (abs(du) < 1.0 && dv > -0.05 && dv < 1.0) { float m = skyline${t}(du, dv); float rim = max(skyline${t}(du * 1.04, dv - 0.06), skyline${t}(du * 0.96, dv - 0.06)) * (1.0 - m);
      col = mix(col, SHARD_DARK, m * 0.95); col = max(col, BRASS * 0.75 * rim);
      if (m > 0.5 && dv > 0.14 && fract(dv * 11.0) < 0.45 && fract(du * 9.0) < 0.5 && dhash(floor(vec2(du * 9.0, dv * 11.0)) + ${J(t*17.3+4.1)}) > 0.55) col = WINDOW * (0.42 + 0.3 * dhash(cellF + 1.7)); } }`).join(`
`),Ei=_i+`layout(location = 0) in vec2 aPos;
uniform vec4 uQuad;   // the quadrant painted: its corner and its size on the map (0..1)
out vec2 vUv;
void main() { vUv = uQuad.xy + (aPos * 0.5 + 0.5) * uQuad.zw; gl_Position = vec4(aPos, 0.0, 1.0); }`,Di=_i+`in vec2 vUv;
uniform float uTime;      // the realm's seconds, wrapped to the period
uniform vec3 uHaze;       // the frame's fog colour - the horizon meets it
uniform float uSteps;     // the pixel law's steps (SD_SKY_STEPS)
uniform sampler2D uSigns; // the six signs (world/superDungeon/sdSkyArt.js sdSkySigns)
uniform vec3 uEnding;     // the Hollow's own Ending's light
uniform float uEndingIdx; // its sign (-1: none)
out vec4 o;
const float PI = 3.141592653589793;
const float TAU = 6.283185307179586;
const float PERIOD = ${720 .toFixed(1)};
const float MAP = ${512 .toFixed(1)};
const vec3 V0 = vec3(0.0196, 0.0157, 0.0118);
const vec3 V1 = vec3(0.0471, 0.0353, 0.0235);
const vec3 V2 = vec3(0.0941, 0.0667, 0.0392);
const vec3 V3 = vec3(0.2, 0.149, 0.0706);
const vec3 V4 = vec3(0.3608, 0.2353, 0.0941);
const vec3 BRASS = vec3(0.62, 0.45, 0.2);
const vec3 BRASS_BRIGHT = vec3(1.0, 0.82, 0.48);
const vec3 MANTELLA = vec3(0.55, 1.0, 0.75);
const vec3 SILVER = vec3(0.8, 0.82, 0.88);
const vec3 SHARD_DARK = vec3(0.016, 0.012, 0.008);
const vec3 WINDOW = vec3(1.0, 0.7, 0.32);
ivec2 gTexel;   // the texel being painted
${Kr}${t}${n}${xi}${Si}${Ci}${wi}
float wrapPi(float a) { return mod(a + PI, TAU) - PI; }
// whether the point p of the face falls on the texel being painted - a star of one texel, never a smear
bool onTexel(vec2 p) { return ivec2(floor(octEncode(faceDir(p)) * MAP)) == gTexel; }
vec3 vramp(float k) {
  float f = clamp(k, 0.0, 1.0) * 4.0, t = fract(f);
  if (f < 1.0) return mix(V0, V1, t);
  if (f < 2.0) return mix(V1, V2, t);
  if (f < 3.0) return mix(V2, V3, t);
  return f < 4.0 ? mix(V3, V4, t) : V4;
}
// THE VOID: eight dithered bands from the black overhead to the brass haze at the horizon (V3, the fog's own colour);
// below, the mist deepening to black, then the furnace at the nadir - SD-LOOK S11: rising from 34 degrees down (it rose
// from 54), so the Works and the islands' undersides stand black against it wherever the course looks down on them
vec3 voidAt(float e, vec2 cell) {
  float k = e >= 0.0 ? 0.75 * exp(-e * 3.2) : 0.75 * exp(e * 6.0) + 0.95 * smoothstep(${J(pi.from)}, ${J(pi.full)}, -e);
  vec3 c = vramp(floor(k * 8.0 + bayer4(cell)) / 8.0);
  return mix(c, uHaze, 0.45 * exp(-abs(e) * 14.0));
}
float auroraCurtain(float az, float e, float drift) {
  return sin(az * 3.0 + dfbm(vec2(cos(az), sin(az)) * (0.7 + 2.0 * e) + vec2(cos(drift), sin(drift)) * 0.7, 4) * 4.0 + drift);
}
void main() {
  gTexel = ivec2(floor(vUv * MAP));
  vec2 cellF = vec2(gTexel);
  vec3 d = octDecode((vec2(gTexel) + 0.5) / MAP);
  float e = asin(clamp(d.y, -1.0, 1.0));
  float az = atan(d.x, d.z);
  vec3 col = voidAt(e, cellF);
  // THE STARS: single texels of pale silver, the brightest with a four-point glint
  float up = smoothstep(0.03, 0.2, e);
  if (up > 0.0) {
    float h = dhash(cellF * 0.7071 + 13.1);
    if (h > 0.9935) col = max(col, SILVER * (0.45 + 0.45 * dhash(cellF + 7.7)) * up);
    float g = max(max(dhash((cellF + vec2(1.0, 0.0)) * 0.7071 + 13.1), dhash((cellF - vec2(1.0, 0.0)) * 0.7071 + 13.1)), max(dhash((cellF + vec2(0.0, 1.0)) * 0.7071 + 13.1), dhash((cellF - vec2(0.0, 1.0)) * 0.7071 + 13.1)));
    if (g > 0.9988) col = max(col, SILVER * 0.38 * up);
  }
  // THE AURORAE: banded curtains hanging from a wandering hem - the Mantella's at the hem, brass rising to the crown -
  // cut by fine vertical rays, in four steps
  if (e > ${J(fi.low)} && e < ${J(fi.high)}) {
    float drift = ${J(fi.turns)} * TAU * uTime / PERIOD;
    float curtain = auroraCurtain(az, e, drift);
    float hemE = ${J(fi.low+.06)} + 0.12 * dnoise(vec2(cos(az), sin(az)) * 2.5 + vec2(drift * 0.3, 0.0));
    float rise = e - hemE;
    float body = step(0.0, rise) * exp(-rise * 2.6) * smoothstep(0.35, 0.9, curtain) * (1.0 - smoothstep(${J(fi.high-.25)}, ${J(fi.high)}, e));
    float rays = 0.45 + 0.55 * step(0.5, fract(az * 17.0 + 1.7 * dnoise(vec2(az * 6.0, 1.0))));
    float k = floor(body * rays * 4.0 + bayer4(cellF) * 0.6) / 4.0;
    float hem = step(0.0, rise) * step(rise, 0.02) * step(0.35, curtain);
    col += mix(BRASS * 0.8, MANTELLA * 0.45, hem) * k;
  }
  // THE CLOCK-FACE of stars: its rim, sixty minutes, twelve numerals, six constellations - sunk below the horizon's mist
  {
    vec2 p = clockFaceAt(d);
    float r = length(p), seen = smoothstep(-0.06, 0.02, e);
    if (r < 1.1 && seen > 0.0) {
      float ang = atan(p.x, p.y);
      vec3 face = vec3(0.0);
      if (abs(r - 1.0) < ${J(ui)} && dhash(cellF + 3.3) > 0.42) face = BRASS_BRIGHT * (0.42 + 0.3 * dhash(cellF + 5.5));
      float m = floor(ang / (TAU / 60.0) + 0.5) * TAU / 60.0;
      if (onTexel(${J(hi.minutes)} * vec2(sin(m), cos(m)))) face = max(face, BRASS_BRIGHT * (mod(floor(ang / (TAU / 60.0) + 0.5), 5.0) < 0.5 ? 0.85 : 0.5));
      // the numerals: the nearest hour's, its cells radial (its foot toward the hub), pixel letters of stars
      int hr = int(mod(floor(ang / (TAU / 12.0) + 0.5), 12.0));
      float phi = float(hr) * TAU / 12.0;
      vec2 rt = vec2(cos(phi), -sin(phi)), upv = vec2(sin(phi), cos(phi));
      vec2 q = p - ${J(hi.numerals)} * upv;
      vec2 local = vec2(dot(q, rt), dot(q, upv)) / ${J(hi.cell)};
      int cx = int(floor(local.x + float(numeralWidth(hr)) * 0.5)), cy = int(floor(3.5 - local.y));
      if (cx < numeralWidth(hr) && numeralLit(hr, cx, cy) > 0.5) face = max(face, BRASS_BRIGHT * (0.72 + 0.18 * dhash(cellF + 9.1)));
      // the six Endings as constellations, each about an odd hour: a star at each cell its sign fills
      int k = int(mod(floor(mod(ang + TAU, TAU) / (TAU / 6.0)), 6.0));
      float pk = float(2 * k + 1) * TAU / 12.0;
      vec2 rk = vec2(cos(pk), -sin(pk)), uk = vec2(sin(pk), cos(pk));
      vec2 qs = p - ${J(hi.signs)} * uk;
      vec2 sl = vec2(dot(qs, rk), dot(qs, uk)) / ${J(hi.sign)} + 0.5;
      if (sl.x >= 0.0 && sl.x < 1.0 && sl.y >= 0.0 && sl.y < 1.0) {
        ivec2 gc = ivec2(floor(sl * ${11 .toFixed(1)}));
        vec2 gv = ((vec2(gc) + 0.5) / ${11 .toFixed(1)} - 0.5) * ${J(hi.sign)};
        vec2 gp = ${J(hi.signs)} * uk + gv.x * rk + gv.y * uk;
        if (onTexel(gp)) {
          float s = texelFetch(uSigns, ivec2(k * 11 + gc.x, 10 - gc.y), 0).r;
          vec3 ink = abs(float(k) - uEndingIdx) < 0.5 ? uEnding : BRASS_BRIGHT * 0.7;
          if (s > 0.2) face = max(face, ink * (s > 0.75 ? 1.0 : 0.55));
        }
      }
      col = max(col, face * seen);
    }
  }
  // THE BAY'S CITIES, hanging upside down from the upper sky, black, their windows warm
${Ti}
  o = vec4(sdPixel(col, cellF, uSteps), 1.0);
}`,Oi=`uniform sampler2D uSkyMap;
uniform float uTime;
uniform float uGain;
uniform vec4 uClock;
const float SKY_TAU = 6.283185307179586;
const float SKY_PERIOD = ${720 .toFixed(1)};
const float SKY_MAP = ${512 .toFixed(1)};
const vec3 SKY_HAND = vec3(1.0, 0.84, 0.5);
const vec3 SKY_SECOND = vec3(0.86, 0.9, 1.0);
const vec3 SKY_RED = vec3(1.0, 0.32, 0.26);
${xi}${Si}
// the escapement (world/superDungeon/sdLook.js sdTick): whole each second, eased over its first ${V} s and held
float skyTick(float t) { float s = floor(t), e = min(1.0, (t - s) / ${V.toFixed(2)}); return s + e * e * (3.0 - 2.0 * e); }
float skySeg(vec2 p, vec2 a, vec2 b, float w) {
  vec2 pa = p - a, ba = b - a; float t = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return step(length(pa - ba * t), w);
}
// a hand of packed stars at angle a (clockwise from XII as the face reads), its spade tip
float skyHand(vec2 p, float a, float len, float w, ivec2 tx) {
  vec2 dir = vec2(sin(a), cos(a)), tip = dir * len * 0.82, side = vec2(dir.y, -dir.x);
  float core = skySeg(p, vec2(0.0), dir * len, w);
  float spade = step(abs(dot(p - tip, dir)) / (len * 0.12) + abs(dot(p - tip, side)) / (w * 3.2), 1.0);
  float packed = ((tx.x + tx.y) & 1) == 0 ? 1.0 : 0.72;
  return max(core * packed, spade);
}
vec3 skyFaceLive(vec3 d, ivec2 tx) {
  vec2 p = clockFaceAt(d);
  float r = length(p);
  if (r > 1.12) return vec3(0.0);
  int mode = int(uClock.x + 0.5);
  float tk = skyTick(uTime);
  float hourA = -SKY_TAU * ${J(ci.hourTurns)} * tk / SKY_PERIOD, minA = -SKY_TAU * ${J(ci.minuteTurns)} * tk / SKY_PERIOD;
  if (mode == ${gi.reset}) { hourA = mix(mod(hourA, SKY_TAU) - SKY_TAU, -SKY_TAU, uClock.y); minA = mix(mod(minA, SKY_TAU) - SKY_TAU, -SKY_TAU, uClock.y); }
  if (mode == ${gi.collapse}) { hourA = mix(mod(hourA, SKY_TAU), SKY_TAU, uClock.y); minA = mix(mod(minA, SKY_TAU), SKY_TAU, uClock.y); }
  float secA = -floor(uTime) * SKY_TAU / 60.0;
  float glow = fract(uTime) < 0.08 ? 1.0 : 0.72;
  vec3 c = SKY_HAND * 0.9 * max(skyHand(p, hourA, 0.5, 0.032, tx), skyHand(p, minA, 0.8, 0.022, tx));
  c = max(c, SKY_SECOND * glow * skySeg(p, vec2(0.0), 0.9 * vec2(sin(secA), cos(secA)), 0.012));
  if (mode == ${gi.break}) c = max(c, SKY_SECOND * 0.7 * max(skyHand(p, -hourA, 0.5, 0.032, tx), skyHand(p, -minA, 0.8, 0.022, tx)));
  float cw = mod(atan(p.x, p.y) + SKY_TAU, SKY_TAU) / SKY_TAU;
  if (mode == ${gi.fight} && r > 1.045 && r < 1.085 && cw < uClock.y) c = max(c, SKY_RED * 0.85);
  return c;
}
vec3 sdSkyAt(vec3 d) {
  vec2 uv = octEncode(normalize(d));
  ivec2 tx = clamp(ivec2(floor(uv * SKY_MAP)), ivec2(0), ivec2(int(SKY_MAP) - 1));
  vec3 col = texelFetch(uSkyMap, tx, 0).rgb;
  vec3 ds = octDecode((vec2(tx) + 0.5) / SKY_MAP);   // the texel's own direction: the hands as chunky as the stars
  int mode = int(uClock.x + 0.5);
  if (mode == ${gi.break}) {
    vec2 p = clockFaceAt(ds);
    if (length(p) < 1.1) { vec3 ghost = texelFetch(uSkyMap, clamp(ivec2(floor(octEncode(normalize(ds + FACE_RIGHT * 0.035)) * SKY_MAP)), ivec2(0), ivec2(int(SKY_MAP) - 1)), 0).rgb; col = max(col, ghost * vec3(0.8, 0.86, 1.0)); }
  }
  if (mode == ${gi.collapse} || mode == ${gi.fight}) {
    vec2 p = clockFaceAt(ds);
    float r = length(p), ang = mod(atan(p.x, p.y) + SKY_TAU, SKY_TAU);
    int hr = int(mod(floor(ang / (SKY_TAU / 12.0) + 0.5), 12.0));
    if (mode == ${gi.collapse} && r > ${J(hi.numerals-.12)} && r < ${J(hi.numerals+.12)} && float(hr) >= uClock.w) col *= 0.15;
    if (mode == ${gi.fight} && uClock.z > 0.5 && abs(r - 1.0) < ${J(ui*1.2)}) col = SKY_RED * max(max(col.r, col.g), col.b) * 1.2;
  }
  col += skyFaceLive(ds, tx);
  if (mode == ${gi.end}) {
    vec2 p = clockFaceAt(ds);
    float r = length(p), crack = step(abs(sin(atan(p.x, p.y) * 5.0 + r * 9.0)), 0.06) * step(r, 1.0);
    col = mix(col, SKY_RED * 0.9, crack);
    col *= vec3(1.25, 0.6, 0.5);
  }
  return col * uGain;
}
`,ki=_i+`in vec3 vRay;
uniform vec3 uHaze;      // the frame's fog colour (painted into the map; kept for the pass's word)
out vec4 o;
${Oi}
void main() {
  vec3 d = normalize(vRay);
  o = vec4(sdSkyAt(d), 1.0);
}`;function Ai(e,t,n){return n.right[0]=e[0],n.right[1]=e[4],n.right[2]=e[8],n.up[0]=e[1],n.up[1]=e[5],n.up[2]=e[9],n.fwd[0]=-e[2],n.fwd[1]=-e[6],n.fwd[2]=-e[10],n.lens[0]=t[0],n.lens[1]=t[5],n.lens[2]=t[8],n.lens[3]=t[9],n}var ji=class{constructor(e){this.gl=e,this.target=i(e,512,512,{filter:`NEAREST`}),this.program=c(e,Ei,Di,`sd sky paint`),this.u={};for(let t of[`uQuad`,`uTime`,`uHaze`,`uSteps`,`uSigns`,`uEnding`,`uEndingIdx`])this.u[t]=e.getUniformLocation(this.program,t);let t=Ae();this.signs=e.createTexture(),e.bindTexture(e.TEXTURE_2D,this.signs),e.pixelStorei(e.UNPACK_ALIGNMENT,1),e.texImage2D(e.TEXTURE_2D,0,e.R8,t.width,t.height,0,e.RED,e.UNSIGNED_BYTE,t.data),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.bindTexture(e.TEXTURE_2D,null),this.vao=e.createVertexArray(),e.bindVertexArray(this.vao),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),e.bindVertexArray(null),this.next=0,this.painted=0,this._quad=new Float32Array(4),this._was=new Float64Array(8).fill(NaN),this._all=!1,this._quads=()=>{for(let e=0;e<4;e++){if(!this._all&&e!==this.next)continue;let t=e&1,n=e>>1;this.gl.viewport(t*256,n*256,256,256),this._quad[0]=t*.5,this._quad[1]=n*.5,this._quad[2]=.5,this._quad[3]=.5,this.gl.uniform4fv(this.u.uQuad,this._quad),this.gl.drawArrays(this.gl.TRIANGLE_STRIP,0,4)}}}paint(e,t,n,i){let a=this.gl,o=this.u,s=n?.steps??mi.lane,c=n?.endingIdx??-1,l=n?.ending??null,u=this._was,d=l?l[0]:-1,f=l?l[1]:-1,p=l?l[2]:-1,m=t?t[0]:-1,h=t?t[1]:-1,g=t?t[2]:-1,_=this.painted===0||u[0]!==s||u[1]!==c||u[2]!==d||u[3]!==f||u[4]!==p||u[5]!==m||u[6]!==h||u[7]!==g;u[0]=s,u[1]=c,u[2]=d,u[3]=f,u[4]=p,u[5]=m,u[6]=h,u[7]=g,this._all=_,a.disable(a.BLEND),a.disable(a.DEPTH_TEST),a.disable(a.CULL_FACE),a.useProgram(this.program),a.uniform1f(o.uTime,si(e)),a.uniform3fv(o.uHaze,t??Mi),a.uniform1f(o.uSteps,s),a.uniform3fv(o.uEnding,l??Ni),a.uniform1f(o.uEndingIdx,c),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,this.signs),a.uniform1i(o.uSigns,0),a.bindVertexArray(this.vao),r(a,this.target,i,this._quads),a.bindVertexArray(null),a.enable(a.DEPTH_TEST),a.enable(a.CULL_FACE),this.next=this.next+1&3,this.painted++}get texture(){return this.target.tex}release(){let e=this.gl;e.deleteTexture(this.target.tex),e.deleteFramebuffer(this.target.fbo),e.deleteTexture(this.signs),e.deleteProgram(this.program),e.deleteVertexArray(this.vao)}},Mi=Object.freeze([.2,.15,.07]),Ni=Object.freeze([0,0,0]),Pi=class{constructor(e){this.gl=e,this.program=c(e,vi,ki,`sd sky`),this.u={};for(let t of[`uRight`,`uUp`,`uFwd`,`uProj`,`uTime`,`uHaze`,`uGain`,`uSkyMap`,`uClock`])this.u[t]=e.getUniformLocation(this.program,t);this.vao=e.createVertexArray(),e.bindVertexArray(this.vao),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,8,0),e.bindVertexArray(null),this.drawn=!1,this._b={right:new Float32Array(3),up:new Float32Array(3),fwd:new Float32Array(3),lens:new Float32Array(4)},this.map=new ji(e),this.clock=new Float32Array(4)}paint(e,t,n,r){this.map.paint(e,t?.color??null,n,r)}draw(e,t,n,r=null,i=1,a=null){let o=this.gl,s=this.u,c=Ai(t,e,this._b);o.disable(o.BLEND),o.disable(o.CULL_FACE),o.useProgram(this.program),o.uniform3fv(s.uRight,c.right),o.uniform3fv(s.uUp,c.up),o.uniform3fv(s.uFwd,c.fwd),o.uniform4fv(s.uProj,c.lens),o.uniform1f(s.uTime,si(n)),o.uniform3fv(s.uHaze,r?.color??Mi),o.uniform1f(s.uGain,i);for(let e=0;e<4;e++)this.clock[e]=a?.[e]??0;return o.uniform4fv(s.uClock,this.clock),o.activeTexture(o.TEXTURE0),o.bindTexture(o.TEXTURE_2D,this.map.texture),o.uniform1i(s.uSkyMap,0),o.depthMask(!1),o.enable(o.DEPTH_TEST),o.depthFunc(o.LEQUAL),o.bindVertexArray(this.vao),o.drawArrays(o.TRIANGLES,0,3),o.depthFunc(o.LESS),o.depthMask(!0),o.bindVertexArray(null),o.enable(o.CULL_FACE),this.drawn=!0,!0}},Fi=Object.freeze({cast:`The Hour casts you back.`}),Ii=e=>`sd:step:${e}`,Li=`sd:steps:checks`,Ri=Object.freeze({tick:433,grind:68,wind:70,moan:66,clack:433}),zi=-400,Bi=.035,Vi=Oe/12,Hi=.15,Ui=Ve/rt.keep.length,Wi=Object.freeze({rewind:.6,rise:2.2,drift:.5,spin:2.2,shudder:.25,settle:.02}),Gi=.1;function Ki(e){if(e===et)return null;let t=1/0,n=-1/0;for(let r of e.steps){let e=(r.w??0)/2+(r.amp??0)+3;t=Math.min(t,r.x-e),n=Math.max(n,r.x+e)}return[t,n]}var qi=[0,0,0],Ji=new Float64Array(1),Yi={drop:0,whole:!0,shaking:!1},Xi={push:0,warn:!1},Zi={dir:0,k:0},Y=new Float64Array(6),Qi=new Float64Array(2),$i=e=>`${ke}_${e}`,ea=Object.freeze(W.beat.map((e,t)=>t===0?null:new Map([[$i(W.beat[0]),$i(e)]]))),ta=new Map([[$i(W.beat[0]),$i(W.falter)]]),na=Object.freeze(W.crumble.map((e,t)=>t===0?null:new Map([[$i(W.crumble[0]),$i(e)]]))),ra=new Map([[$i(W.parts),$i(W.partsDark)]]),ia=e=>e.map((e,t)=>{let n=Math.hypot(e.at[0],e.at[2])||1,r=e.at[0]/n,i=e.at[2]/n;return{at:e.at,ox:r,oz:i,kx:i,kz:-r,w:Wi.spin*(.8+.15*t),g:1+.06*(t-1.5)}});function aa(e,t,n,r,i,a){let o=t.w*n,s=Math.cos(o),c=Math.sin(o),l=1-s;return e[0]=s+l*t.kx*t.kx,e[1]=c*t.kz,e[2]=l*t.kx*t.kz,e[3]=0,e[4]=-c*t.kz,e[5]=s,e[6]=c*t.kx,e[7]=0,e[8]=l*t.kx*t.kz,e[9]=-c*t.kx,e[10]=s+l*t.kz*t.kz,e[11]=0,e[12]=r+t.at[0]+t.ox*Wi.drift*n,e[13]=i+t.at[1]-.5*bt*n*n*t.g,e[14]=a+t.at[2]+t.oz*Wi.drift*n,e[15]=1,e}var oa=new WeakSet;function sa(e){if(e&&!oa.has(e)&&typeof e.uploadTexture==`function`){oa.add(e);for(let[t,n]of H())e.uploadTexture(ke,t,n.albedo),e.uploadEmissionTexture?.(ke,t,n.emission,{white:!0})}}function ca(e,t,n,r){return e.fill(0),e[0]=e[5]=e[10]=e[15]=1,e[12]=t,e[13]=n,e[14]=r,e}function la(e,t,n,r,i){let a=Math.cos(t),o=Math.sin(t);return e.fill(0),e[0]=a,e[1]=o,e[4]=-o,e[5]=a,e[10]=1,e[15]=1,e[12]=n,e[13]=r,e[14]=i,e}function ua(e,t,n,r,i){let a=Math.cos(t),o=Math.sin(t);return e.fill(0),e[0]=a,e[2]=-o,e[5]=1,e[8]=o,e[10]=a,e[15]=1,e[12]=n,e[13]=r,e[14]=i,e}var da=e=>{e&&!e.hidden&&(e.object.matrix.fill(0),e.hidden=!0)};function fa({renderer:e=null,audio:t=null,ending:n=null,lite:r=p(),course:i=et}={}){let c=i===et?sr:or(i).slice(0,cr),l=i===et?Ne:ce(i),u=i===et?jt.at:Ee(i),f=i.steps.map(e=>({s:e,key:Ii(e.i),T:[0,zi,0],was:[0,zi,0],solid:!1,wasSolid:!1,draw:null,touched:null,ghost:c.indexOf(e),pend:null,chunks:null,grit:null,back:-1/0})),m=new Map(f.map(e=>[e.key,e])),h=f[f.length-1],g=new Map,_=null,v=null,y=null,b=null,x=Ki(i),S=null,C=null,T=-1,E=[],ee=[],O=null,k=null,te=null,A=null,j=null,M=-2,N=null,ne=()=>e?.gl?o(e.gl,gr(),()=>new _r(e.gl,c),e=>console.warn(`[sd] the Steps' ghosts would not build`,e?.message??e)):null,F=ne();e?.gl&&s(e.gl)&&a(e.gl,gr());let I=[],re=[],R=new Float32Array(cr*4),ie=new Float32Array(cr*4),ae=[],oe=!1,se=e=>{if(e=!!e,e!==oe){oe=e;for(let t of ae)t.culled=e}},le=t=>{if(!t||!e?.createMesh)return null;try{return e.createMesh(t)}catch(e){return console.warn(`[sd] the Steps would not build`,e?.message??e),null}},ue=t=>{if(t)try{e?.destroyMesh?.(t)}catch{}},de=(e,n,r=1)=>{try{t?.playOneShot?.(e,n,r)}catch{}},V=(e,n,r,i=1)=>{try{t?.play3d?.(e,n,r,{maxDistance:30,pitch:i})}catch{}};function fe(e){let t=e.pend.object.matrix,n=be(qi[0]-e.s.x),r=Math.cos(n),i=Math.sin(n);t[0]=r,t[1]=i,t[4]=-i,t[5]=r,t[12]=D[0]+e.s.x,t[13]=Y[1]+Mt.len,t[14]=Y[2]}function pe(e,t,n){let r=e.s,i=((Ji[0]-r.beat)%ze+ze)%ze,a=i-(Oe-Ve);if(e.draw&&t){e.draw.texRemap=n?ta:ea[Math.min(11,Math.floor(i/Vi))];let t=a>=0?Math.min(E.length-1,Math.floor(a/Ui)):-1,r=i<.15?2-Math.floor(i/Hi*3):-1;e.draw.gpu=(t>=0?E[t]:r>=0?E[r]:null)??g.get(`beat`)}if(e.ghost<0)return;let o=e.ghost*4,s=ze-i,c=(K.rise-s)/K.rise,l=c<0?0:c>1?1:c;R[o]=Y[0],R[o+1]=Y[1],R[o+2]=Y[2],ie[o]=+!t,ie[o+1]=t?0:s/(ze-Oe),ie[o+2]=K.base+(K.peak-K.base)*l*l*(3-2*l)}function H(e,t,n){let r=Ji[0],i=Y[5],a=Y[0],o=Y[1],s=Y[2];if(!t&&i<0&&r>=e.back&&r-e.back<Wi.shudder){let t=1-(r-e.back)/Wi.shudder;Y[3]=Wi.settle*t*Math.sin(r*83),Y[4]=Wi.settle*t*Math.cos(r*61)}e.draw&&(e.draw.texRemap=t?na[1+Math.min(2,Math.floor(i/gt*3))]:null);let c=e.grit;if(c){if(t){let e=c.object.matrix;e[0]=e[5]=e[10]=e[15]=1,e[12]=a+Y[3],e[13]=o-r*Tt.speed%Tt.period,e[14]=s+Y[4],c.hidden=!1}else da(c)}let l=n?-1:i-gt,u=5-Wi.rewind;if(e.chunks){let t=l>=u?1-(l-u)/Wi.rewind:0,n=l>=u?Wi.rise*t*t:l,r=l>=u||l>=0&&Yi.drop<40;for(let t=0;t<e.chunks.length;t++){let i=e.chunks[t];r?(aa(i.object.matrix,re[t],n,a,o,s),i.hidden=!1):da(i)}}if(e.ghost<0)return;let d=e.ghost*4,f=(l-u)/Wi.rewind,p=f<0?0:f>1?1:f;R[d]=a,R[d+1]=o,R[d+2]=s,ie[d]=+(l>=0),ie[d+1]=l>=0?(5-l)/5:0,ie[d+2]=K.base+(K.peak-K.base)*p*p*(3-2*p)}function me(e){let t=e.s,n=Ji[0];e.was[0]=e.T[0],e.was[1]=e.T[1],e.was[2]=e.T[2],e.wasSolid=e.solid,It(t,n,qi);let r=D[0]+qi[0],i=D[1]+qi[1],a=D[2]+qi[2],o=!0,s=!0,c=i,l=0,u=0;if(Y[0]=r,Y[1]=i,Y[2]=a,t.kind===`drift`)e.pend&&fe(e);else if(t.kind===`beat`){o=Lt(t,n);let r=((n-t.beat)%ze+ze)%ze-(Oe-Ve),i=Ft(t,n)&&Math.floor(r*2*2.5)%2==1;s=o,pe(e,o,i)}else if(t.kind===`crumble`){let t=-1;e.touched!=null&&(t=n-e.touched,t>=gt+5&&t<gt+5+1&&(e.back=e.touched+gt+5,V(Ri.clack,[r,i,a],.7,2.6)),t>=0&&t<gt+5||(e.touched=null,t=-1));let c=St(t,Yi);o=c.whole,s=c.whole,c.shaking&&(l=Bi*Math.sin(n*71),u=Bi*Math.cos(n*53)),Y[3]=l,Y[4]=u,Y[5]=t,H(e,c.shaking,c.whole),l=Y[3],u=Y[4]}e.solid=o,e.T[0]=r,e.T[2]=a,o?e.T[1]=i:e.T[1]=zi,e.draw&&(s?ca(e.draw.object.matrix,r+l,c,a+u):e.draw.object.matrix.fill(0),e.draw.hidden=!s),e===h&&ge()}function he(){if(!C)return;Ze(Ji[0],Zi);let e=C.object.matrix;Zi.dir?(ca(e,D[0]+Zi.dir*(Zi.k-.5)*qe.sweep,D[1],D[2]),e[0]=Zi.dir,C.hidden=!1):C.hidden||(e.fill(0),C.hidden=!0)}function ge(){if(j){Qi[0]=Ji[0],Nt(Qi);let e=j.object.matrix,t=Math.cos(Qi[1]),n=Math.sin(Qi[1]);e[0]=t,e[2]=-n,e[8]=n,e[10]=t}let e=T<0?0:T;if(e!==M){M=e;for(let t=0;t<I.length;t++)I[t].texRemap=t===e?null:ra}}return{stand({dynamicDraws:t,collider:a=null}){if(_)return!1;_=t;let o=_.length;sa(e);for(let e of Ye){let t=le(dt(e));t&&g.set(e,t)}v=le(Pe(i)),v&&_.push({gpu:v,object:{matrix:d()}}),S=le(Dt(i)),S&&(C={gpu:S,object:{matrix:new Float32Array(16)},hidden:!0,noShadow:!0},_.push(C)),E=rt.keep.map(e=>le(L(e))),O=le(Ce({teeth:!r}));let s=B(r?2:4);ee=s.map(e=>le(e.model)),re=ia(s),k=le(z());for(let e of f){let t=g.get(e.s.kind);if(t&&(e.draw={gpu:t,object:{matrix:new Float32Array(16)},noShadow:!0,texRemap:null},_.push(e.draw)),e.s.kind===`drift`&&O&&(e.pend={gpu:O,object:{matrix:la(new Float32Array(16),0,...w(e.s.x,e.s.y+Mt.len,e.s.z))},noShadow:!0},_.push(e.pend)),e.s.kind===`crumble`){e.chunks=ee.filter(Boolean).map(e=>({gpu:e,object:{matrix:new Float32Array(16)},hidden:!0,noShadow:!0}));for(let t of e.chunks)_.push(t);k&&(e.grit={gpu:k,object:{matrix:new Float32Array(16)},hidden:!0,noShadow:!0},_.push(e.grit))}let{positions:n,indices:r}=je(e.s.kind);try{a?.addMesh?.(e.key,n,r,d(),()=>e.T)}catch(e){console.warn(`[sd] a step's collider`,e?.message??e)}}if(te=le(ct()),te)for(let e of l){let t={gpu:te,object:{matrix:ca(new Float32Array(16),...w(e[0],e[1],e[2]))},noShadow:!0,texRemap:null};I.push(t),_.push(t)}A=le(P(n)),A&&(j={gpu:A,object:{matrix:new Float32Array(16)},noShadow:!0},ua(j.object.matrix,0,...w(u[0],u[1],u[2])),_.push(j));let c=ve(i),p=[];for(let e=0;e<c.length/3;e++)p.push(e);try{a?.addMesh?.(Li,c,p,d())}catch(e){console.warn(`[sd] the checkpoints' floors`,e?.message??e)}if(ae=_.slice(o),oe)for(let e of ae)e.culled=!0;return!0},ride(e,t,n=null,r=!0,a=void 0){if(a!==void 0&&se(!a),!_)return null;let o=n?.grounded&&typeof n.groundKey==`string`?m.get(n.groundKey)??null:null;o&&r&&o.s.kind===`crumble`&&o.touched==null&&(o.touched=e,V(Ri.grind,[o.T[0],o.T[1],o.T[2]],1,1.3)),Ji[0]=e;for(let e of f)me(e);if(he(),o&&o.solid&&o.wasSolid){let e=o.T[0]-o.was[0],t=o.T[1]-o.was[1],r=o.T[2]-o.was[2];(e||t||r)&&n.carryBy?.(e,t,r)}if(!r||!n?.pos)return null;let s=n.pos[1]-D[1],c=n.pos[2]-D[2],l=ht(c,i);n.grounded&&(T=o?o.s.span:l);let u=$e(e,Xi),d=n.pos[0]-D[0],p=!x||d>=x[0]&&d<=x[1];u.push&&p&&tt(c,i)&&t>0&&n.collider?.move?.(n.pos,u.push*Math.min(t,Gi),0,0,n.height,!!n.grounded&&!n.jumping);let h=Math.floor(e/6);if(u.warn&&p&&l===2&&b!==h&&(b=h,de(Ri.wind,.9),de(Ri.clack,.45,2.2)),l===1){let t=Math.floor(e/Ge);y!=null&&t!==y&&de(Ri.tick,.35,1.6),y=t}else y=null;return _t(s)?(de(Ri.moan,1),w(...pt(T,i))):null},drawPass(t,n,r=null){if(!_||oe||!e?.gl||(N??=F?.(!0)??null,!N))return!1;let i=e._worldViewportPx;return N.draw(t,n,R,ie,r,e.lightingLane?mi.lane:mi.classic,i?.[2]??0,i?.[3]??0)},get ghosts(){return{step:R,state:ie}},touch(e,t){let n=f[e];n?.s.kind===`crumble`&&(n.touched=t)},standOn(e){T=e},cull:se,get culled(){return oe},get steps(){return f.map(e=>({i:e.s.i,kind:e.s.kind,key:e.key,T:[...e.T],solid:e.solid,touched:e.touched,matrix:e.draw?Float32Array.from(e.draw.object.matrix):null,remap:e.draw?.texRemap??null,gpu:e.draw?.gpu??null,chunks:e.chunks?e.chunks.map(e=>Float32Array.from(e.object.matrix)):null}))},clear(){for(let e of g.values())ue(e);ue(v),ue(S);for(let e of[...E,...ee,O,k,te,A])ue(e);try{N?.destroy()}catch{}g.clear(),v=null,S=null,C=null,E=[],ee=[],O=null,k=null,te=null,A=null,j=null,N=null,F=ne(),M=-2,I.length=0,ae=[],oe=!1;for(let e of f)e.draw=null,e.pend=null,e.chunks=null,e.grit=null;_=null}}}var pa=Object.freeze({classic:1,lane:.5}),ma=9,ha=`#version 300 es
precision highp float;
layout(location = 0) in vec3 aAt;
layout(location = 1) in vec2 aCorner;
layout(location = 2) in float aSize;
layout(location = 3) in vec3 aColor;
uniform mat4 uView, uProj;
out vec2 vQ;
out vec3 vColor;
out vec3 vWorld;
void main() {
  vec4 c = uView * vec4(aAt, 1.0);
  c.xy += aCorner * aSize;
  vQ = aCorner; vColor = aColor; vWorld = aAt;
  gl_Position = uProj * c;
}`,ga=`#version 300 es
precision highp float;
in vec2 vQ;
in vec3 vColor;
in vec3 vWorld;
uniform float uGain;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
out vec4 o;
${Rt}${t}
void main() {
  float r = length(vQ);
  if (r >= 1.0) discard;
  float k = (1.0 - r) * (1.0 - r);
  k = floor(k * 4.0 + bayer4(gl_FragCoord.xy) * 0.85) / 4.0;   // four steps, dithered at their edges
  o = vec4(vColor * k * uGain * fogFactorAt(vWorld), 1.0);
}`,_a=new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),va=new Float32Array([0,1]),ya=new Float32Array(3),ba=Object.freeze([[ha,ga]]),xa=class{constructor(e){this.gl=e;let[[t,n]]=ba;this.prog=c(e,t,n,`sd halo`),this.u={};for(let t of[`uView`,`uProj`,`uGain`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`])this.u[t]=e.getUniformLocation(this.prog,t);this.data=new Float32Array(384*ma),this.vao=e.createVertexArray(),e.bindVertexArray(this.vao),this.vbo=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.vbo),e.bufferData(e.ARRAY_BUFFER,this.data.byteLength,e.DYNAMIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,3,e.FLOAT,!1,36,0),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,2,e.FLOAT,!1,36,12),e.enableVertexAttribArray(2),e.vertexAttribPointer(2,1,e.FLOAT,!1,36,20),e.enableVertexAttribArray(3),e.vertexAttribPointer(3,3,e.FLOAT,!1,36,24),e.bindVertexArray(null),this.drawn=0}draw(e,t,n,r=null,i=pa.classic){let a=this.gl,o=this.u,s=this.data,c=Math.min(n?.length??0,64);if(this.drawn=0,!c||!this.prog)return!1;let l=0;for(let e=0;e<c;e++){let t=n[e];for(let e=0;e<12;e+=2)s[l++]=t.at[0],s[l++]=t.at[1],s[l++]=t.at[2],s[l++]=_a[e],s[l++]=_a[e+1],s[l++]=t.size,s[l++]=t.color[0],s[l++]=t.color[1],s[l++]=t.color[2]}return a.useProgram(this.prog),a.uniformMatrix4fv(o.uView,!1,t),a.uniformMatrix4fv(o.uProj,!1,e),a.uniform1f(o.uGain,i),a.uniform1i(o.uFogMode,r?r.mode:0),a.uniform1f(o.uFogDensity,r?.density??0),a.uniform2fv(o.uFogRange,r?.range??va),a.uniform3fv(o.uCamPos,r?.camPos??ya),a.bindVertexArray(this.vao),a.bindBuffer(a.ARRAY_BUFFER,this.vbo),a.bufferSubData(a.ARRAY_BUFFER,0,s,0,c*6*ma),a.enable(a.DEPTH_TEST),a.depthMask(!1),a.disable(a.CULL_FACE),a.enable(a.BLEND),a.blendFunc(a.ONE,a.ONE),a.drawArrays(a.TRIANGLES,0,c*6),a.bindVertexArray(null),a.depthMask(!0),a.disable(a.BLEND),a.enable(a.CULL_FACE),this.drawn=c,!0}destroy(){let e=this.gl;this.prog&&=(e.deleteBuffer(this.vbo),e.deleteVertexArray(this.vao),e.deleteProgram(this.prog),null)}},Sa=`HandheldTorchesEnemyLight`,Ca=`handheldTorchFire`,wa=Object.freeze({archive:375,record:0,fps:15}),Ta=Object.freeze({back:.4,up:.6}),Ea=3.2,Da=.02,Oa=Object.freeze({gravityAccel:-9.81,restFraction:.2,spinRate:20,restRaise:.016,audioGap:.2,baseSpeed:25}),ka=.5,Aa=Object.freeze({[y.Torch]:Zn.Torch,[y.Candle]:Zn.Candle,[y.Holy_candle]:Zn.HolyCandle}),ja=Object.freeze({[y.Torch]:`UselessItems2`,[y.Candle]:`UselessItems2`,[y.Holy_candle]:`ReligiousItems`}),Ma=(e,t,n=!1)=>new URL(Object.assign({"../../vendor/handheld-torches/Textures/112358_0-0.png":Dn,"../../vendor/handheld-torches/Textures/112358_0-0_Emission.png":In,"../../vendor/handheld-torches/Textures/112358_0-1.png":Pn,"../../vendor/handheld-torches/Textures/112358_0-1_Emission.png":Fn,"../../vendor/handheld-torches/Textures/112358_0-2.png":bn,"../../vendor/handheld-torches/Textures/112358_0-2_Emission.png":Xn,"../../vendor/handheld-torches/Textures/112358_0-3.png":xn,"../../vendor/handheld-torches/Textures/112358_0-3_Emission.png":_n,"../../vendor/handheld-torches/Textures/112358_1-0.png":Nn,"../../vendor/handheld-torches/Textures/112358_1-0_Emission.png":jn,"../../vendor/handheld-torches/Textures/112358_1-1.png":vn,"../../vendor/handheld-torches/Textures/112358_1-1_Emission.png":Mn,"../../vendor/handheld-torches/Textures/112358_1-2.png":fn,"../../vendor/handheld-torches/Textures/112358_1-2_Emission.png":ir,"../../vendor/handheld-torches/Textures/112358_1-3.png":On,"../../vendor/handheld-torches/Textures/112358_1-3_Emission.png":Sn,"../../vendor/handheld-torches/Textures/112358_1-4.png":yn,"../../vendor/handheld-torches/Textures/112358_1-4_Emission.png":gn,"../../vendor/handheld-torches/Textures/112358_10-0.png":En,"../../vendor/handheld-torches/Textures/112358_11-0.png":wn,"../../vendor/handheld-torches/Textures/112358_12-0.png":Cn,"../../vendor/handheld-torches/Textures/112358_2-0.png":Wn,"../../vendor/handheld-torches/Textures/112358_2-0_Emission.png":dn,"../../vendor/handheld-torches/Textures/112358_2-1.png":Gn,"../../vendor/handheld-torches/Textures/112358_2-1_Emission.png":Tn,"../../vendor/handheld-torches/Textures/112358_2-2.png":mn,"../../vendor/handheld-torches/Textures/112358_2-2_Emission.png":hn,"../../vendor/handheld-torches/Textures/112358_2-3.png":An,"../../vendor/handheld-torches/Textures/112358_2-3_Emission.png":tr,"../../vendor/handheld-torches/Textures/112358_2-4.png":pn,"../../vendor/handheld-torches/Textures/112358_2-4_Emission.png":kn,"../../vendor/handheld-torches/Textures/112359_0-0.png":nr,"../../vendor/handheld-torches/Textures/112359_0-1.png":zn,"../../vendor/handheld-torches/Textures/112359_0-2.png":rr,"../../vendor/handheld-torches/Textures/112359_0-3.png":er,"../../vendor/handheld-torches/Textures/112359_1-0.png":Ln,"../../vendor/handheld-torches/Textures/112359_1-1.png":Vn,"../../vendor/handheld-torches/Textures/112359_1-2.png":Hn,"../../vendor/handheld-torches/Textures/112359_1-3.png":qn})[`../../vendor/handheld-torches/Textures/${Jn}_${e}-${t}${n?`_Emission`:``}.png`],import.meta.url).href;function Na({renderer:t,audio:n=null,getTexture:r=null,uploadRecordFrame:i=null,collider:a=()=>null,foes:o=()=>[],foeSinks:s=null,makeEnemiesHostile:c=null,entity:l=null,camera:d=()=>null,inside:f=()=>!0,waterLevel:p=()=>null,pixelKeyAt:h=()=>null,settings:g=Kn,rolls:_=Math.random,say:v=()=>{},loadTexture:x=Pa,onPickedUp:w=null}={}){let T=[],E=[],D=new Map,ee=0,O=null,k=0,te=new Map,A=new Map;function j(e){return te.has(e)?te.get(e):(A.has(e)||A.set(e,(async()=>{let n=0,r=null;try{for(let i=0;i<16;i++){let a=await x(e,i).catch(()=>null);if(!a)break;t?.uploadTexture?.(Jn,`${e}#${i}`,a),e<Zn.DousedOffset&&t?.uploadEmissionTexture?.(Jn,`${e}#${i}`,a,{white:!0}),r??={w:a.width*u,h:a.height*u},n++}}catch(e){console.warn(`[dropped torches] the sprites would not load`,e)}let i={count:n,size:r};return te.set(e,i),i})()),null)}let N=()=>g(),P=()=>N().scaleTextureFactor||1;function ne(e){let n=j(e.record),r=n=>{!e.dead&&n?.count&&t?.createBillboardBatch&&(e.size={w:n.size.w/P()*(e.mirrored?-1:1),h:n.size.h/P()},e.batch=t.createBillboardBatch(Jn,e.record,e.size,[e.pos]),e.batch.frame=0,e.anim=n.count>1?new an(Jn,n.count,!1):null)};n?r(n):A.get(e.record).then(r).catch(()=>{})}function F(e){e.batch&&=(t?.destroyBillboardBatch?.(e.batch),null),e.loop&&=(e.loop.stop?.(),null)}function I(e,t){let n=Aa[e];if(n==null)return null;let r=p?.();return f?.()&&Number.isFinite(r)&&r!==1e4&&t[1]+1.25<-r*.025&&(n+=Zn.DousedOffset),n}let re=e=>e.record<Zn.DousedOffset;function L(e,t,r){let i=I(e,t);if(i==null)return null;let a={id:++ee,template:e,record:i,pos:[t[0],t[1],t[2]],time:r,batch:null,anim:null,size:null,loop:null,mirrored:_()>.5,pixelKey:f?.()?null:h?.(t)??null,dead:!1};return T.length||(O=M()),T.push(a),ne(a),re(a)&&e===y.Torch&&(a.loop=n?.loop3d?.(Qn.burning,a.pos,N().sfxVolume,{maxDistance:5,distanceModel:`linear`})??null),a}function R(e,r,i,a,o,s=Un.Right){let c=d?.()??{},u=c.right??[Math.cos(c.yaw||0),0,-Math.sin(c.yaw||0)],f=c.up??[0,1,0],p=s===Un.Right?Yn:-Yn,m=[i[0]+u[0]*p,i[1]+u[1]*p,i[2]+u[2]*p],h=I(e,m);if(h==null)return null;let g=N(),v=()=>g.throwSpread*(_()*2-1),x=$n(a,u,-g.throwAngle+v());x=$n(x,f,v());let S=Oa.baseSpeed*(b(l,`strength`)/100)*g.throwStrength*o,C={template:e,time:r,record:h,pos:m,dirStart:x,speedStart:S,speedCurrent:S,gravityDrag:.05*g.throwGravity,bounce:g.throwBounce,gravity:[0,0,0],batch:null,size:null,base:null,lastAudio:-1/0,dead:!1,acc:0,loop:null};E.push(C);let w=j(h),T=e=>{!C.dead&&e?.count&&(C.base={w:e.size.w/P(),h:e.size.h/P()},C.size={...C.base},C.batch=t?.createBillboardBatch?.(112358,h,C.size,[[0,0,0]])??null,C.batch&&(C.batch.frame=0,C.batch.origin=z(C)),C.anim=e.count>1?new an(Jn,e.count,!1):null)};return w?T(w):A.get(h).then(T).catch(()=>{}),re({record:h})&&e===y.Torch&&(C.loop=n?.loop3d?.(Qn.burning,C.pos,g.sfxVolume,{maxDistance:5,distanceModel:`linear`})??null),C}let z=e=>[e.pos[0],e.pos[1]-Math.abs(e.base?.h??0)/2,e.pos[2]];function ie(e){e.gravity=[e.gravity[0],e.gravity[1]+Oa.gravityAccel*e.gravityDrag*Da,e.gravity[2]];let t=[e.dirStart[0]*e.speedCurrent*Da+e.gravity[0],e.dirStart[1]*e.speedCurrent*Da+e.gravity[1],e.dirStart[2]*e.speedCurrent*Da+e.gravity[2]];e.base&&(e.size={w:e.base.w*Math.sin(k*Oa.spinRate),h:e.base.h});let r=Math.hypot(t[0],t[1],t[2]);if(!(r>0))return;let i=[t[0]/r,t[1]/r,t[2]/r],s=a?.(),f=s?.raycastHit?s.raycastHit(e.pos,i,r):{dist:s?.raycast?.(e.pos,i,r)??1/0,normal:null},p=Number.isFinite(f?.dist)?f.dist:1/0,m=xt(e.pos,i,o?.()??[],s,r);if(m&&m.distance<=p){let t=m.foe,r=[e.pos[0]+i[0]*m.distance,e.pos[1]+i[1]*m.distance,e.pos[2]+i[2]*m.distance];N().fire&&t?.entity&&(t.ai&&t.ai.isHostile===!1&&c?.(),t.ai?.makeEnemyHostileToAttacker?.(l,d?.()?.feet??null),C(l,t.entity,N().fireAccuracy,S(_()),_)&&B(t),n?.play3d?.(Qn.ignite,r,1)),ae(e)}else{if(Number.isFinite(p)){let t=[e.pos[0]+i[0]*p,e.pos[1]+i[1]*p,e.pos[2]+i[2]*p];if(e.speedCurrent<e.speedStart*Oa.restFraction){L(e.template,t,e.time),k-e.lastAudio>Oa.audioGap&&(n?.play3d?.(Qn.drop,t,1),e.lastAudio=k),ae(e);return}let r=f.normal??[0,1,0],a=[e.dirStart[0],e.gravity[1],e.dirStart[2]],o=a[0]*r[0]+a[1]*r[1]+a[2]*r[2];e.dirStart=[a[0]-2*o*r[0],a[1]-2*o*r[1],a[2]-2*o*r[2]],e.speedCurrent*=e.bounce,e.gravity=[0,0,0],k-e.lastAudio>Oa.audioGap&&(n?.play3d?.(Qn.drop,t,1),e.lastAudio=k);let s=(e.base?.h??0)/u*Oa.restRaise/P();e.pos=[t[0]+r[0]*s,t[1]+r[1]*s,t[2]+r[2]*s]}else e.pos=[e.pos[0]+t[0],e.pos[1]+t[1],e.pos[2]+t[2]];e.batch&&(e.batch.origin=z(e),e.batch.size=e.size),e.loop?.move?.(e.pos)}}function ae(e){e.dead=!0,e.batch&&=(t?.destroyBillboardBatch?.(e.batch),null),e.loop?.stop?.(),e.loop=null;let n=E.indexOf(e);n>=0&&E.splice(n,1)}function B(e){let t=N(),n={type:1,subType:0,key:`ContinuousDamage-Health`,durationBase:t.fireDuration,durationMod:0,durationPerLevel:1,chanceBase:t.fireChance,chanceMod:0,chancePerLevel:1,magnitudeBaseLow:t.fireDamageRange[0],magnitudeBaseHigh:t.fireDamageRange[1],magnitudeLevelBase:0,magnitudeLevelHigh:0,magnitudePerLevel:1},r=e.entity.level??1,i=s?.(e)??{hurt:t=>{e.entity.health=Math.max(0,(e.entity.health??0)-t)}};if(Vt({effects:[n],element:0,rangeType:0},r,e.entity,i,_,{entity:e.entity}),t.fireLight){let n=e.entity.activeEffects??=[],r=n.find(e=>e.kind===Ca);r?Bt(r,t.fireDuration):n.push({kind:Ca,key:Sa,roundsRemaining:t.fireDuration})}}let oe=e=>!!e?.entity?.activeEffects?.some(e=>e.kind===`handheldTorchFire`&&e.roundsRemaining>0);function se(e){let t=e.ai?.feet;if(!t)return null;let n=e.ai?.yaw??0;return[t[0]-Math.sin(n)*Ta.back,t[1]+Ta.up,t[2]-Math.cos(n)*Ta.back]}function ce(e){let n=o?.()??[];for(let a of n){let n=!a.dead&&oe(a),o=D.get(a);if(n&&!o){let e={batch:null,anim:null,pos:se(a)??[0,0,0],size:null};D.set(a,e),r?.(wa.archive)?.then(n=>{if(!D.has(a)||!n)return;let r=n.getFrameCount?.(wa.record)??1;for(let e=0;e<r;e++)i?.(wa.archive,wa.record,e);let o=n.getSize(wa.record);e.size={w:o.width*u,h:-o.height*u},e.batch=t.createBillboardBatch(wa.archive,wa.record,e.size,[[0,0,0]]),e.batch.frame=0,e.batch.origin=e.pos,e.anim=r>1?new an(wa.archive,r,!1,wa.fps):null}).catch(()=>{})}else if(!n&&o)o.batch&&t?.destroyBillboardBatch?.(o.batch),D.delete(a);else if(n&&o?.batch){let t=se(a);t&&(o.pos=t,o.batch.origin=t),o.anim&&(o.batch.frame=o.anim.tick(e))}}for(let[e,r]of[...D])n.includes(e)||(r.batch&&t?.destroyBillboardBatch?.(r.batch),D.delete(e))}function le(e){k+=e;let t=M(),n=O==null?0:Math.max(0,(t-O)*60/12);O=t;for(let t=T.length-1;t>=0;t--){let r=T[t];r.time-=n,r.time<=0?(r.template=0,r.dead=!0,F(r),T.splice(t,1)):r.batch&&r.anim&&(r.batch.frame=r.anim.tick(e))}for(let t of[...E]){for(t.acc+=e;t.acc>=.02&&!t.dead;)t.acc-=Da,ie(t);!t.dead&&t.batch&&t.anim&&(t.batch.frame=t.anim.tick(e))}ce(e)}function de(){let t=[];for(let n of T){if(!re(n))continue;let r=m(n.template),i=(r?.hitPoints??1)*20;t.push(e({x:n.pos[0],y:n.pos[1]+Math.abs(n.size?.h??0)/2+ka,z:n.pos[2],range:1+(r?.capacityOrTarget??0)*(n.time/i)},n))}for(let n of E)re(n)&&t.push(e({x:n.pos[0],y:n.pos[1]+ka,z:n.pos[2],range:m(n.template)?.capacityOrTarget??0},n));let n=l?.lightSource?We(l.lightSource):m(y.Torch)?.capacityOrTarget??14;for(let[r,i]of D)r.dead||t.push(e({x:i.pos[0],y:i.pos[1],z:i.pos[2],range:n},i));return t}let V=()=>[...T.map(e=>e.batch),...E.map(e=>e.batch),...[...D.values()].map(e=>e.batch)].filter(Boolean);function fe(){return T.filter(e=>e.batch).map(e=>({key:`droppedTorch:${e.id}`,aabb:{min:[e.pos[0]-.4,e.pos[1],e.pos[2]-.4],max:[e.pos[0]+.4,e.pos[1]+Math.abs(e.size?.h??.8),e.pos[2]+.4]},distance:ue,reach:Ea}))}let pe=e=>T.find(t=>`droppedTorch:${t.id}`===e)??null;function H(e){let t=pe(e);if(!t)return null;let n=m(t.template)?.name;return n?{title:n}:null}function me(e,t){let n=pe(e);return n?t===`grab`||t===`steal`?(he(n),!0):t===`info`||t===`dialogue`?(v(Rn.examine+(m(n.template)?.name??``).toLowerCase()),!0):!1:!1}function he(e){let t={group:ja[e.template],templateIndex:e.template};t.maxCondition=m(e.template)?.hitPoints??0,t.currentCondition=Math.ceil(e.time/20),e.template=0,e.dead=!0,F(e);let n=T.indexOf(e);return n>=0&&T.splice(n,1),w?.(t),t}function ge(){O=M();for(let e of T)F(e);T.length=0;for(let e of[...E])ae(e);for(let[,e]of D)e.batch&&t?.destroyBillboardBatch?.(e.batch);D.clear()}function _e(e){for(let t=T.length-1;t>=0;t--)T[t].pixelKey===e&&(F(T[t]),T[t].dead=!0,T.splice(t,1))}function U(e){let[n,r,i]=e;for(let e of T)e.pos[0]+=n,e.pos[1]+=r,e.pos[2]+=i,e.batch&&(t.destroyBillboardBatch(e.batch),e.batch=t.createBillboardBatch(Jn,e.record,e.size,[e.pos]),e.batch.frame=e.anim?.frame??0),e.loop?.move?.(e.pos);for(let e of E)e.pos=[e.pos[0]+n,e.pos[1]+r,e.pos[2]+i],e.batch&&(e.batch.origin=z(e)),e.loop?.move?.(e.pos);for(let[,e]of D)e.pos=[e.pos[0]+n,e.pos[1]+r,e.pos[2]+i],e.batch&&(e.batch.origin=e.pos)}function ve(e,n,r,i,a){for(let o of T){if(!(o.pos[0]>=e&&o.pos[0]<r&&o.pos[2]>=n&&o.pos[2]<i))continue;let s=a(o.pos[0],o.pos[2]);s&&(o.pos[1]+=s,o.batch&&(t.destroyBillboardBatch(o.batch),o.batch=t.createBillboardBatch(Jn,o.record,o.size,[o.pos]),o.batch.frame=o.anim?.frame??0),o.loop?.move?.(o.pos))}}let ye=(e=e=>e)=>T.filter(e=>e.template).map(t=>{let n=e(t.pos);return{position:[n[0],n[1],n[2]],time:t.time,itemTemplateIndex:t.template}});function be(e,t=e=>e){ge(),O=M();for(let n of e??[]){if(!n||Aa[n.itemTemplateIndex]==null||!(n.time>0))continue;let e=t(n.position);L(n.itemTemplateIndex,[e[0],e[1],e[2]],n.time)}}return{spawnLightSource:L,spawnLightSourceProjectile:R,tick:le,lights:de,batches:V,targets:fe,hoverName:H,activate:me,destroyAll:ge,collectPixel:_e,offsetAll:U,groundMoved:ve,snapshot:ye,restore:be,igniteFoe:B,foeBurning:oe,get dropped(){return T},get projectiles(){return E},setOnPickedUp(e){w=typeof e==`function`?e:null}}}async function Pa(e,t){if(!Bn(`112358_${e}-${t}.png`))return null;let n=await fetch(Ma(e,t));return n.ok?v(await h(new Uint8Array(await n.arrayBuffer()))):null}var Fa=Object.freeze({min:8,max:13}),Ia=1.6,La=.15,Ra=Object.freeze({min:.9,max:1.5}),za=.5,Ba=.05;function Va(e,t,n){let r=[],i=Array.from({length:t},(e,t)=>t);for(let n=t-1;n>0;n--){let t=Math.floor(e()*(n+1)),r=i[n];i[n]=i[t],i[t]=r}for(let a=0;a<t;a++){let o=n+((t>1?(i[a]+La+e()*(1-2*La))/t:e())*2-1)*Ia,s=Ra.min+e()*(Ra.max-Ra.min),c=Math.hypot(1,s),l=Fa.min+e()*(Fa.max-Fa.min);r.push({at:a*220,dir:[Math.sin(o)/c,s/c,Math.cos(o)/c],speed:l})}return r}function Ha(e,t){return{pos:[...e],dirStart:[...t.dir],speedStart:t.speed,speedCurrent:t.speed,gravity:[0,0,0],t:0,acc:0,rest:!1,bounces:0}}function Ua(e,t){if(e.rest)return`rest`;e.t+=Da,e.gravity=[e.gravity[0],e.gravity[1]+Oa.gravityAccel*Ba*Da,e.gravity[2]];let n=[0,1,2].map(t=>e.dirStart[t]*e.speedCurrent*Da+e.gravity[t]),r=Math.hypot(n[0],n[1],n[2]);if(!(r>0))return`fly`;let i=[n[0]/r,n[1]/r,n[2]/r],a=t(e.pos,i,r);if(a&&Number.isFinite(a.dist)){let t=[e.pos[0]+i[0]*a.dist,e.pos[1]+i[1]*a.dist,e.pos[2]+i[2]*a.dist];if(e.speedCurrent<e.speedStart*Oa.restFraction)return e.pos=t,e.rest=!0,`rest`;let n=a.normal??[0,1,0],r=[e.dirStart[0],e.gravity[1],e.dirStart[2]],o=r[0]*n[0]+r[1]*n[1]+r[2]*n[2];return e.dirStart=[r[0]-2*o*n[0],r[1]-2*o*n[1],r[2]-2*o*n[2]],e.speedCurrent*=za,e.gravity=[0,0,0],e.bounces++,e.pos=[t[0]+n[0]*.02,t[1]+n[1]*.02,t[2]+n[2]*.02],`bounce`}return e.pos=[e.pos[0]+n[0],e.pos[1]+n[1],e.pos[2]+n[2]],e.t>=6?(e.rest=!0,`rest`):`fly`}function Wa(e,t,n){let r=`fly`;for(e.acc+=Math.max(0,t);e.acc>=.02&&!e.rest;){e.acc-=Da;let t=Ua(e,n);t===`rest`?r=`rest`:t===`bounce`&&r!==`rest`&&(r=`bounce`)}return r}var Ga=e=>(t,n,r)=>{if(!(n[1]<0))return null;let i=(t[1]-e)/-n[1];return i>=0&&i<=r?{dist:i,normal:[0,1,0]}:null};function Ka(e,t,n){let r=Ha(e,t),i=Ga(n);for(let e=0;e<=300&&!r.rest;e++)Ua(r,i);return r.pos}var qa=.84;function Ja(e,t,n){if(!n||!Array.isArray(n.centre)||!(n.r>0)||!Number.isFinite(n.floorY))return t;let r=t=>{let r=Ka(e,t,n.floorY);return Math.hypot(r[0]-n.centre[0],r[2]-n.centre[2])<=n.r};if(r(t))return t;let i=t.speed;for(let e=0;e<10;e++){i*=qa;let e={at:t.at,dir:t.dir,speed:i};if(r(e))return e}let a=n.centre[0]-e[0],o=n.centre[2]-e[2],s=Math.hypot(a,o),c=Math.hypot(t.dir[0],t.dir[2]);return s>1e-6?{at:t.at,dir:[a/s*c,t.dir[1],o/s*c],speed:i}:{at:t.at,dir:t.dir,speed:i}}var Ya=/^[A-Za-z0-9_-]{16,40}$/,Xa=/^[a-z0-9][a-z0-9-]{2,47}$/,Za=1200,Qa=18e4,$a=(e,t)=>typeof e==`string`&&e.length>0&&e.length<=t?e:null;function eo(e){if(!e||typeof e!=`object`||Array.isArray(e))return null;let t=$a(e.name,80);return t?{name:t,rarity:typeof e.rarity==`string`&&/^[a-z]{1,16}$/.test(e.rarity)?e.rarity:null}:null}function to(e){if(!e||typeof e!=`object`||typeof e.id!=`string`||!Ya.test(e.id))return null;let t=$a(e.from,40),n=$a(e.subject,80);if(!t||!n||!Number.isSafeInteger(e.sentAt))return null;let r=e.item==null?null:eo(e.item);if(e.item!=null&&!r)return null;let i=sn(e.ware)?.id??null,a=ar(e.gift)?e.gift:null;return{id:e.id,from:t,subject:n,sentAt:e.sentAt,read:e.read===!0,item:r,claimed:r?e.claimed===!0:!1,...i?{ware:i}:{},...a?{gift:a}:{}}}function no(e){let t=to(e),n=$a(e?.body,Za);return t&&n?{...t,body:n,read:!0}:null}var ro=e=>e.filter(e=>e.item&&!e.claimed).length,io=Object.freeze({boss:!0,tier:24,luck:70}),ao=Object.freeze({store:`sd9.spoils`,day:`sd9.spoilsDay`}),oo=Object.freeze({spilled:`Your spoils spill across the arena floor.`,none:`No spoils. Your part in the fight was too small.`,gathered:`The spoils of the Last Moment are in your pack.`,granted:`Your share of the Brass Remnant's spoils is in your pack.`,recovered:`The Brass Remnant's spoils are in your pack.`}),so=e=>`sd:${e}`;function co(e){let t=typeof e==`string`?/^sd:(\d{1,9})$/.exec(e):null,n=t?Number(t[1]):NaN;return Number.isSafeInteger(n)&&n>=1?n:null}function lo(e,t=io){let n=Yt(t);return e()*n.rare<n.legendary?`legendary`:`rare`}function uo(e,t,n){return en(e,t,n),e.isIdentified=!0,{item:e,tier:e.rarity??t}}function fo(e,t){let n=f(e>>>0),r=Math.max(1,Math.floor(Number(t)||1)),i=Math.round(400*r*(.8+.4*n())),a=[];a.push(uo(wt(r,n),n()<.125?`legendary`:`rare`,n));for(let e=0;e<2;e++)a.push(uo(wt(r,n),lo(n),n));Xt(a.map(e=>e.item),n);let o=rn(n);o&&a.push({item:o,tier:o.rarity});let s=nn(n);s&&a.push({item:s,tier:s.rarity});let c=kt(`abyss`,n);$t(a.map(e=>e.item),n),Zt(a.map(e=>e.item),n);let l=At(`abyss`,n);return Qt(a.map(e=>e.item),n),{gold:i,pieces:a,card:c,gems:l}}function po(e,t){let n=f((e>>>0^24301)>>>0),r=()=>x[Math.floor(n()*x.length)],i=fo(e,t),a=i.pieces.map(e=>({kind:`item`,item:e.item,tier:e.tier,record:r()})),o={kind:`gold`,gold:i.gold,tier:`common`,record:r()},s=i.card?[{kind:`item`,item:i.card,tier:`aetheric`,record:r()}]:[],c=i.gems.map(e=>({kind:`item`,item:e,tier:`common`,record:r()}));return[...a,...s,...c,o]}var mo=.1;Object.freeze({store:`eg.spoils`,day:`eg.spoilsDay`});var ho=Object.freeze({spilled:`The Redoubt's spoils spill from the beacon.`,gathered:`The Redoubt's spoils are in your pack.`,granted:e=>`Your spoils from Redoubt ${e} are in your pack.`,goldOnly:e=>`You already took Redoubt ${e} this week. You get its gold, and each of its Reliquaries gives 20 lumen.`,opened:e=>e===1?`Your Reliquary opens: its spoils are in your pack.`:`Your ${e} Reliquaries open: their spoils are in your pack.`,guest:`Add a username to keep the Spire's spoils. Its gold is yours.`,recovered:`The Spire's spoils are in your pack.`}),go=(e,t)=>`eg:${e}:${t}`;function _o(e,t,n){return en(e,t,n),e.isIdentified=!0,{item:e,tier:e.rarity??t}}var vo=(e,t)=>200*Math.max(1,e)*Math.min(3,1+mo*(Math.max(1,t|0)-1));function yo(e,t,n,r){let i=f(e>>>0),a=Math.round(vo(t,n)*(.8+.4*i())),o=[];o.push(_o(wt(t,i),i()<Wt(n)?`legendary`:`rare`,i));let s=1+Math.min(2,Math.floor(i()*3));for(let e=0;e<s;e++)o.push(_o(wt(t,i),mt(i,Qe),i));let c=i();if(r.panoply){let e=tn(()=>c);e&&o.push({item:e,tier:e.rarity})}let l=i()*16<1&&r.lord?Ct(r.lord,t,i):null;l&&o.push({item:l,tier:l.rarity}),Xt(o.map(e=>e.item),i);let u=r.lord?kt(r.lord,i):null;$t(o.map(e=>e.item),i),Zt(o.map(e=>e.item),i);let d=At(`gate`,i);return Qt(o.map(e=>e.item),i),{gold:a,pieces:o,card:u,gems:d}}function bo(e,t,n,{lord:r=``,pity:i=[],goldOnly:a=!1}={}){let o=Math.max(1,Math.floor(Number(t)||1)),s=[];for(let t=0;t<qt(n);t++)if(a){let r=f(Gt(e,t));s.push({gold:Math.round(vo(o,n)*(.8+.4*r())),pieces:[],card:null,gems:[]})}else s.push(yo(Gt(e,t),o,n,{lord:r,panoply:i.includes(t)||Ut(e>>>0,n,t)}));return s}function xo(e,t,n,r={}){return To(e,bo(e,t,n,r),r.goldOnly?null:Co(r.embers))}var So=2001,Co=e=>Number.isSafeInteger(e)&&e>0?Object.assign(Ke(),{stackCount:Math.min(e,So)}):null,wo=(e,t)=>Number.isSafeInteger(t?.seed)&&t.seed>=0?t.seed>>>0:(e?.c??0)>>>0;function To(e,t,n=null){let r=f((e>>>0^24301)>>>0),i=()=>x[Math.floor(r()*x.length)],a=[];for(let e of t){for(let t of e.pieces)a.push({kind:`item`,item:t.item,tier:t.tier,record:i()});let t={kind:`gold`,gold:e.gold,tier:`common`,record:i()};e.card&&a.push({kind:`item`,item:e.card,tier:`aetheric`,record:i()});for(let t of e.gems)a.push({kind:`item`,item:t,tier:`common`,record:i()});a.push(t)}return n&&a.push({kind:`item`,item:n,tier:`artifact`,record:i()}),a}var Eo=(e,t)=>Gt(e>>>0,16+t),Do=(e,t,n)=>Kt(e>>>0,16+n)*Ht(t)<2,Oo=e=>`eg:${e}:rl`;function ko(e,t,n){let r=Math.max(1,Math.floor(Number(t)||1)),i=(Array.isArray(n)?n:[]).filter(e=>Number.isSafeInteger(e)&&e>=1).slice(0,64);return To(Eo(e,65535),i.map((t,n)=>yo(Eo(e,n),r,t,{panoply:Do(e,t,n)})))}function Ao(e,t,n){if(e?.q!==`x`||!Number.isSafeInteger(e.c)||typeof e.b!=`string`)return null;let r=(Array.isArray(t?.rl)?t.rl:[]).filter(e=>Number.isSafeInteger(e)&&e>=1).slice(0,64);if(!r.length)return null;let i=wo(e,t);return{day:Oo(e.b),roll:()=>ko(i,n,r),text:ho.opened(r.length),n:r.length}}var jo=`lost-`,Mo=6912e5,No=Object.freeze([`post-needs-account`,`lost-pieces`,`lost-item`,`lost-spent`,`lost-full`,`body`,`not-found`,`method`]);if(!Xa.test(((e,t)=>`${jo}${e.key}-${t}`)({key:`eg-${`f`.repeat(16)}-99999`},31)))throw Error(`LOST-SPOILS: a batch past the post's shape`);var Po=.022,Fo=1.1,Io=38121;function Lo(e,t){let n=Math.min(Po,Fo/Math.max(1,e,t));return{w:Math.max(1,e)*n,h:Math.max(1,t)*n}}var Ro=`spoil:`,zo=`spoilGold:`,Bo=.45,Vo=.5,Ho=Object.freeze({range:5,k:1.3,up:.6}),Uo=`wb5.spoils`,Wo=Object.freeze({store:Uo,day:`wb5.spoilsDay`}),Go=`artifact`,Ko=Object.freeze({gold:e=>`You take ${e} gold pieces.`,item:(e,t)=>t&&t!==`common`?`You take ${e} (${Jt[t]?.label??t}).`:`You take ${e}.`,gathered:`The spoils of the Burning Court are in your pack.`,goldName:e=>`${e} Gold Pieces`,granted:`Your share of the Burning Court's spoils is in your pack.`,rite:`An ember from the broken rite is in your pack.`});function qo(e,t,n=null){let r=f((e^24301)>>>0),i=()=>x[Math.floor(r()*x.length)];if(n?.x===`rite`)return[{kind:`item`,item:Ke(),tier:Go,record:i()}];let a=nt(e,t,n?.p??0),o=a.pieces.length-(a.portent??0),s=a.pieces.map((e,t)=>({kind:`item`,item:e.item,tier:e.tier,record:e.tier===`gilded`||t>=o?null:i()})),c={kind:`item`,item:a.sigil,tier:Go,record:i()},l={kind:`gold`,gold:a.gold,tier:`common`,record:i()},u=a.card?[{kind:`item`,item:a.card,tier:`aetheric`,record:i()}]:[],d=(a.gems??[]).map(e=>({kind:`item`,item:e,tier:`common`,record:i()}));for(let e of s)e.record===null&&(e.record=i());return[...s,...u,...d,c,...n?.r===1?[{...c,item:Ke()}]:[],l]}var Jo=e=>{let t=globalThis.navigator?.locks;return t?.request?t.request(`wb5.spoils`,()=>e()):Promise.resolve().then(e)};function Yo(e){let t=new Map;return{get(n){if(t.has(n))return t.get(n);try{let t=e?.getItem?.(n);return t?JSON.parse(t):null}catch{return null}},set(n,r){try{if(!e?.setItem)throw Error(`no storage`);e.setItem(n,JSON.stringify(r)),t.delete(n)}catch{t.set(n,JSON.parse(JSON.stringify(r??null)))}},hold(e,n){t.set(e,JSON.parse(JSON.stringify(n??null)))},persisted:e=>!t.has(e),remove(n){t.delete(n);try{e?.removeItem?.(n)}catch{}}}}var Xo=Object.freeze([]),Zo=(e,t)=>Math.max(1,Math.min(Math.max(1,e|0),Number.isSafeInteger(t)&&t>=1?t:1/0)),Qo=5e3,$o=(e,t)=>`${e}:${t??``}`,es=3e4,ts=18e5,ns=2e4,rs=Object.freeze({mailed:()=>l(`spoils.lost.mailed`,`What you left on the floor will wait for you in your mailbox, beside the hourglass in the pause menu.`),back:()=>l(`spoils.lost.back`,`What you left on the floor could not be sent to your mailbox, so it is in your pack.`)}),is=e=>Array.isArray(e?.mail)?e.mail.filter(e=>e&&Number.isSafeInteger(e.i)&&e.piece?.kind===`item`):[],as=e=>Array.isArray(e)?e:e&&typeof e==`object`?[e]:[],os=(e,t,n)=>t!=null&&[...e??[]].some(e=>e?.characterId===t&&(e.dateAndTime?.realTime??0)>n);function ss(e){if(e?.kind===`gold`)return Number.isSafeInteger(e.gold)&&e.gold>0?{...e}:null;let t=e?.kind===`item`?g(e.item):null;return t&&at([t]),t?{...e,item:t}:null}function cs(e,t,{who:n=null,saves:r=[],onHanded:i=null,key:a=Uo,inSave:o=null}={}){let s=null;try{s=e.get(a)}catch{s=null}if(!s)return 0;let c=[...r??[]],l=as(s),u=[],d=0;for(let e of l)if(e&&typeof e==`object`&&Array.isArray(e.pieces)&&Number.isFinite(e.at)){if(e.who!=null&&e.who!==n)u.push(e);else if(!(e.v!==2&&os(c,e.who??n,e.at))){if(e.v===2&&o?.includes(e.id))u.push(e),i?.(e);else{for(let n of e.pieces){let e=ss(n);e&&(t(e),d++)}u.push(e),e.v===2&&i?.(e)}}}if(u.length!==l.length||!Array.isArray(s))try{u.length?e.set?.(a,u):e.remove(a)}catch{}return d}function ls({renderer:t=null,gl:n=null,getTexture:r=null,uploadRecordFrame:i=null,audio:a=null,ray:o,now:s,take:c,say:l=()=>{},store:u=null,who:d=()=>null,wall:p=()=>Date.now(),iconOf:m=null,gathered:h=Ko.gathered,onSpent:g=()=>{},keys:v=Wo,recordsMax:y=8,itemName:b=e=>e?.name??`Something`,me:x=()=>null,mail:S=null,later:C=(e,t)=>globalThis.setTimeout?.(e,t)}){let w=v.store,T=v.day,E=null;try{n&&(E=new ln(n))}catch(e){console.warn(`[gate] the spoils' glow would not build`,e?.message??e),E=null}let D=null,ee=0,O=null,k=[],te=o,A=[],j=0,M=null,N=null,P=[],ne=(e,t)=>{try{u?.set(e,t)}catch{}},F=e=>{try{return u?.get(e)??null}catch{return null}},I=new Map,re=new Map,L=null,R=`${T}.owed`,z=()=>{let e=F(R);return Array.isArray(e)?e.filter(e=>e&&typeof e==`object`&&e.d!=null):[]},ie=()=>{try{return x()??null}catch{return null}},ae=e=>{let t=ie();return!e||t==null||t===e},B=(e,t=``)=>{let n=!1;if(ae(t))try{n=g(e)!==!1}catch{n=!1}if(!n){let n=z();n.some(n=>n.d===e&&n.a===t)||ne(R,[...n,{d:e,a:t}].slice(-32))}},oe=new Set;function se(e,t){if(oe.has($o(e,t)))return!0;let n=F(T);return n===e||Array.isArray(n)&&(n.includes($o(e,t))||n.includes($o(e,`*`)))}function ce(e,t){if(oe.has($o(e,t)))return!0;let n=F(T);return Array.isArray(n)&&n.includes($o(e,t))}function le(e){let t=e.filter(e=>!is(e).length).length-y;return t<=0?e:e.filter(e=>is(e).length>0||t--<=0)}function de(e,t){let n=as(F(w)),r=null,i=[];for(let a of n){if(a?.id!==e||r){i.push(a);continue}r=a;let n=t(a);n&&i.push(n)}if(!r)return null;if(i.length)ne(w,i);else try{u?.remove(w)}catch{}return r}function V(e,t,n,r=d()){oe.add($o(e,t));let i=r,a=p(),o=`${e}:${i??``}:${a}`,s=as(F(w)).filter(t=>t&&(t.day!==e||t.who!==i));ne(w,le([...s,{v:2,id:o,day:e,at:a,who:i,pieces:n}]));let c=u?.persisted?.(w)??!0,l=F(T),f=[...Array.isArray(l)?l:Number.isSafeInteger(l)?[$o(l,`*`)]:[],$o(e,t)].slice(-32);if(c)ne(T,f),B(e,t);else{try{u?.hold?.(T,f)}catch{}re.set(o,{day:e,acct:t})}return o}function fe(){M||N||!r||(N=Promise.resolve().then(()=>r(216)).then(e=>{M=e??null},()=>{M=null}))}function pe(e){e.sprite||e.piece.kind!==`item`||!m||!t?.uploadTexture?e.sprite??=`none`:(e.sprite=`asked`,Promise.resolve().then(()=>m(e.piece.item)).then(n=>{if(!n?.colors||!(n.width>0)||!(n.height>0)){e.sprite=`none`;return}let r=`icon:${n.key??A.indexOf(e)}`;t.uploadTexture(Io,r,n),e.sprite={record:r,...Lo(n.width,n.height)}},()=>{e.sprite=`none`}))}function H(e){let n=e.sprite&&typeof e.sprite==`object`;if(e.batch&&!n==!e.batchIcon)return e.batch;if(e.batch&&=(t?.destroyBillboardBatch?.(e.batch),null),!t?.createBillboardBatch)return null;try{if(n)e.batch=t.createBillboardBatch(Io,e.sprite.record,{w:e.sprite.w,h:e.sprite.h},[[0,0,0]]),e.h=e.sprite.h;else{if(!M)return null;t.textures?.has?.(`216_${e.piece.record}#0`)||i?.(216,e.piece.record,0);let n=on(M,e.piece.record);e.batch=t.createBillboardBatch(216,e.piece.record,n,[[0,0,0]]),e.batch.frame=0,e.h=n.h}e.batchIcon=n,e.batch.origin=[...e.fly.pos]}catch{e.batch=null}return e.batch}function me(e){e.taken||(e.taken=!0,c(e.piece),l(e.piece.kind===`gold`?Ko.gold(e.piece.gold):Ko.item((e=>Ue(e)?Be(e):e.name)(e.piece.item),e.piece.tier)),e.batch&&=(t?.destroyBillboardBatch?.(e.batch),null),L&&A.every(e=>e.taken)&&(I.set(L,{who:d(),day:D?.day}),L=null))}let he=new Set,ge=null,_e=0,U=e=>{try{(S?.say??l)(e)}catch{}},ve=(e=es)=>{if(S&&!ge)try{ge=C(()=>{ge=null,Se().catch(()=>{})},e)??null}catch{ge=null}};function ye(e){let n=e.filter(e=>e.piece.kind===`item`);if(!S||!L||!D||!n.length)return[];let r=!1;try{r=S.ready()&&ae(D.acct)}catch{r=!1}if(!r||u?.persisted?.(w)===!1)return[];let i=new Map(n.map(e=>[A.indexOf(e),e])),a=D.acct??``;if(!de(L,e=>({...e,acct:a,pieces:(e.pieces??[]).filter((e,t)=>!i.has(t)),mail:[...is(e),...[...i].map(([e,t])=>({i:e,piece:t.piece}))],mailAt:p()})))return[];for(let e of n)e.taken=!0,e.batch&&=(t?.destroyBillboardBatch?.(e.batch),null);return n}function be(e,t){let n=new Set(t.map(e=>e.i));de(e,e=>{let t=is(e).filter(e=>!n.has(e.i));if(t.length)return{...e,mail:t};let{mail:r,mailAt:i,...a}=e;return a.pieces?.length?a:null});try{S?.sent?.()}catch{}}function xe(e){let t=as(F(w)).find(t=>t?.id===e);if(!t||t.who!=null&&t.who!==d())return!1;let n=is(t);de(e,e=>{let{mail:t,mailAt:r,...i}=e;return{...i,pieces:[...i.pieces??[],...n.map(e=>e.piece)]}});for(let e of n){let t=ss(e.piece);t&&c(t)}return I.set(e,{who:d(),day:t.day}),U(rs.back()),!0}async function Se(){if(!S)return 0;let e=0,t=0;for(let n of as(F(w))){let r=is(n);if(!r.length)continue;if(he.has(n.id)){e++;continue}let i=!(p()-(Number(n.mailAt)||0)<Mo),a=`refused`;if(!i){if(!ae(n.acct)){e++;continue}he.add(n.id);try{a=await S.send({day:n.day,pieces:r.map(e=>({i:e.i,item:e.piece.item}))})}catch{a=`later`}finally{he.delete(n.id)}}a===`ok`?(be(n.id,r),t++):a===`refused`&&xe(n.id)||e++}return t?_e=0:e&&_e++,e&&ve(Math.min(ts,es*2**Math.max(0,_e-1))),e}function Ce(){let e=A.filter(e=>!e.taken),t=ye(e);return A.forEach(e=>me(e)),L&&=(I.set(L,{who:d(),day:D?.day}),null),D=null,A=[],k=[],e.length>t.length&&l(h),t.length&&(U(rs.mailed()),Se().catch(()=>{})),e.length}S&&ve(ns);function we(e){if(typeof e!=`string`||!A.length)return null;let t=e.startsWith(zo);if(!t&&!e.startsWith(`spoil:`))return null;let n=Number(e.slice(t?10:6)),r=Number.isInteger(n)?A[n]:null;return!r||r.taken||!r.fly.rest||r.piece.kind===`gold`!==t?null:r}return{take(e){c(e)},resendSpent(){let e=z();if(!e.length)return 0;let t=e.filter(e=>{if(!ae(e.a))return!0;try{return g(e.d)===!1}catch{return!0}});if(t.length!==e.length){if(t.length)ne(R,t);else try{u?.remove(R)}catch{}}return t.length},spew({day:e,seed:t,level:n,at:r,bearing:i,acct:a=``,keep:c=null,claims:l=null,roll:u=null}){if(se(e,a))return ce(e,a)&&B(e,a),!1;D&&Ce(),D={day:e,acct:a},ee=s(),j=ee,O=[...r];let d=typeof u==`function`?u():qo(t>>>0,Math.max(1,n|0),l);k=Va(f((t>>>0^23130)>>>0),d.length,i),c&&(k=k.map(e=>Ja(O,e,c)));let p=c&&Number.isFinite(c.floorY)?Ga(c.floorY):null;te=p?(e,t,n)=>o?.(e,t,n)??p(e,t,n):o,A=d.map((e,t)=>({piece:e,fly:Ha(O,k[t]),left:!1,restAt:0,taken:!1,batch:null,sprite:null,batchIcon:!1,h:0,target:null})),L=V(e,a,d),fe();for(let e of A)pe(e);return!0},grant({day:e,seed:t,level:n,acct:r=``,roll:i=null,text:a=Ko.granted,owner:o=void 0,kept:s=null,claims:u=null}){if(se(e,r))return ce(e,r)&&B(e,r),!1;let f=typeof i==`function`?i():qo(t>>>0,Math.max(1,n|0),u);if(o!==void 0&&o!==d())return V(e,r,f,o),s&&l(s),!0;let p=V(e,r,f);for(let e of f)c(e);return I.set(p,{who:d(),day:e}),l(a),!0},loaded(e){let t=0;for(let[n,r]of I)r.who===e&&(I.delete(n),t++);return t},adopt(e){let t=typeof e==`string`?{id:e}:e;t?.id&&I.set(t.id,{who:t.who??d(),day:t.day})},heldIds(e){return[...I].filter(([,t])=>t.who===e).map(([e])=>e)},saved(e,t=null){if(e==null||!I.size)return 0;let n=new Set([...I].filter(([n,r])=>r.who===e&&(!t||t.includes(n))).map(([e])=>e));if(!n.size)return 0;let r=as(F(w)),i=r.flatMap(e=>e&&n.has(e.id)?is(e).length?[{...e,pieces:[]}]:[]:[e]),a=r.filter(e=>e&&n.has(e.id)).length;if(a){if(i.length)ne(w,i);else try{u?.remove(w)}catch{}}for(let e of n){I.delete(e);let t=re.get(e);if(t){re.delete(e);let n=F(T);ne(T,[...Array.isArray(n)?n:[],$o(t.day,t.acct)].filter((e,t,n)=>n.indexOf(e)===t).slice(-32)),B(t.day,t.acct)}}return a},frame(e=null){if(!D)return;let t=s(),n=Math.max(0,Math.min(.1,(t-j)/1e3));j=t,fe(),A.forEach((r,i)=>{if(r.taken)return;if(!r.left){if(t-ee<k[i].at)return;r.left=!0}if(!r.fly.rest){let i=Wa(r.fly,n,te);if((i===`bounce`||i===`rest`)&&a?.play3d?.(Qn.drop,[...r.fly.pos],1,{maxDistance:24}),r.fly.rest){r.restAt=t,(Jt[r.piece.tier]?.rank??0)>=Jt.rare.rank&&a?.play3d?.(_.MakeItem,[...r.fly.pos],1,{maxDistance:30});try{e?.(r.fly.pos,r.piece.tier,r.piece.kind)}catch{}}}let o=H(r);o&&(o.origin[0]=r.fly.pos[0],o.origin[1]=r.fly.pos[1],o.origin[2]=r.fly.pos[2])})},targets(){return A.length?(P.length=0,A.forEach((e,t)=>{if(!e.taken&&e.left&&e.fly.rest){if(e.target)e.h>0&&(e.target.aabb.max[1]=e.target.aabb.min[1]+Math.max(Vo,e.h));else{let[n,r,i]=e.fly.pos,a=Math.max(Vo,e.h||0);e.target={key:`${e.piece.kind===`gold`?zo:Ro}${t}`,aabb:{min:[n-Bo,r,i-Bo],max:[n+Bo,r+a,i+Bo]},distance:ue,reach:vt}}P.push(e.target)}}),P):Xo},nameOf(e){let t=we(e);if(!t)return null;if(t.piece.kind===`gold`)return{title:Ko.goldName(t.piece.gold)};let n=t.piece.tier&&t.piece.tier!==`common`?Jt[t.piece.tier]?.label:null;return{title:b(t.piece.item),subs:n?[n]:[]}},contentsOf(e){let t=we(e);return t&&t.piece.kind===`item`?[t.piece.item]:null},pick(e){let t=we(e);return t?(me(t),!0):!1},batches:()=>A.length?A.filter(e=>e.batch&&!e.taken&&e.left).map(e=>e.batch):Xo,lights(){if(!A.length)return Xo;let t=[];for(let n of A){if(n.taken||!n.fly.rest||(Jt[n.piece.tier]?.rank??0)<Jt.rare.rank)continue;let r=un(n.piece.tier),i=Ho.k*Math.min(1,(s()-n.restAt)/400);t.push(e({x:n.fly.pos[0],y:n.fly.pos[1]+Ho.up,z:n.fly.pos[2],range:Ho.range,color:r.map(e=>e*i)},n))}return t},drawPass(e,t,n,r,i=null){if(!E||!A.length)return!1;let a=s(),o=A.filter(e=>!e.taken&&e.fly.rest).map(e=>({root:[e.fly.pos[0],e.fly.pos[1]+e.h,e.fly.pos[2]],tier:e.piece.tier,alpha:Math.min(1,(a-e.restAt)/400)}));return E.draw(o,e,t,n,r,i),E.drawn>0},gather:Ce,mailOwed:()=>Se(),state:()=>({day:D?.day??null,pieces:A.map(e=>({kind:e.piece.kind,tier:e.piece.tier,left:e.left,rest:e.fly.rest,taken:e.taken,pos:[...e.fly.pos],icon:!!e.batchIcon,h:e.h}))})}}var us=1500,ds=6e4,fs=1e3,ps=1120,ms=Object.freeze({title:`Damage Dealt`,sub:(e,t)=>`${e} has fallen - ${t} ${t===1?`challenger`:`challengers`}`,head:Object.freeze([`#`,`Challenger`,`Damage`,`Share`,`Blows`,`Best`,`Crystals`,`Falls`]),host:`Host`,heal:`Healed`,level:e=>`Lv ${e}`,you:`(you)`,more:e=>`and ${e} more`}),hs=e=>String(Math.max(0,Math.round(Number(e)||0))).replace(/\B(?=(\d{3})+(?!\d))/g,`,`),gs=(e,t)=>{if(!(t>0)||!(e>0))return`0%`;let n=e/t*100;return n<1?`<1%`:`${Math.round(n)}%`},_s=(e,t)=>typeof e==`string`&&typeof t==`string`&&e.trim().toLowerCase()===t.trim().toLowerCase()&&e.trim()!==``;function vs(e,{boss:t=`The Warden`,me:n=null,since:r=0,now:i=0,crystals:a=ms.head[6],theme:o=null}={}){let s=Array.isArray(e?.dm)?e.dm:null;if(!s||!s.length)return null;let c=i-r;if(!(c>=1500)||c>=61500)return null;let l=c-us,u=Math.min(1,l/250,(ds-l)/fs),d=s.reduce((e,t)=>e+(t.d>0?t.d:0),0),f=s[0].d>0?s[0].d:0,p=s.some(e=>e.a!==void 0),m=s.some(e=>e.hl!==void 0),h=(e,t)=>({rank:t+1,name:e.n,level:ms.level(e.l),damage:hs(e.d),frac:f>0?Math.max(0,Math.min(1,e.d/f)):0,share:gs(e.d,d),blows:hs(e.h),best:hs(e.b),crystals:hs(e.x),falls:hs(e.f),mine:_s(e.n,n),...p?{host:hs(e.a??0)}:{},...m?{heal:hs(e.hl??0)}:{}}),g=s.slice(0,10).map(h),_=s.findIndex(e=>_s(e.n,n)),v=_>=10?h(s[_],_):null,y=Math.max(Number.isSafeInteger(e.n)?e.n:0,s.length),b=y-g.length-+!!v;return{key:`${a}:${s.length}:${s.map(e=>`${e.n}|${e.l}|${e.d}|${e.x}|${e.h}|${e.b}|${e.f}|${e.a??``}|${e.hl??``}`).join(`;`)}:${_}:${y}`,alpha:Math.round(u*100)/100,entering:l<ps,title:ms.title,sub:ms.sub(t,y),hosted:p,healed:m,head:(e=>m?[...e,p?ms.host:``,ms.heal]:p?[...e,ms.host]:e)(a===ms.head[6]?ms.head:ms.head.map((e,t)=>t===6?a:e)),theme:typeof o==`string`&&/^[a-z]+$/.test(o)?o:null,rows:g,mine:v,more:b>0?ms.more(b):``}}var ys=`dagger-gate-damage-style`,bs=`
.wb-dmg-chart { position: fixed; right: 18px; bottom: max(96px, 14vh); z-index: 31; pointer-events: none; box-sizing: border-box;
  width: 540px; max-width: calc(100vw - 32px); padding: 10px 14px 9px; font: 600 13px 'Cormorant', Georgia, serif; letter-spacing: 0.03em;
  color: #f3d9c4; background: linear-gradient(180deg, rgba(34,6,3,0.93), rgba(14,3,2,0.9)); border: 1px solid rgba(255,120,60,0.6);
  box-shadow: 0 0 22px rgba(0,0,0,0.85), inset 0 0 18px rgba(120,20,6,0.45); text-shadow: 0 0 3px #000; font-variant-numeric: lining-nums tabular-nums; }
/* AUDIT SD IV (T4): the message line over the chart while it stands - the collapse's first readout and the way home's
   word stood under its corner on a phone and on a laptop, its sixty seconds after the kill (gateMarksView.js's own rule) */
body:has(.wb-dmg-chart:not([style*="display: none"])) .hudmid { z-index: 32; }
.wb-dmg-title { font-size: 12px; letter-spacing: 0.22em; text-transform: uppercase; color: #ff8a4a; text-align: center; }
.wb-dmg-sub { font-size: 15px; text-align: center; margin: 1px 0 7px; color: #ffe2c8; }
.wb-dmg-row { display: grid; grid-template-columns: 20px minmax(0, 1fr) 60px 46px 46px 44px 62px 42px; column-gap: 6px; align-items: center;
  padding: 2px 4px; min-height: 22px; }
.wb-dmg-head { font-size: 10px; letter-spacing: 0.06em; text-transform: uppercase; color: #c9a78a; min-height: 14px; padding-bottom: 3px;
  border-bottom: 1px solid rgba(255,120,60,0.3); margin-bottom: 2px; }
.wb-dmg-row > div { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: right; }
.wb-dmg-row > .wb-dmg-rank { text-align: center; color: #c9a78a; }
.wb-dmg-row > .wb-dmg-who { text-align: left; }
.wb-dmg-line { display: flex; align-items: baseline; min-width: 0; }
.wb-dmg-name { font-size: 13px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wb-dmg-lv { flex: none; font-size: 10.5px; opacity: 0.75; margin-left: 5px; font-weight: 500; }
.wb-dmg-you { flex: none; font-size: 10.5px; color: #ffd27a; margin-left: 5px; }
.wb-dmg-you:empty { display: none; }
.wb-dmg-track { height: 4px; margin-top: 2px; background: rgba(255,255,255,0.08); border-radius: 0 2px 2px 0; }
.wb-dmg-fill { height: 100%; width: 0; background: #ff7a3a; border-radius: 0 2px 2px 0; }
.wb-dmg-num { font-size: 12.5px; }
.wb-dmg-mine { outline: 1px solid rgba(255,210,122,0.75); background: rgba(255,190,90,0.10); }
/* AUDIT SD II (L6 F11): the Brass Remnant's chart in the Hour's brass, not Dagon's fire */
.wb-dmg-chart.wb-dmg-brass { color: #f2e6c8; background: linear-gradient(180deg, rgba(30,22,6,0.93), rgba(12,9,3,0.9)); border-color: rgba(230,190,90,0.6); }
.wb-dmg-chart.wb-dmg-brass .wb-dmg-title { color: #f0c060; }
.wb-dmg-chart.wb-dmg-brass .wb-dmg-fill { background: #e8b84a; }
.wb-dmg-gap { height: 6px; }
.wb-dmg-more { font-size: 11px; text-align: center; opacity: 0.8; margin-top: 4px; font-style: italic; }
.wb-dmg-row > .wb-dmg-host { display: none; }
.wb-dmg-chart.wb-dmg-hosted { width: 590px; }
.wb-dmg-hosted .wb-dmg-row { grid-template-columns: 20px minmax(0, 1fr) 60px 46px 46px 44px 62px 42px 46px; }
.wb-dmg-hosted .wb-dmg-row > .wb-dmg-host { display: block; }
.wb-dmg-row > .wb-dmg-heal { display: none; }
.wb-dmg-chart.wb-dmg-healed { width: 596px; }
.wb-dmg-healed .wb-dmg-row { grid-template-columns: 20px minmax(0, 1fr) 60px 46px 46px 44px 62px 42px 56px; }
.wb-dmg-chart.wb-dmg-hosted.wb-dmg-healed { width: 646px; }
.wb-dmg-hosted.wb-dmg-healed .wb-dmg-row { grid-template-columns: 20px minmax(0, 1fr) 60px 46px 46px 44px 62px 42px 46px 56px; }
.wb-dmg-healed .wb-dmg-row > .wb-dmg-heal { display: block; }
/* WB13c: THE ENTRANCE - row after row, each bar growing from nothing */
.wb-dmg-in .wb-dmg-row:not(.wb-dmg-head), .wb-dmg-in .wb-dmg-more { animation: wb-dmg-row-in 220ms ease-out both; }
.wb-dmg-in .wb-dmg-fill { transform-origin: left center; animation: wb-dmg-fill-in 600ms cubic-bezier(.2,.7,.3,1) both; }
${Array.from({length:13},(e,t)=>`.wb-dmg-in > :nth-child(${t+4}), .wb-dmg-in > :nth-child(${t+4}) .wb-dmg-fill { animation-delay: ${t*40}ms; }`).join(`
`)}
@keyframes wb-dmg-row-in { from { opacity: 0; transform: translateX(10px); } }
@keyframes wb-dmg-fill-in { from { transform: scaleX(0); } }
/* WB13c: beside the party's frames where the screen holds both, never over them */
@media (min-width: 900px) {
  body:has(.dfparty:not([style*="display: none"])) .wb-dmg-chart { right: 220px; }
}
/* WB13c: on a phone held upright the party's frames hold the foot on the right - with them up, the chart stands where
   his bar was */
@media (max-width: 560px) {
  body:has(.dfparty:not([style*="display: none"])) .wb-dmg-chart { top: 72px; bottom: auto; }
}
/* WB13c: Blows and Best fold away under 1000px (ten columns at 9px in the Plus face) */
@media (max-width: 1000px) {
  .wb-dmg-chart { width: 440px; }
  .wb-dmg-row { grid-template-columns: 20px minmax(0, 1fr) 60px 46px 62px 42px; }
  .wb-dmg-row > .wb-dmg-blows, .wb-dmg-row > .wb-dmg-best { display: none; }
  .wb-dmg-chart.wb-dmg-hosted { width: 490px; }
  .wb-dmg-hosted .wb-dmg-row { grid-template-columns: 20px minmax(0, 1fr) 60px 46px 62px 42px 46px; }
  .wb-dmg-chart.wb-dmg-healed { width: 496px; }
  .wb-dmg-healed .wb-dmg-row { grid-template-columns: 20px minmax(0, 1fr) 60px 46px 62px 42px 56px; }
  .wb-dmg-chart.wb-dmg-hosted.wb-dmg-healed { width: 546px; }
  .wb-dmg-hosted.wb-dmg-healed .wb-dmg-row { grid-template-columns: 20px minmax(0, 1fr) 60px 46px 62px 42px 46px 56px; }
}
/* WB13c: a phone held sideways is narrow too - 844 wide, it had the desk's grid */
@media (max-width: 640px), (max-height: 480px) {
  .wb-dmg-chart { width: 340px; }
  .wb-dmg-row { grid-template-columns: 18px minmax(0, 1fr) 58px 44px 40px; }
  .wb-dmg-row > .wb-dmg-blows, .wb-dmg-row > .wb-dmg-best, .wb-dmg-row > .wb-dmg-cx { display: none; }
  .wb-dmg-chart.wb-dmg-hosted { width: 340px; }
  /* AUDIT WB11 C9/U5: a Legion-Lord night's chart keeps its Host column on a narrow screen, in the place of the falls
     (it folded away whole, and the patch's word was a Host column on those nights) - wider than the falls', for a
     host's five figures in the pixel face */
  .wb-dmg-hosted .wb-dmg-row { grid-template-columns: 18px minmax(0, 1fr) 58px 44px 50px; }
  .wb-dmg-hosted .wb-dmg-row > .wb-dmg-falls { display: none; }
  .wb-dmg-hosted .wb-dmg-row > .wb-dmg-host { display: block; }
  /* GATE-HEAL: what each healed keeps its column on a narrow screen too, in the share's place - as wide as the damage's
     (six figures in the Plus skin's pixel face) */
  .wb-dmg-chart.wb-dmg-healed, .wb-dmg-chart.wb-dmg-hosted.wb-dmg-healed { width: 340px; }
  .wb-dmg-healed .wb-dmg-row { grid-template-columns: 18px minmax(0, 1fr) 58px 40px 58px; }
  .wb-dmg-hosted.wb-dmg-healed .wb-dmg-row { grid-template-columns: 18px minmax(0, 1fr) 58px 50px 58px; }
  .wb-dmg-healed .wb-dmg-row > .wb-dmg-share { display: none; }
  .wb-dmg-healed .wb-dmg-row > .wb-dmg-heal { display: block; }
}
/* WB13c: a phone held sideways: on the left under the menu's button - his bar gone by now, clear of the crosshair and
   the party - never off the screen; the rows closer */
@media (max-height: 480px) {
  .wb-dmg-chart { left: 8px; right: auto; top: 72px; bottom: auto; max-height: calc(100vh - 80px); overflow: hidden; padding: 6px 10px 5px; }
  .wb-dmg-sub { margin: 0 0 4px; }
  .wb-dmg-row { min-height: 17px; padding: 0 4px; }
}
`,xs=Object.freeze([`rank`,`who`,`damage`,`share`,`blows`,`best`,`cx`,`falls`,`host`,`heal`]),Ss=null,Cs=null,ws={vis:``,key:``,alpha:-1,sub:``};function Ts(e,t){let n=e.createElement(`div`);return n.className=t,n}function Es(e,t){let n=Ts(e,t?`wb-dmg-row wb-dmg-head`:`wb-dmg-row`),r=xs.map(t=>Ts(e,`wb-dmg-${t}`));if(n.append(...r),t)return{n,cells:r};let i=r[1],a=Ts(e,`wb-dmg-line`),o=e.createElement(`span`),s=e.createElement(`span`),c=e.createElement(`span`);o.className=`wb-dmg-name`,s.className=`wb-dmg-lv`,c.className=`wb-dmg-you`,a.append(o,s,c);let l=Ts(e,`wb-dmg-track`),u=Ts(e,`wb-dmg-fill`);return l.append(u),i.append(a,l),r[2].className+=` wb-dmg-num`,{n,cells:r,name:o,lv:s,you:c,fill:u}}function Ds(e){if(e.getElementById&&!e.getElementById(`dagger-gate-damage-style`)){let t=e.createElement(`style`);t.id=ys,t.textContent=bs,(e.head??e.body)?.append(t),e.head&&cn(e)}Ss=Ts(e,`wb-dmg-chart`),Ss.setAttribute?.(`aria-hidden`,`true`);let t=Ts(e,`wb-dmg-title`),n=Ts(e,`wb-dmg-sub`),r=Es(e,!0),i=Array.from({length:10},()=>Es(e,!1)),a=Ts(e,`wb-dmg-gap`),o=Es(e,!1),s=Ts(e,`wb-dmg-more`);Ss.append(t,n,r.n,...i.map(e=>e.n),a,o.n,s),(e.body??e.documentElement)?.append(Ss),Cs={title:t,sub:n,head:r,rows:i,gap:a,mine:o,more:s}}function Os(e,t){t?(e.n.style.display=``,e.n.className=t.mine?`wb-dmg-row wb-dmg-mine`:`wb-dmg-row`,e.cells[0].textContent=String(t.rank),e.name.textContent=t.name,e.lv.textContent=t.level,e.you.textContent=t.mine?ms.you:``,e.fill.style.width=`${(t.frac*100).toFixed(1)}%`,e.cells[2].textContent=t.damage,e.cells[3].textContent=t.share,e.cells[4].textContent=t.blows,e.cells[5].textContent=t.best,e.cells[6].textContent=t.crystals,e.cells[7].textContent=t.falls,e.cells[8].textContent=t.host??``,e.cells[9].textContent=t.heal??``):e.n.style.display=`none`}function ks(e,{hidden:t=!1,doc:n=globalThis.document}={}){let r=!t&&!!e;if(!Ss){if(!r||!n?.createElement)return;Ds(n)}let i=r?`on`:`off`;if(i!==ws.vis&&(ws.vis=i,Ss.style.display=r?``:`none`),!r||!e)return;let a=`wb-dmg-chart${e.hosted?` wb-dmg-hosted`:``}${e.healed?` wb-dmg-healed`:``}${e.entering?` wb-dmg-in`:``}${e.theme?` wb-dmg-${e.theme}`:``}`;Ss.className!==a&&(Ss.className=a),e.key!==ws.key&&(ws.key=e.key,Cs.title.textContent=e.title,Cs.head.cells.forEach((t,n)=>{t.textContent=e.head[n]??``}),Cs.rows.forEach((t,n)=>Os(t,e.rows[n]??null)),Cs.gap.style.display=e.mine?``:`none`,Os(Cs.mine,e.mine),Cs.more.textContent=e.more,Cs.more.style.display=e.more?``:`none`),e.sub!==ws.sub&&(ws.sub=e.sub,Cs.sub.textContent=e.sub),e.alpha!==ws.alpha&&(ws.alpha=e.alpha,Ss.style.opacity=String(e.alpha))}var As=Object.freeze({r0:6,dr:1.2,w:.35,t:.12,segs:48,medallion:.9,pin:.25,hubY:12.5,tilt0:12,tilt1:40}),js=Object.freeze({top:18,axle:.12,gemY:7,gemR:.32,gemUp:.45,gemDown:.6}),Ms=7.5,Ns=1.5,Ps=1.8,Fs=.8,Is=1.2,Ls=e=>As.r0+As.dr*e;function Rs(e){let t=Pt((e>>>0)*2654435761^909735),n=As,r=[];for(let e=0;e<T.length;e++)r.push(Object.freeze({tilt:(n.tilt0+(n.tilt1-n.tilt0)*t())*Math.PI/180,axis:t()*Math.PI*2,dir:e%2==0?1:-1}));return Object.freeze(r)}function zs(e){let t=Math.floor(e/6),n=Math.min(1,Math.max(0,(e-t*6)/V));return t+n*n*(3-2*n)}var Bs=e=>{let t=Math.max(0,Math.min(1,e));return t*t*(3-2*t)};function Vs(e,t,n,r){let i=t[e],a=n[0],o=n[1],s=n[2],c=n[3],l=i.dir*zs(a)*(Ms*Math.PI/180);s>=0&&s<.8&&(l-=Bs(s/Fs)*Math.PI*2);let u=i.tilt;return o>.75&&(u+=Ns*Math.PI/180*Math.sin(Math.PI*2*Ps*a+e*1.7)),c>=0&&(u*=1-Bs(c/Is)),r[0]=l,r[1]=u,r}var Hs=w(A.x,0,A.z);function Us(e,t,n,r=new Float32Array(16)){let i=n[0],a=n[1],o=t[e].axis,s=Math.cos(o),c=Math.sin(o),l=Math.cos(a),u=Math.sin(a),d=1-l,f=l+s*s*d,p=-c*u,m=s*c*d,h=c*u,g=l,_=-s*u,v=c*s*d,y=s*u,b=l+c*c*d,x=Math.cos(i),S=Math.sin(i);return r[0]=f*x-m*S,r[1]=h*x-_*S,r[2]=v*x-b*S,r[3]=0,r[4]=p,r[5]=g,r[6]=y,r[7]=0,r[8]=f*S+m*x,r[9]=h*S+_*x,r[10]=v*S+b*x,r[11]=0,r[12]=Hs[0],r[13]=Hs[1]+As.hubY,r[14]=Hs[2],r[15]=1,r}function Ws(e,t=new Float32Array(16)){let n=Math.cos(e),r=Math.sin(e);return t.fill(0),t[0]=n,t[2]=-r,t[5]=1,t[8]=r,t[10]=n,t[12]=Hs[0],t[13]=Hs[1],t[14]=Hs[2],t[15]=1,t}var Gs=(e,t)=>[e[0]-t[0],e[1]-t[1],e[2]-t[2]],Ks=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],qs=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2];function X(e,t,n,r,i,a,o,s,c,l,u){qs(Ks(Gs(r,n),Gs(i,n)),u)>=0?e.quad(t,n,r,i,a,o,s,c,l):e.quad(t,a,i,r,n,l,c,s,o)}function Js(e,t,n,r,i,a,o,s,c){qs(Ks(Gs(r,n),Gs(i,n)),c)>=0?e.tri(t,n,r,i,a,o,s):e.tri(t,i,r,n,s,o,a)}function Ys(e,t=As.segs){let n=j(),r=As,i=Ls(e),a=i-r.w/2,o=i+r.w/2,s=r.t/2,c=(e,t,n)=>[e*Math.cos(t),n,e*Math.sin(t)];for(let e=0;e<t;e++){let r=e/t*Math.PI*2,l=(e+1)/t*Math.PI*2,u=e/t*i,d=(e+1)/t*i,f=(r+l)/2,p=[Math.cos(f),0,Math.sin(f)];X(n,1,c(a,r,s),c(o,r,s),c(o,l,s),c(a,l,s),[u,0],[u,.17],[d,.17],[d,0],[0,1,0]),X(n,1,c(a,r,-s),c(o,r,-s),c(o,l,-s),c(a,l,-s),[u,0],[u,.17],[d,.17],[d,0],[0,-1,0]),X(n,1,c(o,r,-s),c(o,r,s),c(o,l,s),c(o,l,-s),[u,0],[u,.06],[d,.06],[d,0],p),X(n,1,c(a,r,-s),c(a,r,s),c(a,l,s),c(a,l,-s),[u,0],[u,.06],[d,.06],[d,0],[-p[0],0,-p[2]])}let l=Se.emblem[e],u=r.medallion/2;for(let e of[1,-1]){let t=e*(s+.01),r=[i,t,0];for(let a=0;a<16;a++){let o=a/16*Math.PI*2,s=(a+1)/16*Math.PI*2,c=[i+u*Math.cos(o),t,u*Math.sin(o)],d=[i+u*Math.cos(s),t,u*Math.sin(s)],f=t=>N(l,.5-.5*e*Math.sin(t),.5+.5*Math.cos(t));Js(n,5,r,c,d,N(l,.5,.5),f(o),f(s),[0,e,0])}}for(let e=0;e<16;e++){let t=e/16*Math.PI*2,r=(e+1)/16*Math.PI*2,a=-s-.01,o=s+.01,c=(e,t)=>[i+u*Math.cos(e),t,u*Math.sin(e)];X(n,1,c(t,a),c(t,o),c(r,o),c(r,a),[0,0],[0,.07],[.1,.07],[.1,0],[Math.cos((t+r)/2),0,Math.sin((t+r)/2)])}for(let e of[1,-1]){let t=e*o,i=e*(o+r.pin),a=.06,s=(e,t,n)=>[e,t,n];X(n,1,s(-.06,a,t),s(a,a,t),s(a,a,i),s(-.06,a,i),[0,0],[0,.1],[.1,.1],[.1,0],[0,1,0]),X(n,1,s(-.06,-.06,t),s(a,-.06,t),s(a,-.06,i),s(-.06,-.06,i),[0,0],[0,.1],[.1,.1],[.1,0],[0,-1,0]),X(n,1,s(a,-.06,t),s(a,a,t),s(a,a,i),s(a,-.06,i),[0,0],[0,.1],[.1,.1],[.1,0],[1,0,0]),X(n,1,s(-.06,-.06,t),s(-.06,a,t),s(-.06,a,i),s(-.06,-.06,i),[0,0],[0,.1],[.1,.1],[.1,0],[-1,0,0]),X(n,1,s(-.06,-.06,i),s(a,-.06,i),s(a,a,i),s(-.06,a,i),[0,0],[0,.1],[.1,.1],[.1,0],[0,0,e])}return G(n)}function Xs(){let e=j(),t=js,n=t.gemY+t.gemUp,r=(e,t,n)=>[e*Math.sin(t),n,e*Math.cos(t)];for(let i=0;i<8;i++){let a=i/8*Math.PI*2,o=(i+1)/8*Math.PI*2,s=(a+o)/2,c=[Math.sin(s),0,Math.cos(s)];X(e,1,r(t.axle,a,n),r(t.axle,a,t.top),r(t.axle,o,t.top),r(t.axle,o,n),[i/8,0],[i/8,5],[(i+1)/8,5],[(i+1)/8,0],c),X(e,1,r(.2,a,n-.05),r(.2,a,n+.12),r(.2,o,n+.12),r(.2,o,n-.05),[0,0],[0,.08],[.1,.08],[.1,0],c),Js(e,1,[0,n-.05,0],r(.2,a,n-.05),r(.2,o,n-.05),[0,0],[.1,0],[.1,.1],[0,-1,0]),X(e,1,r(t.axle,a,n+.12),r(.2,a,n+.12),r(.2,o,n+.12),r(t.axle,o,n+.12),[0,0],[0,.05],[.1,.05],[.1,0],[0,1,0])}let i=[0,t.gemY+t.gemUp,0],a=[0,t.gemY-t.gemDown,0];for(let n=0;n<6;n++){let o=n/6*Math.PI*2,s=(n+1)/6*Math.PI*2,c=(o+s)/2,l=r(t.gemR,o,t.gemY),u=r(t.gemR,s,t.gemY);Js(e,9,i,l,u,[.5,1],[0,.5],[1,.5],[Math.sin(c),.6,Math.cos(c)]),Js(e,9,a,l,u,[.5,0],[0,.5],[1,.5],[Math.sin(c),-.5,Math.cos(c)])}return G(e)}var Zs=()=>w(A.x,js.gemY,A.z),Z=Object.freeze({forward:`Turn it forward`,back:`Turn it back`,closer:`Stand closer to the stone.`,front:`Stand before the stone's face.`,still:`The Concord holds. The stones will not turn again.`,held:`The Concord holds.`,snap:`The Hour snaps back.`,concord:`The Concord! A bridge of light opens.`,plaque:e=>`Ledger Plaque ${[`I`,`II`,`III`,`IV`,`V`,`VI`][e]}`,hour:e=>`Its hand stands at the ${k(e)} hour.`,lastBy:e=>l(`sd.hall.lastBy`,`Last turned by {name}`,{name:e}),get you(){return l(`sd.hall.you`,`you`)},snapLashes:(e,t)=>t>0?l(`sd.hall.snapLashesMore`,`The Hour snaps back. No help came from {names} and {more, plural, one {# other} other {# others}}.`,{names:e,more:t}):l(`sd.hall.snapLashes`,`The Hour snaps back. No help came from {names}.`,{names:e})});function Qs(e,t,n=null){if(!e||typeof e!=`object`)return e;let r=e=>typeof e!=`string`||!e?null:e===n?Z.you:t?.(e)??null,i=r(e.id),a=Array.isArray(e.ls)?e.ls.map(r).filter(Boolean):null;return{...e,...i?{by:i}:{},...a?{lsn:a}:{}}}function $s(e){let t=Array.isArray(e?.lsn)?e.lsn:[];return t.length?Z.snapLashes(t.slice(0,5).join(`, `),Math.max(0,t.length-5)):Z.snap}var Q=Object.freeze({rings:1200,bandFrom:200,band:1e3,flare:1200,bridgeFrom:1200}),ec=(e,t)=>`sdstone:${e}:${t>0?`f`:`b`}`,tc=e=>`sdplaque:${e}`,nc=1500,rc=Object.freeze({gold:.65,ember:1e3,mine:3e3}),ic=Object.freeze({range:14,gain:1}),ac=Object.freeze({clunk:433,toll:107,chime:364}),oc=new Float32Array(16),sc=Object.freeze([]),$=e=>`${ke}_${e}`,cc=Object.freeze({gold:new Map([[$(1),$(ut.brass)]]),dim:new Map([[$(1),$(7)]]),ember:new Map([[$(1),$(ut.fray)]]),pulse:new Map([[$(8),$(1)]]),litDim:new Map([[$(R),$(11)]]),flare:new Map([[$(9),$(17)]]),gem:Object.freeze([0,1,2,3,4,5,6].map(e=>e===0?null:new Map([[$(9),$(9+e)]])))}),lc=new WeakSet;function uc(e){if(e&&!lc.has(e)&&typeof e.uploadTexture==`function`){lc.add(e);for(let[t,n]of U())e.uploadTexture(ke,t,n.albedo),e.uploadEmissionTexture?.(ke,t,n.emission,{white:!0})}}var dc=(e,t)=>((t-e)%12+18)%12-6;function fc({renderer:e=null,audio:t=null,s:n,now:r=()=>performance.now(),clock:i=null,onTurn:a=()=>!1,say:o=()=>{},lite:s=p()}){let c=ee(n),l=i??(()=>r()/1e3),u=null,f=null,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=null,S=null,C=[],D=[],k=[],j=[],M=[],N=[],P=[],L=[],R=null,z=null,B=null,se=null,ce=null,V=null,H=null,he=null,ge=!1,U=c?[...c.start]:[],ve=c?[...c.start]:[],be=T.map(()=>-1/0),Se=T.map(()=>``),Ce=0,Te=0,Ee=!1,Oe=3,ke=[0,0,0],Ae=!1,je=sc,Ne=0,Pe=-1/0,W=c?.fray??48,ze=Rs(n),Be=new Float64Array(2),Ve=new Float64Array(4),Ue=!1,We=-1/0,Ge=-1/0,Ke=!0,qe=!0,Ye=!1,Ze=-1,Qe=!1,$e=-1,et=-1/0,tt=-1/0,nt=-1/0,rt=T.map(()=>-1/0),at=new Float32Array(it*3),ct=new Float32Array(it*3),ut=Zs(),dt={x:ut[0],y:ut[1],z:ut[2],range:ic.range,color:[0,0,0]},pt=[dt],mt={at:ut,size:.9,color:[0,0,0]},ht=T.map((e,t)=>({at:w(...He(t,0,Xe.y,Je.o1-Fe.d/2)),size:.7,color:[0,0,0]})),gt=[],G=t=>{if(!t||!e?.createMesh)return null;try{return e.createMesh(t)}catch(e){return console.warn(`[sd] the hall would not build`,e?.message??e),null}},_t=t=>{if(t)try{e?.destroyMesh?.(t)}catch{}},vt=(e,n,r,i)=>{try{t?.play3d?.(e,n,r,{maxDistance:40,pitch:i})}catch{}},bt=(e,t=d(),n=!1)=>({gpu:e,object:{matrix:t},noShadow:!0,texRemap:null,hidden:n}),xt=(e,t)=>{if(!u)return null;if(e){let t=u.indexOf(e);t>=0&&u.splice(t,1)}if(!t)return null;let n=bt(t);return u.push(n),n},St=e=>{if(e===Ce&&(R||e===0))return;Ce=e;let t=g;g=G(Me(e)),R=xt(R,g),_t(t)},Ct=e=>Math.max(0,Math.min(W,Math.round(e))),wt=!1,Tt=(e,t=!1)=>{let n=!t&&e>=W-8;if(e===Te&&t===wt&&n===Ue&&(z||e===0&&!n))return;Te=e,wt=t,Ue=n;let r=_;_=G(le(e,W,{blaze:t})),z=xt(z,_),_t(r)},Dt=e=>{M[e]&&re(e,U[e],M[e].object.matrix)};function kt(){Ke=!0,qe=!0,Qe=!0,y&&e?.updateMeshVertices&&(ie(ot.wind,at,ct),e.updateMeshVertices(y,at,ct)),Ye=!1,H&&(H.hidden=!1,H.object.matrix=d());for(let e of L)e.hidden=!0;B&&(B.object.matrix=d(),B.hidden=!1)}function At(e){let t=!ge;ge=!0;for(let t=0;t<ve.length;t++)ve[t]=e.st[t];if(t)for(let e=0;e<ve.length;e++)U[e]=ve[e],j[e]&&Re(e,U[e],j[e].object.matrix);if(t)for(let e=0;e<ve.length;e++)Dt(e);if(Oe=e.x?9:3,!t&&e.i!=null&&c){be[e.i]=r(),Se[e.i]=typeof e.by==`string`?e.by:``,vt(ac.clunk,Le(e.i),1,e.a>0?1:.85);for(let t=0;t<T.length;t++)t!==e.i&&c.gear[e.i][t]!==0&&vt(ac.clunk,Le(t),.4,1.25)}!t&&e.x&&(vt(ac.toll,Le(0),1,.5),We=r()),!t&&e.w===1&&$e>=0&&r()-et<rc.mine&&(rt[$e]=r()+rc.ember),!t&&!e.x&&e.lit>Ce&&(tt=r()+250),!t&&!e.x&&e.lit<Ce&&(nt=r()+600,vt(ac.clunk,w(A.x,.3,A.z),.7,.6)),St(e.lit),Ne=e.f,!t&&e.x?(Pe=r()+nc,Tt(W,!0)):r()<Pe||Tt(Ct(e.f)),e.ok&&!Ee&&(Ee=!0,t?kt():(Ge=r(),Ke=!1,qe=!1,Ye=!!y,Ze=-1,Qe=!1),t||(vt(ac.chime,Le(0),1,1),o(Z.concord)))}function jt(t){if(Ye){let n=Math.min(t/1e3,ot.wind),r=s?Math.min(3,Math.floor(n*3/ot.wind)):-1;(!s||r!==Ze)&&(Ze=r,ie(s&&r<3?(r+.5)*ot.wind/3:n,at,ct),e?.updateMeshVertices?.(y,at,ct)),t>=ot.wind*1e3&&(Ye=!1)}if(H){let e=(t-Q.bandFrom)/Q.band;H.hidden=!(e>0),e>0&&oe(e,H.object.matrix)}!qe&&t>=Q.rings&&(qe=!0,vt(ac.clunk,ut,1,.45));let n=(t-Q.bridgeFrom)/900,r=Et.n;if(n>=1){Qe=!0;for(let e of L)e.hidden=!0;B&&(B.object.matrix=d(),B.hidden=!1)}else for(let e=0;e<L.length;e++){let t=(n-e*.6/(r-1))/.4;L[e].hidden=!(t>0),t>0&&yt(e,t,L[e].object.matrix)}n>=1&&!Ye&&t>=Q.bandFrom+Q.band&&(Ke=!0)}return{stand({dynamicDraws:t,collider:n=null}){if(u||!c)return!1;if(u=t,uc(e),f=G(pe()),f&&u.push({gpu:f,object:{matrix:d()}}),m=G(_e()),m)for(let e=0;e<T.length;e++){let t=bt(m,Re(e,U[e]));j.push(t),u.push(t)}if(v=G(De()),v)for(let e=0;e<T.length;e++){let t=bt(v,re(e,U[e]));M.push(t),u.push(t)}for(let e=0;e<T.length;e++){let t=G(lt(e));if(!t)continue;C.push(t);let n=bt(t);N[e]=n,u.push(n)}y=G(ne()),y&&(se=bt(y),u.push(se));for(let e=0;e<T.length;e++){let t=G(Ys(e,s?32:As.segs));if(!t)continue;D.push(t);let n=bt(t,new Float32Array(16));P[e]=n,u.push(n)}b=G(Xs()),b&&(ce=bt(b,new Float32Array(16)),u.push(ce)),x=G(Me(T.length,17)),x&&(V=bt(x,d(),!0),u.push(V)),S=G(ft()),S&&(H=bt(S,new Float32Array(16),!0),u.push(H));for(let e=0;e<Et.n;e++){let t=G(xe(e));if(!t)continue;k.push(t);let n=bt(t,new Float32Array(16),!0);L.push(n),u.push(n)}h=G(ye()),h&&(B={gpu:h,object:{matrix:Ee?d():new Float32Array(oc)},hidden:!Ee,noShadow:!0},u.push(B)),Ee&&kt();let r=fe(),i=Ie(),a=new Float32Array(r.length+i.length);a.set(r),a.set(i,r.length);let o=a.length/3,l=new Uint16Array(o);for(let e=0;e<o;e++)l[e]=e;try{n?.addMesh?.(`sd:hall`,a,l,d())}catch(e){console.warn(`[sd] the hall's floors`,e?.message??e)}let p=[];for(let e=0;e<T.length;e++)for(let t of[1,-1])p.push({key:ec(e,t),aabb:de(e,t),distance:ue,reach:F});for(let e=0;e<Ot.bearings.length;e++)p.push({key:tc(e),aabb:me(e),distance:ue,reach:F});return je=Object.freeze(p),!0},frame(e,t,i){Ae=!!t,t&&(ke[0]=t[0],ke[1]=t[1],ke[2]=t[2]),i&&i!==he&&c&&i.s===n&&Array.isArray(i.st)&&(he=i,At(i)),Pe!==-1/0&&r()>=Pe&&(Pe=-1/0,Tt(Ct(Ne))),Ke||jt(r()-Ge);let a=Math.max(0,e)*Oe;for(let e=0;e<j.length;e++){let t=dc(U[e],ve[e]);t!==0&&(U[e]=Math.abs(t)<=a?ve[e]:O(U[e]+Math.sign(t)*a),Re(e,U[e],j[e].object.matrix),Dt(e))}let o=r();for(let e=0;e<N.length;e++){let t=N[e];if(!t)continue;let n=o-be[e],r=o<rt[e]?cc.ember:n<700*rc.gold?cc.gold:n<700?cc.dim:null;t.texRemap!==r&&(t.texRemap=r)}let s=o<tt;V&&(V.hidden=!s),R&&(R.hidden=s&&!!V,R.texRemap=o<nt?cc.litDim:null),z&&(z.texRemap=Ue&&Math.floor(o/1e3*2*2)%2==1?cc.pulse:null);let u=Ee?Ge===-1/0?1/0:o-Ge:-1;if(ce&&(ce.texRemap=u>=Q.bandFrom&&u<Q.bandFrom+Q.flare?cc.flare:cc.gem[Math.max(0,Math.min(6,Ce))],Ws(zs(l())*.13,ce.object.matrix)),P.length){Ve[0]=l(),Ve[1]=Pe===-1/0?Te/W:0,Ve[2]=We===-1/0?-1:(o-We)/1e3,Ve[3]=u<0?-1:u/1e3,Ve[2]>.8&&(We=-1/0);for(let e=0;e<P.length;e++)P[e]&&(Vs(e,ze,Ve,Be),Us(e,ze,Be,P[e].object.matrix))}},targets(){return u&&c?je:sc},hoverName(e){if(!c||typeof e!=`string`)return null;let t=/^sdstone:([0-5]):([fb])$/.exec(e);if(t){let e=Number(t[1]),n=T[e];return{title:`${n.name.charAt(0).toUpperCase()}${n.name.slice(1)} - ${n.sign}`,subs:[Z.hour(ve[e]),Ee?Z.held:t[2]===`f`?Z.forward:Z.back,...Se[e]?[Z.lastBy(Se[e])]:[]]}}let n=/^sdplaque:([0-5])$/.exec(e);if(n){let e=Number(n[1]);return{title:Z.plaque(e),subs:[c.riddles[e].text]}}return null},press(e){if(!c||typeof e!=`string`)return!1;let t=/^sdplaque:([0-5])$/.exec(e);if(t)return o(c.riddles[Number(t[1])].text),!0;let n=/^sdstone:([0-5]):([fb])$/.exec(e);if(!n)return!1;let i=Number(n[1]),s=n[2]===`f`?1:-1;if(Ee)return o(Z.still),!0;let l=Ae?E(ke[0],ke[1],ke[2]):null;return!l||!te(i,l[0],l[2])?(o(Z.closer),!0):we(i,l[0],l[2])?(r()-be[i]<700||a(i,s)&&($e=i,et=r()),!0):(o(Z.front),!0)},lights(){if(!u||!c)return sc;let e=st(Ce)*ic.gain;return dt.color[0]=I.mantella[0]*e,dt.color[1]=I.mantella[1]*e,dt.color[2]=I.mantella[2]*e,pt},halos(){if(gt.length=0,!u||!c)return gt;let e=r(),t=Ee?Ge===-1/0?1/0:e-Ge:-1,n=t>=Q.bandFrom&&t<Q.bandFrom+Q.flare,i=n?1:st(Ce)*.6;for(let e=0;e<3;e++)mt.color[e]=(n?ae[e]/255:I.mantella[e])*i;gt.push(mt);for(let e=0;e<N.length;e++){let t=N[e];if(!t?.texRemap||t.texRemap===cc.dim)continue;let n=t.texRemap===cc.ember?I.ember:I.gold,r=ht[e];r.color[0]=n[0]*.4,r.color[1]=n[1]*.4,r.color[2]=n[2]*.4,gt.push(r)}return gt},get concord(){return Ee},get bridgeLaid(){return Ee&&Qe},get shown(){return[...U]},get counts(){return{lit:Ce,fray:Te}},get parts(){return{hands:j,gears:M,bezels:N,rings:P,plates:L,hub:ce,banner:se,lit:R,flash:V,fray:z,band:H,bridge:B}},clear(){for(let e of[f,m,h,g,_,v,y,b,x,S,...C,...D,...k])_t(e);f=m=h=g=_=v=y=b=x=S=null,C.length=D.length=k.length=0,j.length=M.length=N.length=P.length=L.length=0,R=z=B=se=ce=V=H=null,u=null,je=sc}}}export{aa as $,oo as A,pa as B,No as C,gr as Ct,xo as D,go as E,Qa as F,Hi as G,xa as H,to as I,Bi as J,Ui as K,no as L,so as M,po as N,wo as O,co as P,sa as Q,ro as R,Yo as S,_r as St,Ao as T,ea as U,ba as V,Vi as W,Fi as X,Ri as Y,fa as Z,Ko as _,br as _t,uc as a,gi as at,Zo as b,ii as bt,ec as c,Ai as ct,ds as d,oi as dt,ia as et,hs as f,Lr as ft,Qo as g,Vr as gt,ks as h,xr as ht,fc as i,Oi as it,lo as j,ao as k,dc as l,si as lt,vs as m,q as mt,ac as n,xi as nt,Qs as o,mi as ot,gs as p,Fr as pt,Wi as q,Z as r,Ci as rt,$s as s,Pi as st,Q as t,wi as tt,us as u,Kr as ut,ls as v,Wr as vt,ho as w,Jo as x,K as xt,cs as y,Ur as yt,Na as z};