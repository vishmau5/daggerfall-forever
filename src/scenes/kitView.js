// @ts-check
// THE CREATION KIT, THE RENDER WINDOW (Daggerfall Ultimate): a dungeon being built, or one thing looked at, drawn by the game's own
// renderer on the page's canvas, with the grid, the boxes and the three arrows drawn over it on a canvas of its own. It moves what the
// editor says and tells it what was touched; it changes nothing of a mod by itself.
import { perspective, mirrorProjectionX, lookAt, multiply, trs, transformPoint } from '../world/mat4.js';
import { transformedAabb, localAabb } from '../render/frustum.js';
import { drawnFlat } from '../characters/nudeFlats.js';
import { WORLD_FRAME } from '../render/renderer.js';
import { remapSubMeshes } from '../world/texRemap.js';
import { applyTextureTable, dungeonTextureTable } from '../world/dungeon/dungeonTextures.js';
import { classicBillboardSize } from '../world/rmbFlats.js';
import { capturePointer } from '../ui/pointerCapture.js';
import { CLIMES, KIT_LOCATION_ID, EXIT_MODEL } from '../systems/kit/kitDungeon.js';
import { matrixOf, rayBox, rayMesh, snapTo, magnet, rayFloor, alongAxis, eyeOf } from '../systems/kit/kitPick.js';
import { ENEMY_BASICS } from '../characters/enemy/enemyBasics.js';

const AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], INK = ['#e0503c', '#58b84a', '#4a86e8'], FOV = 1.05;
const MARK = /** @type {Record<string, [string, string]>} */ ({ s: ['#58b84a', 'IN'], x: ['#e0b03a', 'OUT'], t: ['#e0b03a', '$'], l: ['#ffe28a', '*'], e: ['#e0503c', '!'], z: ['#b07ae0', 'E'], p: ['#5cc0d8', 'P'] });

