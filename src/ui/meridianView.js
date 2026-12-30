// @ts-check
// MERIDIAN TOUCH'S VIEW (Daggerfall Ultimate), after Where Winds Meet: the world darkens round the one touched, three points light on the body, and a
// thread of light runs from each to a cloud with what that point does. A cloud is chosen by a tap or a click, by 1 2 3, by LB LT RT, or by the
// arrows and Enter. The clouds are the page's own elements over the touch buttons; the dark, the points and the threads are drawn on the arts' canvas
// (mysticArtsUi.js drawMysticOverlay).
import { neverTheFocus } from './input.js';
import { prefersReducedMotion } from '../systems/hitFlash.js';
import { t } from '../systems/textManager.js';

const ID = 'dff-meridian';
/** The three, left to right: the acupoint's id (combat/mysticArts.js), its point's name, its key and its pad button, and where its cloud stands. */
export const ORBS = Object.freeze([
  Object.freeze({ id: 'immobilize', key: '1', pad: 'LB', codes: ['Digit1', 'Numpad1', 'JoystickButton4'], x: 0.2, y: 0.31, get point() { return t('mystic.point.still', 'Still Point'); } }),
  Object.freeze({ id: 'calm-seal', key: '2', pad: 'LT', codes: ['Digit2', 'Numpad2', 'JoystickAxis9Button0'], x: 0.5, y: 0.21, get point() { return t('mystic.point.laugh', 'Laughing Point'); } }),
  Object.freeze({ id: 'vital-break', key: '3', pad: 'RT', codes: ['Digit3', 'Numpad3', 'JoystickAxis10Button0'], x: 0.8, y: 0.31, get point() { return t('mystic.point.vital', 'Vital Point'); } }),
]);

const CSS = `
#${ID} { position: fixed; inset: 0; z-index: 2147483000; touch-action: none; user-select: none; -webkit-user-select: none; font-family: 'Cormorant SC', 'Cormorant', Georgia, 'Times New Roman', serif; color: #f1eee4; }
/* the moment alone on the screen: the HUD and the touch buttons go till it is over */
html.${ID}-on body > *:not(#${ID}):not(canvas):not(:has(canvas)) { opacity: 0 !important; transition: opacity 140ms ease; }
#${ID} .mt-orb { position: absolute; width: min(190px, 24vw, 46vh); aspect-ratio: 1.12; transform: translate(-50%, -50%); padding: 0; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; touch-action: none; animation: mt-in 260ms ease-out both; }
#${ID} .mt-orb::before { content: ''; position: absolute; inset: 0; border-radius: 47% 53% 44% 56% / 55% 46% 54% 45%; background: radial-gradient(circle at 50% 50%, rgba(14, 26, 25, 0.8) 0%, rgba(26, 66, 58, 0.7) 30%, rgba(62, 126, 107, 0.4) 50%, rgba(110, 180, 156, 0) 70%), radial-gradient(circle at 26% 30%, rgba(140, 214, 188, 0.34), rgba(140, 214, 188, 0) 38%), radial-gradient(circle at 76% 66%, rgba(120, 200, 172, 0.3), rgba(120, 200, 172, 0) 42%); }
#${ID} .mt-orb::after { content: ''; position: absolute; inset: 13%; border-radius: 52% 48% 55% 45% / 47% 54% 46% 53%; border: 1px solid rgba(206, 236, 222, 0.22); }
#${ID} .mt-orb.sel::before { background: radial-gradient(circle at 50% 50%, rgba(18, 40, 36, 0.84) 0%, rgba(48, 122, 102, 0.8) 32%, rgba(100, 194, 162, 0.5) 53%, rgba(160, 236, 208, 0) 72%), radial-gradient(circle at 26% 30%, rgba(176, 246, 220, 0.42), rgba(176, 246, 220, 0) 40%), radial-gradient(circle at 76% 66%, rgba(150, 230, 202, 0.4), rgba(150, 230, 202, 0) 44%); }
#${ID} .mt-orb.sel::after { border-color: rgba(230, 255, 244, 0.6); }
#${ID} .mt-in { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; height: 100%; text-shadow: 0 1px 4px #000, 0 0 10px rgba(0, 0, 0, 0.7); }
#${ID} .mt-point { font-size: 12px; opacity: 0.8; letter-spacing: 0.02em; }
#${ID} .mt-name { font-size: min(23px, 6vh); font-weight: 600; font-variant: small-caps; letter-spacing: 0.02em; line-height: 1; }
#${ID} .mt-sub { font: 600 11px/1.1 var(--data, 'Barlow Semi Condensed', system-ui, sans-serif); opacity: 0.86; letter-spacing: 0.03em; }
#${ID} .mt-key { margin-top: 2px; min-width: 22px; padding: 2px 5px; border-radius: 4px 7px 4px 4px; background: rgba(240, 238, 230, 0.92); color: #15191b; font: 700 11px/1 var(--data, 'Barlow Semi Condensed', system-ui, sans-serif); text-shadow: none; }
#${ID} .mt-who { position: absolute; left: 50%; bottom: 12%; transform: translateX(-50%); font-size: 17px; text-align: center; text-shadow: 0 1px 4px #000; white-space: nowrap; }
#${ID} .mt-time { display: block; width: 150px; height: 2px; margin: 6px auto 0; background: rgba(240, 238, 230, 0.2); }
#${ID} .mt-time > i { display: block; height: 100%; width: 100%; background: #d9e8df; transform-origin: 50% 50%; }
#${ID} .mt-let { font: 500 12px/1.2 var(--data, 'Barlow Semi Condensed', system-ui, sans-serif); opacity: 0.75; margin-top: 5px; }
@keyframes mt-in { from { opacity: 0; transform: translate(-50%, -50%) scale(0.7); } to { opacity: 1; transform: translate(-50%, -50%) scale(1); } }
@media (prefers-reduced-motion: reduce) { #${ID} .mt-orb { animation: none; } }
`;

