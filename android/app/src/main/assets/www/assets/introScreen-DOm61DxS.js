const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./introCity-tcHU1LEY.js","./meshReader-DvJxhGCD.js","./blockHash-BJmxIwTQ.js","./terrainSampler-QiuZ27Y2.js","./spawnedDungeons-PAvFSZFl.js","./puddleMask-BM3SuGro.js","./mapsFile-BKr83BGu.js","./mapsTables-DHMw6sIB.js","./bsaFile-D_I4YvPW.js","./blocksFile-Bw1D534O.js","./gameDate-ewXOTlQ1.js","./textManager-CYUoU-tF.js","./tamrielFrame-Cgg41PG6.js","./segment-Dg1JyCFe.js","./worldGrid-Bk9gntCa.js","./tamrielBiomes-CS5f-5_O.js","./preload-helper-CRzLMJPS.js","./ghostfence-40KpyvzB.js","./capitalShapes-BW3M2_SG.js","./textureReplacement-DEoSINbP.js","./settings-DYOxLxMV.js","./appStorage-Eo-z80jk.js","./onlineLane-DFnFhb69.js","./touchDevice-5D3lZdzc.js","./color32Order-XBVosQHw.js","./festivalArt-DM8tw8u6.js","./appRoot-A_HwtKoc.js","./customModels-hXoCvs5J.js","./townPictures-ajRfvki7.js","./grassPixelArt-B-3od4zR.js","./dfLook-DZgyOly9.js","./introTamriel-DojqFFwq.js","./introTamriel-DY0GHvQQ.js","./introMap-BSl0omM1.js"])))=>i.map(i=>d[i]);
import{a as e,i as t,t as n}from"./glProgram-BzEJvude.js";import{l as r}from"./settings-DYOxLxMV.js";import{G as i}from"./textManager-CYUoU-tF.js";import{a,o,r as s,s as c}from"./mat4-CuDlCH0c.js";import{t as l}from"./preload-helper-CRzLMJPS.js";import{i as u,t as d}from"./pixelifyFive-Cji23XDj.js";import{n as f,t as p}from"./glRelease-q36G9pD0.js";import"./tamrielFrame-Cgg41PG6.js";import{t as m}from"./enhancedStyle-ZGAt0_qa.js";import{c as h}from"./songPlayer-oiXEw4mU.js";import{r as g,t as _}from"./titleHeld-Y5RVsbtW.js";import{b as v,c as y,f as ee,g as b,i as x,l as S,m as te,v as C,x as w}from"./introTamriel-DY0GHvQQ.js";var T=new URL(new URL(`theme-BdzbOjcX.mp3`,import.meta.url).href,``+import.meta.url).href,ne=.82,E=.26,re=15e3;function D(e,t){let n=e.getOutputTimestamp?.();return n&&n.performanceTime>0&&Number.isFinite(n.contextTime)?n.contextTime+(t-n.performanceTime)/1e3:e.currentTime-Math.max(0,e.outputLatency??e.baseLatency??0)}var O=class{constructor({makeContext:e,fetcher:t=globalThis.fetch?.bind(globalThis),readVolume:n=h,subscribe:i=r,now:a=()=>performance.now()}={}){this.makeContext=e??(()=>{let e=globalThis.AudioContext??globalThis.webkitAudioContext;return e?new e({latencyHint:`interactive`}):null}),this.fetcher=t,this.readVolume=n,this.subscribe=i,this.now=a,this.context=null,this.source=null,this.gain=null,this.buffer=null,this.loading=null,this.startedAt=null,this.level=ne,this.unsubscribe=null,this.disposed=!1,this.lastTime=0,this.abort=new globalThis.AbortController,this.loadTimer=null}prepare(){return this.loading||=this._prepare(),this.loading}async _prepare(){try{if(this.context=this.makeContext(),!this.context)throw Error(`Web Audio is unavailable`);this.gain=this.context.createGain(),this.gain.gain.value=Math.max(0,this.readVolume())*this.level,this.gain.connect(this.context.destination),this.unsubscribe=this.subscribe((e,t)=>{e===`Controls`&&t===`MusicVolume`&&this.setLevel(this.level,.12)});let e=this.context,t=async()=>{let t=await this.fetcher(T,{signal:this.abort.signal});if(!t.ok)throw Error(`Theme request failed (${t.status})`);let n=await t.arrayBuffer();return this.disposed?null:e.decodeAudioData(n)};return this.buffer=await Promise.race([t(),new Promise((e,t)=>{this.loadTimer=setTimeout(()=>{this.abort.abort(),t(Error(`Theme loading timed out`))},re)})]),!this.disposed||(this.buffer=null,!1)}catch(e){return this.disposed||console.warn(`[intro] music unavailable:`,e.message),!1}finally{clearTimeout(this.loadTimer),this.loadTimer=null}}unlock(){if(this.disposed)return Promise.resolve(!1);this.prepare();try{return Promise.resolve(this.context?.resume()).then(()=>this.context?.state===`running`).catch(()=>!1)}catch{return Promise.resolve(!1)}}start(){if(this.disposed||!this.buffer||this.context?.state!==`running`)return!1;if(this.source)return!0;let e=this.context.createBufferSource();return e.buffer=this.buffer,e.loop=!0,e.connect(this.gain),this.source=e,this.startedAt=this.context.currentTime+.06,e.start(this.startedAt),!0}time(e=this.now()){if(this.startedAt===null)return 0;if(!this.context||this.context.state!==`running`)return this.lastTime;let t=Math.max(0,D(this.context,e)-this.startedAt);return this.lastTime=Math.max(this.lastTime,t),this.lastTime}setLevel(e,t=.9){if(this.level=Math.max(0,Math.min(1,e)),!this.gain||this.disposed)return;let n=this.gain.gain,r=this.context.currentTime,i=this.level*Math.max(0,Math.min(1,this.readVolume()));if(n.cancelAndHoldAtTime)n.cancelAndHoldAtTime(r);else{let e=n.value;n.cancelScheduledValues(r),n.setValueAtTime(e,r)}n.linearRampToValueAtTime(i,r+Math.max(.01,t))}async pause(){this.context?.state===`running`&&(this.time(),await this.context.suspend())}async dispose(){if(this.disposed)return;this.disposed=!0,this.abort.abort(),clearTimeout(this.loadTimer),this.unsubscribe?.(),this.unsubscribe=null;let e=this.source;this.source=null;try{e?.stop()}catch{}e?.disconnect(),this.gain?.disconnect(),this.buffer=null,this.gain=null;let t=this.context;this.context=null;try{await t?.close()}catch{}}},k=11.712,A=230016/12e3,j=320512/12e3,M=410880/12e3,N=546816/12e3,P=592128/12e3,F=48.564,ie=50.694,I=1.1,L=47.714,R=e=>Math.max(0,Math.min(1,e)),z=e=>{let t=R(e);return t*t*t*(t*(t*6-15)+10)},B=(e,t,n)=>z((e-t)/(n-t)),V=(e,t,n)=>e+(t-e)*n,H=e=>e*Math.PI/180,ae=Object.freeze([Object.freeze({key:`interkarma`,get caption(){return i(`menu.intro.creditInterkarma`,`Built on the work of`)},start:1.25,up:2.25,out:4.55,end:5.3}),Object.freeze({key:`nexus`,get caption(){return i(`menu.intro.creditNexus`,`With the modding community of`)},start:5.65,up:6.6,out:8.5,end:9.3})]);function oe(e,t){return B(t,e.start,e.up)*(1-B(t,e.out,e.end))}var U=Object.freeze([Object.freeze({key:`narration1`,get text(){return i(`menu.intro.narration1`,`Four hundred and five years since Tiber Septim forged the Empire, Tamriel endures.`)},start:12.25,up:12.95,out:17.65,end:18.4}),Object.freeze({key:`narration2`,get text(){return i(`menu.intro.narration2`,`From the White-Gold Tower, the Emperor holds nine provinces as one.`)},start:20.05,up:20.75,out:25.35,end:26.1}),Object.freeze({key:`narration3`,get text(){return i(`menu.intro.narration3`,`But in the west, a murdered king walks the streets of Daggerfall, and the Iliac Bay drifts toward war.`)},start:27.05,up:27.75,out:33.05,end:33.8}),Object.freeze({key:`narration4`,get text(){return i(`menu.intro.narration4`,`Beneath its waters, a power that once broke kingdoms waits for a hand to wake it.`)},start:35,up:35.7,out:40.1,end:40.85}),Object.freeze({key:`narration5`,get text(){return i(`menu.intro.narration5`,`Nine provinces. A thousand roads. The story of this age is yours to write.`)},start:41.6,up:42.3,out:46.85,end:47.6})]);function W(e,t){return B(t,e.start,e.up)*(1-B(t,e.out,e.end))}var se=5.5;function G(e,t=!1){if(t)return{opacity:e<49.344?0:1,y:0,scale:1,blur:0,impact:0};if(e<48.564)return{opacity:0,y:0,scale:1/se,blur:7,impact:0};if(e<49.344){let t=R((e-F)/.7800000000000011),n=se-4.5*t;return{opacity:B(t,0,.16),y:0,scale:1/n,blur:7*(n-1)/4.5,impact:0}}return{opacity:1,y:0,scale:1,blur:0,impact:Math.exp(-(e-P)*8)}}var K=(e,t,n)=>[t*Math.sin(H(e)),n,-t*Math.cos(H(e))],q=Object.freeze([[0,[-3060,34,-96],[0,430,0],.98],[4.07,[-2862,24,-92],[0,520,0],.98],[8,[-2584,17,-88],[0,560,0],.96],[k,[-2330,19,-86],[0,600,0],.95],[12.6,[-2205,36,-86],[0,660,0],.96],[14,[-1985,112,-84],[0,760,0],.98],[16.6,[-1180,420,-34],[0,980,0],1.02],[A,[-560,1290,-170],[0,1060,0],1.06],[21.5,K(298,800,1240),[0,960,0],1.1],[24,K(342,1e3,1330),[0,620,0],1.12],[j,K(40,1120,1330),[0,300,0],1.12],[29.1,K(64,1180,860),[1390,30,0],1.1],[31.3,K(82,1270,330),K(96,1850,20),1.08],[33,K(88,1720,190),K(80,2600,40),1.08],[M,K(85,2060,175),K(75,2900,60),1.1]]);function J(e,t){let n=q,r=0;for(;r<n.length-2&&e>n[r+1][0];)r++;let i=n[r][0],a=n[r+1][0]-i,o=R((e-i)/a),s=e=>n[e][t],c=e=>{let t=Math.max(0,e-1),r=Math.min(n.length-1,e+1),i=s(t),a=s(r),o=n[r][0]-n[t][0];return Array.isArray(i)?i.map((e,t)=>(a[t]-e)/o):(a-i)/o},l=2*o**3-3*o**2+1,u=o**3-2*o**2+o,d=-2*o**3+3*o**2,f=o**3-o**2,p=s(r),m=s(r+1),h=c(r),g=c(r+1);return Array.isArray(p)?p.map((e,t)=>l*e+u*a*h[t]+d*m[t]+f*a*g[t]):l*p+u*a*h+d*m+f*a*g}var Y=H(-78),ce=1.04;function le(e=16/9){let[t,n]=w(),r=Math.tan(ce/2)/Math.max(.45,e);return .93*Math.max(t*.56/Math.tan(ce/2),n*.62/(r*.89))}var ue=(e,t)=>[Math.sin(e)*Math.cos(t),Math.sin(t),-Math.cos(e)*Math.cos(t)],de=(e,t)=>{let n=t.map((t,n)=>t-e[n]),r=Math.hypot(...n);return n.map(e=>e/r)};function X(e,t){let n=M,r=R((e-n)/13.473999999999997),i=Math.max(0,e-n),a=q[q.length-1],o=q[q.length-2],s=a[1],c=de(s,a[2]),l=Math.atan2(c[0],-c[2]),u=Math.asin(c[1]),d=s[1]/Math.sin(-u),f=le(t),p=s.map((e,t)=>e+c[t]*d),m=s.map((e,t)=>(e-o[1][t])/(a[0]-o[0])),h=1.5,g=h*(1-Math.exp(-i/h)),_=z(r),y=Math.exp(V(Math.log(d),Math.log(f),_)),ee=V(l,0,z(r/.62)),b=V(u,H(-64),z(r/.5))+(Y-H(-64))*z((r-.4)/.6),[x,S]=v(),te=z(r/.42),C=z((_-.55)/.42),w=[V(V(p[0],0,te),x,C)+m[0]*g,0,V(V(p[2],0,te),S,C)+m[2]*g],T=ue(ee,b);return{eye:w.map((e,t)=>e-T[t]*y),aim:w,hfov:V(a[3],ce,z(r))}}function fe(e,t=16/9,n=!1){let r=n?L:Math.max(0,Math.min(L,e)),i,a,o;r<34.24?(i=J(r,1),a=J(r,2),o=J(r,3)):{eye:i,aim:a,hfov:o}=X(r,t);let s=2*Math.atan(Math.tan(o/2)/Math.max(.45,t));return{eye:i,aim:a,fov:s}}function pe(e){let t=Math.max(0,Math.min(L,e)),n=R((t-k)/22.528000000000002);return{elevation:H(-7+7.4*R(t/k)**1.6+9.5*(1-(1-n)**2)+V(0,14,z((t-M)/13.473999999999997))),bearing:H(V(84,96,t/L))}}var me=Object.freeze([2600,3700]),he=(e,t,n)=>{let r=R((n-e)/(t-e));return r*r*(3-2*r)},ge=(e,t,n)=>e.map((e,r)=>e+(t[r]-e)*n);function _e(e){let t=Math.max(0,Math.min(L,e)),{elevation:n,bearing:r}=pe(t),i=Math.sin(n),a=[Math.sin(r)*Math.cos(n),i,-Math.cos(r)*Math.cos(n)],o=ge([1,.36,.13],[1,.82,.63],he(0,.34,i)).map(e=>e*2.35*he(-.03,.12,i)),s=he(-.16,.3,i);return{sun:a,sunCol:o,skyAmb:ge([.01,.014,.032],[.19,.25,.35],s),groundAmb:ge([.004,.004,.006],[.08,.07,.05],s),night:1-B(t,9.5,22),mist:.1+.9*(1-B(t,11.9,17.5)),fogA:V(1/14e3,1/32e3,s),fogH:1700,cirrus:.8,deck:.55,clouds:.6-.42*B(t,42.068,46.568),borders:B(t,44.967999999999996,46.967999999999996),marker:B(t,N,46.768),warm:.8*B(t,44.068,47.568),flare:Math.exp(-(((t-A)/.45)**2))}}function ve(e,t=!1){let n=Math.max(0,e),r=t?L:Math.min(n,L),i=fe(r,16/9,t).eye[1],a=B(i,me[0]-500,me[0]+300)*(1-B(i,me[1]-300,me[1]+900));return{time:n,landscapeTime:r,opening:B(n,0,1.5),cloud:Math.max(B(n,10.25,11.35)*(1-B(n,k,12.35)),t?0:a*.55),shade:.1+.52*B(n,L,49.594),labels:t?1:B(n,N,47.168),borders:t?1:B(n,44.967999999999996,46.967999999999996),title:G(n,t),credits:ae.map(e=>({...e,opacity:oe(e,n)})),narration:U.map(e=>({key:e.key,opacity:W(e,n)})),ready:n>=ie,prompt:B(n,ie,51.344)}}function ye(){return new Worker(new URL(new URL(`introBuildWorker-BzImOKPt.js`,import.meta.url).href,``+import.meta.url),{type:`module`})}function Z({factory:e=ye,here:t=null}={}){let n=null,r=!1,i=!1,a=!1,o=!1,s,c,u,d,f=new Promise((e,t)=>{s=e,u=t}),p=new Promise((e,t)=>{c=e,d=t}),m=e=>{!r&&!i&&(i=!0,s(e))},h=e=>{!r&&!a&&(a=!0,c(e))},g=()=>{if(n){n.onmessage=null,n.onerror=null;try{n.terminate()}catch{}n=null}},_=t??(async()=>{let[{buildIntroCity:e},{buildTamrielField:t}]=await Promise.all([l(()=>import(`./introCity-tcHU1LEY.js`),__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30]),import.meta.url),l(()=>import(`./introTamriel-DojqFFwq.js`),__vite__mapDeps([31,32,13,12,33]),import.meta.url)]);return{buildIntroCity:e,buildTamrielField:t}}),v=async()=>{if(!(o||r)){o=!0,g();try{let e=await _();i||m(e.buildIntroCity()),await new Promise(e=>setTimeout(e,0)),!a&&!r&&h(e.buildTamrielField())}catch(e){i||u(e),a||d(e)}}};try{n=e()}catch{n=null}return n?(n.onmessage=e=>{let t=e.data;t?.t===`city`?m(t.city):t?.t===`field`?(h(t.field),g()):v()},n.onerror=e=>{e?.preventDefault?.(),v()},n.postMessage({t:`build`})):v(),f.catch(()=>{}),p.catch(()=>{}),{city:f,field:p,dispose(){r=!0,g()}}}var Q=`
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec3 uEye;
uniform vec3 uSun;
uniform vec3 uSunCol;
uniform vec3 uSkyAmb;
uniform vec3 uGroundAmb;
uniform float uNight;
uniform float uMist;
uniform float uTime;
uniform float uFogA;
uniform float uFogH;
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float hash13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, v = 0.0; for (int i = 0; i < 5; i++){ v += a * vnoise(p); p = mat2(1.6, -1.2, 1.2, 1.6) * p + 3.1; a *= 0.5; } return v; }
float fbm3(vec2 p){ float a = 0.5, v = 0.0; for (int i = 0; i < 3; i++){ v += a * vnoise(p); p = mat2(1.6, -1.2, 1.2, 1.6) * p + 3.1; a *= 0.5; } return v; }
vec3 toLinear(vec3 c){ return pow(c, vec3(2.2)); }
vec3 display(vec3 c){ c = max(c, 0.0); c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14); return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }

vec3 skyColour(vec3 ray){
  float s = uSun.y;
  float day = smoothstep(-0.14, 0.32, s);
  float up = max(ray.y, 0.0);
  vec3 zenith = mix(vec3(0.004, 0.007, 0.022), vec3(0.055, 0.13, 0.32), day);
  vec3 horizon = mix(vec3(0.018, 0.022, 0.05), vec3(0.42, 0.46, 0.52), day);
  vec2 rh = normalize(ray.xz + 1e-5), sh = normalize(uSun.xz + 1e-5);
  float toward = max(0.0, dot(rh, sh));
  float dawn = smoothstep(-0.2, 0.0, s) * (1.0 - smoothstep(0.12, 0.5, s));
  float hz = exp(-up * 5.5);
  vec3 c = mix(zenith, horizon, hz);
  c += (vec3(1.0, 0.34, 0.09) * pow(toward, 8.0) * 1.3 + vec3(0.5, 0.26, 0.2) * pow(toward, 2.5) * 0.18) * dawn * hz * hz;
  c += vec3(0.16, 0.07, 0.12) * dawn * exp(-up * 3.0) * 0.18;
  if (ray.y < 0.0) c = mix(c, horizon * 0.55, (1.0 - smoothstep(-0.25, 0.0, ray.y)));
  float cosS = dot(ray, uSun);
  c += uSunCol * (smoothstep(0.99972, 0.99992, cosS) * 7.0 + pow(max(cosS, 0.0), 380.0) * 1.1 + pow(max(cosS, 0.0), 22.0) * 0.16);
  return c;
}

// exponential height fog along a segment, in the form that never overflows: the two ends' densities, not a ratio of
// exponentials of the whole path (a ray from a continent's height reads exp(2800) the other way)
float heightFog(float a, float b, float y0, float y1, float len){
  float e0 = exp(-max(y0, -50.0) * b), e1 = exp(-max(y1, -50.0) * b), dy = (y1 - y0) * b;
  return abs(dy) < 1e-3 ? a * len * e0 : a * len * (e0 - e1) / dy;
}
vec3 aerial(vec3 col, vec3 p){
  vec3 d = p - uEye; float len = length(d); vec3 rd = d / max(len, 1e-3);
  float fog = heightFog(uFogA, 1.0 / uFogH, uEye.y, p.y, len);
  float mist = heightFog(0.0011 * uMist, 1.0 / 26.0, max(uEye.y, 0.0), max(p.y, 0.0), len) * (0.55 + 0.9 * vnoise(p.xz * 0.0035 + vec2(uTime * 0.03, uTime * 0.01)));
  vec3 sky = skyColour(rd);
  vec3 mistCol = uSkyAmb * 1.5 + uSunCol * 0.12 + sky * 0.25;
  col = mix(col, sky * 0.95, 1.0 - exp(-fog));
  return mix(col, mistCol, 1.0 - exp(-mist));
}

vec3 shade(vec3 albedo, vec3 n, float ao, float lit){
  float ndl = max(dot(n, uSun), 0.0);
  vec3 amb = mix(uGroundAmb, uSkyAmb, n.y * 0.5 + 0.5);
  return albedo * (amb * ao + uSunCol * ndl * lit);
}
`,be=`
uniform highp sampler2DShadow uShadow;
uniform mat4 uShadowVP;
uniform float uShadowOn;
float sunlit(vec3 w, vec3 n){
  if (uShadowOn < 0.5 || uSun.y <= 0.0) return uSun.y > 0.0 ? 1.0 : 0.0;
  vec4 s = uShadowVP * vec4(w + n * 2.5, 1.0);
  vec3 q = s.xyz / s.w * 0.5 + 0.5;
  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 || q.z > 1.0) return 1.0;
  vec2 tx = vec2(1.0 / 2048.0);
  float v = 0.0;
  v += texture(uShadow, vec3(q.xy + vec2(-0.5, -0.5) * tx, q.z - 0.0008));
  v += texture(uShadow, vec3(q.xy + vec2(0.5, -0.5) * tx, q.z - 0.0008));
  v += texture(uShadow, vec3(q.xy + vec2(-0.5, 0.5) * tx, q.z - 0.0008));
  v += texture(uShadow, vec3(q.xy + vec2(0.5, 0.5) * tx, q.z - 0.0008));
  return v * 0.25;
}
`,xe=`#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0, 1); }`,Se=`#version 300 es
${Q}
uniform vec2 uRes; uniform mat3 uBasis; uniform vec2 uHalf; uniform float uCirrus;
out vec4 o;
vec3 stars(vec3 ray){
  if (ray.y < -0.02) return vec3(0);
  vec2 g = vec2(atan(ray.z, ray.x), asin(clamp(ray.y, -1.0, 1.0))) * vec2(160.0, 160.0);
  vec2 i = floor(g), f = fract(g) - 0.5;
  float h = hash12(i);
  if (h < 0.991) return vec3(0);
  float tw = 0.65 + 0.35 * sin(uTime * (2.0 + h * 9.0) + h * 40.0);
  float r = exp(-dot(f, f) * 30.0);
  return mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.85, 0.7), hash12(i + 7.0)) * r * tw * (h - 0.991) * 200.0 * smoothstep(0.02, 0.3, ray.y);
}
vec3 moon(vec3 ray, vec3 at, float size, vec3 tint){
  float c = dot(ray, normalize(at));
  if (c < cos(size * 4.0)) return vec3(0);
  float disc = smoothstep(cos(size), cos(size * 0.92), c);
  vec3 a = normalize(at), t1 = normalize(cross(a, vec3(0, 1, 0))), t2 = cross(t1, a);
  vec2 q = vec2(dot(ray - a, t1), dot(ray - a, t2)) / size;
  float lit = smoothstep(-0.25, 0.35, dot(q, normalize(vec2(-0.8, -0.35))) + 0.55);
  float mare = 0.75 + 0.25 * fbm3(q * 3.0 + at.xy * 10.0);
  return tint * disc * (0.12 + 0.88 * lit) * mare + tint * pow(max(c, 0.0), 900.0) * 0.08;
}
void main(){
  vec2 q = gl_FragCoord.xy / uRes * 2.0 - 1.0;
  vec3 ray = normalize(uBasis * vec3(q.x * uHalf.x, q.y * uHalf.y, 1.0));
  vec3 c = skyColour(ray);
  float night = uNight;
  c += stars(ray) * night * night;
  c += (moon(ray, vec3(0.62, 0.30, -0.72), 0.075, vec3(0.62, 0.42, 0.36)) + moon(ray, vec3(0.80, 0.40, -0.44), 0.032, vec3(0.55, 0.57, 0.62))) * (0.25 + 0.75 * night);
  // high cloud: streaks lit rose at dawn, gold by day
  if (ray.y > 0.0) {
    vec2 p = ray.xz / (ray.y + 0.12) * 1.6 + vec2(uTime * 0.008, 0.0);
    float k = smoothstep(0.6, 0.9, fbm(p * vec2(1.0, 3.2))) * smoothstep(0.0, 0.18, ray.y) * uCirrus;
    float toward = pow(max(0.0, dot(normalize(ray.xz + 1e-5), normalize(uSun.xz + 1e-5))), 3.0);
    vec3 lit = mix(vec3(0.8, 0.34, 0.24), vec3(1.0, 0.86, 0.66), smoothstep(0.0, 0.3, uSun.y)) * (0.15 + 0.7 * toward) * smoothstep(-0.11, 0.04, uSun.y);
    c = mix(c, lit + uSkyAmb * 0.4, k * 0.45);
  }
  o = vec4(display(c), 1.0);
}`,Ce=`#version 300 es
precision highp float;
layout(location = 0) in vec2 aUv;
uniform sampler2D uField; uniform mat4 uVP; uniform vec3 uEye;
uniform vec2 uUnits; uniform vec2 uIC; uniform float uUnitM; uniform float uByteM; uniform float uExag; uniform float uShore;
out vec2 vUv; out vec3 vW;
void main(){
  vUv = aUv;
  float h = textureLod(uField, aUv, 0.0).a * 255.0;
  float y = h > 0.5 ? (h - uShore) * uByteM * uExag : -60.0 * uExag;
  vec2 pic = aUv * uUnits;
  vW = vec3((pic.x - uIC.x) * uUnitM, y, (pic.y - uIC.y) * uUnitM);
  gl_Position = uVP * vec4(vW - uEye, 1.0);
}`,we=`
uniform float uClouds;
float cloudCover(vec2 p){
  vec2 q = p / 210000.0 + vec2(uTime * 0.004, -uTime * 0.002);
  return smoothstep(0.58, 0.8, fbm(q) * 0.82 + vnoise(q * 9.0) * 0.18) * uClouds;
}
// the land below the field's texel (3.84 km): its fields and woods, its folds
float landDetail(vec2 p){ return fbm(p / 9000.0) * 0.5 + fbm(p / 1800.0) * 0.32 + vnoise(p / 520.0) * 0.18; }
vec3 paintClouds(vec3 c, vec2 p){
  float cv = cloudCover(p);
  float sh = cloudCover(p - uSun.xz / max(uSun.y, 0.2) * 9000.0);
  c *= 1.0 - 0.45 * sh;
  vec3 white = (uSunCol * max(uSun.y, 0.1) * 1.6 + uSkyAmb * 1.2) * 0.9;
  return mix(c, white, cv * 0.88);
}
`,Te=`#version 300 es
${Q}
${we}
uniform sampler2D uField; uniform sampler2D uBorder;
uniform vec2 uUnits; uniform float uUnitM; uniform float uByteM; uniform float uExag; uniform float uBorders;
uniform vec2 uIC; uniform float uMarker; uniform vec4 uRivers[32]; uniform int uRiverCount; uniform vec2 uCities[80]; uniform int uCityCount;
in vec2 vUv; in vec3 vW; out vec4 o;
float segDist(vec2 p, vec2 a, vec2 b){ vec2 ab = b - a; float t = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0); return length(p - a - ab * t); }
void main(){
  vec4 f = texture(uField, vUv);
  if (f.a * 255.0 < 2.5) discard;
  vec2 tx = 1.0 / vec2(textureSize(uField, 0));
  float hl = texture(uField, vUv - vec2(tx.x, 0)).a, hr = texture(uField, vUv + vec2(tx.x, 0)).a;
  float hd = texture(uField, vUv - vec2(0, tx.y)).a, hu = texture(uField, vUv + vec2(0, tx.y)).a;
  float k = 255.0 * uByteM * uExag;
  float sx = (hr - hl) * k / (2.0 * tx.x * uUnits.x * uUnitM), sz = (hu - hd) * k / (2.0 * tx.y * uUnits.y * uUnitM);
  vec3 n = normalize(vec3(-sx, 1.0, -sz));
  vec3 alb = toLinear(f.rgb);
  float dl = landDetail(vW.xz);
  alb *= 0.78 + 0.44 * dl;
  n = normalize(n + vec3(vnoise(vW.xz / 7000.0) - 0.5, 0.0, vnoise(vW.zx / 7000.0 + 5.0) - 0.5) * 0.35 * (1.0 - smoothstep(4e5, 2e6, uEye.y)));
  vec3 c = shade(alb, n, 1.0, 1.0);
  c = paintClouds(c, vW.xz);
  // the rivers: a meandering stroke a kilometre and more wide, the sea's own water
  vec2 pic = vUv * uUnits;
  vec2 wob = (vec2(fbm3(pic * 0.9), fbm3(pic * 0.9 + 7.0)) - 0.5) * 0.7;
  float rd = 1e9;
  vec2 q = pic + wob;
  for (int i = 0; i < 32; i++) {
    if (i >= uRiverCount) break;
    vec4 sg = uRivers[i];
    if (q.x < min(sg.x, sg.z) - 0.5 || q.x > max(sg.x, sg.z) + 0.5 || q.y < min(sg.y, sg.w) - 0.5 || q.y > max(sg.y, sg.w) + 0.5) continue;   // the segment's box first
    rd = min(rd, segDist(q, sg.xy, sg.zw));
  }
  float px = length(fwidth(pic));
  float river = 1.0 - smoothstep(0.07, 0.07 + max(px, 0.02), rd);
  c = mix(c, (uSkyAmb * 0.9 + uSunCol * max(uSun.y, 0.0) * 0.25) * toLinear(vec3(0.16, 0.3, 0.38)) * 2.0, river * 0.92);
  // the cities of the geography: a speck of stone and roofs each, a few kilometres across
  float town = 0.0;
  float speck = max(0.1, px * 1.6);   // never under a couple of pixels: on the last frame they are the map's dots
  for (int i = 0; i < 80; i++) { if (i >= uCityCount) break; town = max(town, 1.0 - smoothstep(speck, speck + max(px, 0.02), length(pic - uCities[i]))); }
  c = mix(c, toLinear(vec3(0.58, 0.5, 0.42)) * (uSkyAmb + uSunCol * max(uSun.y, 0.0) * 0.6), town * 0.85);
  float ink = texture(uBorder, vUv).r * uBorders;
  c = mix(c, vec3(1.0, 0.74, 0.34) * (uSunCol * 0.25 + 0.5), ink * 0.9);
  // the Imperial City, marked at the end: a gold point that breathes
  float dm = length(pic - uIC);
  c += vec3(1.0, 0.78, 0.4) * uMarker * (exp(-dm * dm * 8.0) * 1.6 + exp(-dm * 1.4) * 0.12) * (0.85 + 0.15 * sin(uTime * 3.0));
  o = vec4(display(aerial(c, vW)), 0.0);
}`,Ee=`#version 300 es
precision highp float;
uniform mat4 uVP; uniform vec3 uEye; uniform float uAltitude; uniform float uHalfSize;
out vec3 vW;
void main(){
  const vec2 corners[6] = vec2[6](vec2(-1, -1), vec2(1, -1), vec2(-1, 1), vec2(-1, 1), vec2(1, -1), vec2(1, 1));
  vec2 c = corners[gl_VertexID] * uHalfSize;
  vW = vec3(uEye.x + c.x, uAltitude, uEye.z + c.y);
  gl_Position = uVP * vec4(vW - uEye, 1.0);
}`,De=`#version 300 es
${Q}
${we}
uniform sampler2D uField; uniform vec2 uUnits; uniform vec2 uIC; uniform float uUnitM;
in vec3 vW; out vec4 o;
void main(){
  vec2 uv = (vW.xz / uUnitM + uIC) / uUnits;
  vec3 sea = toLinear(vec3(18.0, 46.0, 70.0) / 255.0) * 0.7;
  if (all(greaterThan(uv, vec2(0))) && all(lessThan(uv, vec2(1)))) sea = toLinear(texture(uField, uv).rgb) * 0.7;
  float dist = length(vW - uEye);
  float s = max(1.0, dist / 4000.0);
  vec2 p = vW.xz / s;
  float w1 = vnoise(p * 0.02 + uTime * 0.05), w2 = vnoise(p * 0.07 - uTime * 0.08);
  vec3 n = normalize(vec3((w1 - 0.5) * 0.12 + (w2 - 0.5) * 0.06, 1.0, (w2 - 0.5) * 0.1));
  vec3 v = normalize(uEye - vW);
  float fres = 0.02 + 0.98 * pow(1.0 - max(dot(v, n), 0.0), 5.0);
  vec3 refl = skyColour(reflect(-v, n));
  vec3 c = mix(sea * (uSkyAmb * 1.2 + uSunCol * max(uSun.y, 0.0) * 0.5), refl, fres);
  c += uSunCol * pow(max(dot(reflect(-uSun, n), v), 0.0), 220.0) * 2.5;
  c = paintClouds(c, vW.xz);
  o = vec4(display(aerial(c, vW)), 0.0);
}`,Oe=`#version 300 es
${Q}
layout(location = 0) in vec2 aXZ;
uniform mat4 uVP;
out vec3 vW;
float hills(vec2 p){ float r = length(p); float k = smoothstep(3100.0, 9000.0, r); return k * (fbm3(p * 0.00022) * 300.0 + fbm3(p * 0.0012) * 45.0 - 60.0); }
void main(){
  vW = vec3(aXZ.x, hills(aXZ), aXZ.y);
  gl_Position = uVP * vec4(vW - uEye, 1.0);
}`,ke=`#version 300 es
${Q}
${be}
${we}
uniform sampler2D uGround; uniform sampler2D uPlan; uniform float uSpan; uniform float uCellM; uniform float uCells;
uniform vec3 uFar; uniform float uRim; uniform float uLake; uniform float uIsle;
uniform sampler2D uField; uniform float uHasField; uniform vec2 uUnits; uniform vec2 uIC; uniform float uUnitM;
in vec3 vW; out vec4 o;
float towerR(float y){
  if (y < 44.0) return 172.0;
  if (y < 940.0) return mix(112.0, 76.0, (y - 44.0) / 896.0);
  if (y < 988.0) return 124.0;
  if (y < 1096.0) return mix(72.0, 54.0, (y - 988.0) / 108.0);
  return mix(54.0, 0.0, clamp((y - 1096.0) / 264.0, 0.0, 1.0));
}
// what the lake mirrors: the sky, and the Tower and the city wall where a reflected ray meets them
vec3 reflection(vec3 p, vec3 r){
  vec3 sky = skyColour(r);
  if (r.y <= 0.0) return sky;
  vec2 o = p.xz, dxz = r.xz;
  float dd = dot(dxz, dxz);
  // the city wall first: where the ray crosses its ring, if it is below the wall's walk there
  float b = dot(o, dxz), c0 = dot(o, o) - 1950.0 * 1950.0, disc = b * b - dd * c0;
  if (disc > 0.0) {
    float t = (-b - sqrt(disc)) / dd;
    if (t > 0.0 && p.y + r.y * t < 30.0) return mix(shade(toLinear(vec3(0.6, 0.56, 0.48)), normalize(vec3(-o - dxz * t, 0.0).xzy), 0.8, 1.0), sky, 0.15);
  }
  // the Tower: at the ray's nearest pass of its axis, is it inside the Tower's girth at that height
  float t = -b / max(dd, 1e-6);
  if (t > 0.0) {
    vec2 q = o + dxz * t; float y = p.y + r.y * t;
    if (y < 1360.0 && length(q) < towerR(y)) {
      vec3 n = normalize(vec3(-dxz.x, 0.0, -dxz.y));
      vec3 marble = toLinear(y > 1096.0 ? vec3(0.86, 0.66, 0.28) : vec3(0.86, 0.84, 0.78));
      return mix(shade(marble, n, 1.0, 1.0), sky, 0.18);
    }
  }
  return sky;
}
void main(){
  vec2 p = vW.xz;
  float r = length(p);
  vec3 fx = dFdx(vW), fy = dFdy(vW);
  vec3 n = normalize(cross(fy, fx)); if (n.y < 0.0) n = -n;
  vec4 wgt = vec4(0, 0, 0, 0);
  float open = 1.0;
  vec2 guv = (p + uSpan * 0.5) / uSpan;
  if (all(greaterThan(guv, vec2(0))) && all(lessThan(guv, vec2(1)))) {
    vec2 jit = (vec2(vnoise(p * 0.08), vnoise(p * 0.08 + 9.0)) - 0.5) * 0.9 / vec2(textureSize(uGround, 0));
    wgt = texture(uGround, guv + jit);
    open = clamp(1.0 - wgt.r - wgt.g - wgt.b - wgt.a, 0.0, 1.0);
  }
  float water = smoothstep(0.42, 0.58, wgt.r);
  // the land: stone paved in slabs, grass, sand, and past the lake the shore's meadows, woods and fields
  float g = fbm3(p * 0.05);
  vec2 slab = fract(p / vec2(2.4, 1.6) + vec2(floor(p.y / 1.6) * 0.37, 0.0));
  float joint = (1.0 - smoothstep(0.0, 0.05, min(min(slab.x, 1.0 - slab.x), min(slab.y, 1.0 - slab.y)))) * (1.0 - smoothstep(60.0, 400.0, length(vW - uEye)));
  vec3 stone = vec3(0.6, 0.57, 0.5) * (0.88 + 0.2 * g) * (1.0 - joint * 0.3);
  vec3 grass = mix(vec3(0.27, 0.36, 0.16), vec3(0.36, 0.42, 0.2), g);
  vec3 sand = vec3(0.68, 0.62, 0.47) * (0.9 + 0.15 * g);
  float wood = smoothstep(0.48, 0.62, fbm3(p * 0.0011 + 4.0));
  vec3 meadow = mix(mix(vec3(0.33, 0.42, 0.2), vec3(0.4, 0.45, 0.24), fbm3(p * 0.004)), vec3(0.2, 0.3, 0.14), wood * 0.8);
  vec3 farLin = toLinear(uHasField > 0.5 ? texture(uField, (p / uUnitM + uIC) / uUnits).rgb : uFar) * (0.78 + 0.44 * landDetail(p));
  float wsum = wgt.g + wgt.b + wgt.a + open + 1e-4;
  vec3 land = (sand * wgt.g + grass * wgt.b + stone * wgt.a + meadow * open) / wsum;
  // a plan cell of Daggerfall's blocks: its streets worn darker
  vec2 cell = (p / uCellM) + uCells * 0.5;
  float code = texture(uPlan, (floor(cell) + 0.5) / uCells).r * 255.0;
  if (abs(code - 3.0) < 0.5) land *= 0.86 + 0.08 * vnoise(p * 0.3);
  vec3 alb = mix(toLinear(land), farLin, smoothstep(3200.0, 9000.0, r) * open);
  float lit = sunlit(vW, n);
  vec3 c = shade(alb, n, 1.0, lit);
  if (water > 0.0) {
    vec3 v = normalize(uEye - vW);
    float dist = length(uEye - vW);
    float s = max(1.0, dist / 300.0);
    float a = vnoise(p / s * 0.9 + vec2(uTime * 0.35, 0.0)), b = vnoise(p / s * 2.3 - vec2(0.0, uTime * 0.5));
    vec3 wn = normalize(vec3((a - 0.5) * 0.06 + (b - 0.5) * 0.03, 1.0, (b - 0.5) * 0.06));
    float fres = 0.03 + 0.97 * pow(1.0 - max(dot(v, wn), 0.0), 5.0);
    vec3 deep = toLinear(vec3(0.05, 0.11, 0.13)) * (uSkyAmb + uSunCol * max(uSun.y, 0.0) * 0.4);
    vec3 wc = mix(deep, reflection(vW, reflect(-v, wn)), fres);
    wc += uSunCol * pow(max(dot(reflect(-uSun, wn), v), 0.0), 300.0) * 3.0 * lit;
    c = mix(c, wc, water);
  }
  // the rim fades into the continent drawn under it (premultiplied; the sky's mask is kept where it shows through)
  if (r > 8000.0) c = mix(c, paintClouds(c, p), smoothstep(8000.0, 20000.0, r));
  float rim = 1.0 - smoothstep(uRim * 0.6, uRim * 0.95, r);
  o = vec4(display(aerial(c, vW)) * rim, rim);
}`,Ae=`#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos; layout(location = 1) in vec3 aNormal; layout(location = 2) in vec2 aUv; layout(location = 3) in float aMat;
uniform mat4 uVP; uniform vec3 uEye;
out vec3 vW; out vec3 vN; out vec2 vUv; flat out int vMat;
void main(){ vW = aPos; vN = aNormal; vUv = aUv; vMat = int(aMat + 0.5); gl_Position = uVP * vec4(aPos - uEye, 1.0); }`,je=`#version 300 es
${Q}
${be}
in vec3 vW; in vec3 vN; in vec2 vUv; flat in int vMat; out vec4 o;
float courses(vec3 w, vec3 n, float h, float l){
  float along = abs(n.x) > abs(n.z) ? w.z : w.x;
  float row = floor(w.y / h);
  vec2 q = vec2(fract(along / l + row * 0.5), fract(w.y / h));
  float j = 1.0 - smoothstep(0.0, 0.035, min(min(q.x, 1.0 - q.x) * l / h, min(q.y, 1.0 - q.y)));
  return j * 0.4 + (hash12(vec2(floor(along / l + row * 0.5), row)) - 0.5) * 0.18;
}
void main(){
  vec3 n = normalize(gl_FrontFacing ? vN : -vN);
  vec3 alb; float spec = 0.0, rough = 60.0;
  float near = (1.0 - smoothstep(120.0, 900.0, length(vW - uEye)));
  if (vMat == 0) { // marble: pale, veined
    float v = abs(fbm3(vW.xz * 0.025 + vW.y * 0.012) - 0.5);
    alb = vec3(0.74, 0.72, 0.67) * (0.95 + 0.08 * vnoise(vW.xy * 0.05 + vW.zy * 0.05)) * (1.0 - (v < 0.02 ? 0.12 : 0.0) * near);
    spec = 0.25; rough = 40.0;
  } else if (vMat == 1) { alb = vec3(0.86, 0.66, 0.28); spec = 1.4; rough = 24.0;
  } else if (vMat == 2) { alb = vec3(0.64, 0.6, 0.52) * (1.0 - courses(vW, n, 0.9, 1.7) * near);
  } else if (vMat == 3) { alb = vec3(0.3, 0.33, 0.38) * (0.85 + 0.25 * step(0.5, fract(vW.y / 0.5)) * near);
  } else if (vMat == 4) { alb = vec3(0.56, 0.53, 0.47) * (1.0 - courses(vW, n, 1.2, 2.4) * near);
  } else if (vMat == 5) { alb = vec3(0.05, 0.045, 0.04);
  } else if (vMat == 7) { alb = vec3(0.25, 0.34, 0.52) * (0.85 + 0.25 * step(0.5, fract(vW.y / 0.45)) * near); spec = 0.2;
  } else if (vMat == 8) { alb = vec3(0.44, 0.31, 0.2) * (0.85 + 0.2 * vnoise(vW.xz * 2.0 + vW.y));
  } else if (vMat == 10) { alb = vec3(0.8, 0.64, 0.42);
  } else if (vMat == 11) { float pt = smoothstep(0.45, 0.7, fbm3(vW.xz * 0.3 + vW.y * 0.2)); alb = mix(vec3(0.52, 0.38, 0.2), vec3(0.32, 0.52, 0.44), pt); spec = 0.8 * (1.0 - pt);
  } else if (vMat == 16) { alb = vec3(0.84, 0.72, 0.52) * (1.0 - courses(vW, n, 1.1, 2.2) * near * 0.7);
  } else { alb = vec3(0.62, 0.6, 0.56); }
  vec3 a = toLinear(alb);
  float ao = 0.55 + 0.45 * smoothstep(0.0, 14.0, vW.y);
  float lit = sunlit(vW, n);
  vec3 c = shade(a, n, ao, lit);
  // the palace's windows up the Tower, lit before dawn: slits in rows round the shaft
  float axis = length(vW.xz);
  if (vMat == 0 && axis < 180.0 && vW.y > 60.0 && vW.y < 1090.0 && abs(n.y) < 0.4) {
    float col = atan(vW.z, vW.x) * 56.0 / 6.2831853, row = vW.y / 11.0;
    vec2 f = fract(vec2(col, row));
    float slit = step(0.42, f.x) * step(f.x, 0.58) * step(0.25, f.y) * step(f.y, 0.75);
    float on = step(0.5, hash12(floor(vec2(col, row))));
    c += vec3(1.0, 0.66, 0.3) * slit * on * uNight * 2.2;
  }
  // the gilt: ribbed, brightest along its arrises
  if (vMat == 1) a *= 0.82 + 0.3 * smoothstep(0.3, 0.5, abs(fract(atan(vW.z, vW.x) * 16.0 / 6.2831853) - 0.5)) * near;
  vec3 v = normalize(uEye - vW);
  c += uSunCol * spec * pow(max(dot(reflect(-uSun, n), v), 0.0), rough) * lit * (vMat == 1 ? toLinear(alb) * 2.0 : vec3(0.6));
  if (vMat == 1 || vMat == 11) { vec3 env = skyColour(reflect(-v, n)); c = mix(c, env * toLinear(alb) * 1.4, vMat == 1 ? 0.55 : 0.2); }
  o = vec4(display(aerial(c, vW)), 0.0);
}`,Me=`#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec4 iA; layout(location = 2) in vec4 iB; layout(location = 3) in vec4 iC; layout(location = 4) in vec2 iD;
uniform mat4 uVP; uniform vec3 uEye; uniform int uPart;
out vec3 vW; out vec3 vWall; flat out float vSeed; flat out float vRoof; flat out float vKind; out float vH; out float vLocalY;
void main(){
  float w = iA.z, d = iA.w, h = iB.x, roofH = iB.y, kind = iD.x;
  vec3 p;
  if (uPart == 0) { p = vec3(aPos.x * w, aPos.y * h, aPos.z * d); }
  else {
    float k = kind < 0.5 ? 1.0 : kind < 1.5 ? 0.0 : 1.0;
    float rh = kind > 1.5 ? 1.2 : roofH;
    float ox = w + 1.2, oz = d + 1.2;
    float x = aPos.y > 0.5 ? aPos.x * k : aPos.x;
    p = vec3(x * ox, h + aPos.y * rh, aPos.z * (aPos.y > 0.5 ? 0.0 : oz));
    if (kind > 1.5) p = vec3(aPos.x * w, h + aPos.y * rh, aPos.z * d);
  }
  float a = iB.z * 1.5707963;
  p = vec3(p.x * cos(a) - p.z * sin(a), p.y, p.x * sin(a) + p.z * cos(a));
  vW = p + vec3(iA.x, 0.0, iA.y);
  vWall = iC.rgb; vSeed = iB.w; vRoof = iC.a; vKind = iD.y; vH = h; vLocalY = p.y;
  gl_Position = uVP * vec4(vW - uEye, 1.0);
}`,Ne=`#version 300 es
${Q}
${be}
uniform int uPart; uniform vec3 uRoofs[6];
in vec3 vW; in vec3 vWall; flat in float vSeed; flat in float vRoof; flat in float vKind; in float vH; in float vLocalY; out vec4 o;
void main(){
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
  if (dot(n, uEye - vW) < 0.0) n = -n;
  float dist = length(uEye - vW);
  vec3 alb; vec3 glow = vec3(0);
  if (uPart == 1) {
    alb = uRoofs[int(vRoof + 0.5)] * (0.8 + 0.3 * vSeed);
    float rows = step(0.5, fract(vW.y / 0.42));
    alb *= 1.0 - 0.12 * rows * (1.0 - smoothstep(60.0, 300.0, dist));
  } else {
    alb = vWall * (0.86 + 0.22 * vSeed);
    float along = abs(n.x) > abs(n.z) ? vW.z : vW.x;
    float y = vLocalY;
    if (y < 1.2) alb *= 0.72;
    // half-timber on the upper floors of a third of the houses
    if (vKind < 0.5 && vSeed > 0.66 && y > 3.4) {
      float beam = step(fract(along / 1.5), 0.12) + step(fract((y - 3.4) / 2.9), 0.1);
      alb = mix(vec3(0.9, 0.86, 0.76), vec3(0.24, 0.16, 0.1), clamp(beam, 0.0, 1.0));
    }
    // the windows, a floor every 3.2 m; before dawn a share of them lit
    vec2 cell = vec2(along / 2.8, (y - 2.0) / 3.2);
    vec2 f = fract(cell);
    float win = step(0.36, f.x) * step(f.x, 0.64) * step(0.3, f.y) * step(f.y, 0.74) * step(1.0, cell.y) * step(y, vH - 1.0) * (1.0 - smoothstep(200.0, 700.0, dist));
    float on = step(0.6, hash13(vec3(floor(cell), vSeed * 97.0)));
    alb = mix(alb, vec3(0.1, 0.11, 0.13), win);
    glow = vec3(1.0, 0.62, 0.28) * win * on * uNight * 2.4;
    // at a distance a lit window is a point of light, not a pane
    float far = smoothstep(500.0, 2200.0, dist) * step(0.7, hash13(vec3(floor(vW.xz / 6.0), floor(y / 3.2)))) * step(2.0, y) * step(y, vH - 1.0);
    glow += vec3(1.0, 0.6, 0.25) * far * uNight * 1.2;
  }
  vec3 a = toLinear(alb);
  float ao = 0.6 + 0.4 * smoothstep(0.0, 6.0, vLocalY);
  vec3 c = shade(a, n, ao, sunlit(vW, n)) + glow;
  o = vec4(display(aerial(c, vW)), 0.0);
}`,Pe=`#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos; layout(location = 1) in vec4 iT;
uniform mat4 uVP; uniform vec3 uEye; uniform float uTime;
out vec3 vW; out vec3 vN; flat out float vSeed; out float vY;
void main(){
  // a tree past the haze's reach is folded away - thirty thousand of them, most a pixel or less
  float h = iT.z * (1.0 - step(iT.z * 320.0, length(iT.xy - uEye.xz))), s = iT.w;   // past ~1.5 px tall
  float rad = h * (0.26 + 0.12 * s);
  vec3 p = vec3(aPos.x * rad, aPos.y * h, aPos.z * rad);
  float sway = sin(uTime * 1.3 + s * 40.0) * 0.015 * h * aPos.y;
  vW = vec3(iT.x + p.x + sway, p.y, iT.y + p.z);
  vN = normalize(vec3(aPos.x, (aPos.y - 0.55) * 2.0, aPos.z));
  vSeed = s; vY = aPos.y;
  gl_Position = uVP * vec4(vW - uEye, 1.0);
}`,Fe=`#version 300 es
${Q}
${be}
in vec3 vW; in vec3 vN; flat in float vSeed; in float vY; out vec4 o;
void main(){
  vec3 n = normalize(vN + (vec3(vnoise(vW.xz * 0.7), 0.0, vnoise(vW.zx * 0.7 + 3.0)) - 0.5) * 0.9);
  vec3 alb = vY < 0.2 ? vec3(0.22, 0.16, 0.1) : mix(vec3(0.12, 0.2, 0.08), vec3(0.22, 0.3, 0.12), vSeed) * (0.75 + 0.5 * vnoise(vW.xz * 1.3 + vW.y));
  float ao = 0.45 + 0.55 * smoothstep(0.15, 1.0, vY);
  vec3 c = shade(toLinear(alb), n, ao, sunlit(vW, n));
  o = vec4(display(aerial(c, vW)), 0.0);
}`,Ie=`#version 300 es
precision highp float;
uniform mat4 uVP; uniform vec3 uEye; uniform float uTime;
out vec3 vW;
float h(float n){ return fract(sin(n * 127.1) * 43758.5453); }
void main(){
  int bird = gl_VertexID / 6, k = gl_VertexID % 6;
  float b = float(bird), s1 = h(b), s2 = h(b + 17.0), s3 = h(b + 41.0);
  float radius = 260.0 + s1 * 520.0, speed = (0.08 + s2 * 0.06) * (s3 > 0.5 ? 1.0 : 0.85);
  float a = uTime * speed + s1 * 6.2831;
  vec3 c = vec3(cos(a) * radius, 880.0 + s2 * 380.0 + sin(uTime * 0.5 + b) * 18.0, sin(a) * radius);
  vec3 fwd = normalize(vec3(-sin(a), 0.0, cos(a)));
  vec3 side = normalize(cross(fwd, vec3(0, 1, 0)));
  float flap = sin(uTime * (7.0 + s3 * 3.0) + b) * 0.55;
  float span = 2.6 + s3 * 1.4;
  vec3 tip = side * span * cos(flap) + vec3(0, span * sin(flap), 0);
  vec3 p = k == 0 ? c - fwd * 0.6 : k == 1 ? c + fwd * 0.9 : k == 2 ? c + tip : k == 3 ? c - fwd * 0.6 : k == 4 ? c + fwd * 0.9 : c - tip * vec3(1, -1, 1) - vec3(0, 2.0 * span * sin(flap), 0);
  vW = p;
  gl_Position = uVP * vec4(p - uEye, 1.0);
}`,Le=`#version 300 es
${Q}
in vec3 vW; out vec4 o;
void main(){ o = vec4(display(aerial(vec3(0.012, 0.011, 0.01) + uSkyAmb * 0.05, vW)), 0.0); }`,Re=`#version 300 es
${Q}
uniform float uCover;
in vec3 vW; out vec4 o;
void main(){
  vec2 p = vW.xz / 2600.0 + vec2(uTime * 0.02, uTime * 0.008) + vW.y * 0.001;
  float d = smoothstep(0.5, 0.8, fbm(p) * 0.85 + vnoise(p * 7.0) * 0.15) * uCover;
  float r = length(vW.xz);
  d *= 1.0 - smoothstep(26000.0, 34000.0, r);
  if (d < 0.01) discard;
  float above = step(vW.y, uEye.y);
  vec3 c = mix(uSkyAmb * 0.9 + uSunCol * 0.15, uSunCol * max(uSun.y, 0.05) * 1.6 + uSkyAmb * 1.3, above * 0.7 + 0.3 * fbm3(p * 3.0));
  float a = d * 0.72;
  o = vec4(display(aerial(c, vW)) * a, a);
}`,ze=`#version 300 es
precision highp float;
uniform sampler2D uScene; uniform vec2 uRes; uniform vec2 uSunUv; uniform float uSunVis; uniform vec3 uRayCol;
uniform float uFlare; uniform float uTime; uniform float uWarm;
out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = texture(uScene, uv).rgb;
  vec3 b = textureLod(uScene, uv, 2.0).rgb * 0.45 + textureLod(uScene, uv, 4.0).rgb * 0.35 + textureLod(uScene, uv, 6.0).rgb * 0.3;
  c += max(b - 0.6, 0.0) * 0.85;
  if (uSunVis > 0.001) {
    vec2 asp = vec2(uRes.x / uRes.y, 1.0);
    vec2 d = (uSunUv - uv) / 40.0;
    vec2 p = uv; float acc = 0.0, wgt = 1.0;
    for (int i = 0; i < 40; i++) {
      p += d;
      vec4 s = texture(uScene, p);
      acc += s.a * max(dot(s.rgb, vec3(0.3, 0.5, 0.2)) - 0.35, 0.0) * wgt;
      wgt *= 0.96;
    }
    float fall = (1.0 - smoothstep(0.0, 1.3, length((uv - uSunUv) * asp)));
    c += uRayCol * acc / 40.0 * uSunVis * 2.2 * fall;
    c += uRayCol * uFlare * exp(-length((uv - uSunUv) * asp) * 3.5) * 0.6;
  }
  c = clamp(c, 0.0, 1.0);
  float l = dot(c, vec3(0.3, 0.55, 0.15));
  c = mix(c, c * c * (3.0 - 2.0 * c), 0.35);
  c *= mix(vec3(0.94, 1.0, 1.05), vec3(1.05, 1.0, 0.92), smoothstep(0.15, 0.7, l));
  c = mix(c, vec3(l) * vec3(1.08, 0.98, 0.82), uWarm * 0.28);
  c = mix(vec3(0.012, 0.016, 0.022), c, 0.985);
  c += (hash(uv * uRes + fract(uTime) * 61.0) - 0.5) * 0.022;
  o = vec4(c, 1.0);
}`,Be=`#version 300 es
precision mediump float;
out vec4 o;
void main(){ o = vec4(1); }`,Ve=9e5,He=4e4,Ue=2048,We=3600,Ge=6e4,Ke=4e4,qe=4e5,Je=25e5,Ye=6e4,Xe=[1400,3e4],Ze=.0018;function Qe(e=256,t=160){let n=new Float32Array((e+1)*(t+1)*2);for(let r=0;r<=t;r++)for(let i=0;i<=e;i++){let a=(r*(e+1)+i)*2;n[a]=i/e,n[a+1]=r/t}let r=new Uint32Array(e*t*6),i=0;for(let n=0;n<t;n++)for(let t=0;t<e;t++){let a=n*(e+1)+t,o=a+e+1;r.set([a,o,a+1,a+1,o,o+1],i),i+=6}return{vertices:n,indices:r}}function $e(e=256,t=He,n=2.3){let r=Qe(e,e);for(let e=0;e<r.vertices.length;e++){let i=r.vertices[e]*2-1;r.vertices[e]=Math.sign(i)*t*Math.abs(i)**n}return r}var et=new Float32Array([-.5,0,.5,.5,0,.5,.5,1,.5,-.5,1,.5,.5,0,-.5,-.5,0,-.5,-.5,1,-.5,.5,1,-.5,.5,0,.5,.5,0,-.5,.5,1,-.5,.5,1,.5,-.5,0,-.5,-.5,0,.5,-.5,1,.5,-.5,1,-.5,-.5,1,.5,.5,1,.5,.5,1,-.5,-.5,1,-.5]),tt=new Uint16Array(Array.from({length:5},(e,t)=>[0,1,2,0,2,3].map(e=>e+t*4)).flat()),nt=new Float32Array([-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5,-.5,1,0,.5,1,0]),rt=new Uint16Array([0,1,5,0,5,4,2,3,4,2,4,5,3,0,4,1,2,5]),it=(()=>{let e=[[.36,.72],[.7,.92]],t=[0,1,0,0,.24,0],n=[];for(let[n,r]of e)for(let e=0;e<5;e++){let i=e/5*Math.PI*2+n*2;t.push(Math.cos(i)*r,n,Math.sin(i)*r)}let r=(e,t)=>2+e*5+t%5;for(let e=0;e<5;e++)n.push(1,r(0,e+1),r(0,e)),n.push(r(0,e),r(0,e+1),r(1,e+1),r(0,e),r(1,e+1),r(1,e)),n.push(0,r(1,e),r(1,e+1));let i=t.length/3;for(let e=0;e<3;e++){let n=e/3*Math.PI*2;t.push(Math.cos(n)*.07,0,Math.sin(n)*.07,Math.cos(n)*.07,.38,Math.sin(n)*.07)}for(let e=0;e<3;e++){let t=i+e*2,r=i+(e+1)%3*2;n.push(t,r,r+1,t,r+1,t+1)}return{v:new Float32Array(t),i:new Uint16Array(n)}})(),at=(e,t,n)=>Math.max(t,Math.min(n,e)),ot=new Float32Array(128);ee.slice(0,32).forEach((e,t)=>ot.set(e,t*4));var st=new Float32Array(160);x.slice(0,80).forEach((e,t)=>st.set(e,t*2));var ct=(e,t,n)=>{let r=at((n-e)/(t-e),0,1);return r*r*(3-2*r)};function lt(r,{build:i=Z}={}){let l=r.getContext(`webgl2`,{alpha:!1,antialias:!1,powerPreference:`high-performance`});if(!l)return null;let u=[],d=!1,m=null,h=null,g=(e,t)=>(u.push(()=>t.call(l,e)),e),_={sky:[xe,Se],continent:[Ce,Te],ocean:[Ee,De],ground:[Oe,ke],landmark:[Ae,je],house:[Me,Ne],tree:[Pe,Fe],bird:[Ie,Le],deck:[Ee,Re],post:[xe,ze],landmarkDepth:[Ae,Be],houseDepth:[Me,Be]},v=Object.values(_),S=()=>{if(!d){d=!0,m?.dispose(),h||t(l,v);for(let e of u.reverse())e();u.length=0,C(),p(l)}},C=f(S);try{let t=e(l,v),u=()=>{let e={};for(let[t,[r,i]]of Object.entries(_)){let a=g(n(l,r,i,`intro ${t}`),l.deleteProgram),o=new Map;e[t]={program:a,u:e=>(o.has(e)||o.set(e,l.getUniformLocation(a,e)),o.get(e))}}return e},f=e=>globalThis.requestAnimationFrame&&!globalThis.document?.hidden?globalThis.requestAnimationFrame(e):setTimeout(e,32),p=new Promise(e=>{let n=()=>{if(d)return e(!1);if(!t())return void f(n);try{h=u(),e(!0)}catch(t){console.warn(`[intro] landscape unavailable:`,t.message),S(),e(!1)}};n()}),C=g(l.createVertexArray(),l.deleteVertexArray),w=(e,t=2)=>{let n=g(l.createVertexArray(),l.deleteVertexArray);return l.bindVertexArray(n),l.bindBuffer(l.ARRAY_BUFFER,g(l.createBuffer(),l.deleteBuffer)),l.bufferData(l.ARRAY_BUFFER,e.vertices,l.STATIC_DRAW),l.enableVertexAttribArray(0),l.vertexAttribPointer(0,t,l.FLOAT,!1,0,0),l.bindBuffer(l.ELEMENT_ARRAY_BUFFER,g(l.createBuffer(),l.deleteBuffer)),l.bufferData(l.ELEMENT_ARRAY_BUFFER,e.indices,l.STATIC_DRAW),l.bindVertexArray(null),{vao:n,count:e.indices.length}},T=w(Qe(640,400)),ne=w($e()),E=Math.min(4,l.getParameter(l.MAX_SAMPLES)||0),re=g(l.createFramebuffer(),l.deleteFramebuffer),D=g(l.createRenderbuffer(),l.deleteRenderbuffer),O=g(l.createRenderbuffer(),l.deleteRenderbuffer),k=g(l.createFramebuffer(),l.deleteFramebuffer),A=g(l.createTexture(),l.deleteTexture),j=0,M=0,N=(e,t)=>{(e!==j||t!==M)&&(j=e,M=t,l.bindRenderbuffer(l.RENDERBUFFER,D),l.renderbufferStorageMultisample(l.RENDERBUFFER,E,l.RGBA8,e,t),l.bindRenderbuffer(l.RENDERBUFFER,O),l.renderbufferStorageMultisample(l.RENDERBUFFER,E,l.DEPTH_COMPONENT24,e,t),l.bindFramebuffer(l.FRAMEBUFFER,re),l.framebufferRenderbuffer(l.FRAMEBUFFER,l.COLOR_ATTACHMENT0,l.RENDERBUFFER,D),l.framebufferRenderbuffer(l.FRAMEBUFFER,l.DEPTH_ATTACHMENT,l.RENDERBUFFER,O),l.bindTexture(l.TEXTURE_2D,A),l.texImage2D(l.TEXTURE_2D,0,l.RGBA8,e,t,0,l.RGBA,l.UNSIGNED_BYTE,null),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_MIN_FILTER,l.LINEAR_MIPMAP_LINEAR),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_MAG_FILTER,l.LINEAR),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_WRAP_S,l.CLAMP_TO_EDGE),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_WRAP_T,l.CLAMP_TO_EDGE),l.bindFramebuffer(l.FRAMEBUFFER,k),l.framebufferTexture2D(l.FRAMEBUFFER,l.COLOR_ATTACHMENT0,l.TEXTURE_2D,A,0),l.bindFramebuffer(l.FRAMEBUFFER,null))},P=g(l.createTexture(),l.deleteTexture),F=g(l.createFramebuffer(),l.deleteFramebuffer);l.bindTexture(l.TEXTURE_2D,P),l.texImage2D(l.TEXTURE_2D,0,l.DEPTH_COMPONENT24,Ue,Ue,0,l.DEPTH_COMPONENT,l.UNSIGNED_INT,null),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_MIN_FILTER,l.LINEAR),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_MAG_FILTER,l.LINEAR),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_COMPARE_MODE,l.COMPARE_REF_TO_TEXTURE),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_COMPARE_FUNC,l.LEQUAL),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_WRAP_S,l.CLAMP_TO_EDGE),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_WRAP_T,l.CLAMP_TO_EDGE),l.bindFramebuffer(l.FRAMEBUFFER,F),l.framebufferTexture2D(l.FRAMEBUFFER,l.DEPTH_ATTACHMENT,l.TEXTURE_2D,P,0);let ie=l.checkFramebufferStatus(l.FRAMEBUFFER)===l.FRAMEBUFFER_COMPLETE;l.bindFramebuffer(l.FRAMEBUFFER,null);let I=(e,t,n,r,i,{filter:a=l.LINEAR,mips:o=!1}={})=>{let s=g(l.createTexture(),l.deleteTexture);return l.bindTexture(l.TEXTURE_2D,s),l.pixelStorei(l.UNPACK_ALIGNMENT,1),l.texImage2D(l.TEXTURE_2D,0,n,e,t,0,r,l.UNSIGNED_BYTE,i),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_MIN_FILTER,o?l.LINEAR_MIPMAP_LINEAR:a),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_MAG_FILTER,a),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_WRAP_S,l.CLAMP_TO_EDGE),l.texParameteri(l.TEXTURE_2D,l.TEXTURE_WRAP_T,l.CLAMP_TO_EDGE),o&&l.generateMipmap(l.TEXTURE_2D),s},L=new Uint8Array([18,46,70,0]),R={city:null,field:{rgba:I(1,1,l.RGBA8,l.RGBA,L),border:I(1,1,l.R8,l.RED,new Uint8Array(1)),placeholder:!0},farGround:[.36,.44,.24]},z=e=>{if(d)return;let t=e.landmarks,n=e.layout,r=g(l.createVertexArray(),l.deleteVertexArray);l.bindVertexArray(r);let i=(e,t,n,r=l.FLOAT)=>{l.bindBuffer(l.ARRAY_BUFFER,g(l.createBuffer(),l.deleteBuffer)),l.bufferData(l.ARRAY_BUFFER,t,l.STATIC_DRAW),l.enableVertexAttribArray(e),l.vertexAttribPointer(e,n,r,!1,0,0)};i(0,t.positions,3),i(1,t.normals,3),i(2,t.uvs,2),i(3,t.material,1,l.UNSIGNED_BYTE),l.bindBuffer(l.ELEMENT_ARRAY_BUFFER,g(l.createBuffer(),l.deleteBuffer)),l.bufferData(l.ELEMENT_ARRAY_BUFFER,t.indices,l.STATIC_DRAW);let a={vao:r,count:t.indices.length},o=g(l.createBuffer(),l.deleteBuffer);l.bindBuffer(l.ARRAY_BUFFER,o),l.bufferData(l.ARRAY_BUFFER,e.buildings,l.STATIC_DRAW);let s=(e,t)=>{let r=g(l.createVertexArray(),l.deleteVertexArray);l.bindVertexArray(r),l.bindBuffer(l.ARRAY_BUFFER,g(l.createBuffer(),l.deleteBuffer)),l.bufferData(l.ARRAY_BUFFER,e,l.STATIC_DRAW),l.enableVertexAttribArray(0),l.vertexAttribPointer(0,3,l.FLOAT,!1,0,0),l.bindBuffer(l.ARRAY_BUFFER,o);let i=n.buildingFloats*4;for(let[e,t,n]of[[1,4,0],[2,4,16],[3,4,32],[4,2,48]])l.enableVertexAttribArray(e),l.vertexAttribPointer(e,t,l.FLOAT,!1,i,n),l.vertexAttribDivisor(e,1);return l.bindBuffer(l.ELEMENT_ARRAY_BUFFER,g(l.createBuffer(),l.deleteBuffer)),l.bufferData(l.ELEMENT_ARRAY_BUFFER,t,l.STATIC_DRAW),{vao:r,count:t.length}},c=s(et,tt),u=s(nt,rt),f=g(l.createVertexArray(),l.deleteVertexArray);l.bindVertexArray(f),l.bindBuffer(l.ARRAY_BUFFER,g(l.createBuffer(),l.deleteBuffer)),l.bufferData(l.ARRAY_BUFFER,it.v,l.STATIC_DRAW),l.enableVertexAttribArray(0),l.vertexAttribPointer(0,3,l.FLOAT,!1,0,0),l.bindBuffer(l.ARRAY_BUFFER,g(l.createBuffer(),l.deleteBuffer)),l.bufferData(l.ARRAY_BUFFER,e.trees,l.STATIC_DRAW),l.enableVertexAttribArray(1),l.vertexAttribPointer(1,4,l.FLOAT,!1,n.treeFloats*4,0),l.vertexAttribDivisor(1,1),l.bindBuffer(l.ELEMENT_ARRAY_BUFFER,g(l.createBuffer(),l.deleteBuffer)),l.bufferData(l.ELEMENT_ARRAY_BUFFER,it.i,l.STATIC_DRAW),l.bindVertexArray(null);let p=Math.round(Math.sqrt(e.ground.length)),m=new Uint8Array(p*p*4);for(let t=0;t<e.ground.length;t++){let n=e.ground[t];n<4&&(m[t*4+n]=255)}R.city={landmarks:a,body:c,roof:u,houses:e.buildingCount,trees:{vao:f,count:it.i.length,instances:e.trees.length/n.treeFloats},ground:I(p,p,l.RGBA8,l.RGBA,m),plan:I(n.cells,n.cells,l.R8,l.RED,e.plan,{filter:l.NEAREST}),layout:n,roofs:new Float32Array(n.roofs.flatMap(e=>e.map(e=>e/255)))}},B=e=>{if(d)return;R.field={rgba:I(e.w,e.h,l.RGBA8,l.RGBA,e.rgba,{mips:!0}),border:I(e.w,e.h,l.R8,l.RED,e.border,{mips:!0})};let t=b(e,y[0]+1.6,y[1]+1.6);R.farGround=t.map(e=>e/255)};m=i();let V=m.city.then(e=>(z(e),!d)).catch(e=>(console.warn(`[intro] the city did not build:`,e.message),!1)),H=Promise.all([p,V]).then(([e,t])=>e&&t&&!d),ae=m.field.then(e=>(B(e),!d)).catch(e=>(console.warn(`[intro] the continent did not build:`,e.message),!1)),oe=Promise.all([p,ae]).then(([e,t])=>e&&t&&!d),U=new Float32Array(16),W=new Float32Array(16),se=new Float32Array(9),G=null,K={vp:new Float32Array(16),eye:[0,0,0],width:1,height:1},q=(e,t,n)=>{l.uniform3fv(e.u(`uEye`),n),l.uniform3fv(e.u(`uSun`),t.sun),l.uniform3fv(e.u(`uSunCol`),t.sunCol),l.uniform3fv(e.u(`uSkyAmb`),t.skyAmb),l.uniform3fv(e.u(`uGroundAmb`),t.groundAmb),l.uniform1f(e.u(`uNight`),t.night),l.uniform1f(e.u(`uMist`),t.mist),l.uniform1f(e.u(`uTime`),t.time),l.uniform1f(e.u(`uFogA`),t.fogA),l.uniform1f(e.u(`uFogH`),t.fogH)},J=(e,t)=>{l.activeTexture(l.TEXTURE3),l.bindTexture(l.TEXTURE_2D,P),l.uniform1i(e.u(`uShadow`),3),l.uniformMatrix4fv(e.u(`uShadowVP`),!1,W),l.uniform1f(e.u(`uShadowOn`),+!!t)},Y=(e,t)=>{let n=R.city,r=t===0?n.body:n.roof;l.uniform1i(e.u(`uPart`),t),l.bindVertexArray(r.vao),l.drawElementsInstanced(l.TRIANGLES,r.count,l.UNSIGNED_SHORT,0,n.houses)};return{ready:H,mapReady:oe,project(e){let t=[e[0]-K.eye[0],e[1]-K.eye[1],e[2]-K.eye[2]],n=K.vp,r=n[0]*t[0]+n[4]*t[1]+n[8]*t[2]+n[12],i=n[1]*t[0]+n[5]*t[1]+n[9]*t[2]+n[13],a=n[3]*t[0]+n[7]*t[1]+n[11]*t[2]+n[15];return a<=0?[0,0,!1]:[(r/a*.5+.5)*K.width,(.5-i/a*.5)*K.height,!0]},render(e,t,n,i=!1){if(d||!h||l.isContextLost())return;let u=Math.min(1.25,Math.sqrt(Ve/Math.max(1,t*n))),f=Math.max(1,Math.round(t*u)),p=Math.max(1,Math.round(n*u));(r.width!==f||r.height!==p)&&(r.width=f,r.height=p),N(f,p);let m=fe(e,t/n,i),g={..._e(e),time:i?0:e},_=m.eye,v=Math.max(1,_[1]),b=s([0,0,0],m.aim.map((e,t)=>e-_[t]),[0,1,0]);K.eye=_,K.width=t,K.height=n,se.set([b[0],b[4],b[8],b[1],b[5],b[9],-b[2],-b[6],-b[10]]);let S=t/n,w=Math.hypot(..._),E=ie&&R.city&&v<Ke&&g.sun[1]>0,D=!G||Math.hypot(g.sun[0]-G[0],g.sun[1]-G[1],g.sun[2]-G[2])>Ze;if(E&&D){G=g.sun.slice();let e=g.sun.map(e=>e*3e4);a(o(We,We,1e3,62e3),s(e,[0,0,0],Math.abs(g.sun[1])>.98?[0,0,-1]:[0,1,0]),W),l.bindFramebuffer(l.FRAMEBUFFER,F),l.viewport(0,0,Ue,Ue),l.depthMask(!0),l.clear(l.DEPTH_BUFFER_BIT),l.enable(l.DEPTH_TEST),l.disable(l.BLEND),l.disable(l.CULL_FACE),l.colorMask(!1,!1,!1,!1),l.enable(l.POLYGON_OFFSET_FILL),l.polygonOffset(2,4);let t=[0,0,0];l.useProgram(h.landmarkDepth.program),l.uniformMatrix4fv(h.landmarkDepth.u(`uVP`),!1,W),l.uniform3fv(h.landmarkDepth.u(`uEye`),t),l.bindVertexArray(R.city.landmarks.vao),l.drawElements(l.TRIANGLES,R.city.landmarks.count,l.UNSIGNED_INT,0),l.useProgram(h.houseDepth.program),l.uniformMatrix4fv(h.houseDepth.u(`uVP`),!1,W),l.uniform3fv(h.houseDepth.u(`uEye`),t),Y(h.houseDepth,0),Y(h.houseDepth,1),l.disable(l.POLYGON_OFFSET_FILL),l.colorMask(!0,!0,!0,!0)}l.bindFramebuffer(l.FRAMEBUFFER,re),l.viewport(0,0,f,p),l.disable(l.CULL_FACE),l.depthMask(!0),l.clearColor(0,0,0,1),l.clear(l.COLOR_BUFFER_BIT|l.DEPTH_BUFFER_BIT),l.disable(l.DEPTH_TEST),l.disable(l.BLEND),l.bindVertexArray(C),l.useProgram(h.sky.program),q(h.sky,g,_),l.uniform2f(h.sky.u(`uRes`),f,p),l.uniformMatrix3fv(h.sky.u(`uBasis`),!1,se),l.uniform2f(h.sky.u(`uHalf`),Math.tan(m.fov/2)*S,Math.tan(m.fov/2)),l.uniform1f(h.sky.u(`uCirrus`),g.cirrus),l.drawArrays(l.TRIANGLES,0,3),l.enable(l.DEPTH_TEST);let O=1+7*ct(8e4,25e5,v);{a(c(m.fov,S,Math.max(3e3,v*.25),4e7),b,U);let e=R.field;l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,e.rgba),l.activeTexture(l.TEXTURE1),l.bindTexture(l.TEXTURE_2D,e.border);let t=e=>{l.uniformMatrix4fv(e.u(`uVP`),!1,U),q(e,g,_),l.uniform1i(e.u(`uField`),0),l.uniform1i(e.u(`uBorder`),1),l.uniform2f(e.u(`uUnits`),320,200),l.uniform2f(e.u(`uIC`),y[0],y[1]),l.uniform1f(e.u(`uUnitM`),te),l.uniform1f(e.u(`uByteM`),28),l.uniform1f(e.u(`uExag`),O),l.uniform1f(e.u(`uShore`),6),l.uniform1f(e.u(`uClouds`),g.clouds)};v>Ye&&(l.useProgram(h.ocean.program),t(h.ocean),l.uniform1f(h.ocean.u(`uAltitude`),-25*O),l.uniform1f(h.ocean.u(`uHalfSize`),Math.max(4e5,v*12)),l.bindVertexArray(C),l.drawArrays(l.TRIANGLES,0,6)),l.useProgram(h.continent.program),t(h.continent),l.uniform4fv(h.continent.u(`uRivers`),ot),l.uniform1i(h.continent.u(`uRiverCount`),ee.length),l.uniform2fv(h.continent.u(`uCities`),st),l.uniform1i(h.continent.u(`uCityCount`),Math.min(80,x.length)),l.uniform1f(h.continent.u(`uBorders`),g.borders),l.uniform1f(h.continent.u(`uMarker`),g.marker*ct(3e5,15e5,v)),l.bindVertexArray(T.vao),l.drawElements(l.TRIANGLES,T.count,l.UNSIGNED_INT,0)}a(c(m.fov,S,at(v*.004,.25,5e4),Math.max(12e4,w*3)),b,U),K.vp.set(U),l.clear(l.DEPTH_BUFFER_BIT);let j=R.city;if(j&&v<Je&&(l.enable(l.BLEND),l.blendFuncSeparate(l.ONE,l.ONE_MINUS_SRC_ALPHA,l.ZERO,l.ONE_MINUS_SRC_ALPHA),l.useProgram(h.ground.program),q(h.ground,g,_),J(h.ground,E),l.uniformMatrix4fv(h.ground.u(`uVP`),!1,U),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,j.ground),l.uniform1i(h.ground.u(`uGround`),0),l.activeTexture(l.TEXTURE1),l.bindTexture(l.TEXTURE_2D,j.plan),l.uniform1i(h.ground.u(`uPlan`),1),l.uniform1f(h.ground.u(`uSpan`),j.layout.groundSpan),l.uniform1f(h.ground.u(`uCellM`),j.layout.cellM),l.uniform1f(h.ground.u(`uCells`),j.layout.cells),l.uniform3fv(h.ground.u(`uFar`),R.farGround),l.uniform1f(h.ground.u(`uRim`),He),l.uniform1f(h.ground.u(`uClouds`),g.clouds),l.uniform1f(h.ground.u(`uHasField`),+!R.field.placeholder),l.uniform2f(h.ground.u(`uUnits`),320,200),l.uniform2f(h.ground.u(`uIC`),y[0],y[1]),l.uniform1f(h.ground.u(`uUnitM`),te),l.activeTexture(l.TEXTURE2),l.bindTexture(l.TEXTURE_2D,R.field.rgba),l.uniform1i(h.ground.u(`uField`),2),l.bindVertexArray(ne.vao),l.drawElements(l.TRIANGLES,ne.count,l.UNSIGNED_INT,0),l.disable(l.BLEND),v<qe&&(l.useProgram(h.landmark.program),q(h.landmark,g,_),J(h.landmark,E),l.uniformMatrix4fv(h.landmark.u(`uVP`),!1,U),l.bindVertexArray(j.landmarks.vao),l.drawElements(l.TRIANGLES,j.landmarks.count,l.UNSIGNED_INT,0)),v<Ge&&(l.useProgram(h.house.program),q(h.house,g,_),J(h.house,E),l.uniformMatrix4fv(h.house.u(`uVP`),!1,U),l.uniform3fv(h.house.u(`uRoofs`),j.roofs),Y(h.house,0),Y(h.house,1),l.useProgram(h.tree.program),q(h.tree,g,_),J(h.tree,E),l.uniformMatrix4fv(h.tree.u(`uVP`),!1,U),l.bindVertexArray(j.trees.vao),l.drawElementsInstanced(l.TRIANGLES,j.trees.count,l.UNSIGNED_SHORT,0,j.trees.instances),l.useProgram(h.bird.program),q(h.bird,g,_),l.uniformMatrix4fv(h.bird.u(`uVP`),!1,U),l.bindVertexArray(C),l.drawArrays(l.TRIANGLES,0,420))),v>Xe[0]&&v<Xe[1]){l.enable(l.BLEND),l.blendFuncSeparate(l.ONE,l.ONE_MINUS_SRC_ALPHA,l.ZERO,l.ONE_MINUS_SRC_ALPHA),l.depthMask(!1),l.useProgram(h.deck.program),q(h.deck,g,_),l.uniformMatrix4fv(h.deck.u(`uVP`),!1,U),l.uniform1f(h.deck.u(`uHalfSize`),34e3),l.uniform1f(h.deck.u(`uCover`),g.deck*ct(Xe[0],Xe[0]*1.5,v)*(1-ct(9e3,Xe[1],v))),l.bindVertexArray(C);let e=[2750,3150,3550].sort((e,t)=>Math.abs(t-_[1])-Math.abs(e-_[1]));for(let t of e)l.uniform1f(h.deck.u(`uAltitude`),t),l.drawArrays(l.TRIANGLES,0,6);l.depthMask(!0),l.disable(l.BLEND)}l.bindFramebuffer(l.READ_FRAMEBUFFER,re),l.bindFramebuffer(l.DRAW_FRAMEBUFFER,k),l.blitFramebuffer(0,0,f,p,0,0,f,p,l.COLOR_BUFFER_BIT,l.NEAREST),l.bindFramebuffer(l.FRAMEBUFFER,null),l.bindTexture(l.TEXTURE_2D,A),l.generateMipmap(l.TEXTURE_2D),l.viewport(0,0,f,p),l.disable(l.DEPTH_TEST),l.useProgram(h.post.program),l.activeTexture(l.TEXTURE0),l.bindTexture(l.TEXTURE_2D,A),l.uniform1i(h.post.u(`uScene`),0),l.uniform2f(h.post.u(`uRes`),f,p);let M=g.sun,P=U,I=P[0]*M[0]+P[4]*M[1]+P[8]*M[2],L=P[1]*M[0]+P[5]*M[1]+P[9]*M[2],z=P[3]*M[0]+P[7]*M[1]+P[11]*M[2],B=z>0;l.uniform2f(h.post.u(`uSunUv`),B?I/z*.5+.5:.5,B?L/z*.5+.5:.5),l.uniform1f(h.post.u(`uSunVis`),B?ct(-.03,.04,M[1])*(1-ct(8e4,4e5,v)):0),l.uniform3fv(h.post.u(`uRayCol`),g.sunCol.map(e=>e*.33)),l.uniform1f(h.post.u(`uFlare`),B?g.flare:0),l.uniform1f(h.post.u(`uTime`),g.time),l.uniform1f(h.post.u(`uWarm`),g.warm),l.bindVertexArray(C),l.drawArrays(l.TRIANGLES,0,3),l.bindVertexArray(null)},dispose:S}}catch(e){return S(),console.warn(`[intro] landscape unavailable:`,e.message),null}}var ut=2e4,dt=ie+1,ft=Object.freeze({interkarma:new URL(new URL(`interkarma-tGdFPUtH.webp`,import.meta.url).href,``+import.meta.url).href,nexus:new URL(new URL(`nexus-BAdfrqEd.webp`,import.meta.url).href,``+import.meta.url).href}),pt=`${d}
#intro{position:fixed;inset:0;z-index:30;overflow:hidden;background:#06090b;color:#e5d5ab;
 ${u}isolation:isolate;touch-action:manipulation;}
#intro *{box-sizing:border-box} #intro [hidden]{display:none!important}
.intro-film{position:absolute;inset:0;overflow:hidden;opacity:0;background:radial-gradient(ellipse at 65% 42%,#6d6250 0,#233541 36%,#080e17 76%)}
.intro-landscape{position:absolute;inset:0;display:block;width:100%;height:100%;will-change:transform;transition:opacity .8s ease-out}
.intro-cloud,.intro-shade,.intro-vignette{position:absolute;inset:0;pointer-events:none}
.intro-cloud{background:#d5d8d4;opacity:0}.intro-shade{background:#030609;opacity:.2}
.intro-vignette{background:radial-gradient(ellipse at 50% 48%,transparent 28%,rgba(1,3,5,.35) 70%,rgba(1,3,5,.88) 100%)}
.intro-letterbox{position:absolute;inset:0;pointer-events:none;border-top:5.5dvh solid #040608;border-bottom:5.5dvh solid #040608}
.intro-credit{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;opacity:0;pointer-events:none;text-align:center}
.intro-credit p{margin:0;font-size:clamp(11px,1.15vw,15px);text-transform:uppercase;letter-spacing:.26em;text-shadow:0 2px 12px #000}
.intro-credit img{display:block;max-width:62vw;max-height:29dvh;width:auto;height:auto;object-fit:contain;filter:drop-shadow(0 3px 14px #0008)}
.intro-credit[data-credit=nexus] img{max-width:45vw;max-height:17dvh}
/* BR5: the box keeps BR4's height - 86vw and 1240px x 850/2112 x 526/322 for the DFO mark's 1.63:1; BR6: x 1232/1034 for the dragon mark's 1.19:1 */
.intro-title{position:absolute;left:50%;top:48%;width:min(41.2vw,595px);opacity:0;pointer-events:none;transform-origin:50% 50%;will-change:transform,opacity,filter}
.intro-title .brand-logo{display:block;width:100%;height:auto;transform:translateX(-10%)}
.intro-title .brand-text{display:block;font-family:'Jacquard 12',serif;font-size:clamp(44px,6.2vw,88px);line-height:1.05;text-align:center;color:#e5d5ab;text-shadow:0 4px 18px #000,4px 4px 0 rgba(0,0,0,.85)}
.intro-title-fallback{font-size:clamp(28px,7vw,100px);text-align:center;margin:0;letter-spacing:.05em}
.intro-light{position:absolute;inset:0;opacity:0;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,#ebd3a025,transparent 58%)}
/* INTRO4: the narrator's line, low in the frame over a soft dark of its own; the map's words over the continent */
.intro-narration{position:absolute;left:50%;bottom:max(11.5dvh,58px);transform:translateX(-50%);width:min(880px,88vw);padding:14px 28px;text-align:center;opacity:0;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,#02050799,transparent 72%)}
.intro-narration p{margin:0;font-size:clamp(13px,1.4vw,19px);line-height:1.6;letter-spacing:.05em;color:#efe3c4;text-shadow:0 2px 10px #000,0 0 3px #000}
.intro-map{position:absolute;inset:0;pointer-events:none;opacity:0}
.intro-label{position:absolute;left:0;top:0;white-space:nowrap;transform-origin:0 0;text-transform:uppercase;color:#f1e2b8;text-shadow:0 1px 6px #000,0 0 2px #000;will-change:transform}
.intro-label span{display:block;transform:translate(-50%,-50%)}
.intro-label[data-kind=province]{font-size:clamp(11px,1.3vw,18px);letter-spacing:.3em}
.intro-label[data-kind=sea]{font-size:clamp(9px,.9vw,13px);letter-spacing:.24em;color:#b4cad2;opacity:.8}
.intro-label[data-kind=capital]{font-size:clamp(9px,.95vw,13px);letter-spacing:.18em;color:#ffd98a}
.intro-label[data-kind=capital] span:before{content:'◆';display:block;font-size:9px;margin-bottom:3px;color:#ffcf6a}
.intro-gate{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:22px;text-align:center;background:radial-gradient(ellipse at 50% 42%,#14222dcc,#030609 75%);padding:28px;cursor:pointer}
#intro button{font:inherit;cursor:pointer;touch-action:manipulation;color:inherit}
.intro-begin{min-height:48px;min-width:168px;padding:13px 26px;background:#08101888;border:1px solid #8c7851;font-size:13px!important;letter-spacing:.18em;text-transform:uppercase}
.intro-begin:hover{background:#ad8b3a20;border-color:#dec78c}
#intro button:focus-visible{outline:2px solid #e9d397;outline-offset:6px}
.intro-begin:disabled{opacity:.5;cursor:wait}
.intro-status{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
.intro-skip{position:absolute;right:max(20px,env(safe-area-inset-right));top:max(16px,env(safe-area-inset-top));z-index:3;min-height:44px;padding:10px 16px;background:#04060899;border:1px solid #b1a17a42;font-size:11px!important;letter-spacing:.15em;text-transform:uppercase}
.intro-footer{position:absolute;bottom:max(18px,env(safe-area-inset-bottom));left:20px;right:20px;text-align:center;font-size:11px;line-height:1.5;letter-spacing:.18em;text-transform:uppercase;color:#898a82;pointer-events:none}
@media(max-width:600px){.intro-narration{bottom:18dvh;padding:10px 12px}.intro-narration p{font-size:12px;letter-spacing:.03em}.intro-label[data-kind=sea]{display:none}.intro-credit img{max-width:80vw;max-height:24dvh}.intro-credit[data-credit=nexus] img{max-width:72vw}.intro-credit p{font-size:11px;letter-spacing:.18em}.intro-title{width:68.6vw}.intro-letterbox{border-width:4dvh 0}.intro-footer{font-size:11px}}
@media(max-height:450px){.intro-title{width:min(35.5vw,480px)}.intro-footer{bottom:6px}.intro-gate{gap:12px}}
/* TITLE-DOOR: the landed title steps under the menu (#enhanced-menu stands at 12) and rises a little to make room for
   the doors under it. The doors' band starts at --intro-doors-top (ui/uiCalmStyle.js TITLE_DOOR_CSS reads it): the
   mark's centre plus half its height - .42 of its width, the 1034 / 1232 file's half, rounded up */
:root{--intro-title-y:41dvh;--intro-title-w:min(37vw,535px,64dvh);--intro-doors-top:calc(var(--intro-title-y) + var(--intro-title-w) * .42)}
#intro.intro-landed{z-index:11}
#intro.intro-landed .intro-title{top:var(--intro-title-y);width:var(--intro-title-w);transition:top .6s ease-out,width .6s ease-out}
#intro.intro-landed .intro-footer{top:max(74px,calc(env(safe-area-inset-top) + 62px));bottom:auto}
@media(max-height:620px){:root{--intro-title-y:37dvh;--intro-title-w:min(30vw,420px,52dvh)}}
@media(max-width:600px){:root{--intro-title-y:33dvh;--intro-title-w:58vw}}
@media(max-height:450px){:root{--intro-title-y:35dvh;--intro-title-w:min(24vw,280px)}}
@media(prefers-reduced-motion:reduce){#intro.intro-landed .intro-title,.intro-landscape{transition:none}}
`,$=(e,t,n,r)=>{let i=e.createElement(t);return n&&(i.className=n),r&&(i.textContent=r),i};async function mt(e){if(typeof e?.decode!=`function`)return!0;let t;try{return await Promise.race([e.decode(),new Promise((e,n)=>{t=setTimeout(()=>n(Error(`Image timed out`)),1e4)})]),e.naturalWidth>0}catch{return e.hidden=!0,!1}finally{clearTimeout(t)}}async function ht({theme:e,onReveal:t,doc:n=document,freezeAt:r=null,debug:a=!1,landed:o=!1}={}){let s=n.defaultView,c=s.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches??!1,l=$(n,`section`);l.id=`intro`,l.setAttribute(`aria-label`,i(`menu.intro.aria`,`Dreaded Quest introduction`));let u=$(n,`style`);u.textContent=pt,l.append(u),m(n);let d=$(n,`div`,`intro-film`),f=$(n,`canvas`,`intro-landscape`);f.setAttribute(`aria-hidden`,`true`);let p=$(n,`div`,`intro-cloud`),h=$(n,`div`,`intro-shade`),v=$(n,`div`,`intro-map`);v.setAttribute(`aria-hidden`,`true`);let y=S.map(e=>{let t=$(n,`div`,`intro-label`);return t.dataset.kind=e.kind,t.append($(n,`span`,null,e.name)),v.append(t),{node:t,at:[...C(e.at[0],e.at[1])]}});d.append(f,v,p,h,$(n,`div`,`intro-vignette`),$(n,`div`,`intro-letterbox`));let ee=[],b=new Map;for(let e of ae){let t=$(n,`div`,`intro-credit`);t.dataset.credit=e.key,t.setAttribute(`aria-hidden`,`true`);let r=$(n,`img`);r.src=ft[e.key],r.alt=e.key===`interkarma`?`Interkarma — Daggerfall Unity`:`Nexus Mods`,t.append($(n,`p`,null,e.caption),r),b.set(e.key,t),ee.push(mt(r)),d.append(t)}let x=$(n,`div`,`intro-title`),te=g(n);x.append(te),ee.push(mt(te).then(e=>{e||x.append($(n,`h1`,`intro-title-fallback`,`Dreaded Quest`))}));let w=$(n,`div`,`intro-light`),T=$(n,`div`,`intro-narration`);T.setAttribute(`aria-hidden`,`true`);let ne=$(n,`p`);T.append(ne),d.append(T,x,w);let re=null,D=$(n,`div`,`intro-gate`),O=$(n,`button`,`intro-begin`,i(`menu.intro.begin`,`Begin`));O.type=`button`,O.disabled=!0;let k=$(n,`p`,`intro-status`,i(`menu.intro.preparing`,`Preparing…`));k.setAttribute(`role`,`status`),D.append(O,k);let A=$(n,`button`,`intro-skip`,i(`menu.intro.skip`,`Skip intro`));A.type=`button`;let j=$(n,`div`,`intro-footer`);l.append(d,D,A,j),n.body.append(l);let M=Promise.all(ee).catch(()=>{}),N=null,P=`preparing`,F=!1,ie=!1,L=null,R=[`preparing`,`ready`,`paused`],z=null,B=null,V=!1,H=null,oe=0,W=0,se=0,G=1e3/60,K=0,q,J=new Promise(e=>{q=e}),Y={phase:P,time:0,frames:0,impactTime:null,readyTime:null,landedTime:null};a&&(s.__intro={theme:e,state:Y,snapshot:()=>({...Y,sourceRunning:!!e.source,level:e.level,audioState:e.context?.state,time:e.time()})}),a&&r!==null&&(s.__intro.seek=e=>(Number.isFinite(e)&&e>=0&&(r=e),K));let ce=()=>{s.removeEventListener(`keydown`,he,!0),l.removeEventListener(`click`,me)};function le(){ue(),e.setLevel(E,I)}let ue=()=>{s.removeEventListener(`pointerdown`,le,!0),s.removeEventListener(`keydown`,le,!0)},de=()=>{F||(F=!0,s.cancelAnimationFrame(L),L=null,s.clearTimeout(H),ce(),ue(),s.removeEventListener(`resize`,Z),f.removeEventListener(`webglcontextlost`,ge),N?.dispose(),N=null,_(!1,n),l.remove(),z&&(z.inert=!1),Y.phase=`released`,q(null))},X=i=>{if(!(F||P===`landed`)){if(i===`skipped`){let t=e.unlock();Promise.all([t,e.prepare()]).then(([t,n])=>{t&&n&&!e.disposed&&(e.setLevel(E,I),e.start())}),e.setLevel(E,I)}P=`landed`,Y.phase=P,Y.landedTime=r??e.time?.()??null,D.hidden=!0,A.hidden=!0,ce(),i===`carried`&&(s.addEventListener(`pointerdown`,le,!0),s.addEventListener(`keydown`,le,!0)),l.classList.add(`intro-landed`),l.setAttribute(`aria-hidden`,`true`),_(!0,n),s.addEventListener(`resize`,Z),Z();try{t(),z=n.getElementById(`enhanced-menu`)}catch(e){console.warn(`[intro] menu handoff failed:`,e.message),de();return}z&&(z.inert=!0,c||z.animate?.([{opacity:0},{opacity:1}],{duration:650,easing:`ease-out`}),H=s.setTimeout(()=>{H=null,z.inert=!1,z.querySelector(`button:not(:disabled)`)?.focus({preventScroll:!0})},c?0:650)),q(de)}},fe=async()=>{if(F||P===`landed`||P===`starting`)return;let t=P===`paused`;P=`starting`,O.disabled=!0,k.textContent=i(`menu.intro.opening`,`Opening…`);let n=await e.unlock();await M;let r=await e.prepare();F||P===`landed`||(r?!n||!e.start()?(P=t?`paused`:`ready`,O.disabled=!1,O.textContent=t?i(`menu.intro.resume`,`Resume`):i(`menu.intro.begin`,`Begin`),k.textContent=i(`menu.intro.enableSound`,`Tap anywhere to enable sound.`)):(P=`playing`,D.hidden=!0,k.textContent=``):(D.hidden=!0,j.textContent=i(`menu.intro.musicFailed`,`Music couldn’t load. You can still continue.`),X(`opened`)))},pe=()=>!D.hidden&&R.includes(P);function me(e){e.stopPropagation(),e.target.closest(`.intro-skip`)?X(`skipped`):pe()&&fe()}function he(e){e.repeat||(e.key===`Escape`?(e.preventDefault(),e.stopImmediatePropagation(),X(`skipped`)):(e.key===`Enter`||e.key===` `)&&pe()&&(e.preventDefault(),e.stopImmediatePropagation(),e.target===A?X(`skipped`):fe()))}function ge(e){e.preventDefault(),N?.dispose(),N=null,V=!1,Y.landscapeReady=!1}l.addEventListener(`click`,me),s.addEventListener(`keydown`,he,!0),f.addEventListener(`webglcontextlost`,ge);let _e=t=>{if(F)return;let o=P===`landed`,u=t-se;se=t,u>4&&u<45&&(G+=(u-G)*.12);let m=P===`landed`?dt:r??e.time(t+G),g=ve(m,c);if(P===`playing`&&r===null&&e.context?.state!==`running`&&!n.hidden&&(P=`paused`,D.hidden=!1,O.disabled=!1,O.textContent=i(`menu.intro.resume`,`Resume`),k.textContent=i(`menu.intro.resumeHint`,`Tap anywhere to resume the music and film.`)),P===`paused`&&e.context?.state===`running`&&(P=`playing`,D.hidden=!0),[`playing`,`paused`,`landed`].includes(P)||r!==null){let e=P===`landed`;d.style.opacity=String(e?1:g.opening);let t=!e||V;f.style.opacity=t?``:`0`;let r=Math.max(1,l.clientWidth),i=Math.max(1,l.clientHeight);(e||!n.hidden)&&(B===null||g.landscapeTime!==B.landscapeTime||r!==oe||i!==W)&&(N?.render(g.landscapeTime,r,i,c),B=g,oe=r,W=i),f.style.transform=`translateY(${(g.title.impact*6).toFixed(2)}px) scale(${(1+g.title.impact*.012).toFixed(5)})`,p.style.opacity=String(c?0:g.cloud*.88),h.style.opacity=String(g.shade);for(let e of g.credits)b.get(e.key).style.opacity=String(e.opacity);let a=g.narration.reduce((e,t)=>t.opacity>(e?.opacity??0)?t:e,null);if(a&&a.key!==re&&(re=a.key,ne.textContent=U.find(e=>e.key===a.key).text),T.style.opacity=String(a?.opacity??0),v.style.opacity=String(t?g.labels:0),g.labels>0&&N)for(let e of y){let[t,n,r]=N.project([e.at[0],0,e.at[1]]);e.node.hidden=!r,r&&(e.node.style.transform=`translate(${t.toFixed(1)}px,${n.toFixed(1)}px)`)}x.style.opacity=String(g.title.opacity),x.style.transform=`translate(-50%,-50%) translateY(${(g.title.y*l.clientHeight).toFixed(3)}px) scale(${g.title.scale.toFixed(5)})`,x.style.filter=g.title.blur>.02?`blur(${g.title.blur.toFixed(2)}px)`:`none`,w.style.opacity=String(g.title.impact*.6),g.ready&&P===`playing`&&X(`carried`)}K++,a&&(Y.frames=K),a&&!o&&(Y.phase=P,Y.time=m,Y.frameMs=u,Y.presentationMs=t+G,Y.titleY=g.title.y,Y.titleOpacity=g.title.opacity,Y.titleScale=g.title.scale,Y.titleBlur=g.title.blur,g.title.impact>0&&Y.impactTime===null&&(Y.impactTime=m),g.ready&&Y.readyTime===null&&(Y.readyTime=m)),P!==`landed`&&L===null&&(L=s.requestAnimationFrame(ye))};function ye(t){L=null;try{_e(t)}catch(t){console.warn(`[intro] stopping the film:`,t.message),P===`landed`?(ie=!0,s.removeEventListener(`resize`,Z),N?.dispose(),N=null):(e.setLevel(E,I),de())}}function Z(){!F&&!ie&&L===null&&(L=s.requestAnimationFrame(ye))}return L=s.requestAnimationFrame(ye),o&&X(`opened`),(async()=>{if(await new Promise(e=>s.requestAnimationFrame(()=>s.requestAnimationFrame(e))),F)return;let t=P===`landed`||e.prepare();N=lt(f),N?.mapReady.then(e=>{e&&!F&&(V=!0,B=null,Z())});let n=N?Promise.race([N.ready,new Promise(e=>s.setTimeout(()=>e(!1),ut))]):Promise.resolve(!1);await Promise.all([t,M,n]),Y.landscapeReady=!!N&&await n,!F&&(P===`landed`?(B=null,Z()):(N?.render(0,l.clientWidth,l.clientHeight,c),P===`preparing`&&(P=`ready`,O.disabled=!1,k.textContent=c?i(`menu.intro.readyReduced`,`Tap anywhere to begin. Reduced motion is on.`):i(`menu.intro.ready`,`Tap anywhere to begin. Best with sound on.`),r===null?O.focus({preventScroll:!0}):(P=`playing`,D.hidden=!0))))})().catch(e=>{console.warn(`[intro] preparation failed:`,e.message),X(`opened`)}),J}async function gt(e,{skip:t=!1,menuMusic:n=!1,doc:r=document,debug:i=!1,freezeAt:a=null,theme:o=new O}={}){let s=null,c=null,l=()=>{s??=e()},u=()=>{r.hidden?o.pause().catch(()=>{}):o.source&&o.unlock()},d=!1,f=()=>{d||o.disposed||(d=!0,Promise.all([o.unlock(),o.prepare()]).then(([e,t])=>{e&&t&&!o.disposed&&(o.setLevel(E,0),o.start())}))},p=()=>{o.source&&o.context?.state!==`running`?o.unlock():t&&n&&!o.source&&f()};r.addEventListener(`visibilitychange`,u),r.addEventListener(`pointerdown`,p),r.addEventListener(`keydown`,p);try{if(!t||n)try{c=await ht({theme:o,onReveal:l,doc:r,freezeAt:a,debug:i,landed:t})}catch(e){console.warn(`[intro] opening the menu:`,e.message)}return l(),await s}finally{c?.(),r.removeEventListener(`visibilitychange`,u),r.removeEventListener(`pointerdown`,p),r.removeEventListener(`keydown`,p),await o.dispose(),i&&r.defaultView.__intro&&(r.defaultView.__intro.state.phase=`disposed`)}}export{gt as runCinematicFrontDoor};