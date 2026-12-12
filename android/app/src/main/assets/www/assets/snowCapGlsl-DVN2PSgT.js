import{a as e,c as t,d as n,f as r,p as i}from"./renderTarget-ARA6ixun.js";import{_ as a}from"./onlineLane-DFnFhb69.js";import{r as o}from"./uiPrefs-BuY4rgsM.js";import{o as s}from"./uiSkin-BEyP8OlQ.js";import{R as c,f as l,p as u,t as d,x as f}from"./puddleMask-BM3SuGro.js";import{a as p,o as m,r as h}from"./mat4-CuDlCH0c.js";var g=.8,_=e=>e?.map&&Number.isFinite(e.far)?Math.min(1,Math.max(0,e.far)):1,v=`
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
  return mix(t, far, smoothstep(${g.toFixed(2)}, 1.0, max(e.x, e.y)));
}
// SKY-CAP: the transmittance at the texel NEAREST ground point g (x, z) the map knows - past the square, its edge. Clamped
// in the map's own UV, never in world metres: the square's far side in metres (corner + 1 / z, in fp32) carried back
// into UV lands a hair past 1.0 for some squares, where cloudShadowAt answers "outside: full sun"
float cloudShadowNearest(vec2 g) {
  if (uCloudShadowRect.w <= 0.0) return 1.0;
  vec2 uv = clamp((g - uCloudShadowRect.xy) * uCloudShadowRect.z, 0.0, 1.0);
  return 1.0 - (1.0 - texture(uCloudShadowMap, uv).r) * uCloudShadowRect.w;
}
`,y=`${v}
uniform float uCloudFar;   // the far transmittance the host's uSunScale already carries; 1 with no map
float ringSun() { return uSunScale * cloudShadowAt(vWorld) / max(uCloudFar, 0.05); }`,b=`
in vec3 vShade;   // LPT1 (render/lowPolyTreesGlsl.js)
in float vAlpha;
in float vFade;
`,x=Object.freeze({core:.11,rim:.06,near:2,ease:10,above:3,rise:12,risen:30,keep:.25}),S=e=>e.toFixed(4),C=`  vec4 lptTexel = tex;   // LPT1: a tree's texel, kept from the flats' margin clear (render/lowPolyTreesGlsl.js)
`,w=`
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
    float seeOpen = step(0.0, seeAlong) * (1.0 - smoothstep(${S(x.core)}, ${S(x.core+x.rim)}, atan(seeOff, max(seeAlong, 1e-3))))
      * (1.0 - smoothstep(seeD - ${S(x.near+x.ease)}, seeD - ${S(x.near)}, seeAlong))
      * smoothstep(uFocus.y, uFocus.y + ${S(x.above)}, vBBWorld.y) * smoothstep(${S(x.rise)}, ${S(x.risen)}, seeD);
    if (bayer4(gl_FragCoord.xy) + 0.03125 < ${S(1-x.keep)} * seeOpen) discard;
  }
`,T=`uniform vec4 uFocus;
vec3 focusOrigin() { return uFocus.w > 0.5 ? uFocus.xyz : uCamPos; }`,E=`
float waterCausticAt(vec2 p, float t, vec2 wind) {
  vec2 drift = wind * (t * 0.35);
  vec2 a = p * 1.15 + drift;
  vec2 b = mat2(0.8, -0.6, 0.6, 0.8) * (p * 1.65 - drift * 0.7);
  float w1 = sin(a.x + sin(a.y * 1.3 + t * 1.7)) * cos(a.y + cos(a.x * 1.1 - t * 1.4));
  float w2 = sin(b.x + cos(b.y * 1.4 - t * 2.1)) * cos(b.y + sin(b.x * 1.2 + t * 1.8));
  float r = clamp(1.0 - abs(w1 + w2) * 0.5, 0.0, 1.0);
  float r2 = r * r;
  return r2 * r2 * r2;
}`,D=`${T}
${t}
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
}`,O=49152,k=Object.freeze({own:Object.freeze([[10248,16976],[-21357,7588]]),shiver:Object.freeze([[18853,-8840],[6493,24016]])}),A=e=>`vec2(${(e[0]*2*Math.PI/O).toPrecision(9)}, ${(e[1]*2*Math.PI/O).toPrecision(9)})`,j=1.2,ee=`
uniform vec4 uWindfallSway;   // WINDFALL1: sway amplitude x min(S, 2), shiver amplitude x saturate(S) x min(S, 2), the sway's phase, the shiver's
uniform vec4 uWindfallAxis;   // WINDFALL1: the wind's heading x, z (zero while the mod's law is off) and the land's anchor
vec3 windfallLean(vec2 root, vec3 right) {
  vec2 w = root + uWindfallAxis.zw;
  float cell = fract(sin(dot(mod(floor(w * 0.0833333358), 4096.0) * 12.0, vec2(12.9898, 78.233))) * 43758.5469);
  float own = 0.5 + 0.25 * (sin(dot(w, ${A(k.own[0])})) + sin(dot(w, ${A(k.own[1])})));
  float shiv = 0.5 + 0.25 * (sin(dot(w, ${A(k.shiver[0])})) + sin(dot(w, ${A(k.shiver[1])})));
  float sway = sin((cell + (own - cell) * 0.2) * 6.28318548 + uWindfallSway.z);
  float shiver = sin(shiv * 6.28318548 + uWindfallSway.w);
  vec3 d = vec3(uWindfallAxis.x, 0.0, uWindfallAxis.y);
  return (d * 0.15 + right * (dot(d, right) * 0.85)) * (uWindfallSway.x * sway + uWindfallSway.y * shiver) * (shiv * 0.400000036 + 0.8);
}
bool windfallLaw() { return dot(uWindfallAxis.xy, uWindfallAxis.xy) > 0.5; }
`;function te(e,t,n=new Float32Array(8)){if(!e||!e.on||!e.outside)return n.fill(0),n;let r=Math.max(0,e.strength),i=Math.min(r,2),a=Math.min(1,r);n[0]=e.profile.swayAmplitude*i,n[1]=e.profile.shiverAmplitude*a*i,n[2]=e.swayPhase,n[3]=e.shiverPhase;let[o,s]=e.direction,c=Math.hypot(o,s)||1;return n[4]=o/c,n[5]=s/c,n[6]=t?.[0]??0,n[7]=t?.[1]??0,n}var M=e=>!!e&&(e[4]!==0||e[5]!==0),N=(e,t)=>(t?e.windfall:e.sway)||0,ne=(e,t,n)=>(Math.abs(e[0])+Math.abs(e[1]))*j*t*n;function P(e,t){let n=O,r=e=>{let t=e%n;return t<0?t+n:t};return[r(e[0]-t[0]),r(e[1]-t[2])]}var F=e=>e<0?0:e>1?1:e,re=(e,t,n)=>e<t?t:e>n?n:e,I=(e,t,n)=>e+(t-e)*F(n),ie=(e,t,n)=>[I(e[0],t[0],n),I(e[1],t[1],n),I(e[2],t[2],n),I(e[3]??1,t[3]??1,n)],ae=(e,t,n)=>e===t?0:F((n-e)/(t-e)),oe=.014,se=Object.freeze([.035,.065,.075,1]),ce=Object.freeze([14/255,25/255,21/255,1]);function le(e){let t=F(e);return 1-t*t}function ue(e){let t=F(e);return t<=.5?I(.25,1,t/.5):I(1,6,(t-.5)/.5)}function de(e,t){return Math.fround(F(Math.fround(Number(e)||0))*Math.fround(t/.5))}function fe(e){return re(95*ue(e),22,360)}function pe(e,t){return de(e,oe)/ue(t)}var me=.5;function he({night:e,daylightScale:t,weatherScale:n=1}){return e?0:F(t*n)**me}function ge(e,t=ce){return ie([se[0],se[1],se[2],t[3]??1],t,e)}function _e(e){return{waterDepth:Number(e(`General.WaterDepth`)),topAlpha:le(Number(e(`General.WaterSurfaceTopTransparency`))),bottomAlpha:le(Number(e(`General.WaterSurfaceBottomTransparency`))),darker:Number(e(`General.DarkerSurfaceWater`)),fogStrength:Number(e(`General.UnderwaterFogStrength`)),fogDistance:Number(e(`General.UnderwaterFogDistance`)),spawnSurfaces:e(`General.SpawnWaterSurfaces`)===!0}}var ve=Object.freeze([.519,.527,.467,1]),ye=Object.freeze([.055,.105,.12,1]),be=Object.freeze([.72,.78,.82,1]),xe=Object.freeze([.21,.21,.19,1]),Se=.18,Ce=36,we=.95,Te=1e4,Ee=.55,De=Object.freeze([.0225,.0375]),Oe=Object.freeze({archive:302,record:0});function ke(e){let t=F(e);return t<=.5?ie(be,ve,t/.5):ie(ve,xe,(t-.5)/.5)}function Ae(e,t){return ie(ye,ke(e),t)}function je(e,t){return F(e+(1-t)*Se)}var Me=e=>e>=we,Ne=e=>Math.min(e,Ce),Pe=(e,t)=>Me(e)?Te:t,Fe=e=>Math.max(1,e*Ee),Ie=e=>e==null?0:1-ae(3,12,e);function Le(e,t){let n=Ne(e);return{start:n*I(1.7,4,t),end:n*I(3.8,8,t)}}function Re(e,t,n){if(!n)return[1,1,1,0];let r=Ae(e,t);return[r[0],r[1],r[2],1]}function ze(e,{daylight:t,columnDepth:n=null,waterFogColor:r=ce,undersideFogColor:i=null}){let a=fe(e.fogDistance),o=Ae(e.darker,t),s=ge(t,r),c=Le(a,Ie(n));return{topColor:[o[0],o[1],o[2],je(e.topAlpha,t)],topVision:Pe(e.topAlpha,a),topDepthWrite:Me(e.topAlpha),undersideColor:[o[0],o[1],o[2],1],undersideAlpha:e.bottomAlpha,undersideFadeStart:c.start,undersideFadeEnd:c.end,horizonColor:s,fogColor:i??s,columnFogStrength:F(e.fogStrength)}}var Be=5/32,Ve=.45,He=.25,Ue=.9,We=.72,Ge=Object.freeze({sand:[.74,.66,.49],mid:[.41,.38,.31],deep:[.18,.18,.2],swamp:[.3,.27,.18],shelfMix:.55,depthGamma:1.4}),Ke=e=>e===223||e===228;function qe(e,t,n){if(Ke(e))return{archive:t.groundArchive+ +!!n,record:1};switch(e){case 227:case 229:return{archive:402,record:28};case 226:case 230:return{archive:102,record:3};case 224:case 225:return{archive:2,record:10};case 232:return{archive:302,record:3};case 231:return{archive:302,record:25};default:return{archive:t.groundArchive,record:1}}}function Je(e){return e===228?Ue:Ke(e)?He:Ve}function Ye(e){if(Ke(e)&&e!==228){let e=Ge;return{sand:e.sand,mid:e.mid,deep:e.deep,swamp:e.swamp}}let t=(e,t,n,r)=>({sand:e,mid:t,deep:n,swamp:r});switch(e){case 227:case 229:return t([.52,.67,.49],[.24,.42,.32],[.08,.2,.2],[.16,.32,.22]);case 228:return t([.38,.36,.21],[.23,.25,.15],[.08,.12,.09],[.18,.17,.09]);case 226:case 230:return t([.58,.63,.61],[.34,.43,.47],[.12,.18,.24],[.24,.3,.32]);case 224:case 225:return t([.78,.65,.42],[.5,.39,.22],[.23,.18,.13],[.45,.34,.18]);case 231:case 232:return t([.58,.62,.45],[.33,.39,.28],[.13,.18,.15],[.24,.3,.19]);default:return t([.3,.42,.43],[.16,.23,.26],[.06,.08,.11],[.12,.18,.16])}}var Xe=e=>I(We,1,e),Ze=Object.freeze([1.8,1.25,1.05]),Qe=Object.freeze([.09,.165,.155,1]),$e=Object.freeze([.012,.022,.026,1]),et=Object.freeze([.02,.04,.045,1]),tt=Object.freeze([.003,.006,.009,1]),nt=e=>re(e*.75,55,110),rt=e=>e[0]*.299+e[1]*.587+e[2]*.114;function it(e,t=ce){let n=rt(ge(e,t));return ie(et,ie(Qe,[n*.6,n*.95,n*.85,1],.25),e)}var at=e=>ie(tt,$e,e);function ot(e,{daylight:t,cameraY:n,oceanY:r,waterFogColor:i=ce}){let a=F(e.fogStrength),o=Math.max(0,r-n),s=nt(e.waterDepth),c=F((o-6)/Math.max(.001,s-6)),l=c*c*(3-2*c);return ie(it(t,i),at(t),F(l*.85+a*.18))}function st(e,{daylight:t,cameraY:n,oceanY:r,waterFogColor:i=ce,murk:a=1},o=new Float32Array(20)){let s=F(e.fogStrength),c=fe(e.fogDistance)*a,l=it(t,i),u=at(t),d=I(.85,1.3,s),f=nt(e.waterDepth),p=F((Math.max(r-n,0)-6)/(Math.max(6.001,f)-6)),m=p*p*(3-2*p),h=m*-.45+1,g=Math.max(h*c,1),_=s*.9+.55,v=Math.min(m*.65,1),y=Math.min(s*.18+m*.85,1),b=g*(s*-.85+1.4),x=Math.max(g*(s*-2.15+3.2),b+.1),S=Math.max((s-.15)*1.17647052,0);S=S*S*(3-2*S),o[0]=1,o[1]=r,o[2]=g,o[3]=s;for(let e=0;e<3;e++)o[4+e]=_*Ze[e]/g,o[8+e]=l[e]+(u[e]-l[e])*v,o[12+e]=l[e]+(u[e]-l[e])*y;return o[7]=_*d/g,o[11]=h,o[15]=S,o[16]=b,o[17]=x,o[18]=g*(s*-2+3.6),o[19]=0,o}var ct=`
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
}`;Object.freeze([`wall`,`wall2`,`wainscot`,`floor`,`floor2`,`ceiling`,`beam`,`furniture`]),Object.freeze({wall:Object.freeze([`plaster`,`stripes`,`stone`,`boards`]),floor:Object.freeze([`planks`,`flags`,`tiles`])});var lt=Object.freeze([Object.freeze({name:`plaster and oak`,colors:[[182,160,124],[168,146,112],[96,64,40],[118,82,50],[104,72,44],[150,128,98],[78,52,32],[70,46,28]],pattern:[0,0,1,1]}),Object.freeze({name:`whitewash and flags`,colors:[[196,190,172],[184,178,160],[120,112,98],[112,108,100],[92,88,82],[176,170,154],[96,72,48],[84,58,36]],pattern:[0,1,0,1]}),Object.freeze({name:`merchant's green`,colors:[[92,112,78],[104,124,88],[70,52,36],[126,92,58],[110,80,50],[160,142,110],[84,60,40],[64,40,26]],pattern:[1,0,1,0]}),Object.freeze({name:`red ochre`,colors:[[150,78,54],[138,70,48],[84,52,34],[104,70,44],[90,60,38],[140,112,84],[70,46,30],[58,36,22]],pattern:[0,2,1,1]}),Object.freeze({name:`blue paper`,colors:[[80,96,132],[104,120,158],[64,48,34],[132,98,64],[116,84,54],[172,160,136],[88,64,44],[72,48,30]],pattern:[1,0,1,0]}),Object.freeze({name:`stone hall`,colors:[[128,124,116],[112,108,100],[90,84,76],[96,92,86],[80,76,70],[110,98,84],[70,50,34],[80,56,34]],pattern:[2,1,0,1]}),Object.freeze({name:`bare timber`,colors:[[138,104,70],[124,92,60],[100,72,46],[110,78,48],[96,68,42],[120,90,60],[74,52,32],[66,44,26]],pattern:[3,0,0,1]}),Object.freeze({name:`yellow lime`,colors:[[200,176,112],[186,162,100],[108,78,50],[140,120,96],[70,60,50],[184,170,140],[92,66,42],[76,52,32]],pattern:[0,2,1,0]})]),ut=Object.freeze([`none`,`bed`,`table`,`shelf`,`hearth`,`painting`,`wardrobe`]),dt=Object.freeze([[140,40,36],[52,82,120],[168,128,52],[74,104,62],[118,60,110],[196,170,110]]),ft=.62,pt=.5,mt=Object.freeze([255,120,40]),ht=625341585,gt=1<<30,_t=1759714724,vt=Math.round(ft*2**24),yt=Math.round(pt*2**16);function bt(e,t){return t=Math.imul(t,3432918353),t=t<<15|t>>>17,t=Math.imul(t,461845907),e^=t,e=e<<13|e>>>19,Math.imul(e,5)+3864292196>>>0}function xt(e){return e^=e>>>16,e=Math.imul(e,2246822507),e^=e>>>13,e=Math.imul(e,3266489909),e^=e>>>16,e>>>0}function St(e,t,n,r,i,a){let o=ht;for(let s of[e+8,t+8,n+8,r+gt,i+gt,a+gt])o=bt(o,s>>>0);return xt(o)}var Ct=e=>e>>>8<vt,wt=e=>xt((e^_t)>>>0),Tt=e=>(e&65535)<yt,L=Object.freeze([.18,.14,.82,.14]),Et=e=>[L[0]+L[1]*((e>>>16&255)/255),L[2]-L[3]*((e>>>24)/255)];function Dt(){let e=[];for(let t of lt)for(let n of t.colors)e.push(n);return e}function Ot(e=globalThis.location?.search??``){if(!s(e))return`off`;let t=a(`windows`,e),n=t===`full`||t===`rooms`||t===`off`?t:o(`realWindows`);return n===`rooms`||n===`off`?n:`full`}function kt(){let e=o(`windowLight`);return e===`day`||e===`off`?e:`on`}var At=Object.freeze({plain:0,room:1,glass:2,cut:3});function jt(e,t,n){return e===2?n?At.cut:At.glass:e===1?t?At.room:n?At.cut:At.plain:At.plain}var R=Object.freeze({x0:-.5,x1:1.5,y0:-.25,y1:1.1}),Mt=.9,Nt=.34,Pt=.14,Ft=.55,It=.7,Lt=.5,Rt=1.35,zt=1.15,Bt=.45,Vt=.05,Ht=.85;function Ut(e,t){let n=e?.[0]??0,r=e?.[1]??0,i=e?.[2]??0,a=n+r+i>0,o=a&&n>i+.05,s=o?Rt/(Math.max(n,r,i)||1):0;return{on:a,night:+!!o,lamp:[n*s,r*s,i*s],day:[(t?.[0]??0)*It,(t?.[1]??0)*It,(t?.[2]??0)*It]}}var z=e=>{let t=Number(e).toFixed(5).replace(/0+$/,``);return t.endsWith(`.`)?`${t}0`:t},Wt=e=>`vec3(${z(e[0]/255)}, ${z(e[1]/255)}, ${z(e[2]/255)})`,Gt=`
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
  highp int plane = int(floor(dot(n, wp - origin) * 40.0 + 0.5)) + ${gt};
  highp ivec2 tile = ivec2(floor(uv)) + ${gt};
  highp uint h = ${ht>>>0}u;
  h = rwMix(h, uint(nq.x)); h = rwMix(h, uint(nq.y)); h = rwMix(h, uint(nq.z));
  h = rwMix(h, uint(plane)); h = rwMix(h, uint(tile.x)); h = rwMix(h, uint(tile.y));
  return rwFinal(h);
}
bool rwRoomLit(highp uint h) { return (h >> 8u) < ${vt}u; }
highp uint rwCurtainBits(highp uint h) { return rwFinal(h ^ ${_t>>>0}u); }
bool rwCurtained(highp uint c) { return (c & 65535u) < ${yt}u; }
`;function Kt(e=`c`){let t=Dt(),n=lt.map(e=>`vec4(${e.pattern.map(z).join(`, `)})`);return`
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
const vec3 RW_COL[${t.length}] = vec3[${t.length}](${t.map(Wt).join(`, `)});
const vec4 RW_PAT[${n.length}] = vec4[${n.length}](${n.join(`, `)});
const vec3 RW_FAB[${dt.length}] = vec3[${dt.length}](${dt.map(Wt).join(`, `)});
const float RW_NSTYLES = ${z(lt.length)};
const float RW_NPIECES = ${z(ut.length)};
const float RW_NFAB = ${z(dt.length)};
${Gt}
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
  float fade = 1.0 - smoothstep(${z(70)}, ${z(160)}, dist);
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
  float roomW = ${z(R.x1-R.x0)} * tileW, roomH = ${z(R.y1-R.y0)} * tileH;
  float depth = clamp(${z(Mt)} * roomW, ${z(2)}, ${z(7)});
  vec2 f = fract(vUV);
  vec3 o = vec3(f.x, up > 0.0 ? f.y : 1.0 - f.y, 0.0);
  vec3 d = vec3(dot(gu, V), up * dot(gv, V), nv / depth);
  float tx = d.x > 0.0 ? (${z(R.x1)} - o.x) / d.x : (d.x < 0.0 ? (${z(R.x0)} - o.x) / d.x : 1e9);
  float ty = d.y > 0.0 ? (${z(R.y1)} - o.y) / d.y : (d.y < 0.0 ? (${z(R.y0)} - o.y) / d.y : 1e9);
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
  const float TPM = ${z(12)};
  if (t == tz) {                                     // the back wall, and what stands against it
    vec2 p = (floor(vec2((h.x - ${z(R.x0)}) * tileW, (h.y - ${z(R.y0)}) * tileH) * TPM) + 0.5) / TPM;
    albedo = rwWall(s, p, rwHash(vec3(p * TPM, float(s))));
    vec4 pc = rwPiece(piece, p, (0.3 + 0.4 * fract(s0 * 9.0)) * roomW, wood, fab, glow);
    albedo = mix(albedo, pc.rgb, pc.a);
  } else if (t == tx) {                              // a side wall
    vec2 p = (floor(vec2(h.z * depth, (h.y - ${z(R.y0)}) * tileH) * TPM) + 0.5) / TPM;
    albedo = rwWall(s, p, rwHash(vec3(p * TPM, float(s) + 0.5))) * 0.85;
  } else if (d.y < 0.0) {                            // the floor, and a rug on some
    vec2 p = (floor(vec2((h.x - ${z(R.x0)}) * tileW, h.z * depth) * TPM) + 0.5) / TPM;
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
    vec2 p = (floor(vec2((h.x - ${z(R.x0)}) * tileW, h.z * depth) * TPM) + 0.5) / TPM;
    albedo = RW_COL[s * 8 + 5] * (0.9 + 0.1 * rwHash(vec3(p * TPM, float(s) + 2.5)));
    if (RW_PAT[s].w > 0.5 && fract(p.y / 0.9) < 0.2) albedo = RW_COL[s * 8 + 6];
  }
  // curtains, hung just behind the glass at the tile's sides
  bool curtained = rwCurtained(cb);
  float cl = ${z(L[0])} + ${z(L[1])} * float((cb >> 16u) & 255u) / 255.0, crr = ${z(L[2])} - ${z(L[3])} * float(cb >> 24u) / 255.0;
  bool onCurtain = false;
  if (curtained) {
    float tc = ${z(Vt)} / d.z;
    vec2 pc = o.xy + d.xy * tc;
    if (tc < t && (pc.x < cl || pc.x > crr) && pc.y > -0.1 && pc.y < 1.05) {
      albedo = fab * (0.72 + 0.28 * abs(sin(pc.x * 60.0)));
      hz = ${z(Vt)};
      glow = 0.0;
      onCurtain = true;
    }
  }
  float night = uRoomLamp.a;
  float lit = rwRoomLit(sb) ? night : 0.0;
  vec3 light = uRoomDay * (1.0 - ${z(Lt)} * hz) + uRoomLamp.rgb * (lit * (${z(zt)} - ${z(Bt)} * hz));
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
    float lc = (hz - ${z(Vt)}) * depth / sn;
    float xc = h.x + dot(gu, S) * lc;
    bool shut = curtained && lc > 0.0 && (xc < cl || xc > crr);
    if (!shut && gp.x > 0.0 && gp.x < 1.0 && gp.y > 0.0 && gp.y < 1.0) {
      float m = textureLod(uEmissionTex, tile + vec2(gp.x, up > 0.0 ? gp.y : 1.0 - gp.y), 0.0).r;
      float cosr = t == tz ? sn : t == tx ? (d.x > 0.0 ? -1.0 : 1.0) * dot(gu, S) / lu : (d.y < 0.0 ? 1.0 : -1.0) * up * dot(gv, S) / lv;
      light += skyL * (${z(Ht)} * m * max(cosr, 0.0));
    }
  }
  vec3 room = rwDecode(albedo) * light + rwDecode(${Wt(mt)}) * (glow * night);
  float F = pow(max(1.0 - nv, 0.0), 5.0);   // RW1 (AUDIT): head on, nv rounds past 1 - pow of a negative is undefined
  float r0 = mix(${z(Nt)}, ${z(Pt)}, night);
  float R = r0 + (1.0 - r0) * ${z(Ft)} * F;
  return mix(base, mix(room, base, R), glass * fade);
}
`}var qt=`  vec3 rwDp1 = dFdx(vWorldPos), rwDp2 = dFdy(vWorldPos); vec2 rwDuv1 = dFdx(vUV), rwDuv2 = dFdy(vUV);   // RW1: the room's frame, in uniform control flow
  if (uPaneOn > 0.5 && gl_FragCoord.z <= texelFetch(uPaneDepth, ivec2(gl_FragCoord.xy), 0).r) discard;   // PANE-CLIP: the view out draws only what stands past the glass`,Jt=`  if (uCutout > 0.5 && tex.a < 0.5) discard;   // RW1: a cutout picture's hole (every other picture keeps INCIDENT 2026-09-04's no-clip law)`,Yt=`  float rwGlass = texture(uEmissionTex, vUV).r;   // RW1: the glass mask
  if (uWinMode > 2.5 && rwGlass > 0.5 && rwInRect(gl_FragCoord.xy)) discard;   // RW1: an interior's glass, cut to the view out
  emission *= step(uWinMode, 1.5);   // RW1: an interior's glass wears no window style`,Xt=`  if (uWinMode > 0.5 && uWinMode < 1.5) lit = rwRoomOver(lit + emission, rwGlass, rwDp1, rwDp2, rwDuv1, rwDuv2, diff) - emission;   // RW1: the room behind the glass; WL1: and the sun through it`,Zt=.5;function Qt(e,t,n){let r=e=>.1+.9*Math.min(1,Math.max(0,(Number.isFinite(e)?e:0)/.6)),i=r(n)/r(t);return Float32Array.from([0,1,2],t=>Math.min(1,Math.max(0,(e?.[t]??0)*i)))}var $t=1024,en=.06,tn=`#version 300 es
layout(location=0) in vec3 aPos;
uniform mat4 uPV;
uniform mat4 uModel;
void main() { gl_Position = uPV * uModel * vec4(aPos, 1.0); }`,nn=`#version 300 es
precision mediump float;
void main() {}`;function rn(e,t,n,r,i,a=[0,0,0,0]){let o=e[0]*t+e[4]*n+e[8]*r+e[12],s=e[1]*t+e[5]*n+e[9]*r+e[13],c=e[3]*t+e[7]*n+e[11]*r+e[15],l=Math.hypot(e[3],e[7],e[11])*i;if(c+l<=0)return null;if(c-l<=1e-6)return a[0]=-1,a[1]=-1,a[2]=1,a[3]=1,a;let u=Math.hypot(e[0],e[4],e[8])*i,d=Math.hypot(e[1],e[5],e[9])*i,f=c-l,p=c+l,m=Math.min((o-u)/f,(o-u)/p),h=Math.max((o+u)/f,(o+u)/p),g=Math.min((s-d)/f,(s-d)/p),_=Math.max((s+d)/f,(s+d)/p);return m>=1||h<=-1||g>=1||_<=-1?null:(a[0]=Math.max(-1,m),a[1]=Math.max(-1,g),a[2]=Math.min(1,h),a[3]=Math.min(1,_),a)}function an(e,t=en){if(!e)return null;let n=Math.max(-1,e[0]-t),r=Math.max(-1,e[1]-t),i=Math.min(1,e[2]+t),a=Math.min(1,e[3]+t);return i>n&&a>r?[n,r,i,a]:null}function on(e,t,n=new Float32Array(16)){let r=2/(t[2]-t[0]),i=2/(t[3]-t[1]),a=-(t[2]+t[0])/(t[2]-t[0]),o=-(t[3]+t[1])/(t[3]-t[1]);for(let t=0;t<4;t++){let s=e[t*4],c=e[t*4+1],l=e[t*4+3];n[t*4]=r*s+a*l,n[t*4+1]=i*c+o*l,n[t*4+2]=e[t*4+2],n[t*4+3]=l}return n}var sn=.3,cn=2400;function ln(e,t=new Float32Array(16)){return t.set(e),t[10]=2400.3/-2399.7,t[14]=2*cn*sn/-2399.7,t}function un(e,t,n,r=Zt){let i=Math.max(8,Math.min($t,Math.round((e[2]-e[0])/2*t*r))),a=Math.max(8,Math.min($t,Math.round((e[3]-e[1])/2*n*r))),o=e=>Math.min($t,Math.ceil(e/64)*64);return{w:i,h:a,allocW:o(i),allocH:o(a)}}function dn(e,t,n,r){if(!e.drawn)return!0;for(let t=0;t<4;t++)if(e.rect[t]!==n[t])return!0;for(let n=0;n<16;n++)if(Math.abs(e.view[n]-t[n])>1e-4)return!0;return r-e.at>=250}function fn(){return{drawn:!1,rect:[0,0,0,0],view:new Float32Array(16),proj:new Float32Array(16),at:-1/0,lastWanted:-1/0}}function pn(e,t){try{return mn(e,t)}finally{t.renderer.captureOutsideLight?.(t.scene,t.now,t.mode)}}function mn(e,{renderer:t,mode:n,proj:r,view:i,now:a,scene:o}){let s=t.takeGlassRect?.()??null,c=an(s?.rect??null),l=n===`full`&&typeof o?.draw==`function`;if(!c||!l&&!s.holes)return e.drawn&&a-e.lastWanted>1e4&&(t.releaseOutsideView?.(),e.drawn=!1),null;if(!l)return e.drawn&&=(t.releaseOutsideView?.(),!1),{rect:c,view:!1};if(e.lastWanted=a,dn(e,i,c,a)){if(!t.outsideViewFrame?.(c,ln(r,e.proj??=new Float32Array(16)),i,o))return{rect:c,view:!1};e.drawn=!0,e.at=a,e.rect[0]=c[0],e.rect[1]=c[1],e.rect[2]=c[2],e.rect[3]=c[3],e.view.set(i)}return{rect:c,view:!0}}function hn(e){let t=[e?.[0]??.53,e?.[1]??.7,e?.[2]??.92];return{horizon:t,zenith:[t[0]*.72,t[1]*.82,Math.min(1,t[2]*1)]}}var gn=`#version 300 es
uniform vec4 uRect;
out vec2 vT;
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1));
  vT = c;
  gl_Position = vec4(mix(uRect.xy, uRect.zw, c), 0.0, 1.0);
}`,_n=`#version 300 es
precision highp float;
in vec2 vT;
uniform sampler2D uView;
uniform vec2 uViewScale;   // the drawn share of the texture
uniform float uHasView;    // 0: the sky alone
uniform vec4 uRect;
uniform vec3 uRayX;        // a world ray from NDC: ndc.x * uRayX + ndc.y * uRayY + uRayZ
uniform vec3 uRayY;
uniform vec3 uRayZ;
uniform vec3 uZenith;
uniform vec3 uHorizon;
out vec4 outColor;
void main() {
  vec2 ndc = mix(uRect.xy, uRect.zw, vT);
  vec3 d = normalize(ndc.x * uRayX + ndc.y * uRayY + uRayZ);
  vec3 sky = mix(uHorizon, uZenith, smoothstep(0.0, 0.45, d.y));
  vec4 v = uHasView > 0.5 ? texture(uView, vT * uViewScale) : vec4(0.0);
  outColor = vec4(sky * (1.0 - v.a) + v.rgb, 1.0);
}`;function vn(e,t){let n=e[0]||1,r=e[5]||1;return{x:[t[0]/n,t[4]/n,t[8]/n],y:[t[1]/r,t[5]/r,t[9]/r],z:[-t[2],-t[6],-t[10]]}}var yn=3456,bn=.25,xn=65536,Sn=24/Math.log(256/bn);function Cn(e=globalThis.location?.search??``){return a(`clusters`,e)!==`off`}function wn(e){if(!(e>.25))return 0;let t=Math.floor(Math.log(e/bn)*Sn);return t<0?0:t>=24?23:t}function Tn(e=64){return{counts:new Uint16Array(yn),grid:new Uint16Array(yn*2),list:new Uint8Array(xn),total:0,lights:0,rows:0,need:0,built:!1,_tiles:new Int16Array(4),_box:new Int16Array(7*e),_slices:new Int16Array(96*e),_sphere:new Float64Array(4*e),_vb:new Float64Array(6)}}function En(e,t,n,r,i,a){let o=e[t],s=e[t+1],c=e[t+2],l=e[t+3];return a[0]=o-l,a[1]=o+l,a[2]=s-l,a[3]=s+l,a[4]=-c-l,a[5]=-c+l,Dn(a,n,r,i)}function Dn(e,t,n,r){let i=e[0],a=e[1],o=e[2],s=e[3],c=e[4],l=e[5];if(l<=0)return!1;let u=c<bn;if(n[r+6]=+!!u,l<.25)return n[r]=0,n[r+1]=15,n[r+2]=0,n[r+3]=8,n[r+4]=0,n[r+5]=0,!0;let d=Math.max(c,bn),f=1/0,p=-1/0,m=1/0,h=-1/0;for(let e=0;e<8;e++){let n=e&1?a:i,r=e&2?s:o,c=e&4?-l:-d,u=t[3]*n+t[7]*r+t[11]*c+t[15];if(!(u>1e-6))return!1;let g=(t[0]*n+t[4]*r+t[8]*c+t[12])/u,_=(t[1]*n+t[5]*r+t[9]*c+t[13])/u;g<f&&(f=g),g>p&&(p=g),_<m&&(m=_),_>h&&(h=_)}return f>1||p<-1||m>1||h<-1?u?(n[r]=0,n[r+1]=15,n[r+2]=0,n[r+3]=8,n[r+4]=0,n[r+5]=0,!0):!1:(n[r]=On(f,16),n[r+1]=On(p,16),n[r+2]=On(m,9),n[r+3]=On(h,9),n[r+4]=wn(d),n[r+5]=wn(l),!0)}function On(e,t){let n=Math.floor((e+1)*.5*t);return n<0?0:n>=t?t-1:n}function kn(e,t,n,r){return n===0&&e[t+6]?(r[0]=0,r[1]=15,r[2]=0,r[3]=8):(r[0]=e[t],r[1]=e[t+1],r[2]=e[t+2],r[3]=e[t+3]),r}function An(e,t,n,r,i){return Ln(!1,e,t,n,r,i)}function jn(e,t,n,r,i,a,o){let s=e[t*4+3],c=i._sphere;if(!(s>0))return!1;let l=e[t*4],u=e[t*4+1],d=e[t*4+2];return c[t*4]=n[0]*l+n[4]*u+n[8]*d+n[12],c[t*4+1]=n[1]*l+n[5]*u+n[9]*d+n[13],c[t*4+2]=n[2]*l+n[6]*u+n[10]*d+n[14],c[t*4+3]=s,En(c,t*4,r,a,o,i._vb)}var Mn=Float64Array.from({length:24},(e,t)=>t<=0?0:bn*Math.exp(t/Sn)*.999),Nn=Float64Array.from({length:24},(e,t)=>t>=23?1/0:bn*Math.exp((t+1)/Sn)*1.001);function Pn(e,t,n,r,i){let a=e[t],o=e[t+1],s=e[t+2],c=e[t+3],l=-s,u=Mn[n],d=Nn[n],f=l<u?u-l:l>d?l-d:0;if(f>=c)return!1;let p=Math.sqrt(c*c-f*f),m=Math.max(u,l-c,bn),h=Math.min(d,l+c);if(!(h>m))return!0;let g=1/0,_=-1/0,v=1/0,y=-1/0;for(let e=0;e<8;e++){let t=e&1?a+p:a-p,n=e&2?o+p:o-p,i=e&4?-h:-m,s=r[3]*t+r[7]*n+r[11]*i+r[15];if(!(s>1e-6))return!0;let c=(r[0]*t+r[4]*n+r[8]*i+r[12])/s,l=(r[1]*t+r[5]*n+r[9]*i+r[13])/s;c<g&&(g=c),c>_&&(_=c),l<v&&(v=l),l>y&&(y=l)}return g>1||_<-1||v>1||y<-1?!1:(i[0]=Math.max(i[0],On(g,16)),i[1]=Math.min(i[1],On(_,16)),i[2]=Math.max(i[2],On(v,9)),i[3]=Math.min(i[3],On(y,9)),i[0]<=i[1]&&i[2]<=i[3])}function Fn(e,t,n,r,i){return Ln(!0,e,t,n,r,i)}function In(e,t,n,r,i,a,o){let s=i._vb,c=t*12,l=e[c],u=e[c+1],d=e[c+2],f=n[0]*l+n[4]*u+n[8]*d+n[12],p=n[1]*l+n[5]*u+n[9]*d+n[13],m=n[2]*l+n[6]*u+n[10]*d+n[14],h=0,g=0,_=0;for(let t=c+3;t<c+12;t+=3){let r=e[t],i=e[t+1],a=e[t+2];h+=Math.abs(n[0]*r+n[4]*i+n[8]*a),g+=Math.abs(n[1]*r+n[5]*i+n[9]*a),_+=Math.abs(n[2]*r+n[6]*i+n[10]*a)}return h+g+_>0&&(s[0]=f-h,s[1]=f+h,s[2]=p-g,s[3]=p+g,s[4]=-m-_,s[5]=-m+_,Dn(s,r,a,o))}function Ln(e,t,n,r,i,a){let o=a.counts,s=a.grid,c=a.list,l=a._box,u=a._slices;o.fill(0),a.total=0,a.lights=0,a.rows=0,a.built=!1;let d=Math.min(n,l.length/7,255),f=a._tiles,p=0,m=0;for(let n=0;n<d;n++){let s=n*7;if(l[s]=-1,!(e?In(t,n,r,i,a,l,s):jn(t,n,r,i,a,l,s))){l[s]=-1;continue}m++;let c=l[s+4],d=l[s+5];for(let t=c;t<=d;t++){let r=(n*24+t)*4;if(kn(l,s,t,f),!e&&!(t===0&&l[s+6])&&!Pn(a._sphere,n*4,t,i,f)){u[r]=-1;continue}u[r]=f[0],u[r+1]=f[1],u[r+2]=f[2],u[r+3]=f[3];let c=f[0],d=f[1],m=f[2],h=f[3];p+=(d-c+1)*(h-m+1);for(let e=m;e<=h;e++){let n=e*16+t*16*9;for(let e=c;e<=d;e++)o[n+e]++}}}if(a.lights=m,a.need=p,p>65536)return!1;let h=0;for(let e=0;e<yn;e++)s[e*2]=h,s[e*2+1]=o[e],h+=o[e],o[e]=0;for(let e=0;e<d;e++){let t=e*7;if(l[t]<0)continue;let n=l[t+4],r=l[t+5];for(let t=n;t<=r;t++){let n=(e*24+t)*4;if(u[n]<0)continue;let r=u[n],i=u[n+1],a=u[n+2],l=u[n+3];for(let n=a;n<=l;n++){let a=n*16+t*16*9;for(let t=r;t<=i;t++){let n=a+t;c[s[n*2]+o[n]++]=e}}}}return a.total=p,a.rows=Math.min(256,Math.ceil(p/256)),a.built=!0,!0}var Rn=.02;function zn(e,t,n,r){let i=[],a=e.length/2;for(let o=0;o<a;o++){let s=e[o*2],c=e[o*2+1],l=(o+1)%a,u=e[l*2],d=e[l*2+1],f=t?c:s,p=t?d:u,m=r?f>=n:f<=n,h=r?p>=n:p<=n;if(m&&i.push(s,c),m!==h){let e=(n-f)/(p-f);i.push(s+(u-s)*e,c+(d-c)*e)}}return i}function Bn(){let e=new Float32Array(1152),t=0;return{push(n){if(t+n.length>e.length){let t=new Float32Array(e.length*2);t.set(e),e=t}e.set(n,t),t+=n.length},get length(){return t},get buf(){return e}}}function*Vn(e,t,n,r,i,a){let o=new Map,s=new Int32Array(12);for(let c=i,l=0;c+2<i+a;c+=3){++l%256==0&&(yield);let i=r[c],a=r[c+1],u=r[c+2],d=n[i*2],f=n[i*2+1],p=n[a*2]-d,m=n[a*2+1]-f,h=n[u*2]-d,g=n[u*2+1]-f,_=p*g-h*m;if(!(Math.abs(_)>1e-9))continue;let v=e[a*3]-e[i*3],y=e[a*3+1]-e[i*3+1],b=e[a*3+2]-e[i*3+2],x=e[u*3]-e[i*3],S=e[u*3+1]-e[i*3+1],C=e[u*3+2]-e[i*3+2];if(!(Math.hypot(y*C-b*S,b*x-v*C,v*S-y*x)>1e-8))continue;let w=t[i*3],T=t[i*3+1],E=t[i*3+2],D=Math.hypot(w,T,E);if(!(D>0))continue;w/=D,T/=D,E/=D;let O=(v*g-x*m)/_,k=(y*g-S*m)/_,A=(b*g-C*m)/_,j=(x*p-v*h)/_,ee=(S*p-y*h)/_,te=(C*p-b*h)/_,M=e[i*3]-O*d-j*f,N=e[i*3+1]-k*d-ee*f,ne=e[i*3+2]-A*d-te*f,P=625341585;s[0]=Math.round(M*256),s[1]=Math.round(N*256),s[2]=Math.round(ne*256),s[3]=Math.round(O*256),s[4]=Math.round(k*256),s[5]=Math.round(A*256),s[6]=Math.round(j*256),s[7]=Math.round(ee*256),s[8]=Math.round(te*256),s[9]=Math.round(w*64),s[10]=Math.round(T*64),s[11]=Math.round(E*64);for(let e=0;e<12;e++)P=Math.imul(P^s[e],2654435761)^P>>>15;let F=o.get(P);F||o.set(P,F=[]);let re=null;for(let e of F)if(e.q.every((e,t)=>e===s[t])){re=e;break}re||F.push(re={q:Int32Array.from(s),o:[M,N,ne],pu:[O,k,A],pv:[j,ee,te],n:[w,T,E],tris:[]}),re.tris.push(d,f,d+p,f+m,d+h,f+g)}let c=Bn(),l=new Float32Array(18),u=0;for(let e of o.values())for(let t of e){let e=t.tris,n=1/0,r=-1/0,i=1/0,a=-1/0;for(let t=0;t<e.length;t+=2)n=Math.min(n,e[t]),r=Math.max(r,e[t]),i=Math.min(i,e[t+1]),a=Math.max(a,e[t+1]);let o=Math.floor(n+1e-6),s=Math.ceil(r-1e-6),d=Math.floor(i+1e-6),f=Math.ceil(a-1e-6);if(!((s-o)*(f-d)>4096))for(let n=o;n<s;n++)for(let r=d;r<f;r++){u+=e.length/6,u>=256&&(u=0,yield);let i=1/0,a=1/0,o=-1/0,s=-1/0;for(let t=0;t<e.length;t+=6){let c=zn(e.slice(t,t+6),0,n,!0);c.length&&(c=zn(c,0,n+1,!1)),c.length&&(c=zn(c,1,r,!0)),c.length&&(c=zn(c,1,r+1,!1));for(let e=0;e<c.length;e+=2)i=Math.min(i,c[e]-n),o=Math.max(o,c[e]-n),a=Math.min(a,c[e+1]-r),s=Math.max(s,c[e+1]-r)}if(i=Math.max(0,i),a=Math.max(0,a),o=Math.min(1,o),s=Math.min(1,s),o-i>=.02&&s-a>=.02){l[0]=n,l[1]=r;for(let e=0;e<3;e++)l[2+e]=t.o[e]+t.pu[e]*n+t.pv[e]*r,l[5+e]=t.pu[e],l[8+e]=t.pv[e],l[11+e]=t.n[e];l[14]=i,l[15]=a,l[16]=o,l[17]=s,c.push(l)}}}yield;let d=c.buf,f=c.length/18,p=new Uint8Array(f).fill(1),m=new Map,h=new Map,g=(e,t)=>{if(d[e]!==d[t]||d[e+1]!==d[t+1])return!1;for(let n=2;n<11;n++)if(Math.abs(d[e+n]-d[t+n])>.02)return!1;return d[e+11]*d[t+11]+d[e+12]*d[t+12]+d[e+13]*d[t+13]>.999},_=.5,v=(e,t,n)=>(e+65536)*17179869184+(t+65536)*131072+(n+65536);for(let e=0;e<f;e++){e%1024==1023&&(yield);let t=e*18,n=d[t+2],r=d[t+3],i=d[t+4],a=-1;for(let e=Math.floor((n-Rn)/_);e<=Math.floor((n+.02)/_)&&a<0;e++)for(let n=Math.floor((r-Rn)/_);n<=Math.floor((r+.02)/_)&&a<0;n++)for(let r=Math.floor((i-Rn)/_);r<=Math.floor((i+.02)/_)&&a<0;r++){let i=m.get(v(e,n,r));if(i){for(let e of i)if(g(t,e*18)){a=e*18;break}}}if(a<0){let t=v(Math.floor(n/_),Math.floor(r/_),Math.floor(i/_)),a=m.get(t);a?a.push(e):m.set(t,[e])}else p[e]=0,d[a+14]=Math.min(d[a+14],d[t+14]),d[a+15]=Math.min(d[a+15],d[t+15]),d[a+16]=Math.max(d[a+16],d[t+16]),d[a+17]=Math.max(d[a+17],d[t+17])}let y=new Float64Array(3*f),b=0;for(let e=0;e<f;e++){if(e%1024==1023&&(yield),!p[e])continue;let t=e*18,n=d[t+14]+d[t+16],r=d[t+15]+d[t+17];for(let i=0;i<3;i++)y[3*e+i]=d[t+2+i]+.5*(d[t+5+i]*n+d[t+8+i]*r);let i=v(Math.floor(y[3*e]/24),Math.floor(y[3*e+1]/24),Math.floor(y[3*e+2]/24)),a=h.get(i);a?a.push(e):h.set(i,[e]),b++}let x=new Float32Array(b*18),S=new Float32Array(h.size*6),C=0,w=0,T=0;for(let e of h.values()){let t=C,n=e.length,r=0,i=0,a=0,o=0;for(let t of e)r+=y[3*t]/n,i+=y[3*t+1]/n,a+=y[3*t+2]/n;for(let t of e){o=Math.max(o,Math.hypot(y[3*t]-r,y[3*t+1]-i,y[3*t+2]-a));for(let e=0,n=t*18,r=C*18;e<18;e++)x[r+e]=d[n+e];C++,++T%1024==0&&(yield)}let s=w*6;S[s]=r,S[s+1]=i,S[s+2]=a,S[s+3]=o,S[s+4]=t,S[s+5]=n,w++}return{recs:x,cells:S}}function Hn(e,t,n,r,i,a){let o=Vn(e,t,n,r,i,a),s=o.next();for(;!s.done;)s=o.next();return s.value}var Un=.5,Wn=3,Gn=4,Kn=16,qn=22,Jn=24,Yn=65536,Xn=48,Zn=131072,Qn=Object.freeze({lamp:0,sun:1,sunBare:2,row:3}),$n=1.8,er=.45,tr=.1,nr=1.1,rr=.26,ir=.3,ar=.0093,or=2.5,sr=.9,cr=.3,lr=.1,ur=.15,dr=e=>{let t=e?Math.min(1,e.sunDir[1]/ur):0;return t>.001?t*t*(3-2*t):0},fr=e=>lr+.4*e,pr=.8,mr=(e,t)=>e<=t*.8?1:Math.max(0,(t-e)/(t*.19999999999999996)),hr=3**10,gr=Object.freeze([L[0]+L[1]/2,L[2]-L[3]/2]);function _r(e=globalThis.location?.search??``){return a(`windowlight`,e)!==`off`}var vr=e=>!!e&&e.sunScale>0&&e.sunDir[1]>.05;function yr(e,t,n){return!e||t===`off`||t===`day`&&(e===`street`||!n)?null:e}function br(e){let{width:t,height:n,colors:r}=e,i=t,a=n,o=-1,s=-1;for(let e=0;e<n;e++)for(let n=0;n<t;n++)r[(e*t+n)*4]<128||(n<i&&(i=n),n>o&&(o=n),e<a&&(a=e),e>s&&(s=e));return o<0?null:[i/t,a/n,(o+1)/t,(s+1)/n]}function xr(e,t=!1){let{width:n,height:r,colors:i}=e,a=new Uint8Array(16384);for(let e=0;e<128;e++){let o=Math.min(r-1,Math.floor((e+.5)*r/128));for(let r=0;r<128;r++){let s=(o*n+Math.min(n-1,Math.floor((r+.5)*n/128)))*4;a[e*128+r]=(t?i[s+3]<128:i[s]>127)?255:0}}return a}function Sr(e){let t=e.colors,n=new Uint8ClampedArray(t.length);for(let e=0;e<t.length;e+=4)t[e+3]<128&&n.fill(255,e,e+4);return{colors:n,width:e.width,height:e.height}}function Cr(e,t,n){let r=n.U,i=n.V,a=r[1]*i[2]-r[2]*i[1],o=r[2]*i[0]-r[0]*i[2],s=r[0]*i[1]-r[1]*i[0],c=i[1]*s-i[2]*o,l=i[2]*a-i[0]*s,u=i[0]*o-i[1]*a,d=o*r[2]-s*r[1],f=s*r[0]-a*r[2],p=a*r[1]-o*r[0],m=r[0]*c+r[1]*l+r[2]*u,h=i[0]*d+i[1]*f+i[2]*p,g=t*7*4;e[g]=n.c[0],e[g+1]=n.c[1],e[g+2]=n.c[2],e[g+3]=n.reach,e[g+4]=c/m,e[g+5]=l/m,e[g+6]=u/m,e[g+7]=n.uv[0],e[g+8]=d/h,e[g+9]=f/h,e[g+10]=p/h,e[g+11]=n.uv[1],e[g+12]=n.nf[0],e[g+13]=n.nf[1],e[g+14]=n.nf[2],e[g+15]=n.uv[2],e[g+16]=n.src[0],e[g+17]=n.src[1],e[g+18]=n.src[2],e[g+19]=n.uv[3],e[g+20]=n.gobo[0],e[g+21]=n.gobo[1],e[g+22]=n.gobo[2],e[g+23]=n.layer+256*n.kind,e[g+24]=n.spill[0],e[g+25]=n.spill[1],e[g+26]=n.spill[2],e[g+27]=n.area}function wr(e,t,n){let r=t*7*4;e[r+20]*=n,e[r+21]*=n,e[r+22]*=n,e[r+24]*=n,e[r+25]*=n,e[r+26]*=n}function Tr(e,t,n,r=[0,0,0]){let i=.5*Math.abs(n[1])+er;return r[0]=e[0]-t[0]*$n,r[1]=e[1]+i-t[1]*$n,r[2]=e[2]-t[2]*$n,r}var Er=(e,t,n)=>Math.sqrt(e*e+t*t+n*n);function Dr(e,t,n,r,i=!0){let a=e.c,o=e.U,s=e.V,c=e.nf,l=c[0],u=c[1],d=c[2],f=o[0]*l+o[1]*u+o[2]*d,p=o[0]-l*f,m=o[1]-u*f,h=o[2]-d*f,g=Er(p,m,h)||1;p/=g,m/=g,h/=g;let _=u*h-d*m,v=d*p-l*h,y=l*m-u*p,b=e.kind===Qn.lamp,x=b?2*tr:ar*(e.reach+e.halfDiag),S=1/0,C=-1/0,w=1/0,T=-1/0;for(let e=0;e<4;e++){let t=e&1?.5:-.5,n=e&2?.5:-.5,r=o[0]*t+s[0]*n,i=o[1]*t+s[1]*n,a=o[2]*t+s[2]*n,c=r*p+i*m+a*h,l=r*_+i*v+a*y;c<S&&(S=c),c>C&&(C=c),l<w&&(w=l),l>T&&(T=l)}S-=x,C+=x,w-=x,T+=x;let E=i?6:0,D=Math.min(S,-E),O=Math.max(C,E),k=Math.min(w,-E),A=Math.max(T,E),j=Math.max(0,E);if(t&&b){let t=e.src[0]-a[0],n=e.src[1]-a[1],r=e.src[2]-a[2],i=t*p+n*m+r*h,o=t*_+n*v+r*y,s=t*l+n*u+r*d,c=e.reach,f=Math.min(c,c+s);if(s<0&&f>0){let e=(f-s)/-s;D=Math.min(D,Math.max(i-c,Math.min(S,i+e*(S-i)))),O=Math.max(O,Math.min(i+c,Math.max(C,i+e*(C-i)))),k=Math.min(k,Math.max(o-c,Math.min(w,o+e*(w-o)))),A=Math.max(A,Math.min(o+c,Math.max(T,o+e*(T-o)))),j=Math.max(j,f)}}else if(t){let t=e.reach+e.halfDiag,n=e.src[0],r=e.src[1],i=e.src[2],a=-(n*p+r*m+i*h)*t,o=-(n*_+r*v+i*y)*t,s=-(n*l+r*u+i*d)*t;s>0&&(D=Math.min(D,S,S+a),O=Math.max(O,C,C+a),k=Math.min(k,w,w+o),A=Math.max(A,T,T+o),j=Math.max(j,s))}let ee=.5*(D+O),te=.5*(k+A),M=.5*j,N=.5*(O-D),ne=.5*(A-k),P=.5*j;n[r]=a[0]+p*ee+_*te+c[0]*M,n[r+1]=a[1]+m*ee+v*te+c[1]*M,n[r+2]=a[2]+h*ee+y*te+c[2]*M,n[r+3]=p*N,n[r+4]=m*N,n[r+5]=h*N,n[r+6]=_*ne,n[r+7]=v*ne,n[r+8]=y*ne,n[r+9]=l*P,n[r+10]=u*P,n[r+11]=d*P}var B=e=>{let t=Number(e).toFixed(6).replace(/0+$/,``);return t.endsWith(`.`)?`${t}0`:t};function Or({atten:e=`wlClassicAtten(rl, r)`,shadow:t=!1,clusters:n=!1,wetGlint:r=!1}={}){return`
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
  float pw = ${B(2*tr)} * tt, pa = pw * length(r1.xyz), pb = pw * length(r2.xyz);
  float b = dot(w0, r2.xyz);   // the same for every tile: the row runs along the glass's u
  if (abs(b) > 0.5 + pb) return vec3(0.0);
  float a0 = dot(w0, r1.xyz), stp = (1.0 - tt) / r3.w;   // tile j's a is a0 - j stp (u* . PU is 1 / span-u)
  vec4 r5 = uWinF[o + 5], r6 = uWinF[o + 6];
  highp int code = int(r6.w + 0.5);
  highp int cnt = code / ${hr};
  int j0 = int(clamp(ceil((a0 - 0.5 - pa) / stp), 0.0, float(cnt))), j1 = int(clamp(floor((a0 + 0.5 + pa) / stp), -1.0, float(cnt - 1)));
  float lod = log2(max(max(pa * r3.w, pb * r4.w) * 128.0, 1.0)), layer = float(int(r5.w + 0.5) & 255), r = r0.w;
  vec3 acc = vec3(0.0);
  for (int j = j0; j <= j1; j++) {
    highp int st = (code / WL_P3[j]) % 3;
    if (st == 0) continue;   // a dark room
    float dq = length(r0.xyz + r6.xyz + r5.xyz * float(j) - uWinFrame[0].xyz);
    float wt = (1.0 - clamp((uWinFrame[0].w - dq) / (uWinFrame[0].w * ${B(.19999999999999996)}), 0.0, 1.0)) * clamp((uWinFrame[1].w - dq) / (uWinFrame[1].w * ${B(.19999999999999996)}), 0.0, 1.0);
    if (wt <= 0.0) continue;   // the near tier's, or past the far cut
    float u = r1.w + (a0 - float(j) * stp) * r3.w;
    if (st == 2 && (u < ${B(gr[0])} - pa * r3.w || u > ${B(gr[1])} + pa * r3.w)) continue;   // behind a curtain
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
  highp uvec2 cell = texelFetch(uClusterGrid, ivec2(tc.x + tc.y * 16, zc + ${Jn}), 0).rg;
  int cnt = int(cell.y);
  vec3 acc = vec3(0.0);
  for (int j = 0; j < 128; j++) {
    if (j >= cnt) break;
    highp int at = ${Yn} + int(cell.x) + j;
    int i = int(texelFetch(uClusterList, ivec2(at & 255, at >> ${Math.log2(256)}), 0).r) * 7;
    vec4 c0 = uWinL[i];
    vec3 rel = wp - c0.xyz;
    float d2 = dot(rel, rel);
    if (d2 >= c0.w * c0.w) continue;
    vec4 c3 = uWinL[i + 3];
    float s = dot(rel, c3.xyz);
    if (s <= 0.0) continue;   // behind the glass: the wall it stands in keeps its light
    float d = sqrt(d2);
    if (d2 < ${B(36)}) {   // the glass's glow, a small lit area
      vec4 c6 = uWinL[i + 6];
      float x2 = d2 / ${B(36)}, win = (1.0 - x2 * x2) * (1.0 - x2 * x2);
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
    float pw = kind == 0 ? ${B(2*tr)} * tt : ${B(ar)} * tt;   // the source's footprint on the glass's plane, metres
    float pa = pw * length(c1.xyz), pb = pw * length(c2.xyz);   // ... in the aperture's own units
    if (abs(a) > 0.5 + pa || abs(b) > 0.5 + pb) continue;   // the ray crosses the wall, not the window or its soft edge
    if (kind == 2 && wp.y < c0.y - 0.5 / max(length(c2.xyz), 1e-4) - ${B(or)}) continue;   // no sun map: a storey down is under a floor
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
  highp uvec2 fcell = texelFetch(uClusterGrid, ivec2(tc.x + tc.y * 16, zc + ${Xn}), 0).rg;
  int fcnt = int(fcell.y);
  for (int j = 0; j < 127; j++) {
    if (j >= fcnt) break;
    highp int at = ${Zn} + int(fcell.x) + j;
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
  vec3 start = wp + n * ${B(.02)};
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
  return mix(1.0, ${B(.15)}, occ);
}
// scatter 0 = stones/road, 1 = soil - soil always softens more than paving at the same distance
vec3 winGlint(vec3 wp, vec3 n, vec3 V, float pw, float scatter) {
  if (uWinOn == 0) return vec3(0.0);
  ivec2 tc = clamp(ivec2((gl_FragCoord.xy - uClusterRect.xy) * uClusterRect.zw), ivec2(0), ivec2(15, 8));
  int zc = clamp(int(log(max((dot(uCamFwd.xyz, wp) + uCamFwd.w) * uClusterZ.x, 1.0)) * uClusterZ.y), 0, 23);
  highp uvec2 cell = texelFetch(uClusterGrid, ivec2(tc.x + tc.y * 16, zc + ${Jn}), 0).rg;
  int cnt = int(cell.y);
  vec3 R = reflect(-V, n);
  if (R.y < 0.02) return vec3(0.0);
  float soil = clamp(scatter, 0.0, 1.0);
  vec3 acc = vec3(0.0);
  for (int j = 0; j < 128; j++) {
    if (j >= cnt) break;
    highp int at = ${Yn} + int(cell.x) + j;
    int i = int(texelFetch(uClusterList, ivec2(at & 255, at >> ${Math.log2(256)}), 0).r) * 7;
    vec4 c0 = uWinL[i], c3 = uWinL[i + 3], c5 = uWinL[i + 5];
    if ((int(c5.w + 0.5) >> 8) != 0) continue;   // lamp panes only
    float dn = dot(R, c3.xyz);
    if (dn >= -1e-3) continue;   // ray into the wall or past the glass
    float t = -dot(wp - c0.xyz, c3.xyz) / dn;
    if (t < 0.05 || t > c0.w) continue;
    float winD = length(c0.xyz - uCamPos);
    float blur = clamp(smoothstep(${B(Gn)}, ${B(Kn)}, winD) + soil * 0.7, 0.0, 1.0);
    float fade = 1.0 - smoothstep(${B(Kn)}, ${B(qn)}, winD);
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
    float lod = mix(${B(Un)}, ${B(Wn)}, blur) + soil * 1.8;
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
`}function V(e,t,n,r,i,a,o){e[t]=n[0]*r+n[4]*i+n[8]*a+n[12]*o,e[t+1]=n[1]*r+n[5]*i+n[9]*a+n[13]*o,e[t+2]=n[2]*r+n[6]*i+n[10]*a+n[14]*o}var H=(e,t,n,r)=>{e[0]=t,e[1]=n,e[2]=r},kr=()=>({c:[0,0,0],U:[0,0,0],V:[0,0,0],nf:[0,0,0],uv:[0,0,0,0],src:[0,0,0],gobo:[0,0,0],spill:[0,0,0],kind:0,layer:0,reach:0,area:0,halfDiag:0,beam:!1}),Ar=(e,t)=>e.d-t.d,jr=(e,t,n,r)=>Er(e[t]-n[0],e[t+1]-n[1],e[t+2]-n[2])-e[t+3]>r,Mr=16384,Nr=65536;function Pr(e,t,n){let r=e=>Math.round(e*256),i=new Map,a=[];for(let o=0;o<n.street.length;o++){if(Math.abs(n.nrm[3*o+1])>.5)continue;let s=(t+o)*18,c=e[s];if(e[s+14]>1e-4||e[s+16]<.9999){a.push(Fr([o],n));continue}let l=[e[s+1],r(e[s+2]-e[s+5]*c),r(e[s+3]-e[s+6]*c),r(e[s+4]-e[s+7]*c),r(e[s+5]),r(e[s+6]),r(e[s+7]),r(e[s+8]),r(e[s+9]),r(e[s+10]),r(e[s+11]),r(e[s+12]),r(e[s+13]),r(e[s+15]),r(e[s+17])].join(),u=i.get(l);u||i.set(l,u=[]),u.push(o)}let o=n=>e[(t+n)*18];for(let e of i.values()){e.sort((e,t)=>o(e)-o(t));let t=[e[0]];for(let r=1;r<=e.length;r++){let i=e[r];i!==void 0&&o(i)===o(t[t.length-1])+1&&t.length<10?t.push(i):(a.push(Fr(t,n)),i!==void 0&&(t=[i]))}}return a}function Fr(e,t){let n=e.length*hr,r=!1;return e.forEach((e,i)=>{t.street[e]&&(n+=(t.curtains[e]?2:1)*3**i,r=!0)}),{js:e,states:n,lit:r,rec:null,box:null,mask:null,ok:!1,ha:0,pu:0}}function Ir(e,t,n,r,i,a){let o=e.rec,s=e.box,c=e.js.length-1,l=o[20],u=o[21],d=o[22],f=o[0]+o[24]-t[0],p=o[1]+o[25]-t[1],m=o[2]+o[26]-t[2],h=-1,g=-1;for(let t=0,i=1;t<=c;t++,i*=3){if(Math.floor(e.states/i)%3==0)continue;let a=Er(f+l*t,p+u*t,m+d*t);a>n&&a<r&&(h<0&&(h=t),g=t)}if(h<0)return!1;e.ha>0||(h=0,g=c);let _=.5*(h+g)-.5*c,v=e.ha>0?(e.ha+.5*(g-h)*e.pu)/(e.ha+.5*c*e.pu):1;i[a]=s[0]+l*_,i[a+1]=s[1]+u*_,i[a+2]=s[2]+d*_,i[a+3]=s[3]*v,i[a+4]=s[4]*v,i[a+5]=s[5]*v;for(let e=6;e<12;e++)i[a+e]=s[e];return!0}var Lr=class{constructor(e,t){this.gl=e,this.deps=t,this.masks=new Map,this._layers=0,this._free=[],this._holder=[],this._mipsDirty=!1,this.sources={street:new Map,inside:new Map},this.data=new Float32Array(3584),this.boxes=new Float32Array(1536),this.space=Tn(128),this.farBoxes=new Float32Array(1524),this.farSpace=Tn(127),this.count=0,this.farData=new Float32Array(3564),this.farCount=0,this._cutFar=160,this._farCand=[],this._farPool=[],this._farUsed=0,this._fd=new Float32Array(127),this._farKeys=new Float64Array(1024),this._fitCut={street:1/0,inside:1/0,far:1/0},this._fitAt={street:-1/0,inside:-1/0,far:-1/0},this._rt=kr(),this.outside=null,this._cuts={street:72,inside:72},this._at={street:0,inside:0},this._cand=[],this._pool=[],this._used=0,this._pending=[],this._pendN=0,this._ld=new Float32Array(128),this._lf=new Float32Array(128),this._lt=kr(),this._whole=kr(),this._v=[0,0,0],this.stats={lights:0,candidates:0,cells:0,walked:0,built:0,dropped:0,far:0,rows:0},this.tex=null,this.ubo=null,this.farUbo=null}_ensureBlock(){if(this.ubo)return;let e=this.gl;this.ubo=e.createBuffer(),e.bindBuffer(e.UNIFORM_BUFFER,this.ubo),e.bufferData(e.UNIFORM_BUFFER,this.data.byteLength,e.DYNAMIC_DRAW),e.bindBufferBase(e.UNIFORM_BUFFER,3,this.ubo),this.farUbo=e.createBuffer(),e.bindBuffer(e.UNIFORM_BUFFER,this.farUbo),e.bufferData(e.UNIFORM_BUFFER,this.farData.byteLength,e.DYNAMIC_DRAW),e.bindBufferBase(e.UNIFORM_BUFFER,4,this.farUbo)}_ensureMasks(){if(this.tex)return;let e=this.gl;this.tex=e.createTexture(),this.deps.activeTexture(e.TEXTURE0+24),e.bindTexture(e.TEXTURE_2D_ARRAY,this.tex),e.texStorage3D(e.TEXTURE_2D_ARRAY,Math.log2(128)+1,e.R8,128,128,64),e.texParameteri(e.TEXTURE_2D_ARRAY,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D_ARRAY,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D_ARRAY,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D_ARRAY,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),this.deps.activeTexture(e.TEXTURE0)}bind(){if(this._ensureBlock(),!this.tex)return;let e=this.gl;this.deps.activeTexture(e.TEXTURE0+24),e.bindTexture(e.TEXTURE_2D_ARRAY,this.tex),this.deps.activeTexture(e.TEXTURE0)}addMask(e,t,n=!1){if(!t?.colors||this.masks.has(e))return;let r=n?Sr(t):t,i=br(r);i&&this.masks.set(e,{box:i,bytes:xr(r),layer:-1,used:-1/0})}dropMask(e){let t=this.masks.get(e);t&&(t.layer>=0&&(this._holder[t.layer]=null,this._free.push(t.layer)),this.masks.delete(e))}_resident(e,t){if(e.layer>=0)return e.used=t,!0;let n=this._free.length?this._free.pop():this._layers<64?this._layers++:-1;if(n<0){let e=null;for(let n of this._holder)n&&n.used<t&&(!e||n.used<e.used)&&(e=n);if(!e)return!1;n=e.layer,e.layer=-1}this._ensureMasks();let r=this.gl;return this.deps.activeTexture(r.TEXTURE0+24),r.bindTexture(r.TEXTURE_2D_ARRAY,this.tex),r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.texSubImage3D(r.TEXTURE_2D_ARRAY,0,0,0,n,128,128,1,r.RED,r.UNSIGNED_BYTE,e.bytes),r.pixelStorei(r.UNPACK_ALIGNMENT,4),this.deps.activeTexture(r.TEXTURE0),this._holder[n]=e,e.layer=n,e.used=t,this._mipsDirty=!0,!0}note(e,t,n,r,i){let a=this.sources[r],o=a.get(e);o||a.set(e,o=Object.assign([],{hint:0}));let s=o.length,c=null,l=4;for(let e=0;e<s;e++){let r=(o.hint+e)%s,a=o[r],u=a.m[12]-t[12],d=a.m[13]-t[13],f=a.m[14]-t[14];if(Math.abs(u)<.001&&Math.abs(d)<.001&&Math.abs(f)<.001&&Math.abs(a.m[0]-t[0])<1e-5&&Math.abs(a.m[2]-t[2])<1e-5){a.seen=i,a.remap=n,o.hint=(r+1)%s;return}let p=u*u+d*d+f*f;a.seen!==i&&p<l&&(l=p,c=a)}c?(c.m.set(t),c.subs=null,c.seen=i,c.remap=n):s<4096&&o.push({m:Float32Array.from(t),remap:n,seen:i,subs:null})}forget(e){this.sources.street.delete(e),this.sources.inside.delete(e)}shift(e){for(let t of Object.values(this.sources))for(let n of t.values())for(let t of n)if(t.m[12]+=e[0],t.m[13]+=e[1],t.m[14]+=e[2],t.subs){for(let n of t.subs)if(n){for(let t=0;t<n.ball.length;t+=4)n.ball[t]+=e[0],n.ball[t+1]+=e[1],n.ball[t+2]+=e[2];n.all[0]+=e[0],n.all[1]+=e[1],n.all[2]+=e[2];for(let t of n.tiles)if(t){for(let n=0;n<t.cent.length;n+=3)t.cent[n]+=e[0],t.cent[n+1]+=e[1],t.cent[n+2]+=e[2];for(let e of t.rows)e.mask=null}}}}setOutside(e){this.outside=e}sunFor(e,t,n=()=>`glass`){let r=this.outside;if(!r)return null;let i=vr(r)?r.sunDir:r.moonScale>0&&r.moonDir[1]>.05?r.moonDir:null;if(!i)return null;let a=(t,n)=>Math.hypot(t[n]-e[0],t[n+1]-e[1],t[n+2]-e[2])-t[n+3]>72,o=this._v;for(let[e,r]of this.sources.inside)if(!e._dead&&e.wl){for(let s of r)if(!(t-s.seen>2e4))for(let t=0;t<e.wl.length;t++){let r=e.wl[t],c=s.remap&&s.remap.has(r.key)?s.remap.get(r.key):r.key;if(!n(c)||!this.masks.has(c))continue;let l=this._cellsOf(s,t,r);if(!a(l.all,0))for(let e=0;e<l.tiles.length;e++){if(a(l.ball,e*4))continue;let t=r.cells[e*6+4],n=r.cells[e*6+5];for(let e=t*18;e<(t+n)*18;e+=18)if(V(o,0,s.m,r.ap[e+11],r.ap[e+12],r.ap[e+13],0),o[0]*i[0]+o[1]*i[1]+o[2]*i[2]<-.02*Math.hypot(o[0],o[1],o[2]))return i}}}return null}frame({kind:e,eye:t,view:n,proj:r,now:i,lamp:a=null,shadows:o=!1,glass:s,decode:c=null,dayOnly:l=!1}){let u=this._cand;u.length=0,this._used=0,this._pendN=0,this._farUsed=0,this.stats.walked=0,this.stats.built=0;let d=0,f=this.outside,p=vr(f)?f.sunDir:null,m=!p&&!l&&f&&f.moonScale>0&&f.moonDir[1]>.05?f.moonDir:null,h=dr(f),g=l?h:1,_=(p?sr:cr)*g,v=fr(h)*g,y=e=>c?c(e):[e[0],e[1],e[2]],b=a?y(a):null,x=f?p?y(f.sunColor).map(e=>e*f.sunScale):m?y(f.moonColor).map(e=>e*f.moonScale):null:null,S=f?y(f.sky):null;if(e===`street`?a:f)for(let[n,r]of this.sources[e])if(n._dead||!n.wl)this.sources[e].delete(n);else{for(let a=r.length-1;a>=0;a--){let o=r[a];i-o.seen>2e4?r.splice(a,1):d+=this._gather(n,o,e,t,s,u)}r.length||this.sources[e].delete(n)}d+=this._buildPending(e,t,u),this.stats.candidates=d,u.sort(Ar);let C=Math.min(u.length,128),w=Math.min(C<u.length?u[C-1].d:72,this._held(e,i)),T=this._at[e]?Math.max(0,Math.min(.25,(i-this._at[e])/1e3)):0;this._at[e]=i,this._cuts[e]=T>0?this._cuts[e]+(w-this._cuts[e])*(1-Math.exp(-3*T)):w,C<u.length&&(this._cuts[e]=Math.min(this._cuts[e],u[C].d));let E=Math.min(this._cuts[e],72),D=0;this.stats.dropped=0;for(let t=0;t<C;t++){let n=u[t];if(n.d>=E)break;let r=mr(n.d,E);if(!this._resident(n.mask,i))continue;let a=e===`street`?this._lampLight(n,b,r):this._sunLight(n,p??m,_,v,x,S,o,r);a&&(Cr(this.data,D,a),Dr(a,a.beam,this.boxes,D*12),this._ld[D]=n.d,this._lf[D]=r,D++)}let O=this._fitBand(this.boxes,D,n,r,this.space,t=>{this._cuts[e]=Math.min(this._cuts[e],this._ld[t])});if(O<D){E=this._ld[O];for(let e=0;e<O;e++)wr(this.data,e,mr(this._ld[e],E)/this._lf[e]);this._fitCut[e]=E,this._fitAt[e]=i}D=O;let k=e===`street`&&b?this._farFrame(t,E,b,i,T):0,A=this._fitBand(this.farBoxes,k,n,r,this.farSpace,e=>{this._cutFar=Math.min(this._cutFar,this._fd[e]),this.farData[3563]=this._cutFar,this._fitCut.far=this._cutFar,this._fitAt.far=i});if(this._mipsDirty){let e=this.gl;this.deps.activeTexture(e.TEXTURE0+24),e.bindTexture(e.TEXTURE_2D_ARRAY,this.tex),e.generateMipmap(e.TEXTURE_2D_ARRAY),this.deps.activeTexture(e.TEXTURE0),this._mipsDirty=!1}if(this.count=D,this.farCount=A,this.stats.lights=D,this.stats.far=A,!D&&!A)return 0;this.stats.cells=this.space.total;let j=this.gl;return this._ensureBlock(),D&&(j.bindBuffer(j.UNIFORM_BUFFER,this.ubo),j.bufferSubData(j.UNIFORM_BUFFER,0,this.data,0,D*7*4)),A&&(j.bindBuffer(j.UNIFORM_BUFFER,this.farUbo),j.bufferSubData(j.UNIFORM_BUFFER,0,this.farData,0,A*7*4),j.bufferSubData(j.UNIFORM_BUFFER,14224,this.farData,3556,8)),D+A}_held(e,t){return t-this._fitAt[e]<1e3?this._fitCut[e]:1/0}_fitBand(e,t,n,r,i,a){let o=t;for(;o>0&&!Fn(e,o,n,r,i);)o=Math.min(o-1,Math.floor(o*xn/i.need*.9));return o||Fn(e,0,n,r,i),o<t&&(a(o),this.stats.dropped+=t-o),o}_farFrame(e,t,n,r,i){let a=this._farCand,o=this._farPool,s=t*pr;this._farKeys.length<this._farUsed&&(this._farKeys=new Float64Array(2*this._farUsed));let c=this._farKeys,l=0;for(let e=0;e<this._farUsed;e++)o[e].dMax>s&&(c[l++]=Math.floor(o[e].dMin*Mr)*Nr+e);c.subarray(0,l).sort();for(let e=0;e<l;e++)a[e]=o[c[e]%Nr];this.stats.rows=l;let u=Math.min(l,127),d=Math.min(u<l?a[u-1].dMin:160,this._held(`far`,r));this._cutFar=i>0?this._cutFar+(d-this._cutFar)*(1-Math.exp(-3*i)):d,u<l&&(this._cutFar=Math.min(this._cutFar,a[u].dMin));let f=Math.min(this._cutFar,160),p=0;for(let t=0;t<u;t++){let n=a[t];if(n.dMin>=f)break;if(!this._resident(n.mask,r)||!this._rowRecord(n)||!Ir(n.row,e,s,f,this.farBoxes,p*12))continue;let i=n.row.rec;i[23]=n.mask.layer+256*Qn.row,this.farData.set(i,p*7*4),this._fd[p]=n.dMin,p++}let m=this.farData;return m[3556]=e[0],m[3557]=e[1],m[3558]=e[2],m[3559]=t,m[3560]=n[0]*nr,m[3561]=n[1]*nr,m[3562]=n[2]*nr,m[3563]=f,p}_gather(e,t,n,r,i,a){let o=0,s=n===`street`?160:72;for(let c=0;c<e.wl.length;c++){let l=e.wl[c],u=t.remap&&t.remap.has(l.key)?t.remap.get(l.key):l.key,d=i(u);if(!d||n===`street`&&d!==`window`)continue;let f=this.masks.get(u);if(!f)continue;let p=this._cellsOf(t,c,l);if(!jr(p.all,0,r,s))for(let e=0;e<p.tiles.length;e++){if(jr(p.ball,e*4,r,s))continue;if(p.tiles[e]){o+=this._gatherBuilt(t,l,p,e,f,n,r,a);continue}let i=this._pending[this._pendN]??={d:0,s:null,sub:null,p:null,ci:0,mask:null};this._pendN++,i.d=Math.hypot(p.ball[e*4]-r[0],p.ball[e*4+1]-r[1],p.ball[e*4+2]-r[2]),i.s=t,i.sub=l,i.p=p,i.ci=e,i.mask=f}}return o}_gatherBuilt(e,t,n,r,i,a,o,s){let c=n.ball,l=r*4,u=Er(c[l]-o[0],c[l+1]-o[1],c[l+2]-o[2])-c[l+3]>72?0:this._gatherCell(e,t,n.tiles[r],r,i,a,o,s);return a===`street`&&this._gatherRows(e,t,n.tiles[r],r,i,o),u}_gatherRows(e,t,n,r,i,a){let o=n.cent;for(let s of n.rows){if(!s.lit)continue;let c=s.js[0]*3,l=s.js[s.js.length-1]*3,u=o[c]-a[0],d=o[c+1]-a[1],f=o[c+2]-a[2],p=o[l]-o[c],m=o[l+1]-o[c+1],h=o[l+2]-o[c+2],g=p*p+m*m+h*h,_=g>0?Math.max(0,Math.min(1,-(u*p+d*m+f*h)/g)):0,v=Er(u+p*_,d+m*_,f+h*_);if(v>160||this._farUsed>=Nr)continue;let y=this._farPool[this._farUsed]??={row:null,dMin:0,dMax:0,mask:null,s:null,sub:null,ci:0,t:null};this._farUsed++,y.row=s,y.dMin=v,y.dMax=Math.max(Er(u,d,f),Er(u+p,d+m,f+h)),y.mask=i,y.s=e,y.sub=t,y.ci=r,y.t=n}}_gatherCell(e,t,n,r,i,a,o,s){let c=0,l=t.ap,u=i.box,d=t.cells[r*6+4],f=n.cent;this.stats.walked+=n.street.length;for(let t=0;t<n.street.length;t++){if(a===`street`&&!n.street[t])continue;let r=(d+t)*18;if(!(Math.min(l[r+16],u[2])-Math.max(l[r+14],u[0])>.001&&Math.min(l[r+17],u[3])-Math.max(l[r+15],u[1])>.001))continue;let p=Math.hypot(f[3*t]-o[0],f[3*t+1]-o[1],f[3*t+2]-o[2]);if(p>72)continue;let m=this._pool[this._used]??={d:0,s:null,ap:null,k:0,j:0,t:null,mask:null};this._used++,m.d=p,m.s=e,m.ap=l,m.k=r,m.j=t,m.t=n,m.mask=i,s.push(m),c++}return c}_buildPending(e,t,n){let r=this._pendN,i=this._pending,a=0,o=0;if(r>1){let e=i.slice(0,r).sort(Ar);for(let t=0;t<r;t++)i[t]=e[t]}for(let s=0;s<r;s++){let r=i[s];!r.p.tiles[r.ci]&&(o===0||o<384)&&(r.p.tiles[r.ci]=this._cellTiles(r.s,r.sub,r.ci),o+=r.sub.cells[r.ci*6+5],a+=this._gatherBuilt(r.s,r.sub,r.p,r.ci,r.mask,e,t,n)),r.s=null,r.sub=null,r.p=null,r.mask=null}return this.stats.built=o,a}_cellsOf(e,t,n){e.subs??=[];let r=e.subs[t];if(r)return r;let i=n.cells,a=i.length/6,o=e.m,s=Math.hypot(o[0],o[1],o[2]);r={ball:new Float64Array(4*a),all:new Float64Array(4),tiles:Array(a).fill(null)};let c=r.ball,l=r.all;for(let e=0;e<a;e++)V(c,4*e,o,i[e*6],i[e*6+1],i[e*6+2],1),c[4*e+3]=i[e*6+3]*s,l[0]+=c[4*e]/a,l[1]+=c[4*e+1]/a,l[2]+=c[4*e+2]/a;for(let e=0;e<a;e++)l[3]=Math.max(l[3],Math.hypot(c[4*e]-l[0],c[4*e+1]-l[1],c[4*e+2]-l[2])+c[4*e+3]);return e.subs[t]=r,r}_cellTiles(e,t,n){let r=t.ap,i=t.cells[n*6+4],a=t.cells[n*6+5],o=e.m,s=this._v,c={cent:new Float32Array(3*a),nrm:new Float32Array(3*a),street:new Uint8Array(a),curtains:Array(a).fill(null)},l=e=>Math.floor(e*4+.5);for(let e=0;e<a;e++){let t=(i+e)*18,n=.5*(r[t+14]+r[t+16]),a=.5*(r[t+15]+r[t+17]);V(c.cent,3*e,o,r[t+2]+r[t+5]*n+r[t+8]*a,r[t+3]+r[t+6]*n+r[t+9]*a,r[t+4]+r[t+7]*n+r[t+10]*a,1),V(s,0,o,r[t+11],r[t+12],r[t+13],0);let u=Math.hypot(s[0],s[1],s[2])||1,d=s[0]/u,f=s[1]/u,p=s[2]/u;c.nrm[3*e]=d,c.nrm[3*e+1]=f,c.nrm[3*e+2]=p,V(s,0,o,r[t+2]+r[t+5]*n+r[t+8]*a,r[t+3]+r[t+6]*n+r[t+9]*a,r[t+4]+r[t+7]*n+r[t+10]*a,0);let m=Math.floor((d*s[0]+f*s[1]+p*s[2])*40+.5),h=St(l(d),l(f),l(p),m,r[t],r[t+1]);c.street[e]=Ct(h)&&Math.abs(f)<=.5?1:0;let g=wt(h);Tt(g)&&(c.curtains[e]=Et(g))}return c.rows=Pr(r,i,c),c}_rowRecord(e){let{row:t,s:n,sub:r,ci:i,t:a,mask:o}=e;if(t.mask===o)return t.ok;t.mask=o;let s=r.ap,c=(r.cells[i*6+4]+t.js[0])*18,l=n.m,u=o.box,d=this._rt,f=t.js[0],p=Math.max(s[c+14],u[0]),m=Math.min(s[c+16],u[2]),h=Math.max(s[c+15],u[1]),g=Math.min(s[c+17],u[3]);if(t.ok=!1,!(m-p>.001&&g-h>.001))return!1;let _=m-p,v=g-h,y=.5*(p+m),b=.5*(h+g);V(d.U,0,l,s[c+5]*_,s[c+6]*_,s[c+7]*_,0),V(d.V,0,l,s[c+8]*v,s[c+9]*v,s[c+10]*v,0),V(d.c,0,l,s[c+2]+s[c+5]*y+s[c+8]*b,s[c+3]+s[c+6]*y+s[c+9]*b,s[c+4]+s[c+7]*y+s[c+10]*b,1),H(d.nf,a.nrm[3*f],a.nrm[3*f+1],a.nrm[3*f+2]);let x=d.U,S=d.V;if(d.area=Math.hypot(x[1]*S[2]-x[2]*S[1],x[2]*S[0]-x[0]*S[2],x[0]*S[1]-x[1]*S[0]),!(d.area>1e-6&&d.area<400))return!1;d.uv[0]=y,d.uv[1]=b,d.uv[2]=_,d.uv[3]=v,d.halfDiag=.5*Math.hypot(x[0]+S[0],x[1]+S[1],x[2]+S[2]),Tr(d.c,d.nf,S,d.src),d.kind=Qn.lamp,d.reach=12,d.layer=0;let C=t.rec??=new Float32Array(28);Cr(C,0,d);let w=this._v;V(w,0,l,s[c+5],s[c+6],s[c+7],0),C[20]=w[0],C[21]=w[1],C[22]=w[2],C[24]=a.cent[3*f]-d.c[0],C[25]=a.cent[3*f+1]-d.c[1],C[26]=a.cent[3*f+2]-d.c[2],C[27]=t.states;let T=t.box??=new Float32Array(12),E=t.js.length-1;Dr(d,!0,T,0,!1);let D=Math.hypot(T[3],T[4],T[5]),O=.5*E*Math.hypot(w[0],w[1],w[2]);if(T[0]+=w[0]*.5*E,T[1]+=w[1]*.5*E,T[2]+=w[2]*.5*E,D>0){let e=(D+O)/D;T[3]*=e,T[4]*=e,T[5]*=e}return t.ha=D,t.pu=Math.hypot(w[0],w[1],w[2]),t.ok=!0,!0}_aperture(e,t,n){let{ap:r,k:i,s:a,mask:o,t:s,j:c}=e,l=a.m,u=Math.max(r[i+14],o.box[0]),d=Math.min(r[i+16],o.box[2]),f=Math.max(r[i+15],o.box[1]),p=Math.min(r[i+17],o.box[3]);if(t&&(u=Math.max(u,t[0]),d=Math.min(d,t[1])),!(d-u>.001&&p-f>.001))return!1;let m=d-u,h=p-f,g=.5*(u+d),_=.5*(f+p),v=n.U,y=n.V;return V(v,0,l,r[i+5]*m,r[i+6]*m,r[i+7]*m,0),V(y,0,l,r[i+8]*h,r[i+9]*h,r[i+10]*h,0),V(n.c,0,l,r[i+2]+r[i+5]*g+r[i+8]*_,r[i+3]+r[i+6]*g+r[i+9]*_,r[i+4]+r[i+7]*g+r[i+10]*_,1),H(n.nf,s.nrm[3*c],s.nrm[3*c+1],s.nrm[3*c+2]),n.area=Math.hypot(v[1]*y[2]-v[2]*y[1],v[2]*y[0]-v[0]*y[2],v[0]*y[1]-v[1]*y[0]),n.area>1e-6&&n.area<400&&(n.uv[0]=g,n.uv[1]=_,n.uv[2]=m,n.uv[3]=h,n.halfDiag=.5*Math.hypot(v[0]+y[0],v[1]+y[1],v[2]+y[2]),!0)}_lampLight(e,t,n){let r=this._lt,i=e.t.curtains[e.j];if(!this._aperture(e,i,r))return null;let a=i&&this._aperture(e,null,this._whole)?this._whole:null;a&&(r.area+=(a.area-r.area)*ir),Tr(a?a.c:r.c,r.nf,r.V,r.src);let o=nr*n,s=rr*n;return H(r.gobo,t[0]*o,t[1]*o,t[2]*o),H(r.spill,t[0]*s,t[1]*s,t[2]*s),r.kind=Qn.lamp,r.layer=e.mask.layer,r.reach=12,r.beam=!0,r}_sunLight(e,t,n,r,i,a,o,s){let c=this._lt;if(!this._aperture(e,null,c))return null;let l=!!t&&!!i&&t[0]*c.nf[0]+t[1]*c.nf[1]+t[2]*c.nf[2]<-.02,u=l?n*s:0,d=r*s;return l?H(c.gobo,i[0]*u,i[1]*u,i[2]*u):H(c.gobo,0,0,0),H(c.spill,a[0]*d,a[1]*d,a[2]*d),c.gobo[0]+c.gobo[1]+c.gobo[2]+c.spill[0]+c.spill[1]+c.spill[2]>1e-4?(l?H(c.src,t[0],t[1],t[2]):H(c.src,0,1,0),c.kind=o?Qn.sun:Qn.sunBare,c.layer=e.mask.layer,c.reach=l?24:6,c.beam=l,c):null}get grid(){return this.space}release(){let e=this.gl;this.tex&&e.deleteTexture(this.tex),this.ubo&&e.deleteBuffer(this.ubo),this.farUbo&&e.deleteBuffer(this.farUbo),this.tex=null,this.ubo=null,this.farUbo=null,this.masks.clear(),this._layers=0,this._free.length=0,this._holder.length=0}},Rr=`uniform float uMeshAlpha;   // POI-2: 0 the opaque world (alpha 1, INCIDENT 2026-09-04's law); above 0 a translucent draw (render/meshAlpha.js)
float meshAlphaOf(float a) { return uMeshAlpha > 0.0 ? a * uMeshAlpha : 1.0; }`,zr=Object.freeze([`repeat`,`clamp`,`mirror`]),Br=Object.freeze([`nearest`,`linear`]);function Vr(e,t,n){let r=t=>t===`clamp`?e.CLAMP_TO_EDGE:t===`mirror`?e.MIRRORED_REPEAT:e.REPEAT,i=t?.filter===`linear`,a=i?e.LINEAR:e.NEAREST,o=n?i?e.LINEAR_MIPMAP_LINEAR??a:e.NEAREST_MIPMAP_NEAREST??a:a;return{wrapS:r(t?.wrapS),wrapT:r(t?.wrapT),mag:a,min:o}}var Hr=e=>`#s:${zr.includes(e?.wrapS)?e.wrapS:`repeat`},${zr.includes(e?.wrapT)?e.wrapT:`repeat`},${Br.includes(e?.filter)?e.filter:`nearest`}`;function Ur(e,t=new Float32Array(24)){for(let n=0;n<3;n++){let r=n*8;t[r]=e[3]+e[n],t[r+1]=e[7]+e[4+n],t[r+2]=e[11]+e[8+n],t[r+3]=e[15]+e[12+n],t[r+4]=e[3]-e[n],t[r+5]=e[7]-e[4+n],t[r+6]=e[11]-e[8+n],t[r+7]=e[15]-e[12+n]}return t}function Wr(e,t,n=0,r=0,i=0){let a=t[0]+n,o=t[1]+r,s=t[2]+i,c=t[3]+n,l=t[4]+r,u=t[5]+i;for(let t=0;t<24;t+=4){let n=e[t],r=e[t+1],i=e[t+2],d=e[t+3],f=n>=0?c:a,p=r>=0?l:o,m=i>=0?u:s;if(n*f+r*p+i*m+d<0)return!0}return!1}function Gr(e){let t=1/0,n=1/0,r=1/0,i=-1/0,a=-1/0,o=-1/0;for(let s=0;s<e.length;s+=3){let c=e[s],l=e[s+1],u=e[s+2];c<t&&(t=c),c>i&&(i=c),l<n&&(n=l),l>a&&(a=l),u<r&&(r=u),u>o&&(o=u)}return[t,n,r,i,a,o]}function Kr(e,t,n=[0,0,0,0,0,0]){let r=1/0,i=1/0,a=1/0,o=-1/0,s=-1/0,c=-1/0;for(let n=0;n<8;n++){let l=n&1?e[3]:e[0],u=n&2?e[4]:e[1],d=n&4?e[5]:e[2],f=t[0]*l+t[4]*u+t[8]*d+t[12],p=t[1]*l+t[5]*u+t[9]*d+t[13],m=t[2]*l+t[6]*u+t[10]*d+t[14];f<r&&(r=f),f>o&&(o=f),p<i&&(i=p),p>s&&(s=p),m<a&&(a=m),m>c&&(c=m)}return n[0]=r,n[1]=i,n[2]=a,n[3]=o,n[4]=s,n[5]=c,n}function qr(e,t,n=[0,0,0,0,0,0]){if(!e||!(e.length>=4)||!t)return null;let r=t[0]*e[0]+t[4]*e[1]+t[8]*e[2]+t[12],i=t[1]*e[0]+t[5]*e[1]+t[9]*e[2]+t[13],a=t[2]*e[0]+t[6]*e[1]+t[10]*e[2]+t[14],o=e[3]*Math.sqrt(Math.max(t[0]*t[0]+t[1]*t[1]+t[2]*t[2],t[4]*t[4]+t[5]*t[5]+t[6]*t[6],t[8]*t[8]+t[9]*t[9]+t[10]*t[10]));return n[0]=r-o,n[1]=i-o,n[2]=a-o,n[3]=r+o,n[4]=i+o,n[5]=a+o,n}function Jr(e,t){let n=1/0,r=1/0,i=1/0,a=-1/0,o=-1/0,s=-1/0;for(let t of e)t[0]<n&&(n=t[0]),t[0]>a&&(a=t[0]),t[1]<r&&(r=t[1]),t[1]>o&&(o=t[1]),t[2]<i&&(i=t[2]),t[2]>s&&(s=t[2]);let c=t.w/2;return[n-c,r,i-c,a+c,o+t.h,s+c]}function Yr(){return a(`cull`)===`off`}var Xr=Object.freeze([0,0,0]);function Zr(e,t=new Float32Array(24)){Ur(e,t);for(let e=0;e<6;e++){let n=Math.hypot(t[e*4],t[e*4+1],t[e*4+2])||1;t[e*4]/=n,t[e*4+1]/=n,t[e*4+2]/=n,t[e*4+3]/=n}return t}function Qr(e,t,n,r,i){for(let a=0;a<6;a++)if(e[a*4]*t+e[a*4+1]*n+e[a*4+2]*r+e[a*4+3]<-i)return!1;return!0}function $r(e,t=null,n=0,r=-1,i=3){let a=1/0,o=1/0,s=1/0,c=-1/0,l=-1/0,u=-1/0,d=t?r<0?t.length-n:r:Math.floor(e.length/i),f=e=>(t?t[n+e]:e)*i;for(let t=0;t<d;t++){let n=f(t),r=e[n],i=e[n+1],d=e[n+2];r<a&&(a=r),r>c&&(c=r),i<o&&(o=i),i>l&&(l=i),d<s&&(s=d),d>u&&(u=d)}let p=new Float32Array(4);if(d===0)return p;p[0]=(a+c)/2,p[1]=(o+l)/2,p[2]=(s+u)/2;let m=0;for(let t=0;t<d;t++){let n=f(t),r=e[n]-p[0],i=e[n+1]-p[1],a=e[n+2]-p[2],o=r*r+i*i+a*a;o>m&&(m=o)}return p[3]=Math.sqrt(m),p}var ei=8192;function*ti(e,t=ei){let n=Math.floor(e.length/3),r=1/0,i=1/0,a=1/0,o=-1/0,s=-1/0,c=-1/0;for(let l=0;l<n;l+=t){for(let u=l*3,d=Math.min(n,l+t)*3;u<d;u+=3){let t=e[u],n=e[u+1],l=e[u+2];t<r&&(r=t),t>o&&(o=t),n<i&&(i=n),n>s&&(s=n),l<a&&(a=l),l>c&&(c=l)}yield}let l=new Float32Array(4);if(n===0)return l;l[0]=(r+o)/2,l[1]=(i+s)/2,l[2]=(a+c)/2;let u=0;for(let r=0;r<n;r+=t){for(let i=r*3,a=Math.min(n,r+t)*3;i<a;i+=3){let t=e[i]-l[0],n=e[i+1]-l[1],r=e[i+2]-l[2],a=t*t+n*n+r*r;a>u&&(u=a)}yield}return l[3]=Math.sqrt(u),l}function ni(e,t,n,r=0){return ii(e,t,ri(e),n,r)}function ri(e){return Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10]))}function ii(e,t,n,r,i=0){let a=t[0],o=t[1],s=t[2];return r[i]=e[0]*a+e[4]*o+e[8]*s+e[12],r[i+1]=e[1]*a+e[5]*o+e[9]*s+e[13],r[i+2]=e[2]*a+e[6]*o+e[10]*s+e[14],r[i+3]=t[3]*n,r}function ai(e,t){return!t.bounded||Qr(e,t.sphere[0],t.sphere[1],t.sphere[2],t.sphere[3])}function oi(e,t,n){if(!t.bounded)return!0;let r=n*4,i=t.subSpheres[r+3];return i<0||Qr(e,t.subSpheres[r],t.subSpheres[r+1],t.subSpheres[r+2],i)}function si(e,t){let n=e.bounds;if(!n)return null;let r=e.origin;return t[0]=n[0]+(r?r[0]:0),t[1]=n[1]+(r?r[1]:0)+di(e),t[2]=n[2]+(r?r[2]:0),t[3]=ci(e)+(e.size?.h??0)*li,t}function ci(e){let t=e.bounds[3],n=e.size;if(!n)return t;let r=(n.w*n.w+n.h*n.h)*.25;return r>t*t*(1+1e-6)?Math.sqrt(r):t}var li=0;function ui(e){li=Number.isFinite(e)&&e>0?Math.min(1,e):0}function di(e){return(e.size?.h??0)*.5}function fi(e){return Math.hypot(e.w,e.h)*.5}var pi=new Float64Array(4);function mi(e,t){let n=si(t,pi);return!n||Qr(e,n[0],n[1],n[2],n[3])}function hi(e){let t=e.length,n=t>16?4:1,r=new Float32Array(t*3);for(let n=0;n<t;n++){let t=e[n];r[n*3]=t[0],r[n*3+1]=t[1],r[n*3+2]=t[2]}let i=1/0,a=1/0,o=-1/0,s=-1/0;for(let e=0;e<t*3;e+=3){let t=r[e],n=r[e+2];t<i&&(i=t),t>o&&(o=t),n<a&&(a=n),n>s&&(s=n)}let c=(o-i)/n||1,l=(s-a)/n||1,u=new Int32Array(t),d=new Uint32Array(n*n+1);for(let e=0;e<t;e++){let t=Math.min(n-1,Math.floor((r[e*3]-i)/c)),o=Math.min(n-1,Math.floor((r[e*3+2]-a)/l));u[e]=t*n+o,d[u[e]+1]++}for(let e=0;e<n*n;e++)d[e+1]+=d[e];let f=d.slice(0,n*n),p=new Float32Array(t*3);for(let e=0;e<t;e++){let t=f[u[e]]++*3;p[t]=r[e*3],p[t+1]=r[e*3+1],p[t+2]=r[e*3+2]}let m=new Float32Array(n*n*4);for(let e=0;e<n*n;e++){let t=d[e]*3,n=d[e+1]*3;if(t===n){m[e*4+3]=-1;continue}let r=1/0,i=1/0,a=1/0,o=-1/0,s=-1/0,c=-1/0;for(let e=t;e<n;e+=3)p[e]<r&&(r=p[e]),p[e]>o&&(o=p[e]),p[e+1]<i&&(i=p[e+1]),p[e+1]>s&&(s=p[e+1]),p[e+2]<a&&(a=p[e+2]),p[e+2]>c&&(c=p[e+2]);let l=(r+o)/2,u=(i+s)/2,f=(a+c)/2,h=0;for(let e=t;e<n;e+=3){let t=p[e]-l,n=p[e+1]-u,r=p[e+2]-f;t*t+n*n+r*r>h&&(h=t*t+n*n+r*r)}m[e*4]=l,m[e*4+1]=u,m[e*4+2]=f,m[e*4+3]=Math.sqrt(h)*(1+1e-6)+1e-4}return{G:n,x0:i,z0:a,x1:o,z1:s,sx:c,sz:l,start:d,pts:p,cs:m,hw:NaN,hh:NaN,half:0,vol:null}}function gi(e,t){return(e+t)*(1+1e-5)+.001}function _i(e){let t=e._place,n=e.size;return(t.hw!==n.w||t.hh!==n.h)&&(t.hw=n.w,t.hh=n.h,t.half=fi(n)),t.half}var vi=new Int32Array(4);function yi(e,t,n,r,i){if(r<e.x0||t>e.x1||i<e.z0||n>e.z1)return!1;let a=e.G-1;return vi[0]=Math.max(0,Math.min(a,Math.floor((t-e.x0)/e.sx))),vi[1]=Math.max(0,Math.min(a,Math.floor((r-e.x0)/e.sx))),vi[2]=Math.max(0,Math.min(a,Math.floor((n-e.z0)/e.sz))),vi[3]=Math.max(0,Math.min(a,Math.floor((i-e.z0)/e.sz))),!0}var bi=new Float64Array(5);function xi(e,t,n,r,i,a){let o=bi;return o[0]=t,o[1]=n,o[2]=r,o[3]=i,o[4]=a,Si(e,o)}function Si(e,t){let n=t[0],r=t[1],i=t[2],a=t[3],o=t[4],s=e._place,c=e.origin||Xr,l=o+n,u=r-c[0],d=i-c[1]-di(e),f=a-c[2];if(!yi(s,u-l,f-l,u+l,f+l))return!1;let p=s.G,m=s.cs,h=s.start,g=s.pts;for(let e=vi[0],t=vi[1];e<=t;e++)for(let t=e*p+vi[2],n=e*p+vi[3];t<=n;t++){let e=m[t*4+3];if(e<0)continue;let n=l+e;if(!(Math.abs(m[t*4]-u)>n||Math.abs(m[t*4+1]-d)>n||Math.abs(m[t*4+2]-f)>n)){for(let e=h[t]*3,n=h[t+1]*3;e<n;e+=3)if(Math.abs(g[e]-u)<=l&&Math.abs(g[e+1]-d)<=l&&Math.abs(g[e+2]-f)<=l)return!0}}return!1}function Ci(e,t,n){let r=e._place,i=e.origin||Xr,a=i[0],o=i[1]+di(e),s=i[2],c=r.cs,l=r.start,u=r.pts;for(let e=0,i=r.G*r.G;e<i;e++){let r=c[e*4+3];if(!(r<0||!Qr(n,c[e*4]+a,c[e*4+1]+o,c[e*4+2]+s,r+t))){for(let r=l[e]*3,i=l[e+1]*3;r<i;r+=3)if(Qr(n,u[r]+a,u[r+1]+o,u[r+2]+s,t))return!0}}return!1}var wi=new Map,Ti=0,Ei=1,Di=new Set,Oi=new WeakMap;function ki(e){let t=2166136261;for(let n=0;n<24;n++)t=Math.imul(t^e[n],16777619),t^=t>>>15;return t}function Ai(e){if(!(e instanceof Float32Array)||e.length!==24)return 0;let t=Oi.get(e);t===void 0&&(t=new Uint32Array(e.buffer,e.byteOffset,24),Oi.set(e,t));let n=ki(t),r=wi.get(n);if(r!==void 0)find:for(let e=0;e<r.length;e++){let n=r[e];for(let e=0;e<24;e++)if(n.bits[e]!==t[e])continue find;return n.id}if(!Di.has(n))return Di.size>=512&&Di.clear(),Di.add(n),0;Di.delete(n),Ti>=512&&(wi=new Map,Ti=0);let i={bits:Uint32Array.from(t),id:Ei++},a=wi.get(n);return a===void 0?wi.set(n,[i]):a.push(i),Ti++,i.id}function ji(e,t,n,r){if(r===0)return Ci(e,t,n);let i=e._place,a=e.origin||Xr,o=e.size?.h??0,s=i.vol;s??=i.vol=new Map;let c=s.get(r);if(c!==void 0&&c.rad===t&&c.ox===a[0]&&c.oy===a[1]&&c.oz===a[2]&&c.h===o)return c.ans;let l=Ci(e,t,n);return c===void 0?(s.size>=128&&s.clear(),s.set(r,{rad:t,ox:a[0],oy:a[1],oz:a[2],h:o,ans:l}),l):(c.rad=t,c.ox=a[0],c.oy=a[1],c.oz=a[2],c.h=o,c.ans=l,l)}function Mi(e){return(e._bbKey==null||e._bbKeyRecord!==e.record||e._bbKeyFrame!==e.frame||e._bbKeyArchive!==e.archive)&&(e._bbKeyRecord=e.record,e._bbKeyFrame=e.frame,e._bbKeyArchive=e.archive,e._bbKey=e.frame==null?`${e.archive}_${e.record}`:`${e.archive}_${e.record}#${e.frame}`,e._bbKeyId=Bi(e._bbKey)),e._bbKey}var Ni=new Map,Pi=[],Fi=new Int32Array(256),U=new Int32Array(64),Ii=[],Li=[],Ri=[],zi=(e,t)=>{let n=Pi[Ii[e]],r=Pi[Ii[t]];return n<r?-1:+(n>r)};function Bi(e){let t=Ni.get(e);if(t===void 0&&(t=Pi.length,Ni.set(e,t),Pi.push(e),t>=Fi.length)){let e=new Int32Array(Fi.length*2);e.set(Fi),Fi=e}return t}function Vi(e,t=e.length){if(t<2)return e;let n=0;for(let r=0;r<t;r++){let t=e[r],i=t._bbKeyId??=Bi(t._bbKey),a=Fi[i];if(a===0){if(a=++n,Fi[i]=a,Ii[a-1]=i,a>U.length){let e=new Int32Array(U.length*2);e.set(U),U=e}U[a-1]=0}U[a-1]++}if(n>1){Li.length=n;for(let e=0;e<n;e++)Li[e]=e;Li.sort(zi);let r=0;for(let e=0;e<n;e++){let t=Li[e],n=U[t];U[t]=r,r+=n}for(let n=0;n<t;n++){let t=e[n];Ri[U[Fi[t._bbKeyId]-1]++]=t}for(let n=0;n<t;n++)e[n]=Ri[n],Ri[n]=null}for(let e=0;e<n;e++)Fi[Ii[e]]=0;return e}var Hi=Object.freeze({patch:Object.freeze([Object.freeze({cell:1,weight:.35}),Object.freeze({cell:4,weight:.4}),Object.freeze({cell:16,weight:.25})]),edge:.07,salt:1397641047,fade:Object.freeze([2,2])}),Ui=6.4,Wi=Ui,W=e=>Number.isInteger(e)?`${e}.0`:`${e}`;function Gi(){let e=Hi.edge,t=Hi.patch;return`// PRECIP4 (render/snowCoverGlsl.js; the law is systems/weather/snowpack.js)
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
  vec2 rel = vec2(uEcoOrigin.xy - uSnowWin.xy) + local / ${W(Wi)};   // world tiles from the window's first point, x east, z north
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
  vec2 lt = local / ${W(Wi)};
  // AUDIT PRECIP GROUND-8: the patches band-limited by the fragment's footprint (gx, gy: tiles a screen pixel - the
  // tile's own gradient, GRAIN1's) - an octave whose cell the footprint reaches is its mean, and what the patches no
  // longer resolve is their mean, the share itself: the distant snowline stands still as the eye moves
  float fw = max(length(gx), length(gy)), p = 0.0, keep = 0.0;
${t.map((e,t)=>`  { float a = clamp(${W(Hi.fade[0])} - ${W(Hi.fade[1])} * fw / ${W(e.cell)}, 0.0, 1.0); p += ${W(e.weight)} * mix(0.5, snowNoise(lt, ${e.cell}, ${Hi.salt+t}u), a); keep += ${W(e.weight)} * a; }`).join(`
`)}
  if (keep <= 0.0) return c;
  p = clamp((p - 0.5) * 2.2 + 0.5, 0.0, 1.0);   // the sum's middle widened, so a half cover is half the ground
  return mix(c, smoothstep(${W(-e)}, ${W(e)}, ${W(-e)} + ${W(1+2*e)} * c - p), keep);
}
// AUDIT PRECIP GROUND-9: the share of the ground a snow lying ON it may take (the Snowfall mod's surface,
// render/snowfallGlsl.js): the ground's own cover on the snow lane - never a drift on green grass - and the whole ground
// off it, where DFU's winter dresses every tile and the mod's own gate asks the season
float snowLaid(vec2 local, float y, vec2 gx, vec2 gy) {
  return uSnowSet.y < 0.5 ? 1.0 : snowCover(local, y, gx, gy);
}
`}function Ki(e=``){return`${Gi()}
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
`}var qi=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)};function Ji(e,t,n){let r=(Math.imul(e,2376512323)^Math.imul(t,3625334849)^Math.imul(n>>>0,3407524639))>>>0;return r^=r>>>16,r=Math.imul(r,2146121005)>>>0,r^=r>>>15,r=Math.imul(r,2221713035)>>>0,r^=r>>>16,(r>>>8)*(1/16777216)}function Yi(e,t,n,r,i,a){let o=e/i,s=t/i,c=Math.floor(o),l=Math.floor(s),u=Math.trunc(n/i)+c,d=Math.trunc(r/i)+l,f=o-c,p=s-l,m=f*f*(3-2*f),h=p*p*(3-2*p),g=Ji(u,d,a),_=Ji(u+1,d,a),v=Ji(u,d+1,a),y=Ji(u+1,d+1,a),b=g+(_-g)*m;return b+(v+(y-v)*m-b)*h}function Xi(e,t,n,r,i){let a=Hi.edge,o=e;if(o<=0||o>=1)return Math.max(0,Math.min(1,o));let s=t/Wi,c=n/Wi,l=0;return Hi.patch.forEach((e,t)=>{l+=e.weight*Yi(s,c,r,i,e.cell,Hi.salt+t>>>0)}),l=Math.min(1,Math.max(0,(l-.5)*2.2+.5)),qi(-a,a,-a+(1+2*a)*o-l)}var Zi=Object.freeze([46,47,55]),Qi=Zi[0],$i=Object.freeze({soft:.07,wander:Object.freeze([Object.freeze({cells:32,amp:.12}),Object.freeze({cells:128,amp:.06}),Object.freeze({cells:512,amp:.05})]),salt:213});$i.soft+$i.wander.reduce((e,t)=>e+t.amp,0);var ea=Object.freeze((()=>{let e=[0,0];for(let t=0;t<64;t++){let n=!1;for(let e=0;e<4;e++)u[t<<2|e]&&(n=!0);n&&(e[t>>5]=(e[t>>5]|1<<(t&31))>>>0)}return e})()),G=e=>Number.isInteger(e)?`${e}.0`:String(e),ta=1.2,na=.2,ra=1.6,ia=.45,aa=.5,oa=Object.freeze([.96,.995]),sa=.22,ca=`#version 300 es
precision highp float;
precision highp usampler2D;
in vec2 vUV;
uniform highp sampler2D uDepth;
uniform sampler2D uFrame;
uniform vec4 uProjInfo;
uniform vec4 uRect;
uniform vec2 uCanvas;
uniform mat4 uVP;
uniform mat3 uViewRot;
uniform vec3 uCamPos;
uniform vec4 uWet;
uniform usampler2D uTilemap;   // the chunk under the eye (renderer stashes it)
uniform vec4 uRoadMap;   // origin.xz, tileSize m, enabled
uniform highp ivec2 uEcoOrigin;   // same lattice as terrain snowNoise / wetGround
out vec4 outColor;
// shortcut: one tilemap (eye's chunk); pixels outside 0..128 stay matte
float roadGate(vec3 wp) {
  if (uRoadMap.w < 0.5) return 0.0;
  vec2 unwrapped = (wp.xz - uRoadMap.xy) / uRoadMap.z;
  if (unwrapped.x < 0.0 || unwrapped.y < 0.0 || unwrapped.x >= 128.0 || unwrapped.y >= 128.0) return 0.0;
  highp uint r = texelFetch(uTilemap, ivec2(unwrapped), 0).r >> 2u;
  return (r == ${Zi[0]}u || r == ${Zi[1]}u || r == ${Zi[2]}u) ? 1.0 : 0.0;
}
float depthAt(vec2 wuv) {
  return textureLod(uDepth, (uRect.xy + wuv * uRect.zw) / uCanvas, 0.0).r;
}
vec2 texelUV(vec2 wuv) {
  vec2 px = floor(uRect.xy + wuv * uRect.zw) + 0.5;
  return (px - uRect.xy) / uRect.zw;
}
vec3 viewAt(vec2 uvIn) {
  vec2 uv = texelUV(uvIn);
  float z = depthAt(uv) * 2.0 - 1.0;
  float vz = -uProjInfo.w / (z + uProjInfo.z);
  vec2 ndc = uv * 2.0 - 1.0;
  return vec3(ndc.x * (-vz) / uProjInfo.x, ndc.y * (-vz) / uProjInfo.y, vz);
}
vec3 worldAt(vec2 wuv) {
  return uCamPos + uViewRot * viewAt(wuv);
}
vec2 project(vec3 p) {
  vec4 clip = uVP * vec4(p, 1.0);
  if (clip.w <= 0.0) return vec2(-1.0);
  return clip.xy / clip.w * 0.5 + 0.5;
}
float pudHash(ivec2 c, uint salt) {
  uint h = (uint(c.x) * 0x8da6b343u) ^ (uint(c.y) * 0xd8163841u) ^ (salt * 0xcb1ab31fu);
  h ^= h >> 16u; h *= 0x7feb352du; h ^= h >> 15u; h *= 0x846ca68bu; h ^= h >> 16u;
  return float(h >> 8u) * (1.0 / 16777216.0);
}
float pudNoise(vec2 lt, int cell, uint salt) {
  vec2 q = lt / float(cell);
  vec2 fl = floor(q);
  // match snowNoise: lattice keyed by the chunk's first world tile, not raw world xz
  highp ivec2 i = uEcoOrigin / cell + ivec2(fl);
  vec2 fr = q - fl;
  vec2 u = fr * fr * (3.0 - 2.0 * fr);
  float a = pudHash(i, salt), b = pudHash(i + ivec2(1, 0), salt);
  float c = pudHash(i + ivec2(0, 1), salt), d = pudHash(i + ivec2(1, 1), salt);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
vec3 sampleBlur(vec2 hitUV, float along) {
  vec2 base = (uRect.xy + hitUV * uRect.zw) / uCanvas;
  float rad = mix(${G(2.5)}, ${G(6)}, smoothstep(2.0, 22.0, along));
  vec2 px = rad / vec2(textureSize(uFrame, 0));
  vec3 c = texture(uFrame, base).rgb * 0.30;
  c += texture(uFrame, base + vec2(px.x, 0.0)).rgb * 0.12;
  c += texture(uFrame, base - vec2(px.x, 0.0)).rgb * 0.12;
  c += texture(uFrame, base + vec2(0.0, px.y)).rgb * 0.12;
  c += texture(uFrame, base - vec2(0.0, px.y)).rgb * 0.12;
  c += texture(uFrame, base + px * 1.6).rgb * 0.055;
  c += texture(uFrame, base - px * 1.6).rgb * 0.055;
  c += texture(uFrame, base + vec2(px.x, -px.y) * 1.6).rgb * 0.055;
  c += texture(uFrame, base + vec2(-px.x, px.y) * 1.6).rgb * 0.055;
  c += texture(uFrame, base + vec2(px.x * 2.2, 0.0)).rgb * 0.025;
  c += texture(uFrame, base - vec2(px.x * 2.2, 0.0)).rgb * 0.025;
  c += texture(uFrame, base + vec2(0.0, px.y * 2.2)).rgb * 0.025;
  c += texture(uFrame, base - vec2(0.0, px.y * 2.2)).rgb * 0.025;
  return c;
}
void main() {
  if (uWet.y <= ${G(na)}) { outColor = vec4(0.0); return; }
  vec2 wuv = (vUV * uCanvas - uRect.xy) / uRect.zw;
  if (wuv.x < 0.0 || wuv.x > 1.0 || wuv.y < 0.0 || wuv.y > 1.0) { outColor = vec4(0.0); return; }
  float d01 = depthAt(wuv);
  if (d01 >= 0.999) { outColor = vec4(0.0); return; }
  vec3 wp = worldAt(wuv);
  if (wp.y > uCamPos.y - ${G(aa)}) { outColor = vec4(0.0); return; }
  float dist = length(uCamPos - wp);
  float distFade = smoothstep(${G(70)}, ${G(8)}, dist);
  if (distFade <= 0.001) { outColor = vec4(0.0); return; }
  vec3 dx = dFdx(wp), dy = dFdy(wp);
  vec3 n = normalize(cross(dx, dy));
  if (n.y < 0.0) n = -n;
  float flatN = smoothstep(${G(oa[0])}, ${G(oa[1])}, n.y);
  if (flatN <= 0.001) { outColor = vec4(0.0); return; }
  // pixel-local metres like wetGround(vLocalXZ), not raw world xz
  vec2 lt = (wp.xz - uRoadMap.xy) / ${G(Ui)};
  float p = 0.6 * pudNoise(lt, 1, 1347765316u) + 0.4 * pudNoise(lt, 4, 1347765317u);
  float th = 1.0 - ${G(.45)} * uWet.y;
  float road = roadGate(wp);   // soil never takes the building mirror
  if (road <= 0.001) { outColor = vec4(0.0); return; }
  float pud = smoothstep(th - ${G(sa)} * 0.35, th + ${G(sa)}, p) * flatN * road;
  if (pud <= ${G(na)}) { outColor = vec4(0.0); return; }
  vec3 V = normalize(uCamPos - wp);
  vec3 nFlat = vec3(0.0, 1.0, 0.0);
  vec3 R = reflect(-V, nFlat);
  if (R.y < 0.04) { outColor = vec4(0.0); return; }
  float maxT = mix(${G(40)}, ${G(64)}, smoothstep(10.0, 40.0, dist));
  float thick = mix(${G(ra)}, ${G(ra*1.35)}, smoothstep(10.0, 40.0, dist));
  float ry = max(R.y, 0.05);
  float t0 = clamp(${G(ta)} / ry, 0.5, maxT);
  float t1 = clamp(${G(10)} / ry, 0.5, maxT);
  if (t1 < t0) { float s = t0; t0 = t1; t1 = s; }
  // Best geometric hit in the span (soft thick) - UV average of heights re-collapsed to a mid-facade strip
  vec2 hitUV = vec2(-1.0);
  float tHit = 0.0;
  float best = 0.0;
  for (int i = 0; i < 5; i++) {
    float u = (float(i) + 0.5) / ${G(5)};
    float t = mix(t0, t1, u);
    vec3 rayP = wp + R * t;
    vec2 uv = project(rayP);
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) continue;
    if (uv.y < wuv.y) continue;
    if (depthAt(uv) >= 0.999) continue;
    vec3 sceneW = worldAt(uv);
    if (sceneW.y < wp.y + ${G(ia)}) continue;
    float err = length(sceneW - rayP);
    float conf = exp((-err * err) / max(2.0 * thick * thick, 1e-4));
    float edge = min(min(uv.x, uv.y), min(1.0 - uv.x, 1.0 - uv.y));
    conf *= smoothstep(0.0, 0.05, edge);
    conf *= smoothstep(0.25, 0.85, t);
    if (conf > best) { best = conf; hitUV = uv; tHit = t; }
  }
  if (best < 0.03) { outColor = vec4(0.0); return; }
  vec3 col = sampleBlur(hitUV, tHit);
  float lum = dot(col, vec3(0.25, 0.55, 0.2));
  col *= mix(1.12, 0.55, smoothstep(0.55, 1.7, lum));
  float fres = mix(0.4, 1.0, pow(1.0 - max(dot(nFlat, V), 0.0), 3.5));
  float a = fres * pud * distFade * best * ${G(.65)};
  outColor = vec4(col, a);
}`,la=`#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uPuddle;
out vec4 outColor;
void main() {
  outColor = texture(uPuddle, vUV);
}
`,ua=.25,da=Object.freeze([.3,.8]);function fa(e=globalThis.location?.search??``){if(a(`wet`,e)===`off`||!s())return`off`;let t=o(`wetWorld`);return t===`off`||t===`wet`||t===`full`?t:`full`}function pa(e=globalThis.location?.search??``){return fa(e)!==`off`}function ma(e=globalThis.location?.search??``){return fa(e)===`full`}function ha(e,t,n=0){return e!==`rain`&&e!==`storm`?0:Math.max(0,Math.min(1,Number(t)||0))*(1-Math.max(0,Math.min(1,Number(n)||0)))}var ga=e=>Math.max(0,Math.min(1,e)),_a=(e,t,n,r,i)=>e<t?Math.min(t,e+n/r):Math.max(t,e-n/i);function va(e,t,n){let r=ga(t/ua),i=ga((t-da[0])/(da[1]-da[0]));return!e||!(n>=0)?{wet:r,puddle:i}:{wet:_a(e.wet,r,n,10,120),puddle:_a(e.puddle,i,n,45,240)}}function ya({on:e=pa}={}){let t=null,n=null,r=new Float32Array(4);return{uniform:r,tick({minutes:i,shown:a,intensity:o,snow:s,tsec:c}){let l=e(),u=l?ha(a,o,s??0):0;return t=l?va(t,u,n==null?NaN:i-n):{wet:0,puddle:0},n=i,r[0]=t.wet,r[1]=t.puddle,r[2]=c%1e3,r[3]=u,r}}}function ba(e=globalThis.location?.search??``){return a(`air`,e)!==`off`}function xa(e=globalThis.location?.search??``){return a(`contact`,e)!==`off`}var Sa=.5,Ca=.25,wa=.8,Ta=.5,Ea=.6,Da=.02,Oa=.15,ka=.75,Aa=.15,ja=.6,Ma=.25,Na=.25,Pa=.6,Fa=.8,Ia=.15,La=.7,Ra=.05,za=.02,K=e=>Number.isInteger(e)?`${e}.0`:String(e),Ba=.15,Va=.96,Ha=.35,Ua=.35,Wa=3e3,Ga=.6,Ka=.3,qa=1/.9,Ja=.18,Ya=.7,Xa=1.8,Za=.6,Qa=.35,$a={calm:!1},eo=Object.freeze([-12,4]),to=Object.freeze([-2,2]),no=.85,ro=.28,io=1.04,ao=.1,oo=65535;function so(e,t){let n=(Math.log2(Math.max(e,1e-9))-t[0])/(t[1]-t[0]);return Math.min(Math.max(n,0),1)}function co(e){let t=Math.floor(so(e,to)*oo+.5),n=Math.floor(t/256);return[n,t-n*256]}function lo(e,t=new Float32Array(4)){return t[0]=e[0],t[1]=e[5],t[2]=e[10],t[3]=e[14],t}function uo(e,t,n){let r=t[0]*n[0]+t[4]*n[1]+t[8]*n[2],i=t[1]*n[0]+t[5]*n[1]+t[9]*n[2],a=t[2]*n[0]+t[6]*n[1]+t[10]*n[2],o=e[0]*r+e[4]*i+e[8]*a,s=e[1]*r+e[5]*i+e[9]*a,c=e[3]*r+e[7]*i+e[11]*a;return c>1e-6?[o/c*.5+.5,s/c*.5+.5]:null}function fo(e){return Ma*Math.sqrt(Math.max(e,0))}var po=Object.freeze((()=>{let e=[];for(let t=0;t<10;t++){let n=+(.3+.18*t).toFixed(2),r=+(.012*(t+1)*(t%2?-1:1)).toFixed(3);e.push([r,n],[-r,-n])}for(let t=0;t<4;t++){let n=.25*(t+1),r=+((.4+.05*t)*(t%2?1:-1)).toFixed(2);e.push([n,r],[-n,-r])}return e.map(e=>Object.freeze(e))})());function mo(e,t){return!(e>0)||t>e||t<e-2?t:e}var ho=131072;function go(e,t,n){let r=e=>(Math.round(e*8)%ho+ho)%ho;return(r(e)*ho+r(t))*ho+r(n)}var _o=Object.freeze([[-1,-1],[1,-1],[-1,1],[1,1]].map(e=>Object.freeze(e))),vo=`
uniform highp sampler2D uDepth;   // AUDIT-VC7 (G2): a fragment shader's samplers are lowp unless told - a depth read at lowp is not a depth
uniform vec4 uProjInfo;   // proj[0], proj[5], proj[10], proj[14]
uniform vec4 uRect;       // the world rect in canvas pixels
uniform vec2 uCanvas;
float viewDist(float d01) {
  float z = d01 * 2.0 - 1.0;
  return uProjInfo.w / (z + uProjInfo.z);   // -viewZ: positive, along the eye's -z
}
float depthAt(vec2 wuv) {   // AUDIT-VC7 (G3): level 0 by name - a depth image has no others, and a loop's branch has no derivatives to choose one by
  return textureLod(uDepth, (uRect.xy + wuv * uRect.zw) / uCanvas, 0.0).r;
}
`;function yo(e,t,n){let r=n[0]>0?n[0]:1,i=n[1]>0?n[1]:1;return e[0]=t[0]/r,e[1]=t[1]/i,e[2]=t[2]/r,e[3]=t[3]/i,e}var bo=`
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
  vec3 start = wp + n * ${K(za)};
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
  float ct = max(abs(dot(n, normalize(uCamPos - wp))), ${K(1/16)});
  float texelTan = 2.0 / (abs(uPrevProjInfo.y) * uPrevRect.w * float(textureSize(uPrevDepth, 0).y));
  float tol = ${K(Ra)} + ${K(za)} / ct + c0.w * texelTan * sqrt(1.0 - ct * ct) / ct;
  if (abs(c0.w - uPrevProjInfo.w / (z0 + uPrevProjInfo.z)) > tol) return 1.0;
  // LA-POST6: the steps are start + toLight * (len * i / steps) and a projection is linear in its point, so step i's
  // clip position is c0 + i * dc - one product for the march where there was one a step
  vec4 dc = uPrevVP * vec4(toLight * (len / ${K(4)}), 0.0);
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
    occ = max(occ, smoothstep(0.02, ${K(.1)}, behind) * (1.0 - smoothstep(uContactParams.y * 0.75, uContactParams.y, behind)));
  }
  return mix(1.0, uContactParams.z, occ);
}
`,xo=`
float airAdaptLog2(vec4 t) {
  return (floor(t.r * 255.0 + 0.5) * 256.0 + floor(t.g * 255.0 + 0.5)) / ${K(oo)} * ${K(to[1]-to[0])} + (${K(to[0])});
}
`,So=`
uniform highp sampler2D uAdapt;   // LA-AUDIT B5: sixteen bits, at a precision that holds them
${xo}
float elAdapt() {
  return exp2(airAdaptLog2(texture(uAdapt, vec2(0.5))));
}
`,q=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUV;
void main() {
  vUV = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`,Co=`
vec3 airDecode(vec3 c) {
  vec3 lo = c / 12.92;
  vec3 hi = pow((c + 0.055) / 1.055, vec3(2.4));
  return mix(hi, lo, step(c, vec3(0.04045)));
}
vec3 airEncode(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  vec3 lo = c * 12.92;
  vec3 hi = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;
  return mix(hi, lo, step(c, vec3(0.0031308)));
}
`,wo=`#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uFrame;
uniform highp sampler2D uPrev;   // AUDIT-EL F16: the eye's own multiplier, divided out - the frame is the ADAPTED image; LA-AUDIT B5: highp
uniform vec4 uRect;     // the world rect in canvas pixels
uniform vec2 uCanvas;
uniform sampler2D uVol;    // AUDIT VOL1: the glow the resolve will add - the eye adapts to the frame it will see
${Co}
${xo}
out vec4 outColor;
void main() {
  // AUDIT-EL F16: sixteen taps over this texel's cell of the world rect, not
  // one - a torch crossing a single tap moved the mean a stop as the camera
  // panned; and the luminance is the SCENE's, the eye divided out, so the
  // step aims at the unadapted world and not at its own output
  float prev = exp2(airAdaptLog2(texture(uPrev, vec2(0.5))));   // LA-POST4: the eye's sixteen bits
  vec2 cell = 1.0 / vec2(32.0);
  float acc = 0.0;
  for (int y = 0; y < 4; y++) {
    for (int x = 0; x < 4; x++) {
      vec2 t = vUV + (vec2(float(x), float(y)) + 0.5) * cell * 0.25 - cell * 0.5;
      vec2 uv = (uRect.xy + t * uRect.zw) / uCanvas;
      vec3 c = airDecode(texture(uFrame, uv).rgb) + airDecode(texture(uVol, t).rgb);   // AUDIT VOL1
      // LA-POST4: each tap's log clamped to the range the image encodes (lumTapLog) - a black tap scored -29.9 stops
      acc += clamp(log2(max(dot(c, vec3(0.2126, 0.7152, 0.0722)) / prev, 1e-9)), ${K(eo[0])}, ${K(eo[1])});
    }
  }
  float v = (acc / 16.0 - (${eo[0]}.0)) / ${eo[1]-eo[0]}.0;
  outColor = vec4(vec3(clamp(v, 0.0, 1.0)), 1.0);
}`,To=`#version 300 es
precision highp float;
in vec2 vUV;
uniform highp sampler2D uPrev;   // LA-AUDIT B5
uniform sampler2D uLum;
uniform vec4 uAdaptParams;   // dt, key, min, max
uniform vec2 uAdaptRates;    // open, close
${xo}
out vec4 outColor;
void main() {
  float prev = exp2(airAdaptLog2(texture(uPrev, vec2(0.5))));
  float lv = textureLod(uLum, vec2(0.5), ${Math.log2(32)}.0).r;
  float lum = exp2(lv * ${eo[1]-eo[0]}.0 + (${eo[0]}.0));
  float target = clamp(uAdaptParams.y / max(lum, 1e-6), uAdaptParams.z, uAdaptParams.w);
  float rate = target > prev ? uAdaptRates.x : uAdaptRates.y;
  float t = 1.0 - exp(-uAdaptParams.x * rate);
  float next = prev + (target - prev) * t;
  float v = clamp((log2(next) - (${to[0]}.0)) / ${to[1]-to[0]}.0, 0.0, 1.0);
  // LA-POST4: sixteen bits - the nearest step, its high byte in R and the rest in G (each an exact byte / 255)
  float q = floor(v * ${K(oo)} + 0.5);
  float hi = floor(q / 256.0);
  outColor = vec4(hi / 255.0, (q - hi * 256.0) / 255.0, 0.0, 1.0);
}`,Eo=e=>`#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uFrame;
uniform vec4 uRect;
uniform vec2 uCanvas;
uniform float uThreshold;
uniform vec2 uBloomSize;  // LA-AUDIT B3: the image's own texels
uniform sampler2D uVol;   // AUDIT VOL1: a halo's core is bright enough to bloom
${Co}
out vec4 outColor;
// LA-POST1: one quarter of the block - a bilinear read at a pixel corner, the 2x2 about it - with the glow, thresholded
vec3 brightTap(vec2 uv, vec3 glow) {
  vec3 c = airDecode(texture(uFrame, uv).rgb) + glow;
  return c * smoothstep(uThreshold, 1.0, dot(c, vec3(0.2126, 0.7152, 0.0722)));
}
void main() {
  // the block's centre - the corner of its middle four pixels. LA-AUDIT B3 (lens B measured it): ON A GRID OF FOUR.
  // A rect whose side is not four times the image's (1366 wide, a docked HUD's height, a dpr-scaled window) spread
  // the blocks a fraction apart, the centres fell between corners and the taps read single pixels: a 3x3 flame's
  // energy ran 0.25 to 0.5 over its 16 places at 94 of 1366 columns. Snapping each centre to its corner left the
  // fraction to gather into a column read twice (0.5) or a row read by no block (0). So the blocks are whole 4x4s on
  // one grid, centred on the rect: at most a pixel from where the image maps them, and only the grid's two edge blocks,
  // held inside the rect, read a column twice.
  vec2 grid = floor((uRect.zw - 4.0 * uBloomSize) * 0.5 + 0.5);
  vec2 uv = min(max(uRect.xy + grid + 4.0 * floor(gl_FragCoord.xy) + 2.0, uRect.xy + 2.0), uRect.xy + uRect.zw - 2.0) / uCanvas;
  vec2 px = 1.0 / uCanvas;                            // one full-resolution pixel
  vec3 glow = vec3(0.0)${e?` + airDecode(texture(uVol, vUV).rgb)`:``};
  vec3 acc = brightTap(uv + vec2(${K(_o[0][0])}, ${K(_o[0][1])}) * px, glow) + brightTap(uv + vec2(${K(_o[1][0])}, ${K(_o[1][1])}) * px, glow)
           + brightTap(uv + vec2(${K(_o[2][0])}, ${K(_o[2][1])}) * px, glow) + brightTap(uv + vec2(${K(_o[3][0])}, ${K(_o[3][1])}) * px, glow);
  outColor = vec4(acc * 0.25, 1.0);
}`,Do=(e,t)=>`#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uFrame;
uniform sampler2D uBloom;
uniform sampler2D uShaft;
uniform vec4 uRect;      // the world rect in canvas pixels
uniform vec2 uCanvas;
uniform vec4 uGrade;     // bloom gain, shaft gain, vignette, contrast
uniform sampler2D uAO;   // EL6: the occlusion off the frame's own depth
uniform float uAOMix;
uniform float uAOColor;   // STAGE1: multi-bounce colored GTAO
uniform float uColorGrade; // STAGE3: subtle filmic split-toning & vibrancy
uniform vec2 uPostFx;      // STAGE4: x = FXAA 3.11 on, y = FidelityFX CAS strength
uniform sampler2D uVol;  // VOL1: the lanterns' glow, tonemapped, through their shadows
${Co}
${n}
out vec4 outColor;
vec3 multiBounceAO(float ao, vec3 albedo) {
  vec3 a = 2.0404 * albedo - 0.3324;
  vec3 b = -4.7951 * albedo + 0.6417;
  vec3 cc = 2.7552 * albedo + 0.6903;
  return max(vec3(ao), ((ao * a + b) * ao + cc) * ao);
}
float fxaaLuma(vec3 rgb) { return dot(rgb, vec3(0.299, 0.587, 0.114)); }
const float FXAA_STEP[6] = float[6](1.0, 1.5, 2.0, 2.0, 4.0, 8.0);
void main() {
  vec2 wuv = (vUV * uCanvas - uRect.xy) / uRect.zw;
  bool inWorld = wuv.x >= 0.0 && wuv.x <= 1.0 && wuv.y >= 0.0 && wuv.y <= 1.0;
  vec3 frameSrgb = texture(uFrame, vUV).rgb;
  if (inWorld && (uPostFx.x > 0.5 || uPostFx.y > 0.001)) {
    vec2 px = 1.0 / uCanvas;
    vec2 uvMin = (uRect.xy + 0.5) / uCanvas;
    vec2 uvMax = (uRect.xy + uRect.zw - 0.5) / uCanvas;
    vec3 rgbN = texture(uFrame, clamp(vUV + vec2(0.0, px.y), uvMin, uvMax)).rgb;
    vec3 rgbS = texture(uFrame, clamp(vUV - vec2(0.0, px.y), uvMin, uvMax)).rgb;
    vec3 rgbE = texture(uFrame, clamp(vUV + vec2(px.x, 0.0), uvMin, uvMax)).rgb;
    vec3 rgbW = texture(uFrame, clamp(vUV - vec2(px.x, 0.0), uvMin, uvMax)).rgb;
    if (uPostFx.x > 0.5) {
      float lumaM = fxaaLuma(frameSrgb);
      float lumaN = fxaaLuma(rgbN);
      float lumaS = fxaaLuma(rgbS);
      float lumaE = fxaaLuma(rgbE);
      float lumaW = fxaaLuma(rgbW);
      float lumaMin = min(lumaM, min(min(lumaN, lumaS), min(lumaE, lumaW)));
      float lumaMax = max(lumaM, max(max(lumaN, lumaS), max(lumaE, lumaW)));
      float lumaRange = lumaMax - lumaMin;
      if (lumaRange >= max(0.0312, lumaMax * 0.125)) {
        float lumaNW = fxaaLuma(texture(uFrame, clamp(vUV + vec2(-px.x, px.y), uvMin, uvMax)).rgb);
        float lumaNE = fxaaLuma(texture(uFrame, clamp(vUV + vec2(px.x, px.y), uvMin, uvMax)).rgb);
        float lumaSW = fxaaLuma(texture(uFrame, clamp(vUV + vec2(-px.x, -px.y), uvMin, uvMax)).rgb);
        float lumaSE = fxaaLuma(texture(uFrame, clamp(vUV + vec2(px.x, -px.y), uvMin, uvMax)).rgb);
        float lumaNS = lumaN + lumaS;
        float lumaEW = lumaE + lumaW;
        float edgeH = abs(-2.0 * lumaW + lumaNW + lumaSW) + abs(-2.0 * lumaM + lumaNS) * 2.0 + abs(-2.0 * lumaE + lumaNE + lumaSE);
        float edgeV = abs(-2.0 * lumaN + lumaNW + lumaNE) + abs(-2.0 * lumaM + lumaEW) * 2.0 + abs(-2.0 * lumaS + lumaSW + lumaSE);
        bool isHorz = edgeH >= edgeV;
        float luma1 = isHorz ? lumaS : lumaW;
        float luma2 = isHorz ? lumaN : lumaE;
        float grad1 = luma1 - lumaM;
        float grad2 = luma2 - lumaM;
        bool is1Steepest = abs(grad1) >= abs(grad2);
        float gradScaled = 0.25 * max(abs(grad1), abs(grad2));
        float stepLen = isHorz ? px.y : px.x;
        float lumaLocalAvg = is1Steepest ? 0.5 * (luma1 + lumaM) : 0.5 * (luma2 + lumaM);
        if (is1Steepest) stepLen = -stepLen;
        vec2 curUv = vUV + (isHorz ? vec2(0.0, stepLen * 0.5) : vec2(stepLen * 0.5, 0.0));
        vec2 off = isHorz ? vec2(px.x, 0.0) : vec2(0.0, px.y);
        vec2 uv1 = curUv - off;
        vec2 uv2 = curUv + off;
        float lumaEnd1 = 0.0, lumaEnd2 = 0.0;
        bool reached1 = false, reached2 = false;
        for (int i = 0; i < 6; i++) {
          if (!reached1) {
            lumaEnd1 = fxaaLuma(texture(uFrame, clamp(uv1, uvMin, uvMax)).rgb) - lumaLocalAvg;
            reached1 = abs(lumaEnd1) >= gradScaled;
            if (!reached1) uv1 -= off * FXAA_STEP[i];
          }
          if (!reached2) {
            lumaEnd2 = fxaaLuma(texture(uFrame, clamp(uv2, uvMin, uvMax)).rgb) - lumaLocalAvg;
            reached2 = abs(lumaEnd2) >= gradScaled;
            if (!reached2) uv2 += off * FXAA_STEP[i];
          }
          if (reached1 && reached2) break;
        }
        float dist1 = isHorz ? (vUV.x - uv1.x) : (vUV.y - uv1.y);
        float dist2 = isHorz ? (uv2.x - vUV.x) : (uv2.y - vUV.y);
        bool isDir1 = dist1 < dist2;
        bool isLumaCenterSmaller = lumaM < lumaLocalAvg;
        bool correctVar = ((isDir1 ? lumaEnd1 : lumaEnd2) < 0.0) != isLumaCenterSmaller;
        float edgeOff = correctVar ? (0.5 - min(dist1, dist2) / max(dist1 + dist2, 1e-5)) : 0.0;
        float lumaAvg = (1.0 / 12.0) * (2.0 * (lumaNS + lumaEW) + lumaNW + lumaNE + lumaSW + lumaSE);
        float subpix = clamp(abs(lumaAvg - lumaM) / lumaRange, 0.0, 1.0);
        float subpixF = smoothstep(0.0, 1.0, subpix);
        float subpixOff = subpixF * subpixF * 0.75;
        float finalOff = max(edgeOff, subpixOff);
        vec2 finalUv = clamp(vUV + (isHorz ? vec2(0.0, stepLen * finalOff) : vec2(stepLen * finalOff, 0.0)), uvMin, uvMax);
        frameSrgb = texture(uFrame, finalUv).rgb;
      }
    }
    if (uPostFx.y > 0.001) {
      vec3 casMn = min(min(min(rgbN, rgbS), min(rgbE, rgbW)), frameSrgb);
      vec3 casMx = max(max(max(rgbN, rgbS), max(rgbE, rgbW)), frameSrgb);
      vec3 casAmp = sqrt(clamp(min(casMn, 2.0 - casMx) / max(casMx, vec3(1e-4)), 0.0, 1.0));
      float casPeak = -1.0 / mix(8.0, 5.0, clamp(uPostFx.y, 0.0, 1.0));
      vec3 casW = casAmp * casPeak;
      frameSrgb = clamp((frameSrgb + (rgbN + rgbS + rgbE + rgbW) * casW) / (1.0 + 4.0 * casW), 0.0, 1.0);
    }
  }
  vec3 c = airDecode(frameSrgb);
  if (inWorld) {
    float aoRaw = texture(uAO, wuv).r;
    if (aoRaw < 0.999 && uAOMix > 0.0) {
      if (uAOColor > 0.5) {
        float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float aoW = uAOMix * mix(1.0, 0.35, smoothstep(0.35, 1.1, lum));
        c *= mix(vec3(1.0), multiBounceAO(aoRaw, clamp(c, vec3(0.0), vec3(1.0))), aoW);
      } else {
        c *= mix(1.0, aoRaw, uAOMix);   // EL6: the crevice loses its light here, once, whole
      }
    }
    c += texture(uBloom, wuv).rgb * uGrade.x${t?` + texture(uShaft, wuv).rgb * uGrade.y`:``};
${e?`    c += airDecode(texture(uVol, wuv).rgb);   // VOL1: what elFinish added per fragment, once per pixel and shadowed
`:``}    float r = length((wuv - 0.5) * 2.0);
    c *= 1.0 - uGrade.z * smoothstep(0.55, 1.35, r);
    if (uColorGrade > 0.5) {
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float sh = 1.0 - smoothstep(0.02, 0.30, lum);
      float hi = smoothstep(0.28, 1.1, lum);
      c *= mix(vec3(1.0), vec3(0.91, 0.96, 1.08), sh * 0.75);
      c *= mix(vec3(1.0), vec3(1.08, 1.02, 0.91), hi * 0.75);
      c = max(mix(vec3(lum), c, 1.09), vec3(0.0));
    }
  }
  // EL5: THE CONTRAST IS IN DISPLAY SPACE. Around 0.18 in linear light it sent
  // everything under 0.007 linear (byte 18) to black - most of a dungeon, all
  // of a night street: the frame came back with six pixels in ten pure black.
  // Around mid-grey of the encoded value the same 1.04 is a grade, not a gate.
  vec3 e = airEncode(max(c, vec3(0.0)));
  e = (e - 0.5) * uGrade.w + 0.5;
  e += (bayer4(gl_FragCoord.xy) - ${r}) / 255.0;   // EL6: the dither, at the byte, zero-mean
  outColor = vec4(clamp(e, 0.0, 1.0), 1.0);
}`,Oo=`#version 300 es
precision highp float;
in vec2 vUV;
${vo}
${n}
uniform vec4 uAOParams;     // radius, strength, bias, unused
out vec4 outColor;
// AUDIT HQ1: THE POINT IS THE TEXEL'S. A depth read lands on a whole texel of the frame's depth image, but the
// position was reconstructed at the SAMPLE's own screen coordinate - a texel's depth paired with a point up to
// half a texel away from it - so a flat floor came back a hair above and below its own plane, texel by texel,
// and more so with distance (the depth slope per texel grows): the far floor of the probe read 0.73 with nothing
// near it. The uv is snapped to the texel's centre first, in the canvas's own pixels (the depth image is the
// canvas's; the world rect maps into it), so a surface point IS a point of the surface.
vec2 texelUV(vec2 wuv) {
  vec2 px = floor(uRect.xy + wuv * uRect.zw) + 0.5;
  return (px - uRect.xy) / uRect.zw;
}
vec3 posAt(vec2 uvIn) {
  vec2 uv = texelUV(uvIn);
  float z = depthAt(uv) * 2.0 - 1.0;
  float vz = -uProjInfo.w / (z + uProjInfo.z);
  vec2 ndc = uv * 2.0 - 1.0;
  return vec3(ndc.x * (-vz) / uProjInfo.x, ndc.y * (-vz) / uProjInfo.y, vz);
}
// HQ1: the horizon along one side of a slice - the highest angle (as a cosine against the view vector) any step
// reaches, each step's claim weighted down by its distance so the radius is a soft edge and not a cliff
float horizonAt(vec3 p, vec3 n, vec3 v, vec2 uv, vec2 dir, float radiusPx, float bias) {
  float h = -1.0;
  for (int i = 1; i <= 6; i++) {
    float t = (float(i) - 0.5) / 6.0;
    vec2 suv = uv + dir * t * radiusPx;
    if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) break;
    vec3 s = posAt(suv) - p;
    float d = length(s);
    float c = dot(s, v) / max(d, 1e-5);
    float w = clamp((uAOParams.x - d) / (uAOParams.x * ${Ea}), 0.0, 1.0);   // a step's claim is whole to 1 - AIR_AO_FALLOFF of the radius, then eases to nothing at it (the reference's own shape)
    c = mix(-1.0, c, w);
    // AUDIT HQ1: a step must RISE above the surface's own plane by the bias to be a horizon - a flat floor read off
    // a half-size depth image lands a hair above and below its own plane texel by texel, and without this every
    // flat surface shaded itself a fifth (the crate top read 0.81 on the probe)
    if (dot(s, n) > bias) h = max(h, c);
  }
  return h;
}
void main() {
  float d0 = depthAt(vUV);
  vec3 p = posAt(vUV);
  // AUDIT FLICKER F3: THE DERIVATIVES BEFORE ANY RETURN. A quad on the skyline mixes sky and geometry, and a derivative
  // taken after the sky's pixels returned is undefined (GLSL ES 3.00 8.9) - the GPU decides what the partner holds: 9
  // of 120 rim pixels differed between three legal behaviours, NaN among them. Taken here, every quad computes them
  // whole; a degenerate cross faces the eye.
  vec3 pdx = dFdx(p), pdy = dFdy(p);
  if (d0 >= 0.99999) { outColor = vec4(1.0); return; }
  // AUDIT HQ1: the quad's derivative stands. A normal from the nearer neighbour each way (the silhouette-edge
  // mitigation) was tried and read WORSE on SwiftShader (the crate's two flanks 0.71 / 0.95 against 0.95 / 0.96
  // here); the depth-aware blur keeps an edge quad's normal from smearing past its edge.
  vec3 cr = cross(pdx, pdy);
  vec3 n = dot(cr, cr) > 1e-30 ? normalize(cr) : -normalize(p);
  if (dot(n, -p) < 0.0) n = -n;   // a normal faces the eye whatever the projection's handedness did to the derivatives
  vec3 v = normalize(-p);
  // the radius on screen, in the AO image's uv: the world radius over the view distance, through the focal term
  // (AUDIT HQ1: its magnitude - the hosts' projection is x-mirrored, so proj[0] is negative)
  float radiusPx = uAOParams.x * abs(uProjInfo.x) / max(-p.z, 1e-3) * 0.5;
  if (radiusPx * max(uRect.z, uRect.w) < 0.75) { outColor = vec4(vec3(${Ta}), 1.0); return; }
  // EL6: the slices' rotation is a 4x4 ORDERED pattern, not a hash - the 4x4
  // box blur after it averages exactly one tile, so the pattern cancels; a
  // hash was grain that never cancelled, and in the dark the grain was all
  // a texture had ("textures in the dark look weird")
  // AUDIT HQ1: a quarter turn, not a whole one - a slice is a LINE through the pixel and the second slice is the
  // first's perpendicular, so orientations repeat every quarter turn; sixteen levels over a whole turn were four
  // orientations said four times, which the 4x4 blur tile could not tell apart (rows paired up on the probe)
  float ang = bayer4(gl_FragCoord.xy) * 1.5707963;
  float vis = 0.0;
  for (int k = 0; k < 2; k++) {
    float a = ang + float(k) * ${(Math.PI/2).toFixed(7)};   // HQ1: the slices a quarter turn apart
    // AUDIT HQ1: the march is a CIRCLE IN VIEW SPACE. A uv step (du, dv) is a view step (du / proj[0], dv / proj[5])
    // times the depth, so a view-space circle of radius r is the uv ellipse (cos a, sin a * |proj[5] / proj[0]|) *
    // r * |proj[0]| / (2 depth) - the y term carries the ASPECT, |proj[5] / proj[0]| (1.6 at 16:9). The first cut
    // had the ratio upside down, so the vertical marches reached a third of the radius and a floor's own plane read
    // as a horizon where the too-short slice met its neighbour's.
    vec2 dir = vec2(cos(a), sin(a) * abs(uProjInfo.y / uProjInfo.x));
    // the slice's plane: the view vector and the marched direction IN VIEW SPACE - the unscaled circle, with screen
    // +x being view -x under the hosts' mirrored projection (proj[0] < 0) - so the marched side and the projected
    // normal's side agree, or the horizons' clamps land on the wrong sides
    vec3 sliceDir = normalize(vec3(dir.x / uProjInfo.x, dir.y / uProjInfo.y, 0.0));   // AUDIT HQ1: exactly the view step a uv step of dir is (posAt divides by the same terms) - the sign and the aspect fall out of it
    vec3 axis = normalize(cross(sliceDir, v));
    vec3 np = n - axis * dot(n, axis);
    float npl = length(np);
    if (npl < 1e-4) continue;   // AUDIT HQ1: a slice the normal has no part in weighs nothing (the sum is weighted by the projected normal's length, and averages to one over the slices)
    np /= npl;
    float gamma = sign(dot(np, sliceDir)) * acos(clamp(dot(np, v), -1.0, 1.0));   // the projected normal's angle off the view vector, signed toward the slice
    float h1 = acos(clamp(horizonAt(p, n, v, vUV, -dir, radiusPx, uAOParams.z), -1.0, 1.0));   // the horizon angles either side, from the view vector: h1 the -dir side
    float h2 = acos(clamp(horizonAt(p, n, v, vUV, dir, radiusPx, uAOParams.z), -1.0, 1.0));    // h2 the +dir side (gamma is signed toward +dir)
    // the arc the projected normal lets in: clamp each horizon to the hemisphere about it
    h1 = gamma + max(-h1 - gamma, -1.5707963);
    h2 = gamma + min(h2 - gamma, 1.5707963);
    // the cosine-weighted visibility of the arc [h1, h2] about gamma (GTAO's inner integral, closed form)
    float a1 = 0.25 * (-cos(2.0 * h1 - gamma) + cos(gamma) + 2.0 * h1 * sin(gamma));
    float a2 = 0.25 * (-cos(2.0 * h2 - gamma) + cos(gamma) + 2.0 * h2 * sin(gamma));
    vis += npl * (a1 + a2);
  }
  // AUDIT HQ1: NOT CLAMPED HERE. A slice's unoccluded visibility is |np| (cos gamma + gamma sin gamma), which is
  // one only AVERAGED over every slice direction (0.2 to 1.55 for one slice of a floor seen at a grazing angle) -
  // so two slices of one pixel read 0.87 to 1.09 by the pixel's rotation, and clamping each pixel to one before
  // the blur averaged the losses and kept none of the gains: a flat floor read 0.85 at some rotations and 0.97 blurred.
  // The pixel stores its share at half scale (the byte holds to 2.0) and the blur, which averages exactly one tile
  // of rotations, is where one is one again - and where the strength and the clamp are applied.
  outColor = vec4(vec3(vis / 2.0 * ${Ta}), 1.0);
}`,ko=({shadow:e,tonemap:t,scatter:r},i,a)=>`#version 300 es
precision highp float;
in vec2 vUV;
${vo}
${n}
${Co}
${So}
uniform vec3 uCamPos;
uniform mat3 uViewRot;              // world from view: the view's rotation, transposed
uniform vec4 uPointLights[${i}];
uniform vec3 uPointColors[${i}];
uniform int uPointCount;
uniform float uScatter;             // the lane's gain x the fog's density (uELScatter's own value)
uniform float uExposure;
${e}
${t}
${r}
out vec4 outColor;
void main() {
  vec2 ndc = vUV * 2.0 - 1.0;
  vec3 vd = vec3(ndc.x / uProjInfo.x, ndc.y / uProjInfo.y, -1.0);   // the view ray through this pixel (posAt's own terms)
  float vlen = length(vd);
  vec3 dir = uViewRot * (vd / vlen);
  float dist = viewDist(depthAt(vUV)) * vlen;   // the surface's distance along the ray; the sky's is the far plane's
  float jitter = bayer4(gl_FragCoord.xy);
  vec3 acc = vec3(0.0);
  for (int i = 0; i < ${i}; i++) {
    if (i >= uPointCount) break;
    vec4 Lr = uPointLights[i];
    vec3 rel = Lr.xyz - uCamPos;
    float range = Lr.w;
    if (length(rel) > dist + range) continue;   // EL6: a lantern farther than the ray reaches plus its range glows on no part of it
    int k = uCasterOf[i];
    if (k < 0) { acc += elScatter(rel, range, dir, dist) * uPointColors[i]; continue; }   // no map (the hand's light, a far lantern): the closed form, as before
    // the march: the same integrand as elScatter's, at AIR_VOL_STEPS points across the ray's CHORD through the
    // sphere (AUDIT VOL1: a ray that misses the sphere walks nothing), each let through by the caster's cube - the
    // jitter spreads the steps over the 4x4 tile the blur averages
    float t0 = dot(rel, dir);
    vec3 hv = rel - dir * t0;
    float hraw = dot(hv, hv);
    float chord = range * range - hraw;
    if (chord <= 0.0) continue;
    chord = sqrt(chord);
    float h2 = max(hraw, 0.0625);
    float ta = max(0.0, t0 - chord), tb = min(dist, t0 + chord);
    if (tb <= ta) continue;
    float dt = (tb - ta) / 8.0;
    float sum = 0.0;
    for (int s = 0; s < 8; s++) {
      float t = ta + (float(s) + jitter) * dt;
      float ds = t - t0;
      sum += casterShadowOne(k, Lr, uCamPos + dir * t) / (h2 + ds * ds);   // DISC15: a 512 slot or a lo one
    }
    acc += sum * dt * uPointColors[i];
  }
  ${a?`outColor = vec4(acc, 1.0);   // linear light, unclamped: the blur averages it and the tone pass curves the average`:`outColor = vec4(airEncode(elTonemapRGB(acc * uScatter * uExposure * elAdapt())), 1.0);   // no float target: tonemapped here, as elFinish tonemaps the glow it adds`}
}`,Ao=({tonemap:e})=>`#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uSrc;
uniform float uScatter;
uniform float uExposure;
${Co}
${So}
${e}
out vec4 outColor;
void main() {
  outColor = vec4(airEncode(elTonemapRGB(texture(uSrc, vUV).rgb * uScatter * uExposure * elAdapt())), 1.0);
}`,jo=`#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uSrc;
uniform vec2 uTexel;
${vo}
out vec4 outColor;
void main() {
  float here = viewDist(depthAt(vUV));
  vec3 acc = vec3(0.0); float wsum = 0.0;
  for (int y = -2; y < 2; y++) {
    for (int x = -2; x < 2; x++) {
      vec2 uv = vUV + (vec2(float(x), float(y)) + 0.5) * uTexel;
      float w = abs(viewDist(depthAt(uv)) - here) <= here * ${Ba} ? 1.0 : 0.0;
      acc += texture(uSrc, uv).rgb * w;
      wsum += w;
    }
  }
  outColor = vec4(wsum > 0.0 ? acc / wsum : texture(uSrc, vUV).rgb, 1.0);
}`,Mo=`#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uSrc;
uniform vec2 uTexel;
uniform float uBlurRange;
uniform float uStrength;   // AUDIT HQ1: the strength on the occlusion, after the tile's average
${vo}

