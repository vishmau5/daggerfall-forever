// @ts-check
// WHAT A STORY LEAVES STANDING, IN THE WORLD (world/storyModels.js the shapes): the town underfoot marked by the state it is in (townPolitics.js look) -
// one mesh laid at its own doors, drawn at once - and the camp a prisoner wakes in (downfallHost.js), with its tents and its fire. Ticked and drawn by
// camps.js beside the town's own works.
import { buildPrisonCamp, buildTownMarks, CAMP } from '../world/storyModels.js';
import { registerCustomModel } from '../world/customModels.js';
import { localAabb, transformedAabb } from '../render/frustum.js';
import { GLOBAL_SCALE } from '../player/activate.js';
import { trs } from '../world/mat4.js';
import { turned, unturned } from '../systems/gear/homestead.js';
import { TENT_MODEL, FIRE_FLAT } from '../systems/survival/camp.js';

const BASE = 5980000, CAMP_ID = BASE, TOWNS = BASE + 10, FLAMES_MOST = 7, GONE_M = 220;
let _next = TOWNS, _kept = /** @type {Map<string, any>} */ (new Map());   // a town's mesh by what it was made of: the renderer keeps a model by its id
let _town = /** @type {any} */ (null), _seek = /** @type {any} */ (null), _camp = /** @type {any} */ (null);
/** The world's own answer to "which town, and how does it look": { key, look, seed, fresh, origin(), doors() } or null. */
export const setStoryTown = (/** @type {any} */ fn) => { _town = fn; };
/** Land for a prisoner's camp near the player: { n, yaw, orc }, stood from now on; or null. */
export const pitchPrison = (/** @type {boolean} */ orc, /** @type {any} */ loose = null) => (_camp = _seek?.(orc, loose) ?? null);
export const standPrison = (/** @type {any} */ c) => { _camp = c; };
/** The cages my friends sit in, by who: [{ n, yaw, orc }]. */
export const friendPrisons = (/** @type {any[]} */ l) => { _theirs = l; };
let _theirs = /** @type {any[]} */ ([]);
/** A point of the camp's own frame, in the scene. */
export const campPoint = (/** @type {readonly number[]} */ p) => _point?.(p) ?? null;
let _point = /** @type {any} */ (null);

/** @param {any} o as townWorksHost.js */
export function createStoryScenes({ host, camera, renderer, getTexture, uploadRecordFrame }) {
  for (const orc of [0, 1]) registerCustomModel(CAMP_ID + orc, () => buildPrisonCamp({ orc: !!orc }), () => true, { climateFree: true });
  const models = /** @type {Map<number, any>} */ (new Map());
  let marks = /** @type {any} */ (null), prison = /** @type {any} */ (null), theirs = /** @type {Map<any, any>} */ (new Map()), fire = /** @type {any} */ (undefined), slowAt = -Infinity, t0 = 0;
  /** A model, once it is up. */
  function model(/** @type {number} */ id) {
    if (models.has(id)) return models.get(id);
    models.set(id, null);
    Promise.resolve(host.meshes.getGpuMesh(id)).then((gpu) => { const cpu = host.meshes.cpuModels?.get?.(id) ?? null; if (gpu && cpu?.positions) models.set(id, { gpu, cpu, box: localAabb(cpu.positions) }); else models.delete(id); }).catch((e) => { console.warn('[story] model', e?.message ?? e); });
    return null;
  }
  function flame() {
    if (fire !== undefined) return fire;
    fire = null;
    Promise.resolve(getTexture?.(FIRE_FLAT.archive)).then((tex) => { if (!tex) return; const n = tex.getFrameCount?.(FIRE_FLAT.record) ?? 1; for (let i = 0; i < n; i++) uploadRecordFrame?.(FIRE_FLAT.archive, FIRE_FLAT.record, i); const z = tex.getSize(FIRE_FLAT.record); fire = { n, size: { w: z.width * GLOBAL_SCALE, h: z.height * GLOBAL_SCALE } }; }).catch(() => {});
    return null;
  }
  const flames = (/** @type {any} */ s, /** @type {number[][]} */ at) => {   // one batch, about its own origin
    if (s.flames || !at.length) return;
    const f = flame(); if (!f) return;
    s.flames = renderer.createBillboardBatch(FIRE_FLAT.archive, FIRE_FLAT.record, f.size, at); s.flames.frame = 0;
  };
  const unseat = (/** @type {any} */ s, /** @type {string} */ key) => { try { s.col?.removeBucket?.(key); } catch { /* the collider went with its scene */ } s.col = null; };
  function seat(/** @type {any} */ s, /** @type {string} */ key, /** @type {any} */ mesh, /** @type {number[]} */ at, /** @type {any} */ m) {
    const col = host.collider?.(), was = s.colAt;
    if (!mesh || !col?.addMesh || (s.col === col && was && Math.abs(was[0] - at[0]) < 5e-4 && Math.abs(was[1] - at[1]) < 5e-4 && Math.abs(was[2] - at[2]) < 5e-4)) return false;
    unseat(s, key); col.addMesh(key, mesh.positions, mesh.indices, m); s.col = col; s.colAt = [...at];
    return true;
  }
  const dropTown = () => { if (!marks) return; unseat(marks, 'story:town'); if (marks.flames) renderer?.destroyBillboardBatch?.(marks.flames); marks = null; };
  const down = (/** @type {any} */ q) => { for (const x of q.parts) unseat(x, x.key); if (q.flames) renderer?.destroyBillboardBatch?.(q.flames); };
  const dropCamp = () => { if (prison) down(prison); prison = null; };

  function town() {
    const w = _town?.() ?? null, key = w && `${w.key}|${w.look}|${w.seed}`;
    if (marks && marks.key !== key) dropTown();
    if (!w || marks) return;
    let k = _kept.get(key);
    if (!k) {
      const doors = w.doors(); if (!doors?.length) return;
      const made = buildTownMarks({ look: w.look, seed: w.seed, doors });
      k = made ? { id: _next++, made, fires: doors.slice().sort((/** @type {any} */ a, /** @type {any} */ b) => ((a.at[0] * 31 + a.at[2] * 17) % 7) - ((b.at[0] * 31 + b.at[2] * 17) % 7)).slice(0, FLAMES_MOST).map((/** @type {any} */ d) => [d.at[0] + Math.sin(d.yaw) * 0.9, d.at[1] - d.h / 2 + 0.05, d.at[2] + Math.cos(d.yaw) * 0.9]) } : { id: 0 };
      if (k.id) registerCustomModel(k.id, () => k.made.model, () => true, { climateFree: true });
      _kept.set(key, k);
      if (_kept.size > 24) {
        const oldKey = /** @type {string} */ (_kept.keys().next().value);
        const old = _kept.get(oldKey);
        _kept.delete(oldKey);
        if (old?.id) models.delete(old.id);
      }
    }
    marks = { key, id: k.id, solid: k.made?.solid ?? null, fires: w.look === 'burnt' && w.fresh ? k.fires : [], origin: w.origin, col: null, colAt: null, flames: null };
  }

  const at_ = (/** @type {any} */ c = _camp) => { if (!c) return null; try { const p = host.fromNatives(c.n); return p && Number.isFinite(p[0] + p[1] + p[2]) ? p : null; } catch { return null; } };
  function span(/** @type {number[]} */ at, /** @type {number} */ yaw, /** @type {any} */ ok = null) {
    const col = host.collider?.(), [x0, x1, z0, z1] = CAMP.land; if (!col?.heightAt) return null;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i <= 4; i++) for (let k = 0; k <= 4; k++) { const [dx, dz] = turned(yaw, x0 + ((x1 - x0) * i) / 4, z0 + ((z1 - z0) * k) / 4), x = at[0] + dx, z = at[2] + dz; if (ok && !ok(x, z)) return null; const y = col.heightAt(x, z); if (!Number.isFinite(y)) return null; lo = Math.min(lo, y); hi = Math.max(hi, y); }
    return { lo, hi };
  }
  _seek = (/** @type {boolean} */ orc, /** @type {((x: number, z: number) => boolean) | null} */ loose) => {   // the levellest first; then by the road's side, where there is nothing better
    const feet = camera?.()?.feet; if (!feet || !host.toNatives) return null;
    for (const [rise, ok] of /** @type {[number, any][]} */ ([[0.6, host.landOk], [1.2, host.landOk], [1.2, loose], [2, host.landOk], [2.6, loose]])) for (let r = 0; r <= 190; r += 10) for (let i = 0; i < (r ? 12 : 1); i++) {
      const a = (i / 12) * 6.283, at = [feet[0] + Math.cos(a) * r, 0, feet[2] + Math.sin(a) * r];
      for (const yaw of [0, 90]) { const g = span(at, yaw, (/** @type {number} */ x, /** @type {number} */ z) => !ok || ok(x, z, 1)); if (g && g.hi - g.lo <= rise) { const n = host.toNatives([at[0], g.hi + 0.06, at[2]]); return { n: [n[0], n[1], n[2]], yaw, orc }; } }
    }
    return null;
  };
  _point = (/** @type {readonly number[]} */ p) => { const at = at_(); if (!at || !_camp) return null; const [dx, dz] = turned(_camp.yaw, p[0], p[2]); return [at[0] + dx, at[1] + p[1], at[2] + dz]; };
  /** A camp stood where it is: the cage, the tents, the fire. */
  function pitch(/** @type {any} */ q, /** @type {any} */ c, /** @type {number[]} */ at, /** @type {number[]} */ feet, /** @type {boolean} */ slow) {
    const col = host.collider?.();
    for (const x of q.parts) {
      const [dx, dz] = turned(c.yaw, x.p[0], x.p[2]), px = at[0] + dx, pz = at[2] + dz, y = x.id === TENT_MODEL ? col?.heightAt?.(px, pz) ?? at[1] : at[1], m = model(x.id);
      x.at = [px, Number.isFinite(y) ? y : at[1], pz]; x.m = trs(x.at[0], x.at[1], x.at[2], 0, c.yaw + x.yaw, 0);
      if (m && seat(x, x.key, m.cpu, x.at, x.m) && x.id !== TENT_MODEL) {   // the floor under whoever stood there before it
        const [lx, lz] = unturned(c.yaw, feet[0] - at[0], feet[2] - at[2]);
        if (Math.abs(lx) < 1.7 && Math.abs(lz) < 1.7 && feet[1] < at[1] + 0.1 && feet[1] > at[1] - 6) { const [ux, uz] = turned(c.yaw, Math.max(-1, Math.min(1, lx)), Math.max(-1, Math.min(1, lz))); host.liftPlayer?.([at[0] + ux, at[1] + CAMP.cell[1] + 0.05, at[2] + uz]); }
      }
    }
    flames(q, [[0, 0, 0]]);
    if (q.flames) { const [fx, fz] = turned(c.yaw, CAMP.fire[0], CAMP.fire[2]); q.flames.origin = [at[0] + fx, at[1] + CAMP.fire[1], at[2] + fz]; }
    if (slow) { const L = CAMP.land; host.clearTrees?.(`story:camp:${c.n.map(Math.round).join()}`, at, (/** @type {number} */ x, /** @type {number} */ z) => { const [lx, lz] = unturned(c.yaw, x - at[0], z - at[2]); return lx > L[0] - 2 && lx < L[1] + 2 && lz > L[2] - 2 && lz < L[3] + 2; }); }
  }
  const parts = (/** @type {any} */ c, /** @type {string} */ key) => ({ of: c, flames: null, parts: [{ key: `story:camp${key}`, id: CAMP_ID + (c.orc ? 1 : 0), p: [0, 0, 0], yaw: 0 }, ...CAMP.tents.map(([x, y, z, a], i) => ({ key: `story:tent${key}${i}`, id: TENT_MODEL, p: [x, y, z], yaw: (a * 180) / Math.PI }))] });
  const farOff = (/** @type {number[]|null} */ at, /** @type {number[]} */ feet) => !at || Math.hypot(at[0] - feet[0], at[2] - feet[2]) > GONE_M;
  function camp(/** @type {number[]} */ feet, /** @type {boolean} */ slow) {
    const at = at_();
    if (farOff(at, feet)) dropCamp(); else {
      if (prison && prison.of !== _camp) dropCamp();
      prison ??= parts(_camp, '');
      pitch(prison, _camp, /** @type {number[]} */ (at), feet, slow);
    }
  }
  /** My friends' cages, where they are in reach. */
  function visit(/** @type {number[]} */ feet, /** @type {boolean} */ slow) {
    for (const [c, q] of theirs) if (!_theirs.includes(c) || farOff(at_(c), feet)) { down(q); theirs.delete(c); }
    for (const c of _theirs) {
      const at = at_(c); if (farOff(at, feet) || !Number.isFinite(host.collider?.()?.heightAt?.(at?.[0], at?.[2]))) continue;
      let q = theirs.get(c); if (!q) theirs.set(c, q = parts(c, `:${c.who}`));
      pitch(q, c, /** @type {number[]} */ (at), feet, slow);
    }
  }
  function tick(now = Date.now()) {
    const feet = camera?.()?.feet; if (!feet) return;
    const slow = now - slowAt >= 900; if (slow) slowAt = now;
    if (slow) town();
    if (marks) { const at = marks.origin(); if (!at) dropTown(); else { marks.at = at; if (marks.solid) seat(marks, 'story:town', marks.solid, at, trs(at[0], at[1], at[2], 0, 0, 0)); flames(marks, marks.fires); if (marks.flames) marks.flames.origin = at; } }
    if (_camp || prison) camp(feet, slow);
    if (_theirs.length || theirs.size) visit(feet, slow);
    const f = fire; if (f?.n > 1) { t0 = Math.floor(now / 110) % f.n; for (const s of [marks, prison, ...theirs.values()]) if (s?.flames) s.flames.frame = t0; }
  }
  return {
    tick, takeDown() { dropTown(); dropCamp(); for (const q of theirs.values()) down(q); theirs.clear(); }, resync() { tick(slowAt); },
    batches: () => [marks?.flames, prison?.flames, ...[...theirs.values()].map((q) => q.flames)].filter(Boolean),
    draw(/** @type {any} */ r, /** @type {any} */ seen) {
      if (marks?.at && marks.id) { const m = model(marks.id); if (m) { const x = trs(marks.at[0], marks.at[1], marks.at[2], 0, 0, 0); seen(r, transformedAabb(m.box, x), m.gpu, x); } }
      for (const q of [prison, ...theirs.values()]) if (q) for (const x of q.parts) { const m = models.get(x.id); if (m && x.m) seen(r, transformedAabb(m.box, x.m), m.gpu, x.m); }
    },
    get marks() { return marks; }, get prison() { return prison; }, get theirs() { return theirs; },
  };
}