let root = /** @type {HTMLElement|null} */ (null), nodes = /** @type {any} */ (null), sel = 1, cb = /** @type {any} */ (null), openedAt = 0, pad = false;
export const isMeridianOpen = () => !!root;
export const meridianSelected = () => ORBS[sel].id;

const paint = () => ORBS.forEach((_, i) => nodes.orbs[i].classList.toggle('sel', i === sel));
const badge = () => { const phone = !!(/** @type {any} */ (globalThis).DffAndroid); ORBS.forEach((o, i) => { nodes.keys[i].textContent = phone || pad ? o.pad : o.key; }); };
function choose(/** @type {number} */ i) { const c = cb; closeMeridian(); c?.pick(ORBS[i].id); }
function let_go() { const c = cb; closeMeridian(); c?.cancel(); }

function onKey(/** @type {KeyboardEvent} */ e) {
  if (!root) return;
  const i = ORBS.findIndex((o) => o.codes.includes(e.code));
  if (/^Joystick/.test(e.code) && !pad) { pad = true; badge(); }
  const step = e.code === 'ArrowLeft' || e.code === 'KeyA' ? -1 : e.code === 'ArrowRight' || e.code === 'KeyD' ? 1 : 0;
  if (i >= 0) { if (!e.repeat) choose(i); } else if (step) { sel = (sel + step + 3) % 3; paint(); } else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'JoystickButton0') choose(sel);
  else if (e.code === 'Escape' || e.code === 'JoystickButton1') let_go();
  else return;   // the rest is the game's
  e.preventDefault(); e.stopImmediatePropagation();
}

/**
 * `name` who is touched; `rows` by id { name, sub }; `pick(id)`, `cancel()`.
 * @param {{ name: string, rows: Record<string, { name: string, sub: string }>, pick: (id: string) => void, cancel: () => void }} o
 */
export function openMeridian(o) {
  const doc = globalThis.document;
  if (!doc?.body || root) return false;
  if (!doc.getElementById(`${ID}-style`)) { const st = doc.createElement('style'); st.id = `${ID}-style`; st.textContent = CSS; doc.head.append(st); }
  const el = (/** @type {string} */ tag, /** @type {string} */ cls, text = '') => { const e = doc.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; };
  const r = doc.createElement('div'); r.id = ID;
  const orbs = [], keys = [];
  for (const [i, orb] of ORBS.entries()) {
    const b = /** @type {HTMLButtonElement} */ (neverTheFocus(doc.createElement('button'))); b.type = 'button'; b.className = 'mt-orb'; b.dataset.orb = orb.id;
    b.style.left = `${orb.x * 100}%`; b.style.top = `${orb.y * 100}%`; b.style.animationDelay = `${i * 60}ms`;
    const box = el('span', 'mt-in'), key = el('span', 'mt-key'), row = o.rows[orb.id];
    box.append(el('span', 'mt-point', orb.point), el('span', 'mt-name', row?.name ?? orb.id), el('span', 'mt-sub', row?.sub ?? ''), key);
    b.append(box);
    b.addEventListener('pointerenter', () => { sel = i; paint(); });
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); choose(i); });
    r.append(b); orbs.push(b); keys.push(key);
  }
  const who = el('div', 'mt-who', o.name), time = el('span', 'mt-time'), bar = doc.createElement('i');
  time.append(bar); who.append(time, el('div', 'mt-let', t('mystic.touch.letGo', 'Touch elsewhere to let go')));
  r.append(who);
  r.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (performance.now() - openedAt > 350) let_go(); });
  r.addEventListener('contextmenu', (e) => e.preventDefault());
  doc.body.append(r); doc.documentElement.classList.add(`${ID}-on`);
  root = r; nodes = { orbs, keys, bar }; cb = o; sel = 1; openedAt = performance.now();
  paint(); badge();
  globalThis.window?.addEventListener('keydown', onKey, true);
  return true;
}
export function closeMeridian() {
  if (!root) return;
  root.ownerDocument?.documentElement?.classList.remove(`${ID}-on`);
  root.remove(); root = null; nodes = null; cb = null;
  globalThis.window?.removeEventListener('keydown', onKey, true);
}
/** How much of the moment is left, 1..0. */
export function meridianTime(/** @type {number} */ k) { if (nodes) nodes.bar.style.transform = `scaleX(${Math.max(0, Math.min(1, k)).toFixed(3)})`; }

