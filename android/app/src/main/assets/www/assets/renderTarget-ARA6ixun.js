var e=`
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
`,t=`
uniform float uDissolveCut;
void dissolveCut() {
  if (uDissolveCut > 0.0 && bayer4(gl_FragCoord.xy) + 0.03125 >= 1.0 - uDissolveCut) discard;
}
`,n=`
// A world-fixed cell: rings of constant elevation, each one stepRad tall,
// each holding as many cells as fit at one stepRad wide. No faces, so no
// edge; the ring count falls toward the pole, so no pinwheel either.
// cellOut is CONTINUOUS: floor() is the cell's id and fract() is where
// the fragment sits inside it.
// (The parameter is stepRad, not step: \`step\` is a GLSL built-in and
// shadowing it is a compile risk nothing here can test.)
vec3 ringSnap(vec3 dir, float stepRad, out vec2 cellOut) {
  float el = asin(clamp(dir.y, -1.0, 1.0));
  // The ring count is ROUNDED, never truncated. PI / stepRad lands exactly
  // on an integer here, and GLSL ES allows a divide to be 2.5 ULP out, so
  // floor() would answer 512 on one GPU and 511 on another.
  float rings = floor(3.14159265 / stepRad + 0.5);
  float ring = min(floor((el + 1.57079633) / stepRad), rings - 1.0);
  float elC = (ring + 0.5) * stepRad - 1.57079633;
  float ce = cos(elC);
  // As many cells as fit at one stepRad wide, ROUNDED TO A MULTIPLE OF
  // FOUR: the ordered dither is a 4x4 tile indexed by the cell, so a ring
  // whose count is not a multiple of 4 steps its Bayer phase across the
  // azimuth wrap - a dislocation running up the az = 0 meridian.
  float m = max(4.0, 4.0 * floor(6.28318531 * ce / stepRad * 0.25 + 0.5));
  // atan(0, 0) is UNDEFINED in GLSL and the exact zenith and nadir reach
  // it; a NaN there would poison the direction and the cell id both.
  float az = (dir.x == 0.0 && dir.z == 0.0) ? 0.0 : atan(dir.x, dir.z);
  az -= 6.28318531 * floor(az / 6.28318531);                 // [0, 2PI) - and the wrap is a cell boundary, not a seam
  float g = az * m / 6.28318531;
  float azC = (floor(g) + 0.5) * 6.28318531 / m;
  cellOut = vec2(g, ring + fract((el + 1.57079633) / stepRad));   // id and interior off ONE value, and the clamped top ring keeps its own id
  return vec3(sin(azC) * ce, sin(elC), cos(azC) * ce);       // already unit: ce is cos(elC)
}

${e}`,r=.46875,i=`
vec3 sdPixel(vec3 c, vec2 cell, float steps) {
  float l = max(max(c.r, c.g), c.b);
  if (l <= 1e-5) return vec3(0.0);
  float q = floor(l * steps + bayer4(cell) + 0.03125) / steps;
  return c * (q / l);
}
`,a=`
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
}`,o=`
uniform vec4 uHazeSky;   // BANTHA1: rgb the haze's colour, w its optical depth straight up from the eye (0 none)
float hazeSkyMix(float y) {
  if (uHazeSky.w <= 0.0) return 0.0;
  return 1.0 - exp(-uHazeSky.w / max(y, 0.004));
}
vec3 hazeSky(vec3 c, vec3 dir) { return mix(c, uHazeSky.rgb, hazeSkyMix(dir.y)); }`,s=`${a}
uniform vec3 uHazeEye;
float ringHaze(float m) { return 1.0 - (1.0 - m) * hazeAt(vWorld, uHazeEye); }`;function c(e,t,n,{filter:r=`LINEAR`,wrap:i=`CLAMP_TO_EDGE`,wrapS:a=i,wrapT:o=i,data:s=null}={}){let c=e.createTexture();return e.bindTexture(e.TEXTURE_2D,c),e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,t,n,0,e.RGBA,e.UNSIGNED_BYTE,s),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e[r]),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e[r]),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e[a]),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e[o]),e.bindTexture(e.TEXTURE_2D,null),{fbo:e.createFramebuffer(),tex:c,width:t,height:n,attached:!1}}function l(e,t){let n=e.createTexture();return e.bindTexture(e.TEXTURE_3D,n),e.texImage3D(e.TEXTURE_3D,0,e.RGBA8,t,t,t,0,e.RGBA,e.UNSIGNED_BYTE,null),e.texParameteri(e.TEXTURE_3D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_3D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_3D,e.TEXTURE_WRAP_S,e.REPEAT),e.texParameteri(e.TEXTURE_3D,e.TEXTURE_WRAP_T,e.REPEAT),e.texParameteri(e.TEXTURE_3D,e.TEXTURE_WRAP_R,e.REPEAT),e.bindTexture(e.TEXTURE_3D,null),{fbo:e.createFramebuffer(),tex:n,size:t}}var u=null;function d(e){u=e??null}function f(){return u}function p(e,t,n,r){e.bindFramebuffer(e.FRAMEBUFFER,t.fbo),t.attached||=(e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t.tex,0),!0),e.viewport(0,0,t.width,t.height),r(),e.bindFramebuffer(e.FRAMEBUFFER,u),e.viewport(n[0],n[1],n[2],n[3])}function m(e,t,n,r){e.bindFramebuffer(e.FRAMEBUFFER,t.fbo),e.framebufferTextureLayer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,t.tex,0,n),e.viewport(0,0,t.size,t.size),r()}function h(e,t,n){e.bindFramebuffer(e.FRAMEBUFFER,u),e.viewport(n[0],n[1],n[2],n[3]),e.bindTexture(e.TEXTURE_3D,t.tex),e.generateMipmap(e.TEXTURE_3D),e.bindTexture(e.TEXTURE_3D,null)}export{d as a,a as c,e as d,r as f,i as h,f as i,o as l,n as m,l as n,p as o,t as p,h as r,m as s,c as t,s as u};