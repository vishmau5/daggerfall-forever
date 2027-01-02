// @ts-check
// TOWN POLITICS, THE MAP OF REALMS (Daggerfall Ultimate): a live CK3-style parchment strategic map of a region coloured by realm,
// opinion, or strength, with animated trade caravans, marching armies, siege embers, heraldic holding badges, and compass rose.
// The land raster is systems/politics/realmLaw.js's (drawLand); `data` is townPolitics.js's `realmMap`.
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

const MAX_LABELS = 64;
const FRAME_INTERVAL_MS = 33; // ~30 FPS thermal-friendly animation cap

/** Cap DPR on mobile/touch viewports to 1.5x to keep Android thermals cool. */
function mapDpr() {
  const raw = Number(globalThis.devicePixelRatio) || 1;
  const isTouch = typeof globalThis.matchMedia === 'function'
    ? globalThis.matchMedia('(pointer: coarse)').matches
    : (typeof navigator !== 'undefined' && (navigator.maxTouchPoints || 0) > 0);
  return Math.min(isTouch ? 1.5 : 2, Math.max(1, raw));
}

/**
 * `d` { sig, region, regionName?, control?, atWar?, embargoes?, cells, holds: [{ k, x, y, type, name, wild, men?, mine?, capital?, besieged? }], look, names: [{ x, y, n, name }], me: [x, y] | null, wars: [{ a: [x, y], b: [x, y], foe, men?, progress? }], routes?: [{ a: [x, y], b: [x, y], embargoed? }], armies?: [{ x, y, men, foe, name? }] }.
 * `view` is kept by the caller between paints: { zoom, cx, cy, sig, pic }. `pick(k)` a holding pressed.
 */
