import{t as e}from"./glProgram-BzEJvude.js";import{r as t}from"./uiPrefs-BuY4rgsM.js";import{a as n,t as r}from"./blowShapes-D8l0lq6F.js";import{t as i}from"./labGrass-DlXoDron.js";var a=.25,o=.35,s=.3,c=.06,l=.1,u=`
// edge: metres to the shape's outline (unsigned); fin: 1 inside, 0 outside; s: the fill coordinate (0 its root, 1 its far
// edge); t: how far the fill has reached; nowK: 0..1 through the last stretch; flash: the landing's 1..0; col: its colour
vec4 telegraphStyle(float edge, float fin, float s, float t, float nowK, float flash, vec3 col, float fogK) {
  float aa = min(max(fwidth(edge), 1e-4), ${l.toFixed(4)});
  float core = 1.0 - smoothstep(aa, 2.2 * aa, edge);
  float keyl = (1.0 - fin) * (1.0 - core) * (1.0 - smoothstep(2.2 * aa, 5.0 * aa, edge));
  float glow = (1.0 - fin) * smoothstep(4.0 * aa, 6.0 * aa, edge) * exp(-(edge - 5.0 * aa) / (4.0 * aa + 0.08));   // past the keyline, never over it
  float fs = max(fwidth(s), 1e-4);
  float filled = fin * (1.0 - smoothstep(t - fs, t + fs, s));
  vec3 lineCol = mix(col, vec3(1.0, 0.95, 0.85), 0.45 * nowK);
  vec3 rgb = col * (fin * 0.10 + filled * (0.22 + 0.40 * t * t + 0.25 * nowK)) + lineCol * (core * (0.9 + 0.6 * nowK) + glow * 0.2);
  float a = fin * (0.20 + 0.20 * filled) + keyl * 0.55 + core * 0.6;
  if (flash > 0.0) {
    vec3 hot = mix(col, vec3(1.0, 0.96, 0.88), 0.6);
    rgb = hot * fin * (0.25 + 1.1 * flash) + lineCol * core;
    a = fin * (0.35 + 0.35 * flash) + core * 0.6;
  }
  return vec4(rgb * fogK, clamp(a, 0.0, 1.0) * fogK);
}
// TELL3: the iron mark over the style's colour - p the fragment's place in the shape's own frame (across, along)
vec4 telegraphIron(vec4 o, float edge, float fin, vec2 p, vec3 col, float fogK) {
  float aa = min(max(fwidth(edge), 1e-4), ${l.toFixed(4)});
  float inner = fin * (1.0 - smoothstep(aa, 2.2 * aa, abs(edge - ${a.toFixed(3)})));
  float u = (p.x + p.y) / ${o.toFixed(3)};
  float fu = max(fwidth(u), 1e-4);
  float hatch = fin * (1.0 - smoothstep(0.12, 0.12 + fu, abs(fract(u) - 0.5))) * step(${a.toFixed(3)} + 2.2 * aa, edge);
  vec3 rgb = col * (inner * 0.9 + hatch * 0.35);
  return vec4(o.rgb + rgb * fogK, clamp(o.a + (inner * 0.55 + hatch * 0.18) * fogK, 0.0, 1.0));
}
// TELL9: telegraph contrast over the style (and iron's) - the line widened to twice its width, a white keyline outside
// it, and a poise mark's fill dotted (iron 1 keeps its hatch alone); AUDIT TELL U2: a dark band between the two
vec4 telegraphContrast(vec4 o, float edge, float fin, vec2 p, float iron, vec3 col, float fogK) {
  float aa = min(max(fwidth(edge), 1e-4), ${.0625.toFixed(4)});
  float thick = (1.0 - smoothstep(2.2 * aa, 4.4 * aa, edge)) * smoothstep(aa, 2.2 * aa, edge);
  float kd = (1.0 - fin) * smoothstep(4.0 * aa, 4.4 * aa, edge) * (1.0 - smoothstep(5.0 * aa, 5.4 * aa, edge));
  float kw = (1.0 - fin) * smoothstep(5.0 * aa, 5.4 * aa, edge) * (1.0 - smoothstep(7.0 * aa, 7.5 * aa, edge));
  vec2 q = (fract(p / ${s.toFixed(3)} + 0.5) - 0.5) * ${s.toFixed(3)};
  float fq = max(fwidth(length(q)), 1e-4);
  float dots = (1.0 - iron) * fin * (1.0 - smoothstep(${c.toFixed(3)}, ${c.toFixed(3)} + fq, length(q))) * step(0.1 + 4.4 * aa, edge);
  vec3 rgb = col * (thick * 0.9 + dots * 0.55) + vec3(1.0) * kw * 0.85;
  return vec4(o.rgb * (1.0 - kd * 0.7 * fogK) + rgb * fogK, clamp(o.a + (thick * 0.6 + kd * 0.6 + kw * 0.6 + dots * 0.3) * fogK, 0.0, 1.0));
}`,d=()=>t(`telegraphContrast`)===!0,f=Object.freeze({lunge:0,sweep:1,slam:2,ring:3,charge:0,leap:2,aimed:0,pyre:2}),p=Object.freeze({lunge:r.lunge.len,sweep:r.sweep.r,slam:r.slam.ahead+r.slam.r,ring:r.ring.rOut,charge:r.charge.len,leap:r.leap.range+r.leap.r,aimed:0,pyre:r.pyre.range+r.pyre.r}),m=(e,t=null)=>(Number.isFinite(t)&&(e===`leap`||e===`aimed`||e===`pyre`)?t+(e===`leap`?r.leap.r:e===`pyre`?r.pyre.r:0):p[e]??h)+.6,h=Math.max(...Object.values(p))+.3;function g(e){return e.kind===`lunge`||e.kind===`charge`?[e.len??0,e.halfW??0,0,0]:e.kind===`aimed`?[e.ahead??0,e.halfW??0,0,0]:[e.r??0,e.ahead??0,0,0]}var _=e=>(e.kind===`lunge`||e.kind===`charge`?(e.len??0)+(e.halfW??0):e.kind===`aimed`?(e.ahead??0)+(e.halfW??0):(e.ahead??0)+(e.r??0))+.6,v=.06,y=(e=0)=>v+(e>0?e:0),b=`#version 300 es
layout(location = 0) in vec2 aCorner;
uniform mat4 uVP;
uniform vec3 uOrigin;
uniform float uYaw;
uniform float uHalf;
uniform float uLift;
uniform vec2 uSlope;   // AUDIT TACT D8: the ground's rise per metre (across, along) - the quad lies on the slope it marks
out vec2 vLocal;   // (across, along) in the blow's frame
out vec3 vWorld;   // AUDIT TACT D9: where the fog measures from
void main() {
  vec2 f = vec2(sin(uYaw), cos(uYaw));
  vec2 w = vec2(-f.y, f.x);   // across, as inBlow reads it: (-fz, fx)
  vLocal = aCorner * uHalf;
  vec2 xz = uOrigin.xz + w * vLocal.x + f * vLocal.y;
  vWorld = vec3(xz.x, uOrigin.y + uLift + dot(uSlope, vLocal), xz.y);
  gl_Position = uVP * vec4(vWorld, 1.0);
}`,x=`#version 300 es
precision highp float;
in vec2 vLocal;
uniform int uKind;
uniform float uT;
uniform float uFlash;
uniform vec3 uColor;
uniform vec4 uP;   // lunge (TELL6: and the charge): len, halfW / sweep: r, halfArc / slam (and the leap): r, ahead / TELL6 ring: rIn, rOut
uniform float uNow;   // TELL2: 0..1 through the last stretch before the landing
uniform float uNearFloor;   // TELL2: the fog's floor for a mark near the player (0 none)
uniform float uIron;   // TELL3: 1 an iron blow - its second rim and its hatch
uniform float uCut;   // TELL5: a cut feint's fade, 1..0 (0 none) - it goes out dashed
uniform float uShatter;   // AUDIT TELL (3.2): a broken wind-up's shatter, 1..0 (0 none) - white and cracked, going out
uniform float uContrast;   // TELL9: 1 the player's telegraph contrast - the bolder line, the white keyline, the dots
in vec3 vWorld;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
out vec4 oColor;
${i}
${u}
void main() {
  float across = vLocal.x, along = vLocal.y;
  bool inside = false;
  float edge = 0.0;   // the fill coordinate: 0 at its root, 1 at its far edge
  float dist = 0.0;   // TELL2: metres to the outline, unsigned (the line's, the keyline's and the glow's)
  if (uKind == 0) {
    inside = along >= -0.3 && along <= uP.x && abs(across) <= uP.y;
    edge = max(0.0, (along + 0.3) / (uP.x + 0.3));
    vec2 q = abs(vec2(across, along - (uP.x - 0.3) * 0.5)) - vec2(uP.y, (uP.x + 0.3) * 0.5);
    dist = abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0));
  } else if (uKind == 1) {
    float d = length(vec2(across, along));
    float ang = d < 1e-9 ? 0.0 : acos(clamp(along / d, -1.0, 1.0));
    inside = d <= uP.x && (d < 0.5 || ang <= uP.y);
    edge = d / uP.x;
    // AUDIT TELL U8: the disc at its feet is the shape's too (ai/foeBlows.js inBlow) and wears the outline - behind the
    // arc its rim is the edge, and outside both the nearer of the two is
    dist = inside ? (d < 0.5 && ang > uP.y ? 0.5 - d : min(uP.x - d, d >= 0.5 ? (uP.y - ang) * d : 1e3)) : min(max(d - uP.x, (ang - uP.y) * d), d - 0.5);
  } else if (uKind == 2) {
    float d = length(vec2(across, along - uP.y));
    inside = d <= uP.x;
    edge = d / uP.x;
    dist = abs(uP.x - d);
  } else {   // TELL6: the ring - safe at its feet
    float d = length(vec2(across, along));
    inside = d >= uP.x && d <= uP.y;
    edge = max(0.0, (d - uP.x) / (uP.y - uP.x));
    dist = inside ? min(d - uP.x, uP.y - d) : (d < uP.x ? uP.x - d : d - uP.y);
  }
  // TELL2: the line, the keyline and the glow reach a little past the outline; nothing else outside it is drawn - AUDIT
  // TELL U10: drawn as nothing (below), never dropped ahead of the style's derivatives, which a 2x2 block shares
  bool beyond = !inside && dist > 0.5;
  // AUDIT TACT D9: fogged as the ground it lies on - never a glow through the murk; TELL2: never lost a step away
  float fogK = max(fogFactorAt(vWorld), uNearFloor);
  oColor = telegraphStyle(dist, inside ? 1.0 : 0.0, edge, uT, uNow, uFlash, uColor, fogK);
  if (uIron > 0.5) oColor = telegraphIron(oColor, dist, inside ? 1.0 : 0.0, vec2(across, along), uColor, fogK);   // TELL3
  if (uContrast > 0.5) oColor = telegraphContrast(oColor, dist, inside ? 1.0 : 0.0, vec2(across, along), uIron, uColor, fogK);   // TELL9
  if (uShatter > 0.0) {   // AUDIT TELL (3.2): the mark white and whole-filled, broken into shards along two crossing cracks
    float cr = min(abs(fract(across * 1.9 + along * 0.7) - 0.5), abs(fract(along * 1.3 - across * 0.6) - 0.5));
    float shard = inside ? smoothstep(0.04, 0.09, cr) : 1.0;
    oColor = telegraphStyle(dist, inside ? 1.0 : 0.0, edge, 1.0, 0.0, 0.0, vec3(1.0), fogK) * (uShatter * shard);
  }
  if (uCut > 0.0) oColor *= uCut * step(0.5, fract((across + along) * 2.5));   // TELL5: a feint cut - dashed, fading
  if (beyond) oColor = vec4(0.0);   // AUDIT TELL U10: premultiplied nothing - the blend leaves the floor as it was
}`,S=new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),C=new Float32Array([0,1]),w=new Float32Array([0,0,0]),T=new Float32Array([0,0,0,0]),E=new Float32Array(8),D=Object.freeze([[b,x]]),O=class{constructor(t){this.gl=t,this.program=e(t,...D[0],`foeTelegraph`),this.u={};for(let e of[`uVP`,`uOrigin`,`uYaw`,`uHalf`,`uLift`,`uKind`,`uT`,`uFlash`,`uColor`,`uP`,`uSlope`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`,`uFocus`,`uJungleHaze`,`uNow`,`uNearFloor`,`uIron`,`uCut`,`uContrast`,`uShatter`])this.u[e]=t.getUniformLocation(this.program,e);this.vao=t.createVertexArray(),t.bindVertexArray(this.vao),this.vbo=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.vbo),t.bufferData(t.ARRAY_BUFFER,S,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,8,0),t.bindVertexArray(null),this._vp=new Float32Array(16),this.drawn=0}draw(e,t,n,i=null,{contrast:a=d(),snowRise:o=0}={}){if(this.drawn=0,!e?.length||!t||!n)return 0;let s=this.gl,c=this.u;A(this._vp,t,n),s.useProgram(this.program),s.uniformMatrix4fv(c.uVP,!1,this._vp),s.uniform1f(c.uLift,y(o)),s.uniform1f(c.uContrast,+!!a),s.uniform1i(c.uFogMode,i?i.mode:0),s.uniform1f(c.uFogDensity,i?.density??0),s.uniform2fv(c.uFogRange,i?.range??C),s.uniform3fv(c.uCamPos,i?.camPos??w),c.uJungleHaze&&s.uniform4fv(c.uJungleHaze,i?.haze??E),c.uFocus&&s.uniform4fv(c.uFocus,i?.focus??T),s.bindVertexArray(this.vao),s.enable(s.BLEND),s.blendFunc(s.ONE,s.ONE_MINUS_SRC_ALPHA),s.depthMask(!1),s.disable(s.CULL_FACE),s.enable(s.POLYGON_OFFSET_FILL),s.polygonOffset(-2,-4);for(let{blow:t,phase:n,nearFloor:i=0}of e){s.uniform3f(c.uOrigin,t.origin[0],t.origin[1],t.origin[2]),s.uniform1f(c.uYaw,t.yaw),s.uniform2f(c.uSlope,t.slope?.[0]??0,t.slope?.[1]??0),s.uniform1i(c.uKind,f[t.kind]??0),s.uniform1f(c.uHalf,m(t.kind,t.ahead));let e=r[t.kind];t.kind===`lunge`||t.kind===`charge`?s.uniform4f(c.uP,e.len,e.halfW,0,0):t.kind===`sweep`?s.uniform4f(c.uP,e.r,e.halfArc,0,0):t.kind===`ring`?s.uniform4f(c.uP,e.rIn,e.rOut,0,0):t.kind===`leap`||t.kind===`pyre`?s.uniform4f(c.uP,e.r,t.ahead??0,0,0):t.kind===`aimed`?s.uniform4f(c.uP,t.ahead??0,e.halfW,0,0):s.uniform4f(c.uP,e.r,e.ahead,0,0),t.technique&&(s.uniform1f(c.uHalf,_(t)),s.uniform4f(c.uP,...g(t))),s.uniform1f(c.uT,n.t),s.uniform1f(c.uFlash,n.flash),s.uniform1f(c.uNow,n.flash>0?0:k(t,n)),s.uniform1f(c.uNearFloor,i>0?i:0),s.uniform1f(c.uIron,+(t.guard===`iron`)),s.uniform1f(c.uCut,n.cut>0?n.cut:0),s.uniform1f(c.uShatter,n.shatter>0?n.shatter:0);let a=t.color??[1,.42,.12];s.uniform3f(c.uColor,a[0],a[1],a[2]),s.drawArrays(s.TRIANGLES,0,6),this.drawn++}return s.disable(s.POLYGON_OFFSET_FILL),s.polygonOffset(0,0),s.bindVertexArray(null),s.enable(s.CULL_FACE),s.depthMask(!0),s.disable(s.BLEND),this.drawn}};function k(e,t){let r=(e.land-e.start)*(1-t.t);return Math.max(0,Math.min(1,1-r/n))}function A(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}export{D as FOE_TELEGRAPH_PROGRAMS,O as FoeTelegraphPass};