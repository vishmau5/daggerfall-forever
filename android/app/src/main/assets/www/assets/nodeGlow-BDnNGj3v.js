import{t as e}from"./glProgram-BzEJvude.js";import{a as t}from"./nodeMarks-DYqZ0aY4.js";import{t as n}from"./labGrass-DlXoDron.js";var r=.6,i=.6,a=Object.freeze({breath:.25,shimmer:.2,mote:.3,moteStep:.05,twinkle:1.5}),o=.045,s=Object.freeze({halo:.3,shimmer:.14,mote:.85}),c=Object.freeze([1,1,1]),l=e=>(e%60+60)%60;function u(e){let t=2166136261;for(let n of String(e))t=Math.imul(t^n.charCodeAt(0),16777619);return(t>>>0)%1009/1009}var d=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)},f=e=>typeof e==`object`&&!!e&&e.length>=3,p=()=>({nodes:new Map,frame:0,lastS:null,pool:[]});function m(e,n,a,o,s){s.length=0;let l=o.lastS===null?0:Math.min(.25,Math.max(0,a-o.lastS));o.lastS=a;let p=++o.frame;if(Array.isArray(e)&&f(n))for(let a of e){if(s.length>=16)break;if(!a||!f(a.at)||!(a.w>0)||!(a.h>0))continue;let e=Math.hypot(a.at[0]-n[0],a.at[1]-n[1],a.at[2]-n[2]);if(!(e<=120))continue;let m=o.nodes.get(a.key);m?m.kindle=a.quiet===!0?Math.max(0,m.kindle-l/i):Math.min(1,m.kindle+l/i):(m={kindle:0,seen:p,seed:u(a.key)},o.nodes.set(a.key,m)),m.seen=p;let h=m.kindle*(1-d(80,120,e))*(Number.isFinite(a.gain)?Math.min(1,Math.max(0,a.gain)):1);if(!(h>.001))continue;let g=a.rgb??t(a.profession),_=o.pool[s.length]??={at:a.at,w:0,h:0,rgb:g,alpha:0,seed:0,form:c,pull:r,mark:a};_.at=a.at,_.w=a.w,_.h=a.h,_.rgb=g,_.alpha=h,_.seed=m.seed,_.mark=a,_.pull=Number.isFinite(a.pull)?a.pull:r,_.form=a.form??c,s.push(_)}for(let[e,t]of o.nodes)t.seen!==p&&o.nodes.delete(e);return s}var h=`#version 300 es
precision highp float;
precision highp int;
`,g=e=>e.toFixed(4),_=h+`layout(location = 0) in vec2 aP;
uniform mat4 uVP;
uniform vec3 uAt;       // the node's base
uniform vec2 uSize;     // across, up (m)
uniform vec3 uEye;
uniform float uPull;    // how far toward the eye the card stands
out vec2 vM;            // metres on the card: across, up from the base
out vec3 vWorld;
void main() {
  vec3 toEye = uEye - uAt;
  vec2 fl2 = vec2(toEye.x, toEye.z);
  float fl = length(fl2);
  vec2 dir = fl > 1e-4 ? fl2 / fl : vec2(0.0, 1.0);
  vec3 across = vec3(dir.y, 0.0, -dir.x);                  // turned about the upright to face the eye
  vec3 base = uAt + vec3(dir.x, 0.0, dir.y) * min(uPull, fl * 0.5);   // stood toward it, never past half its way
  vM = vec2(aP.x * 0.5 * uSize.x, aP.y * uSize.y);
  vec3 p = base + across * vM.x + vec3(0.0, vM.y, 0.0);
  vWorld = p;
  gl_Position = uVP * vec4(p, 1.0);
}`,v=h+`in vec2 vM;
in vec3 vWorld;
uniform vec2 uSize;
uniform vec3 uColor;
uniform float uAlpha;   // its kindling and its distance's fade
uniform float uSeed;
uniform float uTime;    // nodeGlowClock's seconds
uniform float uStill;   // AUDIT NODE-MARKS: 1 under reduced motion - the halo steady, no shimmer, the motes held
uniform vec3 uForm;     // AUDIT DELVE D6: each part's share - the halo, the shimmer, the motes
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
out vec4 o;
${n}
const float TAU = 6.283185307179586;
float hash11(float n) { return fract(sin(n * 12.9898 + 4.1414) * 43758.5453); }
void main() {
  float hw = 0.5 * uSize.x, h = uSize.y;
  float qx = vM.x / hw, qy = vM.y / h;
  float tm = uTime * (1.0 - uStill);   // still: every moving part held at its seed's own place
  // THE HALO: soft across, narrowing as it climbs (a teardrop, not a column), and to nothing at the card's sides (no
  // edge shows); out of nothing at the ground, its body low on the node, thinning to its crown; breathing
  float across = exp(-qx * qx * (2.4 + 3.0 * qy)) * (1.0 - smoothstep(0.6, 1.0, abs(qx)));
  float up = smoothstep(0.0, 0.22, qy) * pow(max(1.0 - qy, 0.0), 1.5);
  float breath = mix(0.8 + 0.2 * sin(TAU * (tm * ${g(a.breath)} + uSeed)), 0.9, uStill);
  float halo = across * up * breath;
  // THE SHIMMER: a soft band climbing it
  float bq = (fract(qy - tm * ${g(a.shimmer)} + uSeed) - 0.5) * 8.0;   // AUDIT GATHER F10: squared by hand - pow of a negative base is undefined in GLSL ES 3.00 (8.2), NaN where a driver takes exp2(y log2 x)
  float band = exp(-bq * bq) * across * up * (1.0 - uStill);
  // THE MOTES: each its own place, pace and twinkle, born and gone dark (so its leap from the crown to the root is unseen)
  float motes = 0.0;
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float s = hash11(fi + uSeed * 31.0);
    float life = fract(tm * (${g(a.mote)} + fi * ${g(a.moteStep)}) + s);
    float mx = ((hash11(fi * 7.0 + uSeed * 13.0) * 2.0 - 1.0) * 0.6 + 0.08 * sin(life * TAU + fi * 2.3)) * hw;
    float my = (0.05 + 0.9 * life) * h;
    vec2 d = vM - vec2(mx, my);
    float r = ${g(o)} * (0.75 + 0.5 * s);
    float twinkle = 0.65 + 0.35 * sin(TAU * (tm * ${g(a.twinkle)} + s));
    motes += exp(-dot(d, d) / (r * r)) * sin(life * 3.141592653589793) * twinkle;
  }
  float light = uForm.x * ${g(s.halo)} * halo + uForm.y * ${g(s.shimmer)} * band + uForm.z * ${g(s.mote)} * motes;
  o = vec4(uColor * light * uAlpha * fogFactorAt(vWorld), 1.0);
}`,y=Object.freeze([Object.freeze([_,v])]);function b(){return new Float32Array([-1,0,1,0,1,1,-1,0,1,1,-1,1])}var x=new Float32Array([0,1]),S=new Float32Array(4),C=new Float32Array(8);function w(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}var T=class{constructor(t){this.gl=t,this.program=e(t,_,v,`node glow`),this.u={};for(let e of[`uVP`,`uAt`,`uSize`,`uEye`,`uPull`,`uColor`,`uAlpha`,`uSeed`,`uTime`,`uStill`,`uForm`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`,`uFocus`,`uJungleHaze`])this.u[e]=t.getUniformLocation(this.program,e);let n=b();this.count=n.length/2,this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),this.vbo=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.vbo),t.bufferData(t.ARRAY_BUFFER,n,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,8,0),t.bindVertexArray(null),this._vp=new Float32Array(16),this.drawn=0}draw(e,t,n,r,i,a=null,o=!1){if(this.drawn=0,!Array.isArray(e)||!e.length||!r)return;let s=this.gl,u=this.u;w(this._vp,t,n),s.useProgram(this.program),s.uniformMatrix4fv(u.uVP,!1,this._vp),s.uniform1f(u.uTime,l(i)),s.uniform1f(u.uStill,+!!o),s.uniform3f(u.uEye,r[0],r[1],r[2]);let d=NaN;s.uniform1i(u.uFogMode,a?a.mode:0),s.uniform1f(u.uFogDensity,a?.density??0),s.uniform2fv(u.uFogRange,a?.range??x),s.uniform3fv(u.uCamPos,a?.camPos??r),u.uFocus&&s.uniform4fv(u.uFocus,a?.focus??S),u.uJungleHaze&&s.uniform4fv(u.uJungleHaze,a?.haze??C),s.bindVertexArray(this.vao),s.enable(s.BLEND),s.blendFunc(s.ONE,s.ONE),s.depthMask(!1),s.disable(s.CULL_FACE);for(let t of e){if(this.drawn>=16)break;if(!t||!f(t.at)||!(t.alpha>.001))continue;s.uniform3f(u.uAt,t.at[0],t.at[1],t.at[2]),s.uniform2f(u.uSize,t.w,t.h),t.pull!==d&&(d=t.pull??.6,s.uniform1f(u.uPull,d)),s.uniform3f(u.uColor,t.rgb[0],t.rgb[1],t.rgb[2]),s.uniform1f(u.uAlpha,Math.min(1,t.alpha)),s.uniform1f(u.uSeed,Number.isFinite(t.seed)?t.seed:0);let e=t.form??c;s.uniform3f(u.uForm,e[0],e[1],e[2]),s.drawArrays(s.TRIANGLES,0,this.count),this.drawn++}s.bindVertexArray(null),s.enable(s.CULL_FACE),s.depthMask(!0),s.disable(s.BLEND)}dispose(){let e=this.gl;e.deleteProgram(this.program),e.deleteVertexArray(this.vao),e.deleteBuffer(this.vbo),this.program=null,this.vao=null,this.vbo=null}};function E(){let e=-1/0,t=!1;return n=>{if(n-e>1){e=n;try{t=!!globalThis.matchMedia?.(`(prefers-reduced-motion: reduce)`)?.matches}catch{t=!1}}return t}}var D=e=>globalThis.requestIdleCallback?globalThis.requestIdleCallback(e,{timeout:1e3}):setTimeout(e,0);function O(e,{now:t=()=>performance.now()/1e3,build:n=e=>new T(e),idle:r=D,reduced:i=E()}={}){let a=p(),o=[],s=null,c=!1,l=!1,u=()=>{if(!l)try{s=n(e.gl)}catch(e){console.warn(`[prof] the nodes' glow would not build`,e?.message??e),s=null}};return{draw(n){let l=e._proj,d=e._view,f=e._camPos,p=t();return!c&&n?.length&&(c=!0,r(u)),!m(n,f,p,a,o).length||!l||!d||!s?0:(s.draw(o,l,d,f,p,{mode:e._fogMode,density:e._fogDensity,range:e._fogRange,camPos:e._camPos,focus:e._focus,haze:e._haze},i(p)),e.markForeignPass(),s.drawn)},dispose(){l=!0,c=!0,s?.dispose?.(),s=null}}}export{m as i,O as n,p as r,y as t};