export function createRealmMap(/** @type {any} */ d, /** @type {any} */ view, /** @type {string|null} */ picked, /** @type {(k: string) => void} */ pick, doc = globalThis.document) {
  const box = doc.createElement('div'), canvas = doc.createElement('canvas'), ctx = canvas.getContext('2d');
  box.className = 'th-canvas';
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;cursor:grab';
  box.append(canvas);
  if (view.sig !== d.sig) { view.sig = d.sig; view.pic = landPicture(d.cells, d.look, 255, doc); }
  let W = 0, H = 0, dpr = 1;
  let seaGrad = /** @type {CanvasGradient|null} */ (null);
  let vigGrad = /** @type {CanvasGradient|null} */ (null);
  let disposed = false;
  let rafId = 0;
  let lastDrawMs = 0;

  const holds = Array.isArray(d.holds) ? d.holds : [];
  const wars = Array.isArray(d.wars) ? d.wars : [];
  const routes = Array.isArray(d.routes) ? d.routes : [];
  const armies = Array.isArray(d.armies) ? d.armies : [];
  const names = Array.isArray(d.names) ? d.names : [];
  // Pre-sorted once outside draw() to avoid per-frame array allocations
  const sortedHolds = [...holds].sort((a, b) => (a.type ?? 3) - (b.type ?? 3));
  const at = holds.find((/** @type {any} */ h) => h.k === picked) || null;
  // Pre-allocated flat bounding-box pool for label collision (zero per-frame GC)
  const labelBoxes = new Float32Array(MAX_LABELS * 4);
  let labelCount = 0;

  if (view.region !== d.region) { view.region = d.region; view.zoom = 0; }
  const toX = (/** @type {number} */ x) => W / 2 + (x - view.cx) * view.zoom;
  const toY = (/** @type {number} */ y) => H / 2 + (y - view.cy) * view.zoom;

  function label(/** @type {string} */ text, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ size, ink = '#fff4d2') {
    if (!ctx) return;
    ctx.font = `600 ${size}px ${PIXEL_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = 'rgba(18,12,6,.9)';
    ctx.fillStyle = ink;
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  }

  function putLabel(/** @type {string} */ text, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ size, ink = '#fff4d2') {
    if (!ctx || labelCount >= MAX_LABELS) return;
    ctx.font = `600 ${size}px ${PIXEL_STACK}`;
    const halfW = ctx.measureText(text).width * 0.5 + 4;
    const x0 = x - halfW, y0 = y - size, x1 = x + halfW, y1 = y + 4;
    if (x < 8 || y < 14 || x > W - 8 || y > H - 8) return;
    for (let i = 0; i < labelCount; i++) {
      const o = i * 4;
      if (labelBoxes[o] < x1 && labelBoxes[o + 2] > x0 && labelBoxes[o + 1] < y1 && labelBoxes[o + 3] > y0) return;
    }
    const o = labelCount * 4;
    labelBoxes[o] = x0; labelBoxes[o + 1] = y0; labelBoxes[o + 2] = x1; labelBoxes[o + 3] = y1;
    labelCount++;
    label(text, x, y, size, ink);
  }

  /** Draw a compact CK3-style heraldic shield with soldier count. */
  function drawTroopBadge(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ men, /** @type {boolean} */ foe, /** @type {boolean} */ mine) {
    if (!ctx || men <= 0) return;
    const txt = men >= 1000 ? `${(men / 1000).toFixed(1)}k` : String(Math.round(men));
    ctx.font = `700 9px ${PIXEL_STACK}`;
    const bw = Math.max(22, ctx.measureText(txt).width + 10);
    const bh = 13;
    const bx = x - bw * 0.5, by = y;
    ctx.fillStyle = foe ? '#7a1c1c' : mine ? '#1f4c70' : '#4a3a22';
    ctx.strokeStyle = foe ? '#ff8e7a' : mine ? '#7fd6ff' : '#e8c46a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + bw, by);
    ctx.lineTo(bx + bw, by + bh - 3);
    ctx.lineTo(x, by + bh + 2);
    ctx.lineTo(bx, by + bh - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff9e6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, x, by + bh * 0.5);
  }

  /** Draw an ornate CK3-style compass rose in the bottom-right corner. */
  function drawCompassRose(/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ r) {
    if (!ctx || W < 180 || H < 140) return;
    ctx.save();
    ctx.translate(cx, cy);
    // Outer brass ring
    ctx.strokeStyle = 'rgba(218, 184, 108, 0.55)';
    ctx.fillStyle = 'rgba(18, 28, 36, 0.62)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(218, 184, 108, 0.28)';
    ctx.stroke();
    // 4-point star (alternating gold / dark bronze facets)
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI * 0.5);
      ctx.fillStyle = i === 0 ? '#f2cc6c' : '#cbb078';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.92);
      ctx.lineTo(r * 0.2, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6e5832';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.92);
      ctx.lineTo(-r * 0.2, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#fff1c1';
    ctx.font = `700 8px ${PIXEL_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', 0, -r - 6);
    ctx.restore();
  }

  /** Draw a compact top-left parchment status banner (Region, Control %, War/Trade). */
  function drawRegionBanner() {
    if (!ctx || W < 220 || !d.regionName) return;
    const ctrl = typeof d.control === 'number' ? Math.round(d.control) : null;
    const padX = 10, padY = 8;
    const bw = Math.min(W - 24, 196);
    const bh = ctrl != null ? 42 : 24;
    ctx.save();
    ctx.fillStyle = 'rgba(22, 17, 12, 0.78)';
    ctx.strokeStyle = 'rgba(218, 184, 108, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.fillRect(padX, padY, bw, bh);
    ctx.strokeRect(padX, padY, bw, bh);
    // Inner gilt rule
    ctx.strokeStyle = 'rgba(218, 184, 108, 0.25)';
    ctx.strokeRect(padX + 2.5, padY + 2.5, bw - 5, bh - 5);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `700 11px ${PIXEL_STACK}`;
    ctx.fillStyle = '#f6df9d';
    ctx.fillText(String(d.regionName).slice(0, 24), padX + 8, padY + 12);

    if (ctrl != null) {
      const ctrlColor = ctrl >= 70 ? '#7de08a' : ctrl >= 40 ? '#f0c869' : '#ff7b6b';
      ctx.font = `600 9px ${PIXEL_STACK}`;
      ctx.fillStyle = ctrlColor;
      ctx.fillText(`CTRL ${ctrl}%`, padX + 8, padY + 29);

      const statusTxt = d.atWar ? 'AT WAR' : d.embargoes > 0 ? 'EMBARGO' : 'PEACE';
      const statusCol = d.atWar ? '#ff7466' : d.embargoes > 0 ? '#f2b857' : '#9ed7ff';
      ctx.textAlign = 'right';
      ctx.fillStyle = statusCol;
      ctx.fillText(statusTxt, padX + bw - 8, padY + 29);
    }
    ctx.restore();
  }

  /** Draw a distinct CK3-style holding icon (castle, tower, hamlet, or wild camp). */
  function drawHoldingIcon(/** @type {any} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r, /** @type {number} */ pulse) {
    if (!ctx) return;
    ctx.save();
    if (h.besieged) {
      // Animated crimson/orange siege pulse rings
      const s1 = r + 5 + pulse * 7;
      const s2 = r + 3 + ((pulse + 0.5) % 1) * 7;
      ctx.strokeStyle = `rgba(255, 110, 48, ${(1 - pulse) * 0.85})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, s1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 200, 80, ${(1 - ((pulse + 0.5) % 1)) * 0.65})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x, y, s2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(18, 12, 6, 0.95)';
    ctx.lineWidth = 1.3;
    if (h.wild) {
      // Spiked bandit/wild camp triangle
      ctx.fillStyle = '#e88b48';
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.35);
      ctx.lineTo(x + r * 1.2, y + r * 1.0);
      ctx.lineTo(x - r * 1.2, y + r * 1.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (h.type === 0 || h.capital) {
      // Castle citadel with crenellated battlements
      const w = Math.max(4.5, r * 1.15);
      const hh = Math.max(4, r * 1.05);
      ctx.fillStyle = h.mine ? '#7fd6ff' : h.capital ? '#f6d16a' : '#f7edd0';
      ctx.beginPath();
      ctx.moveTo(x - w, y + hh);
      ctx.lineTo(x - w, y - hh * 0.55);
      ctx.lineTo(x - w * 0.5, y - hh * 0.55);
      ctx.lineTo(x - w * 0.5, y - hh);
      ctx.lineTo(x - w * 0.15, y - hh);
      ctx.lineTo(x - w * 0.15, y - hh * 0.55);
      ctx.lineTo(x + w * 0.15, y - hh * 0.55);
      ctx.lineTo(x + w * 0.15, y - hh);
      ctx.lineTo(x + w * 0.5, y - hh);
      ctx.lineTo(x + w * 0.5, y - hh * 0.55);
      ctx.lineTo(x + w, y - hh * 0.55);
      ctx.lineTo(x + w, y + hh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Tiny dark gate arch
      ctx.fillStyle = 'rgba(28, 18, 10, 0.85)';
      ctx.fillRect(x - w * 0.22, y + hh * 0.2, w * 0.44, hh * 0.8);
    } else if (h.type === 1) {
      // Fortified stone tower
      const w = Math.max(3, r * 0.95);
      ctx.fillStyle = h.mine ? '#7fd6ff' : '#f4e6c2';
      ctx.fillRect(x - w, y - w, w * 2, w * 2);
      ctx.strokeRect(x - w, y - w, w * 2, w * 2);
      ctx.fillStyle = 'rgba(180, 125, 48, 0.8)';
      ctx.fillRect(x - w * 0.4, y - w * 0.4, w * 0.8, w * 0.8);
    } else {
      // Village/hamlet circle
      ctx.fillStyle = h.mine ? '#7fd6ff' : '#efe3c6';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (h.k === picked) {
      // Pulsing golden double selection halo
      const halo = r + 5.5 + Math.sin(pulse * Math.PI * 2) * 1.6;
      ctx.strokeStyle = '#ffe58a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(x, y, halo, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, halo + 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw(now = 0) {
    if (!ctx || !W || !H) return;
    const z = view.zoom, c = d.cells;
    const tSec = now * 0.001;
    const pulse = (tSec * 0.65) % 1;
    labelCount = 0;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Deep cartographic ocean backdrop
    ctx.fillStyle = seaGrad || '#1a2b36';
    ctx.fillRect(0, 0, W, H);

    // Subtle nautical latitude/longitude parchment grid
    ctx.strokeStyle = 'rgba(180, 210, 224, 0.06)';
    ctx.lineWidth = 1;
    const gridStep = Math.max(36, Math.min(84, z * 6));
    const gxOff = ((W * 0.5 - view.cx * z) % gridStep + gridStep) % gridStep;
    const gyOff = ((H * 0.5 - view.cy * z) % gridStep + gridStep) % gridStep;
    ctx.beginPath();
    for (let gx = gxOff; gx < W; gx += gridStep) { ctx.moveTo(gx, 0); ctx.lineTo(gx, H); }
    for (let gy = gyOff; gy < H; gy += gridStep) { ctx.moveTo(0, gy); ctx.lineTo(W, gy); }
    ctx.stroke();

    // 2. Painted realm landmass with subtle coastal shadow glow
    ctx.imageSmoothingEnabled = false;
    if (view.pic) {
      ctx.save();
      ctx.shadowColor = 'rgba(6, 12, 18, 0.65)';
      ctx.shadowBlur = 12;
      ctx.drawImage(view.pic, toX(c.x0), toY(c.y0), c.w * z, c.h * z);
      ctx.restore();
    }

    // 3. Animated trade routes & gliding merchant caravans
    if (routes.length) {
      ctx.save();
      for (let i = 0; i < routes.length; i++) {
        const rt = routes[i];
        const x0 = toX(rt.a[0] + 0.5), y0 = toY(rt.a[1] + 0.5);
        const x1 = toX(rt.b[0] + 0.5), y1 = toY(rt.b[1] + 0.5);
        if (Math.max(x0, x1) < -20 || Math.min(x0, x1) > W + 20 || Math.max(y0, y1) < -20 || Math.min(y0, y1) > H + 20) continue;
        ctx.strokeStyle = rt.embargoed ? 'rgba(235, 110, 90, 0.42)' : 'rgba(242, 206, 112, 0.42)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 5]);
        ctx.lineDashOffset = -(tSec * 10);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
        // Moving caravan/ship glint dot along the route
        if (!rt.embargoed) {
          const frac = (tSec * 0.14 + i * 0.27) % 1;
          const cx = x0 + (x1 - x0) * frac;
          const cy = y0 + (y1 - y0) * frac;
          ctx.setLineDash([]);
          ctx.fillStyle = '#ffe999';
          ctx.beginPath();
          ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 4. Holdings (castles, towns, villages, wild camps, siege rings)
    for (let i = 0; i < holds.length; i++) {
      const h = holds[i];
      const x = toX(h.x + 0.5), y = toY(h.y + 0.5);
      if (x < -24 || y < -24 || x > W + 24 || y > H + 24 || (z < 5 && h.type > 1 && !h.besieged && h.k !== picked)) continue;
      const r = Math.max(2.1, z * ([0.36, 0.25, 0.18, 0.18][h.type] ?? 0.2));
      drawHoldingIcon(h, x, y, r, pulse);
      if ((z >= 10 || h.capital || h.k === picked) && h.men > 0 && h.type <= 1) {
        drawTroopBadge(x, y + r + 3, h.men, false, !!h.mine);
      }
    }

    // 5. Live marching war arrows + animated army tokens
    for (let i = 0; i < wars.length; i++) {
      const w = wars[i];
      const x0 = toX(w.a[0] + 0.5), y0 = toY(w.a[1] + 0.5);
      const x1 = toX(w.b[0] + 0.5), y1 = toY(w.b[1] + 0.5);
      const mx = (x0 + x1) * 0.5, my = (y0 + y1) * 0.5;
      const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
      // Gentle arched campaign path
      const arch = Math.min(28, len * 0.18);
      const cx = mx - (dy / len) * arch;
      const cy = my + (dx / len) * arch;

      ctx.save();
      ctx.strokeStyle = w.foe ? '#ff5a4a' : '#ffe27a';
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 2.8;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -(tSec * 22);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrowhead at destination tangent
      const ang = Math.atan2(y1 - cy, x1 - cx);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - 11 * Math.cos(ang - 0.45), y1 - 11 * Math.sin(ang - 0.45));
      ctx.lineTo(x1 - 11 * Math.cos(ang + 0.45), y1 - 11 * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();

      // Animated marching army banner along the quadratic arc
      const baseP = typeof w.progress === 'number' ? w.progress : 0.5;
      const p = Math.min(0.95, Math.max(0.08, baseP + Math.sin(tSec * 1.4 + i) * 0.025));
      const inv = 1 - p;
      const ax = inv * inv * x0 + 2 * inv * p * cx + p * p * x1;
      const ay = inv * inv * y0 + 2 * inv * p * cy + p * p * y1;
      const bob = Math.sin(tSec * 5 + i) * 1.5;

      // Miniature pennant pole + fluttering flag
      ctx.strokeStyle = '#fff3cf';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ax, ay + 4 + bob);
      ctx.lineTo(ax, ay - 12 + bob);
      ctx.stroke();
      ctx.fillStyle = w.foe ? '#e23a2e' : '#3a90d6';
      ctx.beginPath();
      ctx.moveTo(ax, ay - 12 + bob);
      ctx.lineTo(ax + 10, ay - 9 + bob + Math.sin(tSec * 8 + i) * 1.2);
      ctx.lineTo(ax, ay - 5 + bob);
      ctx.closePath();
      ctx.fill();
      if (w.men > 0) drawTroopBadge(ax, ay + 5 + bob, w.men, !!w.foe, !w.foe);
      ctx.restore();
    }

    // 6. Grand Strategy Field Armies stationed in this region
    for (let i = 0; i < armies.length; i++) {
      const a = armies[i];
      const ax = toX(a.x + 0.5) + 14 + i * 16;
      const ay = toY(a.y + 0.5) - 10 + Math.sin(tSec * 4 + i) * 1.4;
      if (ax < -20 || ax > W + 20 || ay < -20 || ay > H + 20) continue;
      drawTroopBadge(ax, ay, a.men, !!a.foe, !a.foe);
    }

    // 7. Pulsing Player Location Beacon
    if (d.me) {
      const x = toX(d.me[0] + 0.5), y = toY(d.me[1] + 0.5);
      ctx.save();
      const ringR = 5 + pulse * 14;
      ctx.strokeStyle = `rgba(79, 210, 255, ${(1 - pulse) * 0.8})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#4fd2ff';
      ctx.strokeStyle = '#0e222e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y - 13);
      ctx.lineTo(x + 6, y - 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 8. Cartographic labels (collision-free, zero per-frame allocations)
    if (at) putLabel(at.name, toX(at.x + 0.5), toY(at.y + 0.5) - Math.max(11, z * 0.52), 13, '#ffeaa0');
    if (z < 17) {
      for (let i = 0; i < names.length; i++) {
        const n = names[i];
        const size = Math.max(11, Math.min(19, Math.sqrt(n.n) * z * 0.14));
        if (Math.sqrt(n.n) * z > 34) putLabel(n.name, toX(n.x), toY(n.y), size, '#fff2cc');
      }
    }
    if (z >= 11) {
      for (let i = 0; i < sortedHolds.length; i++) {
        const h = sortedHolds[i];
        if (z >= ([11, 14, 19, 19][h.type] ?? 19)) {
          putLabel(h.name, toX(h.x + 0.5), toY(h.y + 0.5) - z * 0.45, 11, '#f8eed3');
        }
      }
    }

    // 9. Warm parchment edge vignette + ornate Compass Rose + Region Banner
    if (vigGrad) {
      ctx.fillStyle = vigGrad;
      ctx.fillRect(0, 0, W, H);
    }
    drawCompassRose(W - 28, H - 28, 17);
    drawRegionBanner();
  }

  function hold() {
    const c = d.cells;
    view.zoom = Math.max(fit() * 0.8, Math.min(48, view.zoom));
    view.cx = Math.max(c.x0, Math.min(c.x0 + c.w, view.cx));
    view.cy = Math.max(c.y0, Math.min(c.y0 + c.h, view.cy));
  }
  const fit = () => Math.max(1, Math.min(W / Math.max(1, d.cells.w), H / Math.max(1, d.cells.h)));

  function buildGradients() {
    if (!ctx || !W || !H) return;
    if (typeof ctx.createRadialGradient === 'function') {
      const sg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.1, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
      sg.addColorStop(0, '#223846');
      sg.addColorStop(1, '#132029');
      seaGrad = sg;

      const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.38, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(18, 12, 6, 0.42)');
      vigGrad = vg;
    }
  }

  function size() {
    const r = box.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = box.clientWidth; H = box.clientHeight;
    dpr = mapDpr();
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    buildGradients();
    if (!view.zoom) {
      const from = at ? [at.x, at.y] : d.me ?? [d.cells.x0 + d.cells.w / 2, d.cells.y0 + d.cells.h / 2];
      view.cx = from[0] + 0.5; view.cy = from[1] + 0.5;
      view.zoom = Math.max(fit(), Math.min(14, W / 34));
    }
    hold();
    draw(typeof performance !== 'undefined' ? performance.now() : 0);
  }

  function tick(/** @type {number} */ now) {
    rafId = 0;
    if (disposed || box.isConnected === false) return;
    if (doc.hidden) return;
    if (now - lastDrawMs >= FRAME_INTERVAL_MS) {
      lastDrawMs = now;
      if (W > 0 && H > 0) draw(now);
    }
    if (typeof requestAnimationFrame === 'function') rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (disposed || rafId || doc.hidden || typeof requestAnimationFrame !== 'function') return;
    rafId = requestAnimationFrame(tick);
  }

  const onVis = () => {
    if (doc.hidden) {
      if (rafId && typeof cancelAnimationFrame === 'function') { cancelAnimationFrame(rafId); rafId = 0; }
    } else {
      startLoop();
    }
  };
  if (typeof doc.addEventListener === 'function') doc.addEventListener('visibilitychange', onVis);

  const zoomBy = (/** @type {number} */ k) => {
    view.zoom *= k;
    hold();
    draw(typeof performance !== 'undefined' ? performance.now() : 0);
  };
  const fingers = /** @type {Map<number, number[]>} */ (new Map());
  let moved = 0, spread = 0;
  const own = (/** @type {PointerEvent} */ e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height]; };
  canvas.addEventListener('pointerdown', (e) => { fingers.set(e.pointerId, own(e)); if (fingers.size === 1) moved = 0; else moved = 99; spread = 0; try { canvas.setPointerCapture(e.pointerId); } catch { /* a made-up pointer */ } e.preventDefault(); });
  canvas.addEventListener('pointermove', (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const now = own(e);
    fingers.set(e.pointerId, now);
    if (fingers.size === 1) { moved += Math.hypot(now[0] - was[0], now[1] - was[1]); if (moved > 7) { view.cx -= (now[0] - was[0]) / view.zoom; view.cy -= (now[1] - was[1]) / view.zoom; hold(); draw(typeof performance !== 'undefined' ? performance.now() : 0); } return; }
    const [a, b] = [...fingers.values()], s = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (spread > 0) zoomBy(s / spread);
    spread = s;
  });
  const up = (/** @type {PointerEvent} */ e) => {
    const p = fingers.get(e.pointerId);
    fingers.delete(e.pointerId); spread = 0;
    if (!p || fingers.size || moved > 7 || e.type !== 'pointerup') return;
    const x = Math.floor(view.cx + (p[0] - W / 2) / view.zoom), y = Math.floor(view.cy + (p[1] - H / 2) / view.zoom), c = d.cells;
    // Generous 24px tap target for mobile touch comfort
    let best = null, far = 24;
    for (let i = 0; i < holds.length; i++) {
      const h = holds[i];
      const q = Math.hypot(toX(h.x + 0.5) - p[0], toY(h.y + 0.5) - p[1]);
      if (q < far) { far = q; best = h; }
    }
    const idx = x >= c.x0 && y >= c.y0 && x < c.x0 + c.w && y < c.y0 + c.h ? c.own[(y - c.y0) * c.w + x - c.x0] : -1;
    const h = best ?? holds[idx];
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
  const initRaf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => { size(); startLoop(); }) : 0;
  const dispose = () => {
    disposed = true;
    ro?.disconnect();
    if (typeof doc.removeEventListener === 'function') doc.removeEventListener('visibilitychange', onVis);
    if (initRaf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(initRaf);
    if (rafId && typeof cancelAnimationFrame === 'function') { cancelAnimationFrame(rafId); rafId = 0; }
  };
  return {
    box,
    dispose,
    zoomBy,
    home() {
      if (d.me) {
        view.cx = d.me[0] + 0.5;
        view.cy = d.me[1] + 0.5;
        hold();
        draw(typeof performance !== 'undefined' ? performance.now() : 0);
      }
    },
  };
}
export { rgb };
