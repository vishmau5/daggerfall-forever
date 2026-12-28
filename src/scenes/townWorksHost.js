// @ts-check
// TOWN POLITICS: the barracks and training grounds stood in the world (systems/politics/townWorks.js lists them, world/townWorksModel.js
// their shape), as the homestead stands its house (systems/gear/homestead.js, whose doors into the world these are): one model each,
// lent to the collider, the trees off its land, and a few of its soldiers before it. Also finds the land for a new one.
import { buildWorksModel, HALL_TABLE, WORKS_LAND, WORKS_POSTS } from '../world/townWorksModel.js';
import { registerCustomModel } from '../world/customModels.js';
import { localAabb, transformedAabb } from '../render/frustum.js';
import { drawnFlat } from '../characters/nudeFlats.js';
import { trs } from '../world/mat4.js';
import { turned, unturned } from '../systems/gear/homestead.js';
import { townWorks, townRiders, townGround, WORKS_IDS } from '../systems/politics/townWorks.js';
import { createSiegeHost, registerEngines } from './siegeHost.js';
import { RAY_DISTANCE } from '../player/activate.js';
const IDS = [...WORKS_IDS, 'hall'];   // the town hall stands as they do, and is nobody's to build
import { GLOBAL_SCALE } from '../player/activate.js';

const MODEL_BASE = 5960000, STAND_M = 260, RETRY_MS = 5000, RISES = [1.2, 2.2, 3.4], OVER = 0.15;
const idOf = (/** @type {any} */ w) => MODEL_BASE + IDS.indexOf(w.id) * 10 + (w.building && !w.level ? 0 : w.level + (w.id === 'training' ? (w.look || 0) * 100 : 0));   // a people's own training ground, by hundreds
let registered = false;
function register() {
  if (registered) return;
  registered = true;
  registerEngines();
  IDS.forEach((id, t) => { for (let level = 0; level <= 3; level++) registerCustomModel(MODEL_BASE + t * 10 + level, () => buildWorksModel({ id, level }), () => true, { climateFree: true }); });
  for (let look = 1; look <= 3; look++) for (let level = 1; level <= 3; level++) registerCustomModel(MODEL_BASE + WORKS_IDS.indexOf('training') * 10 + look * 100 + level, () => buildWorksModel({ id: 'training', level, look }), () => true, { climateFree: true });
}
let _seek = /** @type {any} */ (null);
/** Land for a new building near the player: { n, yaw } in natives, or null. The world's own answer, once it stands. */
export const seekWorksLand = (/** @type {import('../systems/politics/townWorks.js').WorksId} */ id) => _seek?.(id) ?? null;

