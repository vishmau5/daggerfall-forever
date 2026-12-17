// @ts-check
// dff-bunnyfall kit (BF-REN1): the crosshair marks of Bunnyfall 0.2.239 (Killbow/bunnyfall src/ui/hudCrosshair.js +
// enhancedHud.js, AGPL-3.0), a zero-import leaf. A bow's full draw flashes the crosshair for 180 ms; a raised shield guard
// brackets it with two bars, brighter while the parry window is open. The classic HUD reads crosshairFlashing /
// crosshairGuard (ui/hud/hudCrosshair.js); the enhanced HUD's reticle gets the classes here, set on its element.
export const CROSSHAIR_FLASH_COLOR = Object.freeze([1, 0.97, 0.8, 1]);
export const CROSSHAIR_GUARD_COLOR = Object.freeze([0.62, 0.78, 1, 0.9]);
export const CROSSHAIR_FLASH_MS = 180;
const nowMs = () => globalThis.performance?.now?.() ?? Date.now();
let _flashUntil = -Infinity;
let _guard = { up: false, parry: false };
/** @type {any} */
let _timer = null;

export const crosshairFlashing = (at = nowMs()) => at < _flashUntil;
export const crosshairGuard = () => _guard;
export function flashCrosshair(at = nowMs()) {
  _flashUntil = at + CROSSHAIR_FLASH_MS;
  paint();
  try { clearTimeout(_timer); _timer = setTimeout(paint, CROSSHAIR_FLASH_MS + 10); } catch { /* the next change repaints */ }
}
export function setCrosshairGuard(/** @type {boolean} */ up, /** @type {boolean} */ parry = false) {
  const next = !!up, p = !!up && !!parry;
  if (next === _guard.up && p === _guard.parry) return;
  _guard = { up: next, parry: p };
  paint();
}

// The enhanced HUD's reticle (ui/enhanced/enhancedHud.js .hud-reticle): classes and two bars, written only on a change.
let _styled = false, _last = '';
function paint() {
  const doc = globalThis.document;
  if (!doc) return;
  const state = `${crosshairFlashing() ? ' bfflash' : ''}${_guard.up ? ' bfguard' : ''}${_guard.parry ? ' bfparry' : ''}`;
  if (state === _last) return;
  _last = state;
  const r = doc.querySelector?.('.hud-reticle');
  if (!r) return;
  if (!_styled) {
    _styled = true;
    const st = doc.createElement('style');
    st.textContent = '.hud-reticle.bfflash .hud-cross{transform:scale(1.25)}' +
      '.hud-reticle.bfflash .hud-cross::before,.hud-reticle.bfflash .hud-cross::after{background:#fff6cc}' +
      '.bf-guardbars{display:none;position:absolute;left:50%;top:50%;width:34px;height:22px;transform:translate(-50%,-50%);pointer-events:none}' +
      '.hud-reticle.bfguard .bf-guardbars{display:block}' +
      '.bf-guardbars::before,.bf-guardbars::after{content:"";position:absolute;top:0;width:3px;height:22px;background:#9ec7ff;box-shadow:2px 2px 0 #000}' +
      '.bf-guardbars::before{left:0}.bf-guardbars::after{right:0}' +
      '.hud-reticle.bfparry .bf-guardbars::before,.hud-reticle.bfparry .bf-guardbars::after{background:#fff6cc}';
    doc.head?.appendChild(st);
  }
  if (!r.querySelector('.bf-guardbars')) { const b = doc.createElement('i'); b.className = 'bf-guardbars'; r.appendChild(b); }
  for (const c of ['bfflash', 'bfguard', 'bfparry']) r.classList.toggle(c, state.includes(' ' + c));
}
