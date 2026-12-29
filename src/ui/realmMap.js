// @ts-check
// TOWN POLITICS, THE MAP OF REALMS (Daggerfall Ultimate): the land of a region coloured by whose it is, to drag, pinch and press. The
// picture is systems/politics/realmLaw.js's (drawLand); `data` is townPolitics.js's `realmMap`. Used by the town hall's Map tab; the
// travel map lays the same picture under its marks (landPicture).
import { drawLand } from '../systems/politics/realmLaw.js';
import { PIXEL_STACK } from './pixelifyFive.js';

/** A region's land as a canvas, six points to a map pixel. */
export function landPicture(/** @type {any} */ cells, /** @type {any} */ look, alpha = 200, doc = globalThis.document) {
  if (!cells.w || !cells.h) return null;
  const pic = drawLand(cells, look, 6, alpha), c = doc.createElement('canvas');
  c.width = pic.width; c.height = pic.height;
  const g = c.getContext('2d');
  if (!g) return null;
  const img = g.createImageData(pic.width, pic.height);
  img.data.set(pic.data);
  g.putImageData(img, 0, 0);
  return c;
}
const rgb = (/** @type {number[]} */ i) => `rgb(${i.join()})`;

/**
 * `d` { sig, cells, holds: [{ k, x, y, type, name, wild }], look, names: [{ x, y, n, name }], me: [x, y] | null, wars: [{ a: [x, y], b: [x, y], foe }] }.
 * `view` is kept by the caller between paints: { zoom, cx, cy, sig, pic }. `pick(k)` a holding pressed. Answers the box to put in the page.
 */
