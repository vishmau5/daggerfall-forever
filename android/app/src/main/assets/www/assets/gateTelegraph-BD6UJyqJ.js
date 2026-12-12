import{t as e}from"./glProgram-BzEJvude.js";import{$ as t,A as n,E as r,F as i,It as a,N as o,P as s,_t as c,j as l,k as u,mt as d,nn as f,w as p,zt as m}from"./bossBody-DUC70R8y.js";import{t as h}from"./labGrass-DlXoDron.js";import{D as g}from"./gateBoss-CLbIeF-i.js";var _=Object.freeze({cone:0,disc:1,discs:2,lane:3,ring:4,all:5,spokes:6,mark:7,wedges:8}),v=o+.35,y=1.6,b=.85,x=.05,S=.5,C=.2,w=.05,T=.5,E=.1,D=Object.freeze([1,.36,.05]),O=Object.freeze([1,.24,.28]),k=Object.freeze([.72,.95,1]),A=Object.freeze({blow:0,ground:1,path:2}),ee=1.6,j=e=>Math.max(1,Math.min(ee,540/Math.max(1,e||540))),M=Object.freeze({weight:0,fire:1,frost:2,shock:3,poison:4,dagon:5}),te=3.5,ne=(e,t=l)=>a(e)?M.dagon:M[t.atk[e.key].el??`weight`]??M.weight,N=.35,P=Object.freeze([1,.8,.28]),F=Object.freeze([1,.9,.5]),re=Object.freeze({tether:`lane`,brand:`discs`,torment:`discs`,wheel:`spokes`,wedges:`wedges`}),I=e=>e&&a(e)?O:D,ie=Math.PI/180;function ae(e,t,i,a=l,o=null){let s=e?n[e.a]:null,c=s?p(e,t,i):null;if(!s||!c||s.shape===`gaze`)return null;let d=Math.max(s.active,1);if(c.since>=d+350)return null;let h=e.at-f(s,t),v=c.since>d?1-(c.since-d)/350:1,y=s.shape===`disc`?s.aim===`self`?_.disc:_.discs:_[re[s.shape]??s.shape],b=t=>o?.(t)??e.tg?.[t]??null,x=s.shape===`tether`,S=s.shape===`wheel`,C=s.shape===`wedges`,w=(x?b(0):null)??e.tg?.[0]??[e.x,e.z],T=s.aim===`players`?(e.tg??[]).slice(0,10).map((e,t)=>b(t)??e):s.aim===`point`?(e.tg??[]).slice(0,1):[],E=s.aim===`point`&&T.length||s.aim===`players`&&T.length?T[0]:[e.x,e.z],D=x&&Math.hypot(w[0]-e.x,w[1]-e.z)<=16,O=s.shape===`torment`;return{kind:y,origin:C?[E[0],E[1]]:[e.x,e.z],yaw:S?r(e,i):e.yw,r:s.shape===`spokes`||S?s.len:a.atk[s.key].r??0,halfArc:C?Math.PI/s.n:(s.arc??0)/2*ie,body:C?0:a.bossR,end:[w[0],w[1]],halfW:x?N:s.shape===`lane`?Math.max((s.width??0)/2,a.bossR):(s.width??0)/2,r0:s.r0??0,r1:s.r1??0,points:T.map(e=>[e[0],e[1]]),n:s.shape===`spokes`||S?Math.min(8,s.n):C?s.n/2:0,t:c.t,flash:+(c.since>=0&&!(S&&c.since<d)),alpha:Math.max(0,v),color:x?D?g(s,a):k:O?P:g(s,a),edge:O?F:I(s),runS:s===u.charge?d/1e3:0,pool:x?A.path:A.blow,court:s.shape===`all`?-1:m(E[0],E[1]),style:ne(s,a),since:Math.max(0,(i-h)/1e3),span:Math.max(.001,f(s,t)/1e3),after:c.since>=0&&!(S&&c.since<d)?(S?c.since-d:c.since)/1e3:-1}}function oe(e,t,n,r=o){return{kind:_.mark,origin:[e[0],e[1]],yaw:t,r:r+(v-o),halfArc:0,body:r,end:[e[0],e[1]],halfW:b,r0:0,r1:y,points:[],n:0,t:1,flash:0,alpha:1,color:n,edge:D,court:0,style:M.weight,since:0,span:1,after:-1,runS:0,pool:A.blow}}function se(e,t,n,r=M.fire){let i=new Map,a=[];for(let n of e??[]){if(!(t>=n.from&&t<n.until))continue;let e=m(n.x,n.z),r=`${e}:${n.r}`,o=i.get(r);(!o||o.pts.length>=10)&&(o={r:n.r,court:e,pts:[],alpha:0,from:n.from},i.set(r,o),a.push(o)),o.pts.push([n.x,n.z]),o.alpha=Math.max(o.alpha,Math.min(1,(t-n.from)/150,(n.until-t)/1e3)),o.from=Math.min(o.from,n.from)}return a.map(e=>({kind:_.discs,origin:[0,0],yaw:0,r:e.r,halfArc:0,body:o,end:[0,0],halfW:0,r0:0,r1:0,points:e.pts,n:0,t:1,flash:0,alpha:e.alpha,color:n,edge:D,court:e.court,style:r,since:Math.max(0,(t-e.from)/1e3),span:1,after:-1,runS:0,pool:A.ground}))}function L(e,t=null){let n=t??[0,0,0,0];switch(e?.kind){case _.cone:case _.disc:return R(n,e.origin[0],e.origin[1],e.origin[0],e.origin[1],e.r+(e.kind===_.disc&&e.pool===Q.ring?T:4));case _.mark:return R(n,e.origin[0],e.origin[1],e.origin[0],e.origin[1],z(e));case _.lane:return R(n,Math.min(e.origin[0],e.end[0]),Math.min(e.origin[1],e.end[1]),Math.max(e.origin[0],e.end[0]),Math.max(e.origin[1],e.end[1]),V(e)||e.halfW+4);case _.discs:{if(!e.points?.length)return null;let t=1/0,r=1/0,i=-1/0,a=-1/0;for(let n of e.points)t=Math.min(t,n[0]),r=Math.min(r,n[1]),i=Math.max(i,n[0]),a=Math.max(a,n[1]);return R(n,t,r,i,a,e.r+4)}default:return null}}function R(e,t,n,r,i,a){return e[0]=t-a,e[1]=n-a,e[2]=r+a,e[3]=i+a,e}var z=e=>Math.max(e.r+C,Math.hypot(e.r,e.halfW),e.r+e.r1)+w;function B(e,t=null){let n=V(e);if(!(n>0))return null;let r=e.end[0]-e.origin[0],i=e.end[1]-e.origin[1],a=Math.hypot(r,i),o=a>1e-6?r/a:0,s=a>1e-6?i/a:1;return t?(t.a[0]=e.origin[0]-o*n,t.a[1]=e.origin[1]-s*n,t.u[0]=o,t.u[1]=s,t.len=a+2*n,t.w=n,t):{a:[e.origin[0]-o*n,e.origin[1]-s*n],u:[o,s],len:a+2*n,w:n}}function V(e){return!e||e.kind!==_.lane?NaN:(e.pool===A.path||e.pool===Q.chain?e.halfW:e.pool===Q.pull?2*e.halfW+E:NaN)+w}var H=e=>e-2*Math.PI*Math.floor((e+Math.PI)/(2*Math.PI));function U(e,t,n,r,i,a,o=24){let s=e-i,c=t-a,l=s*n+c*r,u=s*s+c*c-o*o;return-l+Math.sqrt(Math.max(l*l-u,0))}function W(e,t,n,r,i,a){let o=Math.sin(n),s=Math.cos(n),c=Math.abs(e*s-t*o),l=e*o+t*s,u=Math.sin(i),d=Math.cos(i),f=Math.max(0,Math.min(r,c*u+l*d)),p=Math.max(Math.hypot(c,l)-r,Math.hypot(c-u*f,l-d*f)*Math.sign(d*c-u*l));return Math.abs(Math.min(p,Math.hypot(e,t)-a))}function G(e,t,n,r,i,a){let o=i-n,s=a-r,c=o*o+s*s,l=c>0?Math.max(0,Math.min(1,((e-n)*o+(t-r)*s)/c)):0;return[Math.hypot(e-(n+o*l),t-(r+s*l)),l]}function ce(e,t,n){let r=t-e.origin[0],i=n-e.origin[1],a=Math.hypot(r,i);switch(e.kind){case _.cone:{let t=Math.abs(H(Math.atan2(r,i)-e.yaw));return{inside:a<=e.r&&(a<=e.body||t<=e.halfArc),edge:W(r,i,e.yaw,e.r,e.halfArc,e.body),s:a/e.r}}case _.disc:return{inside:a<=e.r,edge:Math.abs(a-e.r),s:a/e.r};case _.discs:{let r=1/0;for(let i of e.points)r=Math.min(r,Math.hypot(t-i[0],n-i[1]));return{inside:r<=e.r,edge:Math.abs(r-e.r),s:r/e.r}}case _.lane:{let[r,i]=G(t,n,e.origin[0],e.origin[1],e.end[0],e.end[1]);return{inside:r<=e.halfW,edge:Math.abs(r-e.halfW),s:i}}case _.ring:{let t=s[e.court]??s[0],n=Math.max(a,1e-4),o=Math.min(e.r1,U(e.origin[0],e.origin[1],r/n,i/n,t[0],t[1]));return{inside:a>=e.r0&&a<=e.r1,edge:Math.min(Math.abs(a-e.r0),Math.abs(a-e.r1)),s:Math.max(0,Math.min(1,(a-e.r0)/Math.max(o-e.r0,.001)))}}case _.all:{let e=s[m(t,n)],r=Math.hypot(t-e[0],n-e[1]);return{inside:!0,edge:Math.abs(24-r),s:r/24}}case _.spokes:{let t=s[e.court]??s[0],n=1/0,a=0;for(let o=0;o<e.n;o++){let s=e.yaw+o*2*Math.PI/e.n,c=Math.sin(s),l=Math.cos(s),u=Math.max(0,Math.min(e.r,r*c+i*l)),d=Math.hypot(r-c*u,i-l*u);d<n&&(n=d,a=Math.max(0,Math.min(1,u/Math.min(e.r,U(e.origin[0],e.origin[1],c,l,t[0],t[1])))))}return{inside:n<=e.halfW,edge:Math.abs(n-e.halfW),s:a}}case _.wedges:{let t=2*Math.PI/Math.max(1,e.n),n=Math.atan2(r,i)-e.yaw,o=s[e.court]??s[0],c=Math.abs(n-t*Math.floor(n/t+.5))-e.halfArc,l=a*Math.sin(Math.min(Math.abs(c),Math.PI/2)),u=a<=e.r&&c<=0;return{inside:u,edge:u?Math.min(l,e.r-a):Math.max(c>0?l:0,a-e.r),s:a/Math.min(e.r,U(e.origin[0],e.origin[1],r/(a||1),i/(a||1),o[0],o[1]))}}case _.mark:{let t=Math.sin(e.yaw),n=Math.cos(e.yaw),o=r*t+i*n,s=r*n-i*t,c=(o-e.r)/e.r1,l=c>=0&&c<=1&&Math.abs(s)<=e.halfW*(1-c);return{inside:l||a<=e.r,edge:Math.abs(a-e.r),s:l?c:0,chevron:l}}default:return{inside:!1,edge:1/0,s:0}}}var K=`#version 300 es
precision highp float;
`,q=K+`layout(location = 0) in vec2 aCourt;   // WB13a: 0..1 over the shape's own bounds - or, on a walkway, along and across its strip
uniform mat4 uVP;
uniform vec3 uCentre;    // the first court's centre in the scene - the court frame's origin
uniform vec2 uLo;        // WB13a: the ground the quad covers, in the court frame (telegraphBounds within its court)
uniform vec2 uHi;
uniform float uLift;
uniform highp int uOnWalk;   // AUDIT WB9 (court F4): 1 - the quad is a laid walkway's strip (aCourt: 0..1 along it, -1..1 across); highp both stages (a uniform's precision must match)
uniform vec2 uWalkA;     // its start, in the court frame
uniform vec2 uWalkU;     // its direction
uniform float uWalkLen;  // as far as it is laid
uniform highp int uStrip;   // AOE-PERF: 1 - the quad is a path's own strip over its court (uWalkA, uWalkU, uWalkLen; uStripW across)
uniform float uStripW;
out vec2 vCourt;
out vec3 vWorld;
void main() {
  vCourt = uOnWalk == 1 ? uWalkA + uWalkU * (aCourt.x * uWalkLen) + vec2(uWalkU.y, -uWalkU.x) * (aCourt.y * ${c.toFixed(3)}) : uStrip == 1 ? uWalkA + uWalkU * (aCourt.x * uWalkLen) + vec2(uWalkU.y, -uWalkU.x) * (aCourt.y * uStripW) : mix(uLo, uHi, aCourt);
  vWorld = uCentre + vec3(vCourt.x, uLift, vCourt.y);
  gl_Position = uVP * vec4(vWorld, 1.0);
}`,le=(180/1e3).toFixed(3),ue=(70/1e3).toFixed(3),de=(120/1e3).toFixed(3),J=(90/1e3).toFixed(3),fe=(280/1e3).toFixed(3),Y=K+`in vec2 vCourt;
in vec3 vWorld;
uniform int uKind;       // 0 cone, 1 disc, 2 discs, 3 lane, 4 ring, 5 all, 6 spokes, 7 his mark, 8 the Unmaking's wedges (TELEGRAPH_KIND)
uniform vec2 uOrigin;    // where he stood
uniform float uYaw;      // his facing, atan2(dx, dz)
uniform float uR;
uniform float uHalfArc;
uniform float uBody;     // his body's radius - a cone always holds it
uniform vec2 uEnd;       // the lane's end
uniform float uHalfW;
uniform float uR0;
uniform float uR1;
uniform vec2 uPts[10];
uniform int uCount;
uniform float uT;        // the wind-up's share: the fill's reach
uniform float uFlash;    // the landing
uniform float uAlpha;
uniform vec3 uColor;     // what lands - the fill and its grain (his element's colour)
uniform vec3 uEdgeCol;   // WB13a: the line - the danger edge, Dagon's crimson for his own (TELEGRAPH_EDGE)
uniform vec2 uCourt;     // WB9b: the court it lies over
uniform float uFloorR;
uniform highp int uOnWalk;   // AUDIT WB9 (court F4): drawn over a laid walkway's strip - the ground past the rim a blow still reaches
uniform vec2 uWalkC0;    // the courts it joins - their discs are their own passes'
uniform vec2 uWalkC1;
uniform int uStyle;      // WB9e: 0 his weight, 1 fire, 2 frost, 3 shock, 4 venom, 5 Dagon's (TELEGRAPH_STYLE)
uniform float uSince;    // WB9e: seconds since the word - its own clock (never a wrapped one)
uniform float uSpan;     // WB9e: the wind-up, seconds
uniform float uAfter;    // WB9e: seconds since the landing, < 0 before it
uniform int uPool;       // WB13a: 0 a blow to come, 1 burning ground (WB9d), 2 a path or a tether (TELEGRAPH_POOL)
uniform float uRunS;     // WB13a: the charge's run end to end, seconds - its landing follows his head
uniform float uLineW;    // WB13a: the line's width, times (a short screen's wider - telegraphLineW)
uniform int uFogMode;
uniform float uFogDensity;
uniform vec2 uFogRange;
uniform vec3 uCamPos;
out vec4 o;
${h}
const float PI = 3.141592653589793;
float wrapAngle(float a) { return a - 2.0 * PI * floor((a + PI) / (2.0 * PI)); }
// WB13a: how far from o along dir the floor's rim stands (radius R about c) - the far edge a fighter can see
float rimDist(vec2 o, vec2 dir, vec2 c, float R) { vec2 oc = o - c; float b = dot(oc, dir); float q = dot(oc, oc) - R * R; return -b + sqrt(max(b * b - q, 0.0)); }
// WB9e: the grain's noise - a hashed value lattice, smooth between
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x), mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x), u.y);
}
// the grain of what lands, 0..1 over the fill (its own clock, uSince)
float grain(vec2 p, float t) {
  if (uStyle == 1) return vnoise(p * 0.7 + vec2(0.0, -t * 1.6)) * 0.6 + vnoise(p * 1.9 + vec2(t * 0.7, -t * 2.3)) * 0.4;   // fire: flicker rising
  if (uStyle == 2) { vec2 q = p * 0.9; float a = abs(fract(q.x + 0.5 * q.y) - 0.5) + abs(fract(q.y * 1.15) - 0.5); return 1.0 - smoothstep(0.0, 0.18, abs(a - 0.5)); }   // frost: facets
  if (uStyle == 3) { float n = vnoise(p * 1.3 + vec2(floor(t * 4.0) * 3.1)); return 1.0 - smoothstep(0.0, 0.07, abs(n - 0.5)); }   // storm: crackle, jumping four times a second (WB13a: twelve flashed)
  if (uStyle == 4) { vec2 cell = floor(p * 0.8), f = fract(p * 0.8) - 0.5; float r = 0.18 + 0.2 * hash2(cell); float ph = fract(t * (0.4 + hash2(cell + 7.0)) + hash2(cell + 3.0)); return (1.0 - smoothstep(r * ph - 0.04, r * ph, length(f))) * (1.0 - ph); }   // venom: bubbles swelling and bursting
  if (uStyle == 5) { vec2 d = p - uOrigin; float a = atan(d.x, d.y), r = length(d); return vnoise(vec2(a * 3.0 + r * 0.25 - t * 0.9, r * 0.35 - t * 0.5)); }   // Dagon's: a slow vortex
  return 1.0 - smoothstep(0.0, 0.05, abs(vnoise(p * 0.55) - 0.5));   // his weight: the floor's cracks, still
}
void main() {
  float c = length(vCourt - uCourt);
  // the court's own disc - a laid walkway's strip is its own (cut after the derivatives below: never before them)
  bool clipOut = uOnWalk == 0 ? c > uFloorR : (length(vCourt - uWalkC0) <= uFloorR || length(vCourt - uWalkC1) <= uFloorR);
  vec2 rel = vCourt - uOrigin;
  float d = length(rel);
  bool inside = false;
  float edge = 1e3;
  float s = 0.0;
  float course = 0.0;   // burning ground's rim, where along it a point stands (0..1) - its dashes
  if (uKind == 0) {
    float ang = abs(wrapAngle(atan(rel.x, rel.y) - uYaw));
    inside = d <= uR && (d <= uBody || ang <= uHalfArc);
    // WB13a: one continuous edge - the sector's, folded about his facing, joined with his body's disc (it jumped)
    vec2 fd = vec2(sin(uYaw), cos(uYaw));
    vec2 q = vec2(abs(rel.x * fd.y - rel.y * fd.x), dot(rel, fd));
    vec2 cs = vec2(sin(uHalfArc), cos(uHalfArc));
    float sector = max(length(q) - uR, length(q - cs * clamp(dot(q, cs), 0.0, uR)) * sign(cs.y * q.x - cs.x * q.y));
    edge = abs(min(sector, d - uBody));
    s = d / uR;
  } else if (uKind == 1) {
    inside = d <= uR; edge = abs(d - uR); s = d / uR;
  } else if (uKind == 2) {
    float m = 1e3; vec2 near = uOrigin;
    for (int i = 0; i < 10; i++) { if (i >= uCount) break; float di = length(vCourt - uPts[i]); if (di < m) { m = di; near = uPts[i]; } }
    inside = m <= uR; edge = abs(m - uR); s = m / uR;
    vec2 q = vCourt - near; course = (atan(q.x, q.y) + PI) / (2.0 * PI);
  } else if (uKind == 3) {
    vec2 v = uEnd - uOrigin;
    float l2 = dot(v, v);
    float h = l2 > 0.0 ? clamp(dot(rel, v) / l2, 0.0, 1.0) : 0.0;
    float ld = length(vCourt - (uOrigin + v * h));
    inside = ld <= uHalfW; edge = abs(ld - uHalfW); s = h;
  } else if (uKind == 4) {
    inside = d >= uR0 && d <= uR1; edge = min(abs(d - uR0), abs(d - uR1));
    float far = min(uR1, rimDist(uOrigin, rel / max(d, 1e-4), uCourt, uFloorR));   // WB13a: the fill meets the rim it is seen at
    s = clamp((d - uR0) / max(far - uR0, 1e-3), 0.0, 1.0);
  } else if (uKind == 6) {
    // WBX5: the spokes - the nearest of uCount lanes from him, the first along his facing, uR long
    float best = 1e3, bh = 0.0;
    for (int i = 0; i < 8; i++) {
      if (i >= uCount) break;
      float a = uYaw + float(i) * 6.283185307179586 / float(uCount);
      vec2 dir = vec2(sin(a), cos(a));
      float h = clamp(dot(rel, dir), 0.0, uR);
      float ld = length(rel - dir * h);
      if (ld < best) { best = ld; bh = clamp(h / min(uR, rimDist(uOrigin, dir, uCourt, uFloorR)), 0.0, 1.0); }   // WB13a: to the rim
    }
    inside = best <= uHalfW; edge = abs(best - uHalfW); s = bh;
  } else if (uKind == 8) {
    // WB14a: the Unmaking - uCount lit wedges about the court's heart, the first centred on uYaw, uHalfArc each side, uR out
    float per = 6.283185307179586 / float(max(uCount, 1));
    float a = atan(rel.x, rel.y) - uYaw;
    float off = abs(a - per * floor(a / per + 0.5)) - uHalfArc;
    float across = d * sin(min(abs(off), 1.5707963));
    inside = d <= uR && off <= 0.0;
    edge = inside ? min(across, uR - d) : max(off > 0.0 ? across : 0.0, d - uR);
    s = d / min(uR, rimDist(uOrigin, rel / max(d, 1e-4), uCourt, uFloorR));   // AUDIT WB14 (SCREEN-13): to the rim it is seen at
  } else if (uKind == 7) {
    // WBX4: his mark - a ring about his feet (uR), a faint floor inside it, and a chevron before it where he faces (uR1
    // long, uHalfW wide at the ring), steady: it is where he is, not what he does. WB13a: dashed and dim - it was the
    // brightest thing on the floor, and inside a shape about him it read as a safe heart
    vec2 fdir = vec2(sin(uYaw), cos(uYaw));
    float along = dot(rel, fdir), side = rel.x * fdir.y - rel.y * fdir.x;
    float k = (along - uR) / uR1;
    float chev = (k >= 0.0 && k <= 1.0 && abs(side) <= uHalfW * (1.0 - k)) ? 1.0 : 0.0;
    float ring = 1.0 - smoothstep(0.04, ${C.toFixed(1)}, abs(d - uR));
    float dash = step(0.4, fract((atan(rel.x, rel.y) + PI) / (2.0 * PI) * 10.0));
    float floorIn = d <= uR ? 1.0 : 0.0;
    float mark = 0.4 * ring * dash + 0.65 * chev * (0.7 + 0.3 * (1.0 - k)) + 0.04 * floorIn;
    if (mark < 0.001 || clipOut) discard;
    o = vec4(uColor * mark * uAlpha * fogFactorAt(vWorld), 0.0);
    return;
  } else {
    inside = true; edge = abs(uFloorR - c); s = c / uFloorR;
  }
  float fin = inside ? 1.0 : 0.0;
  // WB13a: THE LINE - two pixels wide wherever it is seen (its width read off the edge's own derivative, uLineW wider on
  // a short screen), never thinner than a few centimetres near; a dark keyline just outside it, a soft glow past that
  float aa = max(fwidth(edge), 1e-4) * uLineW;
  float foot = max(length(fwidth(vCourt)), 1e-4);
  float fs = max(fwidth(s), 1e-4);
  if (clipOut) discard;
  float now = uPool == 0 ? smoothstep(uSpan - ${le}, uSpan, uSince) * (1.0 - uFlash) : 0.0;
  float wid = 1.0 + 0.6 * now;
  float core = max(1.0 - smoothstep(aa * wid, 2.2 * aa * wid, edge), 1.0 - smoothstep(0.05, 0.08, edge));
  float glow = (1.0 - fin) * exp(-edge / (4.0 * aa + 0.12));
  float keyl = (1.0 - fin) * (1.0 - core) * (1.0 - smoothstep(2.2 * aa, 7.0 * aa, edge));
  if (fin + core + glow + keyl < 0.002 && uAfter < 0.0) discard;
  float g = grain(vCourt, uSince) * (1.0 - smoothstep(0.08, 0.25, foot));   // WB13a: the grain gone where a pixel outgrows it (it shimmered)
  float f = uAlpha * fogFactorAt(vWorld);
  if (uPool == 1) {
    // WB13a: BURNING GROUND IS TERRAIN - the floor darkened under it, its element greyed and dim, a slow seethe, a broken
    // rim, no glow: a place to keep out of, never a blow still to come (it outshone them)
    float seethe = 0.85 + 0.15 * sin(uSince * 6.283185307179586 * 0.6);
    float dash = step(0.45, fract(course * 16.0));
    vec3 tint = mix(uColor, vec3(dot(uColor, vec3(0.3, 0.5, 0.2))), 0.35);
    vec3 lit = tint * (fin * (0.10 + 0.20 * g) * seethe + 0.32 * core * dash);
    o = vec4(lit * f, fin * 0.45 * f);
    return;
  }
  if (uPool == 2) {
    // WB13a: A PATH OR A TETHER - dashes flowing along it to him (an Atronach's march, a Ward-Bearer's hold), never fire
    float flow = step(0.5, fract(s * length(uEnd - uOrigin) / 1.5 - uSince * 1.25));
    o = vec4(uColor * fin * (0.1 + 0.9 * flow) * f, 0.0);
    return;
  }
  // THE FILL - eased in behind the line, dim at the word and deep at the landing, a soft lip on its front, the grain of
  // what lands through it; the inside comes up over 120 ms while the line stands whole from the first frame, popping
  float filled = fin * (1.0 - smoothstep(uT - fs, uT + fs, s));
  float lip = filled * exp(-(uT - s) * (uT - s) * 144.0) * (1.0 - step(0.999, uT));   // AUDIT SD II: squared - GLSL leaves pow of a negative undefined (NaN on D3D)
  float T2 = uT * uT;
  float pop = 1.0 + 0.8 * exp(-uSince / ${ue});
  float inFade = smoothstep(0.0, ${de}, uSince);
  float inner = (fin * 0.10 + filled * (0.20 + 0.55 * T2) + lip * 0.35 + fin * (0.05 + 0.07 * uT) * g) * inFade;
  // THE THROB, on the line alone, quickening to three beats a second at the landing (TELEGRAPH_THROB_MAX_HZ)
  float hz = 1.5 + 0.5 * T2;
  float throb = 0.85 + 0.15 * cos(6.283185307179586 * hz * uSince);
  float safe = (uKind == 4 && d < uR0 + 0.5 * (uR1 - uR0)) ? 1.0 : 0.0;   // the Nova's heart - its edge cool, never a blow's
  vec3 edgeCol = mix(uEdgeCol, vec3(1.0, 0.95, 0.85), 0.45 * now);
  vec3 lineCol = mix(edgeCol, ${(e=>`vec3(${e.map(e=>e.toFixed(3)).join(`, `)})`)(k)}, safe);
  float line = (core * (0.95 * throb * pop + 0.65 * now) + glow * 0.22) * (1.0 - 0.3 * safe);
  vec3 rgb = uColor * inner + lineCol * line;
  float a = fin * (0.22 + 0.18 * filled) * inFade + keyl * 0.55;
  if (uAfter >= 0.0) {
    // THE LANDING - white-hot at once, decaying into a dark scorch; the charge's lit ahead of his head and spent behind it
    float k = exp(-uAfter / ${J});
    if (uKind == 3 && uRunS > 0.0) { float passed = uAfter - s * uRunS; k = passed >= 0.0 ? exp(-passed / ${J}) : 0.75; }
    vec3 hot = mix(uColor, vec3(1.0, 0.96, 0.88), 0.6);
    rgb = hot * fin * (0.22 + 1.25 * k) + edgeCol * core * (0.35 + 0.8 * k);
    a = fin * (0.6 - 0.3 * k);
    // the shockwave out past its edge, sized to its shape - never into a safe heart, never from the whole floor's
    float size = (uKind == 3 || uKind == 6) ? 2.0 * uHalfW : uKind == 4 ? 4.0 : uR;
    float rw = min(uAfter * 22.0, clamp(0.5 * size, 1.0, ${te.toFixed(1)}));
    float wave = (1.0 - fin) * (1.0 - safe) * exp(-(edge - rw) * (edge - rw) * 4.0) * clamp(1.0 - uAfter / ${fe}, 0.0, 1.0);   // squared, as the lip
    if (uKind != 5) rgb += hot * wave * 0.9;
  }
  o = vec4(rgb * f, clamp(a, 0.0, 1.0) * f);
}`;function pe(e,t,n){for(let r=0;r<4;r++)for(let i=0;i<4;i++)e[r*4+i]=t[i]*n[r*4]+t[4+i]*n[r*4+1]+t[8+i]*n[r*4+2]+t[12+i]*n[r*4+3];return e}var X=Object.freeze([0,-1,0,1,1,1,0,-1,1,1,1,-1]);function me(){return new Float32Array([0,0,0,1,1,1,0,0,1,1,1,0])}function he(e,t,n=s,r=24){let i=n[t],a=r+S;if(!i)return null;let o=L(e),c=Math.max(i[0]-a,o?o[0]:-1/0),l=Math.max(i[1]-a,o?o[1]:-1/0),u=Math.min(i[0]+a,o?o[2]:1/0),d=Math.min(i[1]+a,o?o[3]:1/0);return u>c&&d>l?[c,l,u,d]:null}var Z=new Float32Array([0,1]);function ge(e){let t=(e,t,n)=>{if(!e.includes(t))throw Error(`spireTelegraphFs: the gate's shader lost ${t}`);return e.replace(t,n)},n=t(e,`uniform vec3 uCamPos;
`,`uniform vec3 uCamPos;
uniform vec3 uFogFloor;   // EG-G2: floor, within, ease (m)
uniform float uFillK;     // EG-G2: the fill's opacity
uniform int uLook;        // EG-G2: 1 the double keyline, 2 the hatch
`);return n=t(n,`  float f = uAlpha * fogFactorAt(vWorld);
`,`  float kept = uFogFloor.x * (1.0 - smoothstep(uFogFloor.y, uFogFloor.y + uFogFloor.z, distance(vWorld, uCamPos)));
  float f = uAlpha * max(fogFactorAt(vWorld), kept);
  float keyl2 = (uLook & 1) != 0 ? (1.0 - fin) * (1.0 - smoothstep(9.0 * aa, 13.0 * aa, edge)) * smoothstep(7.0 * aa, 9.0 * aa, edge) : 0.0;
  float hatch = (uLook & 2) != 0 ? 0.55 + 0.45 * step(0.5, fract((vCourt.x + vCourt.y) * 1.1785)) : 1.0;
`),n=t(n,`  // THE FILL - eased in behind the line`,`  if (uPool == 3) {
    // EG-G2 (section 25.5): A HAVEN - gold and lit, its line bright, a dark keyline outside it, chevrons flowing in to its heart
    float a8 = atan(rel.x, rel.y) / 6.283185307179586 * 8.0;
    float chev = step(0.5, fract(s * 3.0 - abs(fract(a8) - 0.5) * 1.4 + uSince * 0.8));
    vec3 lit = uColor * (fin * (0.14 + 0.16 * chev) + core * 0.9 + glow * 0.15);
    o = vec4(lit * f, (fin * 0.1 + keyl * 0.85) * f);
    return;
  }
  // THE FILL - eased in behind the line`),n=t(n,`  float inner = (fin * 0.10 + filled * (0.20 + 0.55 * T2) + lip * 0.35 + fin * (0.05 + 0.07 * uT) * g) * inFade;
`,`  float inner = (fin * 0.10 + filled * (0.20 + 0.55 * T2) + lip * 0.35 + fin * (0.05 + 0.07 * uT) * g) * inFade * uFillK * hatch;
`),n=t(n,`  float a = fin * (0.22 + 0.18 * filled) * inFade + keyl * 0.55;
`,`  float a = fin * (0.22 + 0.18 * filled) * inFade * uFillK + keyl * 0.55 + keyl2 * 0.75;
`),n=t(n,`  o = vec4(rgb * f, clamp(a, 0.0, 1.0) * f);
}`,`  if ((uLook & 4) != 0) { float dsh = step(0.5, fract((vCourt.x - vCourt.y) * 2.5)); rgb *= dsh; a *= dsh; }   // EG-ZD: a feint cut - dashed as it fades
  o = vec4(rgb * f, clamp(a, 0.0, 1.0) * f);
}`),n=t(n,`  if (uPool == 1) {
`,_e+`  if (uPool == 1) {
`),n}var Q=Object.freeze({haven:3,pool:4,pull:5,chain:6,ring:7,dark:8}),_e=`  if (uPool == 4) {
    // EG-ZG (section 25.2): A SPIRE POOL - the band's ramp darkened, the floor darkened under it, a dashed danger rim
    float run = uKind == 2 ? course : uKind == 3 ? s * length(uEnd - uOrigin) / 7.0 : (atan(rel.x, rel.y) + PI) / (2.0 * PI);
    float pdash = step(0.5, fract(run * 14.0));
    vec3 plit = uColor * fin * (0.3 + 0.3 * g) + uEdgeCol * core * pdash * 0.9;
    o = vec4(plit * f, (fin * 0.5 + keyl * 0.45 * pdash) * f);
    return;
  }
  if (uPool == 5 || uPool == 6) {
    // EG-ZG (section 25.5): A TETHER - along it (u, m) and off its line (ld, m)
    float tl = length(uEnd - uOrigin);
    float ld = fin > 0.5 ? uHalfW - edge : uHalfW + edge;
    if (uPool == 5) {
      // PULL-APART: the line its pair's length, chevrons pointing out from the middle, a tick at the break
      float u = abs(s - 0.5) * tl;
      float onLine = (u <= uR ? 1.0 : 0.0) * fin;
      float chev = step(0.5, fract((u + 1.6 * ld) / 1.2 - uSince * 1.2));
      float tick = (1.0 - smoothstep(0.06, 0.12, abs(u - uR1))) * (1.0 - smoothstep(2.0 * uHalfW, 2.0 * uHalfW + ${E.toFixed(2)}, ld));   // AUDIT EG V (L6-2): its reach, its strip's (telegraphStrip)
      o = vec4(uEdgeCol * (onLine * (0.3 + 0.7 * chev) + tick) * f, 0.0);
      return;
    }
    // STAY-CLOSE: chain links, every other turned; slack and dim, then taut and throbbing
    float cu = s * tl;
    float k = fract(cu / 0.7), odd = mod(floor(cu / 0.7), 2.0);
    vec2 q = vec2((k - 0.5) * 2.0, ld / max(uHalfW, 1e-3));
    float lring = odd < 0.5 ? abs(length(q) - 0.7) : abs(length(vec2(q.x, q.y * 2.6)) - 0.75);
    float link = (1.0 - smoothstep(0.12, 0.22, lring)) * (ld <= uHalfW ? 1.0 : 0.0);
    float throb = uT > 0.0 ? 0.75 + 0.25 * cos(6.283185307179586 * (1.5 + 1.5 * uT) * uSince) : 1.0;
    o = vec4(uEdgeCol * link * (0.35 + 0.65 * uT) * throb * f, 0.0);
    return;
  }
  if (uPool == 7) {
    // EG-ZG (section 25.4): A VESTIGE AURA - one thin blue ring at its holder's feet; AUDIT EG V (L6-2): its line cut at
    // TELEGRAPH_RING_REACH from its ring at any pixel's size - the ground its quad covers (telegraphBounds)
    o = vec4(uColor * core * (edge <= ${T.toFixed(2)} ? 1.0 : 0.0) * f, 0.0);
    return;
  }
  if (uPool == 8) {
    // EG-ZG (section 25.5): THE ECLIPSE'S DARK - the floor darkened over its last 2 s, every moon-shaft kept
    float m = 1e3;
    for (int i = 0; i < 10; i++) { if (i >= uCount) break; m = min(m, length(vCourt - uPts[i]) - uR); }
    o = vec4(0.0, 0.0, 0.0, uT * smoothstep(-0.3, 0.3, m) * f);
    return;
  }
`;function ve(e){let t=(e,t,n)=>{if(!e.includes(t))throw Error(`spireTelegraphVs: the gate's shader lost ${t}`);return e.replace(t,n)},n=t(e,`uniform float uLift;
`,`uniform float uLift;
uniform float uFloorY;      // EG-ZG: the floor's height (a shape's own surface's for a quad)
uniform highp int uOnFloor;   // EG-ZG: 1 - aCourt is a fight floor's clipped triangle, in the court frame
`);return n=t(n,`  vCourt = uOnWalk == 1 ?`,`  vCourt = uOnFloor == 1 ? aCourt : uOnWalk == 1 ?`),n=t(n,`vWorld = uCentre + vec3(vCourt.x, uLift, vCourt.y);`,`vWorld = uCentre + vec3(vCourt.x, uFloorY + uLift, vCourt.y);`),n}var ye=ve(q),be=ge(Y),$=e=>[e?[ye,be]:[q,Y]],xe=Object.freeze([0,0,1]),Se=class{constructor(t,{spire:n=!1,programs:r=null}={}){this.gl=t,this.spire=!!n;let[[i,a]]=r??$(this.spire),o=e(t,i,a);this.program=o,this.u={};for(let e of[`uVP`,`uCentre`,`uCourt`,`uLo`,`uHi`,`uLift`,`uKind`,`uOrigin`,`uYaw`,`uR`,`uHalfArc`,`uBody`,`uEnd`,`uHalfW`,`uR0`,`uR1`,`uPts`,`uCount`,`uT`,`uFlash`,`uAlpha`,`uColor`,`uEdgeCol`,`uFloorR`,`uStyle`,`uSince`,`uSpan`,`uAfter`,`uPool`,`uRunS`,`uLineW`,`uFogMode`,`uFogDensity`,`uFogRange`,`uCamPos`,`uOnWalk`,`uWalkA`,`uWalkU`,`uWalkLen`,`uWalkC0`,`uWalkC1`,`uStrip`,`uStripW`,...this.spire?[`uFogFloor`,`uFillK`,`uLook`,`uFloorY`,`uOnFloor`]:[]])this.u[e]=t.getUniformLocation(o,e);this.floorVao=null,this.floorVbo=null,this.floorCap=0,this.floorDraws=0,this.floorTris=0;let s=me();this.count=s.length/2;let c=t.createVertexArray();t.bindVertexArray(c),this.vbo=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.vbo),t.bufferData(t.ARRAY_BUFFER,s,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,8,0),t.bindVertexArray(null),this.vao=c;let l=t.createVertexArray();t.bindVertexArray(l),this.walkVbo=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.walkVbo),t.bufferData(t.ARRAY_BUFFER,new Float32Array(X),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,8,0),t.bindVertexArray(null),this.walkVao=l,this.walked=0,this._vp=new Float32Array(16),this._pts=new Float32Array(20),this.drawn=0}draw(e,n,r,a,o,c=null,l=i,u=null,f=null){let p=f?.courts??s,m=f?.r??24,h=f?f.ks??null:t.floors;if(this.drawn=0,this.walked=0,!e||!(e.alpha>.001)||!this.gl)return;let g=this.gl,v=this.u;if(pe(this._vp,n,r),g.useProgram(this.program),g.uniformMatrix4fv(v.uVP,!1,this._vp),g.uniform3f(v.uCentre,l[0],l[1],l[2]),g.uniform1i(v.uStyle,e.style??0),g.uniform1f(v.uSince,e.since??0),g.uniform1f(v.uSpan,e.span??1),g.uniform1f(v.uAfter,e.after??-1),g.uniform1i(v.uPool,e.pool===!0?A.ground:e.pool|0),g.uniform1f(v.uRunS,e.runS??0),g.uniform1f(v.uLineW,j(g.drawingBufferHeight)),g.uniform1f(v.uLift,x),g.uniform1i(v.uKind,e.kind),g.uniform2f(v.uOrigin,e.origin[0],e.origin[1]),g.uniform1f(v.uYaw,e.yaw),g.uniform1f(v.uR,e.r),g.uniform1f(v.uHalfArc,e.halfArc),g.uniform1f(v.uBody,e.body),g.uniform2f(v.uEnd,e.end[0],e.end[1]),g.uniform1f(v.uHalfW,e.halfW),g.uniform1f(v.uR0,e.r0),g.uniform1f(v.uR1,e.r1),this._pts.fill(0),e.points.forEach((e,t)=>{this._pts[t*2]=e[0],this._pts[t*2+1]=e[1]}),g.uniform2fv(v.uPts,this._pts),g.uniform1i(v.uCount,e.kind===_.spokes||e.kind===_.wedges?e.n??0:e.points.length),g.uniform1f(v.uT,e.t),g.uniform1f(v.uFlash,e.flash),g.uniform1f(v.uAlpha,Math.min(1,e.alpha)),g.uniform3fv(v.uColor,e.color),g.uniform3fv(v.uEdgeCol,e.edge??D),g.uniform1f(v.uFloorR,m),g.uniform1i(v.uFogMode,c?c.mode:0),g.uniform1f(v.uFogDensity,c?.density??0),g.uniform2fv(v.uFogRange,c?.range??Z),g.uniform3fv(v.uCamPos,c?.camPos??a??l),this.spire){let t=e.fogFloor??xe;g.uniform3f(v.uFogFloor,t[0],t[1],t[2]),g.uniform1f(v.uFillK,e.fillK??1),g.uniform1i(v.uLook,e.look??0)}g.bindVertexArray(this.vao),g.enable(g.BLEND),g.blendFuncSeparate(g.ONE,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE),g.depthMask(!1),g.disable(g.CULL_FACE),g.enable(g.POLYGON_OFFSET_FILL),g.polygonOffset(-2,-4);let y=Number.isInteger(e.court)&&e.court>=0,b=y&&p[e.court]?e.court:0,S=y?b+1:p.length;g.uniform1i(v.uOnWalk,0);let C=this.floorVao&&this.vao===this.floorVao?null:B(e);C&&(g.bindVertexArray(this.walkVao),g.uniform1i(v.uStrip,1),g.uniform1f(v.uStripW,C.w),g.uniform2f(v.uWalkA,C.a[0],C.a[1]),g.uniform2f(v.uWalkU,C.u[0],C.u[1]),g.uniform1f(v.uWalkLen,C.len));for(let t=b;t<S;t++){if(!y&&h&&!h.includes(t))continue;let n=he(e,t,p,m);n&&(g.uniform2f(v.uCourt,p[t][0],p[t][1]),g.uniform2f(v.uLo,n[0],n[1]),g.uniform2f(v.uHi,n[2],n[3]),g.drawArrays(g.TRIANGLES,0,C?X.length/2:this.count),this.drawn++)}if(C&&(g.uniform1i(v.uStrip,0),g.bindVertexArray(this.vao)),Array.isArray(u)&&e.kind!==_.mark){let e=!1;for(let t of d){let n=u[t.k];!(n>0)||y&&t.a!==b&&t.b!==b||(e||(e=!0,g.bindVertexArray(this.walkVao),g.uniform1i(v.uOnWalk,1),g.uniform2f(v.uCourt,s[b][0],s[b][1])),g.uniform2f(v.uWalkA,t.ax,t.az),g.uniform2f(v.uWalkU,t.ux,t.uz),g.uniform1f(v.uWalkLen,t.len*Math.min(1,n)),g.uniform2f(v.uWalkC0,s[t.a][0],s[t.a][1]),g.uniform2f(v.uWalkC1,s[t.b][0],s[t.b][1]),g.drawArrays(g.TRIANGLES,0,X.length/2),this.walked++)}e&&g.uniform1i(v.uOnWalk,0)}g.disable(g.POLYGON_OFFSET_FILL),g.polygonOffset(0,0),g.bindVertexArray(null),g.enable(g.CULL_FACE),g.depthMask(!0),g.disable(g.BLEND)}drawFloors(e,t,n,r,a,o=null,s=i){if(this.floorDraws=0,this.floorTris=0,!this.spire||!e?.draws?.length||!this.gl)return;let c=this.gl,l=this.u;e.n>0&&(this.floorVao||(this.floorVao=c.createVertexArray(),c.bindVertexArray(this.floorVao),this.floorVbo=c.createBuffer(),c.bindBuffer(c.ARRAY_BUFFER,this.floorVbo),c.enableVertexAttribArray(0),c.bindVertexArray(null)),c.bindBuffer(c.ARRAY_BUFFER,this.floorVbo),e.n>this.floorCap&&(this.floorCap=e.buf.length,c.bufferData(c.ARRAY_BUFFER,this.floorCap*4,c.DYNAMIC_DRAW)),c.bufferSubData(c.ARRAY_BUFFER,0,e.buf.subarray(0,e.n)));let u=this.vao,d=this.count;try{for(let i of e.draws)c.useProgram(this.program),i.f?(c.bindVertexArray(this.floorVao),c.bindBuffer(c.ARRAY_BUFFER,this.floorVbo),c.vertexAttribPointer(0,2,c.FLOAT,!1,8,i.first*8),c.bindVertexArray(null),c.uniform1i(l.uOnFloor,1),c.uniform1f(l.uFloorY,i.f.y),this.vao=this.floorVao,this.count=i.count,this.draw(i.sh,t,n,r,a,o,s,null,i.f.over),this.floorTris+=this.drawn):(c.uniform1i(l.uOnFloor,0),c.uniform1f(l.uFloorY,Number.isFinite(i.sh.y)?i.sh.y:0),this.vao=u,this.count=d,this.draw(i.sh,t,n,r,a,o,s,null,i.over??e.over??null)),this.floorDraws+=+(this.drawn>0)}finally{this.vao=u,this.count=d,c.useProgram(this.program),c.uniform1i(l.uOnFloor,0),c.uniform1f(l.uFloorY,0)}}destroy(){let e=this.gl;if(e){this.gl=null;for(let t of[this.vao,this.walkVao,this.floorVao])t&&e.deleteVertexArray(t);for(let t of[this.vbo,this.walkVbo,this.floorVbo])t&&e.deleteBuffer(t);this.program&&e.deleteProgram(this.program),this.vao=null,this.walkVao=null,this.floorVao=null,this.vbo=null,this.walkVbo=null,this.floorVbo=null,this.program=null,this.floorCap=0}}};export{ae as _,Y as a,Q as c,se as d,L as f,$ as g,j as h,k as i,M as l,ce as m,D as n,_ as o,I as p,O as r,A as s,Se as t,oe as u,B as v};