vec2 aoAxis(float m, float c, float p) {   // the run through c along one axis: (slope, curvature) a texel
  float a = c - m, b = p - c;
  if (a * b >= 0.0 && abs(a - b) <= max(abs(a), abs(b)) * 0.5 + uBlurRange * 0.25) return vec2((a + b) * 0.5, (b - a) * 0.5);
  if (abs(a) <= 0.5 * abs(b)) return vec2(a, 0.0);
  if (abs(b) <= 0.5 * abs(a)) return vec2(b, 0.0);
  return vec2(0.0);
}

out vec4 outColor;
void main() {
  float d0 = depthAt(vUV);
  if (d0 >= 0.99999) { outColor = vec4(1.0); return; }
  float here = viewDist(d0);
  vec2 tx = vec2(uTexel.x, 0.0), ty = vec2(0.0, uTexel.y);
  vec2 ax = aoAxis(viewDist(depthAt(vUV - tx)), here, viewDist(depthAt(vUV + tx)));   // LA-AUDIT B6: the surface's run
  vec2 ay = aoAxis(viewDist(depthAt(vUV - ty)), here, viewDist(depthAt(vUV + ty)));
  float acc = 0.0, wsum = 0.0;
  for (int y = -2; y < 2; y++) {
    for (int x = -2; x < 2; x++) {
      vec2 o = vec2(float(x), float(y)) + 0.5;
      vec2 uv = vUV + o * uTexel;
      float rise = ax.x * o.x + ax.y * o.x * o.x + ay.x * o.y + ay.y * o.y * o.y;   // AUDIT-EL F17: no variable named for a built-in
      float win = max(uBlurRange, abs(rise) * ${K(Oa)});   // LA-POST5's share, on the surface's own rise
      float w = abs(viewDist(depthAt(uv)) - (here + rise)) <= win ? 1.0 : 0.0;
      acc += texture(uSrc, uv).r * w;
      wsum += w;
    }
  }
  float ao = clamp(wsum > 0.0 ? acc / wsum / ${Ta} : 1.0, 0.0, 1.0);   // AUDIT HQ1: the tile's average, unscaled, is where the clamp belongs
  ao = 1.0 - (1.0 - ao) * uStrength;
  outColor = vec4(vec3(ao), 1.0);
}`,No=`#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uSrc;
uniform sampler2D uAdd;   // STAGE3: base mip for Dual-Kawase upsample mix
uniform vec2 uDir;   // the texel step along the axis blurred (or texel step for Kawase)
uniform vec2 uMix;   // STAGE3: (upsampleWeight, baseMipWeight)
uniform int uMode;   // 0 = 9-tap separable Gaussian, 1 = Kawase downsample, 2 = Kawase upsample + mix
out vec4 outColor;
const float W[5] = float[5](0.227027, 0.1945946, 0.1216216, 0.054054, 0.016216);
vec3 src(vec2 uv) { return min(texture(uSrc, uv).rgb, vec3(1.0)); }
void main() {
  if (uMode == 1) {
    vec3 s = src(vUV) * 4.0
      + src(vUV - uDir) + src(vUV + uDir)
      + src(vUV + vec2(uDir.x, -uDir.y)) + src(vUV - vec2(uDir.x, -uDir.y));
    outColor = vec4(s / 8.0, 1.0);
    return;
  }
  if (uMode == 2) {
    vec2 d = uDir;
    vec3 s = src(vUV + vec2(-d.x * 2.0, 0.0)) + src(vUV + vec2(d.x * 2.0, 0.0))
      + src(vUV + vec2(0.0, -d.y * 2.0)) + src(vUV + vec2(0.0, d.y * 2.0))
      + 2.0 * (src(vUV - d) + src(vUV + d) + src(vUV + vec2(d.x, -d.y)) + src(vUV - vec2(d.x, -d.y)));
    outColor = vec4((s / 12.0) * uMix.x + min(texture(uAdd, vUV).rgb, vec3(1.0)) * uMix.y, 1.0);
    return;
  }
  vec3 acc = src(vUV) * W[0];
  for (int i = 1; i < 5; i++) {
    acc += src(vUV + uDir * float(i)) * W[i];
    acc += src(vUV - uDir * float(i)) * W[i];
  }
  outColor = vec4(acc, 1.0);
}`,Po=`#version 300 es
precision highp float;
in vec2 vUV;
${vo}
${n}
${v}
uniform vec2 uSun;          // the sun's screen position, uv
uniform vec4 uShaftParams;  // decay, strength, reach, aspect
uniform vec3 uSunColor;
uniform vec3 uEye;          // VC6c: the camera's world position - where the cloud shadow is read
uniform float uSunOn;       // VC7b: 1 when the sun is up and in front of the camera - the screen-space beams
uniform mat3 uViewRot;      // VC7b: world from view - a pixel's direction, for the sky map and the haze
uniform sampler2D uCloudSky;   // VC7b: the sky map - alpha the transmittance of the slab, the curtains and the ice (VC7c, VC7d) along each world direction
uniform float uCloudSkyOn;     // VC7b: 0 with no deck - the mask is sky or not sky, as before
uniform vec3 uLightDir;     // VC7b: toward the sun, world
uniform vec4 uHaze;         // VC7b: the fog's extinction per metre, the gain, the reach, AUDIT-VC7 (B6) the key light's scale
out vec4 outColor;
const float PI = 3.14159265;
vec3 worldDir(vec2 uv) {   // the view ray through this uv, in world space (VOL1's terms)
  vec2 ndc = uv * 2.0 - 1.0;
  return normalize(uViewRot * vec3(ndc.x / uProjInfo.x, ndc.y / uProjInfo.y, -1.0));
}
// VC7b: how much of the sky behind the slab shows in this direction - the composite's own parametrisation
float skyThrough(vec2 uv) {
  if (uCloudSkyOn <= 0.0) return 1.0;
  vec3 d = worldDir(uv);
  float el = asin(clamp(d.y, -1.0, 1.0));
  return textureLod(uCloudSky, vec2(atan(d.x, d.z) / (2.0 * PI), max(el, 0.0) / (0.5 * PI)), 0.0).a;   // AUDIT-VC7 (G3): read in the mask's loop
}
float mask(vec2 uv) {
  float sky = depthAt(uv) >= 0.99999 ? 1.0 : 0.0;
  vec2 d = (uv - uSun) * vec2(uShaftParams.w, 1.0);
  float near = smoothstep(uShaftParams.z, 0.0, length(d));
  return sky * near > 0.0 ? sky * near * skyThrough(uv) : 0.0;   // VC7b: the sky map read only where the tap can count
}
vec3 beams() {
  float through = cloudShadowAt(uEye);   // VC6c: how much sun reaches the player at all
  vec2 ray = (uSun - vUV) / 32.0;   // AUDIT-EL F17: not 'step' - a built-in's name
  vec2 uv = vUV;
  float acc = 0.0, w = 1.0;
  for (int i = 0; i < 32; i++) {
    acc += mask(uv) * w;
    w *= uShaftParams.x;
    uv += ray;
  }
  return uSunColor * (acc / 32.0 * uShaftParams.y * through * through);
}
// VC7b: the haze's phase at the cosine c between the view ray and the sun - Henyey-Greenstein, a share of it
// isotropic, over the whole sphere one
float hazePhase(float c) {
  float g2 = ${K(Ga)} * ${K(Ga)};
  float hg = (1.0 - g2) / pow(1.0 + g2 - 2.0 * ${K(Ga)} * c, 1.5);
  return mix(hg, 1.0, ${K(Ka)}) / (4.0 * PI);
}
// VC7b: the sun in the haze, walked through the cloud shadow
vec3 haze() {
  float sigma = uHaze.x;
  if (sigma <= 0.0 || uLightDir.y <= 0.05 || uCloudShadowRect.w <= 0.0) return vec3(0.0);
  vec2 ndc = vUV * 2.0 - 1.0;
  vec3 vd = vec3(ndc.x / uProjInfo.x, ndc.y / uProjInfo.y, -1.0);
  float vlen = length(vd);
  vec3 dir = uViewRot * (vd / vlen);
  float reach = min(viewDist(depthAt(vUV)) * vlen, uHaze.z);
  float dt = reach / 12.0;
  float t = dt * bayer4(gl_FragCoord.xy);
  float lit = 0.0;
  for (int i = 0; i < 12; i++) {
    vec3 p = uEye + dir * t;
    // where this point's sun ray meets the map's ground: the maps are drawn with the eye at their y = 0 (the sky map's
    // camera, the shadow map's ground) - AUDIT-VC7 (R2): so the height is above the eye, not the world's own y, which
    // moves the lanes with the eye's height and jumps at a vertical recenter
    float h = max(p.y - uEye.y, 0.0);
    vec2 g = p.xz - uLightDir.xz * (h / uLightDir.y);
    // AUDIT-VC7 (B7): a low sun's ray meets the ground kilometres off, past the square; there the map knows nothing,
    // and nothing is not full sun - the nearest the map does know is its edge (SKY-CAP: clamped in the map's UV)
    lit += cloudShadowNearest(g) * exp(-sigma * t);
    t += dt;
  }
  float phase = hazePhase(dot(dir, uLightDir));
  return uSunColor * (lit * sigma * dt * phase * uHaze.y * uHaze.w);   // AUDIT-VC7 (B6): the KEY light - the sun's colour at its scale, a storm's dimming in it
}
void main() {
  vec3 c = haze();
  if (uSunOn > 0.0) c += beams();
  // LA-AUDIT B2 (lens B measured it): HELD AT 1, AS THE BYTES HELD IT. LA-POST3 put the shafts in half floats and
  // said the target changes precision, not level - true of the bloom, whose gaussian holds its reads at 1, but the
  // shafts never pass through it: in dense fog the jittered march writes over 1 a pixel, a byte clamped that, and a
  // half float kept it for VOLBLUR and the resolve to add. Heavy fog's haze toward the sun came out 2.46x as bright,
  // a sandstorm's 2.80x.
  outColor = vec4(min(c, vec3(1.0)), 1.0);
}`,Fo=`
uniform vec2 uBloomSize;
bool occluded() {
  vec2 wuv = gl_FragCoord.xy / uBloomSize;
  return viewDist(gl_FragCoord.z) > viewDist(depthAt(wuv)) + ${K(Aa)};
}
`,Io=`#version 300 es
precision highp float;
in vec2 vUV;
in vec3 vNormal;
in vec3 vWorldPos;
uniform sampler2D uEmissionTex;
uniform vec3 uEmissionColor;
uniform mat4 uModel;
uniform float uRoomsLit;   // WAGONS2 (FINAL AUDIT): exterior glass with a room behind it - only a lit room's blooms
${Co}
${vo}
${Fo}
${Gt}
out vec4 outColor;
void main() {
  if (occluded()) discard;   // EL6
  if (uRoomsLit > 0.5 && !rwRoomLit(rwSeedBits(normalize(vNormal), vWorldPos, uModel[3].xyz, vUV))) discard;   // the room drawn dark (render/realWindows.js): no amber halo round it
  outColor = vec4(airDecode(texture(uEmissionTex, vUV).rgb * uEmissionColor), 1.0);   // AUDIT-EL F20: linear, like the glares and the bright pass beside it
}`,Lo=`#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uTex;
uniform sampler2D uEmissionTex;
${Co}
${vo}
${Fo}
out vec4 outColor;
void main() {
  if (texture(uTex, vUV).a < 0.5) discard;
  if (occluded()) discard;   // EL6
  outColor = vec4(airDecode(texture(uEmissionTex, vUV).rgb), 1.0);   // AUDIT-EL F20
}`,Ro=`#version 300 es
layout(location=0) in vec2 aCorner;
uniform mat4 uProj;
uniform mat4 uView;
uniform vec3 uCenter;
uniform float uSize;
${vo}
out vec2 vUV;
out float vVis;
// EL5: THE OCCLUSION IS IN WORLD UNITS. The depth image is hyperbolic: a
// constant 0.002 off it hid nothing past twenty units, and a town's lanterns
// glared through its walls (the first field report).
// EL7: AND A GLARE NEEDS A FLAME UNDER IT. The test is presence, not
// "nothing nearer": the frame's depth at the tap must hold a surface within
// AIR_GLARE_SLACK of the light's own distance - the flame flat. A light in
// open air draws nothing; a light behind a wall draws nothing; taps over the
// glare's footprint (up to two half-sizes above and below it - a city light
// sits at the TOP of its flat, a dungeon light at its BASE, and a flat stands
// on its point - and one either side), so a flame half behind a post is half
// a glare.
// LA-POST2: THE TAPS STAND OFF THE EDGES, AND EACH IS SOFT AND FILTERED. Each
// of the seven was one NEAREST texel tested yes or no, three of them on the
// light's own row - the flat's top edge - so a sub-pixel step of the eye
// flipped three sevenths of a city lamp's glare at once, and its range's
// flicker slid every tap 14 times a second (glareKey holds the size still
// now). Twenty-eight taps (AIR_GLARE_TAPS) stand off the light's row, each
// on a row and a column of its own; a tap's answer is soft in depth
// (whole within half the slack, none past it) and read over the four texels
// about the point, weighted by where it sits among them (bilinear,
// percentage-closer) - a tap within a texel of an edge changes by its share
// of the four, never whole, and no two change at the same step.
const vec2 GLARE_TAP[${po.length}] = vec2[${po.length}](${po.map(([e,t])=>`vec2(${K(e)}, ${K(t)})`).join(`, `)});
float distPx(vec2 px) { return viewDist(textureLod(uDepth, (px + 0.5) / uCanvas, 0.0).r); }   // the depth's texel at a canvas pixel, by index
// a flame's presence (hide false): whole within half the slack of the light's distance, none past the slack; JAN1's
// occluder (hide true): a surface nearer than the light by past the slack hides it, whole by twice the slack
float depthTest(float d, float lantern, bool hide) {
  return hide ? smoothstep(${K(Na)}, ${K(2*Na)}, lantern - d)
    : 1.0 - smoothstep(${K(Na/2)}, ${K(Na)}, abs(d - lantern));
}
// the test over the four texels about a world-rect uv, weighted bilinearly by the point's place among their centres
float filtered(vec2 wuv, float lantern, bool hide) {
  vec2 p = uRect.xy + wuv * uRect.zw - 0.5;
  vec2 b = floor(p), f = p - b;
  return mix(mix(depthTest(distPx(b), lantern, hide), depthTest(distPx(b + vec2(1.0, 0.0)), lantern, hide), f.x),
             mix(depthTest(distPx(b + vec2(0.0, 1.0)), lantern, hide), depthTest(distPx(b + vec2(1.0)), lantern, hide), f.x), f.y);
}
float flame(vec4 vc, float lantern) {
  vec4 clip = uProj * vc;
  if (clip.w <= 0.0) return 0.0;
  vec2 uv = clip.xy / clip.w * 0.5 + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  return filtered(uv, lantern, false);
}
void main() {
  vec4 vc = uView * vec4(uCenter, 1.0);
  vec4 clip = uProj * vc;
  float vis = 0.0;
  if (clip.w > 0.0) {
    vec3 ndc = clip.xyz / clip.w;
    if (abs(ndc.x) < 1.2 && abs(ndc.y) < 1.2) {
      float lantern = -vc.z;
      float s = uSize * 0.5;
      float sum = 0.0;
      for (int k = 0; k < ${po.length}; k++) sum += flame(vc + vec4(GLARE_TAP[k] * s, 0.0, 0.0), lantern);
      vis = sum / ${K(po.length)};
      // JAN1 (2026-09-18, Janome: "lights still shining thru attics at certain angles" - BUGS-5 F4's remainder).
      // Presence alone takes a FLOOR for the flame: an oblique surface sweeps a wide range of depths across the
      // footprint's taps, and at some pitches one tap lands within the slack of the light's own depth - a halo painted
      // on the floor above a lamp in the room below. The other half of the law: a surface NEARER than the light at
      // the light's OWN pixel is an occluder, whatever the footprint found. A flame flat is a camera-facing quad
      // through the light and sits at its exact depth, so it never trips this; a city light at the top of its flat
      // shows the flat or the wall behind, both at or past the depth; an open-air light's centre is sky.
      // LA-POST2: soft and filtered as the taps are - one NEAREST texel zeroed the glare whole, so a lamp at a beam's
      // edge blinked as the texel under its centre changed hands
      vec2 cuv = ndc.xy * 0.5 + 0.5;
      if (cuv == clamp(cuv, vec2(0.0), vec2(1.0))) vis *= 1.0 - filtered(cuv, lantern, true);
    }
  }
  vVis = vis;
  vUV = aCorner;
  // LA-POST2: a glare with nothing to show leaves the clip volume whole - no fragment of it is shaded
  gl_Position = vis > 0.0 ? uProj * (vc + vec4(aCorner * uSize, 0.0, 0.0)) : vec4(2.0, 2.0, 2.0, 1.0);
}`,zo=`#version 300 es
precision highp float;
in vec2 vUV;
in float vVis;
uniform vec3 uColor;
out vec4 outColor;
void main() {
  float r = length(vUV) * 2.0;
  float a = max(0.0, 1.0 - r * r);
  outColor = vec4(uColor * a * a * vVis, 1.0);
}`,Bo=e=>!!(e.getExtension(`EXT_color_buffer_float`)||e.getExtension(`EXT_color_buffer_half_float`));function Vo(e,t){let n=e=>[q,e];return[n(Oo),n(Mo),n(No),n(Po),[e.vs.mesh,Io],[e.vs.bb,Lo],[Ro,zo],n(wo),n(To),n(Eo(0)),n(Eo(1)),n(Do(0,0)),n(Do(0,1)),n(Do(1,0)),n(Do(1,1)),n(jo),n(ca),n(la),...e.glsl?[n(ko(e.glsl,e.maxLights??48,t))]:[],...e.glsl&&t?[n(Ao(e.glsl))]:[]]}var Ho=class{constructor(e,t){this.gl=e;let n=(t,n)=>e.getUniformLocation(t,n),r=(e,r,i)=>{let a=t.build(e,r),o={p:a};for(let e of i)o[e]=n(a,e);return o};this.programs={ao:r(q,Oo,[`uDepth`,`uProjInfo`,`uAOParams`,`uRect`,`uCanvas`]),box:r(q,Mo,[`uSrc`,`uTexel`,`uBlurRange`,`uStrength`,`uDepth`,`uProjInfo`,`uRect`,`uCanvas`]),gauss:r(q,No,[`uSrc`,`uAdd`,`uDir`,`uMix`,`uMode`]),shaft:r(q,Po,[`uDepth`,`uSun`,`uShaftParams`,`uSunColor`,`uProjInfo`,`uRect`,`uCanvas`,`uEye`,`uCloudShadowMap`,`uCloudShadowRect`,`uSunOn`,`uViewRot`,`uCloudSky`,`uCloudSkyOn`,`uLightDir`,`uHaze`]),emitMesh:r(t.vs.mesh,Io,[`uProj`,`uView`,`uModel`,`uEmissionTex`,`uEmissionColor`,`uDepth`,`uProjInfo`,`uRect`,`uCanvas`,`uBloomSize`,`uRoomsLit`]),emitBb:r(t.vs.bb,Lo,[`uProj`,`uView`,`uRight`,`uUp`,`uOrigin`,`uSize`,`uTex`,`uEmissionTex`,`uFlatWind`,`uSway`,`uWindfallSway`,`uWindfallAxis`,`uDepth`,`uProjInfo`,`uRect`,`uCanvas`,`uBloomSize`]),glare:r(Ro,zo,[`uProj`,`uView`,`uCenter`,`uSize`,`uDepth`,`uColor`,`uProjInfo`,`uRect`,`uCanvas`]),lum:r(q,wo,[`uFrame`,`uPrev`,`uRect`,`uCanvas`,`uVol`]),adapt:r(q,To,[`uPrev`,`uLum`,`uAdaptParams`,`uAdaptRates`]),bright:[0,1].map(e=>r(q,Eo(e),[`uFrame`,`uRect`,`uCanvas`,`uThreshold`,`uBloomSize`,`uVol`])),resolve:[0,1].map(e=>[0,1].map(t=>r(q,Do(e,t),[`uFrame`,`uBloom`,`uShaft`,`uRect`,`uCanvas`,`uGrade`,`uAO`,`uAOMix`,`uAOColor`,`uColorGrade`,`uPostFx`,`uVol`]))),volBlur:r(q,jo,[`uSrc`,`uTexel`,`uDepth`,`uProjInfo`,`uRect`,`uCanvas`]),puddle:r(q,ca,[`uDepth`,`uFrame`,`uProjInfo`,`uRect`,`uCanvas`,`uVP`,`uViewRot`,`uCamPos`,`uWet`,`uTilemap`,`uRoadMap`,`uEcoOrigin`]),puddleBlend:r(q,la,[`uPuddle`]),vol:null,volTone:null},this.quadVao=e.createVertexArray(),e.bindVertexArray(this.quadVao);let i=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),this.glareVao=e.createVertexArray(),e.bindVertexArray(this.glareVao);let a=e.createBuffer();if(e.bindBuffer(e.ARRAY_BUFFER,a),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-.5,-.5,.5,-.5,-.5,.5,.5,.5]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindVertexArray(null),this.projInfo=new Float32Array(4),this.aoParams=new Float32Array([wa,1,Da,0]),this.volLinear=Bo(e),t.glsl)try{let e=r(q,ko(t.glsl,t.maxLights??48,this.volLinear),[`uDepth`,`uProjInfo`,`uRect`,`uCanvas`,`uCamPos`,`uViewRot`,`uPointLights`,`uPointColors`,`uPointCount`,`uScatter`,`uExposure`,`uTonemap`,`uAdapt`]);this.volLinear&&(this.programs.volTone=r(q,Ao(t.glsl),[`uSrc`,`uScatter`,`uExposure`,`uTonemap`,`uAdapt`]));let i=e.p;this.programs.vol=e,e.shadow={sunShadow:n(i,`uSunShadow`),sunVP:n(i,`uSunVP`),sunParams:n(i,`uSunShadowParams`),sunTexel:n(i,`uSunTexel`),sunOrigin:n(i,`uSunOrigin`),pointShadow:n(i,`uPointShadow`),pointParams:n(i,`uPointShadowParams`),shadowIndex:n(i,`uShadowIndex`),casterOf:n(i,`uCasterOf`),pointShadowLo:n(i,`uPointShadowLo`)}}catch(e){this.programs.vol=null,this.programs.volTone=null,console.warn(`VOL1: the glow's shader did not build - the lane glows for itself`,e)}this.fresh=!1,this.volOn=!0,this.hazeOn=!0,this._viewRot=new Float32Array(9),this._ones=new Float32Array(3*(t.maxLights??48)).fill(1),this.shaftParams=new Float32Array([Va,Ha,Ua,1]),this._noDeck=new Float32Array([0,0,0,0]),this._haze=new Float32Array([0,qa,Wa,0]),this.cloudShadow=null,this.f=null,this.prevVP=new Float32Array(16),this.prevProjInfo=new Float32Array(4),this.prevValid=!1,this.prevRect=new Float32Array([0,0,1,1]),this._cut=!1,this._prevEye=new Float32Array(3),this._prevEyeSet=!1,this._glareHold=new Map,this._glareFrame=0,this.contactParams=new Float32Array([Pa,Fa,Ia,0]),this._wet=new Float32Array(4),this._wetRoadTex=null,this._wetRoadMap=new Float32Array(4),this._wetRoadEco=new Int32Array(2),this._wetRoadDummy=e.createTexture(),e.bindTexture(e.TEXTURE_2D,this._wetRoadDummy),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.R8UI,1,1,0,e.RED_INTEGER,e.UNSIGNED_BYTE,new Uint8Array([0])),e.bindTexture(e.TEXTURE_2D,null),this.pending=!1,this.width=0,this.height=0,this.targets=null,this.frame=null,this._frames={canvas:null,retro:null},this.resolveTo=null,this.coloredAo=!1,this.filmicGrading=!1,this.dualKawaseBloom=!1,this.fxaa=!1,this.cas=!1,this.lum=null,this.adapt=null,this.adaptIndex=0,this.grade=new Float32Array([ja,1,ro,io]),this.adaptParams=new Float32Array([0,Ja,Ya,Xa]),this.adaptRates=new Float32Array([Za,3]),this._calmRates=null,this.canvas=new Float32Array(2),this.rect=new Float32Array(4),this._fullRect=new Float32Array(4),this._lastResolve=0,this.measured=!1,this._now=t.now??(()=>globalThis.performance?.now?.()??Date.now()),this.stats={emitDraws:0,glares:0,shafts:!1,haze:!1,vol:!1},this._identityView=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),this._planes=new Float32Array(24),this._white=new Float32Array([1,1,1]),this._vp=new Float32Array(16)}resize(e,t){if(this.targets&&this.width===e&&this.height===t)return;let n=this.gl;this.targets&&this._free(),this.width=e,this.height=t;let r=(e,t,r=!1)=>{let i=n.createTexture();n.bindTexture(n.TEXTURE_2D,i),r?n.texImage2D(n.TEXTURE_2D,0,n.RGBA16F,e,t,0,n.RGBA,n.HALF_FLOAT,null):n.texImage2D(n.TEXTURE_2D,0,n.RGBA8,e,t,0,n.RGBA,n.UNSIGNED_BYTE,null),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE);let a=n.createFramebuffer();return n.bindFramebuffer(n.FRAMEBUFFER,a),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,i,0),{tex:i,fbo:a,w:e,h:t,float:!!r}},i=Math.max(1,Math.round(e*Sa)),a=Math.max(1,Math.round(t*Sa)),o=Math.max(1,Math.round(e*Ca)),s=Math.max(1,Math.round(t*Ca)),c=this.volLinear;this.targets={ao:r(i,a),aoBlur:r(i,a),bloom:r(o,s,c),bloomB:r(o,s,c),bloomK1:r(Math.max(1,o>>1),Math.max(1,s>>1),c),bloomK1Up:r(Math.max(1,o>>1),Math.max(1,s>>1),c),bloomK2:r(Math.max(1,o>>2),Math.max(1,s>>2),c),shaft:r(o,s,c),shaftRaw:r(o,s,c),vol:r(o,s,this.volLinear),volB:r(o,s,this.volLinear)},this.targets.volOut=this.volLinear?r(o,s):this.targets.volB,n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindTexture(n.TEXTURE_2D,null)}_free(){let e=this.gl,t=this.targets;for(let n of new Set(Object.values(t)))e.deleteTexture(n.tex),e.deleteFramebuffer(n.fbo);this.targets=null}_ensureFrame(e,t,n=`canvas`){let r=this.gl,i=this._frames[n];if(i&&i.w===e&&i.h===t)return this.frame!==i&&(this.frame=i,this.prevValid=!1),i;i&&this._deleteFrame(i);let a=r.createTexture();r.bindTexture(r.TEXTURE_2D,a),r.texImage2D(r.TEXTURE_2D,0,r.RGBA8,e,t,0,r.RGBA,r.UNSIGNED_BYTE,null),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE);let o=[],s=[];for(let n=0;n<2;n++){let n=r.createTexture();r.bindTexture(r.TEXTURE_2D,n),r.texStorage2D(r.TEXTURE_2D,1,r.DEPTH_COMPONENT24,e,t),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE);let i=r.createFramebuffer();r.bindFramebuffer(r.FRAMEBUFFER,i),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,a,0),r.framebufferTexture2D(r.FRAMEBUFFER,r.DEPTH_ATTACHMENT,r.TEXTURE_2D,n,0),r.clearDepth(1),r.clear(r.DEPTH_BUFFER_BIT),o.push(n),s.push(i)}let c=((e,t)=>{let n=r.createTexture();r.bindTexture(r.TEXTURE_2D,n),r.texImage2D(r.TEXTURE_2D,0,r.RGBA8,e,t,0,r.RGBA,r.UNSIGNED_BYTE,null),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE);let i=r.createFramebuffer();return r.bindFramebuffer(r.FRAMEBUFFER,i),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,n,0),{tex:n,fbo:i,w:e,h:t}})(e,t);return r.bindFramebuffer(r.FRAMEBUFFER,null),r.bindTexture(r.TEXTURE_2D,null),this.frame=this._frames[n]={tex:a,depths:o,fbos:s,depthIndex:0,depth:o[0],prevDepth:o[1],puddle:c.tex,puddleFbo:c.fbo,puddleW:e,puddleH:t,fbo:s[0],w:e,h:t,worldDepth:!1},this.prevValid=!1,this.lum||this._ensureAdapt(),this.frame}_deleteFrame(e){let t=this.gl;t.deleteTexture(e.tex);for(let n of e.depths)t.deleteTexture(n);for(let n of e.fbos)t.deleteFramebuffer(n);e.puddle&&(t.deleteTexture(e.puddle),t.deleteFramebuffer(e.puddleFbo)),e.aoDepth&&(t.deleteTexture(e.aoDepth),t.deleteFramebuffer(e.aoFbo)),e.uwFbo&&(t.deleteTexture(e.uwColor),t.deleteTexture(e.uwDepth),t.deleteFramebuffer(e.uwFbo))}snapshotAoDepth(){let e=this.frame;if(!e||!this.f||!this.fresh)return!1;let t=this.gl;return e.aoDepth||(e.aoDepth=t.createTexture(),t.bindTexture(t.TEXTURE_2D,e.aoDepth),t.texStorage2D(t.TEXTURE_2D,1,t.DEPTH_COMPONENT24,e.w,e.h),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.bindTexture(t.TEXTURE_2D,null),e.aoFbo=t.createFramebuffer(),t.bindFramebuffer(t.FRAMEBUFFER,e.aoFbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,e.aoDepth,0)),t.bindFramebuffer(t.READ_FRAMEBUFFER,e.fbo),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,e.aoFbo),t.blitFramebuffer(0,0,e.w,e.h,0,0,e.w,e.h,t.DEPTH_BUFFER_BIT,t.NEAREST),t.bindFramebuffer(t.FRAMEBUFFER,e.fbo),e.aoTaken=!0,!0}snapshotUnderWater(){let e=this.frame;if(!e||!this.f||!this.fresh)return null;let t=this.gl;if(!e.uwFbo){let n=(n,r)=>{let i=t.createTexture();return t.bindTexture(t.TEXTURE_2D,i),t.texStorage2D(t.TEXTURE_2D,1,n,e.w,e.h),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,r),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,r),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),i};e.uwColor=n(t.RGBA8,t.LINEAR),e.uwDepth=n(t.DEPTH_COMPONENT24,t.NEAREST),t.bindTexture(t.TEXTURE_2D,null),e.uwFbo=t.createFramebuffer(),t.bindFramebuffer(t.FRAMEBUFFER,e.uwFbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,e.uwColor,0),t.framebufferTexture2D(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.TEXTURE_2D,e.uwDepth,0)}return t.bindFramebuffer(t.READ_FRAMEBUFFER,e.fbo),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,e.uwFbo),t.blitFramebuffer(0,0,e.w,e.h,0,0,e.w,e.h,t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT,t.NEAREST),t.bindFramebuffer(t.FRAMEBUFFER,e.fbo),{color:e.uwColor,depth:e.uwDepth,w:e.w,h:e.h}}dropFrame(e){let t=this._frames[e];t&&(this._deleteFrame(t),this._frames[e]=null,this.frame===t&&(this.frame=null,this.prevValid=!1))}_ensureAdapt(){let e=this.gl,t=e.createTexture();e.bindTexture(e.TEXTURE_2D,t),e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,32,32,0,e.RGBA,e.UNSIGNED_BYTE,null),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let n=e.createFramebuffer();e.bindFramebuffer(e.FRAMEBUFFER,n),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0),this.lum={tex:t,fbo:n,w:32,h:32};let[r,i]=co(1);this.adapt=[0,1].map(()=>{let t=e.createTexture();e.bindTexture(e.TEXTURE_2D,t),e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array([r,i,0,255])),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let n=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,n),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0),{tex:t,fbo:n,w:1,h:1}}),this.adaptIndex=0,e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindTexture(e.TEXTURE_2D,null)}get adaptTexture(){return this.adapt?this.adapt[this.adaptIndex].tex:null}beginFrameTarget(t,n,r=`canvas`){if(!(t>0&&n>0))return null;let i=this._ensureFrame(t,n,r),a=this.gl;return i.depthIndex^=1,i.depth=i.depths[i.depthIndex],i.prevDepth=i.depths[i.depthIndex^1],i.worldDepth||(this.prevValid=!1),i.worldDepth=this.fresh,i.fbo=i.fbos[i.depthIndex],a.bindFramebuffer(a.FRAMEBUFFER,i.fbo),e(i.fbo),this.canvas[0]=t,this.canvas[1]=n,this.pending=!0,i.fbo}setWet(e){e?this._wet.set(e):this._wet.fill(0)}setWetRoad(e,t,n,r,i=0,a=0){this._wetRoadTex=e||null;let o=this._wetRoadMap;e&&r>0?(o[0]=t,o[1]=n,o[2]=r,o[3]=1,this._wetRoadEco[0]=i|0,this._wetRoadEco[1]=a|0):(o.fill(0),this._wetRoadEco[0]=0,this._wetRoadEco[1]=0)}prepare(e){let[,,t,n]=e.viewport;if(!(t>0&&n>0)){this.f=null,this.prevValid=!1;return}this.resize(t,n);let r=e.eye,i=this._prevEye,a=!!r&&this._prevEyeSet&&Math.hypot(r[0]-i[0],r[1]-i[1],r[2]-i[2])>4;this.f&&(this.prevVP.set(this._vp),this.prevProjInfo.set(this.projInfo),this.prevValid=!!this.frame&&!this._cut&&!a,yo(this.prevRect,this.rect,this.canvas)),this._cut=!1,this._prevEyeSet=!!r,r&&(i[0]=r[0],i[1]=r[1],i[2]=r[2]),this.f=e,this.fresh=!0,this.rect.set(e.viewport),lo(e.proj,this.projInfo),p(e.proj,e.view,this._vp),this.measured=!1,this.stats.emitDraws=0,this.stats.glares=0,this.stats.shafts=!1,this.stats.haze=!1,this.stats.vol=!1}setCloudShadow(e){this.cloudShadow=e??null}setGrade(e){this.grade[0]=e?.bloom??.6,this.grade[2]=e?.vignette??.28,this.grade[3]=e?.contrast??1.04,this.adaptParams[1]=e?.adaptKey??.18,this.adaptParams[3]=e?.adaptMax??1.8}shiftOrigin(e){let[t,n,r]=e;for(let e of[this.prevVP,this._vp])for(let i=0;i<4;i++)e[12+i]-=t*e[i]+n*e[4+i]+r*e[8+i];if(this._prevEye[0]+=t,this._prevEye[1]+=n,this._prevEye[2]+=r,this._glareHold.size){let e=[...this._glareHold.values()];this._glareHold.clear();for(let i of e)i.x+=t,i.y+=n,i.z+=r,this._glareHold.set(go(i.x,i.y,i.z),i)}}invalidatePrev(){this._cut=!0}_images(){let e=this.gl,t=this.f,n=t.shadows,r=this.targets,i=this.frame;this.stats.emitDraws=0,this.stats.glares=0,this.stats.shafts=!1,this.stats.haze=!1,this.stats.vol=!1,this.measured=!!(n&&n.count>0);let a=this._vp,o=(t,n)=>{e.bindFramebuffer(e.FRAMEBUFFER,n.fbo),e.viewport(0,0,n.w,n.h),e.useProgram(t.p),e.bindVertexArray(this.quadVao)},s=(t,n=i.depth)=>{e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,n),e.uniform1i(t.uDepth,0),e.uniform4fv(t.uProjInfo,this.projInfo),e.uniform4fv(t.uRect,this.rect),e.uniform2fv(t.uCanvas,this.canvas)},c=i.aoTaken&&i.aoDepth?i.aoDepth:i.depth;i.aoTaken=!1,o(this.programs.ao,r.ao),s(this.programs.ao,c),e.uniform4fv(this.programs.ao.uAOParams,this.aoParams),e.drawArrays(e.TRIANGLE_STRIP,0,4),o(this.programs.box,r.aoBlur),s(this.programs.box,c),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,r.ao.tex),e.uniform1i(this.programs.box.uSrc,1),e.activeTexture(e.TEXTURE0),e.uniform2f(this.programs.box.uTexel,1/r.ao.w,1/r.ao.h),e.uniform1f(this.programs.box.uBlurRange,wa),e.uniform1f(this.programs.box.uStrength,this.aoParams[1]),e.drawArrays(e.TRIANGLE_STRIP,0,4),this._volumetrics(t,n,o,s),e.bindFramebuffer(e.FRAMEBUFFER,r.bloom.fbo),e.viewport(0,0,r.bloom.w,r.bloom.h),e.clearColor(0,0,0,1),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE),n&&n.count>0&&this._replayEmission(t,n,a,s),this._glares(t,s),e.disable(e.BLEND);let l=t.sunScale>.01&&t.lightDir&&t.lightDir[1]>0,u=l?uo(t.proj,t.view,t.lightDir):null,d=this.cloudShadow,f=this.hazeOn&&l&&d?.rect&&d.rect[3]>0&&t.lightDir[1]>.05&&t.haze>0;if(u||f){let n=this.programs.shaft;o(n,f?r.shaftRaw:r.shaft),s(n),e.uniform1f(n.uSunOn,+!!u),u&&e.uniform2f(n.uSun,u[0],u[1]),this.shaftParams[3]=r.shaft.w/r.shaft.h,e.uniform4fv(n.uShaftParams,this.shaftParams),e.uniform3fv(n.uSunColor,t.sunColor),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,d?.map??t.blackTex??null),e.uniform1i(n.uCloudShadowMap,1),e.uniform4fv(n.uCloudShadowRect,d?.rect??this._noDeck),e.uniform3fv(n.uEye,t.eye),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,d?.sky??t.blackTex??null),e.uniform1i(n.uCloudSky,2),e.uniform1f(n.uCloudSkyOn,+!!d?.sky);let i=t.view,a=this._viewRot;if(a[0]=i[0],a[1]=i[4],a[2]=i[8],a[3]=i[1],a[4]=i[5],a[5]=i[9],a[6]=i[2],a[7]=i[6],a[8]=i[10],e.uniformMatrix3fv(n.uViewRot,!1,a),e.uniform3fv(n.uLightDir,t.lightDir??this._noDeck.subarray(0,3)),this._haze[0]=f?t.haze:0,this._haze[3]=t.sunScale??0,e.uniform4fv(n.uHaze,this._haze),e.activeTexture(e.TEXTURE0),e.drawArrays(e.TRIANGLE_STRIP,0,4),f){let t=this.programs.volBlur;o(t,r.shaft),s(t),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,r.shaftRaw.tex),e.uniform1i(t.uSrc,1),e.activeTexture(e.TEXTURE0),e.uniform2f(t.uTexel,1/r.shaftRaw.w,1/r.shaftRaw.h),e.drawArrays(e.TRIANGLE_STRIP,0,4)}this.stats.shafts=!!u,this.stats.haze=!!f}e.clearColor(t.clearColor[0],t.clearColor[1],t.clearColor[2],t.clearColor[3])}_blank(e){let t=this.gl,n=this.targets;this.stats.emitDraws=0,this.stats.glares=0,this.stats.shafts=!1,this.stats.haze=!1,this.stats.vol=!1,t.clearColor(0,0,0,1);for(let r of[n.bloom,n.shaft,n.volOut])e(this.programs.box,r),t.clear(t.COLOR_BUFFER_BIT);this.f&&t.clearColor(this.f.clearColor[0],this.f.clearColor[1],this.f.clearColor[2],this.f.clearColor[3])}_volumetrics(e,t,n,r){let i=this.gl,a=this.programs,o=this.targets,s=e.pointLights,c=s?s.length>>2:0,l=!!a.vol&&this.volOn&&c>0&&e.scatter>0&&!!t;if(this.stats.vol=l,!l){n(a.box,o.volOut),i.clearColor(0,0,0,1),i.clear(i.COLOR_BUFFER_BIT),i.clearColor(e.clearColor[0],e.clearColor[1],e.clearColor[2],e.clearColor[3]);return}n(a.vol,o.vol),r(a.vol),i.uniform3fv(a.vol.uCamPos,e.eye);let u=e.view,d=this._viewRot;d[0]=u[0],d[1]=u[4],d[2]=u[8],d[3]=u[1],d[4]=u[5],d[5]=u[9],d[6]=u[2],d[7]=u[6],d[8]=u[10],i.uniformMatrix3fv(a.vol.uViewRot,!1,d),i.uniform4fv(a.vol.uPointLights,s),i.uniform3fv(a.vol.uPointColors,e.pointColors??this._ones.subarray(0,c*3)),i.uniform1i(a.vol.uPointCount,c),i.uniform1f(a.vol.uScatter,e.scatter),i.uniform1f(a.vol.uExposure,e.exposure??1),a.vol.uTonemap&&i.uniform1f(a.vol.uTonemap,+!!this.filmicGrading),i.activeTexture(i.TEXTURE1),i.bindTexture(i.TEXTURE_2D,this.adapt[this.adaptIndex].tex),i.uniform1i(a.vol.uAdapt,1),i.activeTexture(i.TEXTURE0),t.upload(a.vol.shadow),i.drawArrays(i.TRIANGLE_STRIP,0,4),n(a.volBlur,o.volB),r(a.volBlur),i.activeTexture(i.TEXTURE1),i.bindTexture(i.TEXTURE_2D,o.vol.tex),i.uniform1i(a.volBlur.uSrc,1),i.activeTexture(i.TEXTURE0),i.uniform2f(a.volBlur.uTexel,1/o.vol.w,1/o.vol.h),i.drawArrays(i.TRIANGLE_STRIP,0,4),a.volTone&&(n(a.volTone,o.volOut),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,o.volB.tex),i.uniform1i(a.volTone.uSrc,0),i.activeTexture(i.TEXTURE1),i.bindTexture(i.TEXTURE_2D,this.adapt[this.adaptIndex].tex),i.uniform1i(a.volTone.uAdapt,1),i.activeTexture(i.TEXTURE0),i.uniform1f(a.volTone.uScatter,e.scatter),i.uniform1f(a.volTone.uExposure,e.exposure??1),a.volTone.uTonemap&&i.uniform1f(a.volTone.uTonemap,+!!this.filmicGrading),i.drawArrays(i.TRIANGLE_STRIP,0,4))}_replayEmission(e,t,n,r){let i=this.gl,a=this.programs,o=this.targets;e.bindVao?.(null);let s=Zr(n,this._planes),c=null;for(let l=0;l<t.count;l++){let u=t.records[l];if(u.kind===2||ai(s,u)){if(u.kind===0){let t=u.mesh;if(!t?.vao||t._dead||!t.subMeshes?.length)continue;let l=!1;for(let d=0;d<t.subMeshes.length;d++){let f=t.subMeshes[d],p=f._evEmis;p&&p!==e.blackTex&&f._evWin!==2&&oi(s,u,d)&&(c!==a.emitMesh&&(c=a.emitMesh,i.useProgram(c.p),i.uniformMatrix4fv(c.uProj,!1,n),i.uniformMatrix4fv(c.uView,!1,this._identityView),i.uniform1i(c.uEmissionTex,1),this._emitDepth(c,r,o)),l||=(i.uniformMatrix4fv(a.emitMesh.uModel,!1,u.matrix),e.bindVao(t.vao),!0),i.uniform3fv(a.emitMesh.uEmissionColor,f._evEmisWhite?this._white:e.windowEmission),i.uniform1f(a.emitMesh.uRoomsLit,e.windowRooms&&f._evWin===1?1:0),i.activeTexture(i.TEXTURE1),i.bindTexture(i.TEXTURE_2D,p),i.drawElements(i.TRIANGLES,f.primitiveCount*3,i.UNSIGNED_INT,f.startIndex*4),this.stats.emitDraws++)}}else if(u.kind===2)for(let t of u.batches){if(!t?.vao||t._dead||t.conceal||t.castOnly||t.emissionOff)continue;let l=Mi(t),d=e.emissionTextures.get(l);if(!d||!mi(s,t))continue;let f=e.textures.get(l);if(!f)continue;c!==a.emitBb&&(c=a.emitBb,i.useProgram(c.p),i.uniformMatrix4fv(c.uProj,!1,n),i.uniformMatrix4fv(c.uView,!1,this._identityView),i.uniform1i(c.uTex,0),i.uniform1i(c.uEmissionTex,1),i.uniform4fv(c.uFlatWind,u.flatWind),u.wfAxis&&(i.uniform4fv(c.uWindfallSway,u.wfSway),i.uniform4fv(c.uWindfallAxis,u.wfAxis)),this._emitDepth(c,r,o)),i.uniform3fv(a.emitBb.uRight,u.right),i.uniform3fv(a.emitBb.uUp,u.up);let p=t.origin||Xr;i.uniform3f(a.emitBb.uOrigin,p[0],p[1],p[2]),i.uniform2f(a.emitBb.uSize,t.size.w,t.size.h),i.uniform1f(a.emitBb.uSway,N(t,M(u.windfall))),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,f),i.activeTexture(i.TEXTURE1),i.bindTexture(i.TEXTURE_2D,d),e.bindVao(t.vao),i.drawElements(i.TRIANGLES,t.indexCount,i.UNSIGNED_INT,t._ibOff|0),this.stats.emitDraws++}}}i.activeTexture(i.TEXTURE0)}uploadContact(e,t=!0){let n=this.gl,r=t&&this.prevValid&&this.frame;n.activeTexture(n.TEXTURE0+12),n.bindTexture(n.TEXTURE_2D,this.frame?this.frame.prevDepth:null),n.activeTexture(n.TEXTURE0),n.uniform1i(e.prevDepth,12),n.uniformMatrix4fv(e.prevVP,!1,this.prevVP),n.uniform4fv(e.prevProjInfo,this.prevProjInfo),n.uniform4fv(e.prevRect,this.prevRect),this.contactParams[3]=+!!r,n.uniform4fv(e.contactParams,this.contactParams)}_emitDepth(e,t,n){let r=this.gl;t(e),r.activeTexture(r.TEXTURE2),r.bindTexture(r.TEXTURE_2D,this.frame.depth),r.uniform1i(e.uDepth,2),r.uniform2f(e.uBloomSize,n.bloom.w,n.bloom.h),r.activeTexture(r.TEXTURE0)}_glares(e,t){let n=this.gl,r=this.programs.glare,i=e.pointLights,a=e.pointColors,o=i.length>>2;if(o===0)return;n.useProgram(r.p),n.uniformMatrix4fv(r.uProj,!1,e.proj),n.uniformMatrix4fv(r.uView,!1,e.view),t(r),n.bindVertexArray(this.glareVao);let s=this._glareHold,c=++this._glareFrame;for(let t=0;t<o;t++){let o=i[t*4+3];if(!(o>0)||o>120||e.carried&&e.carried[t])continue;let l=i[t*4],u=i[t*4+1],d=i[t*4+2],f=go(l,u,d),p=s.get(f);p?(p.range=mo(p.range,o),p.seen=c):s.set(f,p={x:l,y:u,z:d,range:o,seen:c}),n.uniform3f(r.uCenter,l,u,d),n.uniform1f(r.uSize,fo(p.range)),n.uniform3f(r.uColor,a?a[t*3]:1,a?a[t*3+1]:1,a?a[t*3+2]:1),n.drawArrays(n.TRIANGLE_STRIP,0,4),this.stats.glares++}if(!(c&63))for(let[e,t]of s)c-t.seen>120&&s.delete(e)}composite(){if(!this.pending||!this.targets||!this.frame)return;this.pending=!1;let t=this.gl,n=this.programs,r=this.targets,i=this.frame,a=this._now(),o=this._lastResolve?Math.min(Math.max((a-this._lastResolve)/1e3,0),ao):0;this._lastResolve=a,t.disable(t.DEPTH_TEST),t.depthMask(!1),t.disable(t.CULL_FACE),t.disable(t.BLEND),t.bindVertexArray(this.quadVao);let s=(e,n)=>{t.bindFramebuffer(t.FRAMEBUFFER,n.fbo),t.viewport(0,0,n.w,n.h),t.useProgram(e.p)};t.activeTexture(t.TEXTURE0);let c=!!this.f&&this.fresh;c?this._images():(this._blank(s),this.measured=!1),this.fresh=!1;let l=+!!this.stats.vol,u=this.stats.shafts||this.stats.haze?1:0,d=n.bright[l],f=n.resolve[l][u];t.disable(t.BLEND),t.bindVertexArray(this.quadVao),c||(this._fullRect[2]=i.w,this._fullRect[3]=i.h);let p=c?this.rect:this._fullRect;if(this.measured){s(n.lum,this.lum),t.bindTexture(t.TEXTURE_2D,i.tex),t.uniform1i(n.lum.uFrame,0),t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,r.volOut.tex),t.uniform1i(n.lum.uVol,2),t.activeTexture(t.TEXTURE0),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,this.adapt[this.adaptIndex].tex),t.uniform1i(n.lum.uPrev,1),t.activeTexture(t.TEXTURE0),t.uniform4fv(n.lum.uRect,p),t.uniform2fv(n.lum.uCanvas,this.canvas),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.bindTexture(t.TEXTURE_2D,this.lum.tex),t.generateMipmap(t.TEXTURE_2D);let e=this.adapt[this.adaptIndex],a=this.adapt[1-this.adaptIndex];s(n.adapt,a),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,e.tex),t.uniform1i(n.adapt.uPrev,0),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,this.lum.tex),t.uniform1i(n.adapt.uLum,1),t.activeTexture(t.TEXTURE0),this.adaptParams[0]=o,t.uniform4fv(n.adapt.uAdaptParams,this.adaptParams),$a.calm&&(this._calmRates??=new Float32Array(2),this._calmRates[0]=this.adaptRates[0]*Qa,this._calmRates[1]=this.adaptRates[1]*Qa),t.uniform2fv(n.adapt.uAdaptRates,$a.calm?this._calmRates:this.adaptRates),t.drawArrays(t.TRIANGLE_STRIP,0,4),this.adaptIndex=1-this.adaptIndex}let m=r.bloom.tex;if(c){if(s(d,r.bloom),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE),t.bindTexture(t.TEXTURE_2D,i.tex),t.uniform1i(d.uFrame,0),t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,r.volOut.tex),t.uniform1i(d.uVol,2),t.activeTexture(t.TEXTURE0),t.uniform4fv(d.uRect,p),t.uniform2fv(d.uCanvas,this.canvas),t.uniform1f(d.uThreshold,no),t.uniform2f(d.uBloomSize,r.bloom.w,r.bloom.h),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.disable(t.BLEND),this.dualKawaseBloom&&r.bloomK2)s(n.gauss,r.bloomK1),t.bindTexture(t.TEXTURE_2D,r.bloom.tex),t.uniform1i(n.gauss.uSrc,0),n.gauss.uMode&&t.uniform1i(n.gauss.uMode,1),t.uniform2f(n.gauss.uDir,1/r.bloom.w,1/r.bloom.h),t.drawArrays(t.TRIANGLE_STRIP,0,4),s(n.gauss,r.bloomK2),t.bindTexture(t.TEXTURE_2D,r.bloomK1.tex),t.uniform2f(n.gauss.uDir,1/r.bloomK1.w,1/r.bloomK1.h),t.drawArrays(t.TRIANGLE_STRIP,0,4),n.gauss.uMode&&t.uniform1i(n.gauss.uMode,2),n.gauss.uAdd&&t.uniform1i(n.gauss.uAdd,1),s(n.gauss,r.bloomK1Up),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,r.bloomK2.tex),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,r.bloomK1.tex),t.uniform2f(n.gauss.uDir,1/r.bloomK2.w,1/r.bloomK2.h),n.gauss.uMix&&t.uniform2f(n.gauss.uMix,.7,.55),t.drawArrays(t.TRIANGLE_STRIP,0,4),s(n.gauss,r.bloomB),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,r.bloomK1Up.tex),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,r.bloom.tex),t.uniform2f(n.gauss.uDir,1/r.bloomK1.w,1/r.bloomK1.h),n.gauss.uMix&&t.uniform2f(n.gauss.uMix,.65,.55),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.activeTexture(t.TEXTURE0),m=r.bloomB.tex;else for(let e=0;e<2;e++)s(n.gauss,r.bloomB),t.bindTexture(t.TEXTURE_2D,r.bloom.tex),t.uniform1i(n.gauss.uSrc,0),n.gauss.uMode&&t.uniform1i(n.gauss.uMode,0),t.uniform2f(n.gauss.uDir,1/r.bloom.w,0),t.drawArrays(t.TRIANGLE_STRIP,0,4),s(n.gauss,r.bloom),t.bindTexture(t.TEXTURE_2D,r.bloomB.tex),t.uniform2f(n.gauss.uDir,0,1/r.bloom.h),t.drawArrays(t.TRIANGLE_STRIP,0,4)}t.bindFramebuffer(t.FRAMEBUFFER,this.resolveTo?.fbo??null),e(null),t.viewport(0,0,i.w,i.h),t.useProgram(f.p),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,i.tex),t.uniform1i(f.uFrame,0),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,m),t.uniform1i(f.uBloom,1),t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,r.shaft.tex),t.uniform1i(f.uShaft,2),t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,r.aoBlur.tex),t.uniform1i(f.uAO,3),t.activeTexture(t.TEXTURE4),t.bindTexture(t.TEXTURE_2D,r.volOut.tex),t.uniform1i(f.uVol,4),t.uniform1f(f.uAOMix,c?ka:0),f.uAOColor&&t.uniform1f(f.uAOColor,c&&this.coloredAo?1:0),f.uColorGrade&&t.uniform1f(f.uColorGrade,c&&this.filmicGrading?1:0),f.uPostFx&&t.uniform2f(f.uPostFx,c&&this.fxaa?1:0,c&&this.cas?.55:0),t.activeTexture(t.TEXTURE0),t.uniform4fv(f.uRect,p),t.uniform2fv(f.uCanvas,this.canvas),t.uniform4fv(f.uGrade,this.grade),t.drawArrays(t.TRIANGLE_STRIP,0,4),c&&this._puddleProxy(p),t.bindVertexArray(null),t.depthMask(!0),t.enable(t.CULL_FACE),t.enable(t.DEPTH_TEST)}_puddleProxy(e){let t=this.gl,n=this.frame,r=this.programs,i=this.f;if(!n?.tex||!n.puddleFbo||!i?.eye||!ma()||!(this._wet[1]>.2))return;let a=r.puddle;t.disable(t.BLEND),t.bindFramebuffer(t.FRAMEBUFFER,n.puddleFbo),t.viewport(0,0,n.puddleW,n.puddleH),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT);let o=i.clearColor;o&&t.clearColor(o[0],o[1],o[2],o[3]),t.useProgram(a.p),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,n.depth),t.uniform1i(a.uDepth,0),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,n.tex),t.uniform1i(a.uFrame,1),t.activeTexture(t.TEXTURE0),t.uniform4fv(a.uProjInfo,this.projInfo),t.uniform4fv(a.uRect,e),t.uniform2fv(a.uCanvas,this.canvas),t.uniformMatrix4fv(a.uVP,!1,this._vp);let s=i.view,c=this._viewRot;c[0]=s[0],c[1]=s[4],c[2]=s[8],c[3]=s[1],c[4]=s[5],c[5]=s[9],c[6]=s[2],c[7]=s[6],c[8]=s[10],t.uniformMatrix3fv(a.uViewRot,!1,c),t.uniform3fv(a.uCamPos,i.eye),t.uniform4fv(a.uWet,this._wet),t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,this._wetRoadTex||this._wetRoadDummy),t.uniform1i(a.uTilemap,2),t.uniform4fv(a.uRoadMap,this._wetRoadMap),t.uniform2i(a.uEcoOrigin,this._wetRoadEco[0],this._wetRoadEco[1]),t.drawArrays(t.TRIANGLE_STRIP,0,4);let l=this.resolveTo?.fbo??null;t.bindFramebuffer(t.FRAMEBUFFER,l),t.viewport(0,0,n.w,n.h),t.enable(t.BLEND),t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA),t.useProgram(r.puddleBlend.p),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,n.puddle),t.uniform1i(r.puddleBlend.uPuddle,0),t.drawArrays(t.TRIANGLE_STRIP,0,4),t.disable(t.BLEND),t.bindTexture(t.TEXTURE_2D,null),t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,null),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,null),t.activeTexture(t.TEXTURE0)}release(){this.frame&&e(null),this.pending=!1,this.fresh=!1,this._cut=!0}readTarget(e){let t=this.gl,n=this.targets?.[e];if(!n)return null;let r=n.w*n.h*4,i=new Uint8Array(r);if(t.bindFramebuffer(t.FRAMEBUFFER,n.fbo),n.float){let e=new Float32Array(r);t.readPixels(0,0,n.w,n.h,t.RGBA,t.FLOAT,e);for(let t=0;t<r;t++)i[t]=Math.round(Math.min(Math.max(e[t],0),1)*255)}else t.readPixels(0,0,n.w,n.h,t.RGBA,t.UNSIGNED_BYTE,i);return t.bindFramebuffer(t.FRAMEBUFFER,null),{w:n.w,h:n.h,px:i}}},Uo=Symbol(`lightId`),Wo={value:0,writable:!0,enumerable:!1,configurable:!1},Go=Object.prototype.hasOwnProperty,Ko=new WeakMap,qo=0;function Jo(e,t){Go.call(e,Uo)?e[Uo]=t:Object.isExtensible(e)?(Wo.value=t,Object.defineProperty(e,Uo,Wo)):Ko.set(e,t)}function Yo(e){let t=e[Uo]??Ko.get(e);return t===void 0&&(t=++qo,Jo(e,t)),t}function Xo(e){return Jo(e,++qo),e}function Zo(e,t){return Jo(e,Yo(t)),e}function Qo(e){let t=new Float32Array(e*4);return Object.defineProperty(t,"ids",{value:new Float64Array(e),writable:!0,enumerable:!1,configurable:!0}),t}function $o(e,t,n,r=n.range){e[t*4]=n.x,e[t*4+1]=n.y,e[t*4+2]=n.z,e[t*4+3]=r,e.ids&&(e.ids[t]=Yo(n))}function es(e,t,n,r=0,i=(n.length>>2)-r){for(let a=0,o=t*4,s=r*4;a<i*4;a++)e[o+a]=n[s+a];let a=e.ids,o=n.ids;if(a)for(let e=0;e<i;e++)a[t+e]=o?o[r+e]:0}function ts(e,t){let n=e.subarray(0,t*4);return e.ids&&Object.defineProperty(n,"ids",{value:e.ids.subarray(0,t),writable:!0,enumerable:!1,configurable:!0}),n}var ns=e=>e?.ids??null,rs=2048,is=e=>Math.ceil(e/4)*4,as=(e,t)=>e>=t&&e-t<8?e:is(t),os=(e,t)=>e|t/4<<8,J=Object.freeze([12,48,240]),ss=2.5,cs=.1,ls=Object.freeze(new Set([216])),us=.5,ds=5e-5,fs=.04,ps=(e,t,n)=>(e&1023)<<20|(t&1023)<<10|n&1023,ms=.3819660112501051,Y={steady:!0,override:null,debug:!1,debugForce:null,selfLamps:null,calmForce:null,facePrepass:!0,sunPrepass:!0,volumeMemo:!0,moverDirect:!0,loUnread:!0};typeof window<`u`&&(window.__DF_SHADOW_TUNING=Y);var hs=(e,t,n)=>e*1.3*.0015*t*n,gs=(e,t,n,r,i)=>{let a=N(r,n);return a>0?n?ne(e.windfall,a,i):hs(t,a,i):0},_s=(e,t,n,r)=>{let i=r.size.h;return gi(_i(r),gs(e,t,n,r,i<0?-i:i))},vs=.001;function ys(e=globalThis.location?.search??``){return a(`shadowcache`,e)!==`off`}function bs(e,t,n,r,i,a,o,s){let c=e-i,l=t-a,u=n-o,d=r+s;return c*c+l*l+u*u<=d*d}function xs(e,t){let n=(t|0)*2654435761|0;return e+(n<<13|n>>>19)|0}var Ss=0,Cs=e=>e._shId??=++Ss,ws=[0,1,0],Ts=[0,0,1],Es=Object.freeze([0,0,0]),Ds=J.map(e=>m(e,e,0,1200)),Os=new Map([[1,Ds]]);function ks(e){let t=Os.get(e);return t||(t=J.map(t=>m(t*e,t*e,0,1200*e)),Os.set(e,t)),t}function As(e,t,n=null,r=0){let i=e[0]-t[0],a=e[1]-t[1],o=e[2]-t[2];if(i*i+a*a+o*o<=576)return!1;if(n&&r>0&&Number.isFinite(i)&&Number.isFinite(a)&&Number.isFinite(o)){let e=Math.abs(n[2])<.9?Ts:ws,s=Math.hypot(n[0],n[1],n[2])||1,c=n[0]/s,l=n[1]/s,u=n[2]/s,d=e[1]*u-e[2]*l,f=e[2]*c-e[0]*u,p=e[0]*l-e[1]*c,m=Math.hypot(d,f,p)||1;d/=m,f/=m,p/=m;let h=l*p-u*f,g=u*d-c*p,_=c*f-l*d,v=Math.round((i*d+a*f+o*p)/r)*r,y=Math.round((i*h+a*g+o*_)/r)*r,b=i*c+a*l+o*u;return t[0]+=d*v+h*y+c*b,t[1]+=f*v+g*y+l*b,t[2]+=p*v+_*y+u*b,!0}return t[0]=Math.round(e[0]/8)*8,t[1]=Math.round(e[1]/8)*8,t[2]=Math.round(e[2]/8)*8,!0}function js(e,t,n,r=Es,i=1){let a=ks(i),o=600*i,s=Math.abs(t[2])<.9?Ts:ws,c=[e[0]+t[0]*o,e[1]+t[1]*o,e[2]+t[2]*o],l=h(c,e,s);for(let e=0;e<J.length;e++){let t=p(a[e],l,n[e]),i=rs/2,o=(t[0]*r[0]+t[4]*r[1]+t[8]*r[2]+t[12])*i,s=(t[1]*r[0]+t[5]*r[1]+t[9]*r[2]+t[13])*i;t[12]+=(Math.round(o)-o)/i,t[13]+=(Math.round(s)-s)/i}return n}function Ms(e,t=1){return 2*J[e]*t/rs}var Ns=Object.freeze([[[1,0,0],[0,-1,0]],[[-1,0,0],[0,-1,0]],[[0,1,0],[0,0,1]],[[0,-1,0],[0,0,-1]],[[0,0,1],[0,-1,0]],[[0,0,-1],[0,-1,0]]]);function Ps(e,t,n){let r=Rs(Fs,Math.PI/2,1,cs,t);for(let t=0;t<6;t++){let i=Ns[t][0],a=Ns[t][1];p(r,Ls(Is,e,e[0]+i[0],e[1]+i[1],e[2]+i[2],a),n[t])}return n}var Fs=new Float32Array(16),Is=new Float32Array(16);function Ls(e,t,n,r,i,a){let o=t[0]-n,s=t[1]-r,c=t[2]-i,l=Math.hypot(o,s,c),u=o/l,d=s/l,f=c/l,p=a[1]*f-a[2]*d,m=a[2]*u-a[0]*f,h=a[0]*d-a[1]*u,g=Math.hypot(p,m,h);p/=g,m/=g,h/=g;let _=d*h-f*m,v=f*p-u*h,y=u*m-d*p;return e[0]=p,e[1]=_,e[2]=u,e[3]=0,e[4]=m,e[5]=v,e[6]=d,e[7]=0,e[8]=h,e[9]=y,e[10]=f,e[11]=0,e[12]=-(p*t[0]+m*t[1]+h*t[2]),e[13]=-(_*t[0]+v*t[1]+y*t[2]),e[14]=-(u*t[0]+d*t[1]+f*t[2]),e[15]=1,e}function Rs(e,t,n,r,i){let a=1/Math.tan(t/2);return e.fill(0),e[0]=a/n,e[5]=a,e[10]=(i+r)/(r-i),e[11]=-1,e[14]=2*i*r/(r-i),e}function zs(e){let[t,n]=Ns[e],r=[-t[0],-t[1],-t[2]],i=[n[1]*r[2]-n[2]*r[1],n[2]*r[0]-n[0]*r[2],n[0]*r[1]-n[1]*r[0]];return{x:i,y:[r[1]*i[2]-r[2]*i[1],r[2]*i[0]-r[0]*i[2],r[0]*i[1]-r[1]*i[0]]}}var Bs=.8,Vs=.65;function Hs(e,t,n,r){for(let i=0;i<t;i++)if(Us(e,i*4,n,r*4))return!0;return!1}var Us=(e,t,n,r)=>Math.abs(e[t]-n[r])<=.001&&Math.abs(e[t+1]-n[r+1])<=.001&&Math.abs(e[t+2]-n[r+2])<=.001;function Ws(e,t,n,r,i=null,a=0){let o=Bs*Bs,s=e=>{let r=t[e*4]-n[0],s=t[e*4+1]-n[1],c=t[e*4+2]-n[2],l=r*r+s*s+c*c;return i&&Hs(i,a,t,e)?l*o:l},c=s(e[r]),l=0;for(let t=0;t<e.length;t++)if(t!==r){let n=s(e[t]);(n<c||n===c&&t<r)&&l++}return l}function Gs(e,t,n,r,i,a=null,o=null,s=0){if(!n||!r)return e;let c=qs(t,n,r,a,o,s);for(let t of c)if(!e.includes(t)){if(e.length<i)e.push(t);else for(let n=e.length-1;n>=0;n--)if(!c.includes(e[n])){e[n]=t;break}}return e}function Ks(e,t,n){for(let r=0;r<n.length;r++){let i=n[r];e[r*4]=t[i*4],e[r*4+1]=t[i*4+1],e[r*4+2]=t[i*4+2]}return n.length}function qs(e,t,n=12,r=null,i=null,a=0){let o=e.length>>2,s=[];for(let c=0;c<o;c++){if(r&&r[c])continue;let o=e[c*4]-t[0],l=e[c*4+1]-t[1],u=e[c*4+2]-t[2],d=Math.sqrt(o*o+l*l+u*u)*(i&&Hs(i,a,e,c)?Y.steady?Vs:Bs:1);if(!(e[c*4+3]>0)||e[c*4+3]>120||s.length===n&&d>=s[n-1][1])continue;let f=s.length;for(;f>0&&s[f-1][1]>d;)f--;s.splice(f,0,[c,d]),s.length>n&&s.pop()}return s.map(e=>e[0])}function Js(e,t){return e>.01&&t&&t[1]>.05?`sun`:`point`}function Ys(){let e=e=>`vec3(${e.map(e=>e.toFixed(1)).join(`, `)})`,t=[],n=[];for(let r=0;r<6;r++){let i=zs(r);t.push(e(i.x)),n.push(e(i.y))}return`const vec3 FACE_X[6] = vec3[6](${t.join(`, `)});\nconst vec3 FACE_Y[6] = vec3[6](${n.join(`, `)});`}var Xs=`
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
${Ys()}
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
  float ref = p.z - ${ds};   // AUDIT-EL F15: ~0.06 world units over the 1200-unit box (0.0004 was half a unit - feet floated off their shadows)
  // AUDIT FLICKER S1: A FLAT'S OWN CARD. The sun replay draws each flat as an upright card through the very base it
  // reads at (EL2), and the sun is not level: the card above the read point stands nearer the light by tan(elevation)
  // a unit up, and the kernel reaches ${ss} texels up it - past the constant bias once that reach
  // times tan(e) passes it, by a share the sun's turn slides texel by texel (a tree stepped a third of its sun in one
  // frame, and chattered on the far cascade's redraws). A flat's read is lowered by what its own card could hold over
  // it: the kernel's reach up the card (tan(e) a texel), never more than the card above the point holds (h, the
  // flat's height: sin(e) a unit up it).
  if (soft && h > 0.0) {
    vec3 zr = vec3(vp[0][2], vp[1][2], vp[2][2]);
    float zl = length(zr);
    vec3 toSun = -zr / max(zl, 1e-6);
    float sinE = max(toSun.y, 0.0);
    ref -= min(${ss} * texel * sinE / max(length(toSun.xz), 1e-3), max(h - 0.5, 0.0) * sinE) * 0.5 * zl;
  }
  float texelUv = 1.0 / ${rs}.0;   // AUDIT-EL F17: not 'step' - a built-in's name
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
  vec2 st = p.xy * ${rs}.0 - 0.5;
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
  float near = ${cs};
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
  float ref = cubeDepthOfM(m - ${fs}, far);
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
  return texture(uPointShadow, vec4(uv, float(k * 6 + face), cubeDepthOfM(m - ${fs}, far)));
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
  float ref = cubeDepthOfM(m - max(${fs}, texel), far);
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
  return texture(uPointShadowLo, vec4(uv, float(j * 6 + face), cubeDepthOfM(m - max(${fs}, texel), far)));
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
`,Zs=`#version 300 es
precision highp float;
void main() {}`,Qs=`#version 300 es
precision highp float;
${n}
${i}
void main() { dissolveCut(); }`,$s=`#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uTex;
void main() {
  if (texture(uTex, vUV).a < 0.5) discard;
}`,ec=`#version 300 es
precision highp float;
in vec2 vUV;
uniform sampler2D uTex;
void main() {
  if (texture(uTex, vUV).r > 0.5) discard;
}`,tc=`#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,nc=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
uniform sampler2DArray uCache;
uniform int uLayer;
void main() {
  gl_FragDepth = texelFetch(uCache, ivec3(gl_FragCoord.xy, uLayer), 0).r;
}`,rc=0,ic=1,ac=2,oc=3,sc=0,cc=1,X=2,lc=3,uc=0,dc=1,fc=2,pc=3,mc=63,hc=1+Math.SQRT2,gc=e=>e>0?e*hc:e,_c=4*2**-24/cs,vc=(e,t,n,r)=>{let i=Math.abs(e)+Math.abs(t)+Math.abs(n)+r;return .001+1e-5*i+_c*r*i},yc=(e,t,n,r,i,a)=>{let o=t*5,s=e[o+3]+gc(a)+e[o+4],c=Math.max(Math.abs(n-e[o]),Math.abs(r-e[o+1]),Math.abs(i-e[o+2]));return!(c>s)||c===1/0},bc=e=>[[e.mesh,Zs],[e.terrain,Zs],[e.bb,$s],...e.char?[[e.char,Zs]]:[],[e.mesh,Qs],[e.mesh,$s],[e.mesh,ec],[tc,nc]],xc=e=>[...e.charSkin?[[e.charSkin,Zs],[e.charSkin,$s]]:[],...e.char?[[e.char,$s]]:[]];function Sc(e,t){return ps(Math.floor((e.m[12]-t[0])/2+ms),Math.floor((e.m[13]-t[1])/2+ms),Math.floor((e.m[14]-t[2])/2+ms))}function Cc(e,t,n){let r=Sc(t,n);if(t.filed&&r===t.key)return;let i=e._shInstGrid;if(t.filed){let e=i.get(t.key);if(e){let n=e.indexOf(t);n>=0&&e.splice(n,1),e.length||i.delete(t.key)}}let a=i.get(r);a||(a=[],i.set(r,a));let o=a.length;for(;o>0&&a[o-1].ord>t.ord;)o--;a.splice(o,0,t),t.key=r,t.filed=!0}function wc(e,t){e._shInstGrid=new Map;for(let n of e._shInst)n.filed=!1,n.key=NaN,Cc(e,n,t);return e._shInstGrid}var Tc=class e{constructor(e,t){this.gl=e;let n=(t,n)=>e.getUniformLocation(t,n),r=t.build(t.vs.mesh,Zs),i=t.build(t.vs.terrain,Zs),a=t.build(t.vs.bb,$s),o=t.vs.char?t.build(t.vs.char,Zs):null;this._buildBody=t.vs.charSkin?()=>t.build(t.vs.charSkin,Zs):null,this._buildBodyCut=t.vs.charSkin?()=>t.build(t.vs.charSkin,$s):null,this._buildCharCut=t.vs.char?()=>t.build(t.vs.char,$s):null;let s=t.build(t.vs.mesh,Qs),c=t.build(t.vs.mesh,$s),l=t.build(t.vs.mesh,ec),u=t.build(tc,nc);this.programs={copy:{p:u,cache:n(u,`uCache`),layer:n(u,`uLayer`)},mesh:{p:r,proj:n(r,`uProj`),view:n(r,`uView`),model:n(r,`uModel`)},meshCut:{p:s,proj:n(s,`uProj`),view:n(s,`uView`),model:n(s,`uModel`),cut:n(s,`uDissolveCut`)},meshCutout:{p:c,proj:n(c,`uProj`),view:n(c,`uView`),model:n(c,`uModel`),tex:n(c,`uTex`)},meshGlass:{p:l,proj:n(l,`uProj`),view:n(l,`uView`),model:n(l,`uModel`),tex:n(l,`uTex`)},char:o?{p:o,proj:n(o,`uProj`),view:n(o,`uView`),model:n(o,`uModel`)}:null,terrain:{p:i,proj:n(i,`uProj`),view:n(i,`uView`),model:n(i,`uModel`)},bb:{p:a,proj:n(a,`uProj`),view:n(a,`uView`),right:n(a,`uRight`),up:n(a,`uUp`),origin:n(a,`uOrigin`),size:n(a,`uSize`),tex:n(a,`uTex`),flatWind:n(a,`uFlatWind`),sway:n(a,`uSway`),wfSway:n(a,`uWindfallSway`),wfAxis:n(a,`uWindfallAxis`),face:n(a,`uFacePoint`)}},this.sunTex=this._depthArray(rs,J.length,e.LINEAR),this.sunFbos=this._layerFbos(this.sunTex,J.length),this.pointTex=this._depthArray(512,72,e.LINEAR),this.pointFbos=this._layerFbos(this.pointTex,72),this.cacheTex=null,this.cacheFbos=[],this._copyVao=e.createVertexArray(),this.cacheOn=!0,this._slotSig=new Int32Array(24),this._slotCached=new Uint8Array(12),this._slotLiveDyn=new Uint8Array(12),this._slotBodySig=new Int32Array(24),this._bodySig=new Int32Array(2),this._faceDyn=new Uint8Array(72).fill(1),this._slotSelf=new Uint8Array(12),this.loTex=this._depthArray(1,6,e.LINEAR),this._loFbos=[],this._loCap=0,this._loSlotLight=new Float32Array,this._loSlotId=new Float64Array,this._loSlotSig=new Int32Array,this._loBuilt=new Uint8Array,this._loUnminded=new Uint8Array,this._loSlotOf=new Int32Array(48),this._loTaken=new Uint8Array,this._castMaskScratch=new Uint8Array(48),this._playerLoParams=new Float32Array(16),this._playerLoCount=0,this._playerLoIdx=[],e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindTexture(e.TEXTURE_2D_ARRAY,null),this.records=[],this.count=0,this.recording=!0,this.sunVP=J.map(()=>new Float32Array(16)),this.faceVP=[0,1,2,3,4,5].map(()=>new Float32Array(16)),this.sunParams=new Float32Array(4),this.sunTexel=new Float32Array(4),this.sunOrigin=new Float32Array(4),this.pointParams=new Float32Array(48),this.shadowIndex=new Int32Array(12).fill(-1),this.casterOf=new Int32Array(48).fill(-1),this.casters=0,this.frameNo=0,this._slotLight=new Float32Array(48).fill(NaN),this._slotId=new Float64Array(12),this._sunVPNew=J.map(()=>new Float32Array(16)),this._sunDrawn=new Uint8Array(J.length),this._sunAnchor=new Float64Array([NaN,NaN,NaN]),this._sunScaleK=1,this.kind=null,this.stats={records:0,sunDraws:0,pointDraws:0,culled:0,cascadesDrawn:0,facesDrawn:0,staticFaces:0,dynFaces:0,moverFaces:0,blits:0,cachedSlots:0,loSlots:0,loFaces:0,selfLamps:0},this._planes=new Float32Array(24),this._bSphere=new Float64Array(4),this._cubeArgs=new Float64Array(5),this._selfAt=new Float64Array(3),this._selfCard=null,this._slotOfScratch=new Int32Array(12),this._slotOwnScratch=new Uint8Array(12),this._heldCasters=new Float64Array(48),this._heldCasterN=0,this._selfHeld=new Float64Array(48),this._selfHeldN=0,this._selfNext=new Float64Array(48),this._slotTakenScratch=new Uint8Array(12),this._sigCasters=new Float64Array(48),this._sigOut=new Int32Array(24),this._farOf=new Float64Array(12),this._sigOne=new Float64Array(4),this._sigOneOut=new Int32Array(2),this._cands=Array.from({length:12},()=>({n:0,hw:0,rec:new Int32Array(64),bb:[]})),this._candOf=Array(12).fill(null),this._candLim=new Float64Array(60),this._playerCands=null,this._playerCandOf=null,this._playerCandLim=null,this._playerCandOpen=null,this._playerLoAssigned=null,this._playerLoFar=null,this._playerLoPos=null,this._candOpen=new Int32Array(12),this._candQuads=new Uint8Array(12),this._candWalked=!1,this._sunCands=J.map(()=>({n:0,hw:0,rec:new Int32Array(64),bb:[]})),this._sunCandPlanes=J.map(()=>new Float32Array(24)),this._sunPlanes=J.map(()=>new Float32Array(24)),this._sunPlanesFrame=-1,this._shiftGen=0,this._shiftNow=[0,0,0],this._shiftD=[0,0,0],this._identityView=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),this._right=new Float32Array(3),this._up=new Float32Array([0,1,0]),this._zeroWind=new Float32Array(4),this._sunVPFlat=new Float32Array(16*J.length)}_depthArray(e,t,n){let r=this.gl,i=r.createTexture();return r.bindTexture(r.TEXTURE_2D_ARRAY,i),r.texStorage3D(r.TEXTURE_2D_ARRAY,1,r.DEPTH_COMPONENT24,e,e,t),r.texParameteri(r.TEXTURE_2D_ARRAY,r.TEXTURE_MIN_FILTER,n),r.texParameteri(r.TEXTURE_2D_ARRAY,r.TEXTURE_MAG_FILTER,n),r.texParameteri(r.TEXTURE_2D_ARRAY,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D_ARRAY,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D_ARRAY,r.TEXTURE_COMPARE_MODE,r.COMPARE_REF_TO_TEXTURE),r.texParameteri(r.TEXTURE_2D_ARRAY,r.TEXTURE_COMPARE_FUNC,r.LEQUAL),r.bindTexture(r.TEXTURE_2D_ARRAY,null),i}_layerFbos(e,t){let n=this.gl,r=[];for(let i=0;i<t;i++){let t=n.createFramebuffer();n.bindFramebuffer(n.FRAMEBUFFER,t),n.framebufferTextureLayer(n.FRAMEBUFFER,n.DEPTH_ATTACHMENT,e,0,i),n.drawBuffers([n.NONE]),n.readBuffer(n.NONE),r.push(t)}return r}_ensureLo(e){let t=Math.min(48,Math.ceil(e/8)*8);if(t<=this._loCap)return;let n=this.gl;n.deleteTexture(this.loTex);for(let e of this._loFbos)n.deleteFramebuffer(e);this.loTex=this._depthArray(256,6*t,n.LINEAR),this._loFbos=this._layerFbos(this.loTex,6*t),this._loCap=t,this._loSlotLight=new Float32Array(4*t).fill(NaN),this._loSlotId=new Float64Array(t),this._loSlotSig=new Int32Array(2*t),this._loBuilt=new Uint8Array(t),this._loTaken=new Uint8Array(t),this._loUnminded=new Uint8Array(t)}static _castsAt(e,t,n){let r=e[n*4+3];return!(t&&t[n])&&r>0&&r<=120}_renderLo(t,n,r=0){let i=this.gl,a=Math.min(n.length>>2,48),o=0;for(let r=0;r<a;r++)e._castsAt(n,t.carried,r)&&o++;if(o===0)return;this._ensureLo(o+r);let s=Math.max(0,this._loCap-r),c=this._loSlotLight,l=this._loSlotOf,u=this._loTaken,d=this._loUnminded;l.fill(-1),u.fill(0);let f=e=>Y.loUnread!==!1&&this.casterOf[e]>=0&&this.casterOf[e]<12;for(let r=0;r<a;r++)if(e._castsAt(n,t.carried,r)){for(let e=0;e<s;e++)if(!u[e]&&Us(c,e*4,n,r*4)){l[r]=e,u[e]=1;break}}for(let r=0;r<a;r++)if(!(l[r]>=0||!e._castsAt(n,t.carried,r)||f(r))){for(let e=0;e<s;e++)if(!u[e]){l[r]=e,u[e]=1;break}}for(let e=0;e<s;e++)u[e]||(c[e*4]=NaN,this._loBuilt[e]=0,d[e]=0);let p=Y.steady?6:2;for(let e=0;e<a;e++){let r=l[e];if(r<0)continue;let a=r*4,o=[n[e*4],n[e*4+1],n[e*4+2]],s=this._loBuilt[r]&&c[a]===o[0]&&c[a+1]===o[1]&&c[a+2]===o[2],u=s?as(c[a+3],n[e*4+3]):is(n[e*4+3]),m=!s||c[a+3]!==u;if(f(e)){m?(c[a]=NaN,this._loBuilt[r]=0,d[r]=0):d[r]=1;continue}let h=d[r]===0;d[r]=0;let g=null,_=m;if(!m&&(!h||p>0)&&(g=this._staticSignature(o,u),(this._loSlotSig[r*2]!==g[0]||this._loSlotSig[r*2+1]!==g[1])&&(_=!0,h&&p--)),_){g||=this._staticSignature(o,u),this._loSlotSig[r*2]=g[0],this._loSlotSig[r*2+1]=g[1],Ps(o,u,this.faceVP);for(let e=0;e<6;e++)i.bindFramebuffer(i.FRAMEBUFFER,this._loFbos[r*6+e]),i.viewport(0,0,256,256),i.clear(i.DEPTH_BUFFER_BIT),this.stats.pointDraws+=this.replay(t,this.faceVP[e],o,!1,0,0,pc);this.stats.loFaces+=6,this._loBuilt[r]=1,c[a]=o[0],c[a+1]=o[1],c[a+2]=o[2],c[a+3]=u}this.stats.loSlots++,this.casterOf[e]===-1&&(this.casterOf[e]=os(12+r,u))}}_playerLoCandidates(e,t,n){if(Y.facePrepass===!1)return null;this._playerCands||(this._playerCands=Array.from({length:4},()=>({n:0,hw:0,rec:new Int32Array(64),bb:[]})),this._playerCandOf=[,,,,].fill(null),this._playerCandLim=new Float64Array(20),this._playerCandOpen=new Int32Array(4));let r=this._playerCandOf,i=this._playerCandLim,a=this._playerCandOpen,o=Math.min(t.length,4),s=0;for(let a=0;a<o;a++){let o=t[a],c=e[o*4],l=e[o*4+1],u=e[o*4+2],d=n[a],f=a*5;i[f]=c,i[f+1]=l,i[f+2]=u,i[f+3]=d,i[f+4]=vc(c,l,u,d);let p=Number.isFinite(c)&&Number.isFinite(l)&&Number.isFinite(u)&&Number.isFinite(d);r[a]=p?this._playerCands[a]:null,p&&(this._playerCands[a].n=0,s++)}for(let e=o;e<r.length;e++)r[e]=null;if(!s)return r;let c=(e,t)=>{let n=r[e];if(n.n===n.rec.length){let e=new Int32Array(n.rec.length*2);e.set(n.rec),n.rec=e}return n.rec[n.n]=t,n.n++},l=this._bSphere;for(let e=0;e<this.count;e++){let t=this.records[e];if(t.kind!==X){let n=t.sphere[0],a=t.sphere[1],s=t.sphere[2],l=t.sphere[3];for(let u=0;u<o;u++)r[u]&&(!t.bounded||yc(i,u,n,a,s,l))&&c(u,e)}else{for(let e=0;e<o;e++)a[e]=-1;for(let n of t.batches){if(!n)continue;let t=si(n,l);for(let s=0;s<o;s++){if(!r[s]||t&&!yc(i,s,t[0],t[1],t[2],t[3]))continue;let o=a[s];if(o<0){o=c(s,e),a[s]=o;let t=r[s].bb;t[o]?t[o].length=0:t[o]=[]}r[s].bb[o].push(n)}}}}for(let e=0;e<o;e++){let t=r[e];t&&t.n>t.hw&&(t.hw=t.n)}return r}_renderPlayerLo(e,t,n,r,i){let a=this.gl,o=n.length;if(!o)return;this._ensureLo(Math.max(this._loCap,o));let s=Math.max(0,this._loCap-o),c=this._loSlotLight,l=this._loSlotId,u=this._loTaken;u.fill(0,s,this._loCap);let d=this._playerLoAssigned&&this._playerLoAssigned.length>=o?this._playerLoAssigned:this._playerLoAssigned=new Int32Array(Math.max(4,o));d.fill(-1,0,o);for(let e=0;e<o;e++){let t=i(n[e]);if(t!==0){for(let n=s;n<this._loCap;n++)if(!u[n]&&l[n]===t){d[e]=n,u[n]=1;break}}}for(let e=0;e<o;e++)if(!(d[e]>=0)){for(let t=s;t<this._loCap;t++)if(!u[t]){d[e]=t,u[t]=1;break}}let f=this._playerLoFar&&this._playerLoFar.length>=o?this._playerLoFar:this._playerLoFar=new Float32Array(Math.max(4,o)),p=this._playerLoPos??=new Float32Array(3);for(let e=0;e<o;e++){let r=n[e],a=d[e];if(a<0){f[e]=NaN;continue}let o=a*4;p[0]=t[r*4],p[1]=t[r*4+1],p[2]=t[r*4+2];let s=i(r),u=this._loBuilt[a]===1&&(s===0||l[a]===s)&&Us(c,o,p,0);f[e]=u?as(c[o+3],t[r*4+3]):is(t[r*4+3])}let m=o<=4?this._playerLoCandidates(t,n,f):null;for(let s=0;s<o;s++){let o=n[s],u=d[s];if(u<0)continue;let h=u*4;p[0]=t[o*4],p[1]=t[o*4+1],p[2]=t[o*4+2];let g=i(o),_=this._loBuilt[u]===1&&(g===0||l[u]===g)&&Us(c,h,p,0),v=f[s],y=m?m[s]:null,b=this._staticSignature(p,v),x=!_||c[h+3]!==v||this._loSlotSig[u*2]!==b[0]||this._loSlotSig[u*2+1]!==b[1],S=r&&this._dynamicNear(p,v,e.isSpectral,!1,y)!==rc;if(x||S){this._loSlotSig[u*2]=b[0],this._loSlotSig[u*2+1]=b[1],Ps(p,v,this.faceVP);for(let t=0;t<6;t++)a.bindFramebuffer(a.FRAMEBUFFER,this._loFbos[u*6+t]),a.viewport(0,0,256,256),a.clear(a.DEPTH_BUFFER_BIT),this.stats.pointDraws+=this.replay(e,this.faceVP[t],p,!1,0,0,uc,!1,y);this.stats.loFaces+=6,this._loBuilt[u]=1,l[u]=g,c[h]=p[0],c[h+1]=p[1],c[h+2]=p[2],c[h+3]=v}if(this.stats.loSlots++,this.casterOf[o]=os(12+u,v),this._playerLoCount<4){let e=this._playerLoCount++*4;this._playerLoParams[e]=p[0],this._playerLoParams[e+1]=p[1],this._playerLoParams[e+2]=p[2],this._playerLoParams[e+3]=v}}}_ensureCache(){if(this.cacheTex)return;let e=this.gl,t=e.createTexture();e.bindTexture(e.TEXTURE_2D_ARRAY,t),e.texStorage3D(e.TEXTURE_2D_ARRAY,1,e.DEPTH_COMPONENT24,512,512,72),e.texParameteri(e.TEXTURE_2D_ARRAY,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D_ARRAY,e.TEXTURE_MAG_FILTER,e.NEAREST),this.cacheTex=t,this.cacheFbos=this._layerFbos(t,72),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindTexture(e.TEXTURE_2D_ARRAY,null)}_rec(){if(this.count>=6e3)return null;let e=this.records[this.count];return e||(e={kind:0,mesh:null,matrix:new Float32Array(16),texRemap:null,surface:null,arrayTex:null,tilemapTex:null,tileSize:0,batches:null,flatWind:new Float32Array(4),windfall:new Float32Array(8),wfSway:null,wfAxis:null,right:new Float32Array(3),up:new Float32Array(3),bounded:!1,sphere:new Float32Array(4),subSpheres:new Float32Array,cellSpheres:new Float32Array,dynamic:!1,cut:0,body:!1,anchored:!1,look:0,matrixBits:null},e.matrixBits=new Int32Array(e.matrix.buffer),e.wfSway=e.windfall.subarray(0,4),e.wfAxis=e.windfall.subarray(4,8),this.records[this.count]=e),this.count++,e}reaches(e,t=0,n=0,r=0){let i=this.pointParams,a=(e[0]+e[3])*.5+t,o=(e[1]+e[4])*.5+n,s=(e[2]+e[5])*.5+r,c=Math.hypot(e[3]-e[0],e[4]-e[1],e[5]-e[2])*.5;for(let e=0;e<12;e++){let t=i[e*4+3];if(t>0&&bs(a,o,s,c,i[e*4],i[e*4+1],i[e*4+2],t))return!0}for(let e=0;e<this._playerLoCount;e++){let t=e*4,n=this._playerLoParams[t+3];if(n>0&&bs(a,o,s,c,this._playerLoParams[t],this._playerLoParams[t+1],this._playerLoParams[t+2],n))return!0}if(this.sunParams[3]>0){this._ensureSunPlanes();for(let i=0;i<J.length;i++)if(!Wr(this._sunPlanes[i],e,t,n,r))return!0}return!1}reachesSphere(e,t,n,r){let i=this.pointParams;for(let a=0;a<12;a++)if(i[a*4+3]>0&&bs(e,t,n,r,i[a*4],i[a*4+1],i[a*4+2],i[a*4+3]))return!0;for(let i=0;i<this._playerLoCount;i++){let a=i*4,o=this._playerLoParams[a+3];if(o>0&&bs(e,t,n,r,this._playerLoParams[a],this._playerLoParams[a+1],this._playerLoParams[a+2],o))return!0}if(this.sunParams[3]>0){this._ensureSunPlanes();for(let i=0;i<J.length;i++)if(Qr(this._sunPlanes[i],e,t,n,r))return!0}return!1}_ensureSunPlanes(){if(this._sunPlanesFrame!==this.frameNo){for(let e=0;e<J.length;e++)Zr(this.sunVP[e],this._sunPlanes[e]);this._sunPlanesFrame=this.frameNo}}shiftOrigin(e){let t=this._shiftNow;t[0]+=e[0],t[1]+=e[1],t[2]+=e[2],this._shiftGen++,this._sunDrawn.fill(0),this._sunAnchor[0]+=e[0],this._sunAnchor[1]+=e[1],this._sunAnchor[2]+=e[2];let n=(t,n)=>{for(let r=0;r<n;r++)t[r*4]+=e[0],t[r*4+1]+=e[1],t[r*4+2]+=e[2]};n(this._heldCasters,this._heldCasterN),n(this._selfHeld,this._selfHeldN),n(this._slotLight,this._slotLight.length>>2),n(this._loSlotLight,this._loSlotLight.length>>2),n(this._playerLoParams,this._playerLoCount);for(let t=0;t<this.count;t++){let n=this.records[t];if(n.kind===X){if(M(n.windfall)){let t=P([n.windfall[6],n.windfall[7]],e);n.windfall[6]=t[0],n.windfall[7]=t[1]}}else if(n.matrix[12]+=e[0],n.matrix[13]+=e[1],n.matrix[14]+=e[2],n.bounded){n.sphere[0]+=e[0],n.sphere[1]+=e[1],n.sphere[2]+=e[2];for(let t=0;t+3<n.subSpheres.length;t+=4)n.subSpheres[t+3]>=0&&(n.subSpheres[t]+=e[0],n.subSpheres[t+1]+=e[1],n.subSpheres[t+2]+=e[2]);for(let t=0;t+3<n.cellSpheres.length;t+=4)n.cellSpheres[t]+=e[0],n.cellSpheres[t+1]+=e[1],n.cellSpheres[t+2]+=e[2]}}}_shiftDelta(e){let t=this._shiftNow,n=this._shiftD,r=Number.isFinite(e._shAx);return n[0]=t[0]-(r?e._shAx:0),n[1]=t[1]-(r?e._shAy:0),n[2]=t[2]-(r?e._shAz:0),n}_shiftSeen(e){let t=this._shiftNow;e._shAx=t[0],e._shAy=t[1],e._shAz=t[2],e._shGen=this._shiftGen}_moved(e,t){let n=e._shInst;if(!n)n=e._shInst=[],this._shiftSeen(e);else if(e._shGen!==this._shiftGen){let t=this._shiftDelta(e);for(let e of n)e.m[12]+=t[0],e.m[13]+=t[1],e.m[14]+=t[2];if(this._shiftSeen(e),e._shInstGrid)for(let t of n)Sc(t,this._shiftNow)!==t.key&&Cc(e,t,this._shiftNow)}if(n.length>64)return this._movedFiled(e,n,t);let r=t[12],i=t[13],a=t[14],o=null,s=null,c=4,l=vs*vs;for(let e=0;e<n.length;e++){let t=n[e],u=t.m,d=(u[12]-r)*(u[12]-r)+(u[13]-i)*(u[13]-i)+(u[14]-a)*(u[14]-a);if(d<=l){o=t;break}d<c&&t.seen!==this.frameNo&&(c=d,s=t)}let u=o??s;if(!u)return n.push({m:new Float32Array(t),at:null,seen:this.frameNo,ord:n.length,key:NaN,filed:!1}),n.length>64&&wc(e,this._shiftNow),!1;u.seen=this.frameNo;let d=u.m,f=!0;for(let e=0;e<16;e++)if(Math.abs(d[e]-t[e])>.001){f=!1;break}return f||(d.set(t),u.at=this.frameNo),u.at!=null&&this.frameNo-u.at<60}_movedFiled(e,t,n){let r=this._shiftNow,i=e._shInstGrid??wc(e,r),a=n[12],o=n[13],s=n[14],c=vs*vs,l=null,u=null,d=4,f=(a-r[0])/2+ms,p=(o-r[1])/2+ms,m=(s-r[2])/2+ms;if(Number.isFinite(f)&&Number.isFinite(p)&&Number.isFinite(m)){let e=Math.floor(f),t=Math.floor(p),n=Math.floor(m),r=2*vs/2,h=f-e<=r?-1:0,g=+(e+1-f<=r),_=p-t<=r?-1:0,v=+(t+1-p<=r),y=m-n<=r?-1:0,b=+(n+1-m<=r);for(let r=h;r<=g;r++)for(let u=_;u<=v;u++)for(let d=y;d<=b;d++){let f=i.get(ps(e+r,t+u,n+d));if(f)for(let e=0;e<f.length;e++){let t=f[e],n=t.m;if(l!==null&&t.ord>l.ord)break;if((n[12]-a)*(n[12]-a)+(n[13]-o)*(n[13]-o)+(n[14]-s)*(n[14]-s)<=c){l=t;break}}}if(l===null)for(let r=-1;r<=1;r++)for(let c=-1;c<=1;c++)for(let l=-1;l<=1;l++){let f=i.get(ps(e+r,t+c,n+l));if(f)for(let e=0;e<f.length;e++){let t=f[e];if(t.seen===this.frameNo)continue;let n=t.m,r=(n[12]-a)*(n[12]-a)+(n[13]-o)*(n[13]-o)+(n[14]-s)*(n[14]-s);(r<d||r===d&&u!==null&&t.ord<u.ord)&&(d=r,u=t)}}}let h=l??u;if(!h)return t.length>=1024?(h=this._stalest(e,t),h===null||(h.m.set(n),h.at=null,h.seen=this.frameNo,Cc(e,h,r),!1)):(h={m:new Float32Array(n),at:null,seen:this.frameNo,ord:t.length,key:NaN,filed:!1},t.push(h),Cc(e,h,r),!1);h.seen=this.frameNo;let g=h.m,_=!0;for(let e=0;e<16;e++)if(Math.abs(g[e]-n[e])>.001){_=!1;break}return _||(g.set(n),h.at=this.frameNo,Cc(e,h,r)),h.at!=null&&this.frameNo-h.at<60}_stalest(e,t){let n=e._shInstStale;if(!n||n.frame!==this.frameNo){let r=[],i=[];for(let e=0;e<t.length;e++)this.frameNo-t[e].seen>=60&&r.push(t[e]);r.sort((e,t)=>e.seen-t.seen||e.ord-t.ord);for(let e=0;e<r.length;e++)i.push(r[e].seen);n=e._shInstStale={frame:this.frameNo,list:r,seen:i,at:0}}for(;n.at<n.list.length;){let e=n.at++;if(n.list[e].seen===n.seen[e])return n.list[e]}return null}_reshaped(e){let t=e._vertGen??0;return e._vertSeen===void 0?(e._vertSeen=t,!1):(e._vertSeen!==t&&(e._vertSeen=t,e._vertMovedAt=this.frameNo),e._vertMovedAt!==void 0&&this.frameNo-e._vertMovedAt<60)}recordMesh(e,t,n,r=0){let i=this._rec();if(!i)return;i.kind=sc,i.mesh=e,i.matrix.set(t),i.texRemap=n,i.cut=r;let a=this._moved(e,t),o=this._reshaped(e);if(i.dynamic=a||o||i.cut>0,i.bounded=!!e.bounds,i.bounded){let n=ri(t);ii(t,e.bounds,n,i.sphere);let r=e.subMeshes;i.subSpheres.length<r.length*4&&(i.subSpheres=new Float32Array(r.length*4));for(let e=0;e<r.length;e++){let a=r[e]._bounds;a?ii(t,a,n,i.subSpheres,e*4):i.subSpheres[e*4+3]=-1}let a=e.shadowCells;if(a){i.cellSpheres.length<a.length*4&&(i.cellSpheres=new Float32Array(a.length*4));for(let e=0;e<a.length;e++)ii(t,a[e]._bounds,n,i.cellSpheres,e*4)}}}recordTerrain(e,t,n,r,i){let a=this._rec();a&&(a.kind=cc,a.surface=e,a.matrix.set(t),a.arrayTex=n,a.tilemapTex=r,a.tileSize=i,a.dynamic=this._moved(e,t),a.bounded=!!e.bounds,a.bounded&&ni(t,e.bounds,a.sphere))}recordCharacter(e,t,n=null,r=!1,i=!1){if(!e)return;let a=this._rec();if(!a)return;a.kind=lc,a.mesh=e,a.matrix.set(t),a.dynamic=!0,a.body=!!r,a.anchored=a.body&&!!i,n?(a.bounded=!0,a.sphere[0]=n[0],a.sphere[1]=n[1],a.sphere[2]=n[2],a.sphere[3]=n[3]):(a.bounded=!!e.bounds,a.bounded&&ni(t,e.bounds,a.sphere));let o=Math.imul(Cs(e)^789266013,2654435761)^(e._poseGen|0),s=a.matrixBits;for(let e=0;e<16;e++)o=Math.imul(o^s[e],2246822507)+e|0;let c=e.ranges;if(c)for(let e=0;e<c.length;e++)c[e].hidden&&(o=Math.imul(o^e+1,3266489909));a.look=o|0,(e.skin||!this._bodyBuilt&&c&&c.some(e=>e.alphaCut>0&&e.tex))&&(this._bodyWanted=!0)}_ensureBodyPrograms(){if(this._bodyBuilt)return;this._bodyBuilt=!0;let e=this.gl,t=this.programs,n=(t,n)=>e.getUniformLocation(t,n),r=(t,r,i)=>{if(!t)return null;let a=null;try{a=t()}catch(e){return console.warn(`[shadow] a body's depth program would not build - ${e?.message??e}`),null}return a?(e.useProgram(a),i&&e.uniform1i(n(a,`uSkinPalette`),21),r&&e.uniform1i(n(a,`uTex`),0),{p:a,proj:n(a,`uProj`),view:n(a,`uView`),model:n(a,`uModel`),skin:i?n(a,`uSkin`):null,tex:r?n(a,`uTex`):null}):null};t.body=r(this._buildBody,!1,!0),t.bodyCut=r(this._buildBodyCut,!0,!0),t.charCut=r(this._buildCharCut,!0,!1)}recordBillboards(e,t,n,r,i=null){let a=this._rec();if(!a)return;a.kind=X,a.batches=e,a.flatWind.set(t??this._zeroWind),i?a.windfall.set(i):a.windfall.fill(0),a.right.set(n),a.up.set(r),a.bounded=!1;let o=a.flatWind,s=Math.hypot(o[0],o[1]),c=M(a.windfall),l=!1;for(let t of e){if(!t)continue;let e=t.origin,n=e?e[0]:0,r=e?e[1]:0,i=e?e[2]:0,o=t.frame??-1,u=t.record,d=!!(t.size&&t.size.w<0),f=!!t.size&&gs(a,s,c,t,t.size.h)>.02;if(t._shSeen===!0&&t._shGen!==this._shiftGen){let e=this._shiftDelta(t);t._shOx+=e[0],t._shOy+=e[1],t._shOz+=e[2]}t._shGen!==this._shiftGen&&this._shiftSeen(t);let p=t._shSeen===!0&&!(Math.abs(t._shOx-n)<=.001&&Math.abs(t._shOy-r)<=.001&&Math.abs(t._shOz-i)<=.001),m=t._shSeen===!0&&(t._shFrame!==o||t._shRec!==u||t._shFlip!==d);(p||m)&&(t._shMovedAt=this.frameNo),m&&t._dyn!==!0&&t.selfCard!==!0&&!t._place&&!(t.sway>0)&&(t._shIdler=!0);let h=t._dyn===!0||t.selfCard===!0||t._shIdler===!0||t._shMovedAt!=null&&this.frameNo-t._shMovedAt<60,g=h||f,_=h&&!f&&t._dyn!==!0&&t.selfCard!==!0&&e==null;t._shSeen=!0,t._shOx=n,t._shOy=r,t._shOz=i,t._shFrame=o,t._shRec=u,t._shFlip=d,t._shDyn=g,t._shSway=f&&!h,t._shAnim=_,g&&(l=!0),t.selfCard===!0&&(this._selfCard=t)}a.dynamic=l}discard(){for(let e=0;e<this.count;e++){let t=this.records[e];t.mesh=null,t.surface=null,t.batches=null,t.texRemap=null}this.count=0,this._selfCard=null;for(let e of this._cands){for(let t=0;t<e.hw;t++){let n=e.bb[t];n&&(n.length=0)}e.n=0,e.hw=0}for(let e of this._sunCands){for(let t=0;t<e.hw;t++){let n=e.bb[t];n&&(n.length=0)}e.n=0,e.hw=0}if(this._playerCands)for(let e of this._playerCands){for(let t=0;t<e.hw;t++){let n=e.bb[t];n&&(n.length=0)}e.n=0,e.hw=0}}render(e){let t=this.gl;this.stats.records=this.count,this.stats.sunDraws=0,this.stats.pointDraws=0,this.stats.culled=0,Y.steady=Y.override??!!o(`steadyShadows`),Y.debug=Y.debugForce??!!o(`shadowDebug`),$a.calm=Y.calmForce??!!o(`calmEye`);let n=this.kind;if(this.kind=Js(e.sunScale,e.lightDir),this.frameNo++,this.stats.cascadesDrawn=0,this.stats.facesDrawn=0,this.stats.staticFaces=0,this.stats.dynFaces=0,this.stats.moverFaces=0,this.stats.blits=0,this.stats.cachedSlots=0,this.stats.loSlots=0,this.stats.loFaces=0,this._playerLoCount=0,this.count===0){if(this._emptyRun=(this._emptyRun??0)+1,!e.cut&&this._emptyRun<=30&&this._hadMaps&&n!==null&&n===this.kind){Y.debug&&console.log(`[shadow] f${this.frameNo} empty frame held (${this._emptyRun}/30)`);return}this.sunParams[3]=0,this.pointParams.fill(0),this.shadowIndex.fill(-1),this.casterOf.fill(-1),this.casters=0,this.kind=null,this._hadMaps=!1,this._slotLight.fill(NaN),this._slotId.fill(0),this._sunDrawn.fill(0);return}this._emptyRun=0,this._hadMaps=!0,this._bodyWanted&&this._ensureBodyPrograms(),this.sunParams[3]=0,this.pointParams.fill(0),this.shadowIndex.fill(-1),this.casterOf.fill(-1),this.casters=0,t.disable(t.CULL_FACE),t.enable(t.DEPTH_TEST),t.depthMask(!0),t.colorMask(!1,!1,!1,!1);let r=this.kind===`sun`?e.lightDir:e.windowSun??null;if(this._glassCut=this.kind!==`sun`&&!!r,this._glassCut!==this._glassCutWas&&(this._glassCutWas=this._glassCut,this._sunDrawn.fill(0)),r){let n=e.cascadeScale>1?e.cascadeScale:1;n!==this._sunScaleK&&(this._sunScaleK=n,this._sunDrawn.fill(0)),As(e.eye,this._sunAnchor,r,Ms(J.length-1,n)),js(e.eye,r,this._sunVPNew,this._sunAnchor,n);let i=r,a=Math.hypot(i[2],i[0])||1;this._right[0]=i[2]/a,this._right[1]=0,this._right[2]=-i[0]/a;let o=J.length-1,s=Y.sunPrepass===!1?null:this._sunCandidates(this._sunVPNew);for(let r=0;r<J.length;r++)(r!==o||!this._sunDrawn[r]||Y.steady||this.frameNo%2==0)&&(this.sunVP[r].set(this._sunVPNew[r]),t.bindFramebuffer(t.FRAMEBUFFER,this.sunFbos[r]),t.viewport(0,0,rs,rs),t.clear(t.DEPTH_BUFFER_BIT),this.stats.sunDraws+=this.replay(e,this.sunVP[r],null,!1,2*Ms(r,n),Ms(r,n),uc,!0,s?s[r]:null),this._sunDrawn[r]=1,this.stats.cascadesDrawn++);for(let e=0;e<J.length;e++)this.sunParams[e]=J[e]*n,this.sunTexel[e]=Ms(e,n),this._sunVPFlat.set(this.sunVP[e],e*16);this.sunParams[3]=1,this.sunOrigin[0]=e.eye[0],this.sunOrigin[1]=e.eye[1],this.sunOrigin[2]=e.eye[2],this.sunOrigin[3]=1}else this._sunDrawn.fill(0);this._glassCut=!1;let i=e.playerLightShadows??`off`,a=e.pointLights,s=e.carried;if(i===`high`&&e.carried&&e.playerCast&&a?.length){let t=Math.min(a.length>>2,48);for(let n=0;n<t;n++)this._castMaskScratch[n]=e.carried[n]&&!e.playerCast[n]?1:0;s=this._castMaskScratch}let c=e.pointLights?.length?this._selfCardAt(this._selfAt):null,l=Math.max(0,Math.min(12,Y.selfLamps??2)),u=Gs(qs(e.pointLights,e.eye,12,s,this._heldCasters,this._heldCasterN),e.pointLights,c,l,12,s,this._heldCasters,this._heldCasterN);if(this._heldCasterN=Ks(this._heldCasters,e.pointLights,u),this.cacheOn&&u.length&&this._ensureCache(),e.carried)for(let t=0,n=Math.min(a.length>>2,48);t<n;t++)e.carried[t]&&(this.casterOf[t]=-2);let d=e.ids??null,f=this._slotOfScratch;f.fill(-1);let p=this._slotTakenScratch;p.fill(0);let m=this._slotOwnScratch;m.fill(0);let h=this._slotLight,g=this._slotId,_=e=>d&&e<d.length?d[e]:0;for(let e=0;e<u.length;e++){let t=_(u[e]);if(t!==0){for(let n=0;n<12;n++)if(!p[n]&&g[n]===t){f[e]=n,p[n]=1,m[e]=1;break}}}for(let e=0;e<u.length;e++){if(f[e]>=0)continue;let t=u[e];for(let n=0;n<12;n++)if(!p[n]&&Us(h,n*4,a,t*4)){f[e]=n,p[n]=1;break}}for(let e=0;e<u.length;e++)if(!(f[e]>=0)){for(let t=0;t<12;t++)if(!p[t]){f[e]=t,p[t]=1;break}}let v=this._farOf;for(let e=0;e<u.length;e++){let t=u[e],n=f[e]*4,r=Us(h,n,a,t*4);v[e]=r?as(h[n+3],a[t*4+3]):is(a[t*4+3])}this._candWalked=!1;let y=!1;for(let e=0;e<this.count;e++)if(this.records[e].dynamic){y=!0;break}if(this.cacheOn&&u.length){let t=this._sigCasters;for(let e=0;e<u.length;e++){let n=u[e];t[e*4]=a[n*4],t[e*4+1]=a[n*4+1],t[e*4+2]=a[n*4+2],t[e*4+3]=v[e]}this._staticSignatures(t,u.length,this._sigOut,!e.everyLight)}let b=0;for(let n=0;n<u.length;n++){let r=u[n],o=f[n],s=[a[r*4],a[r*4+1],a[r*4+2]],d=v[n],p=o*4,x=!(Us(h,p,s,0)&&h[p+3]===d),S=Ws(u,a,e.eye,n)<2,C=i===`high`&&!!(e.playerCast&&e.playerCast[r]),w=c?Ws(u,a,c,n,this._selfHeld,this._selfHeldN)<l:S,T=!C&&w;c&&T&&b<12&&(this._selfNext[b*4]=s[0],this._selfNext[b*4+1]=s[1],this._selfNext[b*4+2]=s[2],b++);let E=+!!T,D=this._slotSelf[o]!==E,O=Y.steady||S||w||(this.frameNo+o)%3==0,k=m[n]===1&&!Us(h,p,s,0)&&Y.moverDirect!==!1;if(!this.cacheOn||k){if(x||O||D){let r=this._candFor(n,a,u,v);r&&this._candidateQuads(n),Ps(s,d,this.faceVP);for(let n=0;n<6;n++)t.bindFramebuffer(t.FRAMEBUFFER,this.pointFbos[o*6+n]),t.viewport(0,0,512,512),t.clear(t.DEPTH_BUFFER_BIT),this.stats.pointDraws+=this.replay(e,this.faceVP[n],s,!1,0,0,uc,T,r);this.stats.facesDrawn+=6,k&&(this.stats.moverFaces+=6),this._slotSelf[o]=E}this._slotCached[o]=0,this._slotLiveDyn[o]=0,this._faceDyn.fill(1,o*6,o*6+6),this._slotBodySig[o*2+1]=-1}else{let r=this._sigOut[n*2],i=this._sigOut[n*2+1],c=x||!this._slotCached[o]||this._slotSig[o*2]!==r||this._slotSig[o*2+1]!==i,l=!1;if(c){let c=this._candFor(n,a,u,v);c&&this._candidateQuads(n),Ps(s,d,this.faceVP),l=!0;for(let n=0;n<6;n++)t.bindFramebuffer(t.FRAMEBUFFER,this.cacheFbos[o*6+n]),t.viewport(0,0,512,512),t.clear(t.DEPTH_BUFFER_BIT),this.stats.pointDraws+=this.replay(e,this.faceVP[n],s,!1,0,0,dc,!C,c);this.stats.facesDrawn+=6,this.stats.staticFaces+=6,this._slotCached[o]=1,this._slotSig[o*2]=r,this._slotSig[o*2+1]=i}else this.stats.cachedSlots++;let f=y?this._dynamicNear(s,d,e.isSpectral,T,this._candFor(n,a,u,v)):rc,p=f===oc&&this._slotBodySig[o*2]===this._bodySig[0]&&this._slotBodySig[o*2+1]===this._bodySig[1],m=f===ic?Y.steady||(this.frameNo+o)%4==0:f===oc?!p:O;if(f&&(m||c||!this._slotLiveDyn[o]||D)){let r=this._candFor(n,a,u,v);r&&this._candidateQuads(n),this._blitSlot(o,e.bindVao,c?mc:this._dirtyFaces(o)),l||Ps(s,d,this.faceVP);for(let n=0;n<6;n++){t.bindFramebuffer(t.FRAMEBUFFER,this.pointFbos[o*6+n]),t.viewport(0,0,512,512);let i=this.replay(e,this.faceVP[n],s,!1,0,0,fc,T,r);this.stats.pointDraws+=i,this._faceDyn[o*6+n]=+(i>0)}this.stats.facesDrawn+=6,this.stats.dynFaces+=6,this._slotLiveDyn[o]=1,this._slotSelf[o]=E,this._slotBodySig[o*2]=this._bodySig[0],this._slotBodySig[o*2+1]=f===oc?this._bodySig[1]:-1}else(c||!f&&this._slotLiveDyn[o])&&(this._blitSlot(o,e.bindVao,c?mc:this._dirtyFaces(o)),this._faceDyn.fill(0,o*6,o*6+6),this._slotLiveDyn[o]=0,this._slotSelf[o]=0)}h[p]=s[0],h[p+1]=s[1],h[p+2]=s[2],h[p+3]=d,g[o]=_(r),this.pointParams[o*4]=s[0],this.pointParams[o*4+1]=s[1],this.pointParams[o*4+2]=s[2],this.pointParams[o*4+3]=d,this.shadowIndex[o]=r,r<48&&(this.casterOf[r]=o)}for(let e=0;e<12;e++)p[e]||(this._slotLight[e*4]=NaN,this._slotId[e]=0,this._slotCached[e]=0,this._slotLiveDyn[e]=0,this._slotSelf[e]=0,this._faceDyn.fill(1,e*6,e*6+6));this._selfHeld.set(this._selfNext),this._selfHeldN=b,this.stats.selfLamps=b;let x=this._playerLoIdx;if(x.length=0,i===`medium`&&e.playerCast&&a?.length){let t=Math.min(a.length>>2,48);for(let n=0;n<t&&x.length<4;n++)e.playerCast[n]&&a[n*4+3]>0&&a[n*4+3]<=120&&x.push(n)}e.everyLight&&this._renderLo(e,a,x.length),x.length>0&&this._renderPlayerLo(e,a,x,y,_),this.casters=u.length,Y.debug&&this._debugLog(e,a,u),t.bindFramebuffer(t.FRAMEBUFFER,null),t.colorMask(!0,!0,!0,!0),t.enable(t.CULL_FACE)}_debugLog(e,t,n){let r=new Set(n.map(e=>`${t[e*4].toFixed(1)},${t[e*4+1].toFixed(1)},${t[e*4+2].toFixed(1)}`)),i=this._dbgSet??new Set,a=[...r].filter(e=>!i.has(e)),o=[...i].filter(e=>!r.has(e)),s=this.stats;(a.length||o.length||s.staticFaces>0||s.loFaces>0)&&console.log(`[shadow] f${this.frameNo} steady=${Y.steady} casters=${n.length} lights=${t.length>>2} +${a.join(` | `)||`-`} -${o.join(` | `)||`-`} staticFaces=${s.staticFaces} dynFaces=${s.dynFaces} loFaces=${s.loFaces} cascades=${s.cascadesDrawn} selfLamps=${s.selfLamps} calmEye=${$a.calm}`),this._dbgSet=r,(s.staticFaces>0||s.loFaces>0)&&this._debugStaticDiff()}_debugStaticDiff(){let e=new Map;for(let t=0;t<this.count;t++){let n=this.records[t];if(n.kind===X){for(let r of n.batches){if(!r?.vao||r._dead||r._shDyn||r.noShadow||r.castOnly||r.conceal||r.archive===210||ls.has(r.archive))continue;let i=`${Math.round((r._shOx??0)*64)},${Math.round((r._shOz??0)*64)}`;e.set(`bb${Cs(r)}@${i}`,`flat ${r.archive??`?`}-${r.record??`?`} n=${r.count??r.instances??`?`} at ${i} rec#${t}${n.dynamic?` (dyn record)`:``}`)}continue}if(n.dynamic)continue;let r=n.kind===cc?n.surface:n.mesh;if(!r?.vao||r._dead)continue;let i=`${n.matrix[12].toFixed(2)},${n.matrix[13].toFixed(2)},${n.matrix[14].toFixed(2)}`;e.set(`m${Cs(r)}@${i}`,`${n.kind===cc?`terrain`:`mesh`} ${r.name??r.label??r.key??``} id${Cs(r)} at ${i} rec#${t}`)}let t=this._dbgStatic;if(this._dbgStatic=e,!t)return;let n=[...e.keys()].filter(e=>!t.has(e)).map(t=>e.get(t)),r=[...t.keys()].filter(t=>!e.has(t)).map(e=>t.get(e));!n.length&&!r.length?console.log(`[shadow] f${this.frameNo} static set unchanged (${e.size}) - a rebuild for another reason (a lamp's reach, its far)`):console.log(`[shadow] f${this.frameNo} STATIC CHANGE (${e.size}) came ${n.length}: ${n.slice(0,6).join(` ; `)||`-`} | went ${r.length}: ${r.slice(0,6).join(` ; `)||`-`}`)}_staticSignatures(e,t,n,r,i=!1){for(let e=0;e<t;e++)n[e*2]=0,n[e*2+1]=0;for(let a=0;a<this.count;a++){let o=this.records[a];if(o.kind===X){let a=Math.hypot(o.flatWind[0],o.flatWind[1]),s=M(o.windfall),c=o.batches;for(let l=0,u=c.length;l<u;l++){let u=c[l];if(!u?.vao||u._dead||u._shDyn&&!(i&&u._shAnim)||u.noShadow||u.castOnly||u.conceal||u.archive===210||ls.has(u.archive))continue;let d=si(u,this._bSphere),f=d?d[0]:0,p=d?d[1]:0,m=d?d[2]:0,h=d?d[3]:0,g=0,_=0,v=-1;for(let i=0;i<t;i++){let t=e[i*4],c=e[i*4+1],l=e[i*4+2],y=e[i*4+3];(!d||bs(f,p,m,h,t,c,l,y))&&(r&&u._place&&(v<0&&(v=_s(o,a,s,u)),!xi(u,v,t,c,l,y))||(g===0&&(g=Cs(u),_=Math.round(u._shOx*64)+Math.round(u._shOz*64)*7919),n[i*2]=xs(xs(n[i*2],g),_),n[i*2+1]++))}}continue}if(o.dynamic&&!(i&&o.kind===lc&&o.anchored))continue;let s=o.kind===cc?o.surface:o.mesh;if(!s?.vao||s._dead)continue;let c=0,l=0,u=o.sphere[0],d=o.sphere[1],f=o.sphere[2],p=o.sphere[3];for(let r=0;r<t;r++)(!o.bounded||bs(u,d,f,p,e[r*4],e[r*4+1],e[r*4+2],e[r*4+3]))&&(c===0&&(c=Cs(s),l=Math.round(o.matrix[12]*64)+Math.round(o.matrix[14]*64)*7919+Math.round(o.matrix[13]*64)*104729),n[r*2]=xs(xs(n[r*2],c),l),n[r*2+1]++)}}_staticSignature(e,t){let n=this._sigOne;return n[0]=e[0],n[1]=e[1],n[2]=e[2],n[3]=t,this._staticSignatures(n,1,this._sigOneOut,!1,!0),this._sigOneOut}_selfCardAt(e){let t=this._selfCard;if(!t||!t.vao||t._dead||t.conceal)return null;let n=si(t,this._bSphere);return n?(e[0]=n[0],e[1]=n[1],e[2]=n[2],e):null}_casterCandidates(e,t,n){this._candWalked=!0;let r=this._candOf,i=this._candLim,a=this._candOpen,o=this._candQuads,s=t.length,c=0;for(let a=0;a<s;a++){let s=t[a],l=e[s*4],u=e[s*4+1],d=e[s*4+2],f=n[a],p=a*5;i[p]=l,i[p+1]=u,i[p+2]=d,i[p+3]=f,i[p+4]=vc(l,u,d,f);let m=Y.facePrepass!==!1&&Number.isFinite(l)&&Number.isFinite(u)&&Number.isFinite(d)&&Number.isFinite(f);r[a]=m?this._cands[a]:null,o[a]=0,m&&(this._cands[a].n=0,c++)}for(let e=s;e<r.length;e++)r[e]=null;if(!c)return r;let l=this._bSphere;for(let e=0;e<this.count;e++){let t=this.records[e];if(t.kind!==X){let n=t.sphere[0],a=t.sphere[1],o=t.sphere[2],c=t.sphere[3];for(let l=0;l<s;l++){let s=r[l];if(s&&(!t.bounded||yc(i,l,n,a,o,c))){if(s.n===s.rec.length){let e=new Int32Array(s.rec.length*2);e.set(s.rec),s.rec=e}s.rec[s.n++]=e}}continue}for(let e=0;e<s;e++)a[e]=-1;let n=t.batches;for(let t=0,c=n.length;t<c;t++){let c=n[t];if(!c||!c.vao||c._dead||c.noShadow||c.conceal||c.archive===210||ls.has(c.archive))continue;let u=si(c,l),d=u?u[0]:0,f=u?u[1]:0,p=u?u[2]:0,m=u?u[3]:0;for(let t=0;t<s;t++){let n=r[t];if(!n||u&&!yc(i,t,d,f,p,m))continue;c._place&&(o[t]=1);let s=a[t];if(s<0){if(n.n===n.rec.length){let e=new Int32Array(n.rec.length*2);e.set(n.rec),n.rec=e}s=n.n++,n.rec[s]=e,a[t]=s;let r=n.bb;r[s]?r[s].length=0:r[s]=[]}n.bb[s].push(c)}}}for(let e=0;e<s;e++){let t=r[e];t&&t.n>t.hw&&(t.hw=t.n)}return r}_candFor(e,t,n,r){return this._candWalked||this._casterCandidates(t,n,r),this._candOf[e]}_candidateQuads(e){let t=this._candOf[e];if(!t||!this._candQuads[e])return;this._candQuads[e]=0;let n=this._candLim,r=e*5,i=this._bSphere,a=this._cubeArgs,o=t.rec,s=t.bb,c=0;for(let e=0;e<t.n;e++){let t=this.records[o[e]];if(t.kind===X){let o=s[e],c=Math.hypot(t.flatWind[0],t.flatWind[1]),l=M(t.windfall),u=0;for(let e=0;e<o.length;e++){let s=o[e];if(s._place){let e=si(s,i);if(e&&e[0]===e[0]&&e[1]===e[1]&&e[2]===e[2]&&e[3]===e[3]){let e=_s(t,c,l,s);if(e===e&&(a[0]=e,a[1]=n[r],a[2]=n[r+1],a[3]=n[r+2],a[4]=n[r+3]+gc(e)-e+n[r+4],!Si(s,a)))continue}}o[u++]=s}if(o.length=u,u===0)continue}if(c!==e){o[c]=o[e];let t=s[c];s[c]=s[e],s[e]=t}c++}t.n=c}_dynamicNear(e,t,n,r=!0,i=null){let a=rc,o=this._bodySig,s=0;o[0]=0,o[1]=0;let c=i?i.n:this.count;for(let l=0;l<c;l++){let c=this.records[i?i.rec[l]:l];if(c.kind===X){if(!c.dynamic)continue;let o=Math.hypot(c.flatWind[0],c.flatWind[1]),s=M(c.windfall);for(let u of i?i.bb[l]:c.batches){if(!u?._shDyn||!u.vao||u._dead||u.noShadow||u.castOnly||u.conceal||u.selfCard&&!r||u.archive===210||ls.has(u.archive)||u.size&&u.size.h<.5||n(u.archive)||u.ghost||u._shSway&&a===ic)continue;let i=si(u,this._bSphere);if((!i||bs(i[0],i[1],i[2],i[3],e[0],e[1],e[2],t))&&(!u._place||xi(u,_s(c,o,s,u),e[0],e[1],e[2],t))){if(!u._shSway)return ac;a=ic}}continue}if(!c.dynamic)continue;let u=c.kind===cc?c.surface:c.mesh;if(u?.vao&&!u._dead&&(!c.bounded||bs(c.sphere[0],c.sphere[1],c.sphere[2],c.sphere[3],e[0],e[1],e[2],t))){if(c.kind!==lc||!c.body)return ac;o[0]=xs(o[0],c.look),s++}}return o[1]=s,s===0?a:a===ic?ac:oc}_blitSlot(e,t=null,n=mc){if(!n)return;let r=this.gl,i=this.programs.copy;r.useProgram(i.p),r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D_ARRAY,this.cacheTex),r.uniform1i(i.cache,0),t?t(this._copyVao):r.bindVertexArray(this._copyVao),r.depthFunc(r.ALWAYS);for(let t=0;t<6;t++)n&1<<t&&(r.bindFramebuffer(r.FRAMEBUFFER,this.pointFbos[e*6+t]),r.viewport(0,0,512,512),r.uniform1i(i.layer,e*6+t),r.drawArrays(r.TRIANGLES,0,3),this.stats.blits++);r.depthFunc(r.LESS),r.bindTexture(r.TEXTURE_2D_ARRAY,null)}_dirtyFaces(e){let t=this._faceDyn,n=0;for(let r=0;r<6;r++)t[e*6+r]&&(n|=1<<r);return n}_sunCandidates(e){let t=this._sunCands,n=this._sunCandPlanes,r=J.length-1;for(let i=0;i<=r;i++)Zr(e[i],n[i]),t[i].n=0;let i=(e,n)=>{let r=t[e];if(r.n===r.rec.length){let e=new Int32Array(r.rec.length*2);e.set(r.rec),r.rec=e}r.rec[r.n]=n;let i=r.n++;return r.bb[i]?r.bb[i].length=0:r.bb[i]=[],i},a=n[r];for(let e=0;e<this.count;e++){let n=this.records[e];if(n.kind!==X){ai(a,n)&&i(r,e);continue}let o=-1;for(let s of n.batches)s&&mi(a,s)&&(o<0&&(o=i(r,e)),t[r].bb[o].push(s))}for(let e=r-1;e>=0;e--){let r=t[e+1],a=n[e];for(let n=0;n<r.n;n++){let o=r.rec[n],s=this.records[o];if(s.kind!==X){ai(a,s)&&i(e,o);continue}let c=r.bb[n],l=-1;for(let n=0;n<c.length;n++){let r=c[n];mi(a,r)&&(l<0&&(l=i(e,o)),t[e].bb[l].push(r))}}}for(let e=0;e<=r;e++)t[e].n>t[e].hw&&(t[e].hw=t[e].n);return t}replay(e,t,n,r=!1,i=0,a=0,o=uc,s=!0,c=null){let l=a>0?Math.max(us,a*4):us,u=this.gl,d=this.programs,f=Zr(t,this._planes),p=-1,m=0,h=null,g=e=>{h!==e&&(u.useProgram(e.p),u.uniformMatrix4fv(e.proj,!1,t),u.uniformMatrix4fv(e.view,!1,this._identityView),h=e)},_=c?c.n:this.count;for(let t=0;t<_;t++){let a=this.records[c?c.rec[t]:t];if(o===uc||a.kind===X||(o===dc||o===pc)!==a.dynamic||o===pc&&a.kind===lc&&a.anchored){if(a.kind!==X&&!ai(f,a))this.stats.culled++;else if(i>0&&a.kind!==X&&a.kind!==lc&&a.bounded&&a.sphere&&a.sphere[3]<i)this.stats.culled++;else if(a.kind===sc){let t=a.mesh;if(!t?.vao||t._dead||!t.subMeshes?.length)continue;let n=!1,r=this._glassCut&&t._evAnyGlass,i=a.bounded&&!t._evAnyCut&&!r?t.shadowCells:null,o=i??t.subMeshes,s=i?t.shadowVao:t.vao,c=-1,l=-1;for(let t=0;t<o.length;t++){if(i?!Qr(f,a.cellSpheres[t*4],a.cellSpheres[t*4+1],a.cellSpheres[t*4+2],a.cellSpheres[t*4+3]):!oi(f,a,t)){this.stats.culled++;continue}let p=o[t],h=p.primitiveCount*3;if(r&&!i&&p._evWin&&p._evEmis)c>=0&&(u.drawElements(u.TRIANGLES,l-c,u.UNSIGNED_INT,c*4),m++,c=-1,l=-1),g(d.meshGlass),u.uniformMatrix4fv(d.meshGlass.model,!1,a.matrix),u.activeTexture(u.TEXTURE0),u.bindTexture(u.TEXTURE_2D,p._evEmis),u.uniform1i(d.meshGlass.tex,0),e.bindVao(s),u.drawElements(u.TRIANGLES,h,u.UNSIGNED_INT,p.startIndex*4),m++,n=!1;else if(!i&&p._evCut&&p._evTex)c>=0&&(u.drawElements(u.TRIANGLES,l-c,u.UNSIGNED_INT,c*4),m++,c=-1,l=-1),g(d.meshCutout),u.uniformMatrix4fv(d.meshCutout.model,!1,a.matrix),u.activeTexture(u.TEXTURE0),u.bindTexture(u.TEXTURE_2D,p._evTex),u.uniform1i(d.meshCutout.tex,0),e.bindVao(s),u.drawElements(u.TRIANGLES,h,u.UNSIGNED_INT,p.startIndex*4),m++,n=!1;else{if(!n){let t=a.cut>0?d.meshCut:d.mesh;g(t),u.uniformMatrix4fv(t.model,!1,a.matrix),a.cut>0&&u.uniform1f(t.cut,a.cut),e.bindVao(s),n=!0}p.startIndex===l?l+=h:(c>=0&&(u.drawElements(u.TRIANGLES,l-c,u.UNSIGNED_INT,c*4),m++),c=p.startIndex,l=c+h)}}c>=0&&(u.drawElements(u.TRIANGLES,l-c,u.UNSIGNED_INT,c*4),m++)}else if(a.kind===lc){let t=a.mesh;if(!t?.vao||t._dead)continue;let n=t.skin||null;if(n&&!n.tex)continue;let r=n?d.body:d.char;if(!r)continue;if(g(r),u.uniformMatrix4fv(r.model,!1,a.matrix),n&&(u.uniform1f(r.skin,n.pairs),e.holdSkin?.(n.tex)),e.bindVao(t.vao),t.ranges&&t.ranges.length){let e=n?d.bodyCut:d.charCut,i=-1,o=-1;for(let s of t.ranges)!s.hidden&&s.count>0&&(s.alphaCut>0&&s.tex&&e?(i>=0&&(u.drawArrays(u.TRIANGLES,i,o-i),m++,i=-1,o=-1),g(e),u.uniformMatrix4fv(e.model,!1,a.matrix),n&&u.uniform1f(e.skin,n.pairs),u.activeTexture(u.TEXTURE0),u.bindTexture(u.TEXTURE_2D,s.tex),u.drawArrays(u.TRIANGLES,s.first,s.count),m++,g(r)):s.first===o?o+=s.count:(i>=0&&(u.drawArrays(u.TRIANGLES,i,o-i),m++),i=s.first,o=s.first+s.count));i>=0&&(u.drawArrays(u.TRIANGLES,i,o-i),m++)}else u.drawArrays(u.TRIANGLES,0,t.count),m++}else if(a.kind===cc){let t=a.surface;if(!t?.vao||t._dead)continue;g(d.terrain),u.uniformMatrix4fv(d.terrain.model,!1,a.matrix),e.bindVao(t.vao),u.drawElements(u.TRIANGLES,t.indexCount,u.UNSIGNED_INT,0),m++}else{g(d.bb),u.uniform1i(d.bb.tex,0),u.uniform4fv(d.bb.flatWind,a.flatWind),d.bb.wfAxis&&(u.uniform4fv(d.bb.wfSway,a.wfSway),u.uniform4fv(d.bb.wfAxis,a.wfAxis)),u.activeTexture(u.TEXTURE0);let i=null,h=!r&&!!n;u.uniform3fv(d.bb.up,r?a.up:this._up),h||u.uniform3fv(d.bb.right,r?a.right:this._right);let _=null,v=null,y=NaN,b=NaN,x=NaN,S=NaN,C=NaN,w=Math.hypot(a.flatWind[0],a.flatWind[1]),T=M(a.windfall);for(let r of c?c.bb[t]:a.batches){if(!r?.vao||r._dead||r.conceal||e.isSpectral(r.archive)||r.ghost||(o===pc?r._shDyn&&!r._shAnim:o!==uc&&o===dc==!!r._shDyn)||n&&r.archive===210||n&&r.selfCard&&!s)continue;if(r.noShadow||r.castOnly||ls.has(r.archive)||r.size&&r.size.h<l||!mi(f,r)){this.stats.culled++;continue}if(r._place){let e=_s(a,w,T,r);if(p<0&&(p=n&&Y.volumeMemo!==!1?Ai(f):0),!(p===0?Ci(r,e,f):ji(r,e,f,p))){this.stats.culled++;continue}}let t=Mi(r),c=e.textures.get(t);if(!c)continue;let g=r.origin||Xr,E=h&&!r.selfCard;if(E!==v&&(E?u.uniform4f(d.bb.face,n[0],n[1],n[2],1):u.uniform4f(d.bb.face,0,0,0,0),v=E),h&&r.selfCard)u.uniform3fv(d.bb.right,a.right);else if(h){let e=n[0]-g[0],t=n[2]-g[2],r=Math.hypot(e,t)||1;this._right[0]=t/r,this._right[1]=0,this._right[2]=-e/r,u.uniform3fv(d.bb.right,this._right)}(g[0]!==x||g[1]!==S||g[2]!==C)&&(u.uniform3f(d.bb.origin,g[0],g[1],g[2]),x=g[0],S=g[1],C=g[2]);let D=r.size.w,O=r.size.h;(D!==y||O!==b)&&(u.uniform2f(d.bb.size,D,O),y=D,b=O);let k=N(r,T);k!==i&&(u.uniform1f(d.bb.sway,k),i=k),c!==_&&(u.bindTexture(u.TEXTURE_2D,c),_=c),e.bindVao(r.vao),u.drawElements(u.TRIANGLES,r.indexCount,u.UNSIGNED_INT,r._ibOff|0),m++}}}}return m}upload(e){let t=this.gl;t.activeTexture(t.TEXTURE0+13),t.bindTexture(t.TEXTURE_2D_ARRAY,this.sunTex),t.activeTexture(t.TEXTURE0+14),t.bindTexture(t.TEXTURE_2D_ARRAY,this.pointTex),t.activeTexture(t.TEXTURE0+8),t.bindTexture(t.TEXTURE_2D_ARRAY,this.loTex),t.activeTexture(t.TEXTURE0),t.uniform1i(e.sunShadow,13),t.uniform1i(e.pointShadow,14),e.pointShadowLo&&t.uniform1i(e.pointShadowLo,8),t.uniformMatrix4fv(e.sunVP,!1,this._sunVPFlat),t.uniform4fv(e.sunParams,this.sunParams),t.uniform4fv(e.sunTexel,this.sunTexel),e.sunOrigin&&t.uniform4fv(e.sunOrigin,this.sunOrigin),t.uniform4fv(e.pointParams,this.pointParams),t.uniform1iv(e.shadowIndex,this.shadowIndex),t.uniform1iv(e.casterOf,this.casterOf)}},Ec=.22,Dc=.08,Oc=1.3,kc=.55,Ac=.12,jc=.35,Mc=.8,Nc=Object.freeze([1,.42,.1]),Pc=Object.freeze([.62,.4,1]),Fc=e=>!!e&&e[0]>.5;function Ic(e,t,n=Nc){if(!e)return;if(!(t>0)){e.dissolve&&=(e.dissolve[4]&&(e.noShadow=void 0),null);return}let r=Math.min(1,t),i=e.dissolve??=[0,0,0,0,0];r>.5?e.noShadow||(e.noShadow=!0,i[4]=1):i[4]&&=(e.noShadow=void 0,0),i[0]=r,i[1]=n[0],i[2]=n[1],i[3]=n[2]}var Lc=`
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
}`,Rc=.3,zc=Object.freeze({own:.35,heart:.75});function Bc(e,t,n=0){if(!e)return;if(!(t>0)){e.crack&&=null;return}let r=e.crack??=[0,0];r[0]=Math.min(1,t),r[1]=Number.isFinite(n)?n-Math.floor(n):0}function Vc(e){let t=2166136261,n=String(e??``);for(let e=0;e<n.length;e++)t^=n.charCodeAt(e),t=Math.imul(t,16777619);return(t>>>0)/4294967296}var Hc=`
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
  return uCrack.x >= own * ${zc.own.toFixed(2)} + heart * ${zc.heart.toFixed(2)} ? ${Rc.toFixed(2)} : 1.0;
}`,Uc=`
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
}`,Wc=`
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
}`,Gc=Object.freeze({from:3700,to:6500,keep:.7,ease:8e3}),Kc=`
float summitHoldAt(float hold, float alt, float d, float from) {
  return hold * (1.0 - ${Gc.keep.toFixed(4)} * smoothstep(${Gc.from.toFixed(1)}, ${Gc.to.toFixed(1)}, alt) * smoothstep(from, from + ${Gc.ease.toFixed(1)}, d));
}`,qc=`in float vSea;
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
${Uc}
${Wc}
${Kc}
// RED-MOUNTAIN: the haze lies under the summits - the ring's hold eased down over ground standing over SUMMIT_HAZE.from
float summitHold(float hold, float d) { return summitHoldAt(hold, vWorld.y - uOrigin.y, d, uSummitFrom); }
vec3 ringSea(vec3 ambient, vec3 sunColor, vec3 moonColor, float sunScale) {
  vec3 V = normalize(uEye - vWorld);   // the normal is up: the facing and the reflected ray's height are V.y
  vec3 lit = vSeaBody * seaLight(ambient, sunColor, sunScale * max(uLightDir.y, 0.0), moonColor, uMoonScale * max(uMoonDir.y, 0.0));
  vec3 H = normalize(uLightDir + V);
  vec3 Hm = normalize(uMoonDir + V);
  return seaSky(lit, V.y, uSkyZenith, uSkyHorizon, uSeaF0) + seaGlints(sunColor, seaSunLobe(H.y) * sunScale, moonColor, seaMoonLobe(Hm.y) * uMoonScale);
}`,Jc=`vec3 floraLight(vec3 ambient, vec3 sunColor, float sun, vec3 moonColor, float moonScale) {
  return ambient + moonColor * (moonScale * 0.5) + sunColor * (sun * 0.5);
}`,Yc=`in float vFlora;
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
${Jc}`;function Xc(e){return a(`roadedges`,e)!==`off`&&s(e)}var Zc=e=>Number.isInteger(e)?`${e}.0`:`${e}`,Qc=`float reHash(highp ivec2 c, highp uint salt) {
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
`;function $c(e=``){let t=$i.soft;return`// ROAD-LOOK (render/roadEdgeGlsl.js; the law is world/road/roadEdge.js)
uniform float uRoadEdge;   // 0: every tile its own, as DFU draws it
const highp uvec2 RE_WET = uvec2(${ea[0]}u, ${ea[1]}u);   // the records that carry water, 0-31 and 32-63
bool reRoad(highp uint d) { return (d >> 2u) == ${Qi}u; }   // the paving: its edge tiles are the ground's side
bool reStone(highp uint d) { highp uint r = d >> 2u; return r == ${Zi[0]}u || r == ${Zi[1]}u || r == ${Zi[2]}u; }   // WET1d: paving + its edges
bool reTakes(highp uint d) { highp uint r = d >> 2u; return r < 56u && (((r < 32u ? (RE_WET.x >> r) : (RE_WET.y >> (r - 32u))) & 1u) == 0u); }
${Qc}float reWander(vec2 p) {
  return ${$i.wander.map((e,t)=>`${Zc(e.amp)} * (2.0 * reNoise(p, ${e.cells}, ${$i.salt+t}u) - 1.0)`).join(` + `)};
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
  return smoothstep(${Zc(.5-t)}, ${Zc(.5+t)}, lin + reWander(p));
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
  float rho = smoothstep(${Zc(.5-t)}, ${Zc(.5+t)}, lin + reWander(p));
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
`}var Z=Object.freeze({water:0,dirt:1,grass:2,stone:3}),el=Object.freeze({soft:.08,wander:Object.freeze([Object.freeze({cells:32,amp:.16}),Object.freeze({cells:128,amp:.08}),Object.freeze({cells:512,amp:.04})]),salt:1761}),tl=el.soft+el.wander.reduce((e,t)=>e+t.amp,0),nl=Object.freeze([{records:l[0],a:Z.water,b:Z.dirt,ring:0},{records:Object.freeze([10,11,12,51]),a:Z.grass,b:Z.dirt,ring:1},{records:Object.freeze([15,16,17,53]),a:Z.grass,b:Z.stone,ring:2},{records:l[1],a:Z.water,b:Z.grass,ring:0},{records:l[2],a:Z.water,b:Z.stone,ring:0}]),rl=(e,t,n)=>1|e<<1|t<<3|n<<5;function il(){let e=new Uint16Array(256),t=c();for(let n of nl.slice(0,3))for(let r=1;r<15;r++){let i=t[r|n.ring<<4],a=n.records.indexOf(i&63);if(a<0)throw Error(`COAST-LOOK: ring ${n.ring}'s shape ${r} wrote record ${i&63}, no transition of its family`);let o=f(i),s=rl(n.a,n.b,r);if(e[o]&&e[o]!==s)throw Error(`COAST-LOOK: byte ${o} written by two shapes`);if(e[o]=s,n.ring===0)for(let t of nl.slice(3))e[t.records[a]<<2|o&3]=rl(t.a,t.b,r)}for(let t of nl){let n=t.records[3];for(let t of[2,3])e[n<<2|t]||(e[n<<2|t]=e[n<<2|t-2])}return e}var al=il();function ol(e=al){let t=new Uint32Array(128);for(let n=0;n<256;n++)t[n>>1]=(t[n>>1]|(e[n]&65535)<<(n&1)*16)>>>0;return t}var sl=Object.freeze({line:.875,reach:.12}),cl=sl.reach/(tl-el.soft);function ll(e){return a(`coastedges`,e)!==`off`&&s(e)}var ul=e=>Number.isInteger(e)?`${e}.0`:`${e}`;function dl(){return`// COAST-LOOK's wander (render/groundEdgeGlsl.js; the law is world/terrain/groundEdge.js)
uniform float uGroundEdge;   // 0: every tile its own, as DFU draws it
float geWander(vec2 p) {
  if (uGroundEdge <= 0.0) return 0.0;
  p = max(p, vec2(0.0));   // the lattice's index is never negative
  return ${el.wander.map((e,t)=>`${ul(e.amp)} * (2.0 * reNoise(p, ${e.cells}, ${el.salt+t}u) - 1.0)`).join(` + `)};
}`}function fl(){return`const highp uint GE_KINDS[128] = uint[128](${[...ol()].map(e=>`${e}u`).join(`, `)});
highp uint geEntry(highp uint d) { return (GE_KINDS[int(d >> 1u)] >> ((d & 1u) * 16u)) & 65535u; }`}function pl(e=``){let t=el.soft;return`${dl()}
${fl()}
bool groundMix(highp uint d, vec2 f, vec2 p, out highp uint a, out highp uint b, out float s) {
  a = 0u; b = 0u; s = 0.0;
  if (uGroundEdge <= 0.0) return false;
  highp uint e = geEntry(d);
  if (e == 0u) return false;
  a = (e >> 1u) & 3u; b = (e >> 3u) & 3u;
  highp uint m = (e >> 5u) & 15u;
  float c = mix(mix(float(m & 1u), float((m >> 1u) & 1u), f.x), mix(float((m >> 2u) & 1u), float((m >> 3u) & 1u), f.x), f.y);
  s = smoothstep(${ul(.5-t)}, ${ul(.5+t)}, c + geWander(p));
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
  if (lin + ${ul(cl)} * geWander(p) > ${ul(sl.line)}) return true;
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
`}var ml=Object.freeze([.62,.6,.52]),hl=.62,gl=.8,_l=`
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
  if (${d.map(e=>`rec == ${e}u`).join(` || `)}) return vec2(0.0);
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
}`,vl=(e=e=>e)=>`vec2 bedK = bedCover(data, tileUV, unwrapped, vec3(tuv, float(layer)), gx, gy, snowC, ge);
  if (bedK.x > 0.0) {   // WATER-NEXT 2: under the water, a bed
    vec3 silt = ${e(`textureGrad(uTileArr, vec3(tuv, ${1 .toFixed(1)}), gx, gy).rgb`)} * vec3(${ml.map(e=>e.toFixed(2)).join(`, `)});
    silt = mix(silt, vec3(dot(silt, vec3(0.299, 0.587, 0.114))) * ${hl.toFixed(2)}, ${gl.toFixed(2)} * bedK.y);   // SHORE-SILT: the fringe past the sheet is wet mud - darker, greyer
    tex = mix(tex, silt, bedK.x);
  }`,Q=Object.freeze({band:96,warp:Object.freeze([Object.freeze({cell:64,amp:48}),Object.freeze({cell:8,amp:16})]),patch:Object.freeze([Object.freeze({cell:8,weight:.65}),Object.freeze({cell:2,weight:.35})]),stretch:2,edge:.06,row0:512,saltX:101,saltZ:211}),yl=819.2,bl=6.4,xl=yl/2,Sl=Q.band+Q.warp.reduce((e,t)=>e+t.amp,0);function Cl(e,t,n){let r=(Math.imul(e,2376512323)^Math.imul(t,3625334849)^Math.imul(n,3407524639))>>>0;return r=(r^r>>>16)>>>0,r=Math.imul(r,2146121005)>>>0,r=(r^r>>>15)>>>0,r=Math.imul(r,2221713035)>>>0,r=(r^r>>>16)>>>0,(r>>>8)/16777216}var wl=(e,t)=>[e*128,(Q.row0-t)*128];function Tl(e,t,n,r,i){let a=t/r,o=n/r,s=Math.floor(a),c=Math.floor(o),l=e[0]/r+s,u=e[1]/r+c,d=a-s,f=o-c,p=d*d*(3-2*d),m=f*f*(3-2*f),h=Cl(l,u,i),g=Cl(l+1,u,i),_=Cl(l,u+1,i),v=Cl(l+1,u+1,i),y=h+(g-h)*p;return y+(_+(v-_)*p-y)*m}var El=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)};function Dl(e,t,n,r,i){if(t<=-Sl)return 0;if(t>=Sl)return 1;let[a,o]=Q.warp,[s,c]=Q.patch,l=Q.edge,u=t+a.amp*(2*Tl(e,n,r,a.cell,i)-1)+o.amp*(2*Tl(e,n,r,o.cell,i+1)-1),d=Math.min(1,Math.max(0,.5+u/(2*Q.band))),f=s.weight*Tl(e,n,r,s.cell,i+2)+c.weight*Tl(e,n,r,c.cell,i+3),p=Math.min(1,Math.max(0,(f-.5)*Q.stretch+.5));return El(-l,l,-l+(1+2*l)*d-p)}function Ol(e,t,n,r,i={sx:0,sz:0,own:1,nx:0,nz:0,nd:0},a=3){let o=n<xl?-1:1,s=r<xl?-1:1,c=o<0?n:n-yl,l=s<0?r:r-yl,u=a&1&&Math.abs(c)<Sl,d=a&2&&Math.abs(l)<Sl,f=1,p=1;if(u||d){let i=wl(e,t),a=n/bl,m=r/bl;if(u){let e=Dl(i,c,a,m,Q.saltX);f=o<0?e:1-e}if(d){let e=Dl(i,l,a,m,Q.saltZ);p=s<0?e:1-e}}return i.sx=o,i.sz=s,i.own=f*p,i.nx=(1-f)*p,i.nz=f*(1-p),i.nd=(1-f)*(1-p),i}var kl={sx:0,sz:0,own:1,nx:0,nz:0,nd:0};function Al(e,t,n,r,i){let a=n<xl?-1:1,o=r<xl?-1:1,s=i(0,0),c=i(a,0),l=i(0,o),u=i(a,o),d=(c===s&&u===l?0:1)|(l===s&&u===c?0:2);if(!d)return[0,0];let f=Ol(e,t,n,r,kl,d);if(f.own>=.5)return[0,0];let p=[[0,0,f.own],[f.sx,0,f.nx],[0,f.sz,f.nz],[f.sx,f.sz,f.nd]],m=new Map;for(let[e,t,n]of p){let r=i(e,t);m.set(r,(m.get(r)??0)+n)}let h=i(0,0),g=h,_=m.get(h);for(let[e,t]of m)t>_&&(g=e,_=t);if(g===h)return[0,0];for(let[e,t]of p)if(i(e,t)===g)return[e,t];return[0,0]}var jl=Object.freeze([3,4,5]),$=e=>Number.isInteger(e)?`${e}.0`:`${e}`;function Ml(e=``){let[t,n]=Q.warp,[r,i]=Q.patch,a=Q.edge;return`// ECOTONE1 (render/ecotoneGlsl.js; the law is world/ecotone.js)
uniform sampler2DArray uEcoArr1;
uniform sampler2DArray uEcoArr2;
uniform sampler2DArray uEcoArr3;
uniform highp ivec4 uEcoSide;     // the W, E, S, N neighbours' sets: 0 the pixel's own, 1-3 uEcoArr1-3
uniform highp ivec4 uEcoCorner;   // the SW, SE, NW, NE neighbours'
uniform highp ivec3 uEcoOrigin;   // the pixel's first world tile (x east, z north of row ${Q.row0}); z 1 when a neighbour's set differs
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
  float d = u + ${$(t.amp)} * (2.0 * ecoNoise(lt, ${t.cell}, salt) - 1.0) + ${$(n.amp)} * (2.0 * ecoNoise(lt, ${n.cell}, salt + 1u) - 1.0);
  float p = clamp(0.5 + d / ${$(2*Q.band)}, 0.0, 1.0);
  float n0 = ${$(r.weight)} * ecoNoise(lt, ${r.cell}, salt + 2u) + ${$(i.weight)} * ecoNoise(lt, ${i.cell}, salt + 3u);
  float n = clamp((n0 - 0.5) * ${$(Q.stretch)} + 0.5, 0.0, 1.0);
  return smoothstep(${$(-a)}, ${$(a)}, ${$(-a)} + ${$(1+2*a)} * p - n);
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
  if (abs(ux) < ${$(Sl)} && !(nx == 0 && nd == nz)) { float s = ecoShare(ux, lt, ${Q.saltX}u); ox = sx < 0.0 ? s : 1.0 - s; }
  if (abs(uz) < ${$(Sl)} && !(nz == 0 && nd == nx)) { float s = ecoShare(uz, lt, ${Q.saltZ}u); oz = sz < 0.0 ? s : 1.0 - s; }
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
`}var Nl=Object.freeze({bare:.62,held:.8,from:500,full:150}),Pl=e=>Number.isInteger(e)?`${e}.0`:`${e}`;function Fl(e,t){let n=Nl;return`// PEAKS1 (render/snowCapGlsl.js; the law is world/peaks/snowcap.js)
float snowCapAt(highp ivec2 p) {
  highp int s = uSnowWin.z - 1;
  return texelFetch(uSnowLines, clamp(p, ivec2(0), ivec2(s)), 0).a;
}
// the cap's line at a pixel-local point: the lattice's bilinear, snowLine's own
float snowCapLine(vec2 local) {
  vec2 rel = vec2(uEcoOrigin.xy - uSnowWin.xy) + local / ${Pl(t)};
  vec2 q = vec2(rel.x, -rel.y) / uSnowSet.z;
  vec2 fl = floor(q);
  highp ivec2 i = ivec2(fl);
  vec2 u = q - fl;
  return mix(mix(snowCapAt(i), snowCapAt(i + ivec2(1, 0)), u.x), mix(snowCapAt(i + ivec2(0, 1)), snowCapAt(i + ivec2(1, 1)), u.x), u.y);
}
// snowcap.js faceRock: steep (the normal's y under held, all of it at bare) and near or over the cap's line
float snowFaceRock(vec2 local, float y, vec3 n) {
  if (uSnowSet.y < 0.5) return 0.0;
  if (n.y >= ${Pl(n.held)}) return 0.0;   // a ledge holds it - the line unread (its four fetches spared on most ground)
  float line = snowCapLine(local);
  return (1.0 - smoothstep(${Pl(n.bare)}, ${Pl(n.held)}, n.y)) * smoothstep(line - ${Pl(n.from)}, line - ${Pl(n.full)}, y + uSnowSet.x);
}
float snowFace(inout vec3 tex, float c, vec2 local, float y, vec3 n, vec2 tuv, vec2 gx, vec2 gy) {
  float r = snowFaceRock(local, y, n);
  if (r <= 0.0) return c;
  tex = mix(tex, ${e}(textureGrad(uTileArr, vec3(tuv, ${Pl(3)}), gx, gy).rgb), r);
  return c * (1.0 - r);
}
`}export{Za as $,y as $n,Cn as $t,Lc as A,_e as An,Yr as At,Xs as B,pe as Bn,Zn as Bt,Uc as C,Ge as Cn,hi as Ct,Bc as D,he as Dn,Zr as Dt,Vc as E,Oe as En,Qr as Et,Dc as F,qe as Fn,Kr as Ft,Zo as G,M as Gn,_r as Gt,xc as H,ee as Hn,Yn as Ht,Mc as I,Je as In,Rr as It,Qo as J,D as Jn,Vn as Jt,es as K,te as Kn,dr as Kt,jc as L,ze as Ln,Hr as Lt,Ic as M,Re as Mn,Ur as Mt,Ec as N,Xe as Nn,Gr as Nt,Pc as O,st as On,ni as Ot,Oc as P,Ye as Pn,qr as Pt,So as Q,v as Qn,An as Qt,kc as R,Fe as Rn,Vr as Rt,qc as S,ct as Sn,ti as St,Hc as T,De as Tn,ui as Tt,ys as U,N as Un,Lr as Ut,Tc as V,fe as Vn,Jn as Vt,bc as W,P as Wn,Or as Wt,$o as X,C as Xn,bn as Xt,ts as Y,b as Yn,Hn as Yt,Xo as Z,w as Zn,Sn as Zt,$c as _,vn as _n,Vi as _t,Sl as a,_n as an,Bo as at,Jc as b,jt as bn,mi as bt,wl as c,tn as cn,ya as ct,vl as d,on as dn,Zi as dt,Tn as en,_ as er,bo as et,ll as f,Kt as fn,Ui as ft,Qc as g,pn as gn,Mi as gt,dl as h,rn as hn,Ki as ht,Ml as i,Xt as in,Vo as it,Fc as j,de as jn,Jr as jt,Nc as k,ot as kn,Wr as kt,Al as l,Qt as ln,ma as lt,fl as m,Ut as mn,Xi as mt,Fl as n,qt as nn,Ho as nt,Cl as o,gn as on,xa as ot,pl as p,Ot as pn,Gi as pt,ns as q,E as qn,yr as qt,jl as r,Yt as rn,ba as rt,Tl as s,nn as sn,K as st,Nl as t,Jt as tn,La as tt,_l as u,fn as un,na as ut,Xc as v,hn as vn,Xr as vt,Kc as w,Be as wn,fi as wt,Wc as x,kt as xn,$r as xt,Yc as y,un as yn,si as yt,Ac as z,ge as zn,Xn as zt};