/** `host` the homestead's own door into the world; `camera()` -> { feet }; the renderer's flats. @param {any} o */
export function createTownWorksHost({ host, camera, renderer, getTexture, uploadRecordFrame }) {
  register();
  const stood = /** @type {Map<string, any>} */ (new Map());
  /** Who stands at each: the castles' own guard, a horse, a hand. */
  const GUARD = drawnFlat(183, 3), HAND = drawnFlat(182, 20), HORSE = [201, 0];
  const FLAT = /** @type {Record<string, any>} */ ({ barracks: GUARD, training: GUARD, stable: HORSE, lumber: HAND, orchard: HAND, mine: HAND, hall: drawnFlat(182, 16) });
  const pics = /** @type {Map<string, any>} */ (new Map()), steeds = /** @type {Map<any, any>} */ (new Map());
  let list = /** @type {any[]} */ ([]), slowAt = -Infinity;
  const posOf = (/** @type {any} */ w) => { try { const p = host.fromNatives(w.n); return p && Number.isFinite(p[0] + p[2]) ? p : null; } catch { return null; } };
  /** The ground under a building's land: { lo, hi }, or null where it is not streamed in. */
  function span(/** @type {string} */ id, /** @type {number[]} */ at, /** @type {number} */ yaw, /** @type {((x: number, z: number) => boolean) | null} */ ok = null) {
    const col = host.collider?.(), [x0, x1, z0, z1] = /** @type {any} */ (WORKS_LAND)[id];
    if (!col?.heightAt) return null;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= 4; i++) for (let k = 0; k <= 4; k++) {
      const [dx, dz] = turned(yaw, x0 + ((x1 - x0) * i) / 4, z0 + ((z1 - z0) * k) / 4), x = at[0] + dx, z = at[2] + dz;
      if (ok && !ok(x, z)) return null;
      const y = col.heightAt(x, z);
      if (!Number.isFinite(y)) return null;
      lo = Math.min(lo, y); hi = Math.max(hi, y);
    }
    return { lo, hi };
  }
  const drop = (/** @type {string} */ k) => { const s = stood.get(k); if (!s) return; try { s.col?.removeBucket?.(`townworks:${k}`); } catch { /* the collider went with its scene */ } for (const b of s.men) renderer?.destroyBillboardBatch?.(b); stood.delete(k); };
  function picture(/** @type {any} */ [a, r]) {
    const k = `${a}_${r}`;
    if (pics.has(k)) return pics.get(k);
    pics.set(k, null);
    Promise.resolve(getTexture?.(a)).then((tex) => { if (!tex) return; uploadRecordFrame?.(a, r, 0); const z = tex.getSize(r); pics.set(k, { w: z.width * GLOBAL_SCALE, h: z.height * GLOBAL_SCALE }); }).catch((e) => console.warn('[town works] picture', e?.message ?? e));
    return null;
  }
  /** The horses under a battle's horsemen, moved with them. */
  function ride() {
    const all = townRiders();
    if (!all.length && !steeds.size) return;
    for (const [f, b] of steeds) if (!all.includes(f)) { renderer?.destroyBillboardBatch?.(b); steeds.delete(f); }
    const p = all.length ? picture(HORSE) : null;
    if (!p) return;
    for (const f of all) {
      const at = f.ai?.feet;
      if (!at) continue;
      let b = steeds.get(f);
      if (!b) { b = renderer.createBillboardBatch(HORSE[0], HORSE[1], p, [[0, 0, 0]]); b.frame = 0; steeds.set(f, b); }
      const eye = camera?.()?.feet ?? at, dx = eye[0] - at[0], dz = eye[2] - at[2], d = Math.hypot(dx, dz) || 1;
      b.origin = [at[0] + (dx / d) * 0.12, at[1], at[2] + (dz / d) * 0.12];   // a hand's breadth nearer the eye, so the saddle hides the rider's legs
    }
  }
  function load(/** @type {any} */ s, /** @type {number} */ id, /** @type {number} */ now) {
    if (s.modelId === id || s.loading === id || (s.failed === id && now < s.retryAt)) return;
    s.loading = id;
    Promise.resolve(host.meshes.getGpuMesh(id)).then((gpu) => {
      if (s.loading !== id) return;
      s.loading = null;
      const cpu = host.meshes.cpuModels?.get?.(id) ?? null;
      if (!gpu || !cpu?.positions) { s.failed = id; s.retryAt = now + RETRY_MS; return; }
      s.mod = { gpu, cpu, box: localAabb(cpu.positions) }; s.modelId = id; s.colAt = null;
    }).catch((e) => { s.loading = null; s.failed = id; s.retryAt = now + RETRY_MS; console.warn('[town works] model', e?.message ?? e); });
  }
  function seat(/** @type {any} */ s, /** @type {any} */ w) {   // the collider, and the men, where it stands now
    const col = host.collider?.(), was = s.colAt, at = s.at;
    if (s.mod && col?.addMesh && !(s.col === col && was && Math.abs(was[0] - at[0]) < 5e-4 && Math.abs(was[1] - at[1]) < 5e-4 && Math.abs(was[2] - at[2]) < 5e-4)) {
      try { s.col?.removeBucket?.(`townworks:${w.key}`); } catch { /* as above */ }
      col.addMesh(`townworks:${w.key}`, s.mod.cpu.positions, s.mod.cpu.indices, trs(at[0], at[1], at[2], 0, w.yaw, 0));
      s.col = col; s.colAt = [...at];
      const feet = camera?.()?.feet, L = /** @type {any} */ (WORKS_LAND)[w.id];
      if (feet) { const [x, z] = unturned(w.yaw, feet[0] - at[0], feet[2] - at[2]); if (x > L[0] && x < L[1] && z > L[2] && z < L[3] && feet[1] < at[1] - 0.05 && feet[1] > at[1] - 6) host.liftPlayer?.([feet[0], at[1] + 0.05, feet[2]]); }
    }
    const n = w.building && !w.level ? 0 : Math.min(/** @type {any} */ (WORKS_POSTS)[w.id].length, w.hands ?? Math.ceil(w.men / 4)), flat = FLAT[w.id], key = `${n}|${at.join()}`;
    if (s.menKey === key) return;
    const p = n ? picture(flat) : null;
    if (n && !p) return;
    for (const b of s.men) renderer?.destroyBillboardBatch?.(b);
    s.menKey = key;
    s.men = /** @type {any} */ (WORKS_POSTS)[w.id].slice(0, n).map((/** @type {number[]} */ q) => { const [dx, dz] = turned(w.yaw, q[0], q[2]), b = renderer.createBillboardBatch(flat[0], flat[1], p, [[at[0] + dx, at[1], at[2] + dz]]); b.frame = 0; return b; });
  }
  function tick(now = Date.now()) {
    const feet = camera?.()?.feet;
    if (!feet) return;
    ride();
    siege.tick(now);
    const slow = now - slowAt >= 700;
    if (slow) {
      slowAt = now; list = townWorks(); const h = siege.hall(); if (h) list = [...list, h];
      const keys = new Set(list.map((w) => w.key));
      for (const k of [...stood.keys()]) if (!keys.has(k)) drop(k);
    }
    for (const w of list) {
      const at = posOf(w);
      if (!at || Math.hypot(at[0] - feet[0], at[2] - feet[2]) > STAND_M) { drop(w.key); continue; }
      let s = stood.get(w.key);
      if (!s) { const g = span(w.id, at, w.yaw); if (!g) continue; stood.set(w.key, s = { at, dy: g.hi + OVER - at[1], mod: null, modelId: null, loading: null, col: null, colAt: null, men: [], menKey: '' }); }
      else if (slow) { const g = span(w.id, at, w.yaw); if (g) s.dy = g.hi + OVER - at[1]; }
      s.at = [at[0], at[1] + s.dy, at[2]];   // `dy`: the ground's own height there, beside the one it was raised at
      load(s, idOf(w), now);
      seat(s, w);
      if (slow && s.mod) { const L = /** @type {any} */ (WORKS_LAND)[w.id]; host.clearTrees?.(`townworks:${w.key}`, s.at, (/** @type {number} */ x, /** @type {number} */ z) => { const [lx, lz] = unturned(w.yaw, x - s.at[0], z - s.at[2]); return lx > L[0] - 1 && lx < L[1] + 1 && lz > L[2] - 1 && lz < L[3] + 4; }); }
    }
  }
  /** The nearest clear, level land round the player: rings outward, facing back at them. */
  _seek = (/** @type {import('../systems/politics/townWorks.js').WorksId} */ id) => {
    const feet = camera?.()?.feet;
    if (!feet || !host.toNatives) return null;
    const taken = townWorks().map(posOf).filter(Boolean);
    for (const rise of RISES) for (let r = 16; r <= 200; r += 12) for (let i = 0; i < 16; i++) {   // the levellest first
      const a = (i / 16) * Math.PI * 2, at = [feet[0] + Math.cos(a) * r, 0, feet[2] + Math.sin(a) * r];
      if (taken.some((p) => Math.hypot(p[0] - at[0], p[2] - at[2]) < 28)) continue;
      const dx = feet[0] - at[0], dz = feet[2] - at[2], yaw = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 90 : 270) : dz > 0 ? 0 : 180;
      const [fx, fz] = turned(yaw, 0, 1), front = fx * dx + fz * dz > 0 ? yaw : (yaw + 180) % 360;
      const g = span(id, at, front, (x, z) => !host.landOk || host.landOk(x, z, 3));
      if (!g || g.hi - g.lo > rise) continue;
      const n = host.toNatives([at[0], g.hi, at[2]]);
      return { n: [n[0], n[1], n[2]], yaw: front };
    }
    return null;
  };
  const siege = createSiegeHost({ host, camera, renderer, picture, posOf, span, taken: () => townWorks().map(posOf).filter(Boolean) });
  return {
    tick,
    /** The ledger's table, and the engines within reach. */
    targets() {
      const out = siege.targets(), feet = camera?.()?.feet;
      for (const w of list) {
        const s = w.id === 'hall' ? stood.get(w.key) : null;
        if (!s?.mod || !feet || Math.hypot(s.at[0] - feet[0], s.at[2] - feet[2]) > 14) continue;
        const [dx, dz] = turned(w.yaw, HALL_TABLE.at[0], HALL_TABLE.at[2]), [hw, hd] = w.yaw % 180 ? [HALL_TABLE.half[1], HALL_TABLE.half[0]] : HALL_TABLE.half, x = s.at[0] + dx, z = s.at[2] + dz;
        out.push({ key: `townhall:${w.town}`, aabb: { min: [x - hw, s.at[1], z - hd], max: [x + hw, s.at[1] + HALL_TABLE.high, z + hd] }, distance: RAY_DISTANCE, reach: 3.4 });
      }
      return out;
    },
    activate(/** @type {any} */ key) {
      if (typeof key !== 'string') return false;
      if (key.startsWith('townhall:')) { townGround()?.open(key.slice(9)); return true; }
      return siege.activate(key);
    },
    hoverName: (/** @type {any} */ key) => (typeof key === 'string' && key.startsWith('townhall:') ? { title: 'Town ledger' } : siege.hoverName(key)),
    resync() { for (const w of list) { const s = stood.get(w.key), at = s && posOf(w); if (at) { s.at = [at[0], at[1] + s.dy, at[2]]; seat(s, w); } } },
    takeDown() { siege.takeDown(); for (const k of [...stood.keys()]) drop(k); for (const b of steeds.values()) renderer?.destroyBillboardBatch?.(b); steeds.clear(); },
    draw(/** @type {any} */ r, /** @type {any} */ seen) { siege.draw(r, seen); for (const w of list) { const s = stood.get(w.key); if (!s?.mod) continue; const m = trs(s.at[0], s.at[1], s.at[2], 0, w.yaw, 0); seen(r, transformedAabb(s.mod.box, m), s.mod.gpu, m); } },
    batches: () => [...[...stood.values()].flatMap((s) => s.men), ...steeds.values(), ...siege.batches()],
    standing: () => stood.size,
  };
}
