import{o as e,t}from"./renderTarget-ARA6ixun.js";import{t as n}from"./glProgram-BzEJvude.js";import{d as r}from"./mat4-CuDlCH0c.js";var i=Object.freeze({lo:Object.freeze({steps:6,scale:.5}),default:Object.freeze({steps:10,scale:.5}),hi:Object.freeze({steps:12,scale:.75})}),a=1.5,o=1.3,s=Object.freeze([Object.freeze([.55,.62,.035]),Object.freeze([.3,1.37,-.05]),Object.freeze([.35,2.9,.07])]),c=Object.freeze({swell:-.06,hem:.02,rays:.16}),l=5.3,u=1/24,d=1/5,f=s.reduce((e,t)=>e+t[0],0)+1.4,p=Object.freeze([.25,1,.55]),m=Object.freeze([.1,.6,.9]),h=Object.freeze([.08,.25,.85]),g=Object.freeze([.012,.06,.042]),_=.42,v=.95,y=1.5,b=e=>Number.isInteger(e)?e.toFixed(1):String(+e.toFixed(6)),x=e=>`vec3(${e.map(b).join(`, `)})`,S=2*Math.PI,C=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vNdc;
void main() { vNdc = aPos; gl_Position = vec4(aPos, 1.0, 1.0); }`,[w,T,E]=s,D=`precision highp float;
in vec2 vNdc;
uniform float uWeight;   // 0..1, the frame's aurora (scenes/auroraHost.js)
uniform float uHang;     // how far north of the eye the middle arc hangs, in hem heights
uniform vec3 uWave;      // the three waves' phases, radians (the clock's, wrapped on the CPU)
uniform vec2 uDrift;     // the swell's and the hem's phases, radians
uniform vec3 uRayLo, uRayHi, uRayF;   // each arc's rays' noise rows (wrapped) and the blend between them
uniform float uPixel;    // radians a texel of the map spans
uniform float uSteps;    // the march's steps (the quality tier's)

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
// value noise along one row of the lattice
float rowNoise(float x, float row) {
  float i = floor(x), u = fract(x);
  return mix(hash12(vec2(i, row)), hash12(vec2(i + 1.0, row)), u * u * (3.0 - 2.0 * u));
}
// One arc at Q (x east, y north, hem heights): its thin sheet with its rays, and the wide glow about it. inv and amp are
// the widened sheet's and glow's (the step's own span added, their light kept); lodR and lodW fade the rays and the
// finest wave where a texel spans them.
vec2 arcAt(vec2 Q, float k, float rowLo, float rowHi, float rowF, vec4 inv, float lodR, float lodW) {
  float x = Q.x;
  float wave = ${b(w[0])} * sin(x * ${b(w[1])} + uWave.x + k * 2.1) + ${b(T[0])} * sin(x * ${b(T[1])} + uWave.y + k * 4.7)
    + ${b(E[0])} * (1.0 - lodW) * sin(x * ${b(E[1])} + uWave.z + k * 1.3);
  float across = Q.y - (uHang + (k - 1.0) * ${b(o)}) - wave;
  float a2 = across * across;
  float swell = 0.55 + 0.45 * sin(x * 0.9 + uDrift.x + k * 1.7);
  float es = a2 * inv.x, sheet = 0.0;
  if (es < 7.6) {   // the rays' noise only where the sheet is lit (exp(-7.6) is under 1/2000)
    float rx = x * 7.0 + wave * 3.0;
    float rays = 0.25 + 0.75 * smoothstep(0.2, 0.8, mix(rowNoise(rx, rowLo), rowNoise(rx, rowHi), rowF));
    sheet = exp(-es) * inv.y * mix(rays, 0.625, lodR);
  }
  return vec2(sheet, exp(-a2 * inv.z) * inv.w) * swell;
}
vec3 auroraAlong(vec3 dir) {
  if (dir.y <= 0.0) return vec3(0.0);   // the ground's texels cost nothing
  float up = max(dir.y, 0.035);
  vec2 q0 = dir.xz / up;   // where the ray crosses the hem's height
  // what a texel spans on the hem's plane, hem heights - steepest at the horizon - against each detail's frequency
  float span = uPixel / (up * up) * 1.75;
  float lodR = smoothstep(0.25, 0.6, span * 7.0 / 6.2832), lodW = smoothstep(0.25, 0.6, span * ${b(E[1])} / 6.2832);
  float lodH = smoothstep(0.25, 0.6, span * 1.7 / 6.2832);
  float hemH = 1.0 + 0.22 * sin(q0.x * 0.8 + uDrift.y) + 0.3 * (1.0 - lodH) * (rowNoise(q0.x * 1.7, 3.0) - 0.5);   // a hem that rises and falls
  // the march's reach north and south; a ray that passes every arc's waves and glow by far is dark
  float yLo = min(q0.y * hemH, q0.y * (hemH + ${b(a)})), yHi = max(q0.y * hemH, q0.y * (hemH + ${b(a)}));
  if (yHi < uHang - ${b(o+f)} || yLo > uHang + ${b(o+f)}) return vec3(0.0);
  float jitter = hash12(gl_FragCoord.xy);
  float step2 = length(q0) * ${b(a)} / uSteps;
  float sVar = ${b(u)} + step2 * step2 / 12.0, gVar = ${b(d)} + step2 * step2 / 12.0;
  vec4 inv = vec4(0.5 / sVar, sqrt(${b(u)} / sVar), 0.5 / gVar, sqrt(${b(d)} / gVar));
  vec3 col = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    if (float(i) >= uSteps) break;
    float hn = (float(i) + jitter) / uSteps;
    vec2 Q = q0 * (hemH + ${b(a)} * hn);
    vec2 s = 0.7 * arcAt(Q, 0.0, uRayLo.x, uRayHi.x, uRayF.x, inv, lodR, lodW) + arcAt(Q, 1.0, uRayLo.y, uRayHi.y, uRayF.y, inv, lodR, lodW)
      + 0.55 * arcAt(Q, 2.0, uRayLo.z, uRayHi.z, uRayF.z, inv, lodR, lodW);
    float hem = smoothstep(0.0, 0.06 + 1.0 / uSteps, hn) * exp(-hn * 2.4);   // brightest at the lower hem, thinning upward - its edge a step wide at least
    col += (mix(${x(p)}, ${x(m)}, smoothstep(0.2, 0.85, hn)) * s.x + ${x(h)} * 0.12 * s.y) * hem;
  }
  // a longer path through the sheets near the horizon, lifted at most ${y}x and fading into its haze in the
  // last seven degrees
  col *= ${b(_)} * 12.0 / uSteps * uWeight * min(inversesqrt(up), ${b(y)}) * smoothstep(0.01, 0.12, dir.y);
  float m = max(col.g, col.b);   // a soft knee to the brightest, so a corona overhead never clips flat
  col *= m > 1e-5 ? ${b(v)} * (1.0 - exp(-m / ${b(v)})) / m : 1.0;
  col += (jitter - 0.5) / 255.0 * step(0.004, col.g + col.b);   // no bands in the dark sky's few levels
  return max(col, 0.0);
}`,O=`#version 300 es
${D}
uniform float uYaw, uPitch, uTanHalfFov, uAspect;
out vec4 outColor;
void main() {
  vec3 ray = normalize(vec3(vNdc.x * uTanHalfFov * uAspect, vNdc.y * uTanHalfFov, 1.0));
  float cp = cos(uPitch), sp = sin(uPitch);
  vec3 r1 = vec3(ray.x, ray.y * cp + ray.z * sp, -ray.y * sp + ray.z * cp);
  float cy = cos(uYaw), sy = sin(uYaw);
  outColor = vec4(auroraAlong(normalize(vec3(r1.x * cy + r1.z * sy, r1.y, -r1.x * sy + r1.z * cy))), 1.0);
}`,k=`#version 300 es
${D}
out vec4 outColor;
void main() {
  vec2 uv = vNdc * 0.5 + 0.5;
  float az = (uv.x - 0.5) * 6.2831853, y = uv.y, c = sqrt(max(0.0, 1.0 - y * y));
  outColor = vec4(auroraAlong(vec3(sin(az) * c, y, cos(az) * c)), 1.0);
}`,A=`#version 300 es
precision highp float;
in vec2 vNdc;
uniform sampler2D uMap;
out vec4 outColor;
void main() { outColor = vec4(texture(uMap, vNdc * 0.5 + 0.5).rgb, 0.0); }`,j=Object.freeze([`uWeight`,`uHang`,`uWave`,`uDrift`,`uRayLo`,`uRayHi`,`uRayF`,`uPixel`,`uSteps`]),M=Object.freeze([`uYaw`,`uPitch`,`uTanHalfFov`,`uAspect`,...j]),N=Object.freeze([Object.freeze([C,O]),Object.freeze([C,A]),Object.freeze([C,k])]),P=Object.freeze({width:256,height:64,steps:6,every:3});function F(e){let t=Number.isFinite(e)?e:0,n=e=>r(t*e),i=[],a=[],o=[];for(let e=0;e<3;e++){let n=((t*c.rays+e*l)%256+256)%256,r=Math.floor(n),s=n-r;i.push(r),a.push((r+1)%256),o.push(s*s*(3-2*s))}return{wave:s.map(e=>n(e[2])),drift:[n(c.swell),n(c.hem)],lo:i,hi:a,share:o}}var I=class{constructor(e,t=i.default){this.gl=e,this.steps=Math.max(1,Math.min(16,Math.round(t.steps))),this.scale=Math.max(.25,Math.min(1,t.scale)),this.program=n(e,C,O,`aurora`),this.addProgram=n(e,C,A,`aurora add`),this.domeProgram=n(e,C,k,`aurora dome`),this.u={};for(let t of M)this.u[t]=e.getUniformLocation(this.program,t);this.du={};for(let t of j)this.du[t]=e.getUniformLocation(this.domeProgram,t);this.uMap=e.getUniformLocation(this.addProgram,`uMap`),this.vao=e.createVertexArray(),e.bindVertexArray(this.vao),this.vb=e.createBuffer(),e.bindBuffer(e.ARRAY_BUFFER,this.vb),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindVertexArray(null),this.map=null,this.dome=null,this.domeDrawn=!1,this._domeTurn=0}get domeTex(){return this.domeDrawn?this.dome?.tex??null:null}_along(e,t,n,r,i,a){let o=this.gl;o.uniform1f(e.uWeight,Math.min(1,t)),o.uniform1f(e.uHang,n),o.uniform3f(e.uWave,r.wave[0],r.wave[1],r.wave[2]),o.uniform2f(e.uDrift,r.drift[0],r.drift[1]),o.uniform3f(e.uRayLo,r.lo[0],r.lo[1],r.lo[2]),o.uniform3f(e.uRayHi,r.hi[0],r.hi[1],r.hi[2]),o.uniform3f(e.uRayF,r.share[0],r.share[1],r.share[2]),o.uniform1f(e.uPixel,i),o.uniform1f(e.uSteps,a)}_mapFor(e,n){let r=Math.max(1,Math.round(e*this.scale)),i=Math.max(1,Math.round(n*this.scale));return this.map&&this.map.width===r&&this.map.height===i?this.map:(this._freeMap(),this.map=t(this.gl,r,i))}_freeMap(){this.map&&=(this.gl.deleteTexture(this.map.tex),this.gl.deleteFramebuffer(this.map.fbo),null)}draw(n,r,i,a,o,s,c,l,u=!1){if(!(o>0))return;let d=this.gl,f=this.u,p=F(c),m=Math.tan(i/2),h=this._mapFor(l[2],l[3]);d.disable(d.BLEND),d.disable(d.DEPTH_TEST),d.disable(d.CULL_FACE),d.bindVertexArray(this.vao),e(d,h,l,()=>{d.useProgram(this.program),d.uniform1f(f.uYaw,n),d.uniform1f(f.uPitch,r),d.uniform1f(f.uTanHalfFov,m),d.uniform1f(f.uAspect,a),this._along(f,o,s,p,2*m/h.height,this.steps),d.drawArrays(d.TRIANGLES,0,3)}),(u||!this.domeDrawn)&&(this._domeTurn=0),this._domeTurn++%P.every===0&&(this.dome??=t(d,P.width,P.height,{wrapS:`REPEAT`}),e(d,this.dome,l,()=>{d.useProgram(this.domeProgram),this._along(this.du,o,s,p,S/P.width,P.steps),d.drawArrays(d.TRIANGLES,0,3)}),this.domeDrawn=!0),d.useProgram(this.addProgram),d.depthMask(!1),d.enable(d.DEPTH_TEST),d.depthFunc(d.LEQUAL),d.enable(d.BLEND),d.blendFuncSeparate(d.ONE,d.ONE,d.ZERO,d.ONE),d.activeTexture(d.TEXTURE0),d.bindTexture(d.TEXTURE_2D,h.tex),d.uniform1i(this.uMap,0),d.drawArrays(d.TRIANGLES,0,3),d.bindTexture(d.TEXTURE_2D,null),d.bindVertexArray(null),d.disable(d.BLEND),d.enable(d.CULL_FACE),d.depthFunc(d.LESS),d.depthMask(!0)}dispose(){let e=this.gl;e.deleteProgram(this.program),e.deleteProgram(this.addProgram),e.deleteProgram(this.domeProgram),e.deleteBuffer(this.vb),e.deleteVertexArray(this.vao),this._freeMap(),this.dome&&(e.deleteTexture(this.dome.tex),e.deleteFramebuffer(this.dome.fbo),this.dome=null,this.domeDrawn=!1)}};export{I as i,N as n,i as r,g as t};