/** The dark, the points and the threads. `at(p)` a place of the world on the canvas [x, y, depth] or null; `points` by id how high on the body and how far aside. */
export function drawMeridian(/** @type {CanvasRenderingContext2D} */ g, /** @type {number} */ W, /** @type {number} */ H, /** @type {number} */ dpr, /** @type {(p: number[]) => number[]|null} */ at, /** @type {any} */ target, /** @type {(id: string) => any} */ pointOf) {
  if (!root || !target?.feet) return;
  const now = performance.now(), k = Math.min(1, (now - openedAt) / 260), calm = prefersReducedMotion(), h = target.height || 1.75, f = target.feet;
  const mid = at([f[0], f[1] + h * 0.55, f[2]]), top = at([f[0], f[1] + h, f[2]]), low = at([f[0], f[1], f[2]]);
  g.save();
  const cx = mid ? mid[0] : W / 2, cy = mid ? mid[1] : H / 2, tall = top && low ? Math.max(26 * dpr, Math.abs(low[1] - top[1])) : H * 0.3;
  const dark = g.createRadialGradient(cx, cy, tall * 0.35, cx, cy, Math.max(tall * 1.5, W * 0.3));
  dark.addColorStop(0, `rgba(6, 12, 14, ${0.08 * k})`); dark.addColorStop(0.45, `rgba(6, 12, 14, ${0.52 * k})`); dark.addColorStop(1, `rgba(4, 8, 10, ${0.76 * k})`);
  g.fillStyle = dark; g.fillRect(0, 0, W, H);
  if (mid) {
    // the light round the body
    g.strokeStyle = `rgba(226, 240, 234, ${0.5 * k})`; g.lineWidth = 1.4 * dpr; g.shadowColor = 'rgba(190, 240, 220, 0.9)'; g.shadowBlur = calm ? 0 : 9 * dpr;
    g.beginPath(); g.ellipse(cx, cy, tall * 0.33, tall * 0.62, 0, 0, Math.PI * 2); g.stroke();
    g.shadowBlur = 0;
    ORBS.forEach((o, i) => {
      const p = pointOf(o.id), a = at([f[0], f[1] + h * (p?.bodyY ?? 0.5), f[2]]); if (!a) return;
      const x = a[0] + (p?.offsetX ?? 0) * tall, y = a[1], ox = o.x * W, oy = o.y * H, len = Math.hypot(ox - x, oy - y) || 1, stop = Math.max(0, 1 - (Math.min(95 * dpr, W * 0.12, H * 0.2) * 0.62) / len), on = i === sel;
      const ex = x + (ox - x) * stop * k, ey = y + (oy - y) * stop * k, line = g.createLinearGradient(x, y, ex, ey);
      line.addColorStop(0, `rgba(240, 255, 248, ${on ? 0.95 : 0.6})`); line.addColorStop(1, 'rgba(110, 190, 162, 0.12)');
      g.strokeStyle = line; g.lineWidth = (on ? 2.2 : 1.3) * dpr; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
      const r = (on ? 5 : 3.4) * dpr * (calm ? 1 : 1 + 0.18 * Math.sin(now * 0.008 + i * 2));
      const glow = g.createRadialGradient(x, y, 0, x, y, r * 4); glow.addColorStop(0, 'rgba(244, 255, 250, 0.95)'); glow.addColorStop(0.3, 'rgba(180, 240, 216, 0.5)'); glow.addColorStop(1, 'rgba(120, 220, 186, 0)');
      g.fillStyle = glow; g.beginPath(); g.arc(x, y, r * 4, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fbfffd'; g.beginPath(); g.arc(x, y, r * 0.6, 0, Math.PI * 2); g.fill();
    });
  }
  g.restore();
}
