// @ts-check
// TOWN POLITICS, THE HALL'S GROUND AND THE DEFENCES (Daggerfall Ultimate): where a settlement's hall and its lord's engines stand -
// level land by the town's edge, looked for a few places a frame - and the engines at work: a bolt, a flight of arrows, a stone,
// spikes and fire. The player's own shoot whoever is hostile near the town; another lord's shoot the player who storms it.
// Its rules are systems/politics/siegeLaw.js's, its list townPolitics.js ground()'s. Drawn and ticked by townWorksHost.js.
import { buildEngineModel } from '../world/townWorksModel.js';
import { registerCustomModel } from '../world/customModels.js';
import { localAabb, transformedAabb } from '../render/frustum.js';
import { trs } from '../world/mat4.js';
import { mix } from '../systems/cityEvents/cityEventLaw.js';
import { townGround } from '../systems/politics/townWorks.js';
import { APART_M, ENGINES, flightOf, isTrap, riseOf } from '../systems/politics/siegeLaw.js';
import { foesNear, holdFoe, hurt, localFoe } from '../combat/bunnyfall/kits/kitCore.js';
import { RAY_DISTANCE } from '../player/activate.js';

const BASE = 5960500, KINDS = /** @type {const} */ ([['ballista'], ['launcher'], ['catapult'], ['spikes'], ['spikes', true], ['fire'], ['bolt'], ['shaft'], ['stone']]);
const modelOf = (/** @type {string} */ id, up = false) => BASE + KINDS.findIndex((x) => x[0] === id && !!x[1] === up);
let registered = false;
export function registerEngines() { if (registered) return; registered = true; KINDS.forEach(([id, up], i) => registerCustomModel(BASE + i, () => buildEngineModel({ id, up: !!up }), () => true, { climateFree: true })); }
const SEEN_M = 160, TRIES = 5, LAND_CACHE_MAX = 16, FLAME = /** @type {[number, number]} */ ([210, 1]), RISES = [1.2, 2.4, 4], NAMES = /** @type {Record<string, string>} */ ({ ballista: 'Ballista', launcher: 'Arrow launcher', catapult: 'Catapult', spikes: 'Spike trap', fire: 'Fire trap' });
/** The yaw a model is turned to look along (dx, dz), to five degrees (world/mat4.js trs; homestead.js `turned` knows quarter turns alone). */
export const yawTo = (/** @type {number} */ dx, /** @type {number} */ dz) => (Math.round((Math.atan2(dx, dz) * 180) / Math.PI / 5) * 5 + 360) % 360;
/** Where round a town's edge the `i`th of `n` places is, `out` metres off it: [x, z]. */
export function edgeAt(/** @type {{ x0: number, x1: number, z0: number, z1: number }} */ r, /** @type {number} */ share, /** @type {number} */ out) {
  const w = r.x1 - r.x0, h = r.z1 - r.z0, d = (((share % 1) + 1) % 1) * 2 * (w + h);
  return d < w ? [r.x0 + d, r.z1 + out] : d < w + h ? [r.x1 + out, r.z1 - (d - w)] : d < 2 * w + h ? [r.x1 - (d - w - h), r.z0 - out] : [r.x0 - out, r.z0 + (d - 2 * w - h)];
}
let _ahead = /** @type {any} */ (null);
/** Clear ground in front of the player for an engine: { n, yaw } in natives, or null. */
export const engineLand = (/** @type {string} */ e) => _ahead?.(e) ?? null;

let _way = /** @type {any} */ (null);
/** From the player to the hall of the town they are at: { east, north, m }, or null while its ground is not found. */
export const hallWay = () => _way?.() ?? null;

