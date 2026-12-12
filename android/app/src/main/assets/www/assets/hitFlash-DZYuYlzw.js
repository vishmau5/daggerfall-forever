var e=.3,t=.85;function n(e){return!(e>=0)||e>=.3?0:e<=.08?t:t*(1-(e-.08)/.21999999999999997)}function r(e,t){e&&Number.isFinite(t)&&(e._hfCritAt=t)}function i(e,t){if(!e)return 0;let r=e.entity?.health;if(Number.isFinite(r)&&(e._hfSeen!=null&&t-e._hfSeen<=.5&&e._hfHp!=null&&r<e._hfHp&&(e._hfAt=t),e._hfHp=r,e._hfSeen=t),e._hfCritAt!=null){let n=t-e._hfCritAt;if(n>=0&&n<.075)return 1+.85*(1-n/.075)}return e._hfAt==null?0:n(t-e._hfAt)}function a(e,t){if(!e)return;let n=t>0?t:0;(e.hitFlash||0)!==n&&(e.hitFlash=n)}var o=`
vec3 hitFlashLit(vec3 lit, vec3 albedo, float k) {
  if (k <= 0.0) return lit;
  const vec3 LUM = vec3(0.299, 0.587, 0.114);
  float l = dot(albedo, LUM);
  if (k > 1.0) {
    float ck = clamp(k - 1.0, 0.0, 1.0);
    vec3 gold = vec3(1.0, 0.94, 0.72) * max(dot(lit, LUM) * 1.65, 0.65 + 0.8 * l);
    return mix(lit, gold, ck);
  }
  // as bright as the sprite already is in strong light, never darker than a glow in the dark (a dungeon's foe)
  vec3 red = vec3(1.0, 0.09, 0.06) * max(dot(lit, LUM) * 1.5, 0.45 + 0.8 * l);
  return mix(lit, red, clamp(k, 0.0, 1.0));
}`;function s(e,t,n){return e?(e.hurt&&=(e.hurtUntil=n+.35,!1),e.hurtUntil&&t?.state===`hurt`&&(e.hurtUntil=0),!!e.hurtUntil&&n<e.hurtUntil):!1}var c=`
const vec3 ELITE_GOLD = vec3(1.0, 0.68, 0.16);
const vec3 ELITE_RIM = vec3(0.35, 0.75, 1.0);   // the outline: a bright blue
// EXACT TEXELS (Mac's screenshot, 2026-10-01: thin lines over an elite's corpse): the sprites are MIPMAPPED and wrap
// REPEAT, so a filtered texture() read just past the top edge blended in the opaque BOTTOM row (a body lying on the
// floor is opaque all along it) and drew a line the corpse's width. The outline and the embers now read the base
// level's own texels with texelFetch - no filtering, no mip, no wrap; outside the sprite is empty.
float eliteAlphaAt(sampler2D t, ivec2 p) {
  ivec2 ts = textureSize(t, 0);
  if (p.x < 0 || p.y < 0 || p.x >= ts.x || p.y >= ts.y) return 0.0;
  return texelFetch(t, p, 0).a;
}
// THE OUTLINE'S WIDTH (Mac: "make it like it was before without lines"): every texel within 2 of the silhouette
// (dx*dx + dy*dy <= 4) - the eight round it plus a second texel straight out on each axis, the ~1.5-texel weight
// the filtered reads used to give it, now from exact texels.
float eliteRim(sampler2D t, vec2 uv) {
  ivec2 p = ivec2(floor(uv * vec2(textureSize(t, 0))));
  for (int dy = -2; dy <= 2; dy++) {
    for (int dx = -2; dx <= 2; dx++) {
      if ((dx == 0 && dy == 0) || dx * dx + dy * dy > 4) continue;
      if (eliteAlphaAt(t, p + ivec2(dx, dy)) >= 0.5) return 1.0;
    }
  }
  return 0.0;
}
// THE OUTLINE'S PULSE (Mac: "the outline to have the same effect as yellow just more visible and the max brightness it
// should reach is what we have right now"): it breathes with the body's warmth, on the same pulse (k 0.55..1) but
// deeper - from a dim blue at the pulse's low to the outline's full brightness at its peak, and never past it.
// A corpse's batch is static - nothing writes its pulse each frame - so a NEGATIVE glow carries its phase instead
// (-0.05..-1) and the shader runs the same pulse off the clock (Mac: "corpses need to pulse too").
// STAFF-EVENT: a staff event's MINI BOSS glows YELLOW - its glow is an elite's past STAFF_BOSS_GLOW (systems/eliteFoes.js), kept through the pulse here
// so the colour reads it: a living one's 2.55..3, a corpse's -2.05..-3.
const vec3 STAFF_BOSS_RIM = vec3(1.0, 0.82, 0.18);   // the outline: a bright yellow
float eliteRimK(float g, float secs) {
  if (g > 0.0) return g;
  float boss = -g >= 2.0 ? 2.0 : 0.0;
  return boss + 0.775 + 0.225 * sin(secs * 3.2 + (-g - boss) * 6.2831853);
}
vec3 eliteRimColor(float k) {
  bool boss = k >= 2.0;
  if (boss) k -= 2.0;
  vec3 full = min((boss ? STAFF_BOSS_RIM : ELITE_RIM) * 2.0, vec3(1.0));   // the brightest it reaches: the outline as it was
  float s = clamp((k - 0.55) / 0.45, 0.0, 1.0);
  return full * mix(0.4, 1.0, s);
}
// THE EMBERS (Mac: "make the outline flow into the air a bit ... pixels that fly in the air"): single pixels of the
// outline's colour rising off the top of the silhouette. Each texel column holds at most one ember a cycle; whether it
// burns, how fast it climbs and when it starts are hashes of the column and the cycle, so nothing is stored and nothing
// is sent online. A fragment finds the body under it by scanning down its own column (a transparent elite fragment only).
const float ELITE_RISE = 18.0;   // how high an ember climbs, texels
float eliteHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float eliteEmber(sampler2D t, vec2 uv, float secs) {
  vec2 ts = vec2(textureSize(t, 0));
  vec2 tp = floor(uv * ts);
  // straight up its own column: a sideways sway mapped two columns onto one ember and drew short dashes
  float c = tp.x;
  float d = -1.0;
  for (int i = 1; i <= 18; i++) {
    float y = tp.y - float(i);
    if (y < 0.0) break;
    if (eliteAlphaAt(t, ivec2(int(c), int(y))) >= 0.5) { d = float(i); break; }   // exact texels (see eliteAlphaAt)
  }
  if (d < 3.0) return 0.0;   // nothing below in reach, or this texel is the rim's (2 wide)
  float speed = 5.0 + 7.0 * eliteHash(vec2(c, 1.7));   // texels a second
  float cyc = secs * speed / ELITE_RISE + eliteHash(vec2(c, 9.1));
  float n = floor(cyc);
  if (eliteHash(vec2(c, n + 3.0)) > 0.3) return 0.0;   // most columns rest this cycle
  float h = 3.0 + floor(fract(cyc) * ELITE_RISE);
  if (d != h) return 0.0;
  return 1.0 - fract(cyc);   // fades as it climbs
}
// A NEGATIVE glow is an elite's corpse: the rim alone at |k| - no embers, no gold (systems/eliteFoes.js).
// The body (Mac: "the yellow glow is too much make the enemy glow from normal to a bit yellow"): the pulse runs from
// the sprite's own colours (k at its low, 0.55) to a light yellow warmth (k at 1) - a tint, never a wash.
vec3 eliteGlowLit(vec3 lit, vec3 albedo, float k) {
  if (k <= 0.0) return lit;
  if (k >= 2.0) k -= 2.0;   // STAFF-EVENT: a mini boss's pulse, warmed as an elite's
  const vec3 LUM = vec3(0.299, 0.587, 0.114);
  float l = dot(albedo, LUM);
  float s = clamp((k - 0.55) / 0.45, 0.0, 1.0);
  return lit * mix(vec3(1.0), vec3(1.10, 1.04, 0.82), s) + ELITE_GOLD * (0.035 * s * l);
}`,l=`
vec3 glintRimColor(vec4 g) { return min(g.rgb * (0.55 + 0.75 * g.a), vec3(1.0)); }
vec3 glintLit(vec3 lit, vec3 albedo, vec4 g) {
  if (g.a <= 0.0) return lit;
  const vec3 LUM = vec3(0.299, 0.587, 0.114);
  float l = dot(albedo, LUM);
  vec3 c = g.rgb * max(dot(lit, LUM) * 1.4, 0.35 + 0.8 * l);
  return mix(lit, c, clamp(g.a, 0.0, 1.0) * 0.45);
}`,u=Object.freeze([.001,.001,.001,.001]);function d(e,t){if(!e)return;let n=e.glint;!t||!(t[3]>0)?n&&(e.glint=void 0):n&&n[0]===t[0]&&n[1]===t[1]&&n[2]===t[2]&&n[3]===t[3]||(n?(n[0]=t[0],n[1]=t[1],n[2]=t[2],n[3]=t[3]):e.glint=[t[0],t[1],t[2],t[3]])}var f=-1/0,p=!1;function m(e=Date.now()){if(e-f<1e3)return p;f=e;try{p=!!globalThis.matchMedia?.(`(prefers-reduced-motion: reduce)`)?.matches}catch{p=!1}return p}export{u as a,r as c,d,a as f,e as i,m as l,l as n,i as o,o as r,n as s,c as t,s as u};