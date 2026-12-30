// @ts-check
// DWEMER (Daggerfall Ultimate), THE MACHINES IN THE WORLD: what Ultrahand holds, what is glued together, what rolls, flies and burns, and
// Recall's way back (systems/dwemer/dwemerLaw.js the rules). Beside the Creator (scenes/creatorHost.js), whose door into the world this is.
// Outdoors alone. A machine never tips: it keeps the turn it was built at, rests on the highest ground under it, and carries who stands on it.
import { localAabb, transformedAabb } from '../render/frustum.js';
import { SCENE_MAP_RATIO } from '../world/streamingWorld.js';
import { partModelId, registerPartModels } from '../world/dwemerModels.js';
import * as L from '../systems/dwemer/dwemerLaw.js';

const G = 13, SIM_M = 130, DRAW_M = 220, HIST_S = 0.12, HIST_MAX = 170, FALL_MAX = 24, SPEED_MAX = 20, DRIVE = 10, TURN = 1.7, HANG_S = 3, RETRY_MS = 5000;
const { app3, mul3, yaw3, inv3 } = L;
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));
const angle = (/** @type {number} */ a) => Math.atan2(Math.sin(a), Math.cos(a));
let _live = /** @type {any} */ (null);
export const dwemerWorld = () => _live;

/** `host` the homestead's door into the world, with `motor()` the player's body and `pull(eye, dir, reach, peek)` a tree or a rock off the
 *  land; `camera()` -> { feet, yaw, eye, pitch }. @param {any} o */
export function createDwemerHost({ host, camera }) {
  registerPartModels();
  const mods = /** @type {Map<string, any>} */ (new Map()), run = /** @type {Map<string, any>} */ (new Map());   // run: what a machine is doing, by its key
  const friends = /** @type {Map<string, any[]>} */ (new Map());
  let held = /** @type {any} */ (null), rev = -1, clock = 0, looked = /** @type {any} */ (null), lookAt = -1;

  function model(/** @type {string} */ k) {
    let m = mods.get(k);
    if (m && (m.gpu || m.loading || Date.now() < m.retryAt)) return m.gpu ? m : null;
    mods.set(k, m = { loading: true, retryAt: 0 });
    const id = k.startsWith('m:') ? Number(k.slice(2)) : partModelId(k);
    Promise.resolve(host.meshes.getGpuMesh(id)).then((gpu) => {
      const cpu = host.meshes.cpuModels?.get?.(id) ?? null;
      m.loading = false;
      if (!gpu || !cpu?.positions) { m.retryAt = Date.now() + RETRY_MS; return; }
      const box = localAabb(cpu.positions);
      Object.assign(m, { gpu, cpu, box, mid: k.startsWith('m:') ? [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2] : [0, 0, 0] });
      for (const r of run.values()) r.stale = true;
    }).catch((e) => { m.loading = false; m.retryAt = Date.now() + RETRY_MS; console.warn('[dwemer] model', k, e?.message ?? e); });
    return null;
  }
  /** A turn, a place and a size as the matrix that draws it, the model's own middle at its point. */
  const mat = (/** @type {ArrayLike<number>} */ r, /** @type {ArrayLike<number>} */ o, s = 1, mid = [0, 0, 0]) => { const c = app3(r, mid); return new Float32Array([r[0] * s, r[1] * s, r[2] * s, 0, r[3] * s, r[4] * s, r[5] * s, 0, r[6] * s, r[7] * s, r[8] * s, 0, o[0] - c[0] * s, o[1] - c[1] * s, o[2] - c[2] * s, 1]); };
  // metres of the whole world, and this scene's
  const UP = SCENE_MAP_RATIO, toOwn = (/** @type {number[]} */ p) => { const n = host.toNatives(p); return [n[0] / UP, n[1], n[2] / UP]; };
  const sceneOf = (/** @type {number[]} */ n) => { try { const p = host.fromNatives([n[0] * UP, n[1], n[2] * UP]); return p && Number.isFinite(p[0] + p[1] + p[2]) ? p : null; } catch { return null; } };

  const keyOf = (/** @type {any} */ m, from = '') => `dwemer:${from}${m.i}`;
  const mine = () => L.dwemer().machines;
  function stateOf(/** @type {any} */ m, from = '') {
    const k = keyOf(m, from);
    let r = run.get(k);
    if (!r || r.m !== m) { if (r) drop(k); run.set(k, r = { k, m, from, at: null, R: yaw3(m.y), v: [0, 0, 0], rest: false, hist: [], histAt: 0, back: null, hang: 0, burn: {}, hit: new WeakMap(), beat: 0, stale: true, col: null, rad: L.radiusOf(m.parts) }); }
    return r;
  }
  function drop(/** @type {string} */ k) { const r = run.get(k); if (!r) return; try { r.col?.removeBucket?.(k); } catch { /* the collider went with its scene */ } run.delete(k); }
  /** Its solid body, a platform the player rides: baked once, moved by its place and its turn. */
  function solid(/** @type {any} */ r) {
    const col = host.collider?.();
    if (!col?.addMesh || (r.col === col && !r.stale)) return;
    if (!r.m.parts.every((/** @type {any} */ p) => model(p.k))) return;
    try { r.col?.removeBucket?.(r.k); } catch { /* as above */ }
    r.stale = false; r.rad = L.radiusOf(r.m.parts); r.col = col;
    const at = () => r.at, turn = () => r.R;
    for (const p of r.m.parts) { const m = model(p.k); col.addMesh(r.k, m.cpu.positions, m.cpu.indices, mat(p.r, p.o, p.s ?? 1, m.mid), at, turn); }
  }
  const unsolid = (/** @type {any} */ r) => { try { r.col?.removeBucket?.(r.k); } catch { /* as above */ } r.col = null; r.stale = true; };

  // ---- the ground, and the walls
  const DOWN = [0, -1, 0];
  function under(/** @type {any} */ col, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {string} */ skip) {
    const g = col?.heightAt?.(x, z);
    let at = Number.isFinite(g) ? g : -Infinity;
    try { const h = col?.raycastHit?.([x, y, z], DOWN, 60, { skip: [skip] }); if (Number.isFinite(h?.dist)) at = Math.max(at, y - h.dist); } catch { /* the ground alone */ }
    return at;
  }
  /** How much higher the machine must stand to clear what is under it (negative: how far it hangs), at `pt`. */
  function rise(/** @type {any} */ col, /** @type {any} */ r, /** @type {number[]} */ pt) {
    let most = -Infinity;
    for (const p of r.m.parts) {
      const h = L.halfOf(p), R = mul3(r.R, p.r), c = app3(r.R, p.o), pts = [[0, 0, 0]];
      const low = Math.abs(R[1]) * h[0] + Math.abs(R[4]) * h[1] + Math.abs(R[7]) * h[2], s = [R[1] > 0 ? -1 : 1, R[4] > 0 ? -1 : 1, R[7] > 0 ? -1 : 1], down = [Math.abs(R[1]) * h[0], Math.abs(R[4]) * h[1], Math.abs(R[7]) * h[2]], up = down.indexOf(Math.max(...down)), [a, b] = [0, 1, 2].filter((k) => k !== up);
      for (const i of [-1, 1]) for (const j of [-1, 1]) { const q = [0, 0, 0]; q[up] = s[up] * h[up]; q[a] = i * h[a] * 0.92; q[b] = j * h[b] * 0.92; pts.push(app3(R, q)); }   // the lowest face's corners
      for (const q of pts) {
        const foot = c[1] + (q === pts[0] ? -low : q[1]), x = pt[0] + c[0] + q[0], z = pt[2] + c[2] + q[2], g = under(col, x, pt[1] + foot + 0.55, z, r.k);
        if (g > -Infinity) most = Math.max(most, g - (pt[1] + foot));
      }
    }
    return most;
  }
  /** Whether a wall stands within the next step along a unit ground direction. */
  function blocked(/** @type {any} */ col, /** @type {any} */ r, /** @type {number[]} */ dir, /** @type {number} */ step) {
    for (const p of r.m.parts) {
      const h = L.halfOf(p), R = mul3(r.R, p.r), c = app3(r.R, p.o), ext = [0, 1, 2].reduce((n, k) => n + Math.abs(R[k * 3] * dir[0] + R[k * 3 + 2] * dir[2]) * h[k], 0);
      try { const hit = col?.raycastHit?.([r.at[0] + c[0], r.at[1] + c[1], r.at[2] + c[2]], dir, ext + step + 0.05, { skip: [r.k] }); if (Number.isFinite(hit?.dist) && Math.abs(hit.normal?.[1] ?? 0) < 0.6) return true; } catch { /* no wall */ }
    }
    return false;
  }

  /** Moved to `to`, turned to `y`: who stands on it goes with it. */
  function move(/** @type {any} */ r, /** @type {number[]} */ to, /** @type {number} */ y, ride = true) {
    const from = r.at, was = r.m.y, body = ride ? host.motor?.() : null;
    if (body && body.groundKey === r.k && body.pos) {
      const d = angle(y - was), q = d ? app3(yaw3(d), [body.pos[0] - from[0], 0, body.pos[2] - from[2]]) : [body.pos[0] - from[0], 0, body.pos[2] - from[2]];
      body.carryBy?.(to[0] + q[0] - body.pos[0], to[1] - from[1], to[2] + q[2] - body.pos[2]);
    }
    r.at = to;
    if (y !== was) { r.m.y = y; r.R = yaw3(y); }
    r.m.n = toOwn(to);
    r.mats = null;
  }
  function keepWay(/** @type {any} */ r) {
    if (clock - r.histAt < HIST_S) return;
    const last = r.hist[r.hist.length - 1], n = r.m.n;
    if (last && Math.hypot(last[0] - n[0], last[1] - n[1], last[2] - n[2]) < 0.02 && Math.abs(last[3] - r.m.y) < 0.01) return;
    r.histAt = clock;
    r.hist.push([n[0], n[1], n[2], r.m.y]);
    if (r.hist.length > HIST_MAX) r.hist.shift();
  }

  const rides = (/** @type {any} */ r) => { const b = host.motor?.(); return !!b && b.groundKey === r.k; };
  function drive(/** @type {any} */ r, /** @type {number} */ dt) {
    if (!r.m.parts.length) return;
    const col = host.collider?.(), parts = r.m.parts, on = !!r.m.on, w = L.weightOf(parts), cam = camera?.(), v = r.v;
    let ax = 0, ay = -G, az = 0, y = r.m.y;
    const helm = parts.find((/** @type {any} */ p) => p.k === 'helm'), steer = on && helm && rides(r) && cam, fwdOf = (/** @type {any} */ p) => { const f = app3(mul3(r.R, p.r), [0, 0, 1]), l = Math.hypot(f[0], f[2]); return l > 0.3 ? [f[0] / l, 0, f[2] / l] : null; };
    if (on && L.has(parts, 'hover')) { ay = 0; v[1] *= Math.max(0, 1 - 6 * dt); if (!steer && !L.has(parts, 'rocket') && !L.has(parts, 'fan')) { v[0] *= Math.max(0, 1 - 4 * dt); v[2] *= Math.max(0, 1 - 4 * dt); } }
    let lift = 0, fans = 0;
    if (on) parts.forEach((/** @type {any} */ p, /** @type {number} */ i) => {
      const rule = /** @type {any} */ (L.PARTS)[p.k];
      if (!rule?.push) return;
      if (rule.burn) { r.burn[i] ??= rule.burn; if (r.burn[i] <= 0) return; r.burn[i] -= dt; }
      const d = app3(mul3(r.R, p.r), [0, 1, 0]), a = rule.push / w;
      if (p.k === 'fan') { fans++; lift += d[1] * a; }
      ax += d[0] * a; ay += d[1] * a; az += d[2] * a;
    });
    const flies = steer && (lift >= G * 0.95 || L.has(parts, 'hover'));
    if (steer) {
      const f = fwdOf(helm) ?? [Math.sin(y), 0, Math.cos(y)], turn = clamp(angle(cam.yaw - Math.atan2(f[0], f[2])), -TURN * dt, TURN * dt);
      y = angle(y + turn);
      if (flies && fans) { const p = clamp(cam.pitch ?? 0, -0.9, 0.9); ax = (Math.sin(cam.yaw) * DRIVE - v[0]) * 1.4; az = (Math.cos(cam.yaw) * DRIVE - v[2]) * 1.4; ay = (Math.sin(p) * 9 - v[1]) * 3; }
    }
    if (on && r.down && L.has(parts, 'wheel')) {
      const f = fwdOf(helm ?? parts.find((/** @type {any} */ p) => p.k === 'wheel')) ?? [Math.sin(y), 0, Math.cos(y)], n = parts.filter((/** @type {any} */ p) => p.k === 'wheel').length, top = Math.min(DRIVE + 2, 4 + (n * 5) / w);
      ax += (f[0] * top - v[0]) * 2.2; az += (f[2] * top - v[2]) * 2.2;
    } else if (r.down) { const s = Math.max(0, 1 - 7 * dt); v[0] *= s; v[2] *= s; }
    const air = 1 - Math.min(0.5, 0.35 * dt);
    v[0] = (v[0] + ax * dt) * air; v[1] = clamp(v[1] + ay * dt, -FALL_MAX, SPEED_MAX); v[2] = (v[2] + az * dt) * air;
    const sp = Math.hypot(v[0], v[2]);
    if (sp > SPEED_MAX) { v[0] *= SPEED_MAX / sp; v[2] *= SPEED_MAX / sp; }
    const fast = Math.hypot(v[0], v[1], v[2]);
    let to = [r.at[0], r.at[1], r.at[2]];
    if (sp > 0.03) {
      const dir = [v[0] / sp, 0, v[2] / sp], step = sp * dt;
      if (blocked(col, r, dir, step)) { if (fast > 7) { burst(r); if (!r.m.parts.length) return; } v[0] = v[2] = 0; } else { to[0] += v[0] * dt; to[2] += v[2] * dt; }
    }
    const gap = rise(col, r, [to[0], r.at[1], to[2]]);   // what stands under where it goes
    if (gap === -Infinity) { v[0] = v[1] = v[2] = 0; return; }   // the land there is not in yet: it waits
    const fall = v[1] * dt;
    if (fall <= gap + 0.001) {
      if (gap > 0.6 + sp * dt * 1.6) { to = [r.at[0], r.at[1], r.at[2]]; v[0] = v[2] = 0; if (v[1] < 0) v[1] = 0; } else { to[1] += gap; if (v[1] < -9) { burst(r); if (!r.m.parts.length) return; } if (v[1] < 0) v[1] = 0; r.down = true; }
    } else { to[1] += fall; r.down = false; }
    if (!on && r.down && Math.hypot(v[0], v[1], v[2]) < 0.06) { r.rest = true; v[0] = v[1] = v[2] = 0; }
    if (to[0] !== r.at[0] || to[1] !== r.at[1] || to[2] !== r.at[2] || y !== r.m.y) { move(r, to, y); keepWay(r); }
    ram(r, fast);
    if (on) work(r, dt);
  }
  /** A core aboard goes off. */
  function burst(/** @type {any} */ r) {
    const i = r.m.parts.findIndex((/** @type {any} */ p) => p.k === 'core');
    if (i < 0) return;
    const c = app3(r.R, r.m.parts[i].o), at = [r.at[0] + c[0], r.at[1] + c[1], r.at[2] + c[2]];
    r.m.parts.splice(i, 1); r.stale = true;
    world.blast?.(at, 5, 3);
    if (!r.m.parts.length) remove(r.m); else world.changed?.();
  }
  function ram(/** @type {any} */ r, /** @type {number} */ fast) {
    if (fast < 5 || !world.foes) return;
    for (const f of world.foes()) {
      const p = f?.ai?.feet;
      if (!p || f.dead || Math.hypot(p[0] - r.at[0], p[2] - r.at[2]) > r.rad + 0.5 || p[1] > r.at[1] + r.rad || p[1] + 2 < r.at[1] - r.rad || clock - (r.hit.get(f) ?? -9) < 0.9) continue;
      r.hit.set(f, clock);
      world.strike?.(f, L.weightOf(r.m.parts) * fast * 0.14, r.v, 'ram');
    }
  }
  /** The spouts and the coils, twice a second. */
  function work(/** @type {any} */ r, /** @type {number} */ dt) {
    if ((r.beat -= dt) > 0) return;
    r.beat = 0.5;
    for (const p of r.m.parts) {
      if (p.k !== 'flame' && p.k !== 'coil') continue;
      const c = app3(r.R, p.o), at = [r.at[0] + c[0], r.at[1] + c[1], r.at[2] + c[2]], f = app3(mul3(r.R, p.r), [0, 0, 1]);
      let n = 0;
      for (const foe of world.foes?.() ?? []) {
        const q = foe?.ai?.feet;
        if (!q || foe.dead) continue;
        const d = [q[0] - at[0], q[1] + 0.9 - at[1], q[2] - at[2]], l = Math.hypot(...d);
        if (l > (p.k === 'flame' ? 5.5 : 3.6) || (p.k === 'flame' && l > 1.2 && (d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / l < 0.75)) continue;
        n++; world.strike?.(foe, p.k === 'flame' ? 0.5 : 0.4, null, p.k);
      }
      if (p.k === 'flame') world.show?.('flame', [at[0] + f[0] * 1.6, at[1] + f[1] * 1.6, at[2] + f[2] * 1.6]); else if (n) world.show?.('shock', at);
    }
  }
  /** Recall: the way it came, gone back over. */
  function rewind(/** @type {any} */ r, /** @type {number} */ dt) {
    r.backT += dt * 1.5;
    while (r.backT >= HIST_S && r.back.length > 1) { r.backT -= HIST_S; r.back.pop(); }
    const a = r.back[r.back.length - 1], b = r.back[r.back.length - 2] ?? a, k = clamp(r.backT / HIST_S, 0, 1), p = sceneOf([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]);
    if (p) move(r, p, angle(a[3] + angle(b[3] - a[3]) * k));
    if (r.back.length <= 1) { r.back = null; r.hang = HANG_S; r.hist = []; }
  }

  // ---- what the look meets
  function ray() { const c = camera?.(); if (!c?.feet) return null; const eye = c.eye ?? [c.feet[0], c.feet[1] + 1.7, c.feet[2]], p = c.pitch ?? 0; return { c, eye, dir: [Math.sin(c.yaw) * Math.cos(p), Math.sin(p), Math.cos(c.yaw) * Math.cos(p)] }; }
  /** The machine of mine looked at, the part, and how far: { r, part, d } or null. */
  function seen(reach = 14) {
    const e = ray();
    if (!e) return null;
    let best = null, d = reach;
    for (const m of mine()) {
      const r = run.get(keyOf(m));
      if (!r?.at || r === held?.r || Math.hypot(r.at[0] - e.eye[0], r.at[2] - e.eye[2]) > reach + r.rad) continue;
      m.parts.forEach((/** @type {any} */ p, /** @type {number} */ i) => {
        const h = L.halfOf(p), R = inv3(mul3(r.R, p.r)), c = app3(r.R, p.o), o = app3(R, [e.eye[0] - r.at[0] - c[0], e.eye[1] - r.at[1] - c[1], e.eye[2] - r.at[2] - c[2]]), v = app3(R, e.dir);
        let t0 = 0, t1 = d;
        for (let k = 0; k < 3; k++) { const s = h[k] + 0.12; if (Math.abs(v[k]) < 1e-6) { if (Math.abs(o[k]) > s) return; continue; } const a = (-s - o[k]) / v[k], b = (s - o[k]) / v[k]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); if (t0 > t1) return; }
        if (t0 < d) { d = t0; best = { r, part: i, d: t0 }; }
      });
    }
    return best;
  }
  const under_ = () => { const b = host.motor?.(); return b?.groundKey ? run.get(b.groundKey) ?? null : null; };
  /** Looked down at the bare ground: where a boulder comes out of it, or null. */
  function groundAt() {
    const e = ray(), col = host.collider?.();
    if (!e || e.dir[1] > -0.38 || !col?.heightAt) return null;
    for (let k = 1.2; k < 6; k += 0.2) { const p = [e.eye[0] + e.dir[0] * k, e.eye[1] + e.dir[1] * k, e.eye[2] + e.dir[2] * k], y = col.heightAt(p[0], p[2]); if (Number.isFinite(y) && p[1] <= y) { const h = col.raycastHit?.(e.eye, e.dir, k - 0.3); return Number.isFinite(h?.dist) ? null : [p[0], y, p[2]]; } }
    return null;
  }
  function add(/** @type {any[]} */ parts, /** @type {number[]} */ at, /** @type {number} */ y) {
    const list = mine();
    if (list.length >= L.MACHINES_MAX) return null;
    const m = /** @type {any} */ ({ i: 1 + list.reduce((/** @type {number} */ n, /** @type {any} */ x) => Math.max(n, x.i), 0), n: toOwn(at), y, parts });
    list.push(m);
    const r = stateOf(m); r.at = at;
    return r;
  }
  function remove(/** @type {any} */ m) { const list = mine(), i = list.indexOf(m); if (i >= 0) list.splice(i, 1); drop(keyOf(m)); if (held?.r?.m === m) held = null; world.changed?.(); }

  // ---- ULTRAHAND
  function hold(/** @type {any} */ r) {
    const c = camera?.();
    if (!c) return false;
    const step = Math.PI / 4;
    held = { r, d: clamp(Math.hypot(r.at[0] - c.feet[0], r.at[2] - c.feet[2]), 2.4 + r.rad, 9 + r.rad), dy: Math.round(angle(r.m.y - c.yaw) / step) * step, near: null, nearAt: 0 };
    r.rest = false; r.back = null; r.hang = 0; r.v = [0, 0, 0]; r.m.on = false; r.burn = {};
    unsolid(r);
    return true;
  }
  function carry(/** @type {number} */ dt) {
    const e = ray(), h = held;
    if (!e || !h) return;
    const k = Math.min(1, dt * 9), want = [e.eye[0] + e.dir[0] * h.d, e.eye[1] + e.dir[1] * h.d, e.eye[2] + e.dir[2] * h.d], to = h.r.at.map((/** @type {number} */ v, /** @type {number} */ i) => v + (want[i] - v) * k), col = host.collider?.();
    const up = rise(col, h.r, [to[0], to[1] + 1.2, to[2]]) + 1.2;   // never into the ground
    if (up > 0 && up < 30) to[1] += up;
    move(h.r, to, angle(e.c.yaw + h.dy), false);
    keepWay(h.r);
    if (clock - h.nearAt < 0.12) return;
    h.nearAt = clock; h.near = null;
    let best = 1.7;
    for (const m of mine()) {
      const r = run.get(keyOf(m));
      if (!r?.at || r === h.r || m.parts.length + h.r.m.parts.length > L.PARTS_MAX || Math.hypot(r.at[0] - h.r.at[0], r.at[1] - h.r.at[1], r.at[2] - h.r.at[2]) > r.rad + h.r.rad + 2) continue;
      const g = L.glueSpot({ at: h.r.at, R: h.r.R, parts: h.r.m.parts }, { at: r.at, R: r.R, parts: m.parts }, best);
      if (g) { best = g[2]; h.near = { r, spot: g }; }
    }
  }

  function tick(/** @type {number} */ dt = 0) {
    const cam = camera?.(), feet = cam?.feet;
    if (!feet) return;
    dt = Math.min(0.1, Math.max(0, dt)); clock += dt;
    if (rev !== L.dwemerRev()) { rev = L.dwemerRev(); held = null; for (const k of [...run.keys()]) if (!run.get(k).from) drop(k); }
    const step = (/** @type {any} */ m, from = '') => {
      const r = stateOf(m, from);
      if (!r.at || r.org !== org) { const p = sceneOf(m.n); if (!p) return; r.at = p; r.org = org; r.mats = null; }
      if (Math.hypot(r.at[0] - feet[0], r.at[2] - feet[2]) > SIM_M) { if (r.col) unsolid(r); return; }
      if (r === held?.r) return;
      solid(r);
      if (from) {   // a friend's: toward where their game says
        const p = r.goal ? sceneOf(r.goal) : null;
        if (p) { const k = Math.min(1, dt * 8), y = angle(m.y + angle(r.goal[3] - m.y) * k), to = r.at.map((/** @type {number} */ v, /** @type {number} */ i) => v + (p[i] - v) * k); if (Math.hypot(p[0] - r.at[0], p[1] - r.at[1], p[2] - r.at[2]) > 0.004 || Math.abs(angle(r.goal[3] - m.y)) > 0.004) move(r, Math.hypot(p[0] - r.at[0], p[2] - r.at[2]) > 25 ? p : to, y); else r.goal = null; }
        return;
      }
      if (!r.col || dt <= 0) return;
      if (r.back) rewind(r, dt); else if (r.hang > 0) { r.hang -= dt; r.rest = false; r.v = [0, 0, 0]; } else if (!r.rest || m.on) { r.rest = false; for (let left = dt; left > 1e-4; left -= 0.05) drive(r, Math.min(0.05, left)); }
    };
    const o0 = sceneOf([0, 0, 0]), org = o0 ? o0.map((/** @type {number} */ v) => v.toFixed(2)).join() : '';
    for (const m of [...mine()]) step(m);
    for (const [id, list] of friends) for (const m of list) step(m, `${id}/`);
    if (held) carry(dt);
    if (clock - lookAt > 0.15) { lookAt = clock; looked = held ? null : seen(); }
  }
  function draw(/** @type {any} */ to, /** @type {any} */ view) {
    const feet = camera?.()?.feet;
    if (!feet) return;
    for (const r of run.values()) {
      if (!r.at || Math.hypot(r.at[0] - feet[0], r.at[2] - feet[2]) > DRAW_M) continue;
      r.mats ??= r.m.parts.map((/** @type {any} */ p) => { const m = model(p.k); if (!m) return null; const c = app3(r.R, p.o), a = mat(mul3(r.R, p.r), [r.at[0] + c[0], r.at[1] + c[1], r.at[2] + c[2]], p.s ?? 1, m.mid); return [m, a, transformedAabb(m.box, a)]; });
      if (r.mats.some((/** @type {any} */ x) => !x)) { const all = r.mats; r.mats = null; for (const x of all) if (x) view(to, x[2], x[0].gpu, x[1], null); continue; }
      for (const [m, a, box] of r.mats) view(to, box, m.gpu, a, m.gpu && r.m.parts[0].k.startsWith('m:') ? host.remap?.(m.gpu) ?? null : null);
    }
  }

  const world = /** @type {any} */ ({
    tick, draw,
    /** What Ultrahand could take now: `{ name, near }`, or null. */
    get looked() { return looked && run.get(looked.r.k) === looked.r ? looked : null; },
    get held() { return held; },
    riding: under_,
    /** The nearest thing of the land under the crosshair, still standing: 'log', 'boulder' or null. */
    landAhead() { const e = ray(); return e ? host.pull?.(e.eye, e.dir, 12, true)?.kind ?? (groundAt() ? 'boulder' : null) : null; },
    grab() {
      if (held) return true;
      const s = seen();
      if (s) return hold(s.r);
      const e = ray(), got = e && mine().length < L.MACHINES_MAX ? host.pull?.(e.eye, e.dir, 12, false) ?? (groundAt() ? { kind: 'boulder', at: groundAt() } : null) : null;
      if (!got) return false;
      const r = add([{ k: got.kind, o: [0, 0, 0], r: got.kind === 'log' ? L.axis3([1, 0, 0], -Math.PI / 2) : [...L.EYE] }], [got.at[0], got.at[1] + (got.kind === 'log' ? 2.1 : 0.6), got.at[2]], camera().yaw);
      return r ? hold(r) : false;
    },
    /** A part out of the bag, in the hand. */
    take(/** @type {string} */ k) {
      const e = ray();
      if (!e || held) return false;
      const r = add([{ k, o: [0, 0, 0], r: k === 'log' || k === 'beam' ? L.yaw3(Math.PI / 2) : [...L.EYE] }], [e.eye[0] + e.dir[0] * 3, e.eye[1] + e.dir[1] * 3, e.eye[2] + e.dir[2] * 3], e.c.yaw);
      return r ? hold(r) : false;
    },
    turn(/** @type {'left'|'right'|'up'|'down'} */ way) {
      if (!held) return;
      const step = Math.PI / 4, c = camera?.();
      if (way === 'left' || way === 'right') { held.dy = angle(held.dy + (way === 'left' ? -step : step)); return; }
      const a = (c?.yaw ?? 0) - held.r.m.y, side = [Math.cos(a), 0, -Math.sin(a)];
      L.turnParts(held.r.m.parts, L.axis3(side, way === 'up' ? -step : step)); held.r.mats = null;
    },
    reach(/** @type {number} */ by) { if (held) held.d = clamp(held.d + by, 2 + held.r.rad, 12 + held.r.rad); },
    /** Let go: 'glued', 'down', or null with nothing held. */
    release(glue = true) {
      const h = held;
      if (!h) return null;
      held = null;
      const near = glue ? h.near : null;
      if (near && run.get(near.r.k) === near.r) {
        const [p, q] = near.spot, by = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], B = near.r;
        B.m.parts.push(...L.joined({ at: h.r.at, R: h.r.R, parts: h.r.m.parts }, { at: B.at, R: B.R }, by));
        const c = L.recentre(B.m.parts), d = app3(B.R, c);
        move(B, [B.at[0] + d[0], B.at[1] + d[1], B.at[2] + d[2]], B.m.y, false);
        B.stale = true; B.rest = false; B.hist = []; B.burn = {}; B.rad = L.radiusOf(B.m.parts);
        remove(h.r.m);
        return 'glued';
      }
      h.r.stale = true; h.r.v = [0, 0, 0]; h.r.rest = false;
      world.changed?.();
      return 'down';
    },
    /** The part looked at, broken off the rest. */
    split() {
      const s = seen(), r = s?.r;
      if (!r || r.m.parts.length < 2 || mine().length >= L.MACHINES_MAX) return false;
      const [p] = r.m.parts.splice(s.part, 1), c = app3(r.R, p.o), n = add([{ ...p, o: [0, 0, 0] }], [r.at[0] + c[0], r.at[1] + c[1], r.at[2] + c[2]], r.m.y);
      const mid = L.recentre(r.m.parts), d = app3(r.R, mid);
      move(r, [r.at[0] + d[0], r.at[1] + d[1], r.at[2] + d[2]], r.m.y, false);
      r.stale = true; r.rest = false; r.hist = []; r.burn = {}; r.m.on = false;
      if (n) hold(n);
      world.changed?.();
      return true;
    },
    /** The machine stood on, else the one looked at, started or stopped: its new state, or null. */
    toggle() { const r = under_()?.from === '' ? under_() : seen()?.r; if (!r) return null; r.m.on = !r.m.on; r.burn = {}; r.rest = false; world.changed?.(); return r.m.on; },
    /** The machine looked at put back in the bag. */
    pack() { const s = held ? { r: held.r } : seen(); if (!s) return 0; const n = s.r.m.parts.length; for (const p of s.r.m.parts) if (!p.k.startsWith('m:')) L.givePart(p.k); remove(s.r.m); return n; },
    /** RECALL: the thing stood on or looked at sent back the way it came; false with none, or none that moved. */
    recall() { const u = under_(), r = u && u.from === '' ? u : seen(24)?.r; if (!r || r.hist.length < 3) return r ? 'still' : null; r.back = r.hist; r.hist = []; r.backT = 0; r.m.on = false; r.rest = false; r.v = [0, 0, 0]; return 'back'; },
    /** Loose parts of mine lying within `reach`: their counts, or (`use`) those taken up. */
    lying(use = /** @type {Record<string, number>|null} */ (null), reach = 14) {
      const feet = camera?.()?.feet, out = /** @type {Record<string, number>} */ ({});
      for (const m of [...mine()]) { const r = run.get(keyOf(m)); if (!feet || !r?.at || m.parts.length !== 1 || Math.hypot(r.at[0] - feet[0], r.at[2] - feet[2]) > reach) continue; const k = m.parts[0].k; if (use) { if (use[k] > 0) { use[k]--; remove(m); } } else out[k] = (out[k] ?? 0) + 1; }
      return out;
    },
    /** A schematic's parts, all at once in the hand. */
    make(/** @type {any[]} */ parts) { const e = ray(); if (!e || held) return false; const own = L.cleanParts(JSON.parse(JSON.stringify(parts))), rad = L.radiusOf(/** @type {any} */ (own)), r = add(own, [e.eye[0] + e.dir[0] * (3 + rad), e.eye[1] + 0.5, e.eye[2] + e.dir[2] * (3 + rad)], e.c.yaw); return r ? hold(r) : false; },
    /** What a friend's game is told: the parts of each, and where the moving ones are. */
    word: () => mine().map((/** @type {any} */ m) => L.cleanMachine(m)).filter(Boolean),
    poses: () => mine().filter((/** @type {any} */ m) => { const r = run.get(keyOf(m)); return r && (!r.rest || r === held?.r); }).map((/** @type {any} */ m) => [m.i, ...m.n.map((/** @type {number} */ v) => Math.round(v * 100) / 100), Math.round(m.y * 100) / 100]),
    friend(/** @type {string} */ id, /** @type {any} */ list) { for (const m of friends.get(id) ?? []) drop(keyOf(m, `${id}/`)); if (list) friends.set(id, (Array.isArray(list) ? list : []).slice(0, L.MACHINES_MAX).map(L.cleanMachine).filter(Boolean)); else friends.delete(id); },
    friendAt(/** @type {string} */ id, /** @type {any} */ rows) { for (const q of (Array.isArray(rows) ? rows : []).slice(0, L.MACHINES_MAX)) { const m = friends.get(id)?.find((x) => x.i === q?.[0]); if (m && q.length === 5 && q.every(Number.isFinite)) { m.n = q.slice(1, 4); const r = run.get(keyOf(m, `${id}/`)); if (r) r.goal = q.slice(1, 5); } } },
    friendIds: () => [...friends.keys()],
    resync() { for (const r of run.values()) { const p = sceneOf(r.m.n); if (p) { r.at = p; r.mats = null; r.org = null; } } },
    takeDown() { if (held) { held.r.stale = true; held = null; } for (const k of [...run.keys()]) drop(k); },
    release_() { world.takeDown(); if (_live === world) _live = null; },
    _run: run, _stateOf: stateOf,
  });
  _live = world;
  return world;
}
