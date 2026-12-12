import"./modulepreload-polyfill-P2Xu9kJm.js";var e=document.getElementById(`c`),t=e.getContext(`webgl2`,{antialias:!0});t||(document.body.innerHTML=`<p style="padding:20px">WebGL2 is needed for this prototype.</p>`);var n=e=>document.getElementById(e),r={vao:null,count:0,verts:0},i=!1,a={density:12e5,height:54,wind:70,windDir:20,warmth:35,frontS:9,range:200,tile:2,sun:34,surface:`grass`,weather:`sunny`,retro:!1,grass:!0,newGround:!0};for(let e of[`density`,`height`,`wind`,`windDir`,`range`,`tile`,`sun`,`warmth`,`frontS`]){let t=n(e),r=n(`v${e}`),o=()=>{a[e]=+t.value,r.textContent=t.value,e===`density`&&i&&me()};t.addEventListener(`input`,o),o()}function o(e){a.surface=e,te(e),ne(),t.bindTexture(t.TEXTURE_2D,ae),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,x,x,0,t.RGBA,t.UNSIGNED_BYTE,S),t.generateMipmap(t.TEXTURE_2D),t.bindTexture(t.TEXTURE_2D,oe),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,x,x,0,t.RGBA,t.UNSIGNED_BYTE,C),t.generateMipmap(t.TEXTURE_2D),a.grass=e===`grass`,n(`surf`).value=e}addEventListener(`keydown`,e=>{(e.key===`g`||e.key===`G`)&&(a.grass=!a.grass),(e.key===`t`||e.key===`T`)&&(a.newGround=!a.newGround)});function s(e){let t=e>>>0,n=()=>(t=t*1664525+1013904223>>>0,t/4294967296),r=Array.from({length:256},(e,t)=>t);for(let e=255;e>0;e--){let t=n()*(e+1)|0;[r[e],r[t]]=[r[t],r[e]]}let i=new Uint8Array(512);for(let e=0;e<512;e++)i[e]=r[e&255];let a=e=>e*e*e*(e*(e*6-15)+10),o=(e,t,n)=>(e&4?-(e&1?t:n):e&1?t:n)+(e&8?-(e&2?n:t):e&2?n:t);return(e,t,n)=>{let r=e=>(e%n+n)%n,s=Math.floor(e),c=Math.floor(t),l=e-s,u=t-c,d=r(s)&255,f=r(c)&255,p=r(s+1)&255,m=r(c+1)&255,h=a(l),g=a(u),_=(e,t,n)=>e+(t-e)*n;return _(_(o(i[i[d]+f&255],l,u),o(i[i[p]+f&255],l-1,u),h),_(o(i[i[d]+m&255],l,u-1),o(i[i[p]+m&255],l-1,u-1),h),g)*.5+.5}}var c=s(20973),l=(e,t,n,r,i=.5)=>{let a=1,o=1,s=0,l=0;for(let u=0;u<r;u++)s+=a*c(e*o,t*o,n*o),l+=a,a*=i,o*=2;return s/l};function u(e,t,n,r){let i=(e,t)=>{let n=(e*374761393^t*668265263^r*2246822519)>>>0;return n=Math.imul(n^n>>>13,1274126177)>>>0,[(n&65535)/65536,(n>>>16&65535)/65536]},a=Math.floor(e),o=Math.floor(t),s=9,c=9;for(let r=-1;r<=1;r++)for(let l=-1;l<=1;l++){let u=a+l,d=o+r,f=e=>(e%n+n)%n,[p,m]=i(f(u),f(d)),h=Math.hypot(u+p-e,d+m-t);h<s?(c=s,s=h):h<c&&(c=h)}return{f1:s,f2:c}}var d=(e,t,n)=>Math.min(n,Math.max(t,e)),f=(e,t,n)=>e.map((e,r)=>e+(t[r]-e)*n),p=(e,t)=>e.map(e=>d(e*t,0,255));function m({cells:e=30,perCell:t=6,len:n=[.028,.075],wid:r=[.0026,.005]}){let i=(e,t,n)=>{let r=(e*374761393^t*668265263^n*2246822519)>>>0;return r=Math.imul(r^r>>>13,1274126177)>>>0,[(r&1023)/1024,(r>>>10&1023)/1024,(r>>>20&1023)/1024]},a=(e,t,n,r,i,a)=>{let o=i-n,s=a-r,c=d(((e-n)*o+(t-r)*s)/(o*o+s*s||1e-9),0,1);return{d:Math.hypot(e-(n+o*c),t-(r+s*c)),t:c}},o=(a,o,s)=>{let c=Math.floor(a*e),l=Math.floor(o*e);for(let a=-1;a<=1;a++)for(let o=-1;o<=1;o++){let u=c+o,d=l+a,f=(u%e+e)%e,p=(d%e+e)%e;for(let a=0;a<t;a++){let[t,o,c]=i(f,p,a),[l,m,h]=i(f+977,p+331,a),g=(u+t)/e,_=(d+o)/e,v=c*6.2832,y=n[0]+l*(n[1]-n[0]);s({rx:g,ry:_,tx:g+Math.cos(v)*y,ty:_+Math.sin(v)*y,w:r[0]+m*(r[1]-r[0]),hue:h,L:y})}}};return{at(e,t,n,r){let i=null;return o(e,t,o=>{if(o.hue>.62+n*.38-r*.8)return;let{d:s,t:c}=a(e,t,o.rx,o.ry,o.tx,o.ty);s<o.w*(1-c*.7)&&(!i||c>i.t)&&(i={t:c,shade:o.hue})}),i},shadow(e,t){let n=0;return o(e+.004,t+.006,r=>{let{d:i}=a(e+.004,t+.006,r.rx,r.ry,r.tx,r.ty);i<r.w*2.2&&(n=Math.max(n,1-i/(r.w*2.2)))}),n}}}var h=m({});function g(e,t){let n=e*8,r=t*8,i=l(n*30+21,r*30+9,240,3),a=f([74,58,40],[104,82,56],d((l(n*1.4-4,r*1.4+2,11.2,4)-.35)*2,0,1));a=p(a,.86+i*.3);let o=d((.13-u(n*11+.5,r*11+.5,88,17).f1)*11,0,1);o>.01&&(a=f(a,[130,122,110],o*.7));let s=u(n*3.1,r*3.1,24.8,91),c=d((s.f2-s.f1)*2.6,0,1),m=d((l(n*.5+11,r*.5-7,4,3)-.5)*3.4,0,1),g=d((.34-l(n*.7,r*.7,5.6,4))*4.5,0,1),_=h.at(e,t,c,g);if(_){let e=f(f([48,76,32],[118,152,66],d(_.t*1.15,0,1)),[152,146,84],m*.5);return e=p(e,.78+c*.3+_.shade*.4),e=p(e,.94+l(n*70,r*70,560,2)*.14),{rgb:e,h:.45+_.t*.55+c*.18}}let v=h.shadow(e,t);return a=p(a,.62+(1-v)*.5),a=f(a,[58,80,40],d(.35+c*.65,0,1)*(1-g)*.62),{rgb:a,h:.06+o*.3+i*.1+c*.1}}function _(e,t){let n=e*6,r=t*6,i=l(n*1.2-4,r*1.2+2,6*1.2,4),a=l(n*40+21,r*40+9,240,3),o=f([104,78,52],[148,116,78],d((i-.35)*2,0,1));o=p(o,.84+a*.34);let s=.35+a*.14+i*.1,c=d(1-Math.abs(l(n*1.9+40,r*.7,6*1.9,4)-.5)*11,0,1);o=p(o,1-c*.24),s-=c*.22;for(let[e,t,i,a]of[[7.5,17,.2,[156,146,132]],[15,71,.13,[128,118,104]]]){let c=u(n*e+.5,r*e+.5,6*e,t),l=d((i-c.f1)*(1/i)*1.6,0,1);l>.01&&(o=f(o,a,l*.78),o=p(o,1+l*.16),s+=l*.4);let m=d((i*1.7-c.f1)*(1/i),0,1)-l;m>.01&&(o=p(o,1-m*.2))}let m=d((l(n*26+61,r*9-3,156,2)-.74)*7,0,1);return o=f(o,[150,132,84],m*.6),s+=m*.1,{rgb:o,h:d(s,0,1)}}function v(e,t){let n=e*5,r=t*5,i=(l(n*.9,r*.9,4.5,3)-.5)*1.1,a=(l(n*.9+31,r*.9-17,4.5,3)-.5)*1.1,o=u(n*2.6+i,r*2.6+a,13,53),s=d((Math.sqrt(o.f2)-Math.sqrt(o.f1))*3,0,1),c=l(n*2.4+7,r*2.4-3,12,5),m=l(n*44,r*44,220,3),h=l(Math.floor(n*2.6+i)*3.7,Math.floor(r*2.6+a)*3.7,45,2),g=f([88,86,82],[142,139,130],s*.55+c*.3+h*.15);g=p(g,.86+m*.3);let _=.25+s*.62+m*.08,v=d(1-s*8,0,1);g=f(g,[58,57,56],v*.6),_-=v*.42;let y=d(1-Math.abs(l(n*6+90,r*6,30,3)-.5)*16,0,1)*s;g=p(g,1-y*.22),_-=y*.12;let b=d((l(n*3.6+60,r*3.6+12,18,4)-.6)*4.5,0,1)*s;return g=f(g,[104,116,68],b*.42),_+=b*.05,{rgb:g,h:d(_,0,1)}}function y(e,t){let n=e*6,r=t*6,i=l(n*.7+3,r*.7-2,6*.7,4),a=n+(l(n*1.1,r*1.1,6*1.1,3)-.5)*1.6,o=r+(l(n*1.1+19,r*1.1+7,6*1.1,3)-.5)*1.6,s=Math.sin((a*3+o*1.1)*Math.PI*2/6*3)*.5+.5,c=l(n*55,r*55,330,2),m=f([196,168,118],[226,202,152],d(i*.7+s*.3,0,1));m=p(m,.94+c*.12);let h=.3+s*.46+i*.18+c*.06,g=d((.09-u(n*8+.5,r*8+.5,48,29).f1)*14,0,1);g>.01&&(m=f(m,[148,132,108],g*.7),h+=g*.3);let _=d((l(n*70+40,r*70+12,420,2)-.72)*6,0,1);return m=p(m,1-_*.14),{rgb:m,h:d(h,0,1)}}var b={grass:g,dirt:_,stone:v,sand:y};Object.keys(b);var x=1024,S=new Uint8Array(x*x*4),ee=new Float32Array(x*x);function te(e){let t=b[e]||g;for(let e=0;e<x;e++)for(let n=0;n<x;n++){let r=t(n/x,e/x),i=(e*x+n)*4;S[i]=r.rgb[0],S[i+1]=r.rgb[1],S[i+2]=r.rgb[2],S[i+3]=255,ee[e*x+n]=r.h}}te(`grass`);var C=new Uint8Array(x*x*4);function ne(){let e=(e,t)=>ee[(t%x+x)%x*x+(e%x+x)%x],t=3.2;for(let n=0;n<x;n++)for(let r=0;r<x;r++){let i=e(r+1,n-1)+2*e(r+1,n)+e(r+1,n+1)-(e(r-1,n-1)+2*e(r-1,n)+e(r-1,n+1)),a=e(r-1,n+1)+2*e(r,n+1)+e(r+1,n+1)-(e(r-1,n-1)+2*e(r,n-1)+e(r+1,n-1)),o=-i*t,s=-a*t,c=1,l=Math.hypot(o,s,c);o/=l,s/=l,c/=l;let u=(n*x+r)*4;C[u]=(o*.5+.5)*255,C[u+1]=(s*.5+.5)*255,C[u+2]=(c*.5+.5)*255,C[u+3]=255}}ne();var w=256,re=new Uint8Array(w*w*4);for(let e=0;e<w;e++)for(let t=0;t<w;t++){let n=t/w*4,r=e/w*4,i=l(n*.9,r*.9,3.6,5),a=d((l(n*2.1+31,r*2.1-12,8.4,4)-.52)*3.4,0,1),o=(e*w+t)*4;re[o]=d(i*255,0,255),re[o+1]=d(a*255,0,255),re[o+2]=d(l(n*.45+7,r*.45+3,1.8,4)*255,0,255),re[o+3]=255}var ie=(e,n,r=!0)=>{let i=t.createTexture();t.bindTexture(t.TEXTURE_2D,i),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,n,n,0,t.RGBA,t.UNSIGNED_BYTE,e),r?(t.generateMipmap(t.TEXTURE_2D),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR)):t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.REPEAT),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.REPEAT);let a=t.getExtension(`EXT_texture_filter_anisotropic`);return a&&r&&t.texParameterf(t.TEXTURE_2D,a.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(16,t.getParameter(a.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),i},ae=ie(S,x),oe=ie(C,x),se=ie(re,w),T=(e,n)=>{let r=t.createProgram();for(let[i,a]of[[t.VERTEX_SHADER,e],[t.FRAGMENT_SHADER,n]]){let e=t.createShader(i);if(t.shaderSource(e,a),t.compileShader(e),!t.getShaderParameter(e,t.COMPILE_STATUS))throw Error(t.getShaderInfoLog(e));t.attachShader(r,e)}if(t.linkProgram(r),!t.getProgramParameter(r,t.LINK_STATUS))throw Error(t.getProgramInfoLog(r));return r},E=`#version 300 es
precision highp float;
`,ce=`
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y);
}
float terrain(vec2 p){
  return vnoise(p*0.020)*7.0 + vnoise(p*0.055)*2.4 + vnoise(p*0.15)*0.7;
}`,D=T(E+ce+`
layout(location=0) in vec2 aXZ;
uniform mat4 uVP; uniform float uTilePx;
// PROTO-22 (Mac: grass STILL shows through snow). MEASURED, finally,
// instead of guessed: at the maxed height slider a blade is 0.78m to
// 2.26m tall and I had set the snow line to 1.35m, so 61% of the
// sward was TALLER THAN THE DEEPEST SNOW and correctly stuck out. The
// geometry was right twice over; the number was wrong twice over,
// because I picked it out of the air instead of against the thing it
// had to cover.
//
// The line is a UNIFORM now, computed from the tallest blade the
// current height setting can produce, with headroom - so full snow
// buries the field whatever the slider says. Ground and grass read
// the SAME uniform, so the surface the ground draws and the surface
// the grass is planted on cannot drift apart.
uniform float uSnowFull;
uniform sampler2D uField; uniform vec2 uFieldOrigin; uniform float uFieldM;
uniform float uSnowGlobal2;
uniform vec2 uLocalOff;   // AUDIT 41 F2: 0 for the wide plane, the field's origin for the near patch
out vec2 vUV; out vec3 vPos; out vec2 vFieldUV; out vec4 vField;
void main(){
  vec2 xz = aXZ + uLocalOff;
  vec3 p = vec3(xz.x, terrain(xz), xz.y);
  vFieldUV = (xz - uFieldOrigin) / uFieldM;
  vec4 fRaw = texture(uField, clamp(vFieldUV, 0.0, 1.0));
  vec2 fe = min(vFieldUV, 1.0 - vFieldUV);
  float inWin = smoothstep(0.0, 0.05, min(fe.x, fe.y));
  vField = mix(vec4(0.0, uSnowGlobal2, 0.0, 0.0), fRaw, inWin);
  // LAW 3: SNOW IS A HEIGHT. The land rises as it falls, and a packed
  // print is a real dent in that height - not a dark decal on a flat
  // plane. Packed snow sits lower than fresh, which is what makes a
  // trail read as a trail from any angle.
  // PROTO-20 (Mac: grass is showing through the snow). The burial line
  // was 0.45m at full depth and a blade at the maxed height slider is
  // over two metres, so the snow COULD NOT bury the sward however deep
  // it lay - the geometry was right and the scale was absurd. One
  // shared depth now, and it is a depth a winter actually reaches.
  float snow = vField.g * (1.0 - vField.b * 0.55);
  p.y += snow * uSnowFull;
  vPos = p; vUV = xz / uTilePx;
  gl_Position = uVP * vec4(p,1.0);
}`,E+`
in vec2 vUV; in vec3 vPos; in vec2 vFieldUV; in vec4 vField;
// PROTO-21: the constant is declared in EVERY stage that uses it. It
// was put in the ground's VERTEX shader and used in the ground's
// FRAGMENT shader, which is a separate compilation unit - the
// fragment stage failed to compile, the program threw at link, the
// module died on load, and the page came up grey. GLSL stages do not
// share declarations; a vertex-shader const is invisible to the
// fragment shader that follows it.
uniform float uSnowFull;
float hash21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
uniform sampler2D uTex, uNrm, uLow, uField2;
uniform float uFieldM2;
uniform float uNew, uDim, uFog, uWet; uniform vec3 uEye, uSun, uSky, uAmb, uSunCol;
uniform float uCover2, uSoft2, uTime2, uRain; uniform vec2 uWind2;
float h21g(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vng(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(h21g(i),h21g(i+vec2(1,0)),f.x), mix(h21g(i+vec2(0,1)),h21g(i+vec2(1,1)),f.x), f.y); }
float fbm2g(vec2 p){ float v=0.0,a=0.5; for(int i=0;i<5;i++){ v+=a*vng(p); p=p*2.03+vec2(17.1,9.7); a*=0.5; } return v; }
out vec4 o;
void main(){
  float d = length(vPos - uEye);
  if (uNew < 0.5) {
    // the CLASSIC look for comparison: a 64px NEAREST tile, posterised
    vec3 q = texture(uTex, floor(vUV*64.0)/64.0).rgb;
    vec3 cc = floor(q*14.0)/14.0;
    cc *= 0.72 + 0.28*smoothstep(0.0, 40.0, 40.0-d*0.35);
    o = vec4(mix(cc, vec3(0.55,0.62,0.70), clamp(d/260.0,0.0,0.75)), 1.0);
    return;
  }
  // PROTO-3: DETAIL TILING. The albedo repeats every ~2m; a second
  // read at a tenth the frequency modulates it, so the eye never
  // finds the tile's own period on open ground. The low sheet
  // carries damp (R), worn (G) and a hue drift (B).
  // PROTO-7: the LOD is the HARDWARE'S, always. A first cut forced
  // LOD 0 within 14m to keep the art pixels square, and the near
  // ground boiled - a ground plane seen at a grazing angle minifies
  // hard, and refusing the mip is refusing the filter that exists to
  // stop exactly that. Pixel art on a floor stays crisp by being
  // BIGGER in world space (an 8x art pixel over a 2m tile), not by
  // fighting the sampler.
  vec3 alb = texture(uTex, vUV).rgb;
  vec3 low = texture(uLow, vUV * 0.105).rgb;
  vec3 damp = mix(alb, alb * vec3(0.72,0.86,0.66), low.r * 0.55);   // wetter = deeper green
  vec3 worn = mix(damp, damp * vec3(1.22,1.06,0.86) + vec3(0.06,0.04,0.02), low.g * 0.6);
  vec3 c = mix(worn, worn * vec3(1.06,1.02,0.92), low.b * 0.35);

  // 2. THE NORMAL MAP - every blade and pebble gets a lit side and a
  // shaded one, and they move with the sun. This is the single term
  // that stops a ground texture looking painted.
  vec3 n = texture(uNrm, vUV).xyz * 2.0 - 1.0;
  vec3 N = normalize(vec3(n.x, n.z, n.y));           // tangent -> world (flat ground)
  // the SNOW's own surface normal, from the field's slope: a drift has
  // shape, and a footprint's rim catches the light. Read at the field's
  // own resolution, so a print has crisp walls.
  float e = 1.0 / 256.0;
  float sL = texture(uField2, vFieldUV - vec2(e,0.0)).g * (1.0 - texture(uField2, vFieldUV - vec2(e,0.0)).b*0.55);
  float sR = texture(uField2, vFieldUV + vec2(e,0.0)).g * (1.0 - texture(uField2, vFieldUV + vec2(e,0.0)).b*0.55);
  float sD = texture(uField2, vFieldUV - vec2(0.0,e)).g * (1.0 - texture(uField2, vFieldUV - vec2(0.0,e)).b*0.55);
  float sU = texture(uField2, vFieldUV + vec2(0.0,e)).g * (1.0 - texture(uField2, vFieldUV + vec2(0.0,e)).b*0.55);
  float snowD = vField.g * (1.0 - vField.b * 0.55);
  vec3 snowN = normalize(vec3((sL - sR) * 22.0 * uSnowFull, 1.0, (sD - sU) * 22.0 * uSnowFull));
  float snowCov = smoothstep(0.02, 0.16, snowD);
  N = normalize(mix(N, snowN, snowCov));
  // PROTO-14 (2): CLOUD SHADOWS. The deck's own field, sampled where
  // this point's ray to the sun crosses the cloud plane - so a bank
  // racing overhead drags its shadow across the land, and the shadow
  // and the cloud that casts it are ONE field, exactly as the sun-disc
  // occlusion is. The plane is high and the dome is far, so the
  // parallax is the wind's, not the walker's: shadows move with the
  // weather and not with you.
  vec3 sd = normalize(uSun);
  vec2 shp = (vPos.xz + sd.xz / max(sd.y, 0.12) * 260.0) * 0.0038 + uWind2 * uTime2;
  float shn = fbm2g(shp);
  float shadow = smoothstep(1.0 - uCover2, 1.0 - uCover2 + uSoft2, shn) * 0.62 * step(0.02, sd.y);
  float lam = max(dot(N, normalize(uSun)), 0.0) * (1.0 - shadow);
  // the AMBIENT is the sky's own colour, so dusk warms the ground and
  // fog flattens it without a second set of numbers
  float sky = 0.34 + 0.66 * clamp(N.y, 0.0, 1.0);
  c *= (uAmb * 1.15 * sky + uSunCol * 1.05 * lam);
  // a low specular sheen along the blades, which wet grass has
  vec3 V = normalize(uEye - vPos);
  vec3 H = normalize(normalize(uSun) + V);
  // 4. THE WORLD ANSWERS. Wet ground is DARKER and SHINIER - water
  // fills the pores, so it absorbs more and reflects sharper. That
  // pair together is what reads as rain-soaked; either alone does not.
  // ── the FIELD's own contribution ────────────────────────────────
  // SNOW: fresh snow is near-white and takes the sky's colour; PACKED
  // snow is duller, greyer and a shade blue, because compressed snow
  // is denser ice and scatters less. That difference is what makes a
  // trail visible on a white field at all.
  // matte, and a touch blue where it is shaded - snow's shadows are
  // sky-lit, which is most of what makes it read as snow rather than
  // as white paint
  vec3 fresh = vec3(0.86, 0.89, 0.95);
  vec3 packed2 = vec3(0.66, 0.70, 0.79);
  vec3 snowC = mix(fresh, packed2, vField.b);
  c = mix(c, snowC, snowCov);
  // WEAR: the memory of a path, after the print itself has healed
  c = mix(c, c * vec3(0.92,0.94,0.98), vField.a * snowCov * 0.6);

  // WATER: a puddle is DARK, SMOOTH and REFLECTIVE. Dark because the
  // water fills the pores; smooth because the surface is water, not
  // ground, so the normal goes flat; reflective because it is a
  // mirror at grazing angles - which is the Fresnel term, and the
  // reason a puddle looks like a puddle from across a field and like
  // wet dirt underfoot.
  float pud = smoothstep(0.05, 0.28, vField.r) * (1.0 - snowCov);
  vec3 V2 = normalize(uEye - vPos);
  float fres = pow(1.0 - max(dot(V2, vec3(0,1,0)), 0.0), 4.0);
  if (pud > 0.001) {
    N = normalize(mix(N, vec3(0,1,0), pud * 0.92));
    // PROTO-14 (4): RIPPLES. Rings expand from where drops land, only
    // where there is water to land in. Each cell of a coarse lattice
    // owns one impact with its own phase, so the rings are scattered
    // rather than in step, and the ring is a NORMAL disturbance - a
    // ripple you can only see because it bends the reflection, which
    // is the only way you ever see one.
    if (uRain > 0.01) {
      vec2 rp = vPos.xz * 3.2;
      vec2 rc = floor(rp), rf = fract(rp) - 0.5;
      float ph = h21g(rc);
      float age = fract(uTime2 * 1.35 + ph);
      float r = length(rf);
      float ring = sin((r * 26.0 - age * 22.0)) * exp(-r * 6.0) * exp(-age * 3.2);
      float amp = ring * uRain * pud * 0.55;
      N = normalize(N + vec3(rf.x, 0.0, rf.y) * amp * 2.6);
    }
    c *= mix(1.0, 0.42, pud);
    // the sky in the water, stronger at a grazing angle
    c = mix(c, uSky * 1.05, pud * (0.10 + fres * 0.72));
  }
  c *= mix(1.0, 0.66, uWet);
  float sheen = pow(max(dot(N,H),0.0), mix(26.0, 90.0, uWet + pud * 0.9)) * (0.35 + low.r*0.65 + uWet*1.3 + pud*2.2);
  // PROTO-12: the ground's own sheen belongs to the GROUND. Snow lying
  // over it must not inherit a wet-grass gloss, so the term fades out
  // as the cover comes in.
  c += vec3(0.16,0.18,0.12) * sheen * (1.0 - snowCov * 0.92);
  // snow SPARKLES: sharp specular on its own normal, only where fresh
  // PROTO-12 (Mac: the snow is way too shiny). Snow is not a mirror -
  // it is a heap of ice crystals, and what it does with light is
  // SCATTER it, not reflect it. Three corrections:
  //   - the broad specular comes off almost entirely: a snowfield's
  //     sheen is faint and only shows at a grazing angle;
  //   - the sparkle is SPARSE and SHARP - a few crystals catching the
  //     sun, gated on a hashed field so it twinkles across the ground
  //     rather than laying a gloss over all of it;
  //   - and both are killed by pack, because trodden snow is dull.
  float graze = pow(1.0 - max(dot(normalize(uEye - vPos), N), 0.0), 3.0);
  float glint = hash21(floor(vFieldUV * 2600.0));
  c += vec3(0.85,0.90,1.0)
     * pow(max(dot(N,H),0.0), 400.0)
     * step(0.982, glint)                 // a few crystals, not a coat
     * snowCov * (1.0 - vField.b) * 0.45;
  c += vec3(0.72,0.78,0.92) * graze * snowCov * (1.0 - vField.b) * 0.06;
  c *= uDim;

  // 4. the far field settles into colour instead of boiling: blend to
  // the sheet's own average as the mips take over
  vec3 far = textureLod(uTex, vUV, 7.0).rgb * (uAmb*1.15*sky + uSunCol*1.05*0.62) * uDim * mix(1.0,0.66,uWet);
  c = mix(c, far, smoothstep(28.0, 130.0, d));
  c *= 0.74 + 0.26*smoothstep(0.0, 40.0, 40.0-d*0.35);
  // fog closes the distance: the far plane of the fade comes IN as the
  // weather thickens, which is the whole reason fog feels enclosing
  float fogFar = mix(260.0, 26.0, uFog);
  o = vec4(mix(c, uSky, clamp(d/fogFar, 0.0, mix(0.75, 0.99, uFog))), 1.0);
}`),O=T(E+ce+`
layout(location=0) in vec2 aCorner;      // one blade quad, 0..1
layout(location=1) in vec4 aInst;        // xz, height, phase
layout(location=2) in vec4 aInst2;       // lean.xz, tint, width
layout(location=4) in vec3 aGround;      // GR4: the ground's own colour under this blade, baked by the placer
uniform mat4 uVP; uniform float uTime, uWind, uRange; uniform vec3 uEye, uSunDir, uMoonDir;   // WIND4: the moon lights the field at night, as it lights the ground under it
uniform vec2 uWindDir;
uniform float uSnowFull;           // PROTO-22: the SAME line the ground draws
uniform sampler2D uGField; uniform vec2 uGFieldOrigin; uniform float uGFieldM, uSnowGlobal; uniform vec2 uWindV;
out float vT; out float vTint; out float vFade; out float vLam; out float vSnow; out float vWet;
out vec3 vGround;                       // GR4
out float vMoonLam;                     // WIND4: the moon's lambert, beside the sun's
void main(){
  vec2 root = aInst.xy;
  float d = distance(root, uEye.xz);
  vFade = 1.0 - smoothstep(uRange*0.55, uRange, d);
  // PROTO-18: the fade thins the FIELD, it does not shrink the blades.
  // A hashed threshold drops whole blades with distance, so the count
  // falls away and every blade that remains is its true size.
  if (vFade <= 0.001 || fract(aInst.w * 91.7) > vFade * 1.15) { gl_Position = vec4(2,2,2,1); return; }
  // PROTO-14 (3): THE GRASS KNOWS ABOUT THE GROUND IT STANDS IN.
  // Blades stood up through snow that was supposedly burying them and
  // stayed green in standing water. Snow BURIES them - the depth eats
  // the height, and what is left is bent over and pale; water DROWNS
  // them; and a footfall PUSHES them over, because the field already
  // records where a foot went.
  // PROTO-16 (1, Mac: the grass pops out of the snow when moving).
  // The field is 64m across and the grass is drawn to 90m and beyond,
  // so most blades stand OUTSIDE the window. Their UV clamped to the
  // edge texel, and when the window jumped its 4m block the blades at
  // the boundary flipped between buried and bare in one frame - the
  // pop. Two things fix it, and both are needed: blades outside the
  // window fall back to the GLOBAL snow depth, because snow falls on
  // the whole world and not only on the part being simulated; and the
  // handover is FADED over the last few metres, so no blade changes
  // state in a single step.
  vec2 fuv = (root - uGFieldOrigin) / uGFieldM;
  vec4 fld = texture(uGField, clamp(fuv, 0.0, 1.0));
  vec2 edge = min(fuv, 1.0 - fuv);
  float inWin = smoothstep(0.0, 0.06, min(edge.x, edge.y));
  fld = mix(vec4(0.0, uSnowGlobal, 0.0, 0.0), fld, inWin);
  float snowD = fld.g * (1.0 - fld.b * 0.55);
  float drown = smoothstep(0.10, 0.40, fld.r);
  vSnow = smoothstep(0.02, 0.22, snowD);
  vWet = smoothstep(0.0, 0.35, fld.r) + fld.a * 0.5;
  // PROTO-18 (Mac: grass pops THROUGH THE SNOW during movement, and
  // the snow itself is fine).
  //
  // THE HEIGHT WAS SCALED BY THE DISTANCE FADE. A blade far off stood
  // at 55% of its height and grew to 100% as you approached - which is
  // invisible on bare ground, and on snow is the whole bug: the snow
  // surface is a FIXED line, so a blade that was under it grows up
  // through it as you walk toward it. Every blade in the field does it,
  // continuously, which is exactly "popping through when moving".
  //
  // BURIAL IS GEOMETRIC NOW, not a multiplier. The snow has a real
  // surface height; a blade's true height is fixed and never changes
  // with distance; what shows is simply the part standing ABOVE that
  // surface, and the root is planted ON the snow rather than under it.
  // A blade shorter than the snow is gone because it is buried, not
  // because a factor shrank it - and walking toward it changes
  // nothing, because nothing in this depends on the camera any more.
  float snowSurf = snowD * uSnowFull;             // the SAME line the ground displaces to
  float trueH = aInst.z * (1.0 - drown * 0.9);
  float h = max(0.0, trueH - snowSurf);
  vT = aCorner.y;
  // the tip travels, the root does not: the offset is weighted by
  // height along the blade, squared, which is what a stalk does
  // AUDIT 39 F1: THE GRASS BENDS THE WAY THE WIND BLOWS. The sway was
  // on a fixed axis with a fixed 0.6 cross-term, so the field always
  // leaned the same way however the wind slider was set - and once the
  // rain took a direction, the grass and the rain disagreed in plain
  // sight. Now the lean is the wind VECTOR: a steady push plus a gust
  // that travels ACROSS the field as a wave (the phase carries the
  // blade's position along the wind), which is what makes a gust look
  // like one thing moving rather than every blade wobbling alone.
  vec2 wdir = length(uWindV) > 1e-4 ? normalize(uWindV) : vec2(1.0, 0.0);
  float along = dot(root, wdir);
  float gust = sin(uTime*1.7 - along*0.35 + aInst.w*0.6) * 0.5 + 0.5;
  float push = length(uWindV) * (0.55 + gust * 0.75);
  vec2 lean = aInst2.xy + wdir * push * 0.055;
  vec3 p;
  p.xz = root + lean * (vT*vT) * h;
  // GR2 (Mac: from the side the blades are completely flat). A blade's
  // width ran along world X, so it was a full quad seen along Z and an
  // edge seen along X. The width now runs ACROSS the line to the eye -
  // a per-blade billboard about Y - so a blade is a blade from any side.
  vec2 toEye = uEye.xz - root;
  vec2 side = length(toEye) > 1e-4 ? normalize(vec2(-toEye.y, toEye.x)) : vec2(1.0, 0.0);
  p.xz += side * (aCorner.x-0.5) * aInst2.w * (1.0 - vT*0.75);
  // planted on the snow's own surface, so the burial line is the one
  // the ground draws and not an approximation of it
  p.y = terrain(root) + snowSurf + vT * h;
  vTint = aInst2.z;
  vGround = aGround;                      // GR4: carried to the root
  // MAC'S NOTE: the blades take the TIME OF DAY. A blade's normal is
  // roughly its own lean crossed with up, so a leaning blade catches
  // a low sun on one side and goes dark on the other - which is what
  // makes a dawn field glow along one edge.
  vec3 nrm = normalize(vec3(-lean.y, 0.35, lean.x) + vec3(0.0, 0.25, 0.0));
  vLam = max(dot(nrm, normalize(uSunDir)), 0.0);
  vMoonLam = max(dot(nrm, normalize(uMoonDir)), 0.0);   // WIND4
  gl_Position = uVP * vec4(p,1.0);
}`,E+`
in float vT; in float vTint; in float vFade; in float vLam; in float vSnow; in float vWet; in vec3 vGround; in float vMoonLam;   // WIND4: appended, so the lab's own locator still finds this line
uniform vec3 uAmb, uSunCol, uMoonCol; uniform float uDim, uSunScale, uMoonScale;   // WIND4: the sun's SCALE and the moon, the two terms the ground has and the grass did not
out vec4 o;
void main(){
  // PROTO-2: the blade is LIT along its length - dark at the root
  // where the sward shades it, bright at the tip where the sky does -
  // and the very tip catches a rim, which is what makes a field of
  // blades read as depth instead of a green haze.
  // PROTO-7 (Mac: reduce the bright colour): the sward is olive, not
  // emerald - a Daggerfall field, not a golf course.
  // GR4 (RedRoryOTheGlen, via Mac: the base of the grass blending into
  // the ground and all you can make out are the tips through a
  // gradient - how the older Novalogic games did it). THE ROOT IS THE
  // GROUND. A fixed olive root drew a hard line at every base where a
  // blade met a tile of another shade - the one tell that makes a
  // field read as quads stuck on. The root takes the colour of the
  // ground it stands on, darkened as a sward's shade would, and the
  // olive only arrives by the mid.
  vec3 root = vGround * 0.62;
  vec3 mid  = vec3(0.13,0.20,0.07);
  vec3 tip  = vec3(0.24,0.32,0.12);
  vec3 c = mix(root, mid, smoothstep(0.0,0.55,vT));
  c = mix(c, tip, smoothstep(0.5,1.0,vT));
  c *= 0.80 + vTint*0.42;
  // wet grass is DARKER; snow-laden grass is pale and cold
  c *= mix(1.0, 0.72, clamp(vWet, 0.0, 1.0));
  c = mix(c, vec3(0.74,0.78,0.86), vSnow * 0.75);
  // lit by the same sky and sun the ground is, so a blade at dusk is
  // the colour of dusk and not a green cut-out on an orange field.
  //
  // WIND4 (2026-09-15, Mac: "grass doesnt get darker at night"). That
  // sentence was the INTENT and not the code: every other surface in
  // the world lights as ambient, plus the sun's colour times its SCALE
  // times the lambert, plus the moon's the same way (render/renderer.js,
  // farRing, waterSurface - one formula, four programs; the uniforms are
  // not named here because the tree's own shader audit reads a comment
  // as code and would count them as used), and this one dropped
  // BOTH the sun's scale and the moon. uSunScale is the term that goes
  // to zero when the sun sets, so at midnight the ground went dark and
  // the sward stayed lit by a sun that was not there - a glowing field
  // under a black sky. The scale rides the sun here now, and the moon
  // lights the blades as it lights the tile they stand in.
  c *= (uAmb * 1.25 * (0.42 + 0.58*vT) + uSunCol * (uSunScale * 1.15 * vLam) + uMoonCol * (uMoonScale * 1.15 * vMoonLam));
  c *= uDim;
  // the rim is the SUN's colour, and only where the sun can reach - so
  // it goes out with the sun (WIND4: the scale, again)
  c += uSunCol * (uSunScale * 0.20) * smoothstep(0.86,1.0,vT) * vLam;
  // GR4: ...and the base fades IN, so what reads as a blade is its upper
  // part - the tips through a gradient - rather than a planted line.
  o = vec4(c, vFade * smoothstep(0.0, 0.30, vT));
}`),k=220,A=300,le=[];for(let e=0;e<k;e++)for(let t=0;t<k;t++){let n=(t/k-.5)*A,r=((t+1)/k-.5)*A,i=(e/k-.5)*A,a=((e+1)/k-.5)*A;le.push(n,i,r,i,r,a,n,i,r,a,n,a)}var j=192,ue=[];for(let e=0;e<j;e++)for(let t=0;t<j;t++){let n=64/j,r=t*n,i=(t+1)*n,a=e*n,o=(e+1)*n;ue.push(r,a,i,a,i,o,r,a,i,o,r,o)}var de=t.createVertexArray();t.bindVertexArray(de);var fe=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,fe),t.bufferData(t.ARRAY_BUFFER,new Float32Array(le),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0);var pe=t.createVertexArray();t.bindVertexArray(pe);{let e=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,e),t.bufferData(t.ARRAY_BUFFER,new Float32Array(ue),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0)}function me(){let e=a.density|0,n=new Float32Array(e*4),i=new Float32Array(e*4),o=new Float32Array(e*3),s=49734321,c=()=>(s^=s<<13,s^=s>>>17,s^=s<<5,s>>>=0,s/4294967296);for(let t=0;t<e;t++){let e=(c()-.5)*210*2,r=(c()-.5)*210*2,s=c()*6.283,l=c()*c()*.55,u=e+Math.cos(s)*l,d=r+Math.sin(s)*l;n[t*4]=u,n[t*4+1]=d,n[t*4+2]=(.22+c()*.42)*(a.height/34),n[t*4+3]=c()*6.283,i[t*4]=(c()-.5)*.5,i[t*4+1]=(c()-.5)*.5,i[t*4+2]=c(),i[t*4+3]=.052+c()*.055;{let e=(n[t*4]/a.tile%1+1)%1,r=(n[t*4+1]/a.tile%1+1)%1,i=(Math.floor(r*x)%x*x+Math.floor(e*x)%x)*4;o[t*3]=S[i]/255,o[t*3+1]=S[i+1]/255,o[t*3+2]=S[i+2]/255}}let l=t.createVertexArray();t.bindVertexArray(l);let u=[];for(let e=0;e<5;e++){let t=e/5,n=(e+1)/5;u.push(0,t,1,t,1,n,0,t,1,n,0,n)}let d=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,d),t.bufferData(t.ARRAY_BUFFER,new Float32Array(u),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0);for(let[e,r]of[[1,n],[2,i],[4,o]]){let n=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,n),t.bufferData(t.ARRAY_BUFFER,r,t.STATIC_DRAW),t.enableVertexAttribArray(e),t.vertexAttribPointer(e,e===4?3:4,t.FLOAT,!1,0,0),t.vertexAttribDivisor(e,1)}r={vao:l,count:e,verts:u.length/2}}i=!0,me(),n(`surf`).addEventListener(`change`,e=>o(e.target.value)),n(`retro`).addEventListener(`change`,e=>{a.retro=e.target.checked}),n(`wx`).addEventListener(`change`,e=>{a.weather=e.target.value,F.set(a.weather)});var he=[{elev:-90,zenith:[4,6,13],horizon:[9,12,22],glow:[0,0,0],glowAmount:0,stars:1},{elev:-18,zenith:[6,9,20],horizon:[15,19,31],glow:[26,20,32],glowAmount:0,stars:1},{elev:-9,zenith:[12,19,48],horizon:[43,34,56],glow:[106,58,58],glowAmount:.3,stars:.85},{elev:-6,zenith:[18,30,72],horizon:[60,51,76],glow:[168,78,60],glowAmount:.55,stars:.62},{elev:-4,zenith:[26,42,90],horizon:[78,66,88],glow:[214,105,58],glowAmount:.75,stars:.45},{elev:-2,zenith:[35,54,116],horizon:[142,96,98],glow:[240,124,60],glowAmount:.92,stars:.24},{elev:0,zenith:[44,77,142],horizon:[196,164,154],glow:[255,154,76],glowAmount:1,stars:.1},{elev:2,zenith:[51,92,164],horizon:[224,180,156],glow:[255,172,96],glowAmount:.84,stars:.03},{elev:4,zenith:[58,104,180],horizon:[217,198,180],glow:[255,189,122],glowAmount:.6,stars:0},{elev:7,zenith:[60,112,192],horizon:[210,207,200],glow:[255,207,156],glowAmount:.42,stars:0},{elev:12,zenith:[63,119,204],horizon:[201,220,240],glow:[255,225,184],glowAmount:.28,stars:0},{elev:30,zenith:[51,107,198],horizon:[182,208,236],glow:[255,240,216],glowAmount:.14,stars:0},{elev:90,zenith:[42,90,184],horizon:[168,200,234],glow:[255,255,255],glowAmount:.08,stars:0}],ge=9,_e=[.92,.95,1.02],M=(e,t,n)=>e+(t-e)*n,N=(e,t,n)=>e.map((e,r)=>e+(t[r]-e)*n),P=e=>e*e*(3-2*e),F={from:`sunny`,to:`sunny`,t:1,set(e){e!==this.to&&(this.from=this.sample().key,this.to=e,this.t=0)},tick(e){this.t=Math.min(1,this.t+e/Math.max(.5,ge))},sample(){let e=ve[this.from],t=ve[this.to],n=P(this.t),r=P(Math.min(1,this.t*2.2)),i=P(Math.min(1,this.t*1.7)),a=t.shade[0]+t.shade[1]+t.shade[2]<e.shade[0]+e.shade[1]+e.shade[2]?t.shade:e.shade,o=Math.sin(Math.PI*Math.min(1,this.t*1.4))*.22,s=this.to===`snow`||this.from===`snow`?_e:[1,1,1],c=(e,t)=>N(e,t,i).map((e,t)=>d(e*(1-o)+a[t]*o,0,255)*s[t]);return{key:this.t>=1?this.to:this.from,cover:M(e.cover,t.cover,r),soft:M(e.soft,t.soft,n),grey:M(e.grey,t.grey,i),lit:c(e.lit,t.lit),shade:c(e.shade,t.shade),wind:[M(e.wind[0],t.wind[0],n)*(1+Math.sin(Math.PI*this.t)*.9),M(e.wind[1],t.wind[1],n)*(1+Math.sin(Math.PI*this.t)*.9)],fall:d((this.t-.45)/.4,0,1)}}},ve={sunny:{cover:.32,soft:.34,grey:0,lit:[244,246,250],shade:[152,164,178],wind:[.01,.004]},cloudy:{cover:.55,soft:.28,grey:.25,lit:[238,241,245],shade:[138,149,162],wind:[.016,.006]},overcast:{cover:.94,soft:.22,grey:.75,lit:[165,173,182],shade:[95,104,115],wind:[.014,.004]},fog:{cover:.98,soft:.3,grey:.85,lit:[174,180,186],shade:[124,131,138],wind:[.006,.002]},rain:{cover:.97,soft:.2,grey:.85,lit:[127,136,144],shade:[68,75,83],wind:[.03,.01]},snow:{cover:.95,soft:.26,grey:.8,lit:[195,200,206],shade:[127,135,143],wind:[.012,.004]},thunder:{cover:1,soft:.18,grey:.95,lit:[91,98,107],shade:[38,43,49],wind:[.045,.016]}};function ye(e){let t=he,n=e=>({zenith:e.zenith,horizon:e.horizon,glow:e.glow,glowAmount:e.glowAmount,stars:e.stars});if(e<=t[0].elev)return n(t[0]);for(let n=1;n<t.length;n++)if(e<=t[n].elev){let r=t[n-1],i=t[n],a=(e-r.elev)/(i.elev-r.elev),o=(e,t)=>e.map((e,n)=>e+(t[n]-e)*a);return{zenith:o(r.zenith,i.zenith),horizon:o(r.horizon,i.horizon),glow:o(r.glow,i.glow),glowAmount:r.glowAmount+(i.glowAmount-r.glowAmount)*a,stars:r.stars+(i.stars-r.stars)*a}}return n(t[t.length-1])}var be=T(`#version 300 es
precision highp float;
layout(location=0) in vec2 aP;
out vec2 vNdc;
void main(){ vNdc = aP; gl_Position = vec4(aP, 1.0, 1.0); }`,`#version 300 es
precision highp float;
in vec2 vNdc;
uniform float uYaw, uPitch, uTanHalfFov, uAspect;
uniform vec3 uZenith, uHorizon, uSunColor, uGlowColor, uCloudLit, uCloudShade, uFogColor;
uniform vec3 uSunDir;
uniform float uSunRadius, uSunVis, uGlowAmount, uStars;
uniform vec4 uMoonA, uMoonB;          // xyz direction, w radius
uniform vec3 uMoonAColor, uMoonBColor;
uniform float uMoonAVis, uMoonBVis;
uniform float uCloudCover, uCloudSoft, uTime;
uniform vec2 uWind;
uniform float uFogMix;
uniform vec3 uStarPole;
uniform float uStarAngle;
uniform float uRetroStep;   // 0 = the smooth pass; else the angular pixel (radians)
uniform float uRetroLevels; // 0 = no posterise

// ES1f: A CELL ON THE CUBE, NOT ON A LAT-LONG GRID.
// Snapping azimuth and elevation put the grid's POLE at the zenith:
// the elevation rings became concentric circles and the azimuth cells
// converged to nothing, so looking straight up was a bullseye with
// everything woven into it. A cube has no pole. The direction is
// projected onto whichever of the six faces it points at, snapped on
// that face's square grid, and rebuilt - cells stay near-square
// everywhere, the zenith is an ordinary patch of an ordinary face, and
// the only cost is the cube's own mild corner distortion, which has no
// centre for the eye to find.
// The n argument is cells per face; the cell id (with the face folded in) comes
// back in cellOut for the dither and the star field.
vec3 cubeSnap(vec3 dir, float n, out vec2 cellOut) {
  vec3 a = abs(dir);
  float m = max(a.x, max(a.y, a.z));
  vec2 raw; float face;
  if (a.x >= m) { raw = dir.zy / a.x; face = dir.x > 0.0 ? 0.0 : 1.0; }
  else if (a.y >= m) { raw = dir.xz / a.y; face = dir.y > 0.0 ? 2.0 : 3.0; }
  else { raw = dir.xy / a.z; face = dir.z > 0.0 ? 4.0 : 5.0; }
  // EQUI-ANGULAR faces (ES1f, second pass). A plain cube face is a
  // TANGENT plane, so its cells cover 2.6x less sky at the corners than
  // at the centre - and a cell size that varies across the frame beats
  // against the screen's own grid and draws curved moire rings, which
  // is the pole artifact's ghost rather than its cure. Warping the face
  // by atan (the equi-angular cubemap of 360 video) makes every cell
  // the SAME ANGLE everywhere, so the grid reads as an even bitmap in
  // every direction. A face spans 90 degrees, so n = (PI/2)/step gives
  // the painted sky's pixel: 256 a face, 512 across 180 degrees, which
  // is SKY??.DAT's own width.
  vec2 uv = atan(raw) * 1.27323954;                 // 4/PI: [-1,1] over the face
  vec2 cell = floor(uv * n);
  vec2 t = tan((cell + 0.5) / n * 0.78539816);      // PI/4: back to the tangent plane
  cellOut = cell + face * 977.0;                    // a face's cells are its own
  if (a.x >= m) return normalize(vec3(sign(dir.x), t.y, t.x));
  if (a.y >= m) return normalize(vec3(t.x, sign(dir.y), t.y));
  return normalize(vec3(t.x, t.y, sign(dir.z)));
}

// Bayer 4x4, the ordered dither a 256-colour gradient used.
float bayer4(vec2 p) {
  int x = int(mod(p.x, 4.0)), y = int(mod(p.y, 4.0));
  int i = y * 4 + x;
  float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  return m[i] / 16.0;
}
out vec4 outColor;

float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i), b = hash21(i + vec2(1, 0)), c = hash21(i + vec2(0, 1)), d = hash21(i + vec2(1, 1));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.7); a *= 0.5; }
  return v;
}

// ES1c: ONE CLOUD DECK. The far deck is given a smaller, slower,
// thinner treatment; sunAz is how much this ray points at the sun,
// which is what lights the deck. Returns cover (x) and the noise the
// colour is chosen by (y).
vec2 deck(vec3 dir, float scale, vec2 wind, float cover, float soft, float bias) {
  vec2 p = dir.xz / (dir.y + 0.18) * scale + wind * uTime;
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

// PROTO-15 (Mac: the stars are still stripes in a lot of places).
// The sub-cell position was fixed in PROTO-14 and the field STILL
// banded, because the fault is one level down: hash21 is a
// float-multiply-and-fract hash, and the star field feeds it CELL IDS
// - integers, and large ones, since cubeSnap folds the face in as
// +977 per face and the scale is 127 or 236. Feeding a weak float
// hash a lattice of large integers is the textbook way to get
// correlated output: fract(n * 123.34) walks in near-constant steps
// as n increments, so neighbouring cells get neighbouring values, the
// threshold test cuts them in bands, and the sky comes out ruled.
//
// A star field needs an INTEGER hash. This is a 32-bit avalanche - two
// multiply-xor-shift rounds over the cell coordinates - which
// decorrelates adjacent integers by construction. The same hash gives
// the threshold, the sub-cell position and the brightness, so all
// three are independent of the lattice instead of drawn on it.
uint uhash(uvec2 v) {
  uint h = v.x * 1597334677u ^ v.y * 3812015801u;
  h ^= h >> 15; h *= 2246822519u;
  h ^= h >> 13; h *= 3266489917u;
  h ^= h >> 16;
  return h;
}
float ihash(vec2 cell, float salt) {
  uvec2 u = uvec2(ivec2(floor(cell)) + ivec2(4096));
  return float(uhash(u + uvec2(uint(salt * 71.0), uint(salt * 131.0)))) * (1.0 / 4294967296.0);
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

    // PROTO-15 (Mac: stars are STILL stripes in a lot of places). The
    // first fix kept cubeSnap's integer cell id as the key and derived
    // the sub-cell offset SEPARATELY - two computations of the same
    // thing, and any disagreement between them puts every star in a
    // cell on one line. cubeSnap is not consulted here at all now: the
    // face coordinate is computed ONCE, and the cell id and the
    // position inside it are the floor and the fract OF THE SAME
    // NUMBER. They cannot disagree, because there is nothing left to
    // disagree about.
    vec3 ad = abs(d);
    float md = max(ad.x, max(ad.y, ad.z));
    vec2 raw; float face;
    if (ad.x >= md) { raw = d.zy / ad.x; face = d.x > 0.0 ? 0.0 : 1.0; }
    else if (ad.y >= md) { raw = d.xz / ad.y; face = d.y > 0.0 ? 2.0 : 3.0; }
    else { raw = d.xy / ad.z; face = d.z > 0.0 ? 4.0 : 5.0; }
    vec2 uvf = atan(raw) * 1.27323954;          // equi-angular: one cell, one angle
    vec2 g = uvf * scale + vec2(face * 977.0 + float(layer) * 31.7);
    vec2 cell = floor(g), f = fract(g);
    float h = ihash(cell, 7.3 + float(layer) * 3.0);
    float thresh = layer == 0 ? 0.955 : 0.985;
    if (h > thresh) {
      vec2 star = vec2(ihash(cell, 1.1 + float(layer)), ihash(cell, 2.2 + float(layer))) * 0.7 + 0.15;
      float d = length(f - star);
      float b = 0.35 + 0.65 * (h - thresh) / (1.0 - thresh);
      s += b * (layer == 0 ? 1.4 : 0.8) * exp(-d * d * 60.0);
    }
  }
  return s * amount * smoothstep(0.0, 0.08, dir.y);   // the fade is on the REAL elevation: a star sets where the horizon is
}

void main() {
  // PROTO-19 (1, Mac: the sky should not rotate when you rotate the
  // camera). It was built on a DIFFERENT convention from the camera
  // that looks at it. The page's camera faces -Z and its forward is
  // (-sin y cos p, sin p, -cos y cos p); this ray was built facing +Z
  // and then yawed the other way, which is a 180-degree offset AND an
  // inverted pitch. The dome was still world-fixed in its own frame -
  // it was fixed to the WRONG frame, so turning swung the sky against
  // the ground and the whole vault appeared to follow the head.
  //
  // The ray is built in the camera's own convention now: down -Z,
  // pitched and yawed exactly as the lookAt does. At yaw 0 and pitch 0 the
  // sky's forward IS the camera's forward, so the sun stays where the
  // world put it however you turn.
  vec3 ray = normalize(vec3(vNdc.x * uTanHalfFov * uAspect, vNdc.y * uTanHalfFov, -1.0));
  float cp = cos(uPitch), sp = sin(uPitch);
  vec3 r1 = vec3(ray.x, ray.y * cp - ray.z * sp, ray.y * sp + ray.z * cp);
  float cy = cos(uYaw), sy = sin(uYaw);
  // PROTO-20 (Mac: the sky STILL rotates). I fixed two of the three
  // terms and broke the one that was right. Worked out against the
  // camera's own forward, which is (-sin y cos p, sin p, -cos y cos p):
  // with the ray down -Z and the corrected pitch, a straight-ahead ray
  // must come out as (-cp*sy, sp, -cp*cy). My yaw form gave (+cp*sy,
  // ...) - MIRRORED in x - so turning moved the sky the wrong way,
  // which is precisely "the sky rotates when you turn". The game's own
  // yaw expression was correct all along and is restored; only the
  // ray's -Z and the pitch sign were ever wrong.
  vec3 dir = normalize(vec3(r1.x * cy + r1.z * sy, r1.y, -r1.x * sy + r1.z * cy));

  // ES1e: THE ANGULAR PIXEL, on the painted sky's own scale
  // (SKY_ANGLE_PER_PIXEL) - and ES1f: on a CUBE, so it has no pole. The
  // direction is snapped BEFORE anything is computed, so every feature
  // below is drawn on the grid and the pixels are fixed to the world
  // rather than to the screen. The faces are equi-angular, so a face's
  // 90 degrees over n cells makes every cell exactly one step wide:
  // n = (PI/2)/step is 256 a face, 512 across 180 degrees - SKY??.DAT.
  vec2 cell = vec2(0.0);
  if (uRetroStep > 0.0) dir = cubeSnap(dir, 1.57079633 / uRetroStep, cell);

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
  if (dir.y > 0.0) {
    float near = smoothstep(0.28, 0.0, dir.y);
    vec2 hi = deck(dir, 0.95, uWind * 0.55, uCloudCover * 0.75, uCloudSoft * 1.5, 0.0);
    vec2 lo = deck(dir, 1.9, uWind, uCloudCover, uCloudSoft, 0.0);
    // The low deck covers the high one where it is; what is left of the
    // high deck shows through the gaps.
    float covHi = hi.x * (1.0 - lo.x) * 0.7;
    float cov = lo.x + covHi;
    // PROTO-14 (5, Mac: the horizon stays unclouded under full cover).
    // The game thins the deck toward the horizon by multiplying cover
    // BY cover - at 0.5 cover that is a quarter of the cloud where the
    // sky is largest, so an overcast day has a clear rim all round.
    // Declared divergence: the haze stays (a deck does go pale with
    // distance) and the THINNING goes, so cover means cover to the
    // horizon.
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
  if (uRetroLevels > 0.0) {
    // ES1e: posterise with an ORDERED dither, indexed by the ANGULAR
    // cell - one Bayer cell per sky pixel, or it is a fine weave under a
    // coarse one, which is two eras at once, and it would crawl when the
    // camera turned.
    float b = bayer4(uRetroStep > 0.0 ? cell : gl_FragCoord.xy) - 0.5;
    out3 = floor(out3 * uRetroLevels + 0.5 + b) / uRetroLevels;
  } else {
    // The SMOOTH pass's dither. Interleaved gradient noise, not a hash:
    // the hash of ES1c measured well (46% of identical rows to 25%) but
    // it is STRUCTURED at integer coordinates - a visible weave under
    // magnification, which is the one thing a dither must not be. IGN is
    // the standard for exactly this and is three constants.
    float ign = fract(52.9829189 * fract(0.06711056 * gl_FragCoord.x + 0.00583715 * gl_FragCoord.y));
    out3 += (ign - 0.5) / 255.0;
  }
  outColor = vec4(out3, 1.0);
}`),I=e=>Number.isFinite(e)?e:0,xe=e=>new Float32Array([I(e[0]),I(e[1]),I(e[2])]),Se=e=>new Float32Array(Array.from(e,I)),Ce=t.createVertexArray();t.bindVertexArray(Ce);{let e=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,e),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0)}var L={sunny:{n:0,fog:0,dim:1,wet:0,sky:[.4,.48,.58]},cloudy:{n:0,fog:.1,dim:.9,wet:0,sky:[.46,.5,.56]},overcast:{n:0,fog:.28,dim:.72,wet:.15,sky:[.44,.46,.49]},fog:{n:0,fog:.86,dim:.66,wet:.25,sky:[.6,.62,.64]},rain:{n:26e3,fog:.42,dim:.6,wet:.85,sky:[.36,.39,.43],kind:0},thunder:{n:42e3,fog:.52,dim:.46,wet:1,sky:[.26,.28,.33],kind:0},snow:{n:2e4,fog:.45,dim:.8,wet:.1,sky:[.62,.64,.68],kind:1}},R=T(E+`
layout(location=0) in vec2 aCorner;
layout(location=1) in vec4 aSeed;      // x,y,z in the box + phase
uniform mat4 uVP; uniform vec3 uEye, uRight, uUp;
uniform float uTime, uKind, uBox, uFall;
uniform vec2 uWindV, uWindOff;
out float vT; out float vSeed;
void main(){
  vSeed = aSeed.w;
  // 1. a volume that FOLLOWS the eye, wrapped - a fixed count covers
  // any view, and turning never thins the fall
  vec3 p = aSeed.xyz;
  float fall = uFall * (0.72 + fract(vSeed*7.3)*0.6);
  // PROTO-9 (Mac: the wind should have a HEAVY impact on direction).
  // The drift was a tenth of the fall and the streaks stayed vertical.
  // Now the horizontal speed is a real fraction OF the fall - a gale
  // drives rain nearly sideways - and every drop takes a per-instance
  // gust so the sheet is not one rigid direction. The streak is then
  // stretched along the ACTUAL velocity, which is what makes a driven
  // rain read as driven rather than as a leaning texture.
  // PROTO-19 (2, Mac: the particles fall inverted when it first
  // starts). They were advected by wind multiplied by uTime - a CHANGING wind
  // multiplied by the page's whole uptime. uTime is tens of seconds,
  // so the smallest gust change moved every drop by metres at once,
  // and at the start, when the front is ramping the wind hardest, the
  // field lurched sideways and backwards faster than it fell: drops
  // visibly travelling the wrong way. The wind's displacement is
  // INTEGRATED on the CPU now and handed over as a distance already
  // travelled, so a change in the wind changes where drops go NEXT
  // and never where they have already been.
  float gust = 0.75 + fract(vSeed*3.7)*0.5;
  vec3 drift = vec3(uWindV.x, 0.0, uWindV.y) * gust;
  p += vec3(uWindOff.x, 0.0, uWindOff.y) * gust;
  p.y -= uTime * fall;
  p = mod(p - uEye + uBox*0.5, uBox) + uEye - uBox*0.5;
  // PROTO-14 (7, Mac: the particles show upright at the start instead
  // of coming down). The streak was oriented from a velocity whose
  // horizontal part is the wind - and the billboard's side vector came
  // from a cross product with the direction to the EYE, which goes
  // DEGENERATE for any drop near the eye line: a zero-length cross
  // normalises to NaN, the quad collapses, and what survives reads as
  // a standing sliver. Gravity now always dominates the orientation,
  // and the side vector falls back to a fixed axis when the cross is
  // too short to trust.
  vec3 vel = normalize(vec3(drift.x, -max(fall, 4.0), drift.z));
  float sz, len;
  if (uKind < 0.5) {
    // 2. a DROP is a streak along its own velocity, length = speed
    sz = 0.010 + fract(vSeed*13.1)*0.006;
    len = 0.06 + fall*0.030;
    // the streak's LENGTH is the true speed, so a driven drop is a
    // longer streak as well as a leaning one
    len *= length(vec3(drift.x, fall, drift.z)) / max(1.0, fall);
    p += vel * (aCorner.y-0.5) * len;
    vec3 toEye = uEye - p;
    vec3 c0 = cross(vel, toEye);
    vec3 side = length(c0) > 1e-4 ? normalize(c0) : vec3(1.0, 0.0, 0.0);
    p += side * (aCorner.x-0.5) * sz;
  } else {
    // 3. a FLAKE tumbles on its own phase, and faces the camera
    sz = 0.035 + fract(vSeed*11.7)*0.045;
    // a flake is LIGHT: the wind throws it much further than rain, and
    // its tumble rides on top of that
    float w1 = sin(uTime*1.1 + vSeed*24.0), w2 = cos(uTime*0.7 + vSeed*11.0);
    p += vec3(w1, 0.0, w2) * (0.55 + length(uWindV) * 0.35);
    p += (uRight*(aCorner.x-0.5) + uUp*(aCorner.y-0.5)) * sz;
  }
  vT = aCorner.y;
  gl_Position = uVP * vec4(p, 1.0);
}`,E+`
in float vT; in float vSeed;
uniform float uKind;
out vec4 o;
void main(){
  if (uKind < 0.5) {
    // a drop is bright at its head and fades along the streak
    float a = smoothstep(0.0,0.35,vT) * 0.42;
    o = vec4(vec3(0.72,0.78,0.86), a);
  } else {
    o = vec4(vec3(0.94,0.96,1.0), 0.72);
  }
}`),we=42,Te=[0,0],Ee=()=>Math.max(1.1,.64*(a.height/34)*1.12),De=null,Oe=0,ke=6;function Ae(e){let n=new Float32Array(e*4),r=2654435769,i=()=>(r^=r<<13,r^=r>>>17,r^=r<<5,r>>>=0,r/4294967296);for(let t=0;t<e;t++)n[t*4]=i()*we,n[t*4+1]=i()*we,n[t*4+2]=i()*we,n[t*4+3]=i();let a=t.createVertexArray();t.bindVertexArray(a);let o=new Float32Array([0,0,1,0,1,1,0,0,1,1,0,1]),s=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,s),t.bufferData(t.ARRAY_BUFFER,o,t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0);let c=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,c),t.bufferData(t.ARRAY_BUFFER,n,t.STATIC_DRAW),t.enableVertexAttribArray(1),t.vertexAttribPointer(1,4,t.FLOAT,!1,0,0),t.vertexAttribDivisor(1,1),De=a,Oe=e}Ae(42e3);var z=256,B=64,V=new Float32Array(z*z*4),H=new Uint8Array(z*z*4),je=t.createTexture(),U=[0,0];t.bindTexture(t.TEXTURE_2D,je),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,z,z,0,t.RGBA,t.UNSIGNED_BYTE,H),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE);var W=new Float32Array(z*z),Me=!1;function G(){let e=B/z;for(let t=0;t<z;t++)for(let n=0;n<z;n++){let r=U[0]+n*e,i=U[1]+t*e,a=Z(r,i),o=1.4,s=d(((Z(r+o,i)+Z(r-o,i)+Z(r,i+o)+Z(r,i-o))*.25-a)*1.7+.35,0,1),c=d(1-Math.hypot(Z(r+o,i)-Z(r-o,i),Z(r,i+o)-Z(r,i-o))/(2*o)*2.6,0,1);W[t*z+n]=s*.75+c*.25,K[t*z+n]=c}Me=!0}var K=new Float32Array(z*z);function Ne(e,t){let n=B/z,r=U[0]+e*n,i=U[1]+t*n,a=Z(r,i),o=1.4,s=(Z(r+o,i)+Z(r-o,i)+Z(r,i+o)+Z(r,i-o))*.25,c=d(1-Math.hypot(Z(r+o,i)-Z(r-o,i),Z(r,i+o)-Z(r,i-o))/(2*o)*2.6,0,1),l=t*z+e;K[l]=c,W[l]=d((s-a)*1.7+.35,0,1)*.75+c*.25}function Pe(e,t){if(!e&&!t||Math.abs(e)>=z||Math.abs(t)>=z)return;let n=e>0?0:255,r=e>0?z:-1,i=e>0?1:-1,a=t>0?0:255,o=t>0?z:-1,s=t>0?1:-1;for(let c=a;c!==o;c+=s){let a=c+t;for(let t=n;t!==r;t+=i){let n=t+e,r=c*z+t;if(n<0||n>=z||a<0||a>=z){W[r]=0,K[r]=0;continue}let i=a*z+n;W[r]=W[i],K[r]=K[i]}}}function Fe(e,t){if(Math.abs(e)>=z||Math.abs(t)>=z)G();else{if(e>0)for(let t=0;t<z;t++)for(let n=z-e;n<z;n++)Ne(n,t);if(e<0)for(let t=0;t<z;t++)for(let n=0;n<-e;n++)Ne(n,t);if(t>0)for(let e=z-t;e<z;e++)for(let t=0;t<z;t++)Ne(t,e);if(t<0)for(let e=0;e<-t;e++)for(let t=0;t<z;t++)Ne(t,e)}}function Ie(e,t,n,r){let i=B/z,a=Math.max(0,Math.floor((e-n-U[0])/i)),o=Math.min(255,Math.ceil((e+n-U[0])/i)),s=Math.max(0,Math.floor((t-n-U[1])/i)),c=Math.min(255,Math.ceil((t+n-U[1])/i));for(let l=s;l<=c;l++)for(let s=a;s<=o;s++){let a=U[0]+s*i,o=U[1]+l*i,c=Math.hypot(a-e,o-t);c>n||r(l*z+s,1-c/n)}}function Le(e,t){if(!e&&!t)return;if(Math.abs(e)>=z||Math.abs(t)>=z){V.fill(0);return}let n=e>0?0:255,r=e>0?z:-1,i=e>0?1:-1,a=t>0?0:255,o=t>0?z:-1,s=t>0?1:-1;for(let c=a;c!==o;c+=s){let a=c+t;for(let t=n;t!==r;t+=i){let n=t+e,r=(c*z+t)*4;if(n<0||n>=z||a<0||a>=z){V[r]=Ve,V[r+1]=Be,V[r+2]=0,V[r+3]=0;continue}let i=(a*z+n)*4;V[r]=V[i],V[r+1]=V[i+1],V[r+2]=V[i+2],V[r+3]=V[i+3]}}}var q=[0,0],Re=0,ze=!0,Be=0,Ve=0;function He(e,n,r,i,a){Me||G();let o=z*z;for(let t=0;t<o;t++){let n=t*4,o=V[n],s=V[n+1],c=V[n+2],l=V[n+3],u=W[t],d=K[t];if(r>0&&(o+=r*e*(.15+u*1.5)),i>0&&(s+=i*e*(.25+d*1.4)*(1-c*.45)),a>0&&s>0){let t=Math.min(s,a*e*.5*(.4+(1-d)*.8));s-=t,o+=t*.35,c=Math.max(0,c-a*e*.3)}let f=a*e*.16*(1.1-u*.6);o=Math.max(0,o-f),c=Math.max(0,c-e*(.015+i*.9)),l=Math.max(0,l-e*.004),V[n]=Math.min(1,o),V[n+1]=Math.min(1,s),V[n+2]=Math.min(1,c),V[n+3]=Math.min(1,l)}if(Math.hypot(n[0]-q[0],n[2]-q[1])>.75){Re+=1,q=[n[0],n[2]];let e=(Re%2?1:-1)*.22,t=n[0]+Math.cos(J.yaw)*e,r=n[2]-Math.sin(J.yaw)*e;Ie(t,r,.34,(e,t)=>{let n=e*4,r=t*.55,i=V[n+1]*r;V[n+1]-=i,V[n+2]=Math.min(1,V[n+2]+t*.8),V[n+3]=Math.min(1,V[n+3]+t*.5),V[n]=Math.max(0,V[n]-t*.35)}),ze=!0,Ie(t,r,.52,(e,t)=>{let n=e*4;t<.35&&(V[n+1]=Math.min(1,V[n+1]+(1-t)*.05))})}let s=0,c=0;for(let e=0;e<o;e++)s+=V[e*4+1],c+=V[e*4];if(Be=s/o,Ve=c/o,!(r<=0&&i<=0&&a<=0&&!ze)){ze=!1;for(let e=0;e<o;e++){let t=e*4;H[t]=V[t]*255,H[t+1]=V[t+1]*255,H[t+2]=V[t+2]*255,H[t+3]=V[t+3]*255}t.bindTexture(t.TEXTURE_2D,je),t.texSubImage2D(t.TEXTURE_2D,0,0,0,z,z,t.RGBA,t.UNSIGNED_BYTE,H)}}var J={x:0,z:0,yaw:.6,pitch:-.22,h:1.7},Y=null;e.addEventListener(`pointerdown`,e=>{Y={x:e.clientX,y:e.clientY,yaw:J.yaw,pitch:J.pitch}}),addEventListener(`pointerup`,()=>{Y=null}),addEventListener(`pointermove`,e=>{Y&&(J.yaw=Y.yaw+(e.clientX-Y.x)*.005,J.pitch=Math.max(-1.35,Math.min(1.35,Y.pitch+(e.clientY-Y.y)*.004)))});var Ue=new Set;addEventListener(`keydown`,e=>Ue.add(e.key.toLowerCase())),addEventListener(`keyup`,e=>Ue.delete(e.key.toLowerCase()));var We=(e,t)=>{let n=new Float32Array(16);for(let r=0;r<4;r++)for(let i=0;i<4;i++){let a=0;for(let n=0;n<4;n++)a+=e[n*4+i]*t[r*4+n];n[r*4+i]=a}return n},Ge=(e,t,n,r)=>{let i=1/Math.tan(e/2);return new Float32Array([i/t,0,0,0,0,i,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0])},Ke=(e,t,n)=>{let r=[t[0]-e[0],t[1]-e[1],t[2]-e[2]],i=Math.hypot(...r);r.forEach((e,t)=>r[t]=e/i);let a=[r[1]*n[2]-r[2]*n[1],r[2]*n[0]-r[0]*n[2],r[0]*n[1]-r[1]*n[0]],o=Math.hypot(...a);a.forEach((e,t)=>a[t]=e/o);let s=[a[1]*r[2]-a[2]*r[1],a[2]*r[0]-a[0]*r[2],a[0]*r[1]-a[1]*r[0]];return new Float32Array([a[0],s[0],-r[0],0,a[1],s[1],-r[1],0,a[2],s[2],-r[2],0,-(a[0]*e[0]+a[1]*e[1]+a[2]*e[2]),-(s[0]*e[0]+s[1]*e[1]+s[2]*e[2]),r[0]*e[0]+r[1]*e[1]+r[2]*e[2],1])},X=e=>{let t=e[0]*123.34,n=e[1]*456.21;t-=Math.floor(t),n-=Math.floor(n);let r=t*t+n*n+45.32;t+=r,n+=r;let i=t*n;return i-Math.floor(i)},qe=(e,t)=>{let n=Math.floor(e),r=Math.floor(t),i=e-n,a=t-r;i=i*i*(3-2*i),a=a*a*(3-2*a);let o=(e,t)=>X([e,t]);return(o(n,r)*(1-i)+o(n+1,r)*i)*(1-a)+(o(n,r+1)*(1-i)+o(n+1,r+1)*i)*a},Z=(e,t)=>qe(e*.02,t*.02)*7+qe(e*.055,t*.055)*2.4+qe(e*.15,t*.15)*.7,Je=performance.now(),Ye=0,Xe=0,Ze=-1e9,Qe=3e3;function $e(i){let o=Math.min(.05,(i-Je)/1e3);Je=i,Ye+=o,Xe++,Ye>.5&&(n(`fps`).textContent=`${Math.round(Xe/Ye)} fps  ·  ${(r.count/1e3).toFixed(0)}k blades`,Ye=0,Xe=0);let s=(Ue.has(`shift`)?26:9)*o;Ue.has(`w`)&&(J.x-=Math.sin(J.yaw)*s,J.z-=Math.cos(J.yaw)*s),Ue.has(`s`)&&(J.x+=Math.sin(J.yaw)*s,J.z+=Math.cos(J.yaw)*s);let c=e.width=e.clientWidth*devicePixelRatio|0,l=e.height=e.clientHeight*devicePixelRatio|0;t.viewport(0,0,c,l);let u=L[a.weather]||L.sunny,f=L[F.from]||L.sunny,p=P(F.t),m={n:u.n,kind:u.kind??0,fog:M(f.fog,u.fog,p),dim:M(f.dim,u.dim,p),wet:M(f.wet,u.wet,p),sky:N(f.sky,u.sky,p)};ge=a.frontS,F.tick(o);let h=F.sample(),g=i/1e3,_=.72+.2*Math.sin(g*.31)+.14*Math.sin(g*.83+1.7)+.1*Math.sin(g*2.1+.4),v=a.windDir*Math.PI/180+Math.sin(g*.07)*.35,y=a.wind*_,b={dir:[Math.cos(v),Math.sin(v)],speed:y,gust:_};Te[0]+=b.dir[0]*b.speed*.16*o,Te[1]+=b.dir[1]*b.speed*.16*o;let x=a.sun,S=ye(x),ee=d((Math.sin(x*Math.PI/180)+.1)*2.2,0,1),te=d((x+12)/16,0,1),C=[102,112,124],ne=[154,163,172],w=[.16*255,48.45,63.75],re=[17.85,22.95,33.15],ie=h.grey*(.35+.65*ee),T={zenith:N(S.zenith,C,ie),horizon:N(S.horizon,ne,ie),glow:S.glow,glowAmount:S.glowAmount*(1-h.grey*.7),stars:S.stars*(1-h.cover*.5)},E=S.glow,ce=N(w,N(h.lit,E,.25*(1-d(x/20,0,1))),te),k=N(re,h.shade,te),A=[(T.zenith[0]*.55+T.horizon[0]*.45)/255,(T.zenith[1]*.55+T.horizon[1]*.45)/255,(T.zenith[2]*.55+T.horizon[2]*.45)/255].map(e=>e*(1-h.grey*.35)+h.grey*.3),j=[T.glow[0]/255,T.glow[1]/255,T.glow[2]/255];Math.max(0,Math.sin(x*Math.PI/180));let fe=(e,t)=>{let n=e=>e-Math.floor(e),r=n(e*123.34),i=n(t*456.21),a=r*(r+45.32)+i*(i+45.32);return r+=a,i+=a,n(r*i)},me=(e,t)=>{let n=Math.floor(e),r=Math.floor(t),i=e-n,a=t-r;i=i*i*(3-2*i),a=a*a*(3-2*a);let o=fe(n,r),s=fe(n+1,r),c=fe(n,r+1),l=fe(n+1,r+1),u=o+(s-o)*i;return u+(c+(l-c)*i-u)*a},he=(e,t)=>{let n=0,r=.5,i=e,a=t;for(let e=0;e<5;e++){n+=r*me(i,a);let e=i*2.03+17.1;a=a*2.03+9.7,i=e,r*=.5}return n},_e=(e,t,n)=>{let r=d((n-e)/(t-e),0,1);return r*r*(3-2*r)},ve=(()=>{let e=[Math.cos(x*Math.PI/180)*.92,Math.sin(x*Math.PI/180),.3];if(e[1]<=0)return 0;let t=i/1e3,n=(n,r,i,a)=>{let o=1/(e[1]+.18);return _e(1-i,1-i+a,he(e[0]*o*n+r[0]*t,e[2]*o*n+r[1]*t))},r=n(.95,[h.wind[0]*.55,h.wind[1]*.55],h.cover*.75,h.soft*1.5),a=n(1.9,h.wind,h.cover,h.soft);return d(a+r*(1-a)*.7,0,1)})(),Ae=(a.weather===`thunder`?P(F.t):0)+(F.from===`thunder`?1-P(F.t):0);Ae>.35&&i-Ze>Qe&&(Ze=i,Qe=2200+Math.random()*7e3);let V=(i-Ze)/1e3,H=Ae>.35?Math.max(0,Math.exp(-V*5.5)*(V<.06?1:.55)*(1-V*.5))*Ae:0,W=m.sky.map((e,t)=>Math.min(1,e*(.55+.45*Math.sin(a.sun*Math.PI/180))+H*.55+(t===2?.02:0)));t.clearColor(W[0],W[1],W[2],1),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),t.enable(t.DEPTH_TEST);let Me=a.windDir*Math.PI/180,G=a.wind*.16,K=[Math.cos(Me)*G,Math.sin(Me)*G],Ne=a.sun*Math.PI/180,Ie=[Math.cos(Ne)*.92,Math.sin(Ne),.3],q=[J.x,Z(J.x,J.z)+J.h,J.z],Re=B/z,Ve=[U[0]+B/2,U[1]+B/2],Y=B/8,X=U;if(Math.abs(J.x-Ve[0])>Y||Math.abs(J.z-Ve[1])>Y){let e=Re*16;X=[Math.round((J.x-B/2)/e)*e,Math.round((J.z-B/2)/e)*e]}if(X[0]!==U[0]||X[1]!==U[1]){let e=Math.round((X[0]-U[0])/Re),t=Math.round((X[1]-U[1])/Re);Le(e,t),Pe(e,t),ze=!0,U=X,Fe(e,t)}let qe=a.weather===`rain`||a.weather===`thunder`?h.fall*(a.weather===`thunder`?1.1:.7):0,et=a.weather===`snow`?h.fall*.85:0,tt=d(a.warmth/100,0,1)*(.35+.65*Math.max(0,Math.sin(x*Math.PI/180)));He(Math.min(o,.05),q,qe,et,tt);let nt=[-Math.sin(J.yaw)*Math.cos(J.pitch),Math.sin(J.pitch),-Math.cos(J.yaw)*Math.cos(J.pitch)],rt=We(Ge(1.05,c/l,.1,600),Ke(q,[q[0]+nt[0],q[1]+nt[1],q[2]+nt[2]],[0,1,0]));t.useProgram(be),t.depthMask(!1),t.disable(t.DEPTH_TEST);let Q=(e,n)=>t.uniform1f(t.getUniformLocation(be,e),I(n)),$=(e,n)=>t.uniform3fv(t.getUniformLocation(be,e),xe(n)),it=(e,n)=>t.uniform4fv(t.getUniformLocation(be,e),Se(n));Q(`uYaw`,J.yaw),Q(`uPitch`,J.pitch),Q(`uTanHalfFov`,Math.tan(1.05/2)),Q(`uAspect`,c/l),$(`uZenith`,T.zenith.map(e=>e/255)),$(`uHorizon`,T.horizon.map(e=>e/255)),$(`uGlowColor`,T.glow.map(e=>e/255)),$(`uSunColor`,j),$(`uCloudLit`,ce.map(e=>e/255)),$(`uCloudShade`,k.map(e=>e/255)),$(`uFogColor`,W),$(`uSunDir`,Ie),Q(`uSunRadius`,.032),Q(`uSunVis`,+(Ie[1]>-.02)),Q(`uGlowAmount`,T.glowAmount),Q(`uStars`,T.stars);let at=i/1e3*.02,ot=(e,t)=>{let n=at+e;return[Math.cos(n)*.9,Math.sin(n),t]},st=ot(1.1,0),ct=ot(2.3,.22);it(`uMoonA`,[...st,.04]),it(`uMoonB`,[...ct,.021]),$(`uMoonAColor`,[211/255,154/255,134/255]),$(`uMoonBColor`,[233/255,230/255,220/255]);let lt=e=>e[1]>-.05?d(1-.9*ee,0,1)*(1-h.cover*.35):0;Q(`uMoonAVis`,lt(st)),Q(`uMoonBVis`,lt(ct)),Q(`uCloudCover`,h.cover),Q(`uCloudSoft`,h.soft),Q(`uTime`,i/1e3);let ut=Math.hypot(h.wind[0],h.wind[1]),dt=G>1e-4?[K[0]/G,K[1]/G]:[1,0];if(t.uniform2fv(t.getUniformLocation(be,`uWind`),new Float32Array([dt[0]*ut,dt[1]*ut])),Q(`uFogMix`,m.fog*.55),$(`uStarPole`,[0,.622244,.782823]),Q(`uStarAngle`,i/1e3*.02),Q(`uRetroStep`,a.retro?Math.PI/512:0),Q(`uRetroLevels`,a.retro?26:0),t.bindVertexArray(Ce),t.drawArrays(t.TRIANGLES,0,3),t.enable(t.DEPTH_TEST),t.depthMask(!0),t.useProgram(D),t.uniformMatrix4fv(t.getUniformLocation(D,`uVP`),!1,rt),t.uniform1f(t.getUniformLocation(D,`uTilePx`),a.tile),t.uniform1f(t.getUniformLocation(D,`uNew`),+!!a.newGround),t.uniform3fv(t.getUniformLocation(D,`uEye`),q),t.uniform3fv(t.getUniformLocation(D,`uSun`),Ie),t.uniform1f(t.getUniformLocation(D,`uDim`),(m.dim+H*.5)*(1-ve*.55)),t.uniform1f(t.getUniformLocation(D,`uFog`),m.fog),t.uniform1f(t.getUniformLocation(D,`uWet`),m.wet),t.uniform3fv(t.getUniformLocation(D,`uSky`),xe(W)),t.uniform3fv(t.getUniformLocation(D,`uAmb`),xe(A)),t.uniform3fv(t.getUniformLocation(D,`uSunCol`),xe(j)),t.uniform1f(t.getUniformLocation(D,`uCover2`),I(h.cover)),t.uniform1f(t.getUniformLocation(D,`uSoft2`),I(h.soft)),t.uniform1f(t.getUniformLocation(D,`uTime2`),g),t.uniform1f(t.getUniformLocation(D,`uRain`),I(qe>0?Math.min(1,qe*1.4):0)),t.uniform2fv(t.getUniformLocation(D,`uWind2`),Se([b.dir[0]*(.0016+b.speed*6e-5),b.dir[1]*(.0016+b.speed*6e-5)])),t.uniform2fv(t.getUniformLocation(D,`uFieldOrigin`),new Float32Array(U)),t.uniform1f(t.getUniformLocation(D,`uFieldM`),B),t.uniform1f(t.getUniformLocation(D,`uSnowGlobal2`),I(Be)),t.uniform1f(t.getUniformLocation(D,`uSnowFull`),I(Ee())),t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,je),t.uniform1i(t.getUniformLocation(D,`uField`),3),t.uniform1i(t.getUniformLocation(D,`uField2`),3),t.activeTexture(t.TEXTURE0),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,ae),t.uniform1i(t.getUniformLocation(D,`uTex`),0),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,oe),t.uniform1i(t.getUniformLocation(D,`uNrm`),1),t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,se),t.uniform1i(t.getUniformLocation(D,`uLow`),2),t.activeTexture(t.TEXTURE0),t.uniform2fv(t.getUniformLocation(D,`uLocalOff`),new Float32Array([0,0])),t.bindVertexArray(de),t.drawArrays(t.TRIANGLES,0,le.length/2),t.enable(t.POLYGON_OFFSET_FILL),t.polygonOffset(-1,-2),t.uniform2fv(t.getUniformLocation(D,`uLocalOff`),new Float32Array(U)),t.bindVertexArray(pe),t.drawArrays(t.TRIANGLES,0,ue.length/2),t.disable(t.POLYGON_OFFSET_FILL),a.grass&&(t.useProgram(O),t.enable(t.BLEND),t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA),t.uniformMatrix4fv(t.getUniformLocation(O,`uVP`),!1,rt),t.uniform1f(t.getUniformLocation(O,`uTime`),i/1e3),t.uniform1f(t.getUniformLocation(O,`uWind`),b.speed),t.uniform2fv(t.getUniformLocation(O,`uWindDir`),Se(b.dir)),t.uniform2fv(t.getUniformLocation(O,`uGFieldOrigin`),Se(U)),t.uniform1f(t.getUniformLocation(O,`uGFieldM`),B),t.uniform1f(t.getUniformLocation(O,`uSnowGlobal`),I(Be)),t.uniform1f(t.getUniformLocation(O,`uSnowFull`),I(Ee())),t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,je),t.uniform1i(t.getUniformLocation(O,`uGField`),3),t.activeTexture(t.TEXTURE0),t.uniform2fv(t.getUniformLocation(O,`uWindV`),new Float32Array(K)),t.uniform1f(t.getUniformLocation(O,`uRange`),a.range),t.uniform3fv(t.getUniformLocation(O,`uEye`),q),t.uniform3fv(t.getUniformLocation(O,`uSunDir`),Ie),t.uniform3fv(t.getUniformLocation(O,`uAmb`),xe(A)),t.uniform3fv(t.getUniformLocation(O,`uSunCol`),xe(j)),t.uniform1f(t.getUniformLocation(O,`uDim`),m.dim+H*.5),t.uniform1f(t.getUniformLocation(O,`uSunScale`),1),t.uniform3fv(t.getUniformLocation(O,`uMoonDir`),new Float32Array([0,1,0])),t.uniform1f(t.getUniformLocation(O,`uMoonScale`),0),t.uniform3fv(t.getUniformLocation(O,`uMoonCol`),new Float32Array([1,1,1])),t.bindVertexArray(r.vao),t.drawArraysInstanced(t.TRIANGLES,0,r.verts,r.count),t.disable(t.BLEND)),m.n>0&&h.fall>.01){t.useProgram(R),t.enable(t.BLEND),t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA),t.depthMask(!1);let e=[Math.cos(J.yaw),0,-Math.sin(J.yaw)];t.uniformMatrix4fv(t.getUniformLocation(R,`uVP`),!1,rt),t.uniform3fv(t.getUniformLocation(R,`uEye`),q),t.uniform3fv(t.getUniformLocation(R,`uRight`),new Float32Array(e)),t.uniform3fv(t.getUniformLocation(R,`uUp`),new Float32Array([0,1,0])),t.uniform1f(t.getUniformLocation(R,`uTime`),i/1e3),t.uniform1f(t.getUniformLocation(R,`uBox`),we);let n=u.kind===1?1.6:22,r=(L[F.from]||L.sunny).kind===1?1.6:22;t.uniform1f(t.getUniformLocation(R,`uFall`),M(r,n,P(F.t))),t.uniform1f(t.getUniformLocation(R,`uKind`),P(F.t)>.5?u.kind??0:(L[F.from]||L.sunny).kind??0),t.uniform2fv(t.getUniformLocation(R,`uWindV`),new Float32Array(K)),t.bindVertexArray(De),t.drawArraysInstanced(t.TRIANGLES,0,ke,Math.min(Oe,Math.round(m.n*h.fall))),t.depthMask(!0),t.disable(t.BLEND)}requestAnimationFrame($e)}requestAnimationFrame($e);