import{l as e}from"./renderTarget-ARA6ixun.js";import{t}from"./glProgram-BzEJvude.js";import{i as n,t as r}from"./sdBrassSky-CMnRktzQ.js";var i=Math.PI/512;function a(e){return e>=0&&e<=7?3:e>=8&&e<=15?1:e>=16&&e<=23?2:0}function o(e){return`NITE${String(a(e)).padStart(2,`0`)}I0.IMG`}function s(e,t){let n=t<32?t:63-t,r=t>=32,i=e.getColor32(0,n),a=e.getColor32(1,n),o=i.width,s=i.height,c=new Uint8ClampedArray(o*2*s*4),l=r?[a,i]:[i,a];for(let e=0;e<2;e++){let t=l[e].colors;for(let n=0;n<s;n++)for(let i=0;i<o;i++){let a=r?o-1-i:i,s=(n*o+a)*4,l=(n*o*2+e*o+i)*4;c[l]=t[s],c[l+1]=t[s+1],c[l+2]=t[s+2],c[l+3]=255}}let u=a.colors,d=[u[0]/255,u[1]/255,u[2]/255],f=(s-1)*o*4,p=[u[f]/255,u[f+1]/255,u[f+2]/255];return{colors:c,width:o*2,height:s,clearColor:d,fillColor:p}}function c(e){let{width:t,height:n,colors:r}=e,i=new Uint8ClampedArray(t*2*n*4);for(let e=0;e<n;e++)for(let n=0;n<t*2;n++){let a=n%t,o=(e*t+(a===t-1?t-2:a))*4,s=(e*t*2+n)*4;i[s]=r[o],i[s+1]=r[o+1],i[s+2]=r[o+2],i[s+3]=255}let a=[r[0]/255,r[1]/255,r[2]/255],o=(n-1)*t*4,s=[r[o]/255,r[o+1]/255,r[o+2]/255];return{colors:i,width:t*2,height:n,clearColor:a,fillColor:s}}function l(){let e=new Uint8ClampedArray(450560),t=[86,116,170],n=[196,205,224];for(let r=0;r<220;r++){let i=r/219,a=n[0]+(t[0]-n[0])*i,o=n[1]+(t[1]-n[1])*i,s=n[2]+(t[2]-n[2])*i;for(let t=0;t<512;t++){let n=(r*512+t)*4;e[n]=a,e[n+1]=o,e[n+2]=s,e[n+3]=255}}return{colors:e,width:512,height:220,clearColor:[n[0]/255,n[1]/255,n[2]/255],fillColor:[t[0]/255,t[1]/255,t[2]/255]}}var u=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vNdc;
void main() {
  vNdc = aPos;
  gl_Position = vec4(aPos, 1.0, 1.0);   // PERF2: AT the far plane, so LEQUAL passes only the cleared depth
}`,d=`#version 300 es
precision highp float;
in vec2 vNdc;
uniform sampler2D uSky;
uniform vec3 uClear;
uniform float uYaw;
uniform float uPitch;
uniform float uTanHalfFov;
uniform float uAspect;
uniform float uVSpan; // elevation covered by the strip, radians
uniform float uFogMix; // 0 = clear sky, 1 = fully fogged (heavy fog)
uniform vec3 uFogColor;
uniform float uDread;  // EVENT1: the live event's grade, 0 = none
uniform float uBrass;  // AUDIT SD III (V8): the brass air's, 0 = none
out vec4 outColor;
${n}
${r}
${e}
void main() {
  // View ray from the fragment, rotated by pitch (about X) then yaw (about Y)
  // to match the scene camera (fwd = (sin yaw * cos pitch, sin pitch,
  // cos yaw * cos pitch)).
  vec3 ray = normalize(vec3(vNdc.x * uTanHalfFov * uAspect, vNdc.y * uTanHalfFov, 1.0));
  float cp = cos(uPitch), sp = sin(uPitch);
  vec3 r1 = vec3(ray.x, ray.y * cp + ray.z * sp, -ray.y * sp + ray.z * cp);
  float cy = cos(uYaw), sy = sin(uYaw);
  vec3 dir = vec3(r1.x * cy + r1.z * sy, r1.y, -r1.x * sy + r1.z * cy);

  float azimuth = atan(dir.x, dir.z); // 0 at +Z, wraps
  float elevation = asin(clamp(dir.y, -1.0, 1.0));
  float u = fract(azimuth / 6.28318530718);
  float v = elevation / uVSpan;
  vec3 color = v > 1.0 ? uClear : texture(uSky, vec2(u, clamp(v, 0.0, 1.0))).rgb;  // uClear = fillColor
  outColor = vec4(brassGrade(dreadGrade(mix(color, uFogColor, uFogMix), uDread), uBrass), 1.0);
  outColor.rgb = hazeSky(outColor.rgb, dir);   // BANTHA1: the jungle's haze toward the horizon - AUDIT BANTHA1 HAZE-8: after the grades, its colour the frame's fog colour, graded once already (shared.js fogColorFor)
}`,f=Object.freeze([Object.freeze([u,d])]),p=class{constructor(e){this.gl=e;let n=t(e,u,d);this.program=n,this.uSky=e.getUniformLocation(n,`uSky`),this.uClear=e.getUniformLocation(n,`uClear`),this.uYaw=e.getUniformLocation(n,`uYaw`),this.uPitch=e.getUniformLocation(n,`uPitch`),this.uTanHalfFov=e.getUniformLocation(n,`uTanHalfFov`),this.uAspect=e.getUniformLocation(n,`uAspect`),this.uVSpan=e.getUniformLocation(n,`uVSpan`),this.uFogMix=e.getUniformLocation(n,`uFogMix`),this.uFogColor=e.getUniformLocation(n,`uFogColor`),this.uDread=e.getUniformLocation(n,`uDread`),this.uBrass=e.getUniformLocation(n,`uBrass`),this.uHazeSky=e.getUniformLocation(n,`uHazeSky`),this.fogMix=0,this.dread=0,this.brass=0,this.hazeSky=new Float32Array(4),this.fogColor=new Float32Array([.5,.5,.5]),this.vao=e.createVertexArray(),e.bindVertexArray(this.vao);let r=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,r),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindVertexArray(null),this.texture=null,this.clearColor=new Float32Array([.53,.7,.92]),this.fillColor=new Float32Array([.53,.7,.92]),this.vSpan=220*i}setPanorama(e){let t=this.gl;this.texture||=t.createTexture(),t.bindTexture(t.TEXTURE_2D,this.texture),t.pixelStorei(t.UNPACK_FLIP_Y_WEBGL,!1),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,e.width,e.height,0,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(e.colors.buffer)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.REPEAT),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),this.clearColor=new Float32Array(e.clearColor),this.fillColor=new Float32Array(e.fillColor??e.clearColor),this.vSpan=e.height*i}draw(e,t,n,r){if(!this.texture)return;let i=this.gl;i.useProgram(this.program),i.depthMask(!1),i.enable(i.DEPTH_TEST),i.depthFunc(i.LEQUAL),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,this.texture),i.uniform1i(this.uSky,0),i.uniform3fv(this.uClear,this.fillColor),i.uniform1f(this.uYaw,e),i.uniform1f(this.uPitch,t),i.uniform1f(this.uTanHalfFov,Math.tan(n/2)),i.uniform1f(this.uAspect,r),i.uniform1f(this.uVSpan,this.vSpan),i.uniform1f(this.uFogMix,this.fogMix),i.uniform1f(this.uDread,this.dread),i.uniform1f(this.uBrass,this.brass),i.uniform4fv(this.uHazeSky,this.hazeSky),i.uniform3fv(this.uFogColor,this.fogColor),i.disable(i.CULL_FACE),i.bindVertexArray(this.vao),i.drawArrays(i.TRIANGLES,0,3),i.bindVertexArray(null),i.enable(i.CULL_FACE),i.depthFunc(i.LESS),i.depthMask(!0),i.activeTexture(i.TEXTURE0)}};export{l as a,s as i,f as n,c as o,p as r,o as s,i as t};