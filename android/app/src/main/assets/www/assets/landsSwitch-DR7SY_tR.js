import{t as e}from"./glProgram-BzEJvude.js";import{_ as t,d as n,l as r}from"./onlineLane-DFnFhb69.js";import{r as i}from"./uiPrefs-BuY4rgsM.js";import{o as a}from"./uiSkin-BEyP8OlQ.js";import{t as o}from"./labGrass-DlXoDron.js";var s=.9,c=2.7,l=e=>(e%120+120)%120,u=.25,d=.75,f=`#version 300 es
precision highp float;
`,p=f+`layout(location = 0) in vec2 aUV;   // x: across the cloth 0..1, y: down it 0..1
uniform mat4 uVP;
uniform vec3 uTop;     // the top edge's middle, in the scene
uniform vec3 uRight;   // along the cloth's width
uniform vec3 uOut;     // its face, out from the wall it hangs on
uniform vec2 uSize;    // width, height (m)
uniform float uTime;   // bannerClock's seconds
uniform float uWind;   // 0..1, the weather's
uniform float uPhase;
out vec2 vUV;
out vec3 vWorld;
void main() {
  float d = aUV.y;
  vec3 p = uTop + uRight * (aUV.x - 0.5) * uSize.x - vec3(0.0, d * uSize.y, 0.0);
  // AUDIT GUILD1d R2: OUT ALONG ITS FACE ALONE - a swing both ways took the cloth's foot through the wall it hangs 0.15 m off
  float swing = 0.5 + 0.5 * sin(uTime * 6.283185307179586 * ${u.toFixed(2)} + uPhase + d * 1.6);
  float ripple = 0.5 + 0.5 * sin(uTime * 6.283185307179586 * ${d.toFixed(2)} + uPhase * 2.0 + aUV.x * 5.0 + d * 3.0);
  p += uOut * d * d * uSize.y * (0.04 + 0.16 * uWind) * swing;
  p += uOut * d * (0.015 + 0.05 * uWind) * ripple;
  vUV = aUV;
  vWorld = p;
  gl_Position = uVP * vec4(p, 1.0);
}`,m=f+`in vec2 vUV;
in vec3 vWorld;
uniform sampler2D uTex;
uniform vec3 uOut;
uniform vec3 uSunDir;
uniform vec3 uAmb;
uniform vec3 uSunCol;
uniform float uSunScale;
uniform vec3 uMoonDir;     // AUDIT GUILD1d R9: the moon, as the world's meshes take it
uniform vec3 uMoonCol;
uniform float uMoonScale;
uniform vec3 uFogColor;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
out vec4 o;
${o}
void main() {
  vec4 t = texture(uTex, vUV);
  if (t.a < 0.5) discard;   // the swallowtail's cut
  t.rgb /= t.a;   // AUDIT GUILD1d R8: uploaded premultiplied, so the cut's edge mips average to its colour, never to black
  float face = abs(dot(normalize(uOut), normalize(uSunDir)));
  float moon = abs(dot(normalize(uOut), normalize(uMoonDir)));
  vec3 lit = t.rgb * min(vec3(1.0), uAmb + uSunCol * uSunScale * (0.35 + 0.65 * face) + uMoonCol * uMoonScale * (0.35 + 0.65 * moon));
  vec3 c = mix(uFogColor, lit, fogFactorAt(vWorld));
  o = vec4(dwWaterFog(c, vWorld), 1.0);
}`,h=Object.freeze([Object.freeze([p,m])]);function g(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}function _(e=8){let t=new Float32Array(e*6*2),n=0;for(let r=0;r<e;r++){let i=r/e,a=(r+1)/e;for(let[e,r]of[[0,i],[1,i],[1,a],[0,i],[1,a],[0,a]])t[n++]=e,t[n++]=r}return t}var v=new Float32Array([0,1]),y=new Float32Array(20),b=new Float32Array(8),x=new Float32Array(4),S=new Float32Array([.5,.5,.5]),C=new Float32Array([0,1,0]),w=class{constructor(t,{paint:n=null}={}){this.gl=t,this.paint=n;let r=e(t,p,m);this.program=r,this.u={};for(let e of[`uVP`,`uTop`,`uRight`,`uOut`,`uSize`,`uTime`,`uWind`,`uPhase`,`uTex`,`uSunDir`,`uAmb`,`uSunCol`,`uSunScale`,`uMoonDir`,`uMoonCol`,`uMoonScale`,`uFogColor`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`,`uDwFog`,`uJungleHaze`,`uFocus`])this.u[e]=t.getUniformLocation(r,e);let i=_();this.count=i.length/2;let a=t.createVertexArray();t.bindVertexArray(a),this.vbo=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.vbo),t.bufferData(t.ARRAY_BUFFER,i,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,8,0),t.bindVertexArray(null),this.vao=a,this._vp=new Float32Array(16),this.textures=new Map,this.drawn=0}textureOf(e,t,n=0){let r=this.textures.get(e);if(r)return r.seen=n,r.tex;let i=this.gl,a=this.paint?.(t)??null,o=null;return a&&(o=i.createTexture(),i.bindTexture(i.TEXTURE_2D,o),i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,!1),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,i.RGBA,i.UNSIGNED_BYTE,a),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),i.generateMipmap(i.TEXTURE_2D),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR_MIPMAP_LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),i.bindTexture(i.TEXTURE_2D,null)),o&&this.textures.set(e,{tex:o,seen:n}),o}prune(e){for(let[t,n]of this.textures)e-n.seen>120&&(this.gl.deleteTexture(n.tex),this.textures.delete(t))}draw(e,t,n,r,i,{light:a=null,wind:o=0,fog:u=null}={}){this.drawn=0,this.prune(i);let d=(Array.isArray(e)?e:[]).filter(e=>e&&Array.isArray(e.top)&&e.top.every(Number.isFinite)).slice(0,16);if(!d.length)return!1;let f=this.gl,p=this.u;g(this._vp,t,n),f.useProgram(this.program),f.uniformMatrix4fv(p.uVP,!1,this._vp),f.uniform1f(p.uTime,l(i)),f.uniform1f(p.uWind,Math.max(0,Math.min(1,Number(o)||0))),f.uniform2f(p.uSize,s,c),f.uniform3fv(p.uSunDir,a?.sunDir??C),f.uniform3fv(p.uAmb,a?.amb??S),f.uniform3fv(p.uSunCol,a?.sunCol??S),f.uniform1f(p.uSunScale,a?.sunScale??.5),f.uniform3fv(p.uMoonDir,a?.moonDir??C),f.uniform3fv(p.uMoonCol,a?.moonCol??S),f.uniform1f(p.uMoonScale,a?.moonScale??0),f.uniform3fv(p.uFogColor,u?.color??S),f.uniform1i(p.uFogMode,u?u.mode:0),f.uniform1f(p.uFogDensity,u?.density??0),f.uniform2fv(p.uFogRange,u?.range??v),f.uniform3fv(p.uCamPos,u?.camPos??r??S),p.uDwFog&&f.uniform4fv(p.uDwFog,u?.dw??y),p.uJungleHaze&&f.uniform4fv(p.uJungleHaze,u?.haze??b),p.uFocus&&f.uniform4fv(p.uFocus,u?.focus??x),f.uniform1i(p.uTex,0),f.activeTexture(f.TEXTURE0),f.bindVertexArray(this.vao),f.disable(f.CULL_FACE);for(let e of d){let t=this.textureOf(e.key,e.heraldry,i);t&&(f.bindTexture(f.TEXTURE_2D,t),f.uniform3f(p.uTop,e.top[0],e.top[1],e.top[2]),f.uniform3f(p.uRight,e.right[0],e.right[1],e.right[2]),f.uniform3f(p.uOut,e.out[0],e.out[1],e.out[2]),f.uniform1f(p.uPhase,Number(e.phase)||0),f.drawArrays(f.TRIANGLES,0,this.count),this.drawn++)}return f.bindTexture(f.TEXTURE_2D,null),f.bindVertexArray(null),f.enable(f.CULL_FACE),!0}};function T(e){return t(`lands`,e)===`off`&&!r(e)?!1:!!(n(`tamrielLands`,e)??i(`tamrielLands`))&&(r(e)||a(e))}export{w as a,s as i,c as n,l as o,h as r,T as t};