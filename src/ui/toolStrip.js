// @ts-check
// THE TOOL ROW ON THE SCREEN (Daggerfall Ultimate): dark tiles in a line over the middle of the view, the chosen one framed in brass with a mark
// under it, its name below. Up while an arrow is held; a finger slid along moves the choice, a tile may be tapped. systems/tools/toolBelt.js says what is in it.
import { PIXEL_STACK } from './pixelifyFive.js';
import { isTouchDevice } from './touch/touchDevice.js';

const B = '#c9964a', H = '#f0d08a', D = '#5b4326', G = '#6fe0cf';
/** Each tool's picture, drawn in the port's own brass and blue. */
const ART = /** @type {Record<string, string>} */ ({
  grapple: `<path d="M8 40 L25 23" stroke="${D}" stroke-width="5"/><path d="M8 40 L25 23" stroke="${H}" stroke-width="2" stroke-dasharray="3 3"/><path d="M24 24 L36 12 M36 12 Q24 6 20 15 M36 12 Q42 24 33 28 M36 12 L40 8" stroke="${B}" stroke-width="4" fill="none"/>`,
  glider: `<path d="M4 22 Q24 2 44 22 L36 21 Q24 12 12 21 Z" fill="${B}" stroke="${H}" stroke-width="2"/><path d="M12 21 L22 38 M36 21 L26 38 M24 11 V36" stroke="${H}" stroke-width="2"/><rect x="18" y="36" width="12" height="4" fill="${D}" stroke="${B}"/>`,
  'explosive-leap': `<path d="M6 42 Q14 30 24 40 Q34 30 42 42 Z" fill="#e08a3c" stroke="${H}" stroke-width="1.5"/><path d="M24 5 L34 18 H28 V32 H20 V18 H14 Z" fill="${H}" stroke="${B}" stroke-width="2"/><path d="M8 28 L4 22 M40 28 L44 22" stroke="#e08a3c" stroke-width="3"/>`,
  'crow-wings': `<path d="M24 14 Q14 4 3 10 Q8 13 8 17 Q12 18 12 22 Q17 22 18 27 Q22 26 24 32 Q26 26 30 27 Q31 22 36 22 Q36 18 40 17 Q40 13 45 10 Q34 4 24 14 Z" fill="#20222e" stroke="#9aa4c8" stroke-width="2"/><path d="M24 14 V38 M20 42 L24 36 L28 42" stroke="#9aa4c8" stroke-width="2" fill="none"/>`,
  'celestial-seize': `<path d="M24 3 L28 15 L41 12 L33 22 L43 31 L30 30 L26 43 L21 31 L8 34 L16 24 L6 15 L19 16 Z" fill="none" stroke="${H}" stroke-width="2"/><circle cx="24" cy="23" r="6.5" fill="${G}" stroke="${B}" stroke-width="2"/>`,
  ultrahand: `<path d="M14 42 V26 L10 18 L14 16 L18 23 V9 H22 V21 H24 V7 H28 V21 H30 V10 H34 V24 L38 20 L41 23 L33 36 V42 Z" fill="${B}" stroke="${H}" stroke-width="1.5"/><circle cx="25" cy="30" r="4" fill="${G}"/>`,
  ascend: `<path d="M6 16 H42 V10 H6 Z" fill="${D}" stroke="${B}" stroke-width="2"/><path d="M24 4 L36 20 H29 V42 H19 V20 H12 Z" fill="${G}" stroke="${H}" stroke-width="1.5"/>`,
  recall: `<path d="M38 24 A14 14 0 1 1 32 12" fill="none" stroke="${B}" stroke-width="5"/><path d="M36 4 L34 17 L22 12 Z" fill="${H}"/><path d="M24 16 V25 L30 29" stroke="${G}" stroke-width="3" fill="none"/>`,
  fuse: `<path d="M8 40 L30 18 L34 22 L12 44 Z" fill="${H}" stroke="${D}"/><path d="M12 32 L20 40" stroke="${B}" stroke-width="4"/><path d="M34 4 L44 14 L34 24 L24 14 Z" fill="${G}" stroke="${B}" stroke-width="2.5"/>`,
  autobuild: `<rect x="8" y="24" width="32" height="6" fill="${B}" stroke="${H}"/><circle cx="14" cy="36" r="6" fill="${D}" stroke="${H}" stroke-width="2"/><circle cx="34" cy="36" r="6" fill="${D}" stroke="${H}" stroke-width="2"/><path d="M24 24 V10 M18 10 H30" stroke="${G}" stroke-width="3"/>`,
  parts: `<path d="M10 18 H38 L42 42 H6 Z" fill="${D}" stroke="${B}" stroke-width="2.5"/><path d="M17 18 Q24 4 31 18" fill="none" stroke="${B}" stroke-width="3"/><circle cx="24" cy="30" r="6" fill="none" stroke="${H}" stroke-width="3"/><path d="M24 21 V24 M24 36 V39 M15 30 H18 M30 30 H33" stroke="${H}" stroke-width="3"/>`,
});
const CSS = `
.toolrow { position: fixed; left: 0; right: 0; top: 31%; z-index: 44; pointer-events: none; font-family: ${PIXEL_STACK}; -webkit-font-smoothing: none; color: #f2ecd8; text-align: center; text-shadow: 1px 1px 0 #050608, 0 0 6px #000; user-select: none; -webkit-user-select: none; }
.toolrow[hidden] { display: none; }
.toolrow-win { overflow: hidden; padding: 4px 0 10px; } .toolrow-line { display: flex; gap: 6px; width: max-content; }
.toolrow button { position: relative; flex: none; width: 56px; height: 56px; margin: 0; padding: 4px; pointer-events: auto; background: rgba(12,16,20,.94); border: 2px solid rgba(207,199,168,.34); border-radius: 2px; color: inherit; font: inherit; text-shadow: inherit; touch-action: none; }
.toolrow button.on { background: rgba(48,84,100,.97); border-color: #e6b64f; outline: 2px solid rgba(230,182,79,.45); } .toolrow button.no svg { opacity: .28; filter: grayscale(1); } .toolrow button.lit { box-shadow: inset 0 0 0 2px ${G}; }
.toolrow button.on::after { content: ''; position: absolute; left: 50%; bottom: -9px; width: 14px; height: 3px; margin-left: -7px; background: #fff; }
.toolrow svg { display: block; width: 100%; height: 100%; } .toolrow i { position: absolute; right: 1px; bottom: 0; padding: 0 3px; font-style: normal; font-size: 12px; line-height: 15px; background: rgba(5,6,8,.72); } .toolrow i.wait { color: #f0a060; } .toolrow i:empty { display: none; }
.toolrow-text { display: inline-block; min-width: 210px; max-width: calc(100vw - 24px); padding: 2px 14px 5px; background: rgba(8,10,13,.9); border: 1px solid rgba(207,199,168,.3); } .toolrow-name { font-size: 17px; line-height: 23px; } .toolrow-say { font-size: 12px; line-height: 16px; color: #d9d2ba; }
@media (max-height: 420px) { .toolrow { top: 42px; } .toolrow button { width: 46px; height: 46px; } }
`;
const STEP = 62;
/** `view()` the belt's row; `pick(i)`. @param {{ view: () => any, pick: (i: number) => void, tapped?: () => void, doc?: Document }} o */
export function createToolStrip({ view, pick, tapped, doc = globalThis.document }) {
  let box = /** @type {any} */ (null), last = '';
  let pcBound = false;
  const stepBy = (/** @type {number} */ delta) => {
    const v = view();
    const len = v?.tools?.length ?? 0;
    if (!len) return;
    const next = ((v.at ?? 0) + delta + len) % len;
    pick(next);
    paint();
  };
  const onPcKey = (/** @type {KeyboardEvent} */ e) => {
    if (!box || box.hidden || isTouchDevice()) return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      e.stopPropagation();
      stepBy(-1);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      e.stopPropagation();
      stepBy(1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      tapped?.();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      box.hidden = true;
    }
  };
  const onPcWheel = (/** @type {WheelEvent} */ e) => {
    if (!box || box.hidden || isTouchDevice() || !e.deltaY) return;
    e.preventDefault();
    e.stopPropagation();
    stepBy(e.deltaY > 0 ? 1 : -1);
  };
  function build() {
    const css = doc.createElement('style'); css.textContent = CSS; doc.head.append(css);
    box = doc.createElement('div'); box.className = 'toolrow'; box.hidden = true;
    box.innerHTML = '<div class="toolrow-win"><div class="toolrow-line"></div></div><div class="toolrow-text"><div class="toolrow-name"></div><div class="toolrow-say"></div></div>';
    const v = view();
    v.tools.forEach((/** @type {any} */ x, /** @type {number} */ i) => {
      const b = doc.createElement('button'); b.type = 'button'; b.dataset.tool = x.id;
      b.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${ART[x.id] ?? ''}</svg><i></i>`;
      b.addEventListener('pointerdown', (/** @type {any} */ e) => { e.preventDefault(); e.stopPropagation(); pick(i); paint(); tapped?.(); });
      for (const n of ['touchstart', 'mousedown', 'click']) b.addEventListener(n, (/** @type {any} */ e) => { e.stopPropagation(); if (n === 'touchstart') e.preventDefault(); }, { passive: false });
      box.querySelector('.toolrow-line').append(b);
    });
    doc.body.append(box);
    if (!pcBound && doc.defaultView?.addEventListener) {
      doc.defaultView.addEventListener('keydown', onPcKey, true);
      doc.defaultView.addEventListener('wheel', onPcWheel, { capture: true, passive: false });
      pcBound = true;
    }
  }
  function paint() {
    const v = view(), w = doc.documentElement.clientWidth || 780, sig = JSON.stringify([v, w]);
    if (sig === last) return;
    last = sig;
    const line = box.querySelector('.toolrow-line'), list = [...line.children];
    v.tools.forEach((/** @type {any} */ x, /** @type {number} */ i) => { const b = list[i], n = b.querySelector('i'); b.className = `${i === v.at ? 'on ' : ''}${x.own ? '' : 'no '}${x.lit ? 'lit' : ''}`.trim(); n.textContent = x.own ? x.text : ''; n.className = x.wait ? 'wait' : ''; });
    const size = list[0].offsetWidth || 56, all = list.length * (size + 6) - 6, mid = v.at * (size + 6) + size / 2;
    line.style.transform = `translateX(${Math.round(all <= w - 24 ? (w - all) / 2 : w / 2 - mid)}px)`;   // a narrow screen keeps the chosen one in the middle
    box.querySelector('.toolrow-name').textContent = v.name; box.querySelector('.toolrow-say').textContent = v.says;
  }
  return {
    get up() { return !!box && !box.hidden; },
    open() { if (!box) build(); box.hidden = false; last = ''; paint(); },
    paint() { if (box && !box.hidden) paint(); },
    close() { if (box) box.hidden = true; },
  };
}
export const TOOL_STEP_PX = STEP;
export const toolArt = ART;