export function createRealmMap(/** @type {any} */ d, /** @type {any} */ view, /** @type {string|null} */ picked, /** @type {(k: string) => void} */ pick, doc = globalThis.document) {
  const box = doc.createElement('div'), canvas = doc.createElement('canvas'), ctx = canvas.getContext('2d');
  box.className = 'th-canvas';
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab';
  box.append(canvas);
  if (view.sig !== d.sig) { view.sig = d.sig; view.pic = landPicture(d.cells, d.look, 255, doc); }
  let W = 0, H = 0, dpr = 1;
  const at = d.holds.find((/** @type {any} */ h) => h.k === picked);
  if (view.region !== d.region) { view.region = d.region; view.zoom = 0; }
  const toX = (/** @type {number} */ x) => W / 2 + (x - view.cx) * view.zoom, toY = (/** @type {number} */ y) => H / 2 + (y - view.cy) * view.zoom;
  function label(/** @type {string} */ text, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ size, ink = '#fff8e0') {
    if (!ctx) return;
    ctx.font = `600 ${size}px ${PIXEL_STACK}`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,14,8,.85)'; ctx.fillStyle = ink;
    ctx.strokeText(text, x, y); ctx.fillText(text, x, y);
  }
  function draw() {
    if (!ctx || !W) return;
    const z = view.zoom, c = d.cells;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#23323c'; ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;
    if (view.pic) ctx.drawImage(view.pic, toX(c.x0), toY(c.y0), c.w * z, c.h * z);
    for (const h of d.holds) {
      const x = toX(h.x + 0.5), y = toY(h.y + 0.5);
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20 || (z < 5 && h.type > 1)) continue;
      const r = Math.max(1.6, z * [0.34, 0.24, 0.17, 0.17][h.type]);
      ctx.fillStyle = h.wild ? '#f0a060' : '#fdf6de'; ctx.strokeStyle = 'rgba(20,14,8,.9)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (h.wild) { ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x + r * 1.2, y + r); ctx.lineTo(x - r * 1.2, y + r); ctx.closePath(); } else if (h.type === 0) ctx.rect(x - r, y - r, r * 2, r * 2); else ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      if (h.k === picked) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2); ctx.stroke(); }
    }
    for (const w of d.wars) {
      const x0 = toX(w.a[0] + 0.5), y0 = toY(w.a[1] + 0.5), x1 = toX(w.b[0] + 0.5), y1 = toY(w.b[1] + 0.5), a = Math.atan2(y1 - y0, x1 - x0);
      ctx.strokeStyle = w.foe ? '#ff5a4a' : '#ffe27a'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 12 * Math.cos(a - 0.45), y1 - 12 * Math.sin(a - 0.45)); ctx.lineTo(x1 - 12 * Math.cos(a + 0.45), y1 - 12 * Math.sin(a + 0.45)); ctx.fill();
    }
    if (d.me) { const x = toX(d.me[0] + 0.5), y = toY(d.me[1] + 0.5); ctx.fillStyle = '#4fd2ff'; ctx.strokeStyle = '#10222c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y - 13); ctx.lineTo(x + 6, y - 13); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    // names last, and none on another: the greatest realms from afar, the settlements close by
    const used = /** @type {number[][]} */ ([]), put = (/** @type {string} */ text, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ size) => {
      ctx.font = `600 ${size}px ${PIXEL_STACK}`;
      const w = ctx.measureText(text).width / 2 + 3, r = [x - w, y - size, x + w, y + 4];
      if (x < 0 || y < 0 || x > W || y > H || used.some((u) => u[0] < r[2] && u[2] > r[0] && u[1] < r[3] && u[3] > r[1])) return;
      used.push(r); label(text, x, y, size);
    };
    if (at) put(at.name, toX(at.x + 0.5), toY(at.y + 0.5) - Math.max(9, z * 0.5), 13);
    if (z < 17) for (const n of d.names) { const size = Math.max(11, Math.min(19, Math.sqrt(n.n) * z * 0.14)); if (Math.sqrt(n.n) * z > 34) put(n.name, toX(n.x), toY(n.y), size); }
    if (z >= 11) for (const h of [...d.holds].sort((a, b) => a.type - b.type)) if (z >= [11, 14, 19, 19][h.type]) put(h.name, toX(h.x + 0.5), toY(h.y + 0.5) - z * 0.42, 11);
  }
  function hold() { const c = d.cells; view.zoom = Math.max(fit() * 0.8, Math.min(48, view.zoom)); view.cx = Math.max(c.x0, Math.min(c.x0 + c.w, view.cx)); view.cy = Math.max(c.y0, Math.min(c.y0 + c.h, view.cy)); }
  const fit = () => Math.max(1, Math.min(W / Math.max(1, d.cells.w), H / Math.max(1, d.cells.h)));
  function size() {
    const r = box.getBoundingClientRect();
    if (!r.width || !r.height) return;
    // the page may be zoomed: the canvas counts in its own points
    W = box.clientWidth; H = box.clientHeight; dpr = Math.min(3, globalThis.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (!view.zoom) { const from = at ? [at.x, at.y] : d.me ?? [d.cells.x0 + d.cells.w / 2, d.cells.y0 + d.cells.h / 2]; view.cx = from[0] + 0.5; view.cy = from[1] + 0.5; view.zoom = Math.max(fit(), Math.min(14, W / 34)); }
    hold(); draw();
  }
  const zoomBy = (/** @type {number} */ k) => { view.zoom *= k; hold(); draw(); };
  const fingers = /** @type {Map<number, number[]>} */ (new Map());
  let moved = 0, spread = 0;
  const own = (/** @type {PointerEvent} */ e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height]; };
  canvas.addEventListener('pointerdown', (e) => { fingers.set(e.pointerId, own(e)); if (fingers.size === 1) moved = 0; else moved = 99; spread = 0; try { canvas.setPointerCapture(e.pointerId); } catch { /* a made-up pointer */ } e.preventDefault(); });
  canvas.addEventListener('pointermove', (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const now = own(e);
    fingers.set(e.pointerId, now);
    if (fingers.size === 1) { moved += Math.hypot(now[0] - was[0], now[1] - was[1]); if (moved > 7) { view.cx -= (now[0] - was[0]) / view.zoom; view.cy -= (now[1] - was[1]) / view.zoom; hold(); draw(); } return; }
    const [a, b] = [...fingers.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (spread > 0) zoomBy(s / spread);
    spread = s;
  });
  const up = (/** @type {PointerEvent} */ e) => {
    const p = fingers.get(e.pointerId);
    fingers.delete(e.pointerId); spread = 0;
    if (!p || fingers.size || moved > 7 || e.type !== 'pointerup') return;
    const x = Math.floor(view.cx + (p[0] - W / 2) / view.zoom), y = Math.floor(view.cy + (p[1] - H / 2) / view.zoom), c = d.cells;
    // the holding under the finger, else the one whose ground it is
    let best = null, far = 16;
    for (const h of d.holds) { const q = Math.hypot(toX(h.x + 0.5) - p[0], toY(h.y + 0.5) - p[1]); if (q < far) { far = q; best = h; } }
    const i = x >= c.x0 && y >= c.y0 && x < c.x0 + c.w && y < c.y0 + c.h ? c.own[(y - c.y0) * c.w + x - c.x0] : -1;
    const h = best ?? d.holds[i];
    if (h) pick(h.k);
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1.2 : 1 / 1.2); }, { passive: false });
  const ro = globalThis.ResizeObserver ? new globalThis.ResizeObserver(() => {
    if (box.isConnected === false) {
      ro.disconnect();
      return;
    }
    size();
  }) : null;
  ro?.observe(box);
  const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(size) : 0;
  const dispose = () => {
    ro?.disconnect();
    if (raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf);
  };
  return { box, dispose, zoomBy, home() { if (d.me) { view.cx = d.me[0] + 0.5; view.cy = d.me[1] + 0.5; hold(); draw(); } } };
}
export { rgb };
