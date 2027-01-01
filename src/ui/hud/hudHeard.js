// @ts-check
// HEARD STEPS, THE BAR (Daggerfall Ultimate): beside fatigue, a strip that is the whole round the player stands in - ahead in the
// middle, left and right at the quarters, behind at either end - with a mark for everyone heard moving (systems/heard.js), taller the
// louder, and an arrow turned to the loudest. A foe's mark is red with a notch over it, so the two are told apart without the colour.
import { along } from '../../systems/heard.js';
import { t } from '../../systems/textManager.js';

const MARKS = 6;
export const HEARD_CSS = `
.hud-heard { --v-ground: #14130d; }
.hud-heard[hidden] { display: none; }
.hud-heard .hud-track { overflow: hidden; }
.hud-heard .hh-mid { position: absolute; left: calc((100% - 22px) / 2); top: 0; bottom: 0; width: 1px; background: rgba(216,207,174,0.45); }
.hud-heard .hh-q { position: absolute; bottom: 0; height: 4px; width: 1px; background: rgba(216,207,174,0.35); }
.hud-heard .hh-m { position: absolute; left: 0; bottom: 0; width: 4px; margin-left: -2px; height: 100%; transform-origin: 50% 100%; background: #e9dfbd; opacity: 0; will-change: transform, opacity; }
.hud-heard .hh-m.foe { background: #ff6a50; width: 6px; margin-left: -3px; box-shadow: 0 0 0 1px #3a0c06; }
.hud-heard .hh-arrow { position: absolute; right: 5px; top: 50%; width: 14px; height: 14px; margin-top: -7px; opacity: 0; }
.hud-heard .hh-arrow::before { content: ''; position: absolute; left: 2px; top: 0; border: 5px solid transparent; border-bottom: 9px solid #e9dfbd; border-top: 0; }
.hud-heard .hh-arrow::after { content: ''; position: absolute; left: 5px; top: 8px; width: 4px; height: 6px; background: #e9dfbd; }
.hud-heard .hh-arrow.foe::before { border-bottom-color: #ff6a50; } .hud-heard .hh-arrow.foe::after { background: #ff6a50; }
.hud-heard .hud-vlabel { opacity: 0.75; } .hud-heard.on .hud-vlabel { display: none; }
/* THE SMALLER BARS: a tenth of the screen each, whatever the HUD's own scale */
.hud .hud-bars:not([data-hm-len]) .hud-vital:not([data-hm-len]) .hud-track { width: max(74px, calc(10vw / var(--hud-scale, 1))); }
.hud .hud-bars .hud-vlabel { padding-left: 7px; font-size: 10px; letter-spacing: 0.06em; } .hud .hud-bars .hud-num { padding-right: 7px; font-size: 11px; }
.hud .hud-bars { gap: 12px; }
@media (max-width: 640px) { .hud .hud-bars:not([data-hm-len]) .hud-vital:not([data-hm-len]) .hud-track { width: 18vw; } }
`;
let _marks = /** @type {any[]} */ ([]), _on = false;
/** The host's word, each frame: what is heard now, or null while the bar is off. */
export function setHeard(/** @type {any[]|null} */ marks) { _on = marks != null; _marks = marks ?? []; }
export const hearing = () => _on && _marks.length > 0;

export function createHeardBar(/** @type {(tag: string, cls?: string, text?: string) => any} */ el) {
  const wrap = el('div', 'hud-vital hud-heard'), track = el('div', 'hud-track'), arrow = el('i', 'hh-arrow'), marks = Array.from({ length: MARKS }, () => el('i', 'hh-m'));
  const q1 = el('i', 'hh-q'), q2 = el('i', 'hh-q');
  q1.style.left = 'calc((100% - 22px) * 0.25)'; q2.style.left = 'calc((100% - 22px) * 0.75)';
  track.append(el('i', 'hh-mid'), q1, q2, ...marks, el('span', 'hud-vlabel', t('dff.heard.label', 'Sound')), arrow);
  wrap.append(track); wrap.hidden = true; wrap.title = t('dff.heard.help', 'Footsteps near you. The middle is ahead, the ends are behind.');
  const was = /** @type {any} */ ({ w: 0, n: 0 });
  return {
    wrap,
    draw() {
      if (wrap.hidden === _on) wrap.hidden = !_on;
      if (!_on) return;
      const any = _marks.length > 0;
      if (was.any !== any) { was.any = any; wrap.classList.toggle('on', any); }
      if (!any) { if (was.n) { for (const m of marks) m.style.opacity = '0'; arrow.style.opacity = '0'; was.n = 0; } return; }
      if (!(was.at > performance.now() - 2000)) { was.w = Math.max(20, (track.clientWidth || 120) - 22); was.at = performance.now(); }
      for (let i = 0; i < MARKS; i++) {
        const m = _marks[i], e = marks[i];
        if (!m) { if (i < was.n) e.style.opacity = '0'; continue; }
        e.style.transform = `translateX(${Math.round(along(m.b) * was.w)}px) scaleY(${(0.3 + 0.7 * m.s).toFixed(2)})`;
        e.style.opacity = Math.min(1, 0.35 + m.s).toFixed(2); e.classList.toggle('foe', m.kind === 'foe');
      }
      was.n = _marks.length;
      const top = _marks.find((m) => m.kind === 'foe') ?? _marks[0];
      arrow.style.transform = `rotate(${Math.round((top.b * 180) / Math.PI)}deg)`; arrow.style.opacity = '1'; arrow.classList.toggle('foe', top.kind === 'foe');
    },
  };
}
