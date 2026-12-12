import{i as e,l as t,r as n,s as r,t as i}from"./puddleMask-DvZAxHf7.js";import"./uiPrefs-BviwCNfm.js";import"./uiSkin-Cms_TqJP.js";import{n as a,r as o,t as s}from"./hitFlash-rQ5H3tTn.js";import{r as c}from"./mat4-BmwnXo-d.js";const l=Object.freeze([`pool`,`spatter`,`streak`,`drip`,`print`]),u=Object.freeze([.47,.04,.032]);Object.freeze([.3,.13,.09,1]);function d(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}const f=(e,t,n)=>{let r=Math.max(0,Math.min(1,(n-e)/(t-e)));return r*r*(3-2*r)};function p(e,t=12,n=.2){let r=Array.from({length:t},()=>(e()*2-1)*n);return e=>{let n=(e/(Math.PI*2)%1+1)%1*t,i=Math.floor(n),a=n-i;return r[i%t]*(1-a)+r[(i+1)%t]*a}}function m(e){let t=/* @__PURE__ */ new Float32Array(4096);for(let n=0;n<t.length;n++)t[n]=e()*2-1;let n=(e,n)=>{let r=Math.floor(e),i=Math.floor(n),a=e-r,o=n-i,s=a*a*(3-2*a),c=o*o*(3-2*o),l=r&63,u=r+1&63,d=(i&63)*64,f=(i+1&63)*64,p=t[d+l]+(t[d+u]-t[d+l])*s;return p+(t[f+l]+(t[f+u]-t[f+l])*s-p)*c};return{n,fbm:(e,t,r=3)=>{let i=0,a=1,o=0,s=1;for(let c=0;c<r;c++)i+=n(e*s+c*17.3,t*s-c*9.1)*a,o+=a,a*=.5,s*=2.03;return i/o}}}function h(e,t,n){let r=Math.max(0,Math.min(1,.5+.5*(t-e)/n));return t+(e-t)*r-n*r*(1-r)}function g(e,t,n,r,i,a,o,s){let c=a-n,l=o-r,u=c*c+l*l,d=u>0?Math.max(0,Math.min(1,((e-n)*c+(t-r)*l)/u)):0;return v(e-(n+c*d),t-(r+l*d))-(i+(s-i)*d)}const _=Math.PI*2,v=(e,t)=>Math.sqrt(e*e+t*t),y=(e,t)=>Math.sqrt(-2*Math.log(Math.max(1e-6,1-e)))*Math.cos(_*t),ee=Object.freeze({pool:.42,spatter:.2,streak:.19}),te={a:0,depth:0},ne=(e,t,n)=>(te.a=e>=n?0:1-f(-n,n,e),te.depth=e>=0?0:Math.min(1,-e/t)**.8,te);function re(e,t,n){let r={wx:0,wy:0,edge:0};return(i,a)=>{let o=i+.09*e.fbm(i*2.1+t,a*2.1+n,2),s=a+.09*e.fbm(i*2.1+n+31.7,a*2.1+t-12.4,2);return r.wx=o,r.wy=s,r.edge=.07*e.fbm(o*4.3+t,s*4.3+n,3),r}}const ie=e=>({...e,cx:(e.ax+e.bx)/2,cy:(e.ay+e.by)/2,br:v(e.bx-e.ax,e.by-e.ay)/2+Math.max(e.ra,e.rb)}),ae=(e,t,n,r,i)=>v(t-r.cx,n-r.cy)-r.br>e+i?e:h(e,g(t,n,r.ax,r.ay,r.ra,r.bx,r.by,r.rb),i),oe=.2,b=(e,t)=>Math.max(-.86+t,Math.min(.86-t,e));function se(e,t){let n=re(t,e()*64,e()*64),r={x:(e()-.5)*.12,y:(e()-.5)*.12,r:.38+e()*.1},i=Array.from({length:2+Math.floor(e()*4)},()=>{let t=e()*_,n=.22+e()*.22,i=.14+e()*.15;return{x:b(r.x+Math.cos(t)*n,i),y:b(r.y+Math.sin(t)*n,i),r:i}}),a=Array.from({length:Math.floor(e()*3)},()=>{let t=e()*_,n=r.r*.7,i=r.r+.18+e()*.2;return ie({ax:r.x+Math.cos(t)*n,ay:r.y+Math.sin(t)*n,ra:.07+e()*.04,bx:b(r.x+Math.cos(t)*i,.03),by:b(r.y+Math.sin(t)*i,.03),rb:.015+e()*.02})}),o=e()*_,s=Array.from({length:3+Math.floor(e()*8)},()=>{let t=o+y(e(),e())*.9,n=.6+e()*.26,r=.015+e()**2*.05;return{x:b(Math.cos(t)*n,r),y:b(Math.sin(t)*n,r),r}}),c=(e,t)=>{let n=v(e-r.x,t-r.y)-r.r;for(let r of i)n=h(n,v(e-r.x,t-r.y)-r.r,.12);for(let r of a)n=ae(n,e,t,r,.06);return n};return(e,t)=>{let r=c(e,t);if(r<oe){let{wx:i,wy:a,edge:o}=n(e,t);r=c(i,a)+o}for(let n of s)r=Math.min(r,v(e-n.x,t-n.y)-n.r);return ne(r,ee.pool,.024)}}function ce(e,t){let n=re(t,e()*64,e()*64),r={x:(e()-.5)*.1,y:(e()-.5)*.1,r:.2+e()*.08},i=Array.from({length:1+Math.floor(e()*3)},()=>{let t=e()*_,n=r.r*(.5+e()*.6),i=r.r*(.4+e()*.4);return{x:r.x+Math.cos(t)*n,y:r.y+Math.sin(t)*n,r:i}}),a=[e()*_];e()<.45&&a.push(a[0]+(e()<.5?-1:1)*(1.2+e()*1.6));let o=()=>a[Math.floor(e()*a.length)%a.length],s=Array.from({length:3+Math.floor(e()*7)},()=>{let t=o()+y(e(),e())*.5,n=r.r+.18+e()**.7*.45,i=b(r.x+Math.cos(t)*n,.05),a=b(r.y+Math.sin(t)*n,.05),s=.025+e()*.045,c=e()<.4?.03+e()*.06:0;return ie({ax:r.x+Math.cos(t)*r.r*.5,ay:r.y+Math.sin(t)*r.r*.5,ra:.05+e()*.04,bx:i,by:a,rb:.008+e()*.012,beadX:b(i+Math.cos(t)*(s+c),s),beadY:b(a+Math.sin(t)*(s+c),s),bead:s})}),c=Array.from({length:18+Math.floor(e()*40)},()=>{let t=e()<.8?o()+y(e(),e())*.7:e()*_,n=r.r+.1+e()**.6*.6,i=.009+e()**2.5*.03;return{x:b(r.x+Math.cos(t)*n,i),y:b(r.y+Math.sin(t)*n,i),r:i}}),l=(e,t)=>{let n=v(e-r.x,t-r.y)-r.r;for(let r of i)n=h(n,v(e-r.x,t-r.y)-r.r,.08);for(let r of s)n=ae(n,e,t,r,.05);return n};return(e,t)=>{let r=l(e,t);if(r<oe){let{wx:i,wy:a,edge:o}=n(e,t);r=l(i,a)+o*.7}for(let n of s)r=Math.min(r,v(e-n.beadX,t-n.beadY)-n.bead);for(let n of c){let i=e-n.x,a=t-n.y;i*i+a*a<.01&&(r=Math.min(r,v(i,a)-n.r))}return ne(r,ee.spatter,.022)}}function le(e,t){let n=re(t,e()*64,e()*64),r=-.55+(e()-.5)*.08,i=.2+e()*.07,a=.5+e()*.3,o=(e()-.5)*.3,s=e=>o*e*e,c=Array.from({length:5},(e,t)=>{let n=t/5,o=(t+1)/5,c=r+(a-r)*n,l=r+(a-r)*o;return ie({ax:c,ay:s(n),ra:i*.8*(1-n*.9),bx:l,by:s(o),rb:i*.8*(1-o*.9)})}),l=Array.from({length:1+Math.floor(e()*4)},(t,n)=>{let i=1.08+n*(.07+e()*.06),o=Math.max(.01,.035*(1-n*.2)*(.6+e()*.6));return{x:b(r+(a-r)*i,o),y:b(s(Math.min(1.4,i))+(e()-.5)*.04,o),r:o}}),u=Array.from({length:2+Math.floor(e()*5)},()=>{let t=Math.PI+y(e(),e())*.8,n=i+.03+e()*.12,a=.012+e()*.025;return{x:b(r+Math.cos(t)*n,a),y:b(Math.sin(t)*n,a),r:a}}),d=(e,t)=>{let n=v((e-r)*.95,t*1.08)-i;for(let r of c)n=ae(n,e,t,r,.06);return n};return(e,t)=>{let r=d(e,t);if(r<oe){let{wx:i,wy:a,edge:o}=n(e,t);r=d(i,a)+o*.6}for(let n of l)r=Math.min(r,v(e-n.x,t-n.y)-n.r);for(let n of u)r=Math.min(r,v(e-n.x,t-n.y)-n.r);return ne(r,ee.streak,.022)}}function ue(e,t,n){if(e===`pool`)return se(t,n);if(e===`spatter`)return ce(t,n);if(e===`streak`)return le(t,n);if(e===`print`){let e=p(t,10,.12),n=.32+t()*.12,r=-.5-t()*.08;return(t,i)=>{let a=Math.atan2(i,t),o=1-f(.2,.28,v((t-r)*1.1,i*1.35)*(1+e(a))),s=1-f(.3,.38,v((t-n)*.75,i*1.15)*(1+e(a+1))),c=t>r&&t<n?1-f(.16,.22,Math.abs(i)*(1+.6*Math.abs((t-(r+n)/2)/((n-r)/2)))):0;return{a:Math.max(o,s,c),depth:1-f(r,n,t)}}}let r=p(t,6,.25),i=(t()*2-1)*.12,a=.22+t()*.14,o=t()>.32,s=o?-.9+t()*.75:.5,c=(t()*2-1)*.22,l=.06+t()*.06,u=o&&t()<.35,d=(t()*2-1)*.16,m=s*(.35+t()*.3),h=l*(.4+t()*.25),g=(e,t,n,i,a,o)=>{if(!(t<.5&&t>i))return{a:0,along:-1};let s=(.5-t)/(.5-i),l=n+c*s*s,u=a*(1-.6*s)*(1+(o?r(s*Math.PI*2):0))+.015;return{a:1-f(u-.03,u+.02,Math.abs(e-l)),along:s}},_=i+c;return(e,t)=>{let n=v((e-i)*1.2,(t-.5)*.9),r=v(e-_,t-s),c=1-f(a,a+.1,n),p=g(e,t,i,s,l,!0),y=u?g(e,t,i+d,m,h,!1):{a:0,along:-1},ee=o?1-f(.06,.11,r):0,te=Math.max(c,p.a,y.a,ee),ne=1-f(a*.2,a+.02,n),re=o?(1-f(.02,.1,r))*.45:0,ie=p.a>0?1-p.along:y.a>0?(1-y.along)*.85:0;return{a:te,depth:Math.max(0,Math.min(1,Math.max(ne,re,ie)))}}}const de=Object.freeze({a:0,depth:0});function fe({size:e=1024,cells:t=8,seed:n=24301,rng:r=null}={}){let i=r??d(n),a=m(i),o=e/t,s=l.length,c=o*s,u=new Uint8ClampedArray(e*c*4),f=[],p={colors:u,width:e,height:c,cells:f},h=0,g=s*t;function _(){if(h>=g)return!0;let n=Math.floor(h/t),r=h%t;h++;let s=l[n];{let t=ue(s,i,a),l=i()*64,d=i()*64,p=r*o,m=n*o;for(let n=0;n<o;n++)for(let r=0;r<o;r++){let i=r<2||n<2||r>=o-2||n>=o-2,s=(r+.5)/o*2-1,c=(n+.5)/o*2-1,{a:f,depth:h}=i?de:t(s,c),g=i||!(f>0)?1:1+.1*a.fbm(s*7+l,c*7+d,2)+.05*a.n(s*23+d,c*23+l),_=((m+n)*e+(p+r))*4,v=Math.max(0,Math.min(1,h*g)),y=Math.round(255*(1-x*v));u[_]=y,u[_+1]=y,u[_+2]=y,u[_+3]=Math.round(255*Math.max(0,Math.min(1,f)))}f.push({kind:s,u0:(p+1)/e,v0:(m+1)/c,u1:(p+o-1)/e,v1:(m+o-1)/c})}return h>=g}return{step:_,atlas:p,done:()=>h>=g}}let pe=null,me=null;function he(){if(pe)return pe;for(me??=fe();!me.step(););return pe=me.atlas,me=null,pe}function ge(e,t,n=Math.random){let r=e.cells.filter(e=>e.kind===t);if(!r.length)return e.cells[0]??null;let i=r[Math.min(r.length-1,Math.floor(n()*r.length))];return n()<.5?{...i,u0:i.u1,u1:i.u0}:i}const _e=Object.freeze([.5,.95,.95]),ve=Object.freeze(_e.map(e=>e/2.2)),x=.18,S=`
uniform sampler2D uCloudShadowMap;
uniform vec4 uCloudShadowRect;   // VC4: the square's corner x, z; 1 / its side; the amount (0 = no shadow, the classic skin and every interior)
uniform vec2 uCloudShadowFar;    // OW-HORIZON: x the transmittance past the square, y 1 when told ((0, 0): full sun past it, as before)
// the transmittance of the cloud slab along the sun's ray from this
// ground point, read off the map the same field the sky is drawn from
// writes (render/volumetricClouds.js); outside the square the far law
// (OW-HORIZON), no shadow in a program never told it
float cloudShadowAt(vec3 wp) {
  if (uCloudShadowRect.w <= 0.0) return 1.0;
  vec2 uv = (wp.xz - uCloudShadowRect.xy) * uCloudShadowRect.z;
  bool told = uCloudShadowFar.y > 0.5;
  float far = told ? uCloudShadowFar.x : 1.0;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return far;
  float t = 1.0 - (1.0 - texture(uCloudShadowMap, uv).r) * uCloudShadowRect.w;
  if (!told) return t;
  vec2 e = abs(uv - 0.5) * 2.0;
  return mix(t, far, smoothstep(${.8.toFixed(2)}, 1.0, max(e.x, e.y)));
}
// SKY-CAP: the transmittance at the texel NEAREST ground point g (x, z) the map knows - past the square, its edge. Clamped
// in the map's own UV, never in world metres: the square's far side in metres (corner + 1 / z, in fp32) carried back
// into UV lands a hair past 1.0 for some squares, where cloudShadowAt answers "outside: full sun"
float cloudShadowNearest(vec2 g) {
  if (uCloudShadowRect.w <= 0.0) return 1.0;
  vec2 uv = clamp((g - uCloudShadowRect.xy) * uCloudShadowRect.z, 0.0, 1.0);
  return 1.0 - (1.0 - texture(uCloudShadowMap, uv).r) * uCloudShadowRect.w;
}
`,ye=`${S}
uniform float uCloudFar;   // the far transmittance the host's uSunScale already carries; 1 with no map
float ringSun() { return uSunScale * cloudShadowAt(vWorld) / max(uCloudFar, 0.05); }`,be=`
// Bayer 4x4, the ordered dither a 256-colour gradient used.
// LA-COST4 (2026-09-27, Mac: "performance improvements"): THE MATRIX BY ITS BITS, NOT BY A TABLE. This built a
// sixteen-float local array in every fragment that dithers - the lane's five programs, the resolve, the AO's
// rotation, the glow's jitter, the skies' band - to read one element of it. A 4x4 Bayer matrix IS a bit interleave:
// with z = x ^ y its value's four bits, high to low, are z's low bit, y's low bit, z's high bit, y's high bit. The same
// sixteen numbers the table held (0 8 2 10 / 12 4 14 6 / 3 11 1 9 / 15 7 13 5), which test/render/la_cost.test.js checks cell
// by cell by running this very text.
float bayer4(vec2 p) {
  int x = int(mod(p.x, 4.0)), y = int(mod(p.y, 4.0));
  int z = x ^ y;
  return float(((z & 1) << 3) | ((y & 1) << 2) | (z & 2) | ((y >> 1) & 1)) / 16.0;
}
`,xe=`
uniform float uDissolveCut;
void dissolveCut() {
  if (uDissolveCut > 0.0 && bayer4(gl_FragCoord.xy) + 0.03125 >= 1.0 - uDissolveCut) discard;
}
`,Se=.46875,Ce=`
in vec3 vShade;   // LPT1 (render/lowPolyTreesGlsl.js)
in float vAlpha;
in float vFade;
`,C=Object.freeze({core:.11,rim:.06,near:2,ease:10,above:3,rise:12,risen:30,keep:.25}),w=e=>e.toFixed(4),we=`  vec4 lptTexel = tex;   // LPT1: a tree's texel, kept from the flats' margin clear (render/lowPolyTreesGlsl.js)
`,Te=`
  // LPT1: a low-poly tree's own texel, its light and colour, its cut, and the crossfade with its far picture
  // (render/lowPolyTreesGlsl.js)
  if (vFade > 1.5) tex = lptTexel;
  tex.rgb *= vShade;
  tex.a = vAlpha > 0.0 ? tex.a * vAlpha : 1.0;
  if (vFade < 1.0 ? bayer4(gl_FragCoord.xy) + 0.03125 >= vFade : (vFade > 1.5 && vFade < 3.0 && bayer4(gl_FragCoord.xy) + 0.03125 < 3.0 - vFade)) discard;
  // CANOPY-SEE: a 3D tree between the travel view's eye and its traveller, seen through (TREE_SEE). The cut takes the
  // threshold's low end, as the handover's does, so a tree in both keeps the lesser of the two shares.
  if (vFade > 1.5 && uFocus.w > 0.5) {
    vec3 seeAx = uFocus.xyz - uCamPos, seeR = vBBWorld - uCamPos;
    float seeD = max(length(seeAx), 1e-3), seeAlong = dot(seeR, seeAx) / seeD;
    float seeOff = length(seeR - seeAx * (seeAlong / seeD));
    float seeOpen = step(0.0, seeAlong) * (1.0 - smoothstep(${w(C.core)}, ${w(C.core+C.rim)}, atan(seeOff, max(seeAlong, 1e-3))))
      * (1.0 - smoothstep(seeD - ${w(C.near+C.ease)}, seeD - ${w(C.near)}, seeAlong))
      * smoothstep(uFocus.y, uFocus.y + ${w(C.above)}, vBBWorld.y) * smoothstep(${w(C.rise)}, ${w(C.risen)}, seeD);
    if (bayer4(gl_FragCoord.xy) + 0.03125 < ${w(1-C.keep)} * seeOpen) discard;
  }
`,Ee=`
uniform vec4 uJungleHaze[2];   // BANTHA1: [0] the floor's extinction (1/m), the floor's height, 1 / the falloff (1/m), the clear start (m) | [1].x on
float hazeMean(float a, float b) {   // the mean density over a ray from height a to b (in falloffs over the floor), the floor's 1
  float lo = min(a, b), hi = max(a, b);
  if (hi <= 0.0) return 1.0;
  float span = hi - lo;
  if (span < 1e-4) return exp(-max(lo, 0.0));
  float lo0 = max(lo, 0.0);
  return ((lo0 - lo) + (exp(-lo0) - exp(-hi))) / span;
}
float hazeAt(vec3 worldPos, vec3 origin) {
  if (uJungleHaze[1].x < 0.5) return 1.0;
  float run = length(worldPos - origin) - uJungleHaze[0].w;
  if (run <= 0.0) return 1.0;
  float k = uJungleHaze[0].z;
  return exp(-uJungleHaze[0].x * run * hazeMean((origin.y - uJungleHaze[0].y) * k, (worldPos.y - uJungleHaze[0].y) * k));
}`,De=`${Ee}
uniform vec3 uHazeEye;
float ringHaze(float m) { return 1.0 - (1.0 - m) * hazeAt(vWorld, uHazeEye); }`,Oe=`
float waterCausticAt(vec2 p, float t, vec2 wind) {
  vec2 drift = wind * (t * 0.35);
  vec2 a = p * 1.15 + drift;
  vec2 b = mat2(0.8, -0.6, 0.6, 0.8) * (p * 1.65 - drift * 0.7);
  float w1 = sin(a.x + sin(a.y * 1.3 + t * 1.7)) * cos(a.y + cos(a.x * 1.1 - t * 1.4));
  float w2 = sin(b.x + cos(b.y * 1.4 - t * 2.1)) * cos(b.y + sin(b.x * 1.2 + t * 1.8));
  float r = clamp(1.0 - abs(w1 + w2) * 0.5, 0.0, 1.0);
  float r2 = r * r;
  return r2 * r2 * r2;
}`,T=`uniform vec4 uFocus;
vec3 focusOrigin() { return uFocus.w > 0.5 ? uFocus.xyz : uCamPos; }
${Ee}
uniform vec4 uHeightFog;     // STAGE1: x baseY, y falloff, z density (0 = off), w maxOpacity
uniform vec4 uSunFogDir;     // STAGE1: xyz unit dir toward sun, w glow strength (0 = off)
uniform vec3 uSunFogColor;   // STAGE1: display-space warm sun scatter colour
uniform float uCausticTime;  // STAGE1: underwater caustics clock (0 = off)
float weatherFogAt(vec3 worldPos) {
  if (uFogMode == 0) return 1.0;
  float d = length(worldPos - focusOrigin());   // TV1: the traveller's eye under the travel view, the camera otherwise
  if (uFogMode == 1) {
    return clamp((uFogRange.y - d) / max(uFogRange.y - uFogRange.x, 1e-4), 0.0, 1.0);
  }
  if (uFogMode == 3) { float f = uFogDensity * d; return exp(-f * f); }   // DS1: FogMode.ExponentialSquared
  return exp(-uFogDensity * d);
}
float heightFogFactorAt(vec3 worldPos) {
  if (uHeightFog.z <= 0.0 || uFogMode == 0) return 1.0;
  vec3 o = focusOrigin();
  float dist = length(worldPos - o);
  if (dist <= 1.0) return 1.0;
  float k = uHeightFog.y;
  float y0 = clamp(o.y - uHeightFog.x, -10.0, 200.0);
  float y1 = clamp(worldPos.y - uHeightFog.x, -10.0, 200.0);
  float dy = y1 - y0;
  float avg = abs(dy) < 1e-3 ? exp(-k * y0) : (exp(-k * y0) - exp(-k * y1)) / (k * dy);
  float f = exp(-uHeightFog.z * dist * max(avg, 0.0));
  return mix(1.0 - uHeightFog.w, 1.0, f);
}
vec3 atmoFogDelta(vec3 worldPos, vec3 fogColor) {
  if (uSunFogDir.w <= 0.0) return vec3(0.0);
  vec3 r = worldPos - focusOrigin();
  float rl = length(r);
  if (rl < 1e-4) return vec3(0.0);
  float s = max(dot(r / rl, uSunFogDir.xyz), 0.0);
  float s2 = s * s; float s4 = s2 * s2;
  return (uSunFogColor - fogColor) * (s4 * s4 * uSunFogDir.w);
}
float fogFactorAt(vec3 worldPos) {
  vec3 o = focusOrigin();
  float d = length(worldPos - o);
  float wf = 1.0;
  if (uFogMode == 1) wf = clamp((uFogRange.y - d) / max(uFogRange.y - uFogRange.x, 1e-4), 0.0, 1.0);
  else if (uFogMode == 3) { float f = uFogDensity * d; wf = exp(-f * f); }
  else if (uFogMode != 0) wf = exp(-uFogDensity * d);
  float hf = 1.0;
  if (uHeightFog.z > 0.0 && uFogMode != 0 && d > 1.0) {
    float k = uHeightFog.y;
    float y0 = clamp(o.y - uHeightFog.x, -10.0, 200.0);
    float y1 = clamp(worldPos.y - uHeightFog.x, -10.0, 200.0);
    float dy = y1 - y0;
    float avg = abs(dy) < 1e-3 ? exp(-k * y0) : (exp(-k * y0) - exp(-k * y1)) / (k * dy);
    hf = mix(1.0 - uHeightFog.w, 1.0, exp(-uHeightFog.z * d * max(avg, 0.0)));
  }
  return wf * hazeAt(worldPos, o) * hf;
}   // BANTHA1 + STAGE1
uniform vec4 uDwFog[5];   // DW-C: on, sea Y, vision, strength | absorb rgb, scatter per m | in-scatter rgb, darkening | fog rgb, far factor | far start, far end, sky distance, -
float dwWaterDistance(vec3 worldPos) {   // the ray's length in the water: capped where it climbs through the surface
  vec3 r = worldPos - uCamPos;
  float dist = length(r);
  float toSurface = uDwFog[0].y - uCamPos.y;
  float dy = r.y / max(dist, 1e-6);
  return (dy > 1e-4 && toSurface > 0.0) ? min(toSurface / dy, dist) : dist;
}
float dwWaterClose(float d) {   // the two bands' closing to the fog colour
  float v = uDwFog[0].z;
  return max(smoothstep(0.5 * v, 1.45 * v, d), uDwFog[3].w * smoothstep(uDwFog[4].x, uDwFog[4].y, d));
}
vec3 dwWaterFogAt(vec3 col, float d) {
  vec3 c = (col * exp(-d * uDwFog[1].xyz) + (1.0 - exp(-d * uDwFog[1].w)) * uDwFog[2].xyz) * uDwFog[2].w;
  return mix(c, uDwFog[3].xyz, dwWaterClose(d));
}
vec3 dwWaterFog(vec3 col, vec3 worldPos) {
  if (uDwFog[0].x < 0.5) return col;
  return dwWaterFogAt(col, dwWaterDistance(worldPos));
}
vec3 dwWaterFogAdd(vec3 add, vec3 worldPos) {
  if (uDwFog[0].x < 0.5) return add;
  float d = dwWaterDistance(worldPos);
  return add * exp(-d * uDwFog[1].xyz) * uDwFog[2].w * (1.0 - dwWaterClose(d));
}`,ke=49152,E=Object.freeze({own:Object.freeze([[10248,16976],[-21357,7588]]),shiver:Object.freeze([[18853,-8840],[6493,24016]])}),Ae=e=>`vec2(${(e[0]*2*Math.PI/ke).toPrecision(9)}, ${(e[1]*2*Math.PI/ke).toPrecision(9)})`,je=`
uniform vec4 uWindfallSway;   // WINDFALL1: sway amplitude x min(S, 2), shiver amplitude x saturate(S) x min(S, 2), the sway's phase, the shiver's
uniform vec4 uWindfallAxis;   // WINDFALL1: the wind's heading x, z (zero while the mod's law is off) and the land's anchor
vec3 windfallLean(vec2 root, vec3 right) {
  vec2 w = root + uWindfallAxis.zw;
  float cell = fract(sin(dot(mod(floor(w * 0.0833333358), 4096.0) * 12.0, vec2(12.9898, 78.233))) * 43758.5469);
  float own = 0.5 + 0.25 * (sin(dot(w, ${Ae(E.own[0])})) + sin(dot(w, ${Ae(E.own[1])})));
  float shiv = 0.5 + 0.25 * (sin(dot(w, ${Ae(E.shiver[0])})) + sin(dot(w, ${Ae(E.shiver[1])})));
  float sway = sin((cell + (own - cell) * 0.2) * 6.28318548 + uWindfallSway.z);
  float shiver = sin(shiv * 6.28318548 + uWindfallSway.w);
  vec3 d = vec3(uWindfallAxis.x, 0.0, uWindfallAxis.y);
  return (d * 0.15 + right * (dot(d, right) * 0.85)) * (uWindfallSway.x * sway + uWindfallSway.y * shiver) * (shiv * 0.400000036 + 0.8);
}
bool windfallLaw() { return dot(uWindfallAxis.xy, uWindfallAxis.xy) > 0.5; }
`;Object.freeze([.035,.065,.075,1]),Object.freeze([14/255,25/255,21/255,1]),Object.freeze([.519,.527,.467,1]),Object.freeze([.055,.105,.12,1]),Object.freeze([.72,.78,.82,1]),Object.freeze([.21,.21,.19,1]),Object.freeze([.0225,.0375]),Object.freeze({archive:302,record:0}),Object.freeze({sand:[.74,.66,.49],mid:[.41,.38,.31],deep:[.18,.18,.2],swamp:[.3,.27,.18],shelfMix:.55,depthGamma:1.4}),Object.freeze([1.8,1.25,1.05]),Object.freeze([.09,.165,.155,1]),Object.freeze([.012,.022,.026,1]),Object.freeze([.02,.04,.045,1]),Object.freeze([.003,.006,.009,1]);const Me=`
uniform sampler2D uSurfaceTex;
uniform vec3 uDwCamFwd;        // the camera's forward (uCamFwd is the lane's light clusters' vec4 - one program holds both)
uniform float uColumnOn;       // 1 while the camera is over the sea and the surfaces are drawn
uniform float uSeaY;           // the surface's world height
uniform vec4 uTopColor;        // the top's _Color (rgb tint, a alpha)
uniform float uTopVision;      // the top's _WaterSurfaceVisionDistance
uniform vec2 uSurfaceScroll;   // the top's texture offset now, in repeats
uniform vec3 uPixelOrigin;     // this pixel's world origin (the surface's uv is pixel-local)
vec3 dwColumn(vec3 col, vec3 worldPos) {
  if (uColumnOn > 0.5 && worldPos.y < uSeaY && uCamPos.y > worldPos.y) {
    // where the view ray crosses the sea, and the eye depth behind it
    vec3 toFrag = worldPos - uCamPos;
    float s = clamp((uSeaY - uCamPos.y) / min(toFrag.y, -1e-4), 0.0, 1.0);
    vec3 entry = uCamPos + toFrag * s;
    float behind = max(dot(worldPos - entry, uDwCamFwd), 0.0);
    float t = min(behind / max(uTopVision, 1.0), 1.0);
    vec2 uv = (entry.xz - uPixelOrigin.xz) / 819.2 * ${128 .toFixed(1)} + uSurfaceScroll;
    vec3 st = texture(uSurfaceTex, uv).rgb * uTopColor.rgb;
    st = mix(st, uTopColor.rgb * 0.32, 0.22);
    st = mix(uFogColor, st, fogFactorAt(entry));
    col = mix(col, st, t);
  }
  return col;
}`;Object.freeze([`wall`,`wall2`,`wainscot`,`floor`,`floor2`,`ceiling`,`beam`,`furniture`]),Object.freeze({wall:Object.freeze([`plaster`,`stripes`,`stone`,`boards`]),floor:Object.freeze([`planks`,`flags`,`tiles`])});const Ne=Object.freeze([Object.freeze({name:`plaster and oak`,colors:[[182,160,124],[168,146,112],[96,64,40],[118,82,50],[104,72,44],[150,128,98],[78,52,32],[70,46,28]],pattern:[0,0,1,1]}),Object.freeze({name:`whitewash and flags`,colors:[[196,190,172],[184,178,160],[120,112,98],[112,108,100],[92,88,82],[176,170,154],[96,72,48],[84,58,36]],pattern:[0,1,0,1]}),Object.freeze({name:`merchant's green`,colors:[[92,112,78],[104,124,88],[70,52,36],[126,92,58],[110,80,50],[160,142,110],[84,60,40],[64,40,26]],pattern:[1,0,1,0]}),Object.freeze({name:`red ochre`,colors:[[150,78,54],[138,70,48],[84,52,34],[104,70,44],[90,60,38],[140,112,84],[70,46,30],[58,36,22]],pattern:[0,2,1,1]}),Object.freeze({name:`blue paper`,colors:[[80,96,132],[104,120,158],[64,48,34],[132,98,64],[116,84,54],[172,160,136],[88,64,44],[72,48,30]],pattern:[1,0,1,0]}),Object.freeze({name:`stone hall`,colors:[[128,124,116],[112,108,100],[90,84,76],[96,92,86],[80,76,70],[110,98,84],[70,50,34],[80,56,34]],pattern:[2,1,0,1]}),Object.freeze({name:`bare timber`,colors:[[138,104,70],[124,92,60],[100,72,46],[110,78,48],[96,68,42],[120,90,60],[74,52,32],[66,44,26]],pattern:[3,0,0,1]}),Object.freeze({name:`yellow lime`,colors:[[200,176,112],[186,162,100],[108,78,50],[140,120,96],[70,60,50],[184,170,140],[92,66,42],[76,52,32]],pattern:[0,2,1,0]})]),Pe=Object.freeze([`none`,`bed`,`table`,`shelf`,`hearth`,`painting`,`wardrobe`]),Fe=Object.freeze([[140,40,36],[52,82,120],[168,128,52],[74,104,62],[118,60,110],[196,170,110]]),Ie=Object.freeze([255,120,40]),Le=1<<30,Re=Math.round(.62*2**24),ze=Math.round(.5*2**16),D=Object.freeze([.18,.14,.82,.14]);function Be(){let e=[];for(let t of Ne)for(let n of t.colors)e.push(n);return e}Object.freeze({plain:0,room:1,glass:2,cut:3});const O=Object.freeze({x0:-.5,x1:1.5,y0:-.25,y1:1.1}),Ve=.05,k=e=>{let t=Number(e).toFixed(5).replace(/0+$/,``);return t.endsWith(`.`)?`${t}0`:t},He=e=>`vec3(${k(e[0]/255)}, ${k(e[1]/255)}, ${k(e[2]/255)})`,Ue=`
float rwHash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
highp uint rwMix(highp uint h, highp uint k) {
  k *= 0xcc9e2d51u; k = (k << 15u) | (k >> 17u); k *= 0x1b873593u;
  h ^= k; h = (h << 13u) | (h >> 19u);
  return h * 5u + 0xe6546b64u;
}
highp uint rwFinal(highp uint h) {
  h ^= h >> 16u; h *= 0x85ebca6bu; h ^= h >> 13u; h *= 0xc2b2ae35u; h ^= h >> 16u;
  return h;
}
highp uint rwSeedBits(vec3 n, vec3 wp, vec3 origin, vec2 uv) {
  highp ivec3 nq = ivec3(floor(n * 4.0 + 0.5)) + 8;
  highp int plane = int(floor(dot(n, wp - origin) * 40.0 + 0.5)) + ${Le};
  highp ivec2 tile = ivec2(floor(uv)) + ${Le};
  highp uint h = 625341585u;
  h = rwMix(h, uint(nq.x)); h = rwMix(h, uint(nq.y)); h = rwMix(h, uint(nq.z));
  h = rwMix(h, uint(plane)); h = rwMix(h, uint(tile.x)); h = rwMix(h, uint(tile.y));
  return rwFinal(h);
}
bool rwRoomLit(highp uint h) { return (h >> 8u) < ${Re}u; }
highp uint rwCurtainBits(highp uint h) { return rwFinal(h ^ 1759714724u); }
bool rwCurtained(highp uint c) { return (c & 65535u) < ${ze}u; }
`;function We(e=`c`){let t=Be(),n=Ne.map(e=>`vec4(${e.pattern.map(k).join(`, `)})`);return`
// RW1: THE REAL WINDOWS (render/realWindows.js) - the room behind an exterior window, an interior's glass cut to the
// view out, and a cutout picture's holes
uniform float uWinMode;    // 0 plain, 1 a room behind the glass, 2 an interior's glass, 3 an interior's glass cut
uniform float uCutout;     // the bound picture is a cutout: a texel under half alpha is a hole
uniform vec4 uGlassRect;   // the view out's rect in window pixels (x0, y0, x1, y1): glass is cut only inside it
uniform vec4 uRoomLamp;    // rgb a lit room's lamp; a the night (the window style's own warmth)
uniform vec3 uRoomDay;     // the light a room takes from the day outside
uniform mat4 uModel;       // the room's seed reads the model's own frame (a floating origin moves the world, not it)
uniform highp sampler2D uPaneDepth; // the view out's pass: the glass's own depth - nothing on the room's side of a pane draws
uniform float uPaneOn;              //   (on in that pass alone; FIELD BUGS 2026-10-12g PANE-CLIP)
vec3 rwDecode(vec3 c) { return ${e}; }   // the lane's colour decode of an sRGB constant
const vec3 RW_COL[${t.length}] = vec3[${t.length}](${t.map(He).join(`, `)});
const vec4 RW_PAT[${n.length}] = vec4[${n.length}](${n.join(`, `)});
const vec3 RW_FAB[${Fe.length}] = vec3[${Fe.length}](${Fe.map(He).join(`, `)});
const float RW_NSTYLES = ${k(Ne.length)};
const float RW_NPIECES = ${k(Pe.length)};
const float RW_NFAB = ${k(Fe.length)};
${Ue}
float rwBand(float x, float a, float b) { return step(a, x) * (1.0 - step(b, x)); }
float rwRect(vec2 p, vec4 r) { return rwBand(p.x, r.x, r.z) * rwBand(p.y, r.y, r.w); }
bool rwInRect(vec2 w) { return w.x >= uGlassRect.x && w.y >= uGlassRect.y && w.x < uGlassRect.z && w.y < uGlassRect.w; }
// a wall at p (metres along it, metres up it) of style s
vec3 rwWall(int s, vec2 p, float n) {
  vec4 pat = RW_PAT[s];
  int wp = int(pat.x + 0.5);
  vec3 c = RW_COL[s * 8];
  if (wp == 1) c = mod(floor(p.x / 0.2), 2.0) < 0.5 ? RW_COL[s * 8] : RW_COL[s * 8 + 1];
  else if (wp == 2) {
    float row = floor(p.y / 0.3);
    float bx = p.x / 0.6 + 0.5 * mod(row, 2.0);
    float mortar = max(step(fract(p.y / 0.3), 0.12), step(fract(bx), 0.06));
    c = mix(RW_COL[s * 8], RW_COL[s * 8 + 1], step(0.5, rwHash(vec3(floor(bx), row, 3.0)))) * (1.0 - 0.35 * mortar);
  } else if (wp == 3) c = RW_COL[s * 8] * (1.0 - 0.3 * step(fract(p.x / 0.2), 0.12));
  if (pat.z > 0.5 && p.y < 0.9) c = p.y > 0.82 ? min(RW_COL[s * 8 + 2] * 1.25, vec3(1.0)) : RW_COL[s * 8 + 2] * (1.0 - 0.25 * step(fract(p.x / 0.25), 0.12));
  if (p.y < 0.1) c = RW_COL[s * 8 + 7];
  return c * (0.9 + 0.1 * n);
}
// the piece against the back wall at p, its centre cx along the wall: rgb and how much of it covers the wall
vec4 rwPiece(int k, vec2 p, float cx, vec3 wood, vec3 fab, inout float glow) {
  float x = p.x - cx, y = p.y;
  if (k == 1) {   // a bed: its frame, its blanket, its headboard
    float bed = rwRect(vec2(x, y), vec4(-0.9, 0.0, 0.9, 0.55)) + rwRect(vec2(x, y), vec4(-0.9, 0.0, -0.75, 0.95));
    vec3 c = y > 0.38 && x > -0.75 ? fab : wood;
    return vec4(c, min(bed, 1.0));
  }
  if (k == 2) {   // a table and its two legs
    float top = rwRect(vec2(x, y), vec4(-0.6, 0.7, 0.6, 0.78));
    float legs = rwRect(vec2(abs(x), y), vec4(0.48, 0.0, 0.56, 0.7));
    return vec4(wood * (1.0 + 0.2 * top), min(top + legs, 1.0));
  }
  if (k == 3) {   // a shelf of things
    float frame = rwRect(vec2(x, y), vec4(-0.5, 0.2, 0.5, 1.9));
    float board = step(fract((y - 0.2) / 0.42), 0.12);
    float thing = rwHash(vec3(floor(x * 8.0), floor((y - 0.2) / 0.42), 7.0));
    vec3 c = board > 0.5 ? wood * 1.2 : (thing > 0.55 ? mix(fab, vec3(0.7, 0.62, 0.48), thing) : wood * 0.55);
    return vec4(c, frame);
  }
  if (k == 4) {   // a hearth: its stone, its dark mouth, and at night its fire
    float stone = rwRect(vec2(x, y), vec4(-0.7, 0.0, 0.7, 1.2));
    float mouth = rwRect(vec2(x, y), vec4(-0.42, 0.0, 0.42, 0.72));
    glow = mouth * (1.0 - smoothstep(0.0, 0.7, y)) * (0.6 + 0.4 * rwHash(vec3(floor(x * 12.0), floor(y * 12.0), 9.0)));
    return vec4(mouth > 0.5 ? vec3(0.06, 0.05, 0.04) : vec3(0.42, 0.40, 0.37) * (0.85 + 0.15 * step(0.5, fract(y / 0.2))), stone);
  }
  if (k == 5) {   // a painting in its frame
    float frame = rwRect(vec2(x, y), vec4(-0.42, 1.2, 0.42, 1.8));
    float canvas = rwRect(vec2(x, y), vec4(-0.34, 1.27, 0.34, 1.73));
    return vec4(canvas > 0.5 ? mix(fab, vec3(0.45, 0.55, 0.35), step(y, 1.45)) : vec3(0.55, 0.42, 0.18), frame);
  }
  if (k == 6) {   // a wardrobe
    float body = rwRect(vec2(x, y), vec4(-0.45, 0.0, 0.45, 1.9));
    return vec4(wood * (1.0 - 0.35 * step(abs(x), 0.02)), body);
  }
  return vec4(0.0);
}
// THE ROOM: the glass's own colour (base: the classic glass, its style on top), the mask's share at this texel, the
// screen derivatives taken at the top of main, and the sun's term on the glass (main's diff). Returns what it shows.
vec3 rwRoomOver(vec3 base, float glass, vec3 dp1, vec3 dp2, vec2 duv1, vec2 duv2, float sunDiff) {
  vec3 toFrag = vWorldPos - uCamPos;
  float dist = length(toFrag);
  float fade = 1.0 - smoothstep(${k(70)}, ${k(160)}, dist);
  if (glass <= 0.0 || fade <= 0.0) return base;
  vec3 V = toFrag / max(dist, 1e-4);
  vec3 cr = cross(dp1, dp2);
  float crl = length(cr);
  if (crl < 1e-12) return base;
  vec3 N = cr / crl;
  if (dot(N, V) > 0.0) N = -N;                     // the face toward the eye: the room is behind it
  float nv = -dot(N, V);
  if (nv < 0.02 || abs(N.y) > 0.5) return base;     // grazing, or glass in a roof: no room
  // the wall's texture frame (the cotangent frame): uv per metre, in the wall's plane
  float det = dot(N, cr);
  vec3 p1 = cross(N, dp1), p2 = cross(dp2, N);
  vec3 gu = (p2 * duv1.x + p1 * duv2.x) / det;
  vec3 gv = (p2 * duv1.y + p1 * duv2.y) / det;
  float lu = length(gu), lv = length(gv);
  if (lu < 1e-4 || lv < 1e-4) return base;
  float tileW = 1.0 / lu, tileH = 1.0 / lv;
  float up = gv.y >= 0.0 ? 1.0 : -1.0;              // does v run up the wall, or down it?
  float roomW = ${k(O.x1-O.x0)} * tileW, roomH = ${k(O.y1-O.y0)} * tileH;
  float depth = clamp(${k(.9)} * roomW, ${k(2)}, ${k(7)});
  vec2 f = fract(vUV);
  vec3 o = vec3(f.x, up > 0.0 ? f.y : 1.0 - f.y, 0.0);
  vec3 d = vec3(dot(gu, V), up * dot(gv, V), nv / depth);
  float tx = d.x > 0.0 ? (${k(O.x1)} - o.x) / d.x : (d.x < 0.0 ? (${k(O.x0)} - o.x) / d.x : 1e9);
  float ty = d.y > 0.0 ? (${k(O.y1)} - o.y) / d.y : (d.y < 0.0 ? (${k(O.y0)} - o.y) / d.y : 1e9);
  float tz = 1.0 / d.z;
  float t = min(tz, min(tx, ty));
  vec3 h = o + d * t;
  // the seeds: the glass's tile, its wall's plane in the model's own frame - a street's houses differ, a house keeps them
  vec3 vn = length(vNormal) > 1e-4 ? normalize(vNormal) : N;
  vec3 nq = floor(vn * 4.0 + 0.5);
  float plane = floor(dot(vn, vWorldPos - uModel[3].xyz) * 40.0 + 0.5);   // RW1 (AUDIT): rounded to the native a wall stands on - at half metres a wall at 0.25 m sat on the boundary and the floating origin flipped its seed
  vec2 tile = floor(vUV);
  float s0 = rwHash(vec3(tile.x + 17.0 * nq.x + 3.0 * nq.z, tile.y + 29.0 * nq.y, plane));
  float s1 = rwHash(vec3(plane * 0.731, tile.x * 1.7 + nq.z, tile.y + 5.0));
  highp uint sb = rwSeedBits(vn, vWorldPos, uModel[3].xyz, vUV);   // WAGONS2 (FINAL AUDIT): the seed the bloom's replay reads too; WL1: and the window light
  highp uint cb = rwCurtainBits(sb);
  int s = int(min(floor(s0 * RW_NSTYLES), RW_NSTYLES - 1.0));
  int piece = int(min(floor(s1 * RW_NPIECES), RW_NPIECES - 1.0));
  vec3 fab = RW_FAB[int(min(floor(fract(s1 * 7.0) * RW_NFAB), RW_NFAB - 1.0))];
  vec3 wood = RW_COL[s * 8 + 7];
  float glow = 0.0;
  float hz = h.z;
  vec3 albedo;
  const float TPM = ${k(12)};
  if (t == tz) {                                     // the back wall, and what stands against it
    vec2 p = (floor(vec2((h.x - ${k(O.x0)}) * tileW, (h.y - ${k(O.y0)}) * tileH) * TPM) + 0.5) / TPM;
    albedo = rwWall(s, p, rwHash(vec3(p * TPM, float(s))));
    vec4 pc = rwPiece(piece, p, (0.3 + 0.4 * fract(s0 * 9.0)) * roomW, wood, fab, glow);
    albedo = mix(albedo, pc.rgb, pc.a);
  } else if (t == tx) {                              // a side wall
    vec2 p = (floor(vec2(h.z * depth, (h.y - ${k(O.y0)}) * tileH) * TPM) + 0.5) / TPM;
    albedo = rwWall(s, p, rwHash(vec3(p * TPM, float(s) + 0.5))) * 0.85;
  } else if (d.y < 0.0) {                            // the floor, and a rug on some
    vec2 p = (floor(vec2((h.x - ${k(O.x0)}) * tileW, h.z * depth) * TPM) + 0.5) / TPM;
    int fp = int(RW_PAT[s].y + 0.5);
    float n = rwHash(vec3(p * TPM, float(s) + 1.5));
    if (fp == 1) {
      float m = max(step(fract(p.x / 0.5), 0.08), step(fract(p.y / 0.5), 0.08));
      albedo = mix(RW_COL[s * 8 + 3], RW_COL[s * 8 + 4], step(0.5, rwHash(vec3(floor(p / 0.5), 4.0)))) * (1.0 - 0.4 * m);
    } else if (fp == 2) albedo = mod(floor(p.x / 0.5) + floor(p.y / 0.5), 2.0) < 0.5 ? RW_COL[s * 8 + 3] : RW_COL[s * 8 + 4];
    else {
      float row = floor(p.y / 0.2);
      float seam = step(fract(p.y / 0.2), 0.1) + step(fract(p.x / 1.2 + 0.37 * row), 0.03);
      albedo = RW_COL[s * 8 + 3] * (1.0 - 0.3 * min(seam, 1.0));
    }
    albedo *= 0.9 + 0.1 * n;
    if ((sb & 1u) == 1u) albedo = mix(albedo, fab * 0.8, rwRect(p, vec4(roomW * 0.3, depth * 0.25, roomW * 0.7, depth * 0.7)));
  } else {                                           // the ceiling, and its beams
    vec2 p = (floor(vec2((h.x - ${k(O.x0)}) * tileW, h.z * depth) * TPM) + 0.5) / TPM;
    albedo = RW_COL[s * 8 + 5] * (0.9 + 0.1 * rwHash(vec3(p * TPM, float(s) + 2.5)));
    if (RW_PAT[s].w > 0.5 && fract(p.y / 0.9) < 0.2) albedo = RW_COL[s * 8 + 6];
  }
  // curtains, hung just behind the glass at the tile's sides
  bool curtained = rwCurtained(cb);
  float cl = ${k(D[0])} + ${k(D[1])} * float((cb >> 16u) & 255u) / 255.0, crr = ${k(D[2])} - ${k(D[3])} * float(cb >> 24u) / 255.0;
  bool onCurtain = false;
  if (curtained) {
    float tc = ${k(Ve)} / d.z;
    vec2 pc = o.xy + d.xy * tc;
    if (tc < t && (pc.x < cl || pc.x > crr) && pc.y > -0.1 && pc.y < 1.05) {
      albedo = fab * (0.72 + 0.28 * abs(sin(pc.x * 60.0)));
      hz = ${k(Ve)};
      glow = 0.0;
      onCurtain = true;
    }
  }
  float night = uRoomLamp.a;
  float lit = rwRoomLit(sb) ? night : 0.0;
  vec3 light = uRoomDay * (1.0 - ${k(.5)} * hz) + uRoomLamp.rgb * (lit * (${k(1.15)} - ${k(.45)} * hz));
  // WL1: THE SUN THROUGH THIS WINDOW, or the moon - followed back from what the ray met to the glass; where it crosses a
  // pane (the window's own mask) and no curtain, the face it lands on takes it at its angle and the glass's own share of
  // the sun outside (main's diff: the cloud and, on the lane, the shadow over the facade)
  bool day = uSunScale > 0.0;
  vec3 S = day ? uLightDir : uMoonDir;
  vec3 skyL = day ? uSunColor * (uSunScale * sunDiff / max(dot(vn, uLightDir), 1e-3)) : uMoonColor * uMoonScale;
  float sn = dot(N, S);
  if (!onCurtain && sn > 0.02 && dot(skyL, skyL) > 0.0) {
    float lg = hz * depth / sn;
    vec2 gp = h.xy + vec2(dot(gu, S), up * dot(gv, S)) * lg;
    float lc = (hz - ${k(Ve)}) * depth / sn;
    float xc = h.x + dot(gu, S) * lc;
    bool shut = curtained && lc > 0.0 && (xc < cl || xc > crr);
    if (!shut && gp.x > 0.0 && gp.x < 1.0 && gp.y > 0.0 && gp.y < 1.0) {
      float m = textureLod(uEmissionTex, tile + vec2(gp.x, up > 0.0 ? gp.y : 1.0 - gp.y), 0.0).r;
      float cosr = t == tz ? sn : t == tx ? (d.x > 0.0 ? -1.0 : 1.0) * dot(gu, S) / lu : (d.y < 0.0 ? 1.0 : -1.0) * up * dot(gv, S) / lv;
      light += skyL * (${k(.85)} * m * max(cosr, 0.0));
    }
  }
  vec3 room = rwDecode(albedo) * light + rwDecode(${He(Ie)}) * (glow * night);
  float F = pow(max(1.0 - nv, 0.0), 5.0);   // RW1 (AUDIT): head on, nv rounds past 1 - pow of a negative is undefined
  float r0 = mix(${k(.34)}, ${k(.14)}, night);
  float R = r0 + (1.0 - r0) * ${k(.55)} * F;
  return mix(base, mix(room, base, R), glass * fade);
}
`}const Ge=`  vec3 rwDp1 = dFdx(vWorldPos), rwDp2 = dFdy(vWorldPos); vec2 rwDuv1 = dFdx(vUV), rwDuv2 = dFdy(vUV);   // RW1: the room's frame, in uniform control flow
  if (uPaneOn > 0.5 && gl_FragCoord.z <= texelFetch(uPaneDepth, ivec2(gl_FragCoord.xy), 0).r) discard;   // PANE-CLIP: the view out draws only what stands past the glass`,Ke=`  if (uCutout > 0.5 && tex.a < 0.5) discard;   // RW1: a cutout picture's hole (every other picture keeps INCIDENT 2026-09-04's no-clip law)`,qe=`  float rwGlass = texture(uEmissionTex, vUV).r;   // RW1: the glass mask
  if (uWinMode > 2.5 && rwGlass > 0.5 && rwInRect(gl_FragCoord.xy)) discard;   // RW1: an interior's glass, cut to the view out
  emission *= step(uWinMode, 1.5);   // RW1: an interior's glass wears no window style`,Je=`  if (uWinMode > 0.5 && uWinMode < 1.5) lit = rwRoomOver(lit + emission, rwGlass, rwDp1, rwDp2, rwDuv1, rwDuv2, diff) - emission;   // RW1: the room behind the glass; WL1: and the sun through it`,Ye=.25,Xe=24/Math.log(256/Ye);Float64Array.from({length:24},(e,t)=>t<=0?0:Ye*Math.exp(t/Xe)*.999),Float64Array.from({length:24},(e,t)=>t>=23?1/0:Ye*Math.exp((t+1)/Xe)*1.001);const Ze=65536;Object.freeze({lamp:0,sun:1,sunBare:2,row:3});const Qe=.1,$e=3**10,et=Object.freeze([D[0]+D[1]/2,D[2]-D[3]/2]),A=e=>{let t=Number(e).toFixed(6).replace(/0+$/,``);return t.endsWith(`.`)?`${t}0`:t};function tt({atten:e=`wlClassicAtten(rl, r)`,shadow:t=!1,clusters:n=!1,wetGlint:r=!1}={}){return`
// WL1: WINDOW LIGHT (render/windowLight.js)
layout(std140) uniform WinLights { vec4 uWinL[896]; };
// LIGHT-REACH: the far rows, and the frame's word on the two tiers: the eye and the near cut, the lamp's colour and the far cut
layout(std140) uniform WinFar { vec4 uWinF[889]; vec4 uWinFrame[2]; };
const highp int WL_P3[10] = int[10](${Array.from({length:10},(e,t)=>3**t).join(`, `)});
uniform highp sampler2DArray uWinMask;   // the glass's masks, a layer a window picture
uniform int uWinOn;                      // 1: the frame carries window lights, in LC1's grid's band; 2: and a sun through glass the sun map holds
${n?`uniform highp usampler2D uClusterGrid;
uniform highp usampler2D uClusterList;
uniform vec4 uClusterRect;
uniform vec2 uClusterZ;
uniform vec4 uCamFwd;`:``}
float wlClassicAtten(float d, float r) { float a = clamp(1.0 - d / r, 0.0, 1.0); return a * a; }
// LIGHT-REACH: far row i's light at wp - each lit tile's lamp through that tile's own glass, for the tiles whose glass a
// ray from wp to their lamps can cross; each weighted by its distance from the eye, so it takes what the near tier's
// fade leaves and fades at the far cut. Its record: G0 reach | u* uv-u | v* uv-v | nf span-u | lamp0 span-v | PU code |
// (the coverage centre - G0) states - tile j's glass centre and lamp are tile 0's plus PU j.
vec3 winRow(int i, vec3 wp, vec3 n, float isFlat) {
  int o = i * 7;
  vec4 r0 = uWinF[o], r3 = uWinF[o + 3], r4 = uWinF[o + 4];
  vec3 rel = wp - r0.xyz, lr = r4.xyz - r0.xyz;
  float s = dot(rel, r3.xyz), sl = dot(lr, r3.xyz);
  if (s <= 0.0 || sl >= 0.0) return vec3(0.0);   // behind the wall
  float tt = s / (s - sl);   // where a ray to any of the row's lamps crosses the glass's plane
  vec4 r1 = uWinF[o + 1], r2 = uWinF[o + 2];
  vec3 w0 = rel * (1.0 - tt) + lr * tt;   // ... from tile 0's glass centre; tile j's is this less PU j (1 - tt)
  float pw = ${A(2*Qe)} * tt, pa = pw * length(r1.xyz), pb = pw * length(r2.xyz);
  float b = dot(w0, r2.xyz);   // the same for every tile: the row runs along the glass's u
  if (abs(b) > 0.5 + pb) return vec3(0.0);
  float a0 = dot(w0, r1.xyz), stp = (1.0 - tt) / r3.w;   // tile j's a is a0 - j stp (u* . PU is 1 / span-u)
  vec4 r5 = uWinF[o + 5], r6 = uWinF[o + 6];
  highp int code = int(r6.w + 0.5);
  highp int cnt = code / ${$e};
  int j0 = int(clamp(ceil((a0 - 0.5 - pa) / stp), 0.0, float(cnt))), j1 = int(clamp(floor((a0 + 0.5 + pa) / stp), -1.0, float(cnt - 1)));
  float lod = log2(max(max(pa * r3.w, pb * r4.w) * 128.0, 1.0)), layer = float(int(r5.w + 0.5) & 255), r = r0.w;
  vec3 acc = vec3(0.0);
  for (int j = j0; j <= j1; j++) {
    highp int st = (code / WL_P3[j]) % 3;
    if (st == 0) continue;   // a dark room
    float dq = length(r0.xyz + r6.xyz + r5.xyz * float(j) - uWinFrame[0].xyz);
    float wt = (1.0 - clamp((uWinFrame[0].w - dq) / (uWinFrame[0].w * ${A(.19999999999999996)}), 0.0, 1.0)) * clamp((uWinFrame[1].w - dq) / (uWinFrame[1].w * ${A(.19999999999999996)}), 0.0, 1.0);
    if (wt <= 0.0) continue;   // the near tier's, or past the far cut
    float u = r1.w + (a0 - float(j) * stp) * r3.w;
    if (st == 2 && (u < ${A(et[0])} - pa * r3.w || u > ${A(et[1])} + pa * r3.w)) continue;   // behind a curtain
    vec3 ray = r4.xyz + r5.xyz * float(j) - wp;
    float rl = length(ray);
    if (rl >= r) continue;
    float ndl = isFlat > 0.5 ? 1.0 : max(dot(n, ray), 0.0) / max(rl, 1e-4);
    if (ndl <= 0.0) continue;
    float m = textureLod(uWinMask, vec3(u, r2.w + b * r4.w, layer), lod).r;
    acc += uWinFrame[1].rgb * (m * ndl * (${e}) * wt);
  }
  return acc;
}
vec3 winLit(vec3 wp, vec3 n, float isFlat, float flatSun) {
  if (uWinOn == 0) return vec3(0.0);
  ivec2 tc = clamp(ivec2((gl_FragCoord.xy - uClusterRect.xy) * uClusterRect.zw), ivec2(0), ivec2(15, 8));
  int zc = clamp(int(log(max((dot(uCamFwd.xyz, wp) + uCamFwd.w) * uClusterZ.x, 1.0)) * uClusterZ.y), 0, 23);
  highp uvec2 cell = texelFetch(uClusterGrid, ivec2(tc.x + tc.y * 16, zc + 24), 0).rg;
  int cnt = int(cell.y);
  vec3 acc = vec3(0.0);
  for (int j = 0; j < 128; j++) {
    if (j >= cnt) break;
    highp int at = ${Ze} + int(cell.x) + j;
    int i = int(texelFetch(uClusterList, ivec2(at & 255, at >> ${Math.log2(256)}), 0).r) * 7;
    vec4 c0 = uWinL[i];
    vec3 rel = wp - c0.xyz;
    float d2 = dot(rel, rel);
    if (d2 >= c0.w * c0.w) continue;
    vec4 c3 = uWinL[i + 3];
    float s = dot(rel, c3.xyz);
    if (s <= 0.0) continue;   // behind the glass: the wall it stands in keeps its light
    float d = sqrt(d2);
    if (d2 < ${A(36)}) {   // the glass's glow, a small lit area
      vec4 c6 = uWinL[i + 6];
      float x2 = d2 / ${A(36)}, win = (1.0 - x2 * x2) * (1.0 - x2 * x2);
      float cr = isFlat > 0.5 ? 1.0 : max(-dot(n, rel), 0.0) / max(d, 1e-4);
      acc += c6.rgb * (c6.w * (s / max(d, 1e-4)) * cr / (3.14159265 * d2 + c6.w) * win);
    }
    vec4 c4 = uWinL[i + 4], c5 = uWinL[i + 5];
    int code = int(c5.w + 0.5), kind = code >> 8;
    vec3 ray; float tt;
    if (kind == 0) { ray = c4.xyz - wp; tt = s / (s - dot(c4.xyz - c0.xyz, c3.xyz)); }   // toward the lamp, to the glass's plane
    else { ray = c4.xyz; float dn = dot(ray, c3.xyz); if (dn > -1e-3) continue; tt = -s / dn; }   // toward the sun
    vec3 w = wp + ray * tt - c0.xyz;
    vec4 c1 = uWinL[i + 1], c2 = uWinL[i + 2];
    float a = dot(w, c1.xyz), b = dot(w, c2.xyz);
    float pw = kind == 0 ? ${A(2*Qe)} * tt : ${A(.0093)} * tt;   // the source's footprint on the glass's plane, metres
    float pa = pw * length(c1.xyz), pb = pw * length(c2.xyz);   // ... in the aperture's own units
    if (abs(a) > 0.5 + pa || abs(b) > 0.5 + pb) continue;   // the ray crosses the wall, not the window or its soft edge
    if (kind == 2 && wp.y < c0.y - 0.5 / max(length(c2.xyz), 1e-4) - ${A(2.5)}) continue;   // no sun map: a storey down is under a floor
    float rl = length(ray);
    float ndl = isFlat > 0.5 ? 1.0 : max(dot(n, ray), 0.0) / max(rl, 1e-4);
    if (ndl <= 0.0) continue;
    float lod = log2(max(max(pa * c3.w, pb * c4.w) * 128.0, 1.0));
    float m = textureLod(uWinMask, vec3(c1.w + a * c3.w, c2.w + b * c4.w, float(code & 255)), lod).r;
    if (m <= 0.0) continue;
    float r = c0.w;
    float g = kind == 0 ? ${e} : ${t===`flat`?`(kind == 1 ? flatSun : 1.0)`:t?`(kind == 1 ? (isFlat > 0.5 ? flatSun : sunShadowAt(wp, n)) : 1.0)`:`1.0`};
    acc += c5.rgb * (m * ndl * g);
  }
  // LIGHT-REACH: the far rows, in their own band of the grid
  highp uvec2 fcell = texelFetch(uClusterGrid, ivec2(tc.x + tc.y * 16, zc + 48), 0).rg;
  int fcnt = int(fcell.y);
  for (int j = 0; j < 127; j++) {
    if (j >= fcnt) break;
    highp int at = 131072 + int(fcell.x) + j;
    acc += winRow(int(texelFetch(uClusterList, ivec2(at & 255, at >> ${Math.log2(256)}), 0).r), wp, n, isFlat);
  }
  return acc;
}
${r?`// the glass itself in wet ground at wp - mirror ray into the aperture's mask (a row of panes is the mask, not
// one lamp), V toward the eye; pw tightens the lobe. Occlusion marches the previous depth along the ray past a bush
// (contactShadow's 0.6 m is too short for a shrub between the puddle and the pane). Needs AIR_CONTACT_GLSL above.
float winGlintOcc(vec3 wp, vec3 n, vec3 dir, float dist) {
  float len = min(dist, 10.0);
  if (len < 0.08) return 1.0;
  vec3 start = wp + n * ${A(.02)};
  vec4 c0 = uPrevVP * vec4(start, 1.0);
  if (c0.w <= 0.0) return 1.0;
  vec2 uv0 = c0.xy / c0.w * 0.5 + 0.5;
  if (uv0.x < 0.0 || uv0.x > 1.0 || uv0.y < 0.0 || uv0.y > 1.0) return 1.0;
  vec4 dc = uPrevVP * vec4(dir * (len / 8.0), 0.0);
  float occ = 0.0;
  for (int s = 1; s <= 8; s++) {
    vec4 c = c0 + dc * float(s);
    if (c.w <= 0.0) break;
    vec2 uv = c.xy / c.w * 0.5 + 0.5;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) break;
    float z = texture(uPrevDepth, prevDepthUV(uv)).r * 2.0 - 1.0;
    float behind = c.w - uPrevProjInfo.w / (z + uPrevProjInfo.z);
    occ = max(occ, smoothstep(0.02, 0.1, behind) * (1.0 - smoothstep(0.6, 1.2, behind)));
  }
  return mix(1.0, ${A(.15)}, occ);
}
// scatter 0 = stones/road, 1 = soil - soil always softens more than paving at the same distance
vec3 winGlint(vec3 wp, vec3 n, vec3 V, float pw, float scatter) {
  if (uWinOn == 0) return vec3(0.0);
  ivec2 tc = clamp(ivec2((gl_FragCoord.xy - uClusterRect.xy) * uClusterRect.zw), ivec2(0), ivec2(15, 8));
  int zc = clamp(int(log(max((dot(uCamFwd.xyz, wp) + uCamFwd.w) * uClusterZ.x, 1.0)) * uClusterZ.y), 0, 23);
  highp uvec2 cell = texelFetch(uClusterGrid, ivec2(tc.x + tc.y * 16, zc + 24), 0).rg;
  int cnt = int(cell.y);
  vec3 R = reflect(-V, n);
  if (R.y < 0.02) return vec3(0.0);
  float soil = clamp(scatter, 0.0, 1.0);
  vec3 acc = vec3(0.0);
  for (int j = 0; j < 128; j++) {
    if (j >= cnt) break;
    highp int at = ${Ze} + int(cell.x) + j;
    int i = int(texelFetch(uClusterList, ivec2(at & 255, at >> ${Math.log2(256)}), 0).r) * 7;
    vec4 c0 = uWinL[i], c3 = uWinL[i + 3], c5 = uWinL[i + 5];
    if ((int(c5.w + 0.5) >> 8) != 0) continue;   // lamp panes only
    float dn = dot(R, c3.xyz);
    if (dn >= -1e-3) continue;   // ray into the wall or past the glass
    float t = -dot(wp - c0.xyz, c3.xyz) / dn;
    if (t < 0.05 || t > c0.w) continue;
    float winD = length(c0.xyz - uCamPos);
    float blur = clamp(smoothstep(${A(4)}, ${A(16)}, winD) + soil * 0.7, 0.0, 1.0);
    float fade = 1.0 - smoothstep(${A(16)}, ${A(22)}, winD);
    if (fade < 0.02) continue;
    float pwSoft = mix(pw, max(pw * 0.45, 80.0), blur);
    vec3 hit = wp + R * t;
    vec4 c1 = uWinL[i + 1], c2 = uWinL[i + 2], c4 = uWinL[i + 4];
    vec3 w = hit - c0.xyz;
    float a = dot(w, c1.xyz), b = dot(w, c2.xyz);
    float ax = abs(a), bx = abs(b);
    // soil: falloff from the centre even up close; road keeps a tighter pane (+25% soft vs the first stone dial)
    float softIn = mix(mix(0.33, 0.0, blur), 0.0, soil * 0.85);
    float softOut = mix(mix(0.65, 0.95, blur), mix(0.7, 1.0, blur), soil);
    float soft = (1.0 - smoothstep(softIn, softOut, ax)) * (1.0 - smoothstep(softIn, softOut, bx));
    if (soft < 0.02) continue;
    float lod = mix(${A(.5)}, ${A(3)}, blur) + soil * 1.8;
    float layer = float(int(c5.w + 0.5) & 255);
    float tap = mix(0.005, 0.03, blur) + soil * 0.025;
    vec2 uv = vec2(c1.w + a * c3.w, c2.w + b * c4.w);
    float m = (
      textureLod(uWinMask, vec3(uv, layer), lod).r
      + textureLod(uWinMask, vec3(uv + vec2(tap, 0.0), layer), lod).r
      + textureLod(uWinMask, vec3(uv - vec2(tap, 0.0), layer), lod).r
      + textureLod(uWinMask, vec3(uv + vec2(0.0, tap), layer), lod).r
      + textureLod(uWinMask, vec3(uv - vec2(0.0, tap), layer), lod).r
    ) * 0.2;
    if (m <= 0.02) continue;
    vec3 H = normalize(R + V);
    float vh = 1.0 - clamp(dot(V, H), 0.0, 1.0);
    float lobe = pow(max(dot(n, H), 0.0), pwSoft) * (0.04 + 0.96 * vh * vh * vh * vh * vh);
    float gain = mix(1.0, 0.4, blur) * mix(1.0, 0.55, soil) * fade;
    acc += c5.rgb * (m * soft * lobe * gain * winGlintOcc(wp, n, R, t) / (1.0 + 0.04 * t));
  }
  return acc;
}
`:`vec3 winGlint(vec3 wp, vec3 n, vec3 V, float pw, float scatter) { return vec3(0.0); }
`}
`}const nt=`uniform float uMeshAlpha;   // POI-2: 0 the opaque world (alpha 1, INCIDENT 2026-09-04's law); above 0 a translucent draw (render/meshAlpha.js)
float meshAlphaOf(float a) { return uMeshAlpha > 0.0 ? a * uMeshAlpha : 1.0; }`;Object.freeze([`repeat`,`clamp`,`mirror`]),Object.freeze([`nearest`,`linear`]),Object.freeze([0,0,0]);const j=Object.freeze({patch:Object.freeze([Object.freeze({cell:1,weight:.35}),Object.freeze({cell:4,weight:.4}),Object.freeze({cell:16,weight:.25})]),edge:.07,salt:1397641047,fade:Object.freeze([2,2])}),M=6.4,rt=M,N=e=>Number.isInteger(e)?`${e}.0`:`${e}`;function it(){let e=j.edge,t=j.patch;return`// PRECIP4 (render/snowCoverGlsl.js; the law is systems/weather/snowpack.js)
uniform highp sampler2D uSnowLines;   // the window's lattice of snowlines: texel (i, j) the point i east and j south of its first, rgb h10/h50/h90 (m above the sea)
uniform vec4 uSnowSet;                // x: world y -> metres above the sea; y: 1 on; z: the lattice's spacing (world tiles)
uniform highp ivec3 uSnowWin;         // the window's first point's world tile (x east, z north - the ecotone's frame), its side (points)
uniform highp ivec4 uSnowArr;         // the bound arrays' winter halves: x the draw's own (uTileArr), y-w uEcoArr1-3 (0 none)
float snowHash(highp ivec2 c, highp uint salt) {
  highp uint h = (uint(c.x) * 0x8da6b343u) ^ (uint(c.y) * 0xd8163841u) ^ (salt * 0xcb1ab31fu);
  h ^= h >> 16u; h *= 0x7feb352du; h ^= h >> 15u; h *= 0x846ca68bu; h ^= h >> 16u;
  return float(h >> 8u) * (1.0 / 16777216.0);
}
float snowNoise(vec2 lt, highp int cell, highp uint salt) {
  vec2 q = lt / float(cell);
  vec2 fl = floor(q);
  highp ivec2 i = uEcoOrigin.xy / cell + ivec2(fl);
  vec2 fr = q - fl;
  vec2 u = fr * fr * (3.0 - 2.0 * fr);
  float a = snowHash(i, salt), b = snowHash(i + ivec2(1, 0), salt), c = snowHash(i + ivec2(0, 1), salt), d = snowHash(i + ivec2(1, 1), salt);
  float top = a + (b - a) * u.x, bot = c + (d - c) * u.x;
  return top + (bot - top) * u.y;
}
// snowpack.js coverAtHeight: piecewise linear through (h10, 0.1), (h50, 0.5), (h90, 0.9), out to 0 and 1 a quarter span on
float snowAtHeight(vec3 line, float h) {
  float lo = max(1.0, line.y - line.x), hi = max(1.0, line.z - line.y);
  if (h <= line.x) return max(0.0, 0.1 + 0.1 * (h - line.x) / (0.25 * lo));
  if (h <= line.y) return 0.1 + 0.4 * (h - line.x) / lo;
  if (h <= line.z) return 0.5 + 0.4 * (h - line.y) / hi;
  return min(1.0, 0.9 + 0.1 * (h - line.z) / (0.25 * hi));
}
vec3 snowLineAt(highp ivec2 p) {
  highp int s = uSnowWin.z - 1;
  return texelFetch(uSnowLines, clamp(p, ivec2(0), ivec2(s)), 0).rgb;
}
// the snowline at a pixel-local point: the lattice's bilinear between the four points about it (snowCoverHost.js lineAt)
vec3 snowLine(vec2 local) {
  vec2 rel = vec2(uEcoOrigin.xy - uSnowWin.xy) + local / ${N(rt)};   // world tiles from the window's first point, x east, z north
  vec2 q = vec2(rel.x, -rel.y) / uSnowSet.z;
  vec2 fl = floor(q);
  highp ivec2 i = ivec2(fl);
  vec2 u = q - fl;
  vec3 a = snowLineAt(i), b = snowLineAt(i + ivec2(1, 0)), c = snowLineAt(i + ivec2(0, 1)), d = snowLineAt(i + ivec2(1, 1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float snowCover(vec2 local, float y, vec2 gx, vec2 gy) {
  if (uSnowSet.y < 0.5) return 0.0;   // off the lane: one uniform test
  float c = snowAtHeight(snowLine(local), y + uSnowSet.x);   // SNOW-FACE: a steep face keeps it (SNOW_GROUND)
  if (c <= 0.0 || c >= 1.0) return c;
  vec2 lt = local / ${N(rt)};
  // AUDIT PRECIP GROUND-8: the patches band-limited by the fragment's footprint (gx, gy: tiles a screen pixel - the
  // tile's own gradient, GRAIN1's) - an octave whose cell the footprint reaches is its mean, and what the patches no
  // longer resolve is their mean, the share itself: the distant snowline stands still as the eye moves
  float fw = max(length(gx), length(gy)), p = 0.0, keep = 0.0;
${t.map((e,t)=>`  { float a = clamp(${N(j.fade[0])} - ${N(j.fade[1])} * fw / ${N(e.cell)}, 0.0, 1.0); p += ${N(e.weight)} * mix(0.5, snowNoise(lt, ${e.cell}, ${j.salt+t}u), a); keep += ${N(e.weight)} * a; }`).join(`
`)}
  if (keep <= 0.0) return c;
  p = clamp((p - 0.5) * 2.2 + 0.5, 0.0, 1.0);   // the sum's middle widened, so a half cover is half the ground
  return mix(c, smoothstep(${N(-e)}, ${N(e)}, ${N(-e)} + ${N(1+2*e)} * c - p), keep);
}
// AUDIT PRECIP GROUND-9: the share of the ground a snow lying ON it may take (the Snowfall mod's surface,
// render/snowfallGlsl.js): the ground's own cover on the snow lane - never a drift on green grass - and the whole ground
// off it, where DFU's winter dresses every tile and the mod's own gate asks the season
float snowLaid(vec2 local, float y, vec2 gx, vec2 gy) {
  return uSnowSet.y < 0.5 ? 1.0 : snowCover(local, y, gx, gy);
}
`}function at(e=``){return`${it()}
vec3 snowGround(vec3 bare, vec4 ew, float c, vec3 tl, vec2 gx, vec2 gy) {
  if (c <= 0.0) return bare;
  vec3 white = ${e}(textureGrad(uTileArr, vec3(tl.xy, tl.z + float(uSnowArr.x)), gx, gy).rgb);
  if (ew.x < 1.0) {
    vec3 cw = white * ew.x;
    if (ew.y > 0.0) cw += ew.y * ${e}(textureGrad(uEcoArr1, vec3(tl.xy, tl.z + float(uSnowArr.y)), gx, gy).rgb);
    if (ew.z > 0.0) cw += ew.z * ${e}(textureGrad(uEcoArr2, vec3(tl.xy, tl.z + float(uSnowArr.z)), gx, gy).rgb);
    if (ew.w > 0.0) cw += ew.w * ${e}(textureGrad(uEcoArr3, vec3(tl.xy, tl.z + float(uSnowArr.w)), gx, gy).rgb);
    white = cw;
  }
  return mix(bare, white, c);
}
`}const P=Object.freeze([46,47,55]),ot=P[0],F=Object.freeze({soft:.07,wander:Object.freeze([Object.freeze({cells:32,amp:.12}),Object.freeze({cells:128,amp:.06}),Object.freeze({cells:512,amp:.05})]),salt:213});F.soft+F.wander.reduce((e,t)=>e+t.amp,0);const st=Object.freeze((()=>{let t=[0,0];for(let n=0;n<64;n++){let r=!1;for(let t=0;t<4;t++)e[n<<2|t]&&(r=!0);r&&(t[n>>5]=(t[n>>5]|1<<(n&31))>>>0)}return t})()),I=e=>Number.isInteger(e)?`${e}.0`:String(e),ct=.2,lt=1.6,ut=Object.freeze([.96,.995]),dt=.22;`${P[0]}${P[1]}${P[2]}${I(2.5)}${I(6)}${I(ct)}${I(.5)}${I(70)}${I(8)}${I(ut[0])}${I(ut[1])}${I(M)}${I(.45)}${I(dt)}${I(dt)}${I(ct)}${I(40)}${I(64)}${I(lt)}${I(lt*1.35)}${I(1.2)}${I(10)}${I(5)}${I(.45)}${I(.65)}`,Object.freeze([.3,.8]);const L=.25,ft=.7,pt=.02,R=e=>Number.isInteger(e)?`${e}.0`:String(e),mt=.6,z=Object.freeze([-12,4]),B=Object.freeze([-2,2]),ht=65535,V=Object.freeze((()=>{let e=[];for(let t=0;t<10;t++){let n=+(.3+.18*t).toFixed(2),r=+(.012*(t+1)*(t%2?-1:1)).toFixed(3);e.push([r,n],[-r,-n])}for(let t=0;t<4;t++){let n=.25*(t+1),r=+((.4+.05*t)*(t%2?1:-1)).toFixed(2);e.push([n,r],[-n,-r])}return e.map(e=>Object.freeze(e))})());Object.freeze([[-1,-1],[1,-1],[-1,1],[1,1]].map(e=>Object.freeze(e)));const H=`
uniform highp sampler2D uPrevDepth;   // AUDIT-VC7 (G2): a depth, at a depth's precision
uniform mat4 uPrevVP;
uniform vec4 uPrevProjInfo;   // the previous frame's projection terms (viewDist)
uniform vec4 uContactParams;  // x length, y thickness, z floor, w 1 = on
// DISC7: the previous frame's WORLD RECT in the canvas, normalised (x, y, w, h). uPrevVP's clip space covers the
// world viewport, and the depth it was written under is the whole canvas - a docked large HUD takes the bottom of it.
// Every other screen pass maps through its rect (DEPTH_GLSL's depthAt); this block read the canvas as if the rect
// were all of it, so under the docked bar every sample came from the wrong row and near the bottom from the bar's
// cleared strip. The bounds tests stay in the rect's own [0,1].
uniform vec4 uPrevRect;
vec2 prevDepthUV(vec2 wuv) { return uPrevRect.xy + wuv * uPrevRect.zw; }
float contactShadow(vec3 wp, vec3 n, vec3 toLight, float dist) {
  if (uContactParams.w <= 0.0) return 1.0;
  float len = min(dist, uContactParams.x);
  vec3 start = wp + n * ${R(pt)};
  // F3: THE SURFACE MUST HAVE BEEN THERE. The march reads LAST frame's depth,
  // and a wall just revealed round a corner was not in it: its pixels
  // reproject onto the corner's near face, every sample lands "behind" it,
  // and the whole wall wore a shadow that swam with the turn. So the point
  // itself is reprojected first, and only a point the previous frame saw
  // where it stands is marched.
  vec4 c0 = uPrevVP * vec4(start, 1.0);
  if (c0.w <= 0.0) return 1.0;
  vec2 uv0 = c0.xy / c0.w * 0.5 + 0.5;
  if (uv0.x < 0.0 || uv0.x > 1.0 || uv0.y < 0.0 || uv0.y > 1.0) return 1.0;
  float z0 = texture(uPrevDepth, prevDepthUV(uv0)).r * 2.0 - 1.0;
  // LA-POST6: "where it stands" is the surface's own tolerance, not the occluder thickness (0.8 let a wall revealed
  // within 80 cm behind a pillar through, into the pillar's shadow): AIR_CONTACT_SELF, plus the depth one texel of the
  // previous image spans on this surface - its view distance times the texel's tangent (the rect's rows through the
  // projection's focal term) times the tangent of its slope to the eye, capped at AIR_CONTACT_SLOPE_MAX; LA-AUDIT B1: and
  // the lift the start stands off the surface, seen along the ray
  float ct = max(abs(dot(n, normalize(uCamPos - wp))), ${R(1/16)});
  float texelTan = 2.0 / (abs(uPrevProjInfo.y) * uPrevRect.w * float(textureSize(uPrevDepth, 0).y));
  float tol = ${R(.05)} + ${R(pt)} / ct + c0.w * texelTan * sqrt(1.0 - ct * ct) / ct;
  if (abs(c0.w - uPrevProjInfo.w / (z0 + uPrevProjInfo.z)) > tol) return 1.0;
  // LA-POST6: the steps are start + toLight * (len * i / steps) and a projection is linear in its point, so step i's
  // clip position is c0 + i * dc - one product for the march where there was one a step
  vec4 dc = uPrevVP * vec4(toLight * (len / ${R(4)}), 0.0);
  float occ = 0.0;
  for (int i = 1; i <= 4; i++) {
    vec4 c = c0 + dc * float(i);
    if (c.w <= 0.0) break;
    vec2 uv = c.xy / c.w * 0.5 + 0.5;
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) break;
    float z = texture(uPrevDepth, prevDepthUV(uv)).r * 2.0 - 1.0;
    float sceneDist = uPrevProjInfo.w / (z + uPrevProjInfo.z);
    float behind = c.w - sceneDist;   // c.w is the point's view distance under that projection
    // LA-POST6: A CLAIM, NOT A VERDICT. Each step was all or nothing off one NEAREST texel - the floor at 0.02 behind,
    // nothing at 0.019 or past the thickness - so a contact shadow's edge flipped whole as the texels under the steps
    // changed. A step claims a share now: rising over AIR_CONTACT_RAMP past the 0.02, easing out over the thickness's
    // last quarter; the strongest claim darkens toward the floor
    occ = max(occ, smoothstep(0.02, ${R(.1)}, behind) * (1.0 - smoothstep(uContactParams.y * 0.75, uContactParams.y, behind)));
  }
  return mix(1.0, uContactParams.z, occ);
}
`,gt=`
float airAdaptLog2(vec4 t) {
  return (floor(t.r * 255.0 + 0.5) * 256.0 + floor(t.g * 255.0 + 0.5)) / ${R(ht)} * ${R(B[1]-B[0])} + (${R(B[0])});
}
`,_t=`
uniform highp sampler2D uAdapt;   // LA-AUDIT B5: sixteen bits, at a precision that holds them
${gt}
float elAdapt() {
  return exp2(airAdaptLog2(texture(uAdapt, vec2(0.5))));
}
`;`${gt}${R(z[0])}${R(z[1])}${z[0]}${z[1]-z[0]}`,`${gt}${Math.log2(32)}${z[1]-z[0]}${z[0]}${B[0]}${B[1]-B[0]}${R(ht)}`,`${(Math.PI/2).toFixed(7)}`,`${R(.15)}`,`${S}${R(mt)}${R(mt)}${R(mt)}${R(.3)}`;const vt=`
uniform vec2 uBloomSize;
bool occluded() {
  vec2 wuv = gl_FragCoord.xy / uBloomSize;
  return viewDist(gl_FragCoord.z) > viewDist(depthAt(wuv)) + ${R(.15)};
}
`;`${vt}${Ue}`,`${vt}`,`${V.length}${V.length}${V.map(([e,t])=>`vec2(${R(e)}, ${R(t)})`).join(`, `)}${R(L)}${R(2*L)}${R(L/2)}${R(L)}${V.length}${R(V.length)}`;const yt=2048,bt=Object.freeze([12,48,240]),xt=2.5;Object.freeze(/* @__PURE__ */ new Set([216]));const St=.04;typeof window<`u`&&(window.__DF_SHADOW_TUNING={steady:!0,override:null,debug:!1,debugForce:null,selfLamps:null,calmForce:null,facePrepass:!0,sunPrepass:!0,volumeMemo:!0,moverDirect:!0,loUnread:!0}),Object.freeze([0,0,0]),bt.map(e=>c(e,e,0,1200));const Ct=Object.freeze([[[1,0,0],[0,-1,0]],[[-1,0,0],[0,-1,0]],[[0,1,0],[0,0,1]],[[0,-1,0],[0,0,-1]],[[0,0,1],[0,-1,0]],[[0,0,-1],[0,-1,0]]]);function wt(e){let[t,n]=Ct[e],r=[-t[0],-t[1],-t[2]],i=[n[1]*r[2]-n[2]*r[1],n[2]*r[0]-n[0]*r[2],n[0]*r[1]-n[1]*r[0]];return{x:i,y:[r[1]*i[2]-r[2]*i[1],r[2]*i[0]-r[0]*i[2],r[0]*i[1]-r[1]*i[0]]}}function Tt(){let e=e=>`vec3(${e.map(e=>e.toFixed(1)).join(`, `)})`,t=[],n=[];for(let r=0;r<6;r++){let i=wt(r);t.push(e(i.x)),n.push(e(i.y))}return`const vec3 FACE_X[6] = vec3[6](${t.join(`, `)});\nconst vec3 FACE_Y[6] = vec3[6](${n.join(`, `)});`}const U=`
precision highp sampler2DArrayShadow;
uniform sampler2DArrayShadow uSunShadow;
uniform mat4 uSunVP[3];
uniform vec4 uSunOrigin;          // TV1: xyz the point the cascades were rendered about, w 1 = set (0: uCamPos, the old law)
uniform vec4 uSunShadowParams;    // x y z the three cascades' radii, w 1 = on (EL7: three)
uniform vec4 uSunTexel;           // x y z the cascades' texel size (world)
uniform sampler2DArrayShadow uPointShadow;   // EL5: six face layers per caster
uniform vec4 uPointShadowParams[12];  // xyz the light, w its far plane (0 = off)
uniform int uShadowIndex[12];         // the lantern each caster's layers belong to, -1 for none
uniform int uCasterOf[48];              // EL8: light i's caster slot, -1 for none - one lookup (DISC15: SHADOW_POINT_CASTERS + j for lo slot j)
uniform sampler2DArrayShadow uPointShadowLo;                 // DISC15: the lo tier - six layers per slot, the room's static casters
${Tt()}
// EL5: the cube's face of direction d by its major axis (m, the distance along it), and d's uv on that face by the
// face's basis (pointFaceMatrices' own lookAt axes). AUDIT 68 S17-shadowpass-layer-dup: the four readers' one pick.
vec2 cubeFaceUv(vec3 d, out int face, out float m) {
  vec3 a = abs(d);
  if (a.x >= a.y && a.x >= a.z) { face = d.x > 0.0 ? 0 : 1; m = a.x; }
  else if (a.y >= a.z) { face = d.y > 0.0 ? 2 : 3; m = a.y; }
  else { face = d.z > 0.0 ? 4 : 5; m = a.z; }
  return vec2(dot(FACE_X[face], d), dot(FACE_Y[face], d)) / max(m, 1e-4) * 0.5 + 0.5;
}
// LA-SHADOW2: cascade c's lookup at wp - the whole of what sunShadowTap did for the one cascade it picked
float sunCascadeTap(int c, vec3 wp, vec3 n, bool soft, float h) {
  float texel = c == 0 ? uSunTexel.x : c == 1 ? uSunTexel.y : uSunTexel.z;
  mat4 vp = c == 0 ? uSunVP[0] : c == 1 ? uSunVP[1] : uSunVP[2];
  vec4 lp = vp * vec4(wp + n * texel * 1.5, 1.0);
  vec3 p = lp.xyz / lp.w * 0.5 + 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0) return 1.0;
  float ref = p.z - 0.00005;   // AUDIT-EL F15: ~0.06 world units over the 1200-unit box (0.0004 was half a unit - feet floated off their shadows)
  // AUDIT FLICKER S1: A FLAT'S OWN CARD. The sun replay draws each flat as an upright card through the very base it
  // reads at (EL2), and the sun is not level: the card above the read point stands nearer the light by tan(elevation)
  // a unit up, and the kernel reaches ${xt} texels up it - past the constant bias once that reach
  // times tan(e) passes it, by a share the sun's turn slides texel by texel (a tree stepped a third of its sun in one
  // frame, and chattered on the far cascade's redraws). A flat's read is lowered by what its own card could hold over
  // it: the kernel's reach up the card (tan(e) a texel), never more than the card above the point holds (h, the
  // flat's height: sin(e) a unit up it).
  if (soft && h > 0.0) {
    vec3 zr = vec3(vp[0][2], vp[1][2], vp[2][2]);
    float zl = length(zr);
    vec3 toSun = -zr / max(zl, 1e-6);
    float sinE = max(toSun.y, 0.0);
    ref -= min(${xt} * texel * sinE / max(length(toSun.xz), 1e-3), max(h - 0.5, 0.0) * sinE) * 0.5 * zl;
  }
  float texelUv = 1.0 / ${yt}.0;   // AUDIT-EL F17: not 'step' - a built-in's name
  // PERF-SUN: the far cascade takes ONE tap, which the sampler already
  // makes a hardware 2x2 (COMPARE_REF_TO_TEXTURE + LINEAR). Its texel is
  // 23 cm - about two pixels at a hundred metres - so the eight extra
  // samples soften nothing the eye can resolve, over most of an outdoor
  // screen. The near cascades keep the kernel: that is EL7's contact
  // hairline, at a texel of 1.2 cm.
  //
  // TREES1 (2026-09-19, Mac: "there's this weird darkening effect
  // happening to trees"): UNLESS THE CALLER IS A FLAT. The trade above
  // is an ANTIALIASING one, and it only holds for a surface that shades
  // PER FRAGMENT - the terrain and the meshes, where neighbouring pixels
  // smooth a coarse filter whatever this returns. A flat is not like
  // that. It reads ONE value at its base and wears it over the whole
  // sprite (EL2: a sprite sampled at its own fragment would shadow
  // itself), so the kernel is not softening an edge there - it is the
  // only gradation the tree has. With one tap a tree whose foot sits
  // near a shadow edge flips between fully lit and fully dark, and jumps
  // again at the cascade boundary as you walk toward it. Flats keep the
  // kernel at every distance, and they are a thin slice of the frame's
  // fragments beside the ground, so nearly all of the saving stands.
  if (!soft && c >= 2) return texture(uSunShadow, vec4(p.xy, float(c), ref));
  // PERF-EXT5 (2026-09-25, the players' "fps issues in the exterior but
  // fine in the interior" and "me too my friend.. don't know why. I got a
  // RX6600"): THE 3x3 KERNEL IN FOUR TAPS, THE SAME WEIGHTS. It was nine
  // hardware 2x2s one texel apart. Per axis they weigh the four texels
  // under them [1-f, 1, 1, f] (f the sample's fraction past a texel
  // centre), and two bilinear taps give exactly that: one over the first
  // pair at weight 2-f, set 1/(2-f) of the way into it, and one over the
  // last pair at weight 1+f, set f/(1+f) in. The kernel is separable, so
  // four taps are the nine - the same texels, the same weights, equal in
  // exact arithmetic. What moves: the hardware quantises each tap's
  // sub-texel fraction (8 bits on the players' D3D11-class cards), and the
  // four taps quantise other fractions than the nine did - under a 255th
  // of the sun's light, in a penumbra only (0.93 of one at worst over the
  // provers' random maps; test/render/perfexta.test.js's twin holds it under
  // one), 2 of 518,400 pixels by one step on SwiftShader.
  // Five fetches a fragment gone: every flat by day, and every lit
  // fragment of the near cascades.
  vec2 st = p.xy * ${yt}.0 - 0.5;
  vec2 b = floor(st), f = st - b;
  vec2 wA = 2.0 - f, wB = 1.0 + f;
  vec2 tA = (b - 0.5 + 1.0 / wA) * texelUv, tB = (b + 1.5 + f / wB) * texelUv;
  float lc = float(c);
  float lit = wA.x * wA.y * texture(uSunShadow, vec4(tA.x, tA.y, lc, ref)) + wB.x * wA.y * texture(uSunShadow, vec4(tB.x, tA.y, lc, ref))
    + wA.x * wB.y * texture(uSunShadow, vec4(tA.x, tB.y, lc, ref)) + wB.x * wB.y * texture(uSunShadow, vec4(tB.x, tB.y, lc, ref));
  return lit / 9.0;
}
// LA-SHADOW2 (2026-09-27, Mac: "a deep audit on the enhanced lighting system, look for flickering issues"): THE
// CASCADES HAND OVER IN A BAND, AND THE LAST ONE FADES OUT. The pick was a hard line at nine tenths of each radius:
// a shadow crossing it changed its texel four- or fivefold, its normal offset with it (the edge stepped sideways by
// centimetres) and, at the far line, its kernel - a ring about the player that popped every shadow it swept over as
// they walked, and a tree's whole sprite with it (a flat reads one value at its foot). Past the far box the shadows
// stopped at its square edge, a line that turned with the sun. Now the last SUN_CASCADE_BAND of each cascade's reach
// mixes in the next one, which covers it whole, and the far cascade's last stretch fades to lit by distance - a
// circle, not the box's turning square. Two lookups only in the band.
float sunShadowTap(vec3 wp, vec3 n, bool soft, float h) {
  if (uSunShadowParams.w <= 0.0) return 1.0;
  float d = length(wp - (uSunOrigin.w > 0.5 ? uSunOrigin.xyz : uCamPos));   // TV1: picked about the point the cascades stand on - the travel view's traveller, else the eye
  int c = d < uSunShadowParams.x * 0.9 ? 0 : d < uSunShadowParams.y * 0.9 ? 1 : 2;
  float r = c == 0 ? uSunShadowParams.x : c == 1 ? uSunShadowParams.y : uSunShadowParams.z;
  float t = smoothstep(r * ${.7.toFixed(2)}, r * 0.9, d);   // 0 short of the band, 1 at the handover
  if (c == 2) return t >= 1.0 ? 1.0 : mix(sunCascadeTap(2, wp, n, soft, h), 1.0, t);
  float lit = sunCascadeTap(c, wp, n, soft, h);
  return t > 0.0 ? mix(lit, sunCascadeTap(c + 1, wp, n, soft, h), t) : lit;
}
/** A surface that shades per fragment: the cheap tap past SHADOW_PCF_CASCADES. */
float sunShadowAt(vec3 wp, vec3 n) { return sunShadowTap(wp, n, false, 0.0); }
/** A FLAT, which reads once for a whole sprite: the kernel at every distance (TREES1). AUDIT FLICKER S1: h its
 *  height, whose own card the read is kept off. */
float sunShadowSoftAt(vec3 wp, vec3 n, float h) { return sunShadowTap(wp, n, true, h); }
// the face's depth of a point whose major-axis distance is m (cubeDepthRef in shadowPass.js)
float cubeDepthOfM(float m, float far) {
  float near = 0.1;
  m = max(m, near);
  float ndc = (far + near) / (far - near) - (2.0 * far * near) / ((far - near) * m);
  return ndc * 0.5 + 0.5;
}
// EL5: caster k's shadow at wp - the cube's face by the major axis, the face's
// uv by its basis (pointFaceMatrices' own lookAt axes), the layer k * 6 + face
float pointShadowAt(int k, vec3 wp, vec3 n) {
  vec4 P = uPointShadowParams[k];
  float far = P.w;
  if (far <= 0.0) return 1.0;
  vec3 d = (wp + n * 0.05) - P.xyz;
  int face; float m;
  vec2 uv = cubeFaceUv(d, face, m);
  float layer = float(k * 6 + face);
  // AUDIT-EL F15: THE BIAS IS IN WORLD UNITS - the depth is hyperbolic, and a
  // constant 0.002 off it was half a unit at five units and four at fifteen:
  // an occluder within four units of a wall cast nothing near a lantern's range
  float ref = cubeDepthOfM(m - ${St}, far);
  float t = 1.5 / 512.0;
  float lit = texture(uPointShadow, vec4(uv, layer, ref));
  lit += texture(uPointShadow, vec4(uv + vec2(t, 0.0), layer, ref)) + texture(uPointShadow, vec4(uv - vec2(t, 0.0), layer, ref))
       + texture(uPointShadow, vec4(uv + vec2(0.0, t), layer, ref)) + texture(uPointShadow, vec4(uv - vec2(0.0, t), layer, ref));
  return lit / 5.0;
}
// VOL1: caster k's shadow at a point IN THE AIR - one tap, no normal (a march has no surface to bias against, and
// the blur after it smooths what the kernel would); the face and its uv exactly as pointShadowAt finds them
float pointShadowOne(int k, vec3 wp) {
  vec4 P = uPointShadowParams[k];
  float far = P.w;
  if (far <= 0.0) return 1.0;
  vec3 d = wp - P.xyz;
  int face; float m;
  vec2 uv = cubeFaceUv(d, face, m);
  return texture(uPointShadow, vec4(uv, float(k * 6 + face), cubeDepthOfM(m - ${St}, far)));
}
// DISC15: light L's shadow from its lo map j, drawn to far (LA-SHADOW4: the caster table's word carries it) -
// pointShadowAt's face and uv on the lo array, the normal offset and the bias held to a texel of it (a 256 face's
// texel is twice a 512's)
float pointShadowLoAt(int j, float far, vec4 L, vec3 wp, vec3 n) {
  vec3 d0 = wp - L.xyz;
  float texel = 2.0 * max(max(abs(d0.x), abs(d0.y)), abs(d0.z)) / 256.0;
  vec3 d = d0 + n * max(0.05, 1.5 * texel);
  int face; float m;
  vec2 uv = cubeFaceUv(d, face, m);
  float layer = float(j * 6 + face);
  float ref = cubeDepthOfM(m - max(${St}, texel), far);
  float t = 1.5 / 256.0;
  float lit = texture(uPointShadowLo, vec4(uv, layer, ref));
  lit += texture(uPointShadowLo, vec4(uv + vec2(t, 0.0), layer, ref)) + texture(uPointShadowLo, vec4(uv - vec2(t, 0.0), layer, ref))
       + texture(uPointShadowLo, vec4(uv + vec2(0.0, t), layer, ref)) + texture(uPointShadowLo, vec4(uv - vec2(0.0, t), layer, ref));
  return lit / 5.0;
}
// DISC15: the same IN THE AIR - one tap, no normal (pointShadowOne's shape)
float pointShadowLoOne(int j, float far, vec4 L, vec3 wp) {
  vec3 d = wp - L.xyz;
  int face; float m;
  vec2 uv = cubeFaceUv(d, face, m);
  float texel = 2.0 * m / 256.0;
  return texture(uPointShadowLo, vec4(uv, float(j * 6 + face), cubeDepthOfM(m - max(${St}, texel), far)));
}
// DISC15: caster k of the light at L (uCasterOf's word): a 512 slot below SHADOW_POINT_CASTERS, a lo slot past it;
// LA-SHADOW4: the slot is the word's low byte, and a lo map's far the quanta above it (casterWord)
float casterShadowAt(int k, vec4 L, vec3 wp, vec3 n) {
  int s = k & 255;
  return s < 12 ? pointShadowAt(s, wp, n) : pointShadowLoAt(s - 12, float(k >> 8) * 4.0, L, wp, n);
}
float casterShadowOne(int k, vec4 L, vec3 wp) {
  int s = k & 255;
  return s < 12 ? pointShadowOne(s, wp) : pointShadowLoOne(s - 12, float(k >> 8) * 4.0, L, wp);
}
// EL5: light i's shadow - its caster's, if it has one this frame (EL8: by the table, one lookup; DISC15: either tier)
float shadowOfLight(int i, vec4 L, vec3 wp, vec3 n) {
  int k = uCasterOf[i];
  return k >= 0 ? casterShadowAt(k, L, wp, n) : 1.0;
}
`,Et=.12;Object.freeze([1,.42,.1]);const Dt=Object.freeze([.62,.4,1]),Ot=e=>!!e&&e[0]>.5,kt=`
// uDissolve (x the share gone, 0 whole and 1 gone; yzw the edge's colour) is declared by each program that composes
// this block, beside its other per-batch uniforms (AUDIT 47: a unit declares what it uses, where the sweep reads it)
float dissolveGrain(vec2 uv) {
  vec2 cell = floor(uv * vec2(textureSize(uTex, 0)) * 0.5);   // two-texel grains: the art's own pixels
  float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
  return h * 0.72 + uv.y * 0.28;   // v = 0 is the feet: they go first
}
float dissolveCutAt(float x) { return x * 1.1 - 0.05; }
bool dissolveGone(vec2 uv) { return uDissolve.x > 0.0 && dissolveGrain(uv) < dissolveCutAt(uDissolve.x); }
float dissolveEdge(vec2 uv) {
  if (uDissolve.x <= 0.0) return 0.0;
  float k = 1.0 - smoothstep(0.0, 0.09, dissolveGrain(uv) - dissolveCutAt(uDissolve.x));
  return k * min(1.0, uDissolve.x * 8.0);
}
vec3 dissolveLit(vec3 lit, vec2 uv, vec3 edge) {   // edge: uDissolve.yzw in the program's own light (the lane's decoded)
  float k = dissolveEdge(uv);
  return k > 0.0 ? mix(lit, edge * 1.6, k) : lit;
}`,At=Object.freeze({own:.35,heart:.75}),jt=`
// uCrack (x the share worked, 0 whole and 1 a blow from breaking; y the pattern's seed) is declared by each program that
// composes this block, beside its other per-batch uniforms (AUDIT 47: a unit declares what it uses, where the sweep reads it)
float crackHash(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7)) + uCrack.y * 61.7) * 43758.5453); }
vec2 crackSite(vec2 c) { return c + 0.2 + 0.6 * vec2(crackHash(c), crackHash(c + vec2(31.7, 11.3))); }
float veinCrackShade(vec2 uv) {
  if (uCrack.x <= 0.0) return 1.0;
  vec2 size = vec2(textureSize(uTex, 0));
  vec2 texel = floor(uv * size) + 0.5;   // the art's own pixels: a seam is a texel wide, never a smooth line
  vec2 p = texel / ${7 .toFixed(1)};
  vec2 cell = floor(p);
  float d1 = 1e9, d2 = 1e9;
  vec2 c1 = cell, c2 = cell;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 c = cell + vec2(float(i), float(j));
      float d = length(p - crackSite(c));
      if (d < d1) { d2 = d1; c2 = c1; d1 = d; c1 = c; } else if (d < d2) { d2 = d; c2 = c; }
    }
  }
  if ((d2 - d1) * ${7 .toFixed(1)} > 1.0) return 1.0;   // not on a seam
  // the seam's turn to open: its own (the same from either side - the pair's sum and product), and how far it lies from
  // the face's heart; the share worked opens every seam whose turn has come
  float own = crackHash(c1 + c2 + c1 * c2 * 0.013);
  float heart = length(texel / size - 0.5) * 1.6;
  return uCrack.x >= own * ${At.own.toFixed(2)} + heart * ${At.heart.toFixed(2)} ? ${.3.toFixed(2)} : 1.0;
}`,W=Object.freeze({from:3700,to:6500,keep:.7,ease:8e3}),Mt=`in float vSea;
in vec3 vWorld;
in vec3 vSeaBody;
uniform vec3 uOrigin;
uniform vec3 uEye;
uniform vec3 uSkyZenith;
uniform vec3 uSkyHorizon;
uniform float uSeaF0;
uniform float uSeaLook;   // 1 with a sky to reflect (and the Enhanced water on), 0 without (the sea lit as ground, as before)
uniform float uSummitFrom;   // RED-MOUNTAIN: the streamed grid's edge, metres out - the summits' thinner air eased in past it
uniform vec2 uFogLaw;   // AUDIT FB1031 L2: the weather's law and density (horizonHazeOf), x 0 the linear ramp

float seaFresnel(float ndv, float f0) { return f0 + (0.85 - f0) * pow(1.0 - clamp(ndv, 0.0, 1.0), 5.0); }
vec3 seaSkyRefl(float ry, vec3 zenith, vec3 horizon) { return mix(horizon, zenith, clamp(0.2 + ry * 1.4, 0.0, 1.0)); }
vec3 seaLight(vec3 ambient, vec3 sunColor, float sunDiff, vec3 moonColor, float moonDiff) {
  return ambient + sunColor * (sunDiff * 0.6) + moonColor * moonDiff;
}
float seaSunLobe(float nh) { return pow(max(nh, 0.0), 180.0); }
float seaMoonLobe(float nh) { return pow(max(nh, 0.0), 220.0); }
vec3 seaGlints(vec3 sunColor, float sun, vec3 moonColor, float moon) { return sunColor * (1.6 * sun) + moonColor * (0.7 * moon); }
vec3 seaSky(vec3 lit, float ndv, vec3 zenith, vec3 horizon, float f0) {
  float F = seaFresnel(ndv, f0);
  return lit * (1.0 - F) + seaSkyRefl(ndv, zenith, horizon) * F;
}

float horizonHaze(float d, float fogStart, float fogEnd, float rimStart, float rimEnd, float hold) {
  float ramp = clamp((d - fogStart) / max(fogEnd - fogStart, 1.0), 0.0, 1.0);
  return min(min(ramp, hold) + (1.0 - hold) * smoothstep(rimStart, rimEnd, d), 1.0);
}
// AUDIT FB1031 L2: under a weather row (law.x 1 exp, 2 exp2, at density law.y) the world's own factor at the distance
// (fogGlsl.js weatherFogAt), so the far views meet the streamed ground at the grid's edge; law.x 0 is horizonHaze
float horizonHazeOf(vec2 law, float d, float fogStart, float fogEnd, float rimStart, float rimEnd, float hold) {
  if (law.x < 0.5) return horizonHaze(d, fogStart, fogEnd, rimStart, rimEnd, hold);
  float f = law.y * d;
  return 1.0 - (law.x > 1.5 ? exp(-f * f) : exp(-f));
}
${`
float summitHoldAt(float hold, float alt, float d, float from) {
  return hold * (1.0 - ${W.keep.toFixed(4)} * smoothstep(${W.from.toFixed(1)}, ${W.to.toFixed(1)}, alt) * smoothstep(from, from + ${W.ease.toFixed(1)}, d));
}`}
// RED-MOUNTAIN: the haze lies under the summits - the ring's hold eased down over ground standing over SUMMIT_HAZE.from
float summitHold(float hold, float d) { return summitHoldAt(hold, vWorld.y - uOrigin.y, d, uSummitFrom); }
vec3 ringSea(vec3 ambient, vec3 sunColor, vec3 moonColor, float sunScale) {
  vec3 V = normalize(uEye - vWorld);   // the normal is up: the facing and the reflected ray's height are V.y
  vec3 lit = vSeaBody * seaLight(ambient, sunColor, sunScale * max(uLightDir.y, 0.0), moonColor, uMoonScale * max(uMoonDir.y, 0.0));
  vec3 H = normalize(uLightDir + V);
  vec3 Hm = normalize(uMoonDir + V);
  return seaSky(lit, V.y, uSkyZenith, uSkyHorizon, uSeaF0) + seaGlints(sunColor, seaSunLobe(H.y) * sunScale, moonColor, seaMoonLobe(Hm.y) * uMoonScale);
}`,G=e=>Number.isInteger(e)?`${e}.0`:`${e}`;function Nt(e=``){let t=F.soft;return`// ROAD-LOOK (render/roadEdgeGlsl.js; the law is world/road/roadEdge.js)
uniform float uRoadEdge;   // 0: every tile its own, as DFU draws it
const highp uvec2 RE_WET = uvec2(${st[0]}u, ${st[1]}u);   // the records that carry water, 0-31 and 32-63
bool reRoad(highp uint d) { return (d >> 2u) == ${ot}u; }   // the paving: its edge tiles are the ground's side
bool reStone(highp uint d) { highp uint r = d >> 2u; return r == ${P[0]}u || r == ${P[1]}u || r == ${P[2]}u; }   // WET1d: paving + its edges
bool reTakes(highp uint d) { highp uint r = d >> 2u; return r < 56u && (((r < 32u ? (RE_WET.x >> r) : (RE_WET.y >> (r - 32u))) & 1u) == 0u); }
float reHash(highp ivec2 c, highp uint salt) {
  highp uint h = (uint(c.x) * 0x8da6b343u) ^ (uint(c.y) * 0xd8163841u) ^ (salt * 0xcb1ab31fu);
  h ^= h >> 16u; h *= 0x7feb352du; h ^= h >> 15u; h *= 0x846ca68bu; h ^= h >> 16u;
  return float(h >> 8u) * (1.0 / 16777216.0);
}
// value noise on a lattice of \`n\` cells a pixel's side, its indices taken modulo the pixel (the same on both sides of its edge)
float reNoise(vec2 p, highp int n, highp uint salt) {
  vec2 q = p * (float(n) / 128.0);
  vec2 fl = floor(q);
  highp ivec2 i = ivec2(fl);   // never negative: p is the pixel's own, 0..128
  highp ivec2 i0 = i % n, i1 = (i + 1) % n;
  vec2 fr = q - fl;
  vec2 u = fr * fr * (3.0 - 2.0 * fr);
  float a = reHash(i0, salt), b = reHash(ivec2(i1.x, i0.y), salt), c = reHash(ivec2(i0.x, i1.y), salt), d = reHash(i1, salt);
  float top = a + (b - a) * u.x, bot = c + (d - c) * u.x;
  return top + (bot - top) * u.y;
}
float reWander(vec2 p) {
  return ${F.wander.map((e,t)=>`${G(e.amp)} * (2.0 * reNoise(p, ${e.cells}, ${F.salt+t}u) - 1.0)`).join(` + `)};
}
float reNear(float d) { float w = max(0.5 - d, 0.0); return w * w / max(d * d, 1e-6); }
highp uint reCell(highp ivec2 c) { return texelFetch(uTilemap, clamp(c, ivec2(0), ivec2(127)), 0).r; }
// a cell's picture at p, mirrored about the cell's own square and turned by its own transform, at the fragment's gradient
vec3 reTexel(highp uint d, highp ivec2 c, vec2 p, vec2 dux, vec2 duy) {
  vec2 l = p - vec2(c);
  l = vec2(l.x < 0.0 ? -l.x : (l.x > 1.0 ? 2.0 - l.x : l.x), l.y < 0.0 ? -l.y : (l.y > 1.0 ? 2.0 - l.y : l.y));
  int t = int(d & 3u);
  return ${e}(textureGrad(uTileArr, vec3(ROT[t] * l + TRANS[t], float(d >> 2u)), ROT[t] * dux, ROT[t] * duy).rgb);
}
// WET1d: the stones' share at p (0 soil .. 1 paving/edges), smeared by the same corner law the picture edge uses
float roadAmt(highp uint data, vec2 p) {
  bool ra = reStone(data);
  if (uRoadEdge <= 0.0) return ra ? 1.0 : 0.0;
  highp ivec2 c = clamp(ivec2(floor(p)), ivec2(0), ivec2(127));
  vec2 fr = p - vec2(c);
  highp ivec2 sg = ivec2(fr.x < 0.5 ? -1 : 1, fr.y < 0.5 ? -1 : 1);
  highp ivec2 cb = c + ivec2(sg.x, 0), cc = c + ivec2(0, sg.y), cd = c + sg;
  bool rb = reStone(reCell(cb)), rc = reStone(reCell(cc)), rd = reStone(reCell(cd));
  if (ra == rb && ra == rc && ra == rd) return ra ? 1.0 : 0.0;
  vec2 k = floor(p + 0.5);
  vec2 s = p - (k - 0.5);
  float wxa = float(c.x) == k.x ? s.x : 1.0 - s.x, wxb = float(cb.x) == k.x ? s.x : 1.0 - s.x;
  float wya = float(c.y) == k.y ? s.y : 1.0 - s.y, wyc = float(cc.y) == k.y ? s.y : 1.0 - s.y;
  float lin = (ra ? wxa * wya : 0.0) + (rb ? wxb * wya : 0.0) + (rc ? wxa * wyc : 0.0) + (rd ? wxb * wyc : 0.0);
  return smoothstep(${G(.5-t)}, ${G(.5+t)}, lin + reWander(p));
}
vec3 roadEdge(vec3 own, highp uint data, vec2 p, vec2 gx, vec2 gy, int t) {
  if (uRoadEdge <= 0.0 || !reTakes(data)) return own;
  highp ivec2 c = clamp(ivec2(floor(p)), ivec2(0), ivec2(127));
  vec2 fr = p - vec2(c);
  highp ivec2 sg = ivec2(fr.x < 0.5 ? -1 : 1, fr.y < 0.5 ? -1 : 1);
  highp ivec2 cb = c + ivec2(sg.x, 0), cc = c + ivec2(0, sg.y), cd = c + sg;
  highp uint db = reCell(cb), dc = reCell(cc), dd = reCell(cd);
  bool ra = reRoad(data), rb = reRoad(db), rc = reRoad(dc), rd = reRoad(dd);
  if (ra == rb && ra == rc && ra == rd) return own;
  // the dual square about the nearest tile corner k: s runs 0..1 from the cells' centres west and south of it
  vec2 k = floor(p + 0.5);
  vec2 s = p - (k - 0.5);
  float wxa = float(c.x) == k.x ? s.x : 1.0 - s.x, wxb = float(cb.x) == k.x ? s.x : 1.0 - s.x;
  float wya = float(c.y) == k.y ? s.y : 1.0 - s.y, wyc = float(cc.y) == k.y ? s.y : 1.0 - s.y;
  float lin = (ra ? wxa * wya : 0.0) + (rb ? wxb * wya : 0.0) + (rc ? wxa * wyc : 0.0) + (rd ? wxb * wyc : 0.0);
  float rho = smoothstep(${G(.5-t)}, ${G(.5+t)}, lin + reWander(p));
  float mine = ra ? rho : 1.0 - rho;
  if (mine >= 1.0) return own;
  float u = min(fr.x, 1.0 - fr.x), v = min(fr.y, 1.0 - fr.y);
  float gb = (rb != ra && reTakes(db)) ? reNear(u) : 0.0;
  float gc = (rc != ra && reTakes(dc)) ? reNear(v) : 0.0;
  float gd = (rd != ra && reTakes(dd)) ? reNear(sqrt(u * u + v * v)) : 0.0;
  float gs = gb + gc + gd;
  if (gs <= 0.0) return own;
  // the coordinate's own gradient, back from the fragment's turn (ROT is orthonormal)
  vec2 dux = transpose(ROT[t]) * gx, duy = transpose(ROT[t]) * gy;
  vec3 o = vec3(0.0);
  if (gb > 0.0) o += gb * reTexel(db, cb, p, dux, duy);
  if (gc > 0.0) o += gc * reTexel(dc, cc, p, dux, duy);
  if (gd > 0.0) o += gd * reTexel(dd, cd, p, dux, duy);
  return mix(o / gs, own, mine);
}
`}const K=Object.freeze({water:0,dirt:1,grass:2,stone:3}),q=Object.freeze({soft:.08,wander:Object.freeze([Object.freeze({cells:32,amp:.16}),Object.freeze({cells:128,amp:.08}),Object.freeze({cells:512,amp:.04})]),salt:1761}),Pt=q.soft+q.wander.reduce((e,t)=>e+t.amp,0),Ft=Object.freeze([{records:n[0],a:K.water,b:K.dirt,ring:0},{records:Object.freeze([10,11,12,51]),a:K.grass,b:K.dirt,ring:1},{records:Object.freeze([15,16,17,53]),a:K.grass,b:K.stone,ring:2},{records:n[1],a:K.water,b:K.grass,ring:0},{records:n[2],a:K.water,b:K.stone,ring:0}]),It=(e,t,n)=>1|e<<1|t<<3|n<<5;function Lt(){let e=/* @__PURE__ */ new Uint16Array(256),n=t();for(let t of Ft.slice(0,3))for(let i=1;i<15;i++){let a=n[i|t.ring<<4],o=t.records.indexOf(a&63);if(o<0)throw Error(`COAST-LOOK: ring ${t.ring}'s shape ${i} wrote record ${a&63}, no transition of its family`);let s=r(a),c=It(t.a,t.b,i);if(e[s]&&e[s]!==c)throw Error(`COAST-LOOK: byte ${s} written by two shapes`);if(e[s]=c,t.ring===0)for(let t of Ft.slice(3))e[t.records[o]<<2|s&3]=It(t.a,t.b,i)}for(let t of Ft){let n=t.records[3];for(let t of[2,3])e[n<<2|t]||(e[n<<2|t]=e[n<<2|t-2])}return e}const Rt=Lt();function zt(e=Rt){let t=/* @__PURE__ */ new Uint32Array(128);for(let n=0;n<256;n++)t[n>>1]=(t[n>>1]|(e[n]&65535)<<(n&1)*16)>>>0;return t}const Bt=Object.freeze({line:.875,reach:.12}),Vt=Bt.reach/(Pt-q.soft),J=e=>Number.isInteger(e)?`${e}.0`:`${e}`;function Ht(){return`// COAST-LOOK's wander (render/groundEdgeGlsl.js; the law is world/terrain/groundEdge.js)
uniform float uGroundEdge;   // 0: every tile its own, as DFU draws it
float geWander(vec2 p) {
  if (uGroundEdge <= 0.0) return 0.0;
  p = max(p, vec2(0.0));   // the lattice's index is never negative
  return ${q.wander.map((e,t)=>`${J(e.amp)} * (2.0 * reNoise(p, ${e.cells}, ${q.salt+t}u) - 1.0)`).join(` + `)};
}`}function Ut(){return`const highp uint GE_KINDS[128] = uint[128](${[...zt()].map(e=>`${e}u`).join(`, `)});
highp uint geEntry(highp uint d) { return (GE_KINDS[int(d >> 1u)] >> ((d & 1u) * 16u)) & 65535u; }`}function Wt(e=``){let t=q.soft;return`${Ht()}
${Ut()}
bool groundMix(highp uint d, vec2 f, vec2 p, out highp uint a, out highp uint b, out float s) {
  a = 0u; b = 0u; s = 0.0;
  if (uGroundEdge <= 0.0) return false;
  highp uint e = geEntry(d);
  if (e == 0u) return false;
  a = (e >> 1u) & 3u; b = (e >> 3u) & 3u;
  highp uint m = (e >> 5u) & 15u;
  float c = mix(mix(float(m & 1u), float((m >> 1u) & 1u), f.x), mix(float((m >> 2u) & 1u), float((m >> 3u) & 1u), f.x), f.y);
  s = smoothstep(${J(.5-t)}, ${J(.5+t)}, c + geWander(p));
  return true;
}
vec3 geBase(highp uint k, vec2 f, vec2 dux, vec2 duy) { return ${e}(textureGrad(uTileArr, vec3(f, float(k)), dux, duy).rgb); }
bool coastCut(vec2 p, inout uint data, inout int layer, inout int t, inout vec2 tileUV, inout vec2 tuv, inout vec2 gx, inout vec2 gy) {
  if (data != 255u) return false;   // a cell the mod kept is never cut
  highp ivec2 c = clamp(ivec2(floor(p)), ivec2(0), ivec2(127));
  vec2 fr = p - vec2(c);
  highp ivec2 sg = ivec2(fr.x < 0.5 ? -1 : 1, fr.y < 0.5 ? -1 : 1);
  highp ivec2 cb = c + ivec2(sg.x, 0), cc = c + ivec2(0, sg.y), cd = c + sg;
  highp uint db = reCell(cb), dc = reCell(cc), dd = reCell(cd);
  bool kb = db == 255u, kc = dc == 255u, kd = dd == 255u;
  if (kb && kc && kd) return true;
  // the dual square about the nearest tile corner k: s runs 0..1 from the cells' centres west and south of it
  vec2 k = floor(p + 0.5);
  vec2 q = p - (k - 0.5);
  float wxa = float(c.x) == k.x ? q.x : 1.0 - q.x, wxb = float(cb.x) == k.x ? q.x : 1.0 - q.x;
  float wya = float(c.y) == k.y ? q.y : 1.0 - q.y, wyc = float(cc.y) == k.y ? q.y : 1.0 - q.y;
  float lin = wxa * wya + (kb ? wxb * wya : 0.0) + (kc ? wxa * wyc : 0.0) + (kd ? wxb * wyc : 0.0);
  if (lin + ${J(Vt)} * geWander(p) > ${J(Bt.line)}) return true;
  // kept: the nearest kept cell across this corner - its x or y neighbour (the nearer edge first), else the diagonal
  float u = min(fr.x, 1.0 - fr.x), v = min(fr.y, 1.0 - fr.y);
  highp ivec2 n = cd; highp uint dn = dd;
  if (u <= v) { if (!kb) { n = cb; dn = db; } else if (!kc) { n = cc; dn = dc; } }
  else { if (!kc) { n = cc; dn = dc; } else if (!kb) { n = cb; dn = db; } }
  // the coordinate's own gradient, back from the cut byte's turn (ROT is orthonormal), turned by the kept cell's
  vec2 dux = transpose(ROT[t]) * gx, duy = transpose(ROT[t]) * gy;
  data = dn; layer = int(dn >> 2u); t = int(dn & 3u);
  vec2 l = p - vec2(n);
  l = vec2(l.x < 0.0 ? -l.x : (l.x > 1.0 ? 2.0 - l.x : l.x), l.y < 0.0 ? -l.y : (l.y > 1.0 ? 2.0 - l.y : l.y));
  tileUV = l; tuv = ROT[t] * l + TRANS[t]; gx = ROT[t] * dux; gy = ROT[t] * duy;
  return false;
}
`}const Gt=Object.freeze([.62,.6,.52]),Kt=`
uniform float uWaterBed;       // WATER-NEXT 2: 1 where the enhanced water lies over this ground
uniform uvec4 uBedMask[8];     // the draw's water corners, packed as the water's own uWaterMask
// SHORE-SILT: tl/gx/gy the ground's own texel of this tile (its layer, turned) - a shore's art paints its water past
// the corner table's line, and that paint goes under the silt too (its mask in the layer's alpha, world/puddleMask.js
// markShoreWater), or a bank is freckled with flat blue where neither the bed nor the sheet reaches. Answers the bed's
// share and, of it, the FRINGE's - the art's water past the sheet, which no water darkens: drawn as wet mud, not silt.
// AUDIT PRECIP GROUND-5: under the snow (\`snowC\`, the ground's cover - render/snowCoverGlsl.js) the art's water is the
// texel's it wears there: the summer record's mask walked to its winter record's (uSnowArr.x layers on) by the cover
// COAST-LOOK: \`blended\` a tile the ground drew as its two kinds - its line wanders at \`p\` as the sheet's, its art no fringe
vec2 bedCover(uint data, vec2 f, vec2 p, vec3 tl, vec2 gx, vec2 gy, float snowC, bool blended) {
  if (uWaterBed < 0.5) return vec2(0.0);
  uint rec = data >> 2u;
  if (${i.map(e=>`rec == ${e}u`).join(` || `)}) return vec2(0.0);
  uvec4 v = uBedMask[data >> 5u];
  uint j = (data >> 3u) & 3u;
  uint word = j == 0u ? v.x : (j == 1u ? v.y : (j == 2u ? v.z : v.w));
  uint m = (word >> ((data & 7u) * 4u)) & 15u;
  if (m == 0u) return vec2(0.0);
  float c = mix(mix(float(m & 1u), float((m >> 1u) & 1u), f.x), mix(float((m >> 2u) & 1u), float((m >> 3u) & 1u), f.x), f.y);
  float k = smoothstep(0.3, 0.7, c - (blended ? geWander(p) : 0.0));
  float art = 0.0;
  if (m != 15u && k < 1.0 && !blended) {
    float a = textureGrad(uTileArr, tl, gx, gy).a;
    if (snowC > 0.0) a = mix(a, textureGrad(uTileArr, vec3(tl.xy, tl.z + float(uSnowArr.x)), gx, gy).a, snowC);
    art = smoothstep(0.3, 0.7, a);
  }
  return vec2(max(k, art), max(art - k, 0.0));
}`,qt=(e=e=>e)=>`vec2 bedK = bedCover(data, tileUV, unwrapped, vec3(tuv, float(layer)), gx, gy, snowC, ge);
  if (bedK.x > 0.0) {   // WATER-NEXT 2: under the water, a bed
    vec3 silt = ${e(`textureGrad(uTileArr, vec3(tuv, ${1 .toFixed(1)}), gx, gy).rgb`)} * vec3(${Gt.map(e=>e.toFixed(2)).join(`, `)});
    silt = mix(silt, vec3(dot(silt, vec3(0.299, 0.587, 0.114))) * ${.62.toFixed(2)}, ${.8.toFixed(2)} * bedK.y);   // SHORE-SILT: the fringe past the sheet is wet mud - darker, greyer
    tex = mix(tex, silt, bedK.x);
  }`,Y=Object.freeze({band:96,warp:Object.freeze([Object.freeze({cell:64,amp:48}),Object.freeze({cell:8,amp:16})]),patch:Object.freeze([Object.freeze({cell:8,weight:.65}),Object.freeze({cell:2,weight:.35})]),stretch:2,edge:.06,row0:512,saltX:101,saltZ:211}),Jt=Y.band+Y.warp.reduce((e,t)=>e+t.amp,0);Object.freeze([3,4,5]);const X=e=>Number.isInteger(e)?`${e}.0`:`${e}`;function Yt(e=``){let[t,n]=Y.warp,[r,i]=Y.patch,a=Y.edge;return`// ECOTONE1 (render/ecotoneGlsl.js; the law is world/ecotone.js)
uniform sampler2DArray uEcoArr1;
uniform sampler2DArray uEcoArr2;
uniform sampler2DArray uEcoArr3;
uniform highp ivec4 uEcoSide;     // the W, E, S, N neighbours' sets: 0 the pixel's own, 1-3 uEcoArr1-3
uniform highp ivec4 uEcoCorner;   // the SW, SE, NW, NE neighbours'
uniform highp ivec3 uEcoOrigin;   // the pixel's first world tile (x east, z north of row ${Y.row0}); z 1 when a neighbour's set differs
// HIGHP, every integer here: a fragment stage's ints and uints are mediump unless they say, and a phone's mediump int is
// sixteen bits - a world tile runs to 128,000 and the hash wraps at 2^32
float ecoHash(highp ivec2 c, highp uint salt) {
  highp uint h = (uint(c.x) * 0x8da6b343u) ^ (uint(c.y) * 0xd8163841u) ^ (salt * 0xcb1ab31fu);
  h ^= h >> 16u; h *= 0x7feb352du; h ^= h >> 15u; h *= 0x846ca68bu; h ^= h >> 16u;
  return float(h >> 8u) * (1.0 / 16777216.0);
}
float ecoNoise(vec2 lt, highp int cell, highp uint salt) {
  vec2 q = lt / float(cell);
  vec2 fl = floor(q);
  highp ivec2 i = uEcoOrigin.xy / cell + ivec2(fl);
  vec2 fr = q - fl;
  vec2 u = fr * fr * (3.0 - 2.0 * fr);
  float a = ecoHash(i, salt), b = ecoHash(i + ivec2(1, 0), salt), c = ecoHash(i + ivec2(0, 1), salt), d = ecoHash(i + ivec2(1, 1), salt);
  float top = a + (b - a) * u.x, bot = c + (d - c) * u.x;
  return top + (bot - top) * u.y;
}
float ecoShare(float u, vec2 lt, highp uint salt) {
  float d = u + ${X(t.amp)} * (2.0 * ecoNoise(lt, ${t.cell}, salt) - 1.0) + ${X(n.amp)} * (2.0 * ecoNoise(lt, ${n.cell}, salt + 1u) - 1.0);
  float p = clamp(0.5 + d / ${X(2*Y.band)}, 0.0, 1.0);
  float n0 = ${X(r.weight)} * ecoNoise(lt, ${r.cell}, salt + 2u) + ${X(i.weight)} * ecoNoise(lt, ${i.cell}, salt + 3u);
  float n = clamp((n0 - 0.5) * ${X(Y.stretch)} + 0.5, 0.0, 1.0);
  return smoothstep(${X(-a)}, ${X(a)}, ${X(-a)} + ${X(1+2*a)} * p - n);
}
void ecoAdd(inout vec4 w, int slot, float v) {
  if (slot == 1) w.y += v; else if (slot == 2) w.z += v; else if (slot == 3) w.w += v; else w.x += v;
}
// the shares of the pixel's own set and of uEcoArr1-3 at a fragment (x own; summing to 1) - PRECIP4's winter texel
// (render/snowCoverGlsl.js) crosses the border by the same weights
vec4 ecoWeights(vec2 local) {
  if (uEcoOrigin.z == 0) return vec4(1.0, 0.0, 0.0, 0.0);   // every neighbour wears the pixel's own set
  float sx = local.x < 409.6 ? -1.0 : 1.0, sz = local.y < 409.6 ? -1.0 : 1.0;
  float ux = sx < 0.0 ? local.x : local.x - 819.2, uz = sz < 0.0 ? local.y : local.y - 819.2;
  // the three neighbours of the nearer corner, and which of the two seams can move a weight (world/ecotone.js
  // ecotoneOwner's rule: a seam with the pixel's own set across it and one set along the far row moves none)
  int nx = sx < 0.0 ? uEcoSide.x : uEcoSide.y, nz = sz < 0.0 ? uEcoSide.z : uEcoSide.w;
  int nd = sz < 0.0 ? (sx < 0.0 ? uEcoCorner.x : uEcoCorner.y) : (sx < 0.0 ? uEcoCorner.z : uEcoCorner.w);
  float ox = 1.0, oz = 1.0;
  vec2 lt = local / 6.4;
  if (abs(ux) < ${X(Jt)} && !(nx == 0 && nd == nz)) { float s = ecoShare(ux, lt, ${Y.saltX}u); ox = sx < 0.0 ? s : 1.0 - s; }
  if (abs(uz) < ${X(Jt)} && !(nz == 0 && nd == nx)) { float s = ecoShare(uz, lt, ${Y.saltZ}u); oz = sz < 0.0 ? s : 1.0 - s; }
  vec4 w = vec4(ox * oz, 0.0, 0.0, 0.0);
  if (ox * oz >= 1.0) return w;
  ecoAdd(w, nx, (1.0 - ox) * oz);
  ecoAdd(w, nz, ox * (1.0 - oz));
  ecoAdd(w, nd, (1.0 - ox) * (1.0 - oz));
  return w;
}
vec3 ecotone(vec3 own, vec4 w, vec3 tl, vec2 gx, vec2 gy) {
  if (w.x >= 1.0) return own;
  vec3 c = own * w.x;
  if (w.y > 0.0) c += w.y * ${e}(textureGrad(uEcoArr1, tl, gx, gy).rgb);
  if (w.z > 0.0) c += w.z * ${e}(textureGrad(uEcoArr2, tl, gx, gy).rgb);
  if (w.w > 0.0) c += w.w * ${e}(textureGrad(uEcoArr3, tl, gx, gy).rgb);
  return c;
}
`}const Xt=Object.freeze({bare:.62,held:.8,from:500,full:150}),Z=e=>Number.isInteger(e)?`${e}.0`:`${e}`;function Zt(e,t){let n=Xt;return`// PEAKS1 (render/snowCapGlsl.js; the law is world/peaks/snowcap.js)
float snowCapAt(highp ivec2 p) {
  highp int s = uSnowWin.z - 1;
  return texelFetch(uSnowLines, clamp(p, ivec2(0), ivec2(s)), 0).a;
}
// the cap's line at a pixel-local point: the lattice's bilinear, snowLine's own
float snowCapLine(vec2 local) {
  vec2 rel = vec2(uEcoOrigin.xy - uSnowWin.xy) + local / ${Z(t)};
  vec2 q = vec2(rel.x, -rel.y) / uSnowSet.z;
  vec2 fl = floor(q);
  highp ivec2 i = ivec2(fl);
  vec2 u = q - fl;
  return mix(mix(snowCapAt(i), snowCapAt(i + ivec2(1, 0)), u.x), mix(snowCapAt(i + ivec2(0, 1)), snowCapAt(i + ivec2(1, 1)), u.x), u.y);
}
// snowcap.js faceRock: steep (the normal's y under held, all of it at bare) and near or over the cap's line
float snowFaceRock(vec2 local, float y, vec3 n) {
  if (uSnowSet.y < 0.5) return 0.0;
  if (n.y >= ${Z(n.held)}) return 0.0;   // a ledge holds it - the line unread (its four fetches spared on most ground)
  float line = snowCapLine(local);
  return (1.0 - smoothstep(${Z(n.bare)}, ${Z(n.held)}, n.y)) * smoothstep(line - ${Z(n.from)}, line - ${Z(n.full)}, y + uSnowSet.x);
}
float snowFace(inout vec3 tex, float c, vec2 local, float y, vec3 n, vec2 tuv, vec2 gx, vec2 gy) {
  float r = snowFaceRock(local, y, n);
  if (r <= 0.0) return c;
  tex = mix(tex, ${e}(textureGrad(uTileArr, vec3(tuv, ${Z(3)}), gx, gy).rgb), r);
  return c * (1.0 - r);
}
`}const Qt=.22,$t=Object.freeze([.96,.995]),en=.32,Q=R,tn=`
uniform vec4 uWet;   // WET1: x the ground's wetness, y the puddles' fill, z seconds (the ripples' clock), w the rain now
float wetHash(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }
// one drop a cell; each remake picks centre, size and width (uniform rings read as stamps)
vec2 wetRipple(vec2 m) {
  vec2 q = m / ${Q(.28)}, c = floor(q);
  float h = wetHash(c);
  if (h > uWet.w) return vec2(0.0);
  float phase = uWet.z * ${Q(1.25)} + h * 7.0;
  float age = fract(phase), tick = floor(phase);
  vec2 d = q - (c + 0.25 + 0.5 * vec2(wetHash(c + vec2(tick, 19.0)), wetHash(c + vec2(23.0, tick))));
  float r = length(d);
  float sz = mix(0.5, 1.55, wetHash(c + vec2(tick, 41.0)));
  float wid = ${Q(.14)} * mix(0.6, 1.45, wetHash(c + vec2(13.0, tick)));
  float amp = mix(0.55, 1.3, wetHash(c + vec2(tick, 7.0)));
  float rad = (${Q(.08)} + ${Q(.85)} * age) * sz;
  float x = (r - rad) / max(wid, 1e-3);
  // fade only in the last quarter of life - earlier cut killed the wave mid-spread
  float ring = sin(x * 3.14159) * exp(-x * x * 0.5) * (1.0 - smoothstep(0.78, 1.0, age)) * amp;
  return r > 1e-4 ? d / r * ring : vec2(0.0);
}
vec3 wetAlbedo(vec3 a, vec2 w, float dark) { return a * mix(1.0, dark, w.x) * mix(1.0, ${Q(.1)}, w.y); }
// a wall takes half the rain a roof does, and stands no puddle
vec2 wetWall(vec3 n) { return vec2(uWet.x * mix(0.5, 1.0, max(n.y, 0.0)), 0.0); }
float wetGloss(vec2 w) { return max(w.x * ${Q(.2)}, w.y); }
// WET1f: ground mirrors only in a road/paving puddle - soil and dry stone stay matte
float wetGlossGround(vec2 w, float road) {
  return w.y * road;
}
// a puddle's face is level, and rings where drops fall near the eye
vec3 wetNormal(vec3 n, vec2 w, vec2 m, float dist) {
  if (w.y <= 0.0) return n;
  float near = 1.0 - smoothstep(${Q(12)}, ${Q(30)}, dist);
  vec2 r = (uWet.w > 0.0 && near > 0.001) ? wetRipple(m) * (uWet.w * near) : vec2(0.0);
  return normalize(mix(n, normalize(vec3(-r.x * ${Q(en)}, 1.0, -r.y * ${Q(en)})), w.y));
}
// the sun in the wet, V toward the eye: a lobe that tightens from a sheen's to a puddle's, normalised so the tight one
// is a bright point
vec3 wetSunGlint(vec3 n, vec3 V, float sunVis, float gloss) {
  if (gloss <= 0.0 || sunVis <= 0.0 || uSunScale <= 0.0) return vec3(0.0);
  vec3 H = normalize(uLightDir + V);
  float s = mix(24.0, 256.0, gloss);
  return uSunColor * (uSunScale * sunVis * gloss * pow(max(dot(n, H), 0.0), s) * (s + 2.0) / 8.0 * wetFresnel(dot(V, H)));
}
// water running down a roof and off its low edge: threads moving downhill while it rains. A flat roof has no slope, so
// the flow takes one fixed heading. A wall (n.y low) is left alone.
vec3 roofRunoff(vec3 a, vec3 n, vec3 wp) {
  float roof = smoothstep(0.4, 0.72, n.y) * uWet.w;
  if (roof <= 0.001) return a;
  vec2 xz = -n.xz;
  vec3 down = normalize(vec3(length(xz) > 0.08 ? xz : vec2(1.0, 0.15), 0.0));
  float across = dot(wp.xz, vec2(down.z, -down.x));
  float along = dot(wp, down);
  float lane = smoothstep(0.78, 0.96, fract(across * 1.6));
  float bead = smoothstep(0.2, 0.85, fract(along * 0.45 - uWet.z * 1.1));
  return mix(a, a * 0.5 + vec3(0.55, 0.62, 0.7), roof * lane * bead);
}
// the sky in the wet, on the finished display colour - fog alone is black at night, so the ambient rides with it
vec3 wetSky(vec3 col, vec3 n, vec3 V, float gloss) {
  if (gloss <= 0.0) return col;
  vec3 mir = max(uFogColor, uAmbient * ${Q(.5)});
  return mix(col, mir, min(wetFresnel(dot(n, V)) * gloss, ${Q(.9)}));
}
`,nn=`
vec2 wetGround(vec2 local, vec3 n, float snow, float fw, float road) {
  // wet and puddle dry on their own clocks - a soaked puddle outlasts the sheen
  float wet = uWet.x * (1.0 - snow);
  float pud = 0.0;
  if (uWet.y > 0.0 && road > 0.001 && snow < 1.0) {
    vec2 lt = local / ${Q(M)};
    float a = clamp(2.0 - 2.0 * fw, 0.0, 1.0);
    float p = mix(0.5, 0.6 * snowNoise(lt, 1, 1347765316u) + 0.4 * snowNoise(lt, 4, 1347765317u), a);
    float th = 1.0 - ${Q(.45)} * uWet.y;
    pud = smoothstep(th - ${Q(Qt)} * 0.35, th + ${Q(Qt)}, p) * smoothstep(${Q($t[0])}, ${Q($t[1])}, n.y) * (1.0 - snow);
    pud *= smoothstep(0.2, 0.55, road);   // soil and verge - wet dark, no puddle mirror
  }
  return vec2(wet, pud);
}
`;function rn(e,t){if(!Number.isInteger(t)||t<1)throw Error(`powChainGlsl: the exponent must be a positive integer, got ${t}`);let n=[],r=[],i=`x`;for(let e=1;t&e&&r.push(i),!(e*2>t);e*=2){let t=`x${e*2}`;n.push(`float ${t} = ${i} * ${i};`),i=t}return`float ${e}(float x) { ${n.length?`${n.join(` `)} `:``}return ${r.reverse().join(` * `)}; }`}const an=.55;Object.freeze([1,.72,.42]);function on(e){return e<=.04045?e/12.92:((e+.055)/1.055)**2.4}function sn(e,t){return t[0]=on(e[0]),t[1]=on(e[1]),t[2]=on(e[2]),t}function cn(e,t,n){for(let r=0;r<n*3;r++)t[r]=on(e[r]);return t.subarray?t.subarray(0,n*3):t}function ln(e,t,n,r){return e===1?1/Math.max(r-n,1e-4):e===2||e===3?t:0}const un=`
uniform float uTonemap;   // STAGE3: 1 = AgX filmic tonemapping, 0 = Reinhard-Jodie
vec3 elTonemap(vec3 x) {
  return x * (1.0 + x / 4.0 / 4.0) / (1.0 + x);
}
vec3 agxDefaultContrastApprox(vec3 x) {
  vec3 x2 = x * x;
  vec3 x4 = x2 * x2;
  return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
}
vec3 agxTonemap(vec3 lin) {
  const mat3 agx_mat = mat3(
    0.842479062253094, 0.0423282422610123, 0.0423756549057051,
    0.0784335999999992, 0.878468636469772, 0.0784336,
    0.0792237451477643, 0.0791661274605434, 0.879142973793104
  );
  const mat3 agx_mat_inv = mat3(
    1.19687900512017, -0.0528968517574562, -0.0529716355144438,
    -0.0980208811401368, 1.15190312990417, -0.0980434501171241,
    -0.0990297440797205, -0.0989611768448433, 1.15107367264116
  );
  vec3 val = agx_mat * (lin * 0.86);
  val = (log2(max(val, vec3(1e-6))) + 12.47393) / 16.5;
  val = clamp(val, 0.0, 1.0);
  val = agxDefaultContrastApprox(val);
  val = max(val, vec3(0.0));
  val = pow(val, vec3(1.16));
  float l = dot(val, vec3(0.2126, 0.7152, 0.0722));
  val = max(vec3(l) + 1.12 * (val - vec3(l)), vec3(0.0));
  val = agx_mat_inv * val;
  val = pow(clamp(val, 0.0, 1.0), vec3(2.2));
  float peak = max(lin.r, max(lin.g, lin.b));
  return mix(lin, val, smoothstep(0.0, 0.035, peak));
}
// HQ1: the colour through the curve - the luminance's curve keeps the hue, the per-channel curve desaturates the
// highlights, mixed by the per-channel result (elTonemapRGB in enhancedLighting.js, term for term)
vec3 elTonemapRGB(vec3 c) {
  c = max(c, vec3(0.0));
  if (uTonemap > 0.5) return agxTonemap(c);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float tl = (l * (1.0 + l / 4.0 / 4.0) / (1.0 + l));
  vec3 tc = elTonemap(c);
  vec3 hue = l > 0.0 ? c * (tl / l) : vec3(0.0);
  return mix(hue, tc, clamp(tc, 0.0, 1.0));
}
`,dn=`
// the single-scattering integral (elScatter in enhancedLighting.js), for
// one light at L (relative to the eye) along the unit ray dir to dist
// AUDIT VOL1: over the ray's CHORD through the light's sphere, not a slab of the range either side of the closest
// point - a ray that misses the sphere glowed a little from air the light never reaches, and the march (which sums
// this integrand) walked its eight steps across every such slab
float elScatter(vec3 L, float range, vec3 dir, float dist) {
  float t0 = dot(L, dir);
  vec3 hv = L - dir * t0;
  float h2 = dot(hv, hv);
  float chord = range * range - h2;
  if (chord <= 0.0) return 0.0;
  chord = sqrt(chord);
  float h = max(sqrt(h2), 0.25);
  float ta = max(0.0, t0 - chord), tb = min(dist, t0 + chord);
  if (tb <= ta) return 0.0;
  return (atan((tb - t0) / h) - atan((ta - t0) / h)) / h;
}
`,fn=`vec3 elDecode(vec3 c) {
  vec3 lo = c / 12.92;
  vec3 hi = pow((c + 0.055) / 1.055, vec3(2.4));
  return mix(hi, lo, step(c, vec3(0.04045)));
}
vec3 elEncode(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
  return mix(hi, lo, step(c, vec3(0.0031308)));
}`,pn=`float elAttenuation(float d, float range) {
  float x = d / max(range, 1e-4);
  float x2 = x * x;
  float win = clamp(1.0 - x2 * x2, 0.0, 1.0);
  win *= win;
  return 2.0 / (1.0 + 16.0 * x2) * win;
}`,$=`
uniform float uELExposure;   // EL1: scene exposure before the tonemap
uniform float uELScatter;    // EL1: in-scatter gain x the fog's density (0 = no fog, no glow; VOL1: 0 on a world frame the air pass glows for)
${be}
${_t}
${fn}
${pn}
${un}
${dn}
`,mn=`
uniform highp usampler2D uClusterGrid;   // LC1: (offset, count) per cell, texel (x + y * CLUSTER_X, z)
uniform highp usampler2D uClusterList;   // LC1: the light indices, 256 to a row
uniform vec4 uClusterRect;               // LC1: the world viewport's x, y, and CLUSTER_X / w, CLUSTER_Y / h
uniform vec2 uClusterZ;                  // LC1: 1 / CLUSTER_NEAR, CLUSTER_Z / log(FAR / NEAR)
uniform vec4 uCamFwd;                    // LC1: the view's third row negated - dot(xyz, wp) + w is a point's view depth
uniform int uClusterOn;                  // LC1: 1 on a world frame with a grid built; 0 walks every light
// the fragment's cell as (offset, count) into the list - or (0, uPointCount) with the grid off. AUDIT FLICKER F4: highp
// throughout - a dense night street's offsets pass 32767, past what a fragment shader's default (mediump) int holds
highp uvec2 elCluster(vec3 wp) {
  if (uClusterOn == 0) return uvec2(0u, uint(uPointCount));
  ivec2 t = clamp(ivec2((gl_FragCoord.xy - uClusterRect.xy) * uClusterRect.zw), ivec2(0), ivec2(15, 8));
  float depth = dot(uCamFwd.xyz, wp) + uCamFwd.w;
  int z = clamp(int(log(max(depth * uClusterZ.x, 1.0)) * uClusterZ.y), 0, 23);
  return texelFetch(uClusterGrid, ivec2(t.x + t.y * 16, z), 0).rg;
}
// the j-th light of a cell - the list's byte, or j itself with the grid off
int elClusterLight(highp uvec2 cell, int j) {
  if (uClusterOn == 0) return j;
  highp int at = int(cell.x) + j;
  return int(texelFetch(uClusterList, ivec2(at & 255, at >> ${Math.log2(256)}), 0).r);
}
`,hn=(e,t=!1)=>`
${mn}
${tt({atten:`elAttenuation(rl, r)`,shadow:e,wetGlint:t})}
// BLOOD2f / BLOOD AUDIT 5: the lantern loop with a WET surface's glint
// beside the diffuse - ONE loop, ONE shadow answer for both (a mark in a
// contact shadow is glint-shadowed as it is diffuse-shadowed), the
// highlight at the wet gloss skipped where it is zero, which is nearly
// all of a mark. \'wet\' zero is the plain loop; \'glint\' is the light's
// colour, not the surface's - the lamp seen in the wet.
// AUDIT BLOOD3 F5: SCHLICK FOR A SPECULAR LOBE IS F(V.H), NOT F(N.V).
// BLOOD3 shipped the latter, hoisted out in front of every light - and
// a (N.H)^64 lobe peaks where the half-vector lines up with the normal,
// which is a different regime from where N.V grazes. The two together
// took a mark underfoot with a torch at head height down by 82x: not
// "less shiny", but not wet at all. The angle belongs beside the lobe
// it scales, once per light, against that light's own half-vector.
float wetFresnel(float vdoth) {
  return ${R(.02)} + ${R(.98)} * pow(1.0 - clamp(vdoth, 0.0, 1.0), 5.0);
}
// LA-COST4: the glint's lobe, x^EL_SPEC_GLOSS by repeated squaring (powChainGlsl) - no pow() per light
${rn(`elSpecLobe`,24)}
float elSpecK = 1.0;   // the ground turns this down in the rain; every other caller leaves it
float elWetPow = 64.0;   // a puddle tightens the wet lobe to a mirror's; every other caller leaves it
vec3 elPointLitWet(vec3 wp, vec3 n, float wet, out vec3 glint) {
  vec3 acc = vec3(0.0);
  glint = vec3(0.0);
  highp uvec2 cell = elCluster(wp);   // LC1
  int cellCount = int(cell.y);
  // LA-COST4: the eye's direction ONCE a fragment - it was normalised again for every light in range, the same vector
  // each time - and not at all where the cell holds no light (the loop is then empty and never reads it)
  vec3 V = cellCount > 0 ? normalize(uCamPos - wp) : vec3(0.0);
  for (int j = 0; j < 48; j++) {
    if (j >= cellCount) break;
    int i = elClusterLight(cell, j);
    vec3 L = uPointLights[i].xyz - wp;
    float r = uPointLights[i].w;
    float d2 = dot(L, L);
    if (d2 >= r * r) continue;   // EL5: outside the window the term is exactly zero - no shadow taps, no glint, no pow for it
    float d = sqrt(d2);
    vec3 Ln = L / max(d, 1e-4);
    // LIGHT-REACH: a surface turned from the light takes none of it, and pays for no shadow taps. AUDIT LIGHT-REACH S2:
    // its diffuse was zero, but its glint and wet glint were not - an eye grazing it from the far side of the lamp has
    // N.H near 1 - so a lamp behind a wall glinted on its face. The skip closes that leak; it is not free of pixels.
    float ndl = dot(n, Ln);
    if (ndl <= 0.0) continue;
    int k = uCasterOf[i];   // EL8: the light's caster slot in one lookup
    // EL2: the lantern's map; EL8: every other lantern a contact shadow off the previous frame's depth;
    // F3/MAC-T1: never for the light in the hand - by name, -2 in the caster table (LIGHT-NEAR1: and no longer by its distance to the camera, which dropped the lamp overhead too);
    // F5: and only within the share of the range where the light is worth a shadow
    // LA-COST5: ...EASED OUT over the last of that share (EL_CONTACT_FADE_START to the edge) - a hard edge there was a
    // shell of fragments a flickering lamp's range carried in and out of the march fourteen times a second
    float sh = k >= 0 ? casterShadowAt(k, uPointLights[i], wp, n)   // DISC15: a 512 slot or a lo one - indoors, every light has one
      : (k == -2 || d > uPointLights[i].w * ${R(ft)}) ? 1.0   // MAC-T1: -2 is the hand's light, by name
      : mix(contactShadow(wp, n, Ln, d), 1.0, smoothstep(uPointLights[i].w * ${R(.6)}, uPointLights[i].w * ${R(ft)}, d));
    // EL4: a glint - Blinn-Phong, a low gloss for stone and wood, a twelfth of the light: wet stone under a torch
    vec3 H = normalize(Ln + V);
    float spec = elSpecLobe(max(dot(n, H), 0.0)) * 0.12;
    spec *= elSpecK;   // 1 everywhere but wet ground
    float att = sh * elAttenuation(d, r);
    acc += att * (ndl + spec) * uPointColors[i];
    if (wet > 0.0) {
      float g = pow(max(dot(n, H), 0.0), elWetPow);
      // Blinn on flat ground stretches a lamp into a column; squeeze along the view on the plane
      if (g > 0.0 && elWetPow > 200.0) {
        vec3 t = V - n * dot(V, n);
        float t2 = dot(t, t);
        if (t2 > 1e-6) { float a = dot(H, t); g *= exp(-a * a / t2 * ${R(9)}); }
      }
      if (g > 0.0) glint += att * g * wetFresnel(dot(V, H)) * uPointColors[i];   // AUDIT BLOOD3 F5: this light's own angle, beside this light's own lobe
    }
  }
  glint *= ${R(an)} * wet;
  return acc + winLit(wp, n, 0.0, 1.0);   // WL1: the windows' light, through their glass
}
vec3 elPointLit(vec3 wp, vec3 n) { vec3 g; return elPointLitWet(wp, n, 0.0, g); }
// a flat's lantern term, attenuation only; its shadow is read at the
// flat's base (one value for the whole sprite - a sprite in its own map
// would shadow itself). AUDIT FLICKER P1: read from a point LIFTED toward the
// lamp (EL_FLAT_LAMP_LIFT, never past half the way there), with no normal
// offset. Each lamp's map holds a flat as a card turned to face that lamp
// through this same upright line, drawn where the flat stood a frame to three
// ago (the replay's records are a frame old; a lamp past the nearest two
// redraws every third frame): a flat walking away from its lamp read its
// own late card nearer the lamp than itself and lost that lamp's light whole
// - the player's own sprite in third person at 60 Hz, a townsman at 20 Hz.
vec3 elPointFlat(vec3 wp, vec3 base, float flatSun) {   // WL1: flatSun the flat's sun map word, read once a quad (vBBSunVis)
  vec3 acc = vec3(0.0);
  highp uvec2 cell = elCluster(wp);   // LC1
  int cellCount = int(cell.y);
  for (int j = 0; j < 48; j++) {
    if (j >= cellCount) break;
    int i = elClusterLight(cell, j);
    float d = length(uPointLights[i].xyz - wp);
    if (d >= uPointLights[i].w) continue;   // EL5
    vec3 toL = uPointLights[i].xyz - base;
    float tl = length(toL);
    vec3 at = base + toL * (min(${R(.35)}, tl * 0.5) / max(tl, 1e-4));   // AUDIT FLICKER P1: off the flat's own (late) card
    float sh = shadowOfLight(i, uPointLights[i], at, vec3(0.0));   // EL2; EL5: any caster's; DISC15: either tier
    acc += sh * elAttenuation(d, uPointLights[i].w) * uPointColors[i];
  }
  return acc + winLit(wp, vec3(0.0), 1.0, flatSun);   // WL1: a flat takes the windows' light by its attenuation alone, as a lantern's - its sun through glass by the quad's one read (LA-COST3)
}
vec3 elIndirectLit(vec3 wp, vec3 n) {
  vec3 iL = uIndirect.xyz - wp;
  float iD = length(iL);
  float iAtt = clamp(1.0 - iD / max(uIndirect.w, 1e-4), 0.0, 1.0);
  return iAtt * iAtt * max(dot(n, iL / max(iD, 1e-4)), 0.0) * uIndirectColor;
}
vec3 elIndirectFlat(vec3 wp) {
  float iD = length(uIndirect.xyz - wp);
  float iAtt = clamp(1.0 - iD / max(uIndirect.w, 1e-4), 0.0, 1.0);
  return iAtt * iAtt * uIndirectColor;
}
// the glow of the medium between the eye and wp, every lantern summed
vec3 elInScatter(vec3 wp) {
  if (uELScatter <= 0.0) return vec3(0.0);
  vec3 ray = wp - uCamPos;
  float dist = length(ray);
  vec3 dir = ray / max(dist, 1e-4);
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 48; i++) {
    if (i >= uPointCount) break;
    vec3 rel = uPointLights[i].xyz - uCamPos;
    if (length(rel) > dist + uPointLights[i].w) continue;   // EL6: a lantern farther than the ray reaches plus its range glows on no part of it
    acc += elScatter(rel, uPointLights[i].w, dir, dist) * uPointColors[i];
  }
  return acc * uELScatter;
}
// the lane's output: tonemap the lit surface, encode it, blend the fog
// colour in DISPLAY space as the classic lane does, add the glow
vec3 elFinish(vec3 lit, vec3 wp) {
  float ex = uELExposure * elAdapt();   // EL4: the eye's own multiplier rides the scene's exposure
  vec3 tm = elTonemapRGB(lit * ex);   // HQ1: the colour through the curve
  // EL-DISTANCE (2026-09-25, Mac: "It almost gives this weird darkness/foggy look to distant terrian which I really
  // dont like"): THE FOG IS BLENDED WHERE THE CLASSIC LANE BLENDS IT. This mixed the decoded fog colour into the
  // LINEAR surface and encoded the sum. The ramp is the same fogFactorAt, but a mix in linear lands far nearer the
  // fog colour once encoded - a surface at display 60 under a mid-grey-blue fog, 42% fogged, read 115 on the
  // classic lane and ~140 here - so the lane's distant ground went to the fog's colour a long way before the
  // classic lane's did: pale and flat by day, dark at dusk and at night when the fog colour is dark. Mixed in
  // display space the lane's ground fades exactly as the classic ground does, and a fully fogged fragment is still
  // bit for bit the fog colour (the sky's horizon). The fog colour is used as the host sends it, so no fragment
  // decodes it (PERF-FOG's decoded uniform is gone with the need for it).
  float ff = fogFactorAt(wp);
  vec3 col = mix(uFogColor, elEncode(tm), ff);
  if (uSunFogDir.w > 0.0 && ff < 0.9999) col = clamp(col + atmoFogDelta(wp, uFogColor) * (1.0 - ff), 0.0, 1.0);
  // HQ1's lantern glow in the fog is light the medium ADDS, not a surface the fog covers: added in linear on top.
  // No lantern in reach answers exactly black, and then the frame pays nothing for it.
  // LA-COST4: ...and with no glow asked for (uELScatter 0: the fog off, or a WORLD frame the air pass glows for -
  // VOL1 - which is every world frame the lane draws) nothing here runs at all. elInScatter answered black at once
  // there, but the colour curve still ran over that black in every fragment, for a sum it knew would be zero.
  if (uELScatter > 0.0) {
    vec3 glow = elTonemapRGB(elInScatter(wp) * ex);
    if (glow.r + glow.g + glow.b > 0.0) col = elEncode(elDecode(col) + glow);
  }
  return dwWaterFog(col, wp) + (bayer4(gl_FragCoord.xy) - ${Se}) / 255.0;   // EL6: dithered at the byte, zero-mean - a lantern's falloff on a dark floor is bands without it   // DW-C: the sea's distance fog on the DISPLAY colour - the mod's post effect reads the camera's finished image
}
`,gn=hn(!0),_n=hn(!0,!0),vn=hn(`flat`),yn=`#version 300 es
precision highp float;
in vec3 vNormal;
in vec2 vUV;
in vec3 vWorldPos;
uniform sampler2D uTex;
uniform sampler2D uEmissionTex;
uniform vec3 uLightDir;
uniform vec3 uAmbient;
uniform vec3 uAmbientSky;
uniform vec3 uAmbientGround;
uniform float uTrilight;
uniform float uSunScale;
uniform vec3 uSunColor;
uniform vec3 uMoonDir;
uniform float uMoonScale;
uniform vec3 uMoonColor;
uniform vec3 uLight3Dir;
uniform float uLight3Scale;
uniform vec3 uLight3Color;
uniform vec3 uEmissionColor;
uniform int uPointCount;
uniform vec4 uPointLights[48];
uniform vec3 uPointColors[48];
uniform vec4 uIndirect;
uniform vec3 uIndirectColor;
uniform vec3 uFogColor;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform float uClipY;
uniform float uAutomapMode;
uniform float uAutomapWaterLevel;
uniform vec4 uAutomapWaterColor;
uniform float uSurfaceDetail;   // STAGE3: near-camera procedural micro-bump & roughness
uniform float uSunContact;      // STAGE4: screen-space sun contact shadows
${S}
${$}
${U}
${H}
${T}
${Oe}
${We(`elDecode(c)`)}
${gn}
${xe}
${nt}
out vec4 outColor;
${tn}
void main() {
${Ge}
  int amMode = int(uAutomapMode + 0.5);
  if (amMode >= 3) { if (vWorldPos.y <= uClipY) discard; }
  else if (vWorldPos.y > uClipY) discard;
  dissolveCut();   // SHIP-FADE: a ship sailing into the world or out of it, her share of her fragments (orderedDither.js)
  vec4 tex = texture(uTex, vUV);
${Ke}
  vec3 ng = normalize(vNormal);
  vec3 n = ng;
  vec3 sdDpx = dFdx(vWorldPos), sdDpy = dFdy(vWorldPos);
  vec2 sdDux = dFdx(vUV), sdDuy = dFdy(vUV);
  vec3 camVec = uCamPos - vWorldPos;
  float sdDist = length(camVec);
  vec3 wetV = camVec / max(sdDist, 1e-4);
  float sdRough = 0.72, sdCav = 1.0;
  if (uSurfaceDetail > 0.5 && sdDist < 40.0 && amMode == 0) {
    vec2 ts = 1.0 / vec2(textureSize(uTex, 0));
    float fp = max(length(sdDux / ts), length(sdDuy / ts));
    float fade = (1.0 - smoothstep(18.0, 40.0, sdDist)) * (1.0 - smoothstep(1.2, 3.6, fp));
    vec3 luma = vec3(0.2126, 0.7152, 0.0722);
    float l0 = dot(tex.rgb, luma);
    if (fade > 0.001) {
      float lR = dot(textureLod(uTex, vUV + vec2(ts.x, 0.0), 0.0).rgb, luma);
      float lL = dot(textureLod(uTex, vUV - vec2(ts.x, 0.0), 0.0).rgb, luma);
      float lU = dot(textureLod(uTex, vUV + vec2(0.0, ts.y), 0.0).rgb, luma);
      float lD = dot(textureLod(uTex, vUV - vec2(0.0, ts.y), 0.0).rgb, luma);
      vec2 dl = clamp(vec2(lR - lL, lU - lD) * 0.5, vec2(-0.35), vec2(0.35));
      float uvDet = sdDux.x * sdDuy.y - sdDuy.x * sdDux.y;
      if (abs(uvDet) > 1e-10 && dot(dl, dl) > 0.0) {
        vec3 tu = (sdDuy.y * sdDpx - sdDux.y * sdDpy) / uvDet;
        vec3 tv = (sdDux.x * sdDpy - sdDuy.x * sdDpx) / uvDet;
        if (dot(tu, tu) > 1e-10 && dot(tv, tv) > 1e-10) {
          n = normalize(n - (dl.x * normalize(tu) + dl.y * normalize(tv)) * (2.6 * fade));
        }
      }
    }
    sdRough = mix(0.90, 0.28, smoothstep(0.18, 0.65, l0));
    sdCav = mix(0.76, 1.0, smoothstep(0.08, 0.38, l0));
  }
  float ndl = max(dot(n, uLightDir), 0.0);
  float diff = (uSunScale > 0.0 && ndl > 0.0) ? ndl * cloudShadowAt(vWorldPos) * sunShadowAt(vWorldPos, ng) : 0.0;   // EL2: the sun map
  if (uSunContact > 0.5 && diff > 0.0 && sdDist < 28.0 && amMode == 0) {
    diff *= mix(contactShadow(vWorldPos, ng, uLightDir, 1.0), 1.0, smoothstep(16.0, 28.0, sdDist));
  }
  float mdiff = uMoonScale > 0.0 ? max(dot(n, uMoonDir), 0.0) : 0.0;
  float l3diff = uLight3Scale > 0.0 ? max(dot(n, uLight3Dir), 0.0) : 0.0;
  // emission cancels other light (DaggerfallDefault.shader:83-85), in linear
  vec3 emRaw = dot(uEmissionColor, uEmissionColor) > 0.0 ? texture(uEmissionTex, vUV).rgb : vec3(0.0);
  vec3 emission = dot(emRaw, emRaw) > 0.0 ? elDecode(emRaw) * uEmissionColor : vec3(0.0);
${qe}
  vec2 wetW = wetWall(n);   // WET1: render/wetGlsl.js
  float wetG = wetGloss(wetW);
  vec3 albedo = roofRunoff(wetAlbedo(max(elDecode(tex.rgb) - emission, vec3(0.0)), wetW, ${R(.8)}), n, vWorldPos) * sdCav;   // WET1c: water down the roof
  vec3 ambient = uTrilight > 0.5 ? (n.y >= 0.0 ? mix(uAmbient, uAmbientSky, n.y) : mix(uAmbient, uAmbientGround, -n.y)) : uAmbient;   // EL6: the crevice loses its light at the resolve, off the frame's depth
  vec3 wetGlint;
  vec3 lit = albedo * (ambient + uSunColor * (uSunScale * diff) + uMoonColor * (uMoonScale * mdiff)
    + uLight3Color * (uLight3Scale * l3diff) + elPointLitWet(vWorldPos, n, wetG, wetGlint) + elIndirectLit(vWorldPos, n));
  lit += wetGlint + wetSunGlint(n, wetV, diff / max(ndl, 1e-4), wetG);
  if (uSurfaceDetail > 0.5 && wetG < 0.35) {
    float dryK = 1.0 - wetG;
    if (diff > 0.0) {
      vec3 H = normalize(uLightDir + wetV);
      float ndh = max(dot(n, H), 0.0);
      if (ndh > 0.0) {
        float spec = pow(ndh, mix(14.0, 34.0, 1.0 - sdRough)) * (0.22 * (1.0 - sdRough) * dryK);
        lit += uSunColor * (uSunScale * (diff / max(ndl, 1e-4)) * spec);
      }
    }
    float upK = smoothstep(-0.15, 0.65, n.y);
    if (upK > 0.0) {
      float fres = pow(1.0 - clamp(dot(n, wetV), 0.0, 1.0), 3.6);
      lit += albedo * (uTrilight > 0.5 ? uAmbientSky : uAmbient) * (fres * 0.26 * dryK * upK);
    }
  }
  if (uDwFog[0].x > 0.5 && uCausticTime > 0.0 && uSunScale > 0.0 && n.y > 0.05) {
    float subDepth = uDwFog[0].y - vWorldPos.y;
    if (subDepth > 0.05) {
      float c = waterCausticAt(vWorldPos.xz, uCausticTime, vec2(0.7, 0.7)) * max(n.y, 0.0) * smoothstep(0.05, 0.5, subDepth) * exp(-subDepth * 0.14) * exp(-sdDist * 0.045) * uSunScale * cloudShadowAt(vWorldPos);
      lit += albedo * uSunColor * (c * 0.75);
    }
  }
${Je}
  outColor = vec4(elFinish(lit + emission, vWorldPos), meshAlphaOf(tex.a));   // POI-2: alpha 1 but in a translucent draw (render/meshAlpha.js)
  outColor.rgb = wetSky(outColor.rgb, n, wetV, wetG * max(n.y, 0.0));   // WET1: the sky on a wet roof
  if (amMode > 0) {
    if (vWorldPos.y <= uAutomapWaterLevel) {
      outColor.rgb = mix(outColor.rgb, uAutomapWaterColor.rgb, uAutomapWaterColor.a);
    }
    if (amMode >= 5) outColor = (amMode >= 6) ? vec4(0.25, 0.25, 0.25, 0.6) : vec4(0.9, 0.9, 0.7, 0.6);
    else if (amMode >= 3) outColor.a = 0.75;
    float sliceDist = distance(min(vWorldPos.y, uClipY), uClipY);
    outColor.rgb *= 1.0 - clamp(sliceDist / 20.0, 0.0, 0.6);
    if (amMode % 2 == 0) {
      float grayValue = dot(outColor.rgb, vec3(0.3, 0.59, 0.11));
      outColor.rgb = vec3(grayValue);
    }
  }
}`,bn=`#version 300 es
precision highp float;
in vec2 vUV;
in vec3 vBBWorld;
${Ce}
in vec3 vBBBase;   // EL2: the flat's placement base (BB_VS)
flat in float vBBSunVis;   // LA-COST3: the sun map's word at that base, read once a quad by the lane's vertex shader (EL_BB_VS_EXT)
uniform sampler2D uTex;
uniform sampler2D uEmissionTex;
uniform int uSpectral;
uniform vec4 uConceal;
uniform float uHitFlash;   // HITFLASH1
uniform float uEliteGlow;  // ELITE FOES
uniform float uEliteTime;  // ELITE FOES: the embers' clock
uniform vec4 uGlint;  // TELL2: a wind-up's glint (render/renderer.js BB_FS) - rgb in display colour, decoded below
uniform vec4 uDissolve;  // DISSOLVE: the burn's share and its edge (systems/dissolve.js)
uniform vec2 uCrack;  // VEIN-CRACKS: a worked vein's share and its seed (systems/veinCrack.js)
uniform vec3 uBatchTint;  // ARENA5: the batch's own wash (batch.tint), in display colour - decoded below as every colour the lane takes
uniform float uBatchDye;  // VEIN-HUE: how far the wash is the flat's colour (render/renderer.js BB_FS)
uniform vec3 uTint;
uniform vec3 uBBSun;
uniform int uPointCount;
uniform vec4 uPointLights[48];
uniform vec3 uPointColors[48];
uniform vec4 uIndirect;
uniform vec3 uIndirectColor;
uniform vec3 uFogColor;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform vec3 uLightDir;         // STAGE1: foliage backlighting sun direction
uniform float uFoliageBacklight; // STAGE1: 1 on flora batches/3D trees when enabled
${S}
${$}
${U}
${H}
${T}
${vn}
${Me}
${o}
${s}
${a}
${kt}
${jt}
out vec4 outColor;
void main() {
  vec2 uv = vUV;
  if (uConceal.x == 1.0) uv.x += sin(vUV.y * 28.0 + uConceal.z * 7.0 + uConceal.w) * 0.008;
  // SPRITE-GRAD (render/renderer.js BB_FS): both maps sampled before any branch or discard - a mip level picked
  // inside non-uniform control flow is undefined, and on Apple's GPUs it drew a dark box round every flat
  vec4 tex = texture(uTex, uv);
  vec3 emissionTexel = texture(uEmissionTex, uv).rgb;
${we}  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) tex = vec4(0.0);   // ELITE FOES: the widened quad's margin is empty; ECV1: nor the ripple's reach past the edge
${Te}  if (tex.a < ((uSpectral == 1 || uConceal.x > 0.0) ? 0.1 : 0.5)) {
    // TELL2: a wind-up's glint outlines the sprite in its blow's colour, in display colour as the elite rim (over it while it lasts)
    if (uGlint.a > 0.0 && uConceal.x == 0.0 && uDissolve.x <= 0.0 && eliteRim(uTex, uv) > 0.0) { outColor = vec4(dwColumn(dwWaterFog(mix(uFogColor, glintRimColor(uGlint), fogFactorAt(vBBWorld)), vBBWorld), vBBWorld), 1.0); return; }
    // ELITE FOES: the rim and the embers, bright enough in linear light for the bloom to catch
    if (uEliteGlow != 0.0 && uConceal.x == 0.0 && uDissolve.x <= 0.0) {   // negative: an elite's corpse - the rim alone; DISSOLVE: none round a body burning away or through a portal
      if (eliteRim(uTex, uv) > 0.0) { outColor = vec4(dwColumn(dwWaterFog(mix(uFogColor, min(eliteRimColor(eliteRimK(uEliteGlow, uEliteTime)), vec3(1.0)), fogFactorAt(vBBWorld)), vBBWorld), vBBWorld), 1.0); return; }   // in DISPLAY colour, past the exposure: through the tone curve a dark dungeon's exposure took it to white (Mac's screenshot) - this is the classic lane's blue
      float em = uEliteGlow > 0.0 ? eliteEmber(uTex, uv, uEliteTime) : 0.0;
      if (em > 0.0) { outColor = vec4(dwColumn(dwWaterFog(mix(uFogColor, min(eliteRimColor(uEliteGlow) * (0.55 + 0.6 * em), vec3(1.0)), fogFactorAt(vBBWorld)), vBBWorld), vBBWorld), 1.0); return; }   // display colour, as the rim
    }
    discard;
  }
  if (dissolveGone(uv)) discard;   // DISSOLVE: burnt away, or not yet through its portal
  vec3 emission = dot(emissionTexel, emissionTexel) > 0.0 ? elDecode(emissionTexel) : vec3(0.0);   // SPRITE-GRAD: sampled above the cut
  vec3 albedo = max(elDecode(tex.rgb * veinCrackShade(uv)) - emission, vec3(0.0));   // VEIN-CRACKS: a worked vein's seams, the classic lane's law - AUDIT GATHER-FEEL V4: the shade the texel's display colour takes there, then decoded with it (on the linear albedo a seam stood at half the classic's dark)
  vec3 base = vBBBase + vec3(0.0, 0.5, 0.0);   // EL2: the shadow is read a half unit up the sprite's base, once for the whole flat
  // PERF-SUN2: a flat has no normal, so there is no n.L to gate on - but
  // there is still uBBSun, which is the sun's whole share of the tint
  // and is ZERO at night. A uniform branch, so every sprite in the world
  // stops paying nine shadow compares for a term that is not there.
  // TREES1: sunShadowSOFTat - a flat reads its shadow ONCE for the whole
  // sprite, so the kernel is the only gradation it gets and the far
  // cascade's one-tap trade does not apply to it.
  // LA-COST3 (2026-09-27, Mac: "performance improvements"): ONCE FOR THE
  // WHOLE SPRITE WAS THE LAW AND NOT THE COST. The point is one per quad,
  // and every fragment of the quad still ran the read - the cascade pick, a
  // mat4 and four compare taps - for the same answer: a tree's hundreds of
  // fragments, every flat in a town or a wood by day. The lane's billboard
  // vertex shader (EL_BB_VS_EXT) reads it at that same point, with the same
  // function, at each corner - the four agree - and hands it here flat.
  vec3 sunLit = dot(uBBSun, uBBSun) > 0.0 ? uBBSun * cloudShadowAt(vBBWorld) * vBBSunVis : vec3(0.0);
  if (uFoliageBacklight > 0.5 && dot(uBBSun, uBBSun) > 0.0) {
    vec3 ray = vBBWorld - uCamPos;
    float rl = length(ray);
    if (rl > 1e-4) {
      float bk = max(dot(ray / rl, uLightDir), 0.0);
      sunLit += sunLit * (vec3(0.92, 1.15, 0.42) * (0.65 * bk * bk * bk));
    }
  }
  vec3 lit = albedo * (uTint + sunLit + elPointFlat(vBBWorld, base, vBBSunVis) + elIndirectFlat(vBBWorld)) + emission;
  if (any(notEqual(uBatchTint, vec3(1.0)))) {
    vec3 bt = elDecode(uBatchTint);
    if (uBatchDye > 0.0) {
      float undyed = dot(lit, vec3(0.2126, 0.7152, 0.0722));
      lit = mix(lit * bt, undyed * bt, uBatchDye);
    } else {
      lit *= bt;
    }
  } else if (uBatchDye > 0.0) {
    float undyed = dot(lit, vec3(0.2126, 0.7152, 0.0722));
    lit = mix(lit, vec3(undyed), uBatchDye);
  }
  if (uConceal.x == 2.0) lit *= ${Et};   // AUDIT-EL F14: a uniform nothing uploaded read 0 - every shade a black cut-out
  if (uConceal.x == 5.0) lit = mix(lit, vec3(0.95, 0.06, 0.04), uConceal.z);   // PEERFX3's mode, which this lane never drew
  if (uEliteGlow > 0.0) lit = eliteGlowLit(lit, albedo + emission, uEliteGlow);   // ELITE FOES (never a corpse)
  if (uGlint.a > 0.0) lit = glintLit(lit, albedo + emission, vec4(elDecode(uGlint.rgb), uGlint.a));   // TELL2: the body lifted toward its blow's colour, in the lane's linear light
  if (uHitFlash > 0.0) lit = hitFlashLit(lit, albedo + emission, uHitFlash);   // HITFLASH1: a struck body's red - the lane had no flash at all
  if (uDissolve.x > 0.0) lit = dissolveLit(lit, uv, elDecode(uDissolve.yzw));   // DISSOLVE: the burning edge, its colour decoded into the lane's linear light (the bloom catches it)
  if (uConceal.x == 4.0) lit = vec3(0.0);
  float alpha = uSpectral == 1 ? tex.a : 1.0;
  if (uConceal.x > 0.0) alpha = tex.a * uConceal.y;
  // DW-F: the column's share on the finished DISPLAY colour, as the sea's own programs take it - after elFinish's
  // dwWaterFog, which is off whenever the share is on (the camera over the sea; the fog is the camera under it)
  outColor = vec4(dwColumn(elFinish(lit, vBBWorld), vBBWorld), alpha);
}`,xn=Object.freeze({head:`
precision mediump int;   // LA-COST3: the fragment stage's default, so the uniforms both stages declare agree
uniform vec3 uCamPos;
uniform vec3 uBBSun;
uniform float uSunLift;   // AUDIT BANTHA1 TREE-2: the share of the drawn height the sun is read at - 0 the root's half unit (every flat, every Low Poly Tree); a jungle tree's crown
uniform int uWinOn;   // WL1: 2 while a window's sun stands in the sun map - indoors, where uBBSun is none (render/windowLight.js)
flat out float vBBSunVis;   // LA-COST3: the sun map's word at the flat's base, one value for the whole quad
${U}`,main:`
  vec3 sunAt = vBBBase + vec3(0.0, max(0.5, uSunLift * uSize.y * (uMesh > 0.5 ? aScale : abs(aCorner.x) * 2.0)), 0.0);   // AUDIT BANTHA1 TREE-2: a jungle tree reads its sun at its crown, near and far alike - at its root under a closed canopy every crown, an emergent's in full sun, stood in its neighbours' shade
  vBBSunVis = (dot(uBBSun, uBBSun) > 0.0 || uWinOn == 2) ? (uMesh > 0.5 ? sunShadowAt(sunAt, vec3(0.0, 1.0, 0.0)) : sunShadowSoftAt(sunAt, vec3(0.0, 1.0, 0.0), uSize.y)) : 1.0;   // LA-COST3: EL2's point, TREES1's kernel, PERF-SUN2's gate; AUDIT FLICKER S1: its height, off its own card; AUDIT LPT B4: a low-poly tree's every VERTEX runs this, so one tap at its root`}),Sn=`#version 300 es
precision highp float;
in vec2 vUV; in vec4 vColor; in vec3 vWorld; in float vWet;
uniform sampler2D uTex;
uniform vec3 uTint;
uniform vec3 uDecalSun;
uniform int uPointCount;
uniform vec4 uPointLights[48];
uniform vec3 uPointColors[48];
uniform vec4 uIndirect;
uniform vec3 uIndirectColor;
uniform vec3 uFogColor;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform vec3 uLightDir;
uniform vec3 uDecalMoon;   // BLOOD AUDIT 5: the moon, by N.L as the mesh takes it (W4 folded its half into the ambient)
uniform vec3 uMoonDir;
uniform float uTrilight;   // BLOOD AUDIT 5: and the trilight ambient the mesh takes
uniform vec3 uAmbientSky;
uniform vec3 uAmbientGround;
uniform float uPicture;   // WEAPON-MOUNT: a mounted PICTURE (the decorator's hung weapons and armour), not a film of blood
${S}
${$}
${U}
${H}
${T}
${gn}
out vec4 outColor;
void main() {
  vec4 t = texture(uTex, vUV);
  // A DEGENERATE SLOT still rasterises nothing, but a live one whose
  // texel is fully clear must not draw a black square either.
  if (t.a < 0.01) discard;
  // BLOOD3 (Mac: "the blood is too shiny and flat"): THE MARK IS A
  // FILM. The atlas's alpha is a THICKNESS - its shapes fall off at
  // their rims because there is less blood there - and the albedo read
  // it as coverage alone, so every texel of a pool was the same red and
  // the mark was a coloured sticker. Beer-Lambert through the film
  // instead, anchored at the deep end (at thick = 1 the factor is 1, so
  // the colour a full mark already had does not move): blood absorbs
  // green and blue far harder than red, so a thinning rim brightens and
  // turns toward orange while the body stays a deep maroon. See
  // combat/blood/bloodArt.js BLOOD_ABSORB / filmColour.
  //
  // THE THICKNESS IS COVERAGE TIMES DENSITY (bloodArt.js filmThickness).
  // Alpha alone cancels itself out - it is also what the mark is blended
  // by, so the thin rim the law brightens is the rim that is fading out,
  // and the solid middle has no variation left to read. The ink carries
  // the rest: the shape's shade and its grain, which vary ACROSS a mark
  // at full coverage and were being spent as a flat darkener.
  // AUDIT BLOOD3 F1: THE INK IS THE THICKNESS, INVERTED. The sheet
  // stores '1 - INK_DEPTH * thickness' (bloodArt.js), the range and the
  // sense the hand-painted shade always had, so the lens that draws the
  // same sheet through the plain 2D quad is untouched. Undo that one
  // line and the film has a real depth to run on - 0 at a rim, 1 at a
  // heart, the whole range ACROSS a mark at full coverage, which is
  // what BLOOD3 wanted and read backwards.
  float thick = t.a * clamp((1.0 - t.r) / ${R(x)}, 0.0, 1.0);
  // ...and the ink is NOT an albedo factor any more. It was the shape's
  // depth painted as a grey darkening; the film is that same darkening
  // done properly, per channel, so multiplying by both spent it twice
  // in opposite directions. The tint is decoded on its own (BLOOD1
  // AUDIT 3: the curve is not linear, so a tinted mark would be the
  // wrong colour on this lane alone). AUDIT BLOOD3 F5: and a WET mark
  // is DARKER - the light goes into the film before it comes back.
  // That, not a highlight, is what reads as wet from above.
  vec3 albedo = elDecode(vColor.rgb)
    * exp(vec3(${R(_e[0])}, ${R(_e[1])}, ${R(_e[2])}) * (1.0 - thick))
    * mix(1.0, ${R(.72)}, clamp(vWet, 0.0, 1.0));
  // WEAPON-MOUNT (2026-09-26, Mac: "weapons dont show in houses properly"): a picture's albedo IS its texel,
  // decoded as every texel on this lane is - and it is flat: no film, no relief, no sheen. The blood law above read a
  // hung sword's red channel as a thickness and drew it as a pale silhouette of itself.
  if (uPicture > 0.5) { albedo = elDecode(t.rgb * vColor.rgb); thick = 0.0; }
  // the mark's own surface, from its own quad, facing the eye - and a
  // quad seen edge-on has no derivative to speak of, so it takes up
  // rather than NaN (BLOOD1 AUDIT 3)
  vec3 dpx = dFdx(vWorld), dpy = dFdy(vWorld);   // AUDIT BLOOD3 F2: taken ONCE, out here - GLSL ES 3.0 leaves a derivative in non-uniform control flow undefined, and the meniscus below wanted these inside its branch
  vec3 c = cross(dpx, dpy);
  vec3 n = dot(c, c) > 1e-12 ? normalize(c) : vec3(0.0, 1.0, 0.0);
  if (dot(n, uCamPos - vWorld) < 0.0) n = -n;
  // BLOOD3: AND THE MARK IS A HEIGHT FIELD, NOT A PLANE. A mark lit by
  // one flat normal is lit the same at its edge as at its middle, which
  // is the other half of "flat". Its thickness IS a height, so the
  // gradient of that thickness is the surface's own slope, and the
  // normal tilts away from the rise wherever the blood stands deeper.
  //
  // AUDIT BLOOD3 F10: and it is the WHOLE mark, not a rim lip. This was
  // recorded as "a pool has a raised edge" until a picture was finally
  // made of it (BLOOD_MENISCUS on against off, under a grazing sun):
  // the change is TWICE as strong in the body as in the rim band, mean
  // 10.7 against 4.95 of 255, because a pool's thickness is a smoothstep
  // and a smoothstep's gradient peaks in the MIDDLE of its ramp. The
  // rim is one case of the relief, not the point of it. Two taps, one texel along each axis of the atlas; a cell
  // keeps a clear two-texel border and its UV rect is inset by one, so
  // a tap at the outer edge reads the border's zero - a thinning edge,
  // which is the truth - and never the neighbouring cell. The tangent
  // frame is the quad's own derivatives solved for d(world)/d(uv), so
  // the tilt is in the surface, whatever the mark is stuck to.
  // AUDIT BLOOD3 F1: and BOTH taps read the SAME field the centre does.
  // They used to read the bare alpha and subtract 't.a * t.r', which is
  // not a difference at all - it left a constant pedestal of
  // alpha * (1 - ink) over a mark's whole body, where the true gradient
  // is zero. That is a fixed tilt along one atlas diagonal on every
  // mark, several times the rim signal it was meant to measure, and it
  // fed the diffuse, the shadow lookup, the ambient and the Fresnel.
  vec2 ts = 1.0 / vec2(textureSize(uTex, 0));
  vec4 tU = texture(uTex, vUV + vec2(ts.x, 0.0));
  vec4 tV = texture(uTex, vUV + vec2(0.0, ts.y));
  vec2 duv = vec2(tU.a * clamp((1.0 - tU.r) / ${R(x)}, 0.0, 1.0),
                  tV.a * clamp((1.0 - tV.r) / ${R(x)}, 0.0, 1.0)) - vec2(thick);
  vec2 dux = dFdx(vUV), duy = dFdy(vUV);
  float uvDet = dux.x * duy.y - duy.x * dux.y;
  // AUDIT BLOOD3 F2: the WORLD frame is guarded too. dot(c, c) is the
  // same test line 616 already makes before it falls back to world up -
  // without it a quad whose world derivatives are parallel hands
  // normalize() a zero vector and throws that fallback away as NaN.
  if (uPicture > 0.5) duv = vec2(0.0);   // WEAPON-MOUNT: a picture is flat - no relief off its red channel
  if (dot(c, c) > 1e-12 && abs(uvDet) > 1e-12 && dot(duv, duv) > 0.0) {
    vec3 tu = (duy.y * dpx - dux.y * dpy) / uvDet;
    vec3 tv = (dux.x * dpy - duy.x * dpx) / uvDet;
    vec3 slope = duv.x * normalize(tu) + duv.y * normalize(tv);
    n = normalize(n - slope * ${R(.85)});
  }
  // BLOOD AUDIT 4: THE SURFACE'S TERMS, not the flat's. The normal was
  // read here since AUDIT 3 and spent on the shadow lookups alone; the
  // sun still came as the flat's Lambert-average half, and the lanterns
  // attenuation-only - so a mark on a sunlit floor and one on a shaded
  // wall were the same brightness while the surfaces under them were
  // not. The mark lies ON the mesh, so it takes MESH_FS's law: the sun
  // by N.L under the cloud and the sun map, the lanterns and the
  // indirect through elPointLit / elIndirectLit (N.L, the lantern's
  // map, the contact shadow, the glint - wet blood glints).
  float ndl = max(dot(n, uLightDir), 0.0);
  // BLOOD AUDIT 5: the sun's visibility ONCE - the cloud and the nine-tap
  // sun map - for the diffuse and the glint both; the moon by N.L and the
  // trilight ambient, as the mesh under the mark takes them.
  float sunVis = (dot(uDecalSun, uDecalSun) > 0.0 && ndl > 0.0) ? cloudShadowAt(vWorld) * sunShadowAt(vWorld, n) : 0.0;
  vec3 sunLit = uDecalSun * (ndl * sunVis);
  vec3 moonLit = uDecalMoon * max(dot(n, uMoonDir), 0.0);
  vec3 ambient = uTrilight > 0.5 ? (n.y >= 0.0 ? mix(uTint, uAmbientSky, n.y) : mix(uTint, uAmbientGround, -n.y)) : uTint;
  // BLOOD3: THE SHEEN IS THE DEPTH, AND THEN THE ANGLE. A mark does not
  // dry evenly - the thin rim goes first and the deep middle holds the
  // wet - so how much of a mark is wet at all is its wetness gated on
  // its own thickness. That is this number, and it carries no angle:
  // AUDIT BLOOD3 F5 moved the angle to where it belongs, beside each
  // light's own half-vector (wetFresnel). One gate for both glints.
  float sheen = vWet * smoothstep(${R(.15)}, ${R(.75)}, thick);
  vec3 glint;
  vec3 lit = albedo * (ambient + sunLit + moonLit + elPointLitWet(vWorld, n, sheen, glint) + elIndirectLit(vWorld, n));
  // BLOOD2f: THE WET SHEEN. A fresh mark is wet, and wet is a glint: the
  // lamp seen in it, and the sun - Blinn-Phong at the wet gloss, on top
  // of the lit blood (a highlight is the light's colour, not the
  // surface's), scaled by the mark's own wetness, which the dry pass
  // takes away stage by stage. A dry mark is exactly the line above.
  vec3 sunGlint = vec3(0.0);
  if (sheen > 0.0) {
    vec3 V = normalize(uCamPos - vWorld);
    vec3 H = normalize(uLightDir + V);
    sunGlint = uDecalSun * (pow(max(dot(n, H), 0.0), 64.0) * ${R(an)} * sheen * wetFresnel(dot(V, H)) * sunVis);
  }
  lit += glint + sunGlint;
  outColor = vec4(elFinish(lit, vWorld), t.a * vColor.a);
}`,Cn=`#version 300 es
precision highp float;
precision highp usampler2D;
precision highp sampler2DArray;
in vec3 vNormal;
in vec3 vWorldPos;
in vec2 vLocalXZ;
uniform sampler2DArray uTileArr;
uniform usampler2D uTilemap;
uniform float uTileSize;
uniform vec3 uLightDir;
uniform vec3 uAmbient;
uniform float uSunScale;
uniform float uSunContact;      // STAGE4: screen-space sun contact shadows
uniform vec3 uSunColor;
uniform vec3 uMoonDir;
uniform float uMoonScale;
uniform vec3 uMoonColor;
uniform int uPointCount;
uniform vec4 uPointLights[48];
uniform vec3 uPointColors[48];
uniform vec4 uIndirect;
uniform vec3 uIndirectColor;
uniform vec3 uFogColor;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
uniform vec4 uFadeTint;   // MID-RING: a just-built pixel's tint (rgb, linear) and its share left (a)
uniform float uWetProxy;   // WET1e: 1 while Full puddle colour owns the mirror (kills winGlint doubles)
uniform float uSurfaceDetail;   // STAGE3: terrain micro-bump, dry sheen & snow sparkle
${S}
${$}
${U}
${H}
${T}
${Oe}
${_n}
${Yt(`elDecode`)}
${at(`elDecode`)}
${Zt(`elDecode`,M)}
${tn}
${nn}
out vec4 outColor;
const mat2 ROT[4] = mat2[4](
  mat2(1.0, 0.0, 0.0, 1.0),
  mat2(0.0, -1.0, 1.0, 0.0),
  mat2(-1.0, 0.0, 0.0, -1.0),
  mat2(0.0, 1.0, -1.0, 0.0));
const vec2 TRANS[4] = vec2[4](
  vec2(0.0, 0.0), vec2(0.0, 1.0), vec2(1.0, 1.0), vec2(1.0, 0.0));
${Nt(`elDecode`)}
${Wt(`elDecode`)}   // COAST-LOOK: a transition's two kinds, the sea's cut on their line (render/groundEdgeGlsl.js)
${Kt}
void main() {
  vec2 unwrapped = vLocalXZ / uTileSize;
  ivec2 cell = clamp(ivec2(floor(unwrapped)), ivec2(0), ivec2(127));
  uint data = texelFetch(uTilemap, cell, 0).r;
  int layer = int(data >> 2u);
  int t = int(data & 3u);
  vec2 tileUV = fract(unwrapped);
  vec2 tuv = ROT[t] * tileUV + TRANS[t];
  // GRAIN1 (2026-09-19, Mac: "distance terrian has a weird grain look"):
  // THE TILE ARRAY IS MIPMAPPED, AND THE GRADIENT IS THE UNWRAPPED ONE.
  //
  // The grain is minification aliasing: past a few tiles out a screen
  // pixel covers many texels and NEAREST picks one of them, so the ground
  // boils as the camera moves. The cure is a mipmap - and the reason
  // there was none is right here. tileUV is fract(unwrapped), so it
  // jumps 1 -> 0 at every tile edge, and texture() picks its mip from
  // the screen-space derivative of the coordinate it is handed: at each
  // of those jumps the derivative is a whole tile wide, the hardware
  // reads that as "this pixel covers the entire texture", and it samples
  // the coarsest mip. That is a blurred line drawn around all 16,384
  // tiles of every pixel - far worse than the grain.
  //
  // unwrapped does not jump. Its derivative is the true footprint, and
  // ROT[t] is constant across the fragment, so rotating it gives the
  // footprint in the rotated tile's own frame. textureGrad takes that
  // directly and the seams cannot happen. One sample either way.
  vec2 gx = ROT[t] * dFdx(unwrapped);
  vec2 gy = ROT[t] * dFdy(unwrapped);
  vec3 tex = elDecode(textureGrad(uTileArr, vec3(tuv, float(layer)), gx, gy).rgb);
  // COAST-LOOK (render/groundEdgeGlsl.js): a transition is its two kinds' own ground, each its own picture at its share,
  // each taking the border's sets (ECOTONE1) and the snow's winter twin by the same
  highp uint geA, geB; float geS;
  bool ge = groundMix(data, tileUV, unwrapped, geA, geB, geS);
  vec2 dux = transpose(ROT[t]) * gx, duy = transpose(ROT[t]) * gy;   // the coordinate's own gradient (ROT is orthonormal)
  vec4 ew = ecoWeights(vLocalXZ);   // ECOTONE1: the border's shares, once (AUDIT PRECIP GROUND-6: the snow crosses it by the same)
  if (ge) tex = mix(ecotone(geBase(geA, tileUV, dux, duy), ew, vec3(tileUV, float(geA)), dux, duy), ecotone(geBase(geB, tileUV, dux, duy), ew, vec3(tileUV, float(geB)), dux, duy), geS);
  tex = roadEdge(tex, data, unwrapped, gx, gy, t);   // ROAD-LOOK: a road's edge blended into its ground, its neighbour decoded as its own
  if (!ge) tex = ecotone(tex, ew, vec3(tuv, float(layer)), gx, gy);   // ECOTONE1: a border's ground, its neighbours' share
  float snowC = snowCover(vLocalXZ, vWorldPos.y, gx, gy);   // PRECIP4: the snow the ground keeps (the bed below reads it too)
  snowC = snowFace(tex, snowC, vLocalXZ, vWorldPos.y, normalize(vNormal), tuv, gx, gy);   // PEAKS1: a steep face over the cap's line is bare rock (render/snowCapGlsl.js)
  tex = ge ? mix(snowGround(tex, ew, snowC, vec3(tileUV, float(geA)), dux, duy), snowGround(tex, ew, snowC, vec3(tileUV, float(geB)), dux, duy), geS) : snowGround(tex, ew, snowC, vec3(tuv, float(layer)), gx, gy);
  ${qt(e=>`elDecode(${e})`)}
  vec2 wetAt = vec2(snowC, max(length(gx), length(gy)));   // WET1: the decode's snow and footprint (render/snowfallGlsl.js declares its own)
  tex = mix(tex, uFadeTint.rgb, uFadeTint.a);   // MID-RING: out of the middle ring's tint, a just-built pixel's
  float road = roadAmt(data, unwrapped);   // WET1d: soil↔stones smeared at the paving's edge (roadEdgeGlsl); snowTerrainFs sets 0
  vec2 sdBump = vec2(0.0);
  vec3 camVec = uCamPos - vWorldPos;
  float sdDist = length(camVec);
  vec3 wetV = camVec / max(sdDist, 1e-4);
  if (uSurfaceDetail > 0.5 && sdDist < 38.0) {
    float fade = (1.0 - smoothstep(16.0, 38.0, sdDist)) * (1.0 - smoothstep(0.035, 0.14, wetAt.y)) * (1.0 - 0.65 * snowC);
    if (fade > 0.001) {
      vec2 ts = 1.0 / vec2(textureSize(uTileArr, 0).xy);
      vec3 luma = vec3(0.2126, 0.7152, 0.0722);
      float lR = dot(textureLod(uTileArr, vec3(fract(tuv + vec2(ts.x, 0.0)), float(layer)), 0.0).rgb, luma);
      float lL = dot(textureLod(uTileArr, vec3(fract(tuv - vec2(ts.x, 0.0)), float(layer)), 0.0).rgb, luma);
      float lU = dot(textureLod(uTileArr, vec3(fract(tuv + vec2(0.0, ts.y)), float(layer)), 0.0).rgb, luma);
      float lD = dot(textureLod(uTileArr, vec3(fract(tuv - vec2(0.0, ts.y)), float(layer)), 0.0).rgb, luma);
      vec2 dl = clamp(vec2(lR - lL, lU - lD) * 0.5, vec2(-0.35), vec2(0.35));
      sdBump = (transpose(ROT[t]) * dl) * (2.4 * fade);
    }
  }
  vec3 n = normalize(vNormal);
  vec3 ng = n;
  vec2 wetW = wetGround(vLocalXZ, n, wetAt.x, wetAt.y, road);   // WET1f: puddles only on paving
  float wetG = wetGlossGround(wetW, road);   // WET1f: mirror gloss only in a road puddle
  tex = wetAlbedo(tex, wetW, ${R(.55)});
  n = wetNormal(n, wetW, vLocalXZ, sdDist);
  if (dot(sdBump, sdBump) > 0.0) n = normalize(n - vec3(sdBump.x, 0.0, sdBump.y));
  // the stone's own highlight is one lobe on every tile; in the rain a puddle keeps a tight glint and drops that lobe
  elSpecK = mix(1.0, mix(0.22, 0.5, road) * (1.0 - wetW.y) + 0.06 * wetW.y, step(0.02, wetW.x));
  elWetPow = mix(64.0, ${R(1024)}, wetW.y);   // WET1d: a lamp in a puddle is a point, not a pool
  float ndl = max(dot(n, uLightDir), 0.0);
  float diff = (uSunScale > 0.0 && ndl > 0.0) ? ndl * cloudShadowAt(vWorldPos) * sunShadowAt(vWorldPos, ng) : 0.0;   // EL2: the sun map
  if (uSunContact > 0.5 && diff > 0.0 && sdDist < 28.0) {
    diff *= mix(contactShadow(vWorldPos, ng, uLightDir, 1.0), 1.0, smoothstep(16.0, 28.0, sdDist));
  }
  float mdiff = uMoonScale > 0.0 ? max(dot(n, uMoonDir), 0.0) : 0.0;
  vec3 wetGlint;
  vec3 lit = tex * (uAmbient + uSunColor * (uSunScale * diff) + uMoonColor * (uMoonScale * mdiff)
    + elPointLitWet(vWorldPos, n, wetG, wetGlint) + elIndirectLit(vWorldPos, n));   // EL3: the ambient under the AO image
  // WET1d: soil is always more scattered than stone - dimmer glints, softer panes (scatter into winGlint)
  float soilK = mix(0.1, 1.0, road);
  float soilScatter = (1.0 - road) * 0.4;   // WET1d: soil scatters more than stone, but not 3x mush
  // WET1f: lamp/window/sky mirrors only in road puddles; Full proxy kills the glint doubles
  float pudGlint = wetW.y * road * (1.0 - uWetProxy);
  lit += wetGlint * mix(soilK, ${R(5)} * soilK, pudGlint) + wetSunGlint(n, wetV, diff / max(ndl, 1e-4), wetG);
  if (uSurfaceDetail > 0.5) {
    if (wetAt.x > 0.15 && sdDist < 32.0) {
      vec2 spCell = floor(vWorldPos.xz * 14.0);
      vec2 spH = fract(sin(vec2(dot(spCell, vec2(127.1, 311.7)), dot(spCell, vec2(269.5, 183.3)))) * 43758.5453) * 2.0 - 1.0;
      vec3 spN = normalize(n + vec3(spH.x * 0.42, 0.0, spH.y * 0.42));
      float spFade = smoothstep(0.15, 0.55, wetAt.x) * (1.0 - smoothstep(16.0, 32.0, sdDist));
      if (uSunScale > 0.0 && diff > 0.0) {
        vec3 spHVec = normalize(uLightDir + wetV);
        float spD = max(dot(spN, spHVec), 0.0);
        float sp2 = spD * spD; float sp4 = sp2 * sp2; float sp8 = sp4 * sp4; float sp16 = sp8 * sp8; float sp32 = sp16 * sp16;
        float spark = sp32 * sp32 * sp32;
        lit += uSunColor * (uSunScale * (diff / max(ndl, 1e-4)) * spark * spFade * 3.2);
      } else if (uMoonScale > 0.0) {
        vec3 spHVec = normalize(uMoonDir + wetV);
        float spD = max(dot(spN, spHVec), 0.0);
        float sp2 = spD * spD; float sp4 = sp2 * sp2; float sp8 = sp4 * sp4; float sp16 = sp8 * sp8; float sp32 = sp16 * sp16;
        float spark = sp32 * sp32 * sp32;
        lit += uMoonColor * (uMoonScale * spark * spFade * 1.4);
      }
    }
    if (uSunScale > 0.0 && diff > 0.0 && road > 0.1 && wetG < 0.35) {
      vec3 H = normalize(uLightDir + wetV);
      float dh = max(dot(n, H), 0.0);
      float dh2 = dh * dh; float dh4 = dh2 * dh2; float dh8 = dh4 * dh4; float dh16 = dh8 * dh8;
      float drySpec = (dh16 * dh4) * (0.20 * road * (1.0 - wetG));
      lit += uSunColor * (uSunScale * (diff / max(ndl, 1e-4)) * drySpec);
    }
  }
  // puddle gate: without it every ground pixel marched every lit pane (same TDR class as ungated SSR)
  if (pudGlint > 0.0) lit += winGlint(vWorldPos, n, wetV, elWetPow, soilScatter)
    * (${R(3)} * pudGlint * soilK);
  if (uDwFog[0].x > 0.5 && uCausticTime > 0.0 && uSunScale > 0.0 && n.y > 0.05) {
    float subDepth = uDwFog[0].y - vWorldPos.y;
    if (subDepth > 0.05) {
      float c = waterCausticAt(vWorldPos.xz, uCausticTime, vec2(0.7, 0.7)) * max(n.y, 0.0) * smoothstep(0.05, 0.5, subDepth) * exp(-subDepth * 0.14) * exp(-sdDist * 0.045) * uSunScale * cloudShadowAt(vWorldPos);
      lit += tex * uSunColor * (c * 0.75);
    }
  }
  outColor = vec4(elFinish(lit, vWorldPos), 1.0);
  outColor.rgb = wetSky(outColor.rgb, n, wetV, wetG * 0.35);   // WET1f: wetG is already puddle×road
}`,wn=`#version 300 es
precision highp float;
in vec3 vColor;
in vec3 vNormal;
in vec3 vWorldPos;
in vec2 vUV;
uniform sampler2D uTex;
uniform float uUseTex;
uniform float uAlphaCut;
uniform vec3 uLightDir;
uniform vec3 uAmbient;
uniform vec3 uAmbientSky;     // STAGE1: Trilight ambient on 3D characters
uniform vec3 uAmbientGround;
uniform float uTrilight;
uniform float uCharShade;     // STAGE1: 1 = enhanced character shading (trilight + rim + dry spec)
uniform float uSurfaceDetail; // STAGE3: near-camera micro-bump on 3D characters
uniform float uSunContact;    // STAGE4: screen-space sun contact shadows
uniform float uSunScale;
uniform vec3 uSunColor;
uniform vec3 uMoonDir;
uniform float uMoonScale;
uniform vec3 uMoonColor;
uniform int uPointCount;
uniform vec4 uPointLights[48];
uniform vec3 uPointColors[48];
uniform vec4 uIndirect;
uniform vec3 uIndirectColor;
uniform vec3 uFogColor;
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
${S}
${$}
${U}
${H}
${T}
${gn}
out vec4 outColor;
void main() {
  vec3 ng = normalize(vNormal);
  vec3 n = ng;
  vec3 sdDpx = dFdx(vWorldPos), sdDpy = dFdy(vWorldPos);
  vec2 sdDux = dFdx(vUV), sdDuy = dFdy(vUV);
  vec4 texel = uUseTex > 0.5 ? texture(uTex, vUV) : vec4(1.0);
  if (uAlphaCut > 0.0 && texel.a < uAlphaCut) discard;
  vec3 camVec = uCamPos - vWorldPos;
  float sdDist = length(camVec);
  if (uSurfaceDetail > 0.5 && uUseTex > 0.5 && sdDist < 22.0) {
    vec2 ts = 1.0 / vec2(textureSize(uTex, 0));
    float fp = max(length(sdDux / ts), length(sdDuy / ts));
    float fade = (1.0 - smoothstep(10.0, 22.0, sdDist)) * (1.0 - smoothstep(1.2, 3.6, fp));
    if (fade > 0.001) {
      vec3 luma = vec3(0.2126, 0.7152, 0.0722);
      float lR = dot(textureLod(uTex, vUV + vec2(ts.x, 0.0), 0.0).rgb, luma);
      float lL = dot(textureLod(uTex, vUV - vec2(ts.x, 0.0), 0.0).rgb, luma);
      float lU = dot(textureLod(uTex, vUV + vec2(0.0, ts.y), 0.0).rgb, luma);
      float lD = dot(textureLod(uTex, vUV - vec2(0.0, ts.y), 0.0).rgb, luma);
      vec2 dl = clamp(vec2(lR - lL, lU - lD) * 0.5, vec2(-0.35), vec2(0.35));
      float uvDet = sdDux.x * sdDuy.y - sdDuy.x * sdDux.y;
      if (abs(uvDet) > 1e-10 && dot(dl, dl) > 0.0) {
        vec3 tu = (sdDuy.y * sdDpx - sdDux.y * sdDpy) / uvDet;
        vec3 tv = (sdDux.x * sdDpy - sdDuy.x * sdDpx) / uvDet;
        if (dot(tu, tu) > 1e-10 && dot(tv, tv) > 1e-10) {
          n = normalize(n - (dl.x * normalize(tu) + dl.y * normalize(tv)) * (1.8 * fade));
        }
      }
    }
  }
  vec3 albedo = elDecode(vColor * texel.rgb);
  float ndl = max(dot(n, uLightDir), 0.0);
  float diff = (uSunScale > 0.0 && ndl > 0.0) ? ndl * cloudShadowAt(vWorldPos) * sunShadowAt(vWorldPos, ng) : 0.0;   // EL2: the sun map
  if (uSunContact > 0.5 && diff > 0.0 && sdDist < 22.0) {
    diff *= mix(contactShadow(vWorldPos, ng, uLightDir, 1.0), 1.0, smoothstep(12.0, 22.0, sdDist));
  }
  float mdiff = uMoonScale > 0.0 ? max(dot(n, uMoonDir), 0.0) : 0.0;
  vec3 trilightLift = (uCharShade > 0.5 && uTrilight > 0.5)
    ? ((n.y >= 0.0 ? mix(uAmbient, uAmbientSky, n.y) : mix(uAmbient, uAmbientGround, -n.y)) - uAmbient)
    : vec3(0.0);
  vec3 lit = albedo * (uAmbient + uSunColor * (uSunScale * diff) + uMoonColor * (uMoonScale * mdiff)
    + trilightLift + elPointLit(vWorldPos, n) + elIndirectLit(vWorldPos, n));   // EL3
  if (uCharShade > 0.5) {
    vec3 V = camVec / max(sdDist, 1e-4);
    float f1 = 1.0 - clamp(dot(n, V), 0.0, 1.0);
    float fres = f1 * f1 * f1;
    vec3 skyTint = uTrilight > 0.5 ? uAmbientSky : uAmbient;
    lit += albedo * skyTint * (fres * (0.22 + 0.38 * clamp(uSunScale, 0.0, 1.0)) * smoothstep(-0.2, 0.7, n.y));
    if (diff > 0.0) {
      vec3 H = normalize(uLightDir + V);
      float lum = dot(albedo, vec3(0.2126, 0.7152, 0.0722));
      float nh = max(dot(n, H), 0.0);
      float nh2 = nh * nh; float nh4 = nh2 * nh2; float nh8 = nh4 * nh4; float nh16 = nh8 * nh8;
      float spec = (nh16 * nh8 * nh4) * mix(0.05, 0.24, smoothstep(0.08, 0.45, lum));
      lit += uSunColor * (uSunScale * (diff / max(ndl, 1e-4)) * spec);
    }
  }
  outColor = vec4(elFinish(lit, vWorldPos), 1.0);
}`,Tn=`#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vColor;
in float vDist;
uniform vec3 uLightDir;
uniform vec3 uAmbient;
uniform float uSunScale;
uniform vec3 uSunColor;
uniform vec3 uMoonDir;
uniform float uMoonScale;
uniform vec3 uMoonColor;
uniform vec3 uFogColor;
uniform float uFogStart;
uniform float uFogEnd;
uniform float uRimStart;
uniform float uRimEnd;
uniform float uHazeHold;
uniform vec4 uSunFogDir;      // STAGE1: xyz unit dir toward sun, w glow strength
uniform vec3 uSunFogColor;    // STAGE1: display-space warm sun scatter colour
uniform vec3 uSeaAmbient;     // AUDIT FAR-SEA1 L1: the frame's light as the host gave it - the water surface's own space
uniform vec3 uSeaSunColor;
uniform vec3 uSeaMoonColor;
${Mt}
${ye}
${De}
in float vFlora;
in vec3 vCanopy;
uniform vec3 uFlora;   // x 1 with the woods on; y, z the crowns' and the groves' spacing (metres)
float floraHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float floraNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(floraHash(i), floraHash(i + vec2(1.0, 0.0)), u.x), mix(floraHash(i + vec2(0.0, 1.0)), floraHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float floraGrain(vec2 xz) {
  if (uFlora.x < 0.5) return 1.0;
  vec2 c = xz / uFlora.y, g = xz / uFlora.z;
  float fc = 1.0 - smoothstep(0.3, 0.8, length(fwidth(c)));
  float fg = 1.0 - smoothstep(0.3, 0.8, length(fwidth(g)));
  return 1.0 + 0.55 * (floraNoise(c) - 0.5) * fc + 0.4 * (floraNoise(g) - 0.5) * fg;
}
vec3 floraLight(vec3 ambient, vec3 sunColor, float sun, vec3 moonColor, float moonScale) {
  return ambient + moonColor * (moonScale * 0.5) + sunColor * (sun * 0.5);
}
${$}
out vec4 outColor;
void main() {
  // PERF2 / AUDIT FAR-SEA1 P1: at the far plane by the pass's depthRange(1, 1) - the depth test runs before the shader
  float ex = uELExposure * elAdapt();   // EL4
  vec3 n = normalize(vNormal);
  float diff = max(dot(n, uLightDir), 0.0);
  float mdiff = uMoonScale > 0.0 ? max(dot(n, uMoonDir), 0.0) : 0.0;
  float sun = ringSun();   // OW-HORIZON: the clouds' shadow where their map knows the ground, the far law past it
  vec3 lit = mix(elDecode(vColor) * (uAmbient + uSunColor * (sun * diff) + uMoonColor * (uMoonScale * mdiff)), elDecode(vCanopy) * floraLight(uAmbient, uSunColor, sun, uMoonColor, uMoonScale) * floraGrain(vWorld.xz), vFlora);   // FAR-FLORA: the canopy over the ground, lit as the trees are near
  vec3 shown = elEncode(elTonemapRGB(lit * ex));   // HQ1
  // FAR-SEA1: the sea is the water's own - and the water surface is a classic-space program on every lane, so the sea
  // beside it is summed in the same space, from the same light (AUDIT FAR-SEA1 L1: its body and its glints, not the
  // ground's through the tonemap and the eye); the land pays nothing for it
  float sea = vSea * uSeaLook;
  if (sea > 0.0) shown = mix(shown, ringSea(uSeaAmbient, uSeaSunColor, uSeaMoonColor, sun), sea);
  // EL-DISTANCE: the ring fades into the fog in DISPLAY space, as elFinish and the classic ring do - mixed in linear
  // it reached the fog colour long before the streamed ground beside it (FAR-SEA1: the horizon's one law)
  float rh = ringHaze(horizonHazeOf(uFogLaw, vDist, uFogStart, uFogEnd, uRimStart, uRimEnd, summitHold(uHazeHold, vDist)));
  vec3 col = mix(shown, uFogColor, rh);   // BANTHA1: and the jungle's haze; AUDIT FB1031 L2: a weather's own factor
  if (uSunFogDir.w > 0.0) {
    vec3 rdir = normalize(vWorld - uEye);
    float s = max(dot(rdir, uSunFogDir.xyz), 0.0);
    float s2 = s * s; float s4 = s2 * s2;
    col = clamp(col + (uSunFogColor - uFogColor) * (s4 * s4 * uSunFogDir.w * rh), 0.0, 1.0);
  }
  outColor = vec4(col + (bayer4(gl_FragCoord.xy) - ${Se}) / 255.0, 1.0);   // EL6: the ring's sky gradient, dithered at the byte
}`;Object.freeze({key:`enhanced-lighting`,meshFs:yn,bbFs:bn,bbVs:xn,terrainFs:Cn,charFs:wn,decalFs:Sn,farRingFs:Tn,shadows:!0,air:!0,maxLights:48,decode3:sn,decodeN:cn,scatterDensity:ln,scatter:.35,scatterDensityMax:.025,tonemapGlsl:un,scatterGlsl:dn}),Object.freeze({adaptKey:.12,adaptMax:1.2});export{je as A,x as B,tt as C,Je as D,qe as E,be as F,d as H,xe as I,S as L,Ce as M,we as N,We as O,Te as P,ve as R,nt as S,Ge as T,ge as U,he as V,R as _,Yt as a,it as b,Wt as c,Dt as d,kt as f,_t as g,U as h,Zt as i,T as j,Me as k,Nt as l,Et as m,fn as n,Kt as o,Ot as p,un as r,qt as s,pn as t,jt as u,P as v,Ke as w,at as x,M as y,u as z};