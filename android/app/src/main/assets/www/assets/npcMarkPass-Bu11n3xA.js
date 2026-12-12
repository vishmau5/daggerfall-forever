import{t as e}from"./glProgram-BzEJvude.js";import{_ as t}from"./onlineLane-DFnFhb69.js";import{_ as n,y as r}from"./modSettings-soi_nbb7.js";import{r as i}from"./uiPrefs-BuY4rgsM.js";import{o as a}from"./uiSkin-BEyP8OlQ.js";import{mn as o}from"./equip-Bv_OyKiF.js";import{a as s}from"./gameDate-ewXOTlQ1.js";import{eV as c}from"./worldTick-CtDralj3.js";import{r as l}from"./duelWall-EWfm6y1x.js";var u=e=>Number.isInteger(e)?`${e}.0`:String(e),d=Object.freeze([57,45,38]),f=e=>(e%400+400)%400,p=`#version 300 es
precision highp float;
`,m=p+`layout(location=0) in vec2 aCorner;
layout(location=1) in vec4 aSeed;      // x,y,z in the box + phase
uniform mat4 uVP; uniform vec3 uEye;
uniform float uTime, uBox, uStrength;
uniform vec2 uWindV, uWindOff, uLen;   // WEATHER2d: the look's streak length (base, spread)
out float vT; out float vLife;
void main(){
  float seed = aSeed.w;
  vec3 p = aSeed.xyz;
  // every wisp takes its own share of the wind, so the field is not one
  // rigid direction (the rain's per-drop gust, PROTO-9)
  float gust = (${u(32)} + floor(fract(seed*3.7) * ${u(17)})) / ${u(40)};   // AUDIT 68 S17-wisp-wrap-gust: 0.8..1.2 in whole 1/WISP_GUST_DIV steps
  p += vec3(uWindOff.x, 0.0, uWindOff.y) * gust;
  // a slow wobble across and along, phased per wisp
  p.y += sin(uTime*${u(2*Math.PI*d[0]/400)} + seed*31.0) * 0.35;   // AUDIT-VC7 (G6): whole cycles over the clock's period
  p.xz += vec2(cos(uTime*${u(2*Math.PI*d[1]/400)} + seed*17.0), sin(uTime*${u(2*Math.PI*d[2]/400)} + seed*23.0)) * 0.25;
  p = mod(p - uEye + uBox*0.5, uBox) + uEye - uBox*0.5;
  // born, brightest at half life, gone: a fade on the wisp's own clock
  float rate = 0.35 + floor(fract(seed*5.3) * ${u(100)}) * ${u(.25/100)};   // AUDIT-VC7 (G6): in steps, each a whole number of lives over the clock's period
  vLife = sin(fract(uTime*rate + seed*7.0) * 3.14159);
  // a streak along the wind's velocity, longer in a stronger wind
  vec3 drift = vec3(uWindV.x, 0.0, uWindV.y) * gust;
  float dl = length(drift);
  vec3 vel = dl > 1e-3 ? drift / dl : vec3(1.0, 0.0, 0.0);
  float len = (uLen.x + fract(seed*13.1)*uLen.y) * (0.5 + uStrength);
  float sz = 0.05 + fract(seed*11.7)*0.05;
  p += vel * (aCorner.y-0.5) * len;
  vec3 toEye = uEye - p;
  vec3 c0 = cross(vel, toEye);
  vec3 side = length(c0) > 1e-4 ? normalize(c0) : vec3(0.0, 1.0, 0.0);
  p += side * (aCorner.x-0.5) * sz;
  vT = aCorner.y;
  gl_Position = uVP * vec4(p, 1.0);
}`,h=p+`in float vT; in float vLife;
uniform float uStrength;
uniform vec3 uColor;   // WEATHER2d: the look's colour
uniform vec2 uAlpha;   // WEATHER2d: the look's alpha (base, per strength)
out vec4 o;
void main(){
  // bright toward the head, faint at the tail; never more than a breath
  float a = smoothstep(0.0, 0.45, vT) * (1.0 - smoothstep(0.85, 1.0, vT));
  a *= vLife * (uAlpha.x + uAlpha.y * uStrength);
  o = vec4(uColor, a);
}`,g=Object.freeze([Object.freeze([m,h])]),_=Object.freeze({color:Object.freeze([.86,.89,.94]),alpha:Object.freeze([.09,.11]),len:Object.freeze([1.2,1.8]),count:120,floor:.08,box:90}),v=Object.freeze({color:Object.freeze([.8,.64,.4]),alpha:Object.freeze([.28,.3]),len:Object.freeze([.8,1.2]),count:7e3,floor:0,box:70});function y(e,t=_){let n=Math.max(0,Math.min(1,(Math.max(0,Math.min(1,e))-.05)/.85)),r=n*n*(3-2*n);return Math.round(t.count*(t.floor+(1-t.floor)*r))}function b(e=globalThis.location?.search??``){return a()&&!!i(`windWisps`)&&t(`wisps`,e)!==`off`}function x(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}var S=class{constructor(t,n=_){this.gl=t,this.look=n;let r=e(t,m,h);this.program=r,this.u={};for(let e of[`uVP`,`uEye`,`uTime`,`uBox`,`uStrength`,`uWindV`,`uWindOff`,`uLen`,`uColor`,`uAlpha`])this.u[e]=t.getUniformLocation(r,e);let i=n.count,a=n.box,o=new Float32Array(i*4),s=2050858779,c=()=>(s^=s<<13,s^=s>>>17,s^=s<<5,s>>>=0,s/4294967296);for(let e=0;e<i;e++)o[e*4]=c()*a,o[e*4+1]=c()*a,o[e*4+2]=c()*a,o[e*4+3]=c();let l=t.createVertexArray();t.bindVertexArray(l);let u=new Float32Array([0,0,1,0,1,1,0,0,1,1,0,1]),d=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,d),t.bufferData(t.ARRAY_BUFFER,u,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0);let f=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,f),t.bufferData(t.ARRAY_BUFFER,o,t.STATIC_DRAW),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,4,t.FLOAT,!1,16,0),t.vertexAttribDivisor(1,1),t.bindVertexArray(null),this.vao=l,this.windOff=new Float32Array(2),this._vp=new Float32Array(16),this.drawn=0}advance(e){let t=this.look.box*40;for(let n=0;n<2;n++){let r=this.windOff[n]+(e?.[n]??0);r=(r%t+t)%t,this.windOff[n]=r}}draw(e,t,n,r,i){if(this.drawn=0,!e?.on)return;this.advance(e.step);let a=y(e.strength01,this.look);if(a<=0)return;let o=this.gl,s=this.u,c=this.look;x(this._vp,t,n),o.useProgram(this.program),o.uniformMatrix4fv(s.uVP,!1,this._vp),o.uniform3fv(s.uEye,r),o.uniform1f(s.uTime,f(i)),o.uniform1f(s.uBox,c.box),o.uniform1f(s.uStrength,e.strength01),o.uniform2f(s.uLen,c.len[0],c.len[1]),o.uniform3fv(s.uColor,c.color),o.uniform2f(s.uAlpha,c.alpha[0],c.alpha[1]),o.uniform2f(s.uWindV,e.windV[0],e.windV[1]),o.uniform2fv(s.uWindOff,this.windOff),o.enable(o.BLEND),o.blendFunc(o.SRC_ALPHA,o.ONE_MINUS_SRC_ALPHA),o.depthMask(!1),o.disable(o.CULL_FACE),o.bindVertexArray(this.vao),o.drawArraysInstanced(o.TRIANGLES,0,6,a),o.bindVertexArray(null),o.enable(o.CULL_FACE),o.depthMask(!0),o.disable(o.BLEND),this.drawn=a}},C=`heat-haze`,w=Object.freeze({desert:224,desert2:225,subtropical:229}),T=Object.freeze({noiseSize:64,noiseLattice:8,noiseSeed:1212701233,cylinderSegments:128,cylinderHalfHeight:70,layerHeightOffset:1.5,fadeSeconds:.8,transitionMinutes:30,dawnMinute:360,duskMinute:1080}),E=Math.fround,D=(e,t,n)=>Math.max(t,Math.min(n,e));function O(e){return e===0||e===`sunny`?1:e===1||e===`cloudy`?.5:0}function ee(e,t,n,r,i){let a=t===w.desert||t===w.desert2||i&&t===w.subtropical;return e&&a&&n?O(r)>0:!1}var k=e=>{let t=e<0?0:e>1?1:e;return t*t*(3-2*t)};function te(e){let t=e;if(t<=T.dawnMinute||t>=T.duskMinute)return 0;let n=k((t-T.dawnMinute)/T.transitionMinutes),r=k((T.duskMinute-t)/T.transitionMinutes);return n<r?n:r}var ne=e=>{let t=Math.floor(e/60);return t>=6&&t<18},A=e=>{let t=Math.round(e);return Math.abs(e%1)===.5&&t%2!=0?t-1:t};function re(){let e=T.noiseSize,t=T.noiseLattice,n=new c(T.noiseSeed),r=new Float32Array(e),i=new Float32Array(e);for(let t=0;t<e;t++)r[t]=n.nextDouble(),i[t]=n.nextDouble();let a=e=>E(E(E(e*e))*E(3-E(2*e))),o=(e,t,n)=>E(e+E(E(t-e)*D(n,0,1))),s=(e,n,r,i,a,s,c)=>o(o(e[i*t+n],e[i*t+r],s),o(e[a*t+n],e[a*t+r],s),c),l=new Uint8Array(e*e*4);for(let n=0;n<e;n++){let o=E(E(n*t)/e),c=Math.floor(o)%t,u=(c+1)%t,d=a(E(o-Math.floor(o)));for(let o=0;o<e;o++){let f=E(E(o*t)/e),p=Math.floor(f)%t,m=(p+1)%t,h=a(E(f-Math.floor(f))),g=(n*e+o)*4;l[g]=A(E(s(r,p,m,c,u,h,d)*255)),l[g+1]=A(E(s(i,p,m,c,u,h,d)*255)),l[g+2]=0,l[g+3]=255}}return l}function j(e=e=>n(C,e)){return{enabled:e(`Enabled`)===!0,allowSubtropical:e(`Heat Haze.AllowSubtropical`)===!0,intensity:D(Number(e(`Heat Haze.Intensity`)),0,3),distance:D(Number(e(`Heat Haze.FullStrengthDistance`)),50,3e3),ringHeight:D(Number(e(`Heat Haze.RingHeight`)),50,1500),noiseScale:D(Number(e(`Heat Haze.NoiseScale`)),.25,6),animationSpeed:D(Number(e(`Heat Haze.AnimationSpeed`)),0,4)}}var ie=Object.freeze({enabled:!1,allowSubtropical:!1,intensity:0,distance:400.4,ringHeight:1006,noiseScale:4.5,animationSpeed:4}),ae=(e=globalThis.location?.search??``)=>n(`heat-haze`,`Enabled`)===!0&&t(`haze`,e)!==`off`,oe=-1,M=null;function se(){if(!ae())return ie;let e=r();return(e!==oe||!M)&&(oe=e,M=j()),M}function ce(){let e=0,t=0,n=!1,r=0;return{tick({dt:i=0,time:a=i,exterior:o=!1,climate:s=-1,weather:c=null,minuteOfDay:l=0,foot:u=[0,0,0],grounded:d=!0,settings:f=j()}={}){r+=Math.max(0,a),(d||!n)&&(t=u[1]+T.layerHeightOffset,n=!0);let p=ee(o,s,ne(l),c,f.allowSubtropical),m=p?te(l)*O(c):0;if(!f.enabled||!p)e=0;else{let t=f.intensity*m,n=1-Math.exp(-Math.max(0,i)/T.fadeSeconds);e+=(t-e)*n,Math.abs(e-t)<1e-4&&(e=t)}return{visible:e>1e-4,intensity:e,center:[u[0],t,u[2]],radius:f.distance,halfHeight:f.ringHeight/2,noiseScale:f.noiseScale,animationSpeed:f.animationSpeed,seconds:r}},offsetOrigin(e){e&&(t+=e[1])},suppress(){e=0},reset(){e=0,n=!1}}}var N=Object.freeze({a:[.9239,.3827],b:[-.4226,.9063],up:1.5,scale:.0022,k1:3.6,k2:7.2}),le=Object.freeze([.026,-.3,-.043,-.48]),P=`#version 300 es
layout(location=0) in vec3 aPos;
uniform mat4 uProj;
uniform mat4 uView;
uniform vec3 uCenter;
uniform vec3 uScale;
out vec3 vWorld;
out float vObjY;
void main() {
  vec3 w = uCenter + aPos * uScale;
  vWorld = w;
  vObjY = aPos.y;
  gl_Position = uProj * uView * vec4(w, 1.0);
}`,F=`#version 300 es
precision highp float;
in vec3 vWorld;
in float vObjY;
uniform sampler2D uNoise;
uniform sampler2D uGrab;
uniform float uIntensity;   // _IntensityPixels (the eased strength)
uniform float uNoiseScale;  // _NoiseScale
uniform vec4 uPhase;        // the origin's and the clock's displacement of the two reads, fract'd
uniform vec4 uPort;         // the world's viewport: x, y, width, height in pixels
out vec4 outColor;
void main() {
  float edge = clamp((abs(vObjY) - 25.0) * 0.0222222228, 0.0, 1.0);
  float s = edge * edge * (3.0 - 2.0 * edge);
  if (0.9999 - s < 0.0) discard;
  float strength = (1.0 - s) * uIntensity;
  float k = uNoiseScale * 0.0022;
  vec4 r1 = vec4(dot(vWorld.xz, vec2(0.9239, 0.3827)), vWorld.y * 1.5, dot(vWorld.xz, vec2(-0.4226, 0.9063)), vWorld.y * 1.5) * k;
  vec4 uv = r1 * vec4(3.6, 3.6, 7.2, 7.2) + uPhase;
  vec2 n1 = texture(uNoise, uv.xy).xy - 0.5;
  vec2 n2 = texture(uNoise, uv.zw).yx - 0.5;
  vec2 bend = (n1 * 1.15 + n2 * 0.85) * vec2(0.3, 1.0) * strength;
  bend.y = -bend.y;   // Direct3D's grab is top-down
  vec2 grabUv = (gl_FragCoord.xy - uPort.xy) / uPort.zw + bend / max(uPort.zw, vec2(1.0));
  outColor = texture(uGrab, grabUv);
}`,ue=Object.freeze([Object.freeze([P,F])]);function de(e=T.cylinderSegments,t=T.cylinderHalfHeight){let n=new Float32Array(e*2*3),r=new Uint16Array(e*6);for(let i=0;i<e;i++){let a=Math.fround(Math.fround(Math.fround(i)*Math.fround(Math.PI))*2/e),o=Math.cos(a),s=Math.sin(a);n.set([o,-t,s,o,t,s],i*6);let c=(i+1)%e,l=i*6;r.set([i*2,c*2+1,i*2+1,i*2,c*2,c*2+1],l)}return{pos:n,idx:r}}function fe(e,t,n,r=[0,0,0,0]){let i=n*N.scale,a=e[0]*N.a[0]+e[2]*N.a[1],o=e[0]*N.b[0]+e[2]*N.b[1],s=e[1]*N.up;r[0]=a*i*N.k1,r[1]=s*i*N.k1,r[2]=o*i*N.k2,r[3]=s*i*N.k2;for(let e=0;e<4;e++){let n=r[e]+t*le[e];r[e]=n-Math.floor(n)}return r}var pe=class{constructor(t){this.gl=t,this.prog=e(t,P,F,`heat haze`);let n=e=>t.getUniformLocation(this.prog,e);this.loc={proj:n(`uProj`),view:n(`uView`),center:n(`uCenter`),scale:n(`uScale`),noise:n(`uNoise`),grab:n(`uGrab`),intensity:n(`uIntensity`),noiseScale:n(`uNoiseScale`),phase:n(`uPhase`),port:n(`uPort`)};let{pos:r,idx:i}=de();this.count=i.length,this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),this.vbo=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.vbo),t.bufferData(t.ARRAY_BUFFER,r,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,3,t.FLOAT,!1,0,0),this.ebo=t.createBuffer(),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,this.ebo),t.bufferData(t.ELEMENT_ARRAY_BUFFER,i,t.STATIC_DRAW),t.bindVertexArray(null),this.noise=t.createTexture(),t.bindTexture(t.TEXTURE_2D,this.noise),t.pixelStorei(t.UNPACK_ALIGNMENT,4),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,T.noiseSize,T.noiseSize,0,t.RGBA,t.UNSIGNED_BYTE,re()),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.REPEAT),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.REPEAT),this.grab=t.createTexture(),this.grabW=0,this.grabH=0,t.bindTexture(t.TEXTURE_2D,null),this.anchor=[0,0,0],this._phase=[0,0,0,0]}offsetOrigin(e){e&&(this.anchor[0]-=e[0],this.anchor[1]-=e[1],this.anchor[2]-=e[2])}draw(e,t,n,r,i){if(!e?.visible)return!1;let a=this.gl,[o,s,c,l]=r;return c>0&&l>0&&(a.activeTexture(a.TEXTURE1),a.bindTexture(a.TEXTURE_2D,this.grab),(c!==this.grabW||l!==this.grabH)&&(a.texImage2D(a.TEXTURE_2D,0,a.RGBA8,c,l,0,a.RGBA,a.UNSIGNED_BYTE,null),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,a.LINEAR),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MAG_FILTER,a.LINEAR),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_S,a.CLAMP_TO_EDGE),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_WRAP_T,a.CLAMP_TO_EDGE),this.grabW=c,this.grabH=l),a.copyTexSubImage2D(a.TEXTURE_2D,0,0,0,o,s,c,l),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,this.noise),a.useProgram(this.prog),a.uniformMatrix4fv(this.loc.proj,!1,t),a.uniformMatrix4fv(this.loc.view,!1,n),a.uniform3f(this.loc.center,e.center[0],e.center[1],e.center[2]),a.uniform3f(this.loc.scale,e.radius,e.halfHeight/T.cylinderHalfHeight,e.radius),a.uniform1i(this.loc.noise,0),a.uniform1i(this.loc.grab,1),a.uniform1f(this.loc.intensity,e.intensity),a.uniform1f(this.loc.noiseScale,e.noiseScale),a.uniform4fv(this.loc.phase,fe(this.anchor,e.animationSpeed*i,e.noiseScale,this._phase)),a.uniform4f(this.loc.port,o,s,c,l),a.disable(a.BLEND),a.depthMask(!1),a.disable(a.CULL_FACE),a.bindVertexArray(this.vao),a.drawElements(a.TRIANGLES,this.count,a.UNSIGNED_SHORT,0),a.bindVertexArray(null),a.enable(a.CULL_FACE),a.depthMask(!0),!0)}dispose(){let e=this.gl;e.deleteProgram(this.prog),e.deleteVertexArray(this.vao),e.deleteBuffer(this.vbo),e.deleteBuffer(this.ebo),e.deleteTexture(this.noise),e.deleteTexture(this.grab)}},me=new URL(`leaf_ruffle_01-COe-bMue.ogg`,import.meta.url).href,he=new URL(`leaf_ruffle_02-CCri9PQJ.ogg`,import.meta.url).href,ge=new URL(`leaf_ruffle_03-DyUbhgxq.ogg`,import.meta.url).href,_e=new URL(`leaf_ruffle_04-DDPyb7ow.ogg`,import.meta.url).href,ve=new URL(`leaf_ruffle_05-i0eX3Lx6.ogg`,import.meta.url).href,ye=new URL(`leaf_ruffle_06-B4GX6Fsc.ogg`,import.meta.url).href,be=new URL(`open_wind_01_ultrasoft-CbKo13ME.ogg`,import.meta.url).href,xe=new URL(`open_wind_02_ultrasoft-S6Z28y2T.ogg`,import.meta.url).href,Se=new URL(`open_wind_03_ultrasoft-J7bRhTTf.ogg`,import.meta.url).href,Ce=new URL(`whistling_wind_01_ultrasoft-DTk3vDLs.ogg`,import.meta.url).href,we=new URL(`whistling_wind_02_ultrasoft-fElKIpxG.ogg`,import.meta.url).href,Te=new URL(`whistling_wind_03_ultrasoft-DdmubeRR.ogg`,import.meta.url).href,Ee=new URL(`wind_blowing_01_ultrasoft-DZ45jLYH.ogg`,import.meta.url).href,De=new URL(`wind_blowing_02_ultrasoft-IUTQolNa.ogg`,import.meta.url).href,Oe=new URL(`wind_blowing_03_ultrasoft-qtu8LIDI.ogg`,import.meta.url).href,ke=new URL(`wind_gust_01-Bf9HNllH.ogg`,import.meta.url).href,Ae=new URL(`wind_gust_02--7WPaZcW.ogg`,import.meta.url).href,je=new URL(`wind_gust_03-qBfdP9SX.ogg`,import.meta.url).href,Me=new URL(`wind_gust_04-BbbDY16g.ogg`,import.meta.url).href,Ne=new URL(`wind_gust_05-W4YvK1vx.ogg`,import.meta.url).href,Pe=new URL(`wind_gust_06-C0WJzKAA.ogg`,import.meta.url).href,Fe=new URL(`wind_gust_07-D4BAndA_.ogg`,import.meta.url).href,Ie=new URL(`wind_gust_08-9YwcMaIF.ogg`,import.meta.url).href,Le=new URL(`wind_gust_09-QAqhwr3c.ogg`,import.meta.url).href,Re=new URL(`wind_gust_10-Diu5_44j.ogg`,import.meta.url).href,ze=new URL(`wind_gust_11-DnpzBbmQ.ogg`,import.meta.url).href,Be=new URL(`wind_gust_12-N4wjPA3K.ogg`,import.meta.url).href,I=[{name:`wind_gust_01`,channels:1,frequency:22050,samples:61740,length:2.799999952316284,setup:`8d00698d`},{name:`wind_gust_02`,channels:1,frequency:22050,samples:79380,length:3.5999999046325684,setup:`8d00698d`},{name:`wind_gust_03`,channels:1,frequency:22050,samples:97020,length:4.400000095367432,setup:`8d00698d`},{name:`wind_gust_04`,channels:1,frequency:22050,samples:114660,length:5.199999809265137,setup:`8d00698d`},{name:`wind_gust_05`,channels:1,frequency:22050,samples:132300,length:6,setup:`8d00698d`},{name:`wind_gust_06`,channels:1,frequency:22050,samples:68355,length:3.0999999046325684,setup:`8d00698d`},{name:`wind_gust_07`,channels:1,frequency:22050,samples:85995,length:3.9000000953674316,setup:`8d00698d`},{name:`wind_gust_08`,channels:1,frequency:22050,samples:103635,length:4.699999809265137,setup:`8d00698d`},{name:`wind_gust_09`,channels:1,frequency:22050,samples:121275,length:5.5,setup:`8d00698d`},{name:`wind_gust_10`,channels:1,frequency:22050,samples:138915,length:6.300000190734863,setup:`8d00698d`},{name:`wind_gust_11`,channels:1,frequency:22050,samples:90405,length:4.099999904632568,setup:`8d00698d`},{name:`wind_gust_12`,channels:1,frequency:22050,samples:127890,length:5.800000190734863,setup:`8d00698d`},{name:`wind_blowing_01_ultrasoft`,channels:1,frequency:44100,samples:793800,length:18,setup:`d6e0bbd4`},{name:`wind_blowing_02_ultrasoft`,channels:1,frequency:44100,samples:793800,length:18,setup:`d6e0bbd4`},{name:`wind_blowing_03_ultrasoft`,channels:1,frequency:44100,samples:793800,length:18,setup:`d6e0bbd4`},{name:`whistling_wind_01_ultrasoft`,channels:1,frequency:44100,samples:610986,length:13.854557991027832,setup:`d6e0bbd4`},{name:`whistling_wind_02_ultrasoft`,channels:1,frequency:44100,samples:610986,length:13.854557991027832,setup:`d6e0bbd4`},{name:`whistling_wind_03_ultrasoft`,channels:1,frequency:44100,samples:610986,length:13.854557991027832,setup:`d6e0bbd4`},{name:`open_wind_01_ultrasoft`,channels:1,frequency:44100,samples:633381,length:14.362380981445312,setup:`d6e0bbd4`},{name:`open_wind_02_ultrasoft`,channels:1,frequency:44100,samples:633381,length:14.362380981445312,setup:`d6e0bbd4`},{name:`open_wind_03_ultrasoft`,channels:1,frequency:44100,samples:633381,length:14.362380981445312,setup:`d6e0bbd4`},{name:`leaf_ruffle_01`,channels:1,frequency:22050,samples:30870,length:1.399999976158142,setup:`8d00698d`},{name:`leaf_ruffle_02`,channels:1,frequency:22050,samples:37485,length:1.7000000476837158,setup:`8d00698d`},{name:`leaf_ruffle_03`,channels:1,frequency:22050,samples:44100,length:2,setup:`8d00698d`},{name:`leaf_ruffle_04`,channels:1,frequency:22050,samples:35280,length:1.600000023841858,setup:`8d00698d`},{name:`leaf_ruffle_05`,channels:1,frequency:22050,samples:48510,length:2.200000047683716,setup:`8d00698d`},{name:`leaf_ruffle_06`,channels:1,frequency:22050,samples:41895,length:1.899999976158142,setup:`8d00698d`}],L=e=>Object.freeze(I.filter(t=>e.test(t.name)).map(e=>Object.freeze({name:e.name,length:e.length}))),Ve=Object.freeze({gust:L(/^wind_gust_/),ambient:Object.freeze([`wind_blowing_01_ultrasoft`,`wind_blowing_02_ultrasoft`,`wind_blowing_03_ultrasoft`,`whistling_wind_01_ultrasoft`,`whistling_wind_02_ultrasoft`,`whistling_wind_03_ultrasoft`,`open_wind_01_ultrasoft`,`open_wind_02_ultrasoft`,`open_wind_03_ultrasoft`].map(e=>Object.freeze({name:e,length:I.find(t=>t.name===e).length}))),ruffle:L(/^leaf_ruffle_/)}),R=Object.freeze({leaves:Object.freeze({maxParticles:800,lifetime:[4,8],size:[.16,.34],spin:[-4,4],sheet:[8,8]}),ambientLeaves:Object.freeze({maxParticles:300,lifetime:[5,10],size:[.14,.3],spin:[-4,4],sheet:[8,8]}),snow:Object.freeze({maxParticles:1800,lifetime:[3,7],size:[.05,.14],spin:[-2,2],sheet:null})}),z=Object.freeze({box:Object.freeze([30,10,20]),noiseFrequency:.35,noiseScroll:.25}),B=o.indexOf(`snow`),He=s.Spring,Ue=s.Summer,We=s.Winter,Ge=Object.freeze(new Set([505,507,509,511])),V=e=>e<0?0:e>1?1:e,H=(e,t,n)=>e+(t-e)*V(n),Ke=(e,t,n)=>Math.abs(t-e)<=n?t:e+Math.sign(t-e)*n;function qe(e){switch(e-223){case 0:return .9;case 1:case 2:return 0;case 3:return .2;case 4:return 1;case 5:return .75;case 6:return .85;case 7:return .8;case 8:return 1;case 9:return .9;default:return 0}}var Je=e=>({1:.6,2:.75,0:1,3:.35})[e]??0;function Ye(e){let t=V((e-.3)/.7);return t*t*(3-2*t)}var U=()=>({position:[0,0,0],rate:0,velocity:[0,0,0],noiseStrength:.5,clear:!1,emit:0,emitAt:null});function Xe({sources:e=null,clips:t=Ve,random:n=Math.random}={}){let r=e??{gust:null,ambient:null,ruffle:null},i=(e,t)=>e+(t-e)*n(),a=(e,t)=>t>e?e+Math.min(t-e-1,Math.floor(n()*(t-e))):e,o=(e,t)=>{let n=a(0,e-1);return n<t?n:n+1},s=-1,c=-1,l=-1,u=0,d=0,f=0,p=!1,m=!1,h={audioEnabled:!1,audioVolume:0,regularWindVolume:1,gustVolume:1,ruffleVolume:1,leavesEnabled:!1,leafAmount:0,ambientLeafAmount:0,snowFlurriesEnabled:!1,snowFlurryAmount:0},g=`springSummer`,_={leaves:U(),ambientLeaves:U(),snow:U()},v=(e,t)=>{e&&(e.volume=Ke(e.volume,0,Math.max(0,t)*.8),e.volume<=0&&e.isPlaying&&e.stop())};function y(e){v(r.gust,e),v(r.ambient,e),v(r.ruffle,e),d=0,f=0,p=!1}function b(){r.gust?.stop(),r.ambient?.stop(),r.ruffle?.stop(),d=0,f=0,p=!1}function x(e,n){let a=r.ambient,s=t.ambient;if(!a||!s.length||a.isPlaying)return;let l=c=s.length===1?0:o(s.length,c);a.pitch=i(1.02,1.08),a.volume=h.audioVolume*h.regularWindVolume*e,a.playOneShot(s[l].name),d=u+s[l].length/a.pitch+Math.max(0,n)}function S(e,n){!h.audioEnabled||!(e||n)||!r.ambient||!t.ambient.length?d=0:!r.ambient.isPlaying&&(d<=0||u>=d)&&x(n?.28:.2,n?i(0,.75):i(.75,2.5))}let C=(e,t)=>{f=u+(t?i(10,24):e?i(16,35):i(35,75))};function w(e,n,a){let s=r.ruffle,c=t.ruffle;if(s.isPlaying)return;let u=l=c.length===1?0:o(c.length,l);s.pitch=i(.94,1.07);let d=n?H(.16,.26,V(a)):i(.09,.15);s.volume=h.audioVolume*h.ruffleVolume*d*V(e),s.playOneShot(c[u].name)}function T(e,n,i,a,o){let s=o>.03;!e||!r.ruffle||!t.ruffle.length?(f=0,p=s):(f<=0&&C(i,a),s&&!p?(w(n,!0,o),C(i,a)):u>=f&&(r.ruffle.isPlaying||w(n,!1,o),C(i,a)),p=s)}let E=(e,t,n,r,i,a,o,s,c)=>{e.position[0]=t,e.position[1]=n,e.position[2]=r,e.rate=Math.max(0,a),e.velocity[0]=i[0]*o,e.velocity[1]=s,e.velocity[2]=i[1]*o,e.noiseStrength=.5+c*1.8},D=(e,t)=>{e.rate=0,t&&(e.clear=!0)};function O(e){let t=e&&!m;D(_.leaves,t),D(_.ambientLeaves,t),D(_.snow,t),m=!0}return{flows:_,get leafSeason(){return g},configure(e){h={...e},h.audioEnabled?(h.regularWindVolume<=0&&r.ambient?.stop(),h.gustVolume<=0&&r.gust?.stop(),h.ruffleVolume<=0&&r.ruffle?.stop()):b()},update(e){let t=e.dt??0;if(e.hasPlayer===!1)return this.suppress(t,!0),_;if(!e.outside)return y(t),O(!0),_;m=!1,u+=Math.max(0,t),S(e.windyDay,e.storm);let[n,r]=e.windDirection,i=e.playerPos,a=e.season===He||e.season===Ue?`springSummer`:`fall`;a!==g&&(g=a,_.leaves.clear=!0,_.ambientLeaves.clear=!0);let o=qe(e.climate),s=Je(e.season),c=Ge.has(e.natureArchive),l=h.leavesEnabled&&e.weather!==B&&!c;T(h.audioEnabled&&e.weather!==B&&!c&&o>0&&s>0,o*s,e.windyDay,e.storm,e.gust);let d=Ye(e.gust);E(_.leaves,i[0]-n*13,i[1]+7,i[2]-r*13,e.windDirection,l?d*o*s*(e.storm?48:32)*h.leafAmount:0,5.5+e.gust*7,-.35,e.gust);let f=e.storm?2.6:e.windyDay?1.3:.25;E(_.ambientLeaves,i[0]-n*4,i[1]+8,i[2]-r*4,e.windDirection,l?f*o*s*h.ambientLeafAmount:0,(e.storm?3:e.windyDay?1.6:.55)+e.gust*1.5,-.65,.15+e.gust*.35);let p=h.snowFlurriesEnabled&&e.season===We&&c&&o>0,v=e.storm?1.4:e.windyDay?.8:.25,b=H(4,13,d);return E(_.snow,i[0]-n*b,i[1]+7,i[2]-r*b,e.windDirection,p?(v+d*(e.storm?220:160))*o*h.snowFlurryAmount:0,(e.storm?2.8:e.windyDay?1.5:.45)+e.gust*8.5,-.8,.15+e.gust*.85),_},playWindEvent(e,n,a){if(!h.audioEnabled||e<=0)return;if(!n&&!a){x(.14,0);return}let c=r.gust,l=t.gust;if(!c||!l.length)return;let u=s=l.length===1?0:o(l.length,s);c.pitch=i(.96,1.06),c.volume=h.audioVolume*h.gustVolume*H(.18,a?.44:.4,V(e)),c.playOneShot(l[u].name)},suppress(e,t){y(e),t&&O(!0)},triggerBrightWindTest(){return h.audioEnabled?!t.ambient.length||!r.ambient?`The intermittent wind clip pool is unavailable; check Player.log.`:(r.ambient.isPlaying&&r.ambient.stop(),x(.2,0),`Played a long intermittent-wind test clip at mod volume ${h.audioVolume.toFixed(2)}.`):`Wind audio is disabled in mod settings.`},triggerRuffleTest(){return h.audioEnabled?!r.ruffle||!t.ruffle.length?`The leaf-ruffle clip pool is unavailable; check Player.log.`:(r.ruffle.isPlaying&&r.ruffle.stop(),w(1,!0,1),`Played a leaf-ruffle test clip at mod volume ${h.audioVolume.toFixed(2)}.`):`Wind audio is disabled in mod settings.`},triggerLeafTest(e,t){m=!1;let n=_.leaves;return E(n,e[0]-t[0]*8,e[1]+4,e[2]-t[1]*8,t,0,8,-.25,1),n.emitAt=[n.position[0],n.position[1],n.position[2]],n.emit+=60,`Emitted 60 test leaves with shader 'Windfall/Particles'.`},_peek:()=>({presentationTime:u,nextAmbientTime:d,nextRuffleTime:f,wasGusting:p,suppressed:m,lastGust:s,lastAmbient:c,lastRuffle:l})}}var Ze=typeof window<`u`?Object.assign({"../../vendor/windfall/Sound/leaf_ruffle_01.ogg":me,"../../vendor/windfall/Sound/leaf_ruffle_02.ogg":he,"../../vendor/windfall/Sound/leaf_ruffle_03.ogg":ge,"../../vendor/windfall/Sound/leaf_ruffle_04.ogg":_e,"../../vendor/windfall/Sound/leaf_ruffle_05.ogg":ve,"../../vendor/windfall/Sound/leaf_ruffle_06.ogg":ye,"../../vendor/windfall/Sound/open_wind_01_ultrasoft.ogg":be,"../../vendor/windfall/Sound/open_wind_02_ultrasoft.ogg":xe,"../../vendor/windfall/Sound/open_wind_03_ultrasoft.ogg":Se,"../../vendor/windfall/Sound/whistling_wind_01_ultrasoft.ogg":Ce,"../../vendor/windfall/Sound/whistling_wind_02_ultrasoft.ogg":we,"../../vendor/windfall/Sound/whistling_wind_03_ultrasoft.ogg":Te,"../../vendor/windfall/Sound/wind_blowing_01_ultrasoft.ogg":Ee,"../../vendor/windfall/Sound/wind_blowing_02_ultrasoft.ogg":De,"../../vendor/windfall/Sound/wind_blowing_03_ultrasoft.ogg":Oe,"../../vendor/windfall/Sound/wind_gust_01.ogg":ke,"../../vendor/windfall/Sound/wind_gust_02.ogg":Ae,"../../vendor/windfall/Sound/wind_gust_03.ogg":je,"../../vendor/windfall/Sound/wind_gust_04.ogg":Me,"../../vendor/windfall/Sound/wind_gust_05.ogg":Ne,"../../vendor/windfall/Sound/wind_gust_06.ogg":Pe,"../../vendor/windfall/Sound/wind_gust_07.ogg":Fe,"../../vendor/windfall/Sound/wind_gust_08.ogg":Ie,"../../vendor/windfall/Sound/wind_gust_09.ogg":Le,"../../vendor/windfall/Sound/wind_gust_10.ogg":Re,"../../vendor/windfall/Sound/wind_gust_11.ogg":ze,"../../vendor/windfall/Sound/wind_gust_12.ogg":Be}):{},W=e=>`windfall:${e}`;async function Qe(e){let t=Ze[`../../vendor/windfall/Sound/${e}.ogg`];if(!t)return null;let n=await fetch(t);return n.ok?new Uint8Array(await n.arrayBuffer()):null}function $e(e,{fetch:t=Qe}={}){let n=e=>({get volume(){return e.volume},set volume(t){e.volume=t},get pitch(){return e.pitch},set pitch(t){e.pitch=t},get isPlaying(){return e.isPlaying},playOneShot:t=>e.playOneShot(W(t)),stop:()=>e.stop(),dispose:()=>e.dispose?.()}),r={gust:n(e.source()),ambient:n(e.source()),ruffle:n(e.source())},i=null;return{sources:r,load(){return i??=Promise.all(I.map(async n=>{try{let r=await t(n.name);r&&await e.registerSound(W(n.name),r)}catch{}})),i},get loading(){return i},dispose(){for(let e of Object.values(r))e.dispose()}}}var G=`#version 300 es
layout(location=0) in vec2 aCorner;   // 0..1
layout(location=1) in vec4 aPlace;    // x, y, z, size
layout(location=2) in vec2 aTurn;     // rotation, the sheet's tile (-1 none)
uniform mat4 uProj;
uniform mat4 uView;
uniform vec3 uRight;
uniform vec3 uUp;
out vec2 vUV;
void main() {
  vec2 c = aCorner - 0.5;
  float s = sin(aTurn.x), k = cos(aTurn.x);
  vec2 r = vec2(c.x * k - c.y * s, c.x * s + c.y * k) * aPlace.w;
  vec3 world = aPlace.xyz + uRight * r.x + uUp * r.y;
  if (aTurn.y < 0.0) vUV = vec2(aCorner.x, 1.0 - aCorner.y);
  else {
    float col = mod(aTurn.y, 8.0), row = floor(aTurn.y / 8.0);
    vUV = vec2((col + aCorner.x) / 8.0, (row + 1.0 - aCorner.y) / 8.0);   // the sheet's tile from the top (Unity's frame 0 is the top left)
  }
  gl_Position = uProj * uView * vec4(world, 1.0);
}`,K=`#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uTex;
uniform vec3 uLight;
out vec4 outColor;
void main() {
  vec4 t = texture(uTex, vUV);
  if (t.a < 0.5) discard;   // _Cutoff 0.5 x _TintColor.a 1
  outColor = vec4(t.rgb * uLight, 1.0);
}`,et=Object.freeze([Object.freeze([G,K])]),q=6,J=Math.PI*2,[tt,nt,rt]=z.box,Y=class{constructor(e,t){this.shape=e,this.random=t;let n=e.maxParticles;this.pos=new Float32Array(n*3),this.age=new Float32Array(n),this.life=new Float32Array(n),this.size=new Float32Array(n),this.rot=new Float32Array(n),this.spin=new Float32Array(n),this.tile=new Float32Array(n),this.count=0,this.owed=0}clear(){this.count=0,this.owed=0}emitOne(e){if(this.count>=this.shape.maxParticles)return;let t=this.count++,n=this.random,r=this.shape;this.pos[t*3]=e[0]+(n()-.5)*tt,this.pos[t*3+1]=e[1]+(n()-.5)*nt,this.pos[t*3+2]=e[2]+(n()-.5)*rt,this.age[t]=0,this.life[t]=r.lifetime[0]+(r.lifetime[1]-r.lifetime[0])*n(),this.size[t]=r.size[0]+(r.size[1]-r.size[0])*n(),this.rot[t]=n()*J,this.spin[t]=r.spin[0]+(r.spin[1]-r.spin[0])*n(),this.tile[t]=r.sheet?Math.floor(n()*.999*r.sheet[0]*r.sheet[1]):-1}step(e,t,n){if(e.clear&&=(this.clear(),!1),e.emit>0){let t=e.emitAt??e.position;for(;e.emit>0;e.emit--)this.emitOne(t);e.emitAt=null}for(this.owed+=e.rate*t;this.owed>=1;)this.emitOne(e.position),--this.owed;e.rate<=0&&(this.owed=0);let[r,i,a]=e.velocity,o=e.noiseStrength,s=z.noiseFrequency,c=n*z.noiseScroll,l=0;for(let e=0;e<this.count;e++){let n=this.age[e]+t;if(n>=this.life[e])continue;let u=this.pos[e*3],d=this.pos[e*3+1],f=this.pos[e*3+2],p=u*s,m=d*s,h=f*s,g=Math.sin(m*1.7+h*2.3+c*J)*.6+Math.sin(p*.9-h*1.3+c*3.1)*.4,_=Math.sin(h*1.9+p*1.1+c*4.3)*.6+Math.sin(m*1.4-p*.7+c*2.2)*.4,v=Math.sin(p*2.1+m*1.5+c*3.7)*.6+Math.sin(h*.8-m*1.6+c*2.9)*.4;this.pos[l*3]=u+(r+g*o)*t,this.pos[l*3+1]=d+(i+_*o)*t,this.pos[l*3+2]=f+(a+v*o)*t,this.age[l]=n,this.life[l]=this.life[e],this.size[l]=this.size[e],this.rot[l]=this.rot[e]+this.spin[e]*t,this.spin[l]=this.spin[e],this.tile[l]=this.tile[e],l++}this.count=l}offset(e){for(let t=0;t<this.count;t++)this.pos[t*3]+=e[0],this.pos[t*3+1]+=e[1],this.pos[t*3+2]+=e[2]}write(e,t){for(let n=0;n<this.count;n++){let r=(t+n)*q;e[r]=this.pos[n*3],e[r+1]=this.pos[n*3+1],e[r+2]=this.pos[n*3+2],e[r+3]=this.size[n],e[r+4]=this.rot[n],e[r+5]=this.tile[n]}return this.count}},it=class{constructor(t,{random:n=Math.random}={}){this.gl=t,this.systems={leaves:new Y(R.leaves,n),ambientLeaves:new Y(R.ambientLeaves,n),snow:new Y(R.snow,n)},this.clock=0;let r=R.leaves.maxParticles+R.ambientLeaves.maxParticles+R.snow.maxParticles;if(this.instances=new Float32Array(r*q),this.tex={springSummer:null,fall:null,snow:null},!t)return;this.prog=e(t,G,K,`windfall particles`);let i=e=>t.getUniformLocation(this.prog,e);this.loc={proj:i(`uProj`),view:i(`uView`),right:i(`uRight`),up:i(`uUp`),tex:i(`uTex`),light:i(`uLight`)},this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),this.quad=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.quad),t.bufferData(t.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,8,0),this.buf=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.buf),t.bufferData(t.ARRAY_BUFFER,this.instances.byteLength,t.DYNAMIC_DRAW),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,4,t.FLOAT,!1,24,0),t.vertexAttribDivisor(1,1),t.enableVertexAttribArray(2),t.vertexAttribPointer(2,2,t.FLOAT,!1,24,16),t.vertexAttribDivisor(2,1),t.bindVertexArray(null),t.bindBuffer(t.ARRAY_BUFFER,null)}setImage(e,t){let n=this.gl;if(!n||!t)return;this.tex[e]&&n.deleteTexture(this.tex[e]);let r=n.createTexture();n.bindTexture(n.TEXTURE_2D,r),n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!1),n.texImage2D(n.TEXTURE_2D,0,n.RGBA,t.width,t.height,0,n.RGBA,n.UNSIGNED_BYTE,t.data),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.bindTexture(n.TEXTURE_2D,null),this.tex[e]=r}step(e,t){let n=Math.min(.1,Math.max(0,t));this.clock+=n,this.systems.leaves.step(e.leaves,n,this.clock),this.systems.ambientLeaves.step(e.ambientLeaves,n,this.clock),this.systems.snow.step(e.snow,n,this.clock)}clear(){for(let e of Object.values(this.systems))e.clear()}offsetOrigin(e){for(let t of Object.values(this.systems))t.offset(e)}get live(){return this.systems.leaves.count+this.systems.ambientLeaves.count+this.systems.snow.count}draw(e,t,n,r,i,a){let o=this.gl,s=this.tex[e],c=this.tex.snow,l=s?this.systems.leaves.write(this.instances,0):0,u=l+(s?this.systems.ambientLeaves.write(this.instances,l):0),d=c?this.systems.snow.write(this.instances,u):0;return!o||u+d===0?!1:(o.useProgram(this.prog),o.uniformMatrix4fv(this.loc.proj,!1,t),o.uniformMatrix4fv(this.loc.view,!1,n),o.uniform3f(this.loc.right,r[0],r[1],r[2]),o.uniform3f(this.loc.up,i[0],i[1],i[2]),o.uniform3f(this.loc.light,a[0],a[1],a[2]),o.uniform1i(this.loc.tex,0),o.bindVertexArray(this.vao),o.bindBuffer(o.ARRAY_BUFFER,this.buf),o.bufferSubData(o.ARRAY_BUFFER,0,this.instances,0,(u+d)*q),o.disable(o.CULL_FACE),o.disable(o.BLEND),o.enable(o.DEPTH_TEST),o.depthMask(!0),o.activeTexture(o.TEXTURE0),u&&(o.bindTexture(o.TEXTURE_2D,s),o.drawArraysInstanced(o.TRIANGLE_STRIP,0,4,u)),d&&(o.vertexAttribPointer(1,4,o.FLOAT,!1,24,u*q*4),o.vertexAttribPointer(2,2,o.FLOAT,!1,24,u*q*4+16),o.bindTexture(o.TEXTURE_2D,c),o.drawArraysInstanced(o.TRIANGLE_STRIP,0,4,d),o.vertexAttribPointer(1,4,o.FLOAT,!1,24,0),o.vertexAttribPointer(2,2,o.FLOAT,!1,24,16)),o.bindVertexArray(null),o.bindBuffer(o.ARRAY_BUFFER,null),o.bindTexture(o.TEXTURE_2D,null),o.enable(o.CULL_FACE),!0)}dispose(){let e=this.gl;if(e){for(let t of Object.values(this.tex))t&&e.deleteTexture(t);e.deleteBuffer(this.quad),e.deleteBuffer(this.buf),e.deleteVertexArray(this.vao),e.deleteProgram(this.prog),this.tex={springSummer:null,fall:null,snow:null}}}},at=Object.freeze({springSummer:`spring_summer_leaves`,fall:`fall_leaves`,snow:`snowflake`}),ot=2.5,st=1.4,ct=45e3,lt=Object.freeze([.85,.9,1]),ut=2048,X=`#version 300 es
precision highp float;
`,Z=X+`layout(location = 0) in vec3 aA;
layout(location = 1) in vec3 aB;
layout(location = 2) in vec2 aCorner;   // x: along the segment 0..1, y: across it -1..1
layout(location = 3) in float aGlow;    // the strike's brightness now x the segment's weight
uniform mat4 uVP;
uniform vec3 uEye;
uniform float uPx;      // the height of a pixel at unit distance
uniform float uCore;
uniform float uHalo;
uniform float uMinPx;
uniform float uFar;     // the camera's far plane: a vertex past it is drawn along its sight line just inside
out float vAcross;
out float vGlow;
out float vDist;
out float vThin;        // how much of the drawn width is the true core (1) rather than the pixel floor (less)
void main() {
  vec3 p = mix(aA, aB, aCorner.x);
  vec3 dir = normalize(aB - aA);
  vec3 toEye = uEye - p;
  float dist = length(toEye);
  vec3 side = normalize(cross(dir, toEye / max(dist, 1e-3)));
  // the core's width, never under the pixel floor; its halo around it
  float core = max(uCore * mix(0.35, 1.0, clamp(aGlow, 0.0, 1.0)), dist * uPx * uMinPx);
  p += side * aCorner.y * core * uHalo;
  vec3 q = p - uEye;
  float l = length(q), lim = uFar * 0.97;
  if (l > lim) p = uEye + q * (lim / l);   // the same ray, the same place on the screen, the same width there
  vAcross = aCorner.y * uHalo;
  vGlow = aGlow;
  vDist = dist;
  vThin = clamp(uCore / core, 0.0, 1.0);
  gl_Position = uVP * vec4(p, 1.0);
}`,Q=X+`in float vAcross;
in float vGlow;
in float vDist;
in float vThin;
uniform vec3 uColor;
uniform float uSeen;
out vec4 o;
void main() {
  // a hot core a width across, a soft halo around it; the halo carries more of a thin far line's light
  float x = vAcross;
  float core = exp(-x * x * 2.5);
  float halo = 0.25 * exp(-x * x * 0.35);
  float air = exp(-vDist / uSeen);
  float light = (core + halo) * vGlow * air * mix(0.7, 1.0, vThin);
  o = vec4(uColor * light, 1.0);
}`,dt=Object.freeze([Object.freeze([Z,Q])]);function ft(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}function pt(e){return e[14]/(e[10]+1)}var mt=[[0,-1],[1,-1],[1,1],[0,-1],[1,1],[0,1]];function ht(e,t){let n=0;for(let r of e){let e=r.segs;for(let i=0;i+7<=e.length;i+=7){if(n+6>12288)return n;let a=r.bright*e[i+6];for(let[r,o]of mt){let s=n*9;t[s]=e[i],t[s+1]=e[i+1],t[s+2]=e[i+2],t[s+3]=e[i+3],t[s+4]=e[i+4],t[s+5]=e[i+5],t[s+6]=r,t[s+7]=o,t[s+8]=a,n++}}}return n}function gt(e){let t=new Map;for(let n of e){let e=n.color??lt,r=t.get(e);r||t.set(e,r=[]),r.push(n)}return[...t]}var _t=class{constructor(t){this.gl=t;let n=e(t,Z,Q);this.program=n,this.u={};for(let e of[`uVP`,`uEye`,`uPx`,`uCore`,`uHalo`,`uMinPx`,`uFar`,`uColor`,`uSeen`])this.u[e]=t.getUniformLocation(n,e);this.data=new Float32Array(ut*6*9);let r=t.createVertexArray();t.bindVertexArray(r),this.vbo=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.vbo),t.bufferData(t.ARRAY_BUFFER,this.data.byteLength,t.DYNAMIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,3,t.FLOAT,!1,36,0),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,3,t.FLOAT,!1,36,12),t.enableVertexAttribArray(2),t.vertexAttribPointer(2,2,t.FLOAT,!1,36,24),t.enableVertexAttribArray(3),t.vertexAttribPointer(3,1,t.FLOAT,!1,36,32),t.bindVertexArray(null),this.vao=r,this._vp=new Float32Array(16),this.drawn=0}draw(e,t,n,r,i=ct,a=0){if(this.drawn=0,e?.length)for(let[o,s]of gt(e))this._drawGroup(s,o,t,n,r,i,a)}_drawGroup(e,t,n,r,i,a,o){let s=ht(e,this.data);if(!s)return;let c=this.gl,l=this.u;ft(this._vp,n,r),c.useProgram(this.program),c.uniformMatrix4fv(l.uVP,!1,this._vp),c.uniform3fv(l.uEye,i),c.uniform1f(l.uPx,2/(n[5]*Math.max(1,o||c.drawingBufferHeight))),c.uniform1f(l.uFar,pt(n)),c.uniform1f(l.uCore,ot),c.uniform1f(l.uHalo,4),c.uniform1f(l.uMinPx,st),c.uniform3fv(l.uColor,t),c.uniform1f(l.uSeen,Math.max(1e3,a)),c.bindVertexArray(this.vao),c.bindBuffer(c.ARRAY_BUFFER,this.vbo),c.bufferSubData(c.ARRAY_BUFFER,0,this.data.subarray(0,s*9)),c.enable(c.BLEND),c.blendFunc(c.ONE,c.ONE),c.depthMask(!1),c.disable(c.CULL_FACE),c.drawArrays(c.TRIANGLES,0,s),c.bindVertexArray(null),c.enable(c.CULL_FACE),c.depthMask(!0),c.disable(c.BLEND),this.drawn+=s/6}},vt=.16,yt=.017,bt=.06,$=Object.freeze({quest:0,merchant:1,service:2}),xt=`#version 300 es
precision highp float;
`,St=xt+`layout(location = 0) in vec2 aP;
uniform mat4 uVP;
uniform vec3 uAt;
uniform vec3 uRight;
uniform vec3 uEye;
uniform float uHalf;
uniform float uMinRad;
out vec2 vP;
void main() {
  float h = max(uHalf, length(uEye - uAt) * uMinRad);
  vec3 p = uAt + uRight * (aP.x * h) + vec3(0.0, (aP.y + 1.0) * h, 0.0);
  vP = aP;
  gl_Position = uVP * vec4(p, 1.0);
}`,Ct=xt+`in vec2 vP;
uniform int uKind;       // NPC_MARK_KINDS
uniform float uAlpha;
out vec4 o;
float box(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
void main() {
  // the cell's centre, so every pixel of a cell is one colour
  vec2 p = (floor((vP * 0.5 + 0.5) * 16.0) + 0.5) / 16.0 * 2.0 - 1.0;
  float d;            // the shape's distance (inside < 0)
  float inner = 1.0;  // 0 where the shape's own darker detail is
  vec3 fill;
  if (uKind == ${$.quest}) {
    // "!": a bar over a dot, both square to the pixel grid
    d = min(box(p - vec2(0.0, 0.3), vec2(0.21, 0.52)), box(p - vec2(0.0, -0.62), vec2(0.21, 0.2)));
    fill = vec3(1.0, 0.93, 0.3);   // a lemon yellow, apart from the coin's amber where both are a few pixels
  } else if (uKind == ${$.merchant}) {
    // a coin: a disc, a ring stamped inside its rim
    float r = length(p);
    d = r - 0.8;
    inner = abs(r - 0.5) < 0.09 ? 0.0 : 1.0;
    fill = vec3(0.92, 0.58, 0.14);
  } else {
    // a gem: a rhombus, a facet cut inside it
    float m = abs(p.x) * 1.25 + abs(p.y);
    d = m - 0.95;
    inner = abs(m - 0.5) < 0.1 ? 0.0 : 1.0;
    fill = vec3(0.42, 0.66, 1.0);
  }
  float outline = 0.22;   // a dark pixel's rim round the shape, so it reads over a lit wall and a dark one alike
  if (d > outline) discard;
  vec3 c = d > 0.0 ? vec3(0.1, 0.07, 0.04) : mix(fill * 0.62, fill, inner);
  if (d <= 0.0 && p.y > 0.25 && p.x < 0.0 && inner > 0.5) c = mix(c, vec3(1.0), 0.3);   // the light's catch, top left
  o = vec4(c * uAlpha, uAlpha);
}`,wt=Object.freeze([Object.freeze([St,Ct])]);function Tt(){return new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1])}function Et(e,t,n=!1){return n?0:bt*Math.sin(2*Math.PI*(1*l(e)+t))}function Dt(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}var Ot=class{constructor(t){this.gl=t;let n=e(t,St,Ct,`npcMarks`);this.program=n,this.u={};for(let e of[`uVP`,`uAt`,`uRight`,`uEye`,`uHalf`,`uMinRad`,`uKind`,`uAlpha`])this.u[e]=t.getUniformLocation(n,e);let r=Tt();this.count=r.length/2,this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),this.vbo=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.vbo),t.bufferData(t.ARRAY_BUFFER,r,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,8,0),t.bindVertexArray(null),this._vp=new Float32Array(16),this.drawn=0}draw(e,t,n,r,i){this.drawn=0;let a=Math.min(t|0,12),o=!1;for(let t=0;t<a&&!o;t++)o=e[t].alpha>.001;if(!o||!this.program)return;let s=this.gl,c=this.u;Dt(this._vp,n,r),s.useProgram(this.program),s.uniformMatrix4fv(c.uVP,!1,this._vp),s.uniform3f(c.uRight,-r[0],-r[4],-r[8]),s.uniform3f(c.uEye,i[0],i[1],i[2]),s.uniform1f(c.uHalf,vt),s.uniform1f(c.uMinRad,yt),s.bindVertexArray(this.vao),s.enable(s.BLEND),s.blendFunc(s.ONE,s.ONE_MINUS_SRC_ALPHA),s.depthMask(!1),s.disable(s.CULL_FACE);for(let t=0;t<a;t++){let n=e[t];n.alpha>.001&&(s.uniform3f(c.uAt,n.at[0],n.at[1],n.at[2]),s.uniform1i(c.uKind,$[n.kind]??$.quest),s.uniform1f(c.uAlpha,Math.min(1,n.alpha)),s.drawArrays(s.TRIANGLES,0,this.count),this.drawn++)}s.bindVertexArray(null),s.enable(s.CULL_FACE),s.depthMask(!0),s.disable(s.BLEND)}dispose(){let e=this.gl;this.program&&(e.deleteProgram(this.program),e.deleteVertexArray(this.vao),e.deleteBuffer(this.vbo),this.program=null,this.vao=null,this.vbo=null)}};export{S as _,_t as a,it as c,ue as d,pe as f,g,v as h,dt as i,Xe as l,se as m,Ot as n,et as o,ce as p,Et as r,at as s,wt as t,$e as u,f as v,b as y};