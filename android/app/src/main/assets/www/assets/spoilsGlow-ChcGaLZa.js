import{t as e}from"./glProgram-BzEJvude.js";import{t}from"./labGrass-DlXoDron.js";import{E as n}from"./realmTradeLaw-BBTihI0A.js";import{r}from"./duelWall-EWfm6y1x.js";var i=Object.freeze({common:.7,magic:1,rare:1.4,legendary:1.9,aetheric:2.1,artifact:2.3,gilded:2.5}),a=.07,o=.0022;function s(e){let t=(n[e]??n.common).colour,r=parseInt(t.slice(1),16);return[(r>>16&255)/255,(r>>8&255)/255,(r&255)/255]}var c=e=>i[n[e]?e:`common`]??i.common,l=`#version 300 es
precision highp float;
`,u=l+`layout(location = 0) in vec2 aP;
uniform mat4 uVP;
uniform vec3 uRoot;      // where the line leaves the sprite: its crown
uniform float uHeight;
uniform float uWidth;
uniform float uMinRad;   // the narrowest it may stand, as an angle of the eye's view
uniform vec3 uEye;
out vec2 vP;
out vec3 vWorld;
void main() {
  vec3 mid = uRoot + vec3(0.0, aP.y * uHeight, 0.0);
  vec3 toEye = uEye - mid;
  vec2 flat2 = vec2(toEye.x, toEye.z);
  float fl = length(flat2);
  vec3 across = fl > 1e-4 ? vec3(flat2.y / fl, 0.0, -flat2.x / fl) : vec3(1.0, 0.0, 0.0);   // turned about the upright to face the eye
  float w = max(uWidth, length(toEye) * uMinRad);
  vec3 p = mid + across * (aP.x * 0.5 * w);
  vP = aP;
  vWorld = p;
  gl_Position = uVP * vec4(p, 1.0);
}`,d=l+`in vec2 vP;
in vec3 vWorld;
uniform vec3 uColor;
uniform float uAlpha;    // its rise at rest, and its fade when taken
uniform float uPulse;    // 1 for a Legendary or better, 0 for the rest
uniform float uTime;     // duelClock's seconds
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
out vec4 o;
${t}
void main() {
  float pulse = 1.0 + uPulse * 0.35 * sin(uTime * 6.283185307179586 * 1.0);
  float h = vP.y;
  float core = exp(-vP.x * vP.x * 3.0);                                    // a soft core across it
  float tail = pow(1.0 - h, 1.6);                                          // thinning to nothing at its tip
  float root = exp(-h * 14.0);                                             // brightest where it leaves the sprite
  float glint = exp(-pow((fract(h - uTime * 1.0) - 0.5) * 9.0, 2.0));   // a soft glint climbing it
  float light = core * (tail * (0.75 + 0.55 * glint) + 0.8 * root);
  o = vec4(uColor * light * pulse * uAlpha * fogFactorAt(vWorld), 1.0);
}`,f=Object.freeze([Object.freeze([u,d])]);function p(){return new Float32Array([-1,0,1,0,1,1,-1,0,1,1,-1,1])}function m(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}var h=new Float32Array([0,1]),g=new Float32Array(8),_=class{constructor(t){this.gl=t;let n=e(t,u,d);this.program=n,this.u={};for(let e of[`uVP`,`uRoot`,`uHeight`,`uWidth`,`uMinRad`,`uEye`,`uColor`,`uAlpha`,`uPulse`,`uTime`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`,`uJungleHaze`])this.u[e]=t.getUniformLocation(n,e);let r=p();this.count=r.length/2;let i=t.createVertexArray();t.bindVertexArray(i),this.vbo=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.vbo),t.bufferData(t.ARRAY_BUFFER,r,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,8,0),t.bindVertexArray(null),this.vao=i,this._vp=new Float32Array(16),this.drawn=0}draw(e,t,i,l,u,d=null){this.drawn=0;let f=(Array.isArray(e)?e:[]).filter(e=>e&&Array.isArray(e.root)&&e.root.length===3&&e.root.every(Number.isFinite)&&e.alpha>.001).slice(0,8);if(!f.length)return;let p=this.gl,_=this.u;m(this._vp,t,i),p.useProgram(this.program),p.uniformMatrix4fv(_.uVP,!1,this._vp),p.uniform1f(_.uTime,r(u)),p.uniform1f(_.uWidth,a),p.uniform1f(_.uMinRad,o);let v=l??f[0].root;p.uniform3f(_.uEye,v[0],v[1],v[2]),p.uniform1i(_.uFogMode,d?d.mode:0),p.uniform1f(_.uFogDensity,d?.density??0),p.uniform2fv(_.uFogRange,d?.range??h),p.uniform3fv(_.uCamPos,d?.camPos??v),_.uJungleHaze&&p.uniform4fv(_.uJungleHaze,d?.haze??g),p.bindVertexArray(this.vao),p.enable(p.BLEND),p.blendFunc(p.ONE,p.ONE),p.depthMask(!1),p.disable(p.CULL_FACE);for(let e of f){let t=n[e.tier]?e.tier:`common`;p.uniform3f(_.uRoot,e.root[0],e.root[1],e.root[2]),p.uniform1f(_.uHeight,Number.isFinite(e.h)?e.h:c(t)),p.uniform3fv(_.uColor,Array.isArray(e.colour)&&e.colour.length===3?e.colour:s(t)),p.uniform1f(_.uAlpha,Math.min(1,e.alpha)),p.uniform1f(_.uPulse,e.pulse==null?+(n[t].rank>=n.legendary.rank):+!!e.pulse),p.drawArrays(p.TRIANGLES,0,this.count),this.drawn++}p.bindVertexArray(null),p.enable(p.CULL_FACE),p.depthMask(!0),p.disable(p.BLEND)}};export{_ as n,s as r,f as t};