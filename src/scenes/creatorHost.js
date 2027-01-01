// @ts-check
// THE CREATOR IN THE WORLD (Daggerfall Ultimate): what the player made (systems/creator/creatorLaw.js) stood in the street - its
// models lent to the collider, its flats, its lights, its people - and the hand that places it. Beside the homesteads
// (scenes/camps.js), whose doors into the world these are. Outdoors alone; a friend's making stands from its word.
//
// PLACING: the piece itself stands where it will stand, under the crosshair, and moves with the look. `hold` leaves it where it
// is, to walk round it and push it by hand's breadths. The bar over the screen is ui/creatorBar.js.
import { trs, multiply } from '../world/mat4.js';
import { localAabb, transformedAabb } from '../render/frustum.js';
import { FlatAnim } from '../render/flatAnimation.js';
import { GLOBAL_SCALE, RAY_DISTANCE } from '../player/activate.js';
import { decorFlatLight } from '../systems/decor/decorCatalogue.js';
import { SCENE_MAP_RATIO } from '../world/streamingWorld.js';
import { drawnFlat } from '../characters/nudeFlats.js';
import * as L from '../systems/creator/creatorLaw.js';

export const CREATOR_KEY = 'creator:';
const TALK_REACH = 6.4, EDIT_REACH = 45, RETRY_MS = 5000, BODIES_MAX = 8, BODY_M = 70, WALK_M = 7, LIGHTS_MAX = 6;
/** How far a thing is stood, by its size (m): a house from far off, a cup from near by. */
export const standAt = (/** @type {number} */ r) => (r > 6 ? 300 : r > 2 ? 180 : 90);
const near = (/** @type {number[]} */ a, /** @type {number[]} */ b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

let _live = /** @type {any} */ (null);
/** The street's own Creator, or null underground and before the world stands. */
export const creatorWorld = () => _live;

/** `host` the homestead's door into the world, with `remap(gpu)` the climate's pictures and `street()` who may be stood;
 *  `camera()` -> { feet, yaw, eye, pitch }. @param {any} o */
export function createCreatorHost({ host, camera, renderer, getTexture, uploadRecordFrame }) {
  const mods = /** @type {Map<number, any>} */ (new Map()), pics = /** @type {Map<string, any>} */ (new Map());
  const stood = /** @type {Map<string, any>} */ (new Map()), bodies = /** @type {Map<number, any>} */ (new Map());
  const friends = /** @type {Map<string, any>} */ (new Map());
  let all = /** @type {any[]} */ ([]), rev = -1, dirty = true, origin = '', slowAt = -Infinity, clock = 0;
  let hand = /** @type {any} */ (null), editing = false;

  function model(/** @type {number} */ id) {
    let m = mods.get(id);
    if (m && (m.gpu || m.loading || Date.now() < m.retryAt)) return m.gpu ? m : null;
    mods.set(id, m = { loading: true, retryAt: 0 });
    Promise.resolve(host.meshes.getGpuMesh(id)).then((gpu) => {
      const cpu = host.meshes.cpuModels?.get?.(id) ?? null;
      m.loading = false;
      if (!gpu || !cpu?.positions) { m.retryAt = Date.now() + RETRY_MS; m.none = true; return; }
      const box = localAabb(cpu.positions), ext = [box[3] - box[0], box[4] - box[1], box[5] - box[2]], thin = ext.indexOf(Math.min(...ext));
      Object.assign(m, { gpu, cpu, box, foot: [(box[0] + box[3]) / 2, box[1], (box[2] + box[5]) / 2], r: Math.hypot(...ext) / 2 });
      // the interior kit's faces look one way: its walls and floors are drawn from behind too
      if (id >= 1000 && id < 5000 && ext[thin] <= 0.6) { const c = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2], k = [1, 1, 1]; k[thin] = -1; m.back = multiply(trs(c[0], c[1], c[2], 0, 0, 0), multiply(trs(0, 0, 0, 0, 0, 0, k[0], k[1], k[2]), trs(-c[0], -c[1], -c[2], 0, 0, 0))); }
      dirty = true;
    }).catch((e) => { m.loading = false; m.none = true; m.retryAt = Date.now() + RETRY_MS; console.warn('[creator] model', id, e?.message ?? e); });
    return null;
  }
  function picture(/** @type {number[]} */ [a, r]) {
    const k = `${a}_${r}`;
    if (pics.has(k)) return pics.get(k);
    pics.set(k, null);
    Promise.resolve(getTexture?.(a)).then((tex) => {
      if (!tex || !(r < (tex.recordCount ?? Infinity))) return;
      const count = tex.getFrameCount?.(r) ?? 1, z = tex.getSize(r);
      for (let i = 0; i < count; i++) uploadRecordFrame?.(a, r, i);
      pics.set(k, { count, w: z.width * GLOBAL_SCALE, h: z.height * GLOBAL_SCALE }); dirty = true;
    }).catch((e) => console.warn('[creator] picture', e?.message ?? e));
    return null;
  }
  /** A piece's matrix, its foot's middle at the scene point `at`. */
  const matrix = (/** @type {any} */ m, /** @type {any} */ p, /** @type {number[]} */ at) => multiply(trs(at[0], at[1], at[2], 0, p.y, 0, p.s, p.s, p.s), trs(-m.foot[0], -m.foot[1], -m.foot[2], 0, 0, 0));
  // A creation's own point is in metres; the world's natives are so many to a metre along the ground, and metres in height.
  const UP = SCENE_MAP_RATIO, toOwn = (/** @type {number[]} */ p) => { const n = host.toNatives(p); return [n[0] / UP, n[1], n[2] / UP]; };
  const sceneOf = (/** @type {number[]} */ n) => { try { const p = host.fromNatives([n[0] * UP, n[1], n[2] * UP]); return p && Number.isFinite(p[0] + p[1] + p[2]) ? p : null; } catch { return null; } };
  const lookOf = (/** @type {any} */ p) => (p.f ? drawnFlat(p.f[0], p.f[1]) : null);   // never a nude one while Show Nudity is off

  function drop(/** @type {string} */ k) {
    const s = stood.get(k);
    if (!s) return;
    if (s.col) { try { s.col.removeBucket?.(s.bucket); } catch { /* the collider went with its scene */ } }
    if (s.batch) renderer?.destroyBillboardBatch?.(s.batch);
    stood.delete(k);
  }
  /** One thing kept standing as it is written: its model and its hold on the collider, or its picture. */
  function stand(/** @type {string} */ k, /** @type {any} */ p, /** @type {number[]} */ feet, solid = true) {
    const at = sceneOf(p.n);
    if (!at) { drop(k); return null; }
    const m = p.m != null ? model(p.m) : null, r = (m?.r ?? 1.5) * (p.s ?? 1);
    if (near(at, feet) > standAt(r) + r) { drop(k); return null; }
    const sig = `${at[0].toFixed(3)},${at[1].toFixed(3)},${at[2].toFixed(3)},${p.y},${p.s ?? 1},${p.m ?? p.f},${solid && p.k !== 0 ? 1 : 0}`;
    let s = stood.get(k);
    if (s?.sig === sig && s.up) { s.p = p; return s; }
    if (p.m != null) {
      if (!m) { if (s && s.p.m !== p.m) drop(k); return null; }
      if (s && s.p.f) { drop(k); s = null; }
      if (!s) stood.set(k, s = { bucket: `creator:${k}` });
      Object.assign(s, { p, at, sig, up: true, mod: m, m: matrix(m, p, at) });
      s.box = transformedAabb(m.box, s.m);
      const col = host.collider?.();
      if (s.col) { try { s.col.removeBucket?.(s.bucket); } catch { /* as above */ } s.col = null; }
      if (solid && p.k !== 0 && col?.addMesh) { col.addMesh(s.bucket, m.cpu.positions, m.cpu.indices, s.m); s.col = col; }
      return s;
    }
    const f = lookOf(p), pic = f ? picture(f) : null;
    if (!pic || !renderer?.createBillboardBatch) return null;
    drop(k);
    const size = { w: pic.w * (p.s ?? 1), h: pic.h * (p.s ?? 1) }, batch = renderer.createBillboardBatch(f[0], f[1], size, [at]);
    batch.frame = 0;
    s = { p, at, sig, up: true, batch, size, box: [at[0] - size.w / 2, at[1], at[2] - size.w / 2, at[0] + size.w / 2, at[1] + size.h, at[2] + size.w / 2], anim: pic.count > 1 ? new FlatAnim(f[0], pic.count, false) : null, light: decorFlatLight(f) };
    stood.set(k, s);
    return s;
  }
  /** Everything that is to stand now: my own, and each friend's. */
  function wanted() {
    const w = L.creation(), out = [];
    for (const p of w.pieces) out.push([`p${p.i}`, p]);
    for (const p of w.folk) if (p.f) out.push([`n${p.i}`, p]);
    for (const [id, d] of friends) { for (const p of d.pieces) out.push([`${id}/p${p.i}`, p]); for (const p of d.folk) out.push([`${id}/n${p.i}`, p]); }
    return out;
  }

  // ---- the made fighters: bodies of their own, at their post
  function tendBodies(/** @type {number[]} */ feet) {
    const place = host.street?.() ?? null, folk = L.creation().folk.filter((/** @type {any} */ p) => p.c != null), now = host.minutes?.() ?? 0;
    for (const [i, b] of bodies) {
      const p = folk.find((/** @type {any} */ x) => x.i === i), at = p && sceneOf(p.n);
      if (b.rec && (b.rec.dead || b.rec._knockedOut || !(b.rec.entity?.health > 0)) && p && b.has?.(b.rec) !== false) { p.gone = now + L.BACK_MINUTES; if (!b.rec.dead) b.remove(b.rec); bodies.delete(i); continue; }
      if (b.rec && b.has?.(b.rec) === false) { bodies.delete(i); continue; }   // the place swept it: it stands again
      if (!p || !at || near(at, feet) > BODY_M + 20 || b.look !== `${p.c}|${p.g}|${p.p}` || p.gone > now) { if (b.rec) b.remove(b.rec); else b.off = true; bodies.delete(i); }
    }
    if (!place) return;
    for (const p of folk) {
      if (bodies.size >= BODIES_MAX || bodies.has(p.i) || p.gone > now || hand?.person?.i === p.i) continue;
      const at = sceneOf(p.n);
      if (!at || near(at, feet) > BODY_M) continue;
      const b = /** @type {any} */ ({ look: `${p.c}|${p.g}|${p.p}`, remove: place.remove, has: place.has, rec: null, off: false, turnAt: 0, spot: [0, 0] });
      delete p.gone;
      bodies.set(p.i, b);
      Promise.resolve(place.spawn(p.c, at, { yaw: (p.y * Math.PI) / 180, gender: p.g ? 'female' : 'male', kitSeed: p.p })).then((rec) => {
        if (!rec) { bodies.delete(p.i); return; }
        if (b.off || bodies.get(p.i) !== b) { place.remove(rec); return; }
        b.rec = rec; rec.shipmate = true; rec.person = p.p; rec.companion = `madefolk:${p.i}`;
      }).catch((e) => { bodies.delete(p.i); console.warn('[creator] body', e?.message ?? e); });
    }
  }
  function leadBodies(/** @type {number} */ dt) {
    clock += dt;
    for (const [i, b] of bodies) {
      const p = L.personOf(i), rec = b.rec;
      if (!p || !rec?.ai) continue;
      if (rec.entity) { rec.entity.name = p.name; rec.entity.team = 'PlayerAlly'; rec.entity.mobileTeam = 'PlayerAlly'; }
      if (p.do === 'walk' && clock >= b.turnAt) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * WALK_M; b.spot = [Math.cos(a) * r, Math.sin(a) * r]; b.turnAt = clock + 9 + Math.random() * 14; } else if (p.do !== 'walk') b.spot = [0, 0];
      b.lead ??= { feet: () => { const q = L.personOf(i), at = q && sceneOf(q.n); return at ? [at[0] + b.spot[0], rec.ai.feet[1], at[2] + b.spot[1]] : null; }, stop: 0.8, trail: () => [] };
      rec.ai.follow = b.lead;
      if (p.do !== 'guard') { rec.ai.target = null; rec.ai.secondaryTarget = null; }   // only a guard looks for a fight
    }
  }

  /** How far the eye sees along `dir`, to a wall or to the ground (which is no mesh: walked down to), or null. */
  function reachOf(/** @type {any} */ col, /** @type {number[]} */ eye, /** @type {number[]} */ dir, /** @type {number} */ most) {
    let d = Infinity;
    try { const h = col?.raycastHit?.(eye, dir, most); if (Number.isFinite(h?.dist)) d = h.dist; } catch { /* no surface */ }
    const under = (/** @type {number} */ k) => { const y = col?.heightAt?.(eye[0] + dir[0] * k, eye[2] + dir[2] * k); return Number.isFinite(y) && eye[1] + dir[1] * k <= y; };
    for (let k = 1, was = 0; k <= Math.min(most, d); was = k, k += k < 12 ? 0.6 : 1.5) if (under(k)) { let a = was, b = k; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (under(m)) b = m; else a = m; } d = Math.min(d, b); break; }
    return Number.isFinite(d) ? d : null;
  }
  /** What stands under a point: a floor of mesh, or the ground. */
  function groundUnder(/** @type {any} */ col, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
    const g = col?.heightAt?.(x, z), from = Number.isFinite(g) ? Math.max(y, g + 0.1) : y;
    let at = Number.isFinite(g) ? g : null;
    try { const h = col?.raycastHit?.([x, from, z], [0, -1, 0], 60); if (Number.isFinite(h?.dist)) at = Math.max(at ?? -Infinity, from - h.dist); } catch { /* the ground alone */ }
    return at;
  }

  // ---- THE HAND: what is being placed. `parts` [{ thing, o }] about one point
  function aim() {
    const c = camera?.();
    if (!c?.feet) return null;
    const eye = c.eye ?? [c.feet[0], c.feet[1] + 1.7, c.feet[2]], pitch = c.pitch ?? 0, yaw = c.yaw ?? 0, dir = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const col = host.collider?.(), least = 1.2 + hand.r, most = 55 + hand.r;
    const reach = reachOf(col, eye, dir, most), d = reach ?? Math.min(most, Math.max(least, 10));
    const flatD = Math.hypot(dir[0], dir[2]) || 1e-3;
    let at = [eye[0] + dir[0] * d, eye[1] + dir[1] * d, eye[2] + dir[2] * d];
    const met = reach != null && d * flatD >= least;
    if (!met) {   // the sky, or nearer than the thing is wide: the ground ahead, clear of the player
      const go = Math.max(least, Math.min(d * flatD, most));
      at = [eye[0] + (dir[0] / flatD) * go, c.feet[1], eye[2] + (dir[2] / flatD) * go];
      const y = groundUnder(col, at[0], c.feet[1] + 2.5, at[2]);
      if (y != null) at[1] = y;
    }
    return at;
  }
  function pose() {
    if (!hand) return;
    if (!hand.held || !hand.n) {
      const at = aim();
      if (!at) return;
      const n = toOwn(at);
      if (hand.snap) { n[0] = Math.round(n[0] / hand.snap) * hand.snap; n[2] = Math.round(n[2] / hand.snap) * hand.snap; }
      hand.n = [n[0], n[1], n[2]];
    }
  }
  const handAt = () => [hand.n[0] + hand.off[0], hand.n[1] + hand.off[1], hand.n[2] + hand.off[2]];
  const handParts = () => (hand?.n ? L.designAt(hand.design, handAt(), hand.y, hand.s) : []);
  const measure = () => { const h = hand; h.r = 0.4; for (const p of h.design.parts) { const m = p.m != null ? model(p.m) : null; h.r = Math.max(h.r, Math.hypot(p.o[0], p.o[2]) + (m ? Math.hypot(m.box[3] - m.box[0], m.box[5] - m.box[2]) / 2 : 0.4) * p.s); } h.r *= h.s; h.ready = h.design.parts.every((/** @type {any} */ p) => (p.m != null ? model(p.m) : picture(p.f))); h.none = h.design.parts.some((/** @type {any} */ p) => p.m != null && mods.get(p.m)?.none); };
  const single = (/** @type {any} */ it) => ({ parts: [{ ...(it.m != null ? { m: it.m } : { f: it.f }), y: 0, s: 1, ...(it.k === 0 ? { k: 0 } : {}), o: [0, 0, 0] }] });

  function tick(dt = 0) {
    const feet = camera?.()?.feet;
    if (!feet) return;
    const now = Date.now(), slow = now - slowAt >= 700, o0 = sceneOf([0, 0, 0]), here = o0 ? `${o0[0].toFixed(3)},${o0[1].toFixed(3)},${o0[2].toFixed(3)}` : '', col = host.collider?.();
    if (slow) slowAt = now;
    if (rev !== L.creationRev()) { rev = L.creationRev(); dirty = true; }
    if (here !== origin || col !== tick.col) { origin = here; tick.col = col; dirty = true; }
    if (slow || dirty) {
      dirty = false;
      all = wanted();
      const keys = new Set(all.map((x) => x[0]));
      for (const k of [...stood.keys()]) if (!keys.has(k)) drop(k);
      for (const [k, p] of all) stand(k, p, feet);
      if (slow) {
        for (const s of stood.values()) if (s.mod?.gpu && s.mod.r * s.p.s > 2) {
          const [x0, , z0, x1, , z1] = s.box;
          host.clearTrees?.(`creator:${s.p.n.join()}:${s.p.y}:${s.p.s}:${s.p.m}`, s.at, (/** @type {number} */ x, /** @type {number} */ z) => x > x0 - 0.6 && x < x1 + 0.6 && z > z0 - 0.6 && z < z1 + 0.6);
        }
        tendBodies(feet);
      }
    }
    leadBodies(dt);
    for (const s of stood.values()) if (s.anim) s.batch.frame = s.anim.tick(dt);
    if (hand) { measure(); pose(); ghost(); }
  }
  /** The thing in hand, drawn where it would stand and never solid. */
  function ghost() {
    const parts = handParts();
    hand.stood = parts.map((/** @type {any} */ p, /** @type {number} */ i) => {
      const at = sceneOf(p.n);
      if (!at) return null;
      if (p.m != null) { const m = model(p.m); return m ? { mod: m, p, m: matrix(m, p, at) } : null; }
      const pic = picture(p.f), was = hand.batches[i];
      if (!pic) return null;
      const key = `${p.f}|${p.s}`;
      if (!was || was.key !== key) { if (was) renderer?.destroyBillboardBatch?.(was.batch); const batch = renderer.createBillboardBatch(p.f[0], p.f[1], { w: pic.w * p.s, h: pic.h * p.s }, [[0, 0, 0]]); batch.frame = 0; hand.batches[i] = { key, batch }; }
      hand.batches[i].batch.origin = at;
      return null;
    });
    for (let i = parts.length; i < hand.batches.length; i++) if (hand.batches[i]) { renderer?.destroyBillboardBatch?.(hand.batches[i].batch); hand.batches[i] = null; }
  }
  const letGo = () => { for (const b of hand?.batches ?? []) if (b) renderer?.destroyBillboardBatch?.(b.batch); hand = null; };

  function draw(/** @type {any} */ r, /** @type {any} */ seen) {
    const one = (/** @type {any} */ mod, /** @type {any} */ m) => {
      const map = host.remap?.(mod.gpu) ?? null;
      seen(r, transformedAabb(mod.box, m), mod.gpu, m, map);
      if (mod.back) { const b = multiply(m, mod.back); seen(r, transformedAabb(mod.box, b), mod.gpu, b, map); }
    };
    for (const s of stood.values()) if (s.mod?.gpu) one(s.mod, s.m);
    for (const s of hand?.stood ?? []) if (s) one(s.mod, s.m);
  }

  const world = {
    tick, draw, own: toOwn, scene: sceneOf,
    batches: () => { const out = []; for (const s of stood.values()) if (s.batch) out.push(s.batch); for (const b of hand?.batches ?? []) if (b) out.push(b.batch); return out; },
    lights() {
      const feet = camera?.()?.feet;
      if (!feet) return [];
      const lit = [];
      for (const s of stood.values()) if (s.light) { const d = near(s.at, feet); if (d < 40) lit.push([d, { x: s.at[0], y: s.at[1] + s.size.h * 0.7, z: s.at[2], range: 9, key: s }]); }
      return lit.sort((/** @type {any} */ a, /** @type {any} */ b) => a[0] - b[0]).slice(0, LIGHTS_MAX).map((/** @type {any} */ x) => x[1]);
    },
    targets() {
      const feet = stood.size ? camera?.()?.feet : null, out = [];
      if (!feet || hand) return out;
      for (const [k, s] of stood) {
        const person = s.p.name != null, mine = !k.includes('/');
        if (!person && !(editing && mine)) continue;
        if (near(s.at, feet) > (editing ? EDIT_REACH + (s.mod?.r ?? 0) * s.p.s : 12)) continue;
        out.push({ key: `${CREATOR_KEY}${k}`, aabb: { min: s.box.slice(0, 3), max: s.box.slice(3, 6) }, distance: RAY_DISTANCE, reach: editing ? EDIT_REACH : TALK_REACH });
      }
      return out;
    },
    hoverName: (/** @type {string} */ key) => { const s = key.startsWith(CREATOR_KEY) ? stood.get(key.slice(CREATOR_KEY.length)) : null; return s ? { title: s.p.name ?? world.titleOf?.(s.p) ?? 'Creation' } : null; },
    activate(/** @type {any} */ key) {
      if (typeof key !== 'string' || !key.startsWith(CREATOR_KEY)) return false;
      const k = key.slice(CREATOR_KEY.length), s = stood.get(k);
      if (s) world.pressed?.(s.p, !k.includes('/'), editing);
      return true;
    },
    /** The origin moved: the solid ones moved before the player's next step. */
    resync() { const feet = camera?.()?.feet; if (feet) for (const [k, p] of all) if (stood.has(k)) stand(k, p, feet); },
    takeDown() { letGo(); for (const k of [...stood.keys()]) drop(k); for (const b of bodies.values()) { if (b.rec) { try { b.remove(b.rec); } catch { /* its pool went first */ } } else b.off = true; } bodies.clear(); origin = ''; },
    release() { world.takeDown(); if (_live === world) _live = null; },
    bodies: () => [...bodies.values()].map((b) => b.rec).filter(Boolean),
    standing: () => stood.size,
    /** Everything of mine near the player, nearest first: [{ p, person, d }]. */
    nearby(max = 60) {
      const feet = camera?.()?.feet, w = L.creation();
      if (!feet) return [];
      return [...w.folk.map((/** @type {any} */ p) => ({ p, person: true })), ...w.pieces.map((/** @type {any} */ p) => ({ p, person: false }))]
        .map((x) => { const at = sceneOf(x.p.n); return { ...x, d: at ? near(at, feet) : Infinity }; }).filter((x) => x.d < 400).sort((a, b) => a.d - b.d).slice(0, max);
    },
    get editing() { return editing; }, set editing(v) { editing = !!v; },
    friend(/** @type {string} */ id, /** @type {any} */ d) { if (d) friends.set(id, d); else friends.delete(id); dirty = true; },
    friendIds: () => [...friends.keys()],
    // ---- the hand's own doors (ui/creatorBar.js)
    get hand() { return hand; },
    /** `it` { m | f | design, person }, `o` { y, s, snap, list, at }: `list` the kind it is of, to step through. */
    take(/** @type {any} */ it, /** @type {any} */ o = {}) {
      letGo();
      hand = { design: it.design ?? single(it), it, y: o.y ?? 0, s: o.s ?? 1, off: [0, 0, 0], snap: o.snap ?? 0, held: false, list: o.list ?? null, i: o.i ?? 0, person: o.person ?? null, was: o.was ?? null, n: null, r: 1, batches: [], stood: [], ready: false };
      dirty = true;
      return hand;
    },
    swap(/** @type {number} */ by) { if (!hand?.list?.length) return; const n = hand.list.length; hand.i = (((hand.i + by) % n) + n) % n; hand.it = hand.list[hand.i]; hand.design = single(hand.it); },
    nudge(/** @type {string} */ what, /** @type {number} */ n) {
      if (!hand) return;
      if (what === 'turn') hand.y = L.wrap(hand.y + n);
      else if (what === 'up') hand.off[1] = Math.max(-20, Math.min(60, hand.off[1] + n));
      else if (what === 'size') hand.s = Math.max(L.SIZE_MIN, Math.min(L.SIZE_MAX, Math.round(hand.s * (n > 0 ? 1.1 : 1 / 1.1) * 100) / 100));
      else if (what === 'snap') hand.snap = n;
      else if (what === 'hold') { hand.held = !hand.held && !!hand.n; }
      else if (what === 'ahead' || what === 'side') { const yaw = camera?.()?.yaw ?? 0, a = what === 'side' ? yaw + Math.PI / 2 : yaw; hand.off[0] += Math.sin(a) * n; hand.off[2] += Math.cos(a) * n; }
    },
    parts: handParts,
    letGo: () => { letGo(); dirty = true; },
  };
  _live = world;
  return world;
}
