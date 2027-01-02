// @ts-check
// SKYRIM-STYLE STEALTH EYE RETICLE HUD (Daggerfall Ultimate):
// Displays a sleek closed/opening eye indicator ("HIDDEN" / "CAUTION" / "DETECTED")
// when crouched in Stealth Mode. Dirty-checked so zero DOM work occurs on unchanged frames.

const STYLE_ID = 'dff-stealth-eye-style';

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .dff-stealth-eye {
      position: fixed; left: 50%; top: 54%; transform: translate(-50%, 0);
      z-index: 9410; pointer-events: none; display: none;
      flex-direction: column; align-items: center; gap: 2px;
      font: 700 clamp(10px, 2.6vw, 12px)/1 Georgia, serif; letter-spacing: 0.14em;
      text-shadow: 0 1px 4px rgba(0, 0, 0, 0.95);
    }
    .dff-stealth-eye.show { display: flex; }
    .dff-stealth-eye.hidden { color: #b9c7d9; }
    .dff-stealth-eye.caution { color: #e8c468; }
    .dff-stealth-eye.detected { color: #e85c52; }
  `;
  document.head.appendChild(style);
}

let _el = /** @type {HTMLElement|null} */ (null);
let _lastSig = '';

/** Updates the Skyrim-style Stealth Eye reticle (zero DOM mutation when unchanged). */
export function updateStealthEyeHud(/** @type {{ crouched: boolean, awareness: number, state: string }|null} */ st) {
  if (typeof document === 'undefined') return st;
  if (!_el) {
    ensureStyles();
    _el = document.createElement('div');
    _el.className = 'dff-stealth-eye';
    document.body.appendChild(_el);
  }
  const sig = st && st.crouched ? `${st.state}|${Math.round(st.awareness / 10)}` : '';
  if (sig === _lastSig) return st;
  _lastSig = sig;
  if (!st || !st.crouched) {
    _el.classList.remove('show');
    return st;
  }
  const openRy = st.state === 'detected' ? 7 : st.state === 'caution' ? 4 : 1.2;
  const label = st.state === 'detected' ? 'DETECTED' : st.state === 'caution' ? 'CAUTION' : 'HIDDEN';
  _el.className = `dff-stealth-eye show ${st.state}`;
  _el.innerHTML = `<svg width="36" height="18" viewBox="0 0 36 18"><ellipse cx="18" cy="9" rx="14" ry="${openRy}" fill="none" stroke="currentColor" stroke-width="1.8"/>${openRy > 2 ? `<circle cx="18" cy="9" r="${Math.min(4, openRy - 0.5)}" fill="currentColor"/>` : ''}</svg><span>${label}</span>`;
  return st;
}