/** @param {any} d what townWorksHost.js lends */
export function createSiegeHost({ host, camera, renderer, picture, posOf, span, taken, clock = () => performance.now() / 1000, rand = Math.random }) {
  const land = /** @type {Map<string, any>} */ (new Map()), models = /** @type {Map<number, any>} */ (new Map()), broken = /** @type {Set<string>} */ (new Set());
  let up = /** @type {Map<string, any>} */ (new Map()), shots = /** @type {any[]} */ ([]), flames = /** @type {any[]} */ ([]), here = /** @type {any} */ (null), last = 0, lookAt = 0, foeWas = /** @type {WeakMap<any, any>} */ (new WeakMap());
  let time = 0, before = NaN, askedAt = -Infinity, ground = /** @type {any} */ (null);
  const feetOf = () => camera?.()?.feet ?? null;
  function model(/** @type {number} */ id) {
    const m = models.get(id);
    if (m) return m.gpu ? m : null;
    const s = /** @type {any} */ ({ gpu: null }); models.set(id, s);
    Promise.resolve(host.meshes.getGpuMesh(id)).then((gpu) => { const cpu = host.meshes.cpuModels?.get?.(id); if (gpu && cpu?.positions) { s.cpu = cpu; s.box = localAabb(cpu.positions); s.gpu = gpu; } }).catch((e) => console.warn('[siege] model', e?.message ?? e));
    return null;
  }

  /** Nothing stands there: no road, water, rock or house. The world's own answer (`townGround().landOk`), else the homestead's. */
  const landOk = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => { const f = townGround()?.landOk ?? host.landOk; return !f || f(x, z, r); };
  // ---- the ground: the hall's, then each of the lord's engines', a few places a frame
  function* seek(/** @type {any} */ g, /** @type {any} */ rect) {
    const book = land.get(g.k), cx = (rect.x0 + rect.x1) / 2, cz = (rect.z0 + rect.z1) / 2, busy = taken();
    const facing = (/** @type {number} */ x, /** @type {number} */ z) => { const dx = cx - x, dz = cz - z; return Math.abs(dx) > Math.abs(dz) ? yawTo(Math.sign(dx), 0) : yawTo(0, Math.sign(dz)); };
    hall: for (const rise of RISES) for (let out = 13; out <= 85; out += 9) for (let i = 0; i < 24; i++) {
      yield;
      const [x, z] = edgeAt(rect, i / 24 + (g.seed % 97) / 97, out);
      if (busy.some((/** @type {number[]} */ p) => Math.hypot(p[0] - x, p[2] - z) < 24)) continue;
      const yaw = facing(x, z), s = span('hall', [x, 0, z], yaw, (/** @type {number} */ a, /** @type {number} */ b) => landOk(a, b, 3));
      if (!s || s.hi - s.lo > rise) continue;
      book.hall = { n: host.toNatives([x, s.hi, z]), yaw }; break hall;
    }
    const h = book.hall ? posOf(book.hall) : null, set = /** @type {number[][]} */ ([]);
    for (let e = 0; e < 7; e++) {
      spot: for (let i = 0; i < 40; i++) {
        yield;
        const [x, z] = edgeAt(rect, e / 7 + (mix(g.seed, e) % 100) / 900 + (i % 20) / 160, i < 20 ? 7 : 14), y = host.collider?.()?.heightAt?.(x, z);
        if (!Number.isFinite(y) || !landOk(x, z, 1.5) || (h && Math.hypot(h[0] - x, h[2] - z) < 15) || set.some((q) => Math.hypot(q[0] - x, q[1] - z) < APART_M * 2) || busy.some((/** @type {number[]} */ p) => Math.hypot(p[0] - x, p[2] - z) < 14)) continue;
        set.push([x, z]); book.spots.push({ n: host.toNatives([x, y, z]), yaw: (facing(x, z) + 180) % 360 }); break spot;
      }
    }
    book.done = true;
    book.gen = null;
  }
  _ahead = (/** @type {string} */ e) => {
    const c = camera?.(), col = host.collider?.(); if (!c?.feet || !col?.heightAt || !host.toNatives) return null;
    const dx = Math.sin(c.yaw ?? 0), dz = Math.cos(c.yaw ?? 0), far = isTrap(e) ? 2.4 : 3.2, x = c.feet[0] + dx * far, z = c.feet[2] + dz * far, y = groundAt(x, z, c.feet[1]);
    if (!Number.isFinite(y) || Math.abs(y - c.feet[1]) > 1.6) return null;
    const wall = col.raycast?.([c.feet[0], c.feet[1] + 1, c.feet[2]], [dx, 0, dz], far + 1);
    if (Number.isFinite(wall) && wall < far + 0.9) return null;
    if ([...up.values()].some((s) => Math.hypot(s.at[0] - x, s.at[2] - z) < APART_M)) return null;
    return { n: [...host.toNatives([x, y, z])], yaw: yawTo(dx, dz) };
  };
  _way = () => { const h = here && land.get(here.k)?.hall, p = h ? posOf(h) : null, f = feetOf(); return p && f ? { east: p[0] - f[0], north: p[2] - f[2], m: Math.hypot(p[0] - f[0], p[2] - f[2]) } : null; };
  /** The floor there: a street or a deck near the feet's height, else the land. */
  function groundAt(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y) {
    const col = host.collider?.(), d = col?.raycast?.([x, y + 1.7, z], [0, -1, 0], 3.6);
    return Number.isFinite(d) && d > 0.05 && d < 3.6 ? y + 1.7 - d : col?.heightAt?.(x, z);
  }

  // ---- shooting
  const eyeOf = (/** @type {any} */ s) => [s.at[0], s.at[1] + (s.e === 'catapult' ? 2.2 : 1.35), s.at[2]];
  function clear(/** @type {number[]} */ a, /** @type {number[]} */ b) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(d[0], d[1], d[2]); if (n < 1.6) return true;
    const dir = [d[0] / n, d[1] / n, d[2] / n], hit = host.collider?.()?.raycast?.([a[0] + dir[0] * 1.5, a[1] + dir[1] * 1.5, a[2] + dir[2] * 1.5], dir, n - 1.5);
    return !Number.isFinite(hit) || hit > n - 2;
  }
  function loose(/** @type {any} */ s, /** @type {any} */ x, /** @type {any} */ foe, /** @type {number} */ now) {
    const from = eyeOf(s), feet = foe ? foe.ai.feet : feetOf(), was = foeWas.get(foe ?? host), far = Math.hypot(feet[0] - from[0], feet[2] - from[2]), T = flightOf(s.e, far);
    const lead = foe && was ? Math.min(1, T) : 0, vx = was?.v?.[0] ?? 0, vz = was?.v?.[1] ?? 0;   // the player may step aside; a foe is led
    s.face = yawTo(feet[0] - from[0], feet[2] - from[2]);
    for (let i = 0; i < x.volley; i++) { const off = x.volley > 1 ? [(rand() - 0.5) * 2.6, (rand() - 0.5) * 2.6] : [0, 0]; shots.push({ e: s.e, x, from, to: [feet[0] + vx * lead + off[0], feet[1] + (x.splash ? 0.1 : 1), feet[2] + vz * lead + off[1]], t0: now + i * 0.06, T, far, foe, me: !foe }); }
  }
  function strike(/** @type {number[]} */ at, /** @type {any} */ x, /** @type {any} */ o) {   // harm where it lands
    const r = x.splash || 1.3;
    if (o.me) { const f = feetOf(); if (f && Math.hypot(f[0] - at[0], f[2] - at[2]) <= Math.min(r, 3) && Math.abs(f[1] - at[1]) < 3) townGround()?.hurt?.(x.me); return; }
    const hit = x.splash ? foesNear(at, r) : o.foe && !o.foe.dead && Math.hypot(o.foe.ai.feet[0] - at[0], o.foe.ai.feet[2] - at[2]) <= 1.6 ? [o.foe] : foesNear(at, r).slice(0, 1);
    for (const f of hit) { if (!localFoe(f)) continue; hurt(f, x.harm); if (x.hold) holdFoe(f, x.hold); }
  }
  function spring(/** @type {any} */ s, /** @type {any} */ x, /** @type {boolean} */ me, /** @type {number} */ now) { s.sprung = now; strike(s.at, x, { me }); if (s.e === 'fire') flames.push({ at: [...s.at], until: now + 2, batch: null }); }
  const hostile = (/** @type {any} */ f) => f.ai?.isHostile !== false && !f.townsfolk;

  function tick(ms = Date.now()) {
    const dt = Number.isFinite(before) ? Math.max(0, Math.min(0.25, (ms - before) / 1000)) : 0; before = ms;
    if (!townGround()?.paused?.()) time += dt;
    const now = time, feet = feetOf();
    if (!(ms - askedAt < 200)) { askedAt = ms; ground = townGround()?.ground?.(by(feet)) ?? null; }   // five times a second is enough to know whose land it is
    const g = ground;
    if (!g || !feet) { if (here) takeDown(); return; }
    if (here?.k !== g.k) takeDown();
    here = g;
    let book = land.get(g.k);
    if (book) {
      if (land.size > 1) { land.delete(g.k); land.set(g.k, book); }
    } else {
      if (now < lookAt) return; const rect = townGround().rect?.(); if (!rect) { lookAt = now + 1; return; }
      land.set(g.k, (book = { hall: null, spots: [], done: false, gen: null })); book.gen = seek(g, rect);
      while (land.size > LAND_CACHE_MAX) {
        const oldestKey = land.keys().next().value;
        if (oldestKey === g.k) break;
        const oldest = land.get(oldestKey);
        oldest?.gen?.return?.();
        if (oldest) oldest.gen = null;
        land.delete(oldestKey);
      }
    }
    if (!book.done && book.gen) {
      for (let i = 0; i < TRIES && !book.gen.next().done; i++);
      if (book.done) book.gen = null;
    }
    if (!g.war && broken.size) broken.clear();
    const want = (g.set ?? g.theirs.map((/** @type {string} */ e, /** @type {number} */ i) => ({ e, i, ...book.spots[i] }))).filter((/** @type {any} */ y) => y.n), keep = new Set();
    for (const y of want) {
      const key = `siege:${g.k}:${y.i}`, at = posOf(y); if (!at || broken.has(key) || Math.hypot(at[0] - feet[0], at[2] - feet[2]) > SEEN_M) continue;
      keep.add(key);
      let s = up.get(key);
      if (!s || s.e !== y.e) { if (s) unseat(s); up.set(key, (s = { key, e: y.e, i: y.i, ready: now + 1 + rand() * 2, sprung: -Infinity, face: null, col: null, colAt: null })); }
      s.at = at; if (s.yaw !== y.yaw) { s.yaw = y.yaw; s.face = null; s.colAt = null; }
      const m = model(modelOf(s.e)), col = host.collider?.();
      if (m && !isTrap(s.e) && col?.addMesh && !(s.col === col && s.colAt && Math.hypot(s.colAt[0] - at[0], s.colAt[1] - at[1], s.colAt[2] - at[2]) < 1e-3)) { unseat(s); col.addMesh(key, m.cpu.positions, m.cpu.indices, trs(at[0], at[1], at[2], 0, s.yaw, 0)); s.col = col; s.colAt = [...at]; }
    }
    for (const [k, s] of up) if (!keep.has(k)) { unseat(s); up.delete(k); }
    if (now - last >= 0.2) { const dtWas = now - last; last = now; work(g, feet, now, dtWas); }
    for (const s of shots) if (!s.done && now >= s.t0 + s.T) { s.done = true; strike(s.to, s.x, s); }
    shots = shots.filter((s) => !s.done);
    for (const f of flames) { if (now >= f.until) { if (f.batch) renderer?.destroyBillboardBatch?.(f.batch); f.over = true; } else if (!f.batch) { const p = picture(FLAME); if (p) { f.batch = renderer.createBillboardBatch(FLAME[0], FLAME[1], p, [[0, 0, 0]]); f.batch.frame = 0; f.batch.origin = f.at; } } }
    flames = flames.filter((f) => !f.over);
  }
  function work(/** @type {any} */ g, /** @type {number[]} */ feet, /** @type {number} */ now, /** @type {number} */ dt) {
    const own = !!g.set;
    if (!own && !g.war) return;
    if (own && up.size) for (const f of foesNear(feet, 90)) { const p = f.ai.feet, w = foeWas.get(f); foeWas.set(f, { p: [p[0], p[2]], v: w ? [(p[0] - w.p[0]) / dt, (p[2] - w.p[1]) / dt] : [0, 0] }); }
    for (const s of up.values()) {
      const x = /** @type {any} */ (ENGINES)[s.e];
      if (now < s.ready) continue;
      if (isTrap(s.e)) {
        const foes = own ? foesNear(s.at, x.near).filter(hostile) : [], me = !own && Math.hypot(feet[0] - s.at[0], feet[2] - s.at[2]) <= x.near && Math.abs(feet[1] - s.at[1]) < 1.2;
        if (foes.length || me) { s.ready = now + x.every; spring(s, x, me, now); }
        continue;
      }
      const near = own ? foesNear(s.at, x.reach).filter((f) => hostile(f) && Math.hypot(f.ai.feet[0] - s.at[0], f.ai.feet[2] - s.at[2]) >= (x.least ?? 0)) : [];
      const dist = (/** @type {number[]} */ p) => Math.hypot(p[0] - s.at[0], p[2] - s.at[2]);
      const foe = near.sort((a, b) => dist(a.ai.feet) - dist(b.ai.feet)).slice(0, 4).find((f) => s.e === 'catapult' || clear(eyeOf(s), [f.ai.feet[0], f.ai.feet[1] + 1, f.ai.feet[2]])) ?? null;
      if (foe) { s.ready = now + x.every; loose(s, x, foe, now); } else if (!own && dist(feet) <= x.reach && dist(feet) >= (x.least ?? 0) && (s.e === 'catapult' || clear(eyeOf(s), [feet[0], feet[1] + 1, feet[2]]))) { s.ready = now + x.every; loose(s, x, null, now); }
    }
  }
  function unseat(/** @type {any} */ s) { try { s.col?.removeBucket?.(s.key); } catch { /* the collider went with its scene */ } s.col = null; s.colAt = null; }
  /** The settlement whose hall or engines the player is still beside, though its land ends there. */
  function by(/** @type {number[]|null} */ f) { if (!here || !f) return null; const h = land.get(here.k)?.hall, p = h ? posOf(h) : null; return (p && Math.hypot(p[0] - f[0], p[2] - f[2]) < 70) || [...up.values()].some((s) => Math.hypot(s.at[0] - f[0], s.at[2] - f[2]) < 60) ? here.k : null; }
  function takeDown() { for (const s of up.values()) unseat(s); up.clear(); shots = []; for (const f of flames) if (f.batch) renderer?.destroyBillboardBatch?.(f.batch); flames = []; here = null; askedAt = -Infinity; }
  return {
    tick, takeDown, standing: () => up.size, shots: () => shots.length, book: (/** @type {string} */ k) => land.get(k) ?? null,
    /** The hall of the settlement underfoot, as townWorksHost.js stands its buildings. */
    hall() { const h = here && land.get(here.k)?.hall; if (!h) return null; const m = townGround()?.minute?.() ?? 720; return { key: `${here.k}:hall`, id: 'hall', town: here.k, level: 1, building: false, men: 0, hands: m >= 420 && m < 1200 ? 1 : 0, n: h.n, yaw: h.yaw }; },
    batches: () => flames.map((f) => f.batch).filter(Boolean),
    draw(/** @type {any} */ r, /** @type {any} */ seen) {
      const put = (/** @type {number} */ id, /** @type {any} */ m) => { const x = model(id); if (x) seen(r, transformedAabb(x.box, m), x.gpu, m); };
      for (const s of up.values()) put(modelOf(s.e, s.e === 'spikes' && time - s.sprung < 1.2), trs(s.at[0], s.at[1], s.at[2], 0, s.face ?? s.yaw, 0));
      for (const s of shots) {
        const at = (/** @type {number} */ u) => s.from.map((/** @type {number} */ v, /** @type {number} */ i) => v + (s.to[i] - v) * u + (i === 1 ? riseOf(s.e, s.far, u) : 0));
        const u = Math.max(0, Math.min(1, (time - s.t0) / s.T)), p = at(u); if (time < s.t0) continue;
        put(modelOf(s.e === 'ballista' ? 'bolt' : s.e === 'launcher' ? 'shaft' : 'stone'), trs(p[0], p[1], p[2], 0, yawTo(s.to[0] - s.from[0], s.to[2] - s.from[2]), 0));
      }
    },
    targets() { const f = feetOf(); return f ? [...up.values()].filter((s) => Math.hypot(s.at[0] - f[0], s.at[2] - f[2]) < 8).map((s) => { const w = isTrap(s.e) ? 0.8 : 0.9; return { key: s.key, aabb: { min: [s.at[0] - w, s.at[1] - 0.05, s.at[2] - w], max: [s.at[0] + w, s.at[1] + (isTrap(s.e) ? 0.2 : 1.7), s.at[2] + w] }, distance: RAY_DISTANCE, reach: 3 }; }) : []; },
    activate(/** @type {string} */ key) {
      const s = up.get(key); if (!s || !here) return false;
      if (here.war) { broken.add(key); unseat(s); up.delete(key); townGround()?.say?.(`You break the ${NAMES[s.e].toLowerCase()}.`); } else townGround()?.touch?.(here.k, s.i, s.e);
      return true;
    },
    hoverName: (/** @type {any} */ key) => (up.has(key) ? { title: NAMES[up.get(key).e] } : null),
  };
}
