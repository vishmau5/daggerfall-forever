import{l as e}from"./renderTarget-ARA6ixun.js";import{t}from"./glProgram-BzEJvude.js";import{S as n,r}from"./gameDate-ewXOTlQ1.js";import{a as i,f as a,o}from"./worldClock-DWZ_GadU.js";import{i as s,t as c}from"./sdBrassSky-CMnRktzQ.js";var l=e=>[parseInt(e.slice(1,3),16)/255,parseInt(e.slice(3,5),16)/255,parseInt(e.slice(5,7),16)/255],u=(e,t,n)=>[e[0]+(t[0]-e[0])*n,e[1]+(t[1]-e[1])*n,e[2]+(t[2]-e[2])*n],d=e=>Math.max(0,Math.min(1,e)),f=Object.freeze([{elev:-90,zenith:`#04060d`,horizon:`#090c16`,sun:`#000000`,glow:`#000000`,glowAmount:0,stars:1},{elev:-18,zenith:`#060914`,horizon:`#0f131f`,sun:`#000000`,glow:`#1a1420`,glowAmount:0,stars:1},{elev:-9,zenith:`#0c1330`,horizon:`#2b2238`,sun:`#000000`,glow:`#6a3a3a`,glowAmount:.3,stars:.85},{elev:-4,zenith:`#1a2a5a`,horizon:`#4e4258`,sun:`#000000`,glow:`#d6693a`,glowAmount:.75,stars:.45},{elev:-2,zenith:`#233674`,horizon:`#8e6062`,sun:`#e06a2c`,glow:`#f07c3c`,glowAmount:.92,stars:.24},{elev:0,zenith:`#2c4d8e`,horizon:`#c4a49a`,sun:`#ffa64e`,glow:`#ff9a4c`,glowAmount:1,stars:.1},{elev:2,zenith:`#335ca4`,horizon:`#e0b49c`,sun:`#ffb96a`,glow:`#ffac60`,glowAmount:.84,stars:.03},{elev:4,zenith:`#3a68b4`,horizon:`#d9c6b4`,sun:`#ffd39a`,glow:`#ffbd7a`,glowAmount:.6,stars:0},{elev:7,zenith:`#3c70c0`,horizon:`#d2cfc8`,sun:`#ffe0b8`,glow:`#ffcf9c`,glowAmount:.42,stars:0},{elev:12,zenith:`#3f77cc`,horizon:`#c9dcf0`,sun:`#ffefd2`,glow:`#ffe1b8`,glowAmount:.28,stars:0},{elev:30,zenith:`#336bc6`,horizon:`#b6d0ec`,sun:`#fff7e6`,glow:`#fff0d8`,glowAmount:.14,stars:0},{elev:90,zenith:`#2a5ab8`,horizon:`#a8c8ea`,sun:`#ffffff`,glow:`#ffffff`,glowAmount:.08,stars:0}]),p=Object.freeze({sunny:{cover:.32,soft:.34,grey:0,lit:`#f4f6fa`,shade:`#98a4b2`,wind:[.01,.004]},cloudy:{cover:.55,soft:.28,grey:.25,lit:`#eef1f5`,shade:`#8a95a2`,wind:[.016,.006]},overcast:{cover:.94,soft:.22,grey:.75,lit:`#a5adb6`,shade:`#5f6873`,wind:[.014,.004]},fog:{cover:.98,soft:.3,grey:.85,lit:`#aeb4ba`,shade:`#7c838a`,wind:[.006,.002]},rain:{cover:.97,soft:.2,grey:.85,lit:`#7f8890`,shade:`#444b53`,wind:[.03,.01]},snow:{cover:.95,soft:.26,grey:.8,lit:`#c3c8ce`,shade:`#7f878f`,wind:[.012,.004]},thunder:{cover:1,soft:.18,grey:.95,lit:`#5b626b`,shade:`#262b31`,wind:[.045,.016]},sandstorm:{cover:.9,soft:.3,grey:.7,lit:`#d8b47a`,shade:`#8a6a3c`,wind:[.04,.014]},ashfall:{cover:.96,soft:.24,grey:.85,lit:`#8c8178`,shade:`#463d38`,wind:[.012,.004]}}),m=`#66707c`,h=`#9aa3ac`,g=Object.freeze({masser:{radius:.04,color:`#d39a86`,tilt:0},secunda:{radius:.021,color:`#e9e6dc`,tilt:.22}}),_=.032,v=Object.freeze([0,.622244,.782823]),y=e=>e-Math.floor(e),b=5120,x=e=>e-Math.floor(e/b)*b;function S(e,t){e-=Math.floor(e/256)*256,t-=Math.floor(t/256)*256;let n=y(e*123.34),r=y(t*456.21),i=n*(n+45.32)+r*(r+45.32);return n+=i,r+=i,y(n*r)}function C(e,t){let n=Math.floor(e),r=Math.floor(t),i=e-n,a=t-r;i=i*i*(3-2*i),a=a*a*(3-2*a);let o=S(n,r),s=S(n+1,r),c=S(n,r+1),l=S(n+1,r+1);return o+(s-o)*i+(c+(l-c)*i-(o+(s-o)*i))*a}function w(e,t){let n=0,r=.5,i=e,a=t;for(let e=0;e<5;e++){n+=r*C(i,a);let e=i*2+17.1,t=a*2+9.7;i=e,a=t,r*=.5}return n}var T=(e,t,n)=>{let r=d((n-e)/(t-e));return r*r*(3-2*r)};function E(e,t,n,r,i){let a=1/(e[1]+.18),o=w(e[0]*a*t+n[0],e[2]*a*t+n[1]);return T(1-r,1-r+i,o)}function D(e){if(!e||e.sunDir[1]<=0)return 0;let t=e.sunDir,n=e.drift??[e.wind[0]*e.seconds,e.wind[1]*e.seconds],r=E(t,.95,[n[0]*.55,n[1]*.55],e.cloudCover*.75,e.cloudSoft*1.5),i=E(t,1.9,n,e.cloudCover,e.cloudSoft),a=d(i+r*(1-i)*.7),o=1-T(0,.28,t[1]),s=e.cloudCover+(1-e.cloudCover)*.75;return a*(1-o)+a*s*o}var O=.55;function k(e){let t=f;if(e<=t[0].elev)return A(t[0]);for(let n=1;n<t.length;n++)if(e<=t[n].elev){let r=t[n-1],i=t[n],a=(e-r.elev)/(i.elev-r.elev);return{zenith:u(l(r.zenith),l(i.zenith),a),horizon:u(l(r.horizon),l(i.horizon),a),sun:u(l(r.sun),l(i.sun),a),glow:u(l(r.glow),l(i.glow),a),glowAmount:r.glowAmount+(i.glowAmount-r.glowAmount)*a,stars:r.stars+(i.stars-r.stars)*a}}return A(t[t.length-1])}var A=e=>({zenith:l(e.zenith),horizon:l(e.horizon),sun:l(e.sun),glow:l(e.glow),glowAmount:e.glowAmount,stars:e.stars});function j(e){let t=Math.PI*i(e);return[Math.cos(t),Math.sin(t),0]}function M(e,t){let n=Math.cos(t),r=Math.sin(t);return[e[0]*n-e[1]*r,e[0]*r+e[1]*n,e[2]]}function N(e,t){let n=Math.cos(t),r=Math.sin(t);return[e[0],e[1]*n-e[2]*r,e[1]*r+e[2]*n]}function P(e,t,n=0){return N(M(j(e),-((t===r.None?0:t)/8*Math.PI*2)),n)}var F=Object.freeze({masser:.25,secunda:.06,dayFade:.06});function I(e){let t=e===r.None?0:e;return t<=4?t/4:(8-t)/4}function L(e){let t=e.daylight==null?+!!e.night:d(1-e.daylight/F.dayFade);if(t<=0)return null;let n=F.masser*I(e.masser.phase)*e.masser.vis*t,r=F.secunda*I(e.secunda.phase)*e.secunda.vis*t;if(n<=0&&r<=0)return null;let i=e.secunda.color;return{dir:e.masser.dir,scale:n,color:e.masser.color,ambient:[i[0]*r,i[1]*r,i[2]*r]}}function R(e,t){return t&&(e[0]+=t.ambient[0],e[1]+=t.ambient[1],e[2]+=t.ambient[2]),e}function z(e,t,n,r){e.setLighting(R(t.ambient,n),t.sun,r),e.setMoonlight(n)}var B=2.8;function V(e,t,n,r=B){if(!e)return{...t};let i=r<=0?1:1-Math.exp(-Math.max(0,n)/r),a=(e,t)=>e+(t-e)*i,o=(e,t)=>[a(e[0],t[0]),a(e[1],t[1]),a(e[2],t[2])];return{cover:a(e.cover,t.cover),soft:a(e.soft,t.soft),grey:a(e.grey,t.grey),wind:[a(e.wind[0],t.wind[0]),a(e.wind[1],t.wind[1])],lit:o(e.lit,t.lit),shade:o(e.shade,t.shade)}}var H=e=>{let t=p[e]??p.sunny;return{cover:t.cover,soft:t.soft,grey:t.grey,wind:[...t.wind],lit:l(t.lit),shade:l(t.shade)}};function U({minuteOfDay:e,weather:t=`sunny`,classicMinutes:r=0,skyMinutes:i=r,seconds:s=0,drift:c=null,phases:f=null,row:p=null}){let _=j(e),y=Math.asin(Math.max(-1,Math.min(1,_[1])))*180/Math.PI,b=k(y),S=p??H(t),C=o(e),w=u(b.zenith,l(m),S.grey*(.35+.65*C)),T=u(b.horizon,l(h),S.grey*(.35+.65*C)),E=S.lit,O=S.shade,A=[.16,.19,.25],M=[.07,.09,.13],N=d((y+9)/10),F=1-d(y/16),I=u(A,u(E,b.sun,.55*F),N),L=u(M,u(O,b.glow,.3*(1-d(y/12))),N),R=f??n(i),z=(t,n)=>{let r=g[t],i=P(e,n,r.tilt),a=i[1]>-.05?d(1-.9*C)*(1-S.cover*.35):0;return{dir:i,radius:r.radius,color:l(r.color),vis:a,phase:n}},B={sunDir:_,elevDeg:y,starAngle:e/1440*Math.PI*2,starPole:v,zenith:w,horizon:T,sun:b.sun,glow:b.glow,glowAmount:b.glowAmount*(1-S.grey*.7),sunVis:+(_[1]>-.02),stars:b.stars*(1-S.cover*.5),masser:z(`masser`,R.masser),secunda:z(`secunda`,R.secunda),cloudCover:S.cover,cloudSoft:S.soft,cloudLit:I,cloudShade:L,wind:S.wind,seconds:s,drift:c?[x(c[0]),x(c[1])]:[S.wind[0]*s,S.wind[1]*s],night:a(e),minuteOfDay:e,minutes:r,daylight:C,clearColor:T,fillColor:w};return B.sunOcclusion=D(B),B}var W=`#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vNdc;
void main() { vNdc = aPos; gl_Position = vec4(aPos, 1.0, 1.0); }`,G=`#version 300 es
precision highp float;
in vec2 vNdc;
uniform float uYaw, uPitch, uTanHalfFov, uAspect;
uniform vec3 uZenith, uHorizon, uSunColor, uGlowColor, uCloudLit, uCloudShade, uFogColor;
uniform vec3 uSunDir;
uniform float uSunRadius, uSunVis, uGlowAmount, uStars;
uniform vec4 uMoonA, uMoonB;          // xyz direction, w radius
uniform vec3 uMoonAColor, uMoonBColor;
uniform float uMoonAVis, uMoonBVis;
uniform float uCloudCover, uCloudSoft;
uniform vec2 uDrift;   // WIND2: the integrated cloud offset (AUDIT 68 S16-sky-dead-uniforms: the time and wind pair it replaced, read by nothing, are gone)
uniform float uFogMix;
uniform vec3 uStarPole;
uniform float uStarAngle;
uniform float uDread;   // EVENT1: the live event's grade, 0 = none
uniform float uBrass;   // AUDIT SD III (V8): the brass air's, 0 = none

out vec4 outColor;
${s}
${c}
${e}

float hash21(vec2 p) { p = mod(p, 256.0); p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }   // CLK1 review: the lattice has a period
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i), b = hash21(i + vec2(1, 0)), c = hash21(i + vec2(0, 1)), d = hash21(i + vec2(1, 1));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = p * 2.0 + vec2(17.1, 9.7); a *= 0.5; }   // CLK1 review: exactly two - every octave shares the lattice's period
  return v;
}

// ES1c: ONE CLOUD DECK. The far deck is given a smaller, slower,
// thinner treatment; sunAz is how much this ray points at the sun,
// which is what lights the deck. Returns cover (x) and the noise the
// colour is chosen by (y).
vec2 deck(vec3 dir, float scale, vec2 drift, float cover, float soft, float bias) {
  // EE2 F1: THE DECK STOPPED AT THE HORIZON. This projection runs away
  // as the ray flattens - at the horizon the lookup reaches the tens of
  // thousands, a float32 loses its fraction, and the noise returns a
  // CONSTANT, so the last band of sky carried no cloud whatever the
  // cover said. It is the largest part of the sky and the part a
  // player looks at most. Capped, the coordinates stay in a range the
  // noise can resolve and the deck runs to the horizon.
  vec2 p = dir.xz * min(1.0 / (dir.y + 0.18), 9.0) * scale + drift;   // WIND2: an integrated offset, not wind * time
  float n = fbm(p) + bias;
  float cov = smoothstep(1.0 - cover, 1.0 - cover + soft, n);
  return vec2(cov, n);
}

vec3 moon(vec3 dir, vec4 m, vec3 col, float vis) {
  if (vis <= 0.0) return vec3(0.0);
  vec3 md = m.xyz; float r = m.w;
  float cosA = dot(dir, md);
  if (cosA < cos(r * 1.6)) return vec3(0.0);
  vec3 up = abs(md.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 ex = normalize(cross(up, md)); vec3 ey = cross(md, ex);
  vec2 uv = vec2(dot(dir, ex), dot(dir, ey)) / r;
  float rr = dot(uv, uv);
  float disc = 1.0 - smoothstep(0.88, 1.06, rr);
  // The sphere's normal at this point of the disc, facing the viewer.
  vec3 n = normalize(ex * uv.x + ey * uv.y - md * sqrt(max(0.0, 1.0 - min(rr, 1.0))));
  float lit = smoothstep(-0.06, 0.16, dot(n, uSunDir));
  float limb = 0.85 + 0.15 * (1.0 - rr);
  return col * (0.05 + 0.95 * lit) * limb * disc * vis;
}

float stars(vec3 dir, float amount) {
  if (amount <= 0.0 || dir.y < 0.0) return 0.0;
  float s = 0.0;
  // ES1c: THE FIELD WHEELS. The stars were fixed in world space, so
  // midnight's sky was dusk's sky exactly - the one thing about a night
  // sky everybody has seen is that it turns. It turns about a POLE
  // (uStarPole: north, tilted off the zenith), by uStarAngle, which the
  // clock advances a full turn a day, so the field rises in the east
  // and sets in the west like everything else.
  vec3 axis = normalize(uStarPole);
  float ca = cos(uStarAngle), sa = sin(uStarAngle);
  vec3 d = dir * ca + cross(axis, dir) * sa + axis * dot(axis, dir) * (1.0 - ca);   // Rodrigues
  // ES1f: the field is cast on the CUBE too. On a lat-long grid the
  // cells converged at the pole - a pinwheel of stars - and the density
  // piled up there, which is exactly wrong: a star field is even.
  for (int layer = 0; layer < 2; layer++) {
    // The cube covers the sphere with 6n^2 cells where the lat-long grid
    // used ~2*pi^2*scale^2, so the same star density wants a bigger n:
    // 6n^2 = 2*pi^2*70^2 gives n ~ 127, and the second layer follows.
    float scale = layer == 0 ? 127.0 : 236.0;

    // EE2 F2: THE STARS WERE RULED INTO ROWS. The snap used to return the
    // cell's INTEGER id, and fract() of an integer is a CONSTANT - so
    // every star sat at the same offset inside its cell, and a field of
    // stars all at one sub-cell position is a grid of lines. The cell
    // and the position must be the floor and the fract OF ONE NUMBER:
    // the face is chosen once, its equi-angular coordinate computed
    // once, and there is nothing left to disagree about.
    vec3 ad2 = abs(d);
    float md2 = max(ad2.x, max(ad2.y, ad2.z));
    vec2 raw2; float face2;
    if (ad2.x >= md2) { raw2 = d.zy / ad2.x; face2 = d.x > 0.0 ? 0.0 : 1.0; }
    else if (ad2.y >= md2) { raw2 = d.xz / ad2.y; face2 = d.y > 0.0 ? 2.0 : 3.0; }
    else { raw2 = d.xy / ad2.z; face2 = d.z > 0.0 ? 4.0 : 5.0; }
    vec2 g = atan(raw2) * 1.27323954 * scale + vec2(face2 * 977.0 + float(layer) * 31.7);
    vec2 cell = floor(g), f = fract(g);
    float h = hash21(cell + 7.3 * float(layer));
    float thresh = layer == 0 ? 0.955 : 0.985;
    if (h > thresh) {
      vec2 star = vec2(hash21(cell + 1.1), hash21(cell + 2.2)) * 0.7 + 0.15;
      float d = length(f - star);
      float b = 0.35 + 0.65 * (h - thresh) / (1.0 - thresh);
      s += b * (layer == 0 ? 1.4 : 0.8) * exp(-d * d * 60.0);
    }
  }
  return s * amount * smoothstep(0.0, 0.08, dir.y);   // the fade is on the REAL elevation: a star sets where the horizon is
}

void main() {
  vec3 ray = normalize(vec3(vNdc.x * uTanHalfFov * uAspect, vNdc.y * uTanHalfFov, 1.0));
  float cp = cos(uPitch), sp = sin(uPitch);
  vec3 r1 = vec3(ray.x, ray.y * cp + ray.z * sp, -ray.y * sp + ray.z * cp);
  float cy = cos(uYaw), sy = sin(uYaw);
  vec3 dir = normalize(vec3(r1.x * cy + r1.z * sy, r1.y, -r1.x * sy + r1.z * cy));


  // The dome: horizon to zenith.
  float e = clamp(dir.y, 0.0, 1.0);
  vec3 color = mix(uHorizon, uZenith, pow(e, 0.55));
  // BELOW THE HORIZON the terrain is what a player sees, but the sky is
  // drawn first and shows wherever the ground does not reach - and a
  // flat slab of the horizon colour with the full dawn glow on it read
  // as a bright BAND with a hard seam at the horizon (the first
  // render's one fault). So the dome keeps going down: the horizon
  // colour darkens toward the nadir, and the glow falls off below the
  // horizon as fast as it does above it, so the horizon is a line
  // rather than an edge.
  float below = clamp(-dir.y, 0.0, 1.0);
  color = mix(color, uHorizon * 0.55, pow(below, 0.7));

  // The glow on the sun's side of the horizon (dawn, dusk).
  vec2 dh = normalize(dir.xz + vec2(1e-5, 0.0));
  vec2 sh = normalize(uSunDir.xz + vec2(1e-5, 0.0));
  float az = max(dot(dh, sh), 0.0);
  color += uGlowColor * pow(az, 2.5) * exp(-abs(dir.y) * 9.0) * uGlowAmount;

  // Stars, then the moons, under the clouds.
  color += vec3(0.95, 0.97, 1.0) * stars(dir, uStars);
  color += moon(dir, uMoonA, uMoonAColor, uMoonAVis);
  color += moon(dir, uMoonB, uMoonBColor, uMoonBVis);

  // The sun: a disc and a halo.
  float cosSun = dot(dir, uSunDir);
  float disc = smoothstep(cos(uSunRadius), cos(uSunRadius * 0.6), cosSun) * uSunVis;
  float halo = (pow(max(cosSun, 0.0), 40.0) * 0.55 + pow(max(cosSun, 0.0), 8.0) * 0.10) * uSunVis;

  // ES1c: TWO DECKS, LIT BY THE SUN. One fbm sheet coloured by its own
  // noise was a smear: it had no depth (nothing moved against anything)
  // and no idea where the sun was, so a bank never had a bright rim and
  // never had a dark belly. Now a HIGH deck - small, slow, thin - sits
  // behind a LOW one - large, faster, thicker - and both are lit by
  // sunAz, how far this ray is from the sun: toward the sun a bank is
  // rimmed (the light coming through its edge), away from it the thick
  // parts go to the shade colour. The lighting fades out at night with
  // the palette's own sun colour, which is black below the horizon.
  float cloud = 0.0;
  // PERF-EXT30 (2026-09-25; "fps issues in the exterior but fine in the
  // interior", "me too my friend.. don't know why. I got a RX6600"): NO
  // COVER, NO DECKS. VC3 hands the dome a cover of 0 whenever the
  // volumetric clouds draw over it, and with cover 0 each deck is
  // smoothstep(1, 1 + soft, fbm) - but fbm never reaches 1 (five octaves
  // of a hash in [0, 1), weighted 1/2 down to 1/32, sum under 0.96875),
  // and soft is never 0 (0.18 at its least), so both decks answer 0,
  // cloud is 0 and the colour below is mixed by nothing. Every pixel
  // above the horizon still ran both: forty hashes, ten noise blends and
  // the rim's pows. The gate skips exactly that, so the picture is the
  // same to the byte; a real cover takes the path it always took.
  if (dir.y > 0.0 && uCloudCover > 0.0) {
    float near = 1.0 - smoothstep(0.0, 0.28, dir.y);   // AUDIT SD III (V14): edges rising - reversed ones are undefined in GLSL
    vec2 hi = deck(dir, 0.95, uDrift * 0.55, uCloudCover * 0.75, uCloudSoft * 1.5, 0.0);
    vec2 lo = deck(dir, 1.9, uDrift, uCloudCover, uCloudSoft, 0.0);
    // The low deck covers the high one where it is; what is left of the
    // high deck shows through the gaps.
    float covHi = hi.x * (1.0 - lo.x) * 0.7;
    float cov = lo.x + covHi;
    // EE2 F4: the deck was thinned toward the horizon by multiplying
    // cover BY cover - at half cover a QUARTER of the cloud where the
    // sky is largest, so an overcast day kept a clear rim all round.
    // The haze stays (a deck does go pale with distance); the thinning
    // goes. sunOcclusion below mirrors this exactly, because that
    // function exists so the shadow on the ground and the dimming of
    // the disc cannot disagree.
    cloud = mix(cov, cov * mix(uCloudCover, 1.0, 0.75), near);
    float n = mix(hi.y, lo.y, lo.x);                       // the deck in front decides the colour
    float sunAz = max(dot(dir, uSunDir), 0.0);
    // The rim: strongest at the thin edges of a bank, and only near the sun.
    float edge = 1.0 - abs(n - (1.0 - uCloudCover)) * 3.0;
    float rim = clamp(edge, 0.0, 1.0) * pow(sunAz, 3.0);
    float thick = smoothstep(0.45, 0.95, n);
    vec3 cc = mix(uCloudShade, uCloudLit, thick * 0.75 + 0.25 * pow(sunAz, 1.5));
    cc += uSunColor * rim * 0.55 * uSunVis;                 // lit through the edge
    cc = mix(cc, cc * 0.86, (1.0 - pow(sunAz, 0.7)) * thick);   // the belly away from the sun
    cc = mix(cc, mix(uHorizon, cc, 0.55), near);            // into the haze at the horizon
    color = mix(color, cc, cloud);
  }
  color += uSunColor * disc * (1.0 - cloud) + uSunColor * halo * (1.0 - 0.7 * cloud);

  // ES1c: DITHER. A dome is one big smooth gradient and eight bits is
  // not enough for one: 46% of the rows in a noon frame came out
  // byte-identical to the row above, which is a visible stair. A
  // sub-bit of hash noise before the write breaks the stair and costs
  // two instructions; it is about one quantisation step, so it is never
  // itself visible. TRIANGULAR, not flat: two hashes summed give the
  // error a triangular distribution, which is the shape that fully
  // decorrelates it from the signal - a flat one left a third of the
  // rows still identical to the row above.
  vec3 out3 = mix(clamp(color, 0.0, 1.0), uFogColor, uFogMix);
  // The SMOOTH pass's dither. Interleaved gradient noise, not a hash:
  // the hash of ES1c measured well (46% of identical rows to 25%) but
  // it is STRUCTURED at integer coordinates - a visible weave under
  // magnification, which is the one thing a dither must not be. IGN is
  // the standard for exactly this and is three constants.
  float ign = fract(52.9829189 * fract(0.06711056 * gl_FragCoord.x + 0.00583715 * gl_FragCoord.y));
  out3 += (ign - 0.5) / 255.0;
  outColor = vec4(brassGrade(dreadGrade(out3, uDread), uBrass), 1.0);   // EVENT1; AUDIT SD III (V8): the brass air's after it
  outColor.rgb = hazeSky(outColor.rgb, dir);   // BANTHA1: the jungle's haze toward the horizon - AUDIT BANTHA1 HAZE-8: after the grades, its colour the frame's fog colour, graded once already (shared.js fogColorFor)
}`,K=Object.freeze([Object.freeze([W,G])]),q=class{constructor(e){this.gl=e;let n=t(e,W,G);this.program=n,this.u={};for(let t of`uYaw.uPitch.uTanHalfFov.uAspect.uZenith.uHorizon.uSunColor.uGlowColor.uCloudLit.uCloudShade.uFogColor.uSunDir.uSunRadius.uSunVis.uGlowAmount.uStars.uMoonA.uMoonB.uMoonAColor.uMoonBColor.uMoonAVis.uMoonBVis.uCloudCover.uCloudSoft.uDrift.uFogMix.uStarPole.uStarAngle.uDread.uBrass.uHazeSky`.split(`.`))this.u[t]=e.getUniformLocation(n,t);this.vao=e.createVertexArray(),e.bindVertexArray(this.vao);let r=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,r),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0),e.bindVertexArray(null),this.fogMix=0,this.dread=0,this.brass=0,this.hazeSky=new Float32Array(4),this.fogColor=new Float32Array([.5,.5,.5]),this.clearColor=new Float32Array([.66,.78,.92]),this.fillColor=new Float32Array([.17,.35,.72]),this.state=null,this.cloudsExternal=!1}setState(e){this.state=e,this.clearColor=new Float32Array(e.clearColor),this.fillColor=new Float32Array(e.fillColor),this.cloudShadow={cover:e.cloudCover??0,soft:Math.max(.001,e.cloudSoft??.25),wind:e.wind??[0,0],time:e.seconds??0,drift:e.drift??[0,0],amount:.62}}draw(e,t,n,r){let i=this.state;if(!i)return;let a=this.gl,o=this.u;a.useProgram(this.program),a.depthMask(!1),a.enable(a.DEPTH_TEST),a.depthFunc(a.LEQUAL),a.uniform1f(o.uYaw,e),a.uniform1f(o.uPitch,t),a.uniform1f(o.uTanHalfFov,Math.tan(n/2)),a.uniform1f(o.uAspect,r),a.uniform3fv(o.uZenith,i.zenith),a.uniform3fv(o.uHorizon,i.horizon),a.uniform3fv(o.uSunColor,i.sun),a.uniform3fv(o.uGlowColor,i.glow),a.uniform3fv(o.uCloudLit,i.cloudLit),a.uniform3fv(o.uCloudShade,i.cloudShade),a.uniform3fv(o.uFogColor,this.fogColor),a.uniform3fv(o.uSunDir,i.sunDir),a.uniform1f(o.uSunRadius,_),a.uniform1f(o.uSunVis,i.sunVis),a.uniform1f(o.uGlowAmount,i.glowAmount),a.uniform1f(o.uStars,i.stars),a.uniform4f(o.uMoonA,i.masser.dir[0],i.masser.dir[1],i.masser.dir[2],i.masser.radius),a.uniform4f(o.uMoonB,i.secunda.dir[0],i.secunda.dir[1],i.secunda.dir[2],i.secunda.radius),a.uniform3fv(o.uMoonAColor,i.masser.color),a.uniform3fv(o.uMoonBColor,i.secunda.color),a.uniform1f(o.uMoonAVis,i.masser.vis),a.uniform1f(o.uMoonBVis,i.secunda.vis),a.uniform1f(o.uCloudCover,this.cloudsExternal?0:i.cloudCover),a.uniform1f(o.uCloudSoft,i.cloudSoft),a.uniform2f(o.uDrift,i.drift?.[0]??i.wind[0]*i.seconds,i.drift?.[1]??i.wind[1]*i.seconds),a.uniform1f(o.uFogMix,this.fogMix),a.uniform3fv(o.uStarPole,i.starPole),a.uniform1f(o.uStarAngle,i.starAngle),a.uniform1f(o.uDread,this.dread),a.uniform1f(o.uBrass,this.brass),a.uniform4fv(o.uHazeSky,this.hazeSky),a.disable(a.CULL_FACE),a.bindVertexArray(this.vao),a.drawArrays(a.TRIANGLES,0,3),a.bindVertexArray(null),a.enable(a.CULL_FACE),a.depthFunc(a.LESS),a.depthMask(!0)}};export{B as a,z as c,U as d,j as f,F as i,L as l,R as m,K as n,p as o,H as p,q as r,V as s,O as t,k as u};