import{t as e}from"./glProgram-BzEJvude.js";import{t}from"./labGrass-DlXoDron.js";var n=Object.freeze([.3,.72,1]),r=e=>(e%120+120)%120,i=.25,a=.2,o=.5,s=`#version 300 es
precision highp float;
`,c=s+`layout(location = 0) in vec2 aUV;   // x: around the ring 0..1, y: up the wall 0..1
uniform mat4 uVP;
uniform vec3 uCentre;
uniform float uRadius;
uniform float uBase;     // the wall's foot, below the centre (negative)
uniform float uHeight;
out vec2 vUV;
out vec3 vWorld;
void main() {
  float a = aUV.x * 6.283185307179586;
  vec3 p = uCentre + vec3(cos(a) * uRadius, uBase + aUV.y * uHeight, sin(a) * uRadius);
  vUV = aUV;
  vWorld = p;
  gl_Position = uVP * vec4(p, 1.0);
}`,l=s+`in vec2 vUV;
in vec3 vWorld;
uniform float uTime;     // duelClock's seconds
uniform vec3 uColor;
uniform float uAlpha;    // the ring's fade: rising in, dying away
uniform float uBelow;    // the share of the wall's height below the centre - the foot the ground mostly hides
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
out vec4 o;
${t}
float lineOf(float x, float w) {
  float d = abs(fract(x) - 0.5);   // 0.5 on a line, 0 between two
  return smoothstep(0.5 - w, 0.5, d);
}
void main() {
  float h = vUV.y;
  float lines = lineOf(vUV.x * 72.0, 0.035);
  float bands = lineOf(h * 14.0 - uTime * ${i.toFixed(2)}, 0.06);
  float s = fract(uTime * ${a.toFixed(2)}) * 1.2 - 0.1;
  float sweep = exp(-pow((h - s) * 14.0, 2.0));
  float shimmer = 0.85 + 0.15 * sin(uTime * 6.283185307179586 * ${o.toFixed(2)} + vUV.x * 6.283185307179586 * 7.0);
  // brightest where it meets the ground, gone toward the top
  float foot = 1.0 + 0.8 * exp(-pow((h - uBelow) * 18.0, 2.0));
  float top = 1.0 - smoothstep(0.5, 1.0, h);
  float light = (0.07 + 0.45 * lines + 0.22 * bands + 0.55 * sweep) * foot * top * shimmer;
  o = vec4(dwWaterFogAdd(uColor * light * uAlpha * fogFactorAt(vWorld), vWorld), 1.0);   // DW-C: an added glow's share of the carved sea's distance fog
}`,u=Object.freeze([Object.freeze([c,l])]);function d(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}function f(e=96){let t=new Float32Array(e*6*2),n=0;for(let r=0;r<e;r++){let i=r/e,a=(r+1)/e;for(let[e,r]of[[i,0],[a,0],[a,1],[i,0],[a,1],[i,1]])t[n++]=e,t[n++]=r}return t}var p=new Float32Array([0,1]),m=new Float32Array(20),h=new Float32Array(8),g=new Float32Array(4),_=new Float32Array([1,1,1]),v=class{constructor(t){this.gl=t;let n=e(t,c,l);this.program=n,this.u={};for(let e of[`uVP`,`uCentre`,`uRadius`,`uBase`,`uHeight`,`uTime`,`uColor`,`uAlpha`,`uBelow`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`,`uDwFog`,`uJungleHaze`,`uFocus`])this.u[e]=t.getUniformLocation(n,e);let r=f();this.count=r.length/2;let i=t.createVertexArray();t.bindVertexArray(i),this.vbo=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.vbo),t.bufferData(t.ARRAY_BUFFER,r,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,8,0),t.bindVertexArray(null),this.vao=i,this._vp=new Float32Array(16),this.drawn=0}draw(e,t,i,a,o,s=null){this.drawn=0;let c=(Array.isArray(e)?e:[]).filter(e=>e&&Array.isArray(e.centre)&&e.centre.length===3&&e.centre.every(Number.isFinite)&&e.radius>0&&e.alpha>.001).slice(0,4);if(!c.length)return;let l=this.gl,u=this.u;d(this._vp,t,i),l.useProgram(this.program),l.uniformMatrix4fv(u.uVP,!1,this._vp),l.uniform1f(u.uTime,r(o)),l.uniform3fv(u.uColor,n),l.uniform1f(u.uBase,-4),l.uniform1f(u.uHeight,10),l.uniform1f(u.uBelow,4/10),l.uniform1i(u.uFogMode,s?s.mode:0),l.uniform1f(u.uFogDensity,s?.density??0),l.uniform2fv(u.uFogRange,s?.range??p),l.uniform3fv(u.uCamPos,s?.camPos??a??_),u.uDwFog&&l.uniform4fv(u.uDwFog,s?.dw??m),u.uJungleHaze&&l.uniform4fv(u.uJungleHaze,s?.haze??h),u.uFocus&&l.uniform4fv(u.uFocus,s?.focus??g),l.bindVertexArray(this.vao),l.enable(l.BLEND),l.blendFunc(l.ONE,l.ONE),l.depthMask(!1),l.disable(l.CULL_FACE);for(let e of c)l.uniform3f(u.uCentre,e.centre[0],e.centre[1],e.centre[2]),l.uniform1f(u.uRadius,e.radius),l.uniform1f(u.uAlpha,Math.min(1,e.alpha)),l.drawArrays(l.TRIANGLES,0,this.count),this.drawn++;l.bindVertexArray(null),l.enable(l.CULL_FACE),l.depthMask(!0),l.disable(l.BLEND)}};export{f as i,v as n,r,u as t};