/** `{ renderer, canvas, pipeline, over }`: `over` the canvas laid over the game's own, which the fingers touch. @param {any} o */
export function createKitView({ renderer, canvas, pipeline, over, room }) {
  const ctx2 = over.getContext('2d'), meshes = new Map(), pics = new Map(), batches = new Map(), remap = new Map();
  let dg = /** @type {any} */ (null), solo = /** @type {any} */ (null), chosen = new Set(), tool = 'move', grid = 0.8, pull = true, cut = 1e9, lit = false, on = true, raf = 0, lookKey = '', table = /** @type {number[]} */ ([]);
  const layers = { arch: true, lights: true, foes: true, triggers: true };
  const bookmarks = /** @type {Map<number, any>} */ (new Map());
  const layerOn = (/** @type {any} */ x) => {
    if (x.k === 'l') return layers.lights;
    if (x.k === 'e') return layers.foes;
    if (x.k === 'z') return layers.triggers;
    return layers.arch;
  };
  const cam = { at: [0, 0, 0], yaw: 0.6, pitch: -0.5, dist: 30 };
  let on_ = /** @type {any} */ ({ pick() {}, moved() {}, done() {}, missing() {} }), vp = /** @type {any} */ (null), ray = /** @type {any} */ (null), frameNo = 0, shown = 0;

  function mesh(/** @type {number} */ id) {
    const had = meshes.get(id);
    if (had) return had.gpu ? had : null;
    const m = /** @type {any} */ ({ gpu: null }); meshes.set(id, m);
    Promise.resolve(pipeline.getGpuMesh(id)).then((gpu) => { const cpu = pipeline.cpuModels?.get?.(id); if (!gpu || !cpu?.positions) { m.none = true; on_.missing(id); return; } m.cpu = cpu; m.box = localAabb(cpu.positions); m.gpu = gpu; wear(m); }).catch(() => { m.none = true; });
    return null;
  }
  /** A model in this dungeon's wall pictures. */
  function wear(/** @type {any} */ m) {
    if (!table.length || m.worn === lookKey) return;
    m.worn = lookKey;
    const climate = (CLIMES[dg?.clime ?? 2] ?? CLIMES[2]).climateType;
    remapSubMeshes(m.cpu.subMeshes, remap, (/** @type {number} */ a) => applyTextureTable(a, table, climate), { getTexture: pipeline.getTexture, uploadRecord: pipeline.uploadRecord }).catch(() => {});
  }
  function look() {
    const k = dg ? `${dg.look}|${dg.clime}` : '';
    if (k === lookKey) return;
    lookKey = k; remap.clear(); table = [];
    if (dg) { try { table = dungeonTextureTable({ locationId: KIT_LOCATION_ID + (dg.look % 4000), mapId: 0, worldClimate: CLIMES[dg.clime].worldClimate }); } catch (e) { console.warn('[kit] look', e); } for (const m of meshes.values()) if (m.gpu) wear(m); }
  }
  function picture(/** @type {number} */ a, /** @type {number} */ r) {
    const k = `${a}_${r}`;
    if (pics.has(k)) return pics.get(k);
    pics.set(k, null);
    Promise.resolve(pipeline.getTexture(a)).then((tex) => { if (!tex || !(r < (tex.recordCount ?? Infinity))) return; pipeline.uploadRecordFrame(a, r, 0); pics.set(k, classicBillboardSize(tex, r)); }).catch(() => {});
    return null;
  }
  const faceOfFoe = (/** @type {any} */ foe) => { const b = /** @type {any} */ (ENEMY_BASICS)[on_.baseOf?.(foe) ?? foe.b]; return b?.maleTexture ? [b.maleTexture, 0] : null; };
  const flatOf = (/** @type {any} */ x) => (x.k === 'f' ? x.f : x.k === 'e' ? faceOfFoe(x.foe) : x.k === 'p' ? on_.faceOf?.(x.who) ?? null : null);
  /** A picture standing where it is: `low` its foot. */
  function stand(/** @type {string} */ key, /** @type {number[]} */ f, /** @type {number[]} */ at, centred = false) {
    f = drawnFlat(f[0], f[1]);   // never a nude one while Show Nudity is off
    const z = picture(f[0], f[1]);
    if (!z) return null;
    const foot = [at[0], at[1] - (centred ? z.h / 2 : 0), at[2]], sig = `${f}|${foot.map((v) => v.toFixed(3))}`;
    let b = batches.get(key);
    if (b?.sig !== sig) { if (b) renderer.destroyBillboardBatch(b.batch); b = { sig, batch: renderer.createBillboardBatch(f[0], f[1], z, [foot]), box: [foot[0] - z.w / 2, foot[1], foot[2] - z.w / 2, foot[0] + z.w / 2, foot[1] + z.h, foot[2] + z.w / 2] }; b.batch.frame = 0; batches.set(key, b); }
    b.seen = frameNo;
    return b;
  }
  const modelOf = (/** @type {any} */ x) => (x.k === 'm' ? x.m : x.k === 'x' ? EXIT_MODEL : 0);
  /** A thing's box now, or a small one about its point. */
  function boxOf(/** @type {any} */ x) {
    const id = modelOf(x), m = id ? mesh(id) : null;
    if (m) return transformedAabb(m.box, matrixOf(x));
    const b = batches.get(`o${x.i}`);
    if (b) return b.box;
    return [x.at[0] - 0.3, x.at[1] - 0.3, x.at[2] - 0.3, x.at[0] + 0.3, x.at[1] + 0.3, x.at[2] + 0.3];
  }
  const seenCut = (/** @type {any} */ b) => !(cut < 1e8) || b[1] < cut;

  // ---- drawing
  /** The part of the page the panels leave free, as shares of it. */
  const free = () => { const w = over.clientWidth || 1, h = over.clientHeight || 1, r = room?.() ?? { x: 0, y: 0, w, h }; return { sx: ((r.x + r.w / 2) / w) * 2 - 1, sy: 1 - ((r.y + r.h / 2) / h) * 2, w, h }; };
  function frame() {
    raf = requestAnimationFrame(frame);
    if (!on) return;
    frameNo++;
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, f = free(), { eye, fwd } = eyeOf(cam);
    look();
    const proj = multiply(trs(f.sx, f.sy, 0, 0, 0, 0), mirrorProjectionX(perspective(FOV, w / h, 0.1, 900))), view = lookAt(eye, [eye[0] + fwd[0], eye[1] + fwd[1], eye[2] + fwd[2]], [0, 1, 0]);
    vp = multiply(proj, view);
    renderer.setWorldViewport?.(null); renderer.setClipY(cut);
    if (lit && dg) {
      renderer.setLighting(new Float32Array([0.16, 0.16, 0.2]), 0.22);
      renderer.setFog('linear', 8, 52, 0, new Float32Array([0.05, 0.05, 0.07]));
      const pts = [];
      for (const x of dg.objs) {
        if (x.k === 'l' && layers.lights && pts.length < 32 * 4) {
          pts.push(x.at[0], x.at[1], x.at[2], Math.max(2, Number(x.rad) || 9));
        }
      }
      renderer.setPointLights(new Float32Array(pts), null, null);
    } else {
      renderer.setLighting(new Float32Array([0.95, 0.93, 0.9]), 0.55);
      renderer.setFog('none', 0, 0, 0, new Float32Array([0, 0, 0]));
      renderer.setPointLights(new Float32Array(0), null, null);
    }
    renderer.beginFrame(proj, view, new Float32Array([0.35, -0.8, 0.45]), WORLD_FRAME);
    const flats = [];
    shown = 0;
    if (solo) {
      if (solo.m) { const m = mesh(solo.m); if (m) { renderer.drawMesh(m.gpu, trs(-(m.box[0] + m.box[3]) / 2, -m.box[1], -(m.box[2] + m.box[5]) / 2, 0, 0, 0), null); shown++; } }
      else if (solo.f) { const b = stand('solo', solo.f, [0, 0, 0]); if (b) { b.batch.tint = solo.tint ?? null; flats.push(b.batch); } }
    } else if (dg) for (const x of dg.objs) {
      if (!layerOn(x)) continue;
      const id = modelOf(x);
      if (id) { const m = mesh(id); if (!m) continue; const k = matrixOf(x); if (!seenCut(transformedAabb(m.box, k))) continue; renderer.drawMesh(m.gpu, k, remap); shown++; }
      else { const p = flatOf(x); if (p) { const b = stand(`o${x.i}`, p, x.k === 'e' ? [x.at[0], x.at[1] - 0.9, x.at[2]] : x.at, x.k === 'f'); if (b && seenCut(b.box)) flats.push(b.batch); } }
    }
    for (const [k, b] of batches) if (b.seen !== frameNo) { renderer.destroyBillboardBatch(b.batch); batches.delete(k); }
    renderer.drawBillboards(flats, new Float32Array([Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)]), new Float32Array([0, 1, 0]));
    renderer.resolveFrame();
    drawOver();
  }
  /** A scene point on the page, or null behind the eye. */
  function onPage(/** @type {ArrayLike<number>} */ p) {
    if (!vp) return null;
    const w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
    if (w < 0.1) return null;
    return [((vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) / w * 0.5 + 0.5) * over.clientWidth, (0.5 - (vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) / w * 0.5) * over.clientHeight];
  }
  /** The ray under a point of the page. */
  function rayAt(/** @type {number} */ x, /** @type {number} */ y) {
    const f = free(), { eye, fwd, right } = eyeOf(cam), t = Math.tan(FOV / 2), nx = (x / f.w) * 2 - 1 - f.sx, ny = 1 - (y / f.h) * 2 - f.sy, up = [fwd[1] * right[2] - fwd[2] * right[1], fwd[2] * right[0] - fwd[0] * right[2], fwd[0] * right[1] - fwd[1] * right[0]], a = (nx * t * f.w) / f.h, b = ny * t;
    const d = [0, 1, 2].map((i) => fwd[i] + right[i] * a + up[i] * b), n = Math.hypot(...d);
    return { o: eye, d: d.map((v) => v / n) };
  }
  function line(/** @type {any} */ a, /** @type {any} */ b, /** @type {string} */ ink, wide = 1) { const p = onPage(a), q = onPage(b); if (!p || !q) return; ctx2.strokeStyle = ink; ctx2.lineWidth = wide; ctx2.beginPath(); ctx2.moveTo(p[0], p[1]); ctx2.lineTo(q[0], q[1]); ctx2.stroke(); }
  const middle = () => { const l = dg?.objs.filter((/** @type {any} */ x) => chosen.has(x.i)) ?? []; if (!l.length) return null; const s = [0, 0, 0]; for (const x of l) for (let i = 0; i < 3; i++) s[i] += x.at[i] / l.length; return s; };
  const armLen = (/** @type {number[]} */ p) => Math.max(0.8, Math.hypot(p[0] - eyeOf(cam).eye[0], p[1] - eyeOf(cam).eye[1], p[2] - eyeOf(cam).eye[2]) * 0.16);
  function drawOver() {
    const r = Math.min(2, globalThis.devicePixelRatio || 1), w = over.clientWidth, h = over.clientHeight;
    if (over.width !== Math.round(w * r) || over.height !== Math.round(h * r)) { over.width = Math.round(w * r); over.height = Math.round(h * r); }
    ctx2.setTransform(r, 0, 0, r, 0, 0); ctx2.clearRect(0, 0, w, h);
    if (solo || !dg) return;
    const step = cam.dist > 60 ? 12.8 : cam.dist > 24 ? 6.4 : 3.2, cx = Math.round(cam.at[0] / step) * step, cz = Math.round(cam.at[2] / step) * step, y = cam.at[1], n = 8;
    for (let i = -n; i <= n; i++) { const ink = 'rgba(190,200,215,0.13)'; line([cx + i * step, y, cz - n * step], [cx + i * step, y, cz + n * step], ink); line([cx - n * step, y, cz + i * step], [cx + n * step, y, cz + i * step], ink); }
    ctx2.font = 'bold 11px sans-serif'; ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle';
    for (const x of dg.objs) {
      if (!layerOn(x)) continue;
      const k = MARK[x.k];
      if (!k || x.at[1] > cut) continue;
      const p = onPage(x.at);
      if (!p) continue;
      ctx2.fillStyle = 'rgba(12,14,18,0.72)'; ctx2.beginPath(); ctx2.arc(p[0], p[1], 11, 0, 7); ctx2.fill(); ctx2.strokeStyle = k[0]; ctx2.lineWidth = chosen.has(x.i) ? 3 : 1.5; ctx2.stroke(); ctx2.fillStyle = k[0]; ctx2.fillText(k[1], p[0], p[1] + 0.5);
      if (x.k === 'z' || (x.k === 'l' && chosen.has(x.i))) { let was = null; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, q = [x.at[0] + Math.cos(a) * x.rad, x.at[1], x.at[2] + Math.sin(a) * x.rad]; if (was) line(was, q, k[0]); was = q; } }
    }
    for (const x of dg.objs) if (chosen.has(x.i)) { const b = boxOf(x), c = [[0, 1, 2], [3, 1, 2], [3, 1, 5], [0, 1, 5], [0, 4, 2], [3, 4, 2], [3, 4, 5], [0, 4, 5]].map((i) => i.map((j) => b[j])); for (const [a, d] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]]) line(c[a], c[d], 'rgba(255,214,90,0.9)', 1.5); if (x.u?.nx) { const to = dg.objs.find((/** @type {any} */ q) => q.i === x.u.nx); if (to) line(x.at, to.at, '#b07ae0', 2); } }
    const p = middle();
    if (!p || tool === 'look') return;
    const len = armLen(p);
    if (tool === 'move') AXES.forEach((a, i) => { const q = [p[0] + a[0] * len, p[1] + a[1] * len, p[2] + a[2] * len]; line(p, q, INK[i], 3); const e = onPage(q); if (e) { ctx2.fillStyle = INK[i]; ctx2.beginPath(); ctx2.arc(e[0], e[1], 8, 0, 7); ctx2.fill(); } });
    else { let was = null; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, q = [p[0] + Math.cos(a) * len, p[1], p[2] + Math.sin(a) * len]; if (was) line(was, q, INK[1], 3); was = q; } }
  }

  // ---- fingers and mouse
  /** What is under a point of the page: an object's number, or 0. */
  function pick(/** @type {number} */ x, /** @type {number} */ y) {
    if (!dg) return 0;
    let best = 0, near = 20;
    for (const q of dg.objs) { if (!MARK[q.k] || q.at[1] > cut) continue; const p = onPage(q.at); if (!p) continue; const d = Math.hypot(p[0] - x, p[1] - y); if (d < near) { near = d; best = q.i; } }
    if (best) return best;
    const r = rayAt(x, y); let far = Infinity;
    for (const q of dg.objs) {
      const id = modelOf(q), b = boxOf(q);
      if (!seenCut(b) || rayBox(r.o, r.d, b) == null) continue;
      if (id) { const m = mesh(id); if (!m) continue; const t = rayMesh(r.o, r.d, m.cpu.positions, m.cpu.indices, matrixOf(q), cut); if (t != null && t < far) { far = t; best = q.i; } } else if (flatOf(q)) { const t = rayBox(r.o, r.d, b); if (t != null && t < far) { far = t; best = q.i; } }
    }
    return best;
  }
  const touch = new Map(); let drag = /** @type {any} */ (null);
  const spot = (/** @type {any} */ e) => { const r = over.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function grab(/** @type {number} */ x, /** @type {number} */ y) {
    const p = middle();
    if (!p || tool === 'look') return null;
    const len = armLen(p), list = dg.objs.filter((/** @type {any} */ q) => chosen.has(q.i)).map((/** @type {any} */ q) => ({ q, at: [...q.at], r: [...(q.r ?? [0, 0, 0])] }));
    if (tool === 'move') for (let i = 0; i < 3; i++) { const e = onPage([0, 1, 2].map((j) => p[j] + AXES[i][j] * len)); if (e && Math.hypot(e[0] - x, e[1] - y) < 24) { const r = rayAt(x, y); return { how: 'axis', i, p, from: alongAxis(r.o, r.d, p, AXES[i]), list }; } }
    const hit = pick(x, y);
    if (tool === 'turn' && (chosen.has(hit) || (onPage(p) && Math.hypot(onPage(p)[0] - x, onPage(p)[1] - y) < 90))) return { how: 'turn', p, x, list };
    if (tool === 'move' && chosen.has(hit)) { const r = rayAt(x, y), at = rayFloor(r.o, r.d, p[1]); return at ? { how: 'plane', p, from: at, list } : null; }
    return null;
  }
  function pullIt(/** @type {any} */ g, /** @type {number} */ x, /** @type {number} */ y) {
    const r = rayAt(x, y);
    if (g.how === 'turn') { const step = grid > 0 ? 15 : 1, a = snapTo((x - g.x) * 0.6, step); for (const l of g.list) { l.q.r = [l.r[0], (((l.r[1] + a) % 360) + 360) % 360, l.r[2]]; const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), dx = l.at[0] - g.p[0], dz = l.at[2] - g.p[2]; l.q.at = [g.p[0] + dx * c + dz * s, l.at[1], g.p[2] - dx * s + dz * c]; } on_.moved(); return; }
    let by = [0, 0, 0];
    if (g.how === 'axis') { const s = alongAxis(r.o, r.d, g.p, AXES[g.i]); if (s == null || g.from == null) return; by = AXES[g.i].map((v) => v * (s - g.from)); }
    else { const at = rayFloor(r.o, r.d, g.p[1]); if (!at) return; by = [at[0] - g.from[0], 0, at[2] - g.from[2]]; }
    const first = g.list[0], to = [0, 1, 2].map((i) => (Math.abs(by[i]) > 1e-6 ? snapTo(first.at[i] + by[i], grid) - first.at[i] : 0));
    for (const l of g.list) l.q.at = [0, 1, 2].map((i) => Math.round((l.at[i] + to[i]) * 1000) / 1000);
    if (pull && g.list.length === 1 && modelOf(first.q)) {
      const b = boxOf(first.q), others = dg.objs.filter((/** @type {any} */ q) => !chosen.has(q.i) && modelOf(q)).map(boxOf).filter((/** @type {any} */ q) => q[0] < b[3] + 4 && q[3] > b[0] - 4 && q[2] < b[5] + 4 && q[5] > b[2] - 4), m = magnet(b, others);
      first.q.at = first.q.at.map((/** @type {number} */ v, /** @type {number} */ i) => Math.round((v + (Math.abs(by[i]) > 1e-6 ? m[i] : 0)) * 1000) / 1000);
    }
    on_.moved();
  }
  const turn = (/** @type {number} */ dx, /** @type {number} */ dy) => { cam.yaw += dx * 0.006; cam.pitch = Math.max(-1.5, Math.min(1.2, cam.pitch - dy * 0.006)); };
  const slide = (/** @type {number} */ dx, /** @type {number} */ dy) => { const k = cam.dist / (over.clientHeight || 400) * 1.15, { right } = eyeOf(cam), f = [Math.sin(cam.yaw), 0, Math.cos(cam.yaw)]; for (let i = 0; i < 3; i++) cam.at[i] += -right[i] * dx * k + f[i] * dy * k; };
  const zoom = (/** @type {number} */ k) => { cam.dist = Math.max(1.5, Math.min(260, cam.dist * k)); };
  over.addEventListener('pointerdown', (/** @type {any} */ e) => {
    const [x, y] = spot(e); capturePointer(over, e.pointerId); touch.set(e.pointerId, [x, y]); e.preventDefault(); document.activeElement?.blur?.();
    if (touch.size === 2) { if (drag?.g) on_.done(); drag = { two: [...touch.values()].map((p) => [...p]) }; return; }
    drag = { x, y, x0: x, y0: y, far: 0, pan: e.button === 2 || e.button === 1 || e.shiftKey, g: e.button === 0 && !solo ? grab(x, y) : null, more: e.ctrlKey };
  });
  over.addEventListener('pointermove', (/** @type {any} */ e) => {
    if (!touch.has(e.pointerId) || !drag) return;
    const [x, y] = spot(e); touch.set(e.pointerId, [x, y]);
    if (drag.two) { const [a, b] = [...touch.values()], [c, d] = drag.two; if (!b) return; slide((a[0] + b[0] - c[0] - d[0]) / 2, (a[1] + b[1] - c[1] - d[1]) / 2); zoom(Math.hypot(c[0] - d[0], c[1] - d[1]) / Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1]))); drag.two = [[...a], [...b]]; return; }
    const dx = x - drag.x, dy = y - drag.y; drag.x = x; drag.y = y; drag.far = Math.max(drag.far, Math.hypot(x - drag.x0, y - drag.y0));
    if (drag.far < 5) return;
    if (drag.g) pullIt(drag.g, x, y); else if (drag.pan) slide(dx, dy); else turn(dx, dy);
  });
  const up = (/** @type {any} */ e) => {
    if (!touch.delete(e.pointerId) || !drag) return;
    const d = drag; if (d.two) { if (!touch.size) drag = null; return; }
    drag = null;
    if (d.g && d.far >= 5) on_.done(); else if (d.far < 5 && !solo && e.type === 'pointerup') on_.pick(pick(d.x0, d.y0), !!d.more);
  };
  over.addEventListener('pointerup', up); over.addEventListener('pointercancel', up);
  over.addEventListener('wheel', (/** @type {any} */ e) => { zoom(e.deltaY > 0 ? 1.12 : 1 / 1.12); e.preventDefault(); }, { passive: false });
  over.addEventListener('contextmenu', (/** @type {any} */ e) => e.preventDefault());

  raf = requestAnimationFrame(frame);
  return {
    cam, set hooks(/** @type {any} */ h) { on_ = { ...on_, ...h }; },
    /** The dungeon shown; its own record, moved in place as it is pulled. */
    dungeon(/** @type {any} */ d) { const fresh = dg?.id !== d?.id; dg = d; solo = null; if (d && fresh) { cut = 1e9; this.home(); } },
    /** One thing alone: { m } or { f, tint }. */
    solo(/** @type {any} */ x) { solo = x; dg = null; if (!x) return; cam.at = [0, x.m ? 1.5 : 0.9, 0]; cam.yaw = 0.5; cam.pitch = -0.12; cam.dist = x.m ? 9 : 4; if (x.m) { let n = 0; const fit = () => { const m = mesh(x.m); if (m && solo === x) { cam.dist = Math.max(2.5, Math.hypot(m.box[3] - m.box[0], m.box[4] - m.box[1], m.box[5] - m.box[2]) * 1.15); cam.at = [0, (m.box[4] - m.box[1]) / 2, 0]; } else if (n++ < 40 && solo === x) setTimeout(fit, 60); }; fit(); } else if (x.f) { let n = 0; const fit = () => { const z = picture(x.f[0], x.f[1]); if (z && solo === x) { cam.at = [0, z.h / 2, 0]; cam.dist = Math.max(1.2, Math.max(z.h, z.w) * 1.7); } else if (n++ < 40 && solo === x) setTimeout(fit, 60); }; fit(); } },
    choose(/** @type {Set<number>} */ s) { chosen = s; }, set tool(/** @type {string} */ v) { tool = v; }, get tool() { return tool; }, set grid(/** @type {number} */ v) { grid = v; }, get grid() { return grid; }, set pull(/** @type {boolean} */ v) { pull = v; }, get pull() { return pull; },
    set cut(/** @type {number} */ v) { cut = v; }, get cut() { return cut; }, set lit(/** @type {boolean} */ v) { lit = !!v; }, get lit() { return lit; }, layers, zoom, boxOf,
    /** Drop selected dungeon objects straight down onto the nearest floor mesh. */
    dropToFloor(/** @type {Set<number>} */ ids = chosen) {
      if (!dg || !ids.size) return 0;
      let moved = 0;
      for (const x of dg.objs) {
        if (!ids.has(x.i)) continue;
        const origin = [x.at[0], x.at[1] + 0.5, x.at[2]];
        let bestT = Infinity;
        for (const other of dg.objs) {
          if (ids.has(other.i)) continue;
          const id = modelOf(other);
          if (!id) continue;
          const m = mesh(id);
          if (!m) continue;
          const hit = rayMesh(origin, [0, -1, 0], m.cpu.positions, m.cpu.indices, matrixOf(other), cut);
          if (hit != null && hit > 0.05 && hit < bestT) bestT = hit;
        }
        if (bestT < Infinity) {
          x.at = [x.at[0], Math.round((origin[1] - bestT) * 1000) / 1000, x.at[2]];
          moved++;
        }
      }
      return moved;
    },
    saveBookmark(/** @type {number} */ slot) { bookmarks.set(slot, { at: [...cam.at], yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist }); },
    gotoBookmark(/** @type {number} */ slot) { const b = bookmarks.get(slot); if (!b) return false; cam.at = [...b.at]; cam.yaw = b.yaw; cam.pitch = b.pitch; cam.dist = b.dist; return true; },
    captureThumb() { try { return canvas?.toDataURL?.('image/png') ?? null; } catch { return null; } },
    /** Everything in sight. */
    home() { if (!dg?.objs.length) { cam.at = [0, 0, 0]; cam.dist = 22; return; } const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (const x of dg.objs) for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], x.at[i]); b[i + 3] = Math.max(b[i + 3], x.at[i]); } cam.at = [0, 1, 2].map((i) => (b[i] + b[i + 3]) / 2); cam.dist = Math.max(14, Math.hypot(b[3] - b[0], b[5] - b[2]) * 0.95); cam.pitch = -0.75; },
    /** The chosen thing in the middle. */
    focus() { const p = middle(); if (!p) return; cam.at = [...p]; const l = dg.objs.filter((/** @type {any} */ x) => chosen.has(x.i)).map(boxOf); cam.dist = Math.max(4, Math.min(60, Math.max(...l.map((/** @type {any} */ b) => Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]))) * 1.6)); },
    at: () => [...cam.at].map((v) => Math.round(snapTo(v, grid) * 1000) / 1000), known: (/** @type {number} */ id) => !meshes.get(id)?.none, drawn: () => shown, pick, onPage,
    pause(/** @type {boolean} */ v) { on = !v; },
    end() { solo = null; cancelAnimationFrame(raf); for (const b of batches.values()) renderer.destroyBillboardBatch(b.batch); batches.clear(); renderer.setClipY(null); over.remove(); },
  };
}
