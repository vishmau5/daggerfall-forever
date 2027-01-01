// @ts-check
// THE REALM SIMULATION, PHASE 3 — REGIONAL CONTROL (Daggerfall Ultimate): 0..100 regional stability/authority affecting tax yield
// and bandit/dungeon spawn rates. Pure & headless.
import { councilSkill } from './council.js';
import { estateModifiers } from './estates.js';
import { dId } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Event} Event */

export const DEFAULT_CONTROL = 80;
const clamp100 = (/** @type {number} */ n) => Math.max(0, Math.min(100, Math.round(n)));

/** Current control (0..100) for a region. */
export const controlOf = (/** @type {RealmState} */ s, /** @type {number} */ region) => s.control?.[region] ?? DEFAULT_CONTROL;

/** Adjusts Regional Control for `region` by `delta`. */
export function shiftControl(/** @type {RealmState} */ s, /** @type {number} */ region, /** @type {number} */ delta, /** @type {Event[]|null} */ out = null) {
  const map = (s.control ??= {});
  const prev = map[region] ?? DEFAULT_CONTROL;
  const next = clamp100(prev + delta);
  map[region] = next;
  if (out && prev >= 30 && next < 30) {
    out.push({ t: 'controlCollapsed', day: s.day, region, control: next });
  }
  return next;
}

/**
 * Computes gameplay modifiers from Regional Control (0..100):
 * - `taxMult`: `0.25..1.00` (scales linearly with control)
 * - `banditSpawnMult`: `0.70..2.20` (spikes when control drops below 60)
 * - `dungeonThreatMult`: `0.85..1.60` (monsters/bandits proliferate in lawless regions)
 */
export function controlModifiers(/** @type {RealmState} */ s, /** @type {number} */ region) {
  const control = controlOf(s, region);
  const ratio = control / 100;
  const taxMult = Math.round((0.25 + 0.75 * ratio) * 100) / 100;
  const banditSpawnMult = Math.round((2.2 - 1.5 * ratio) * 100) / 100;
  const dungeonThreatMult = Math.round((1.6 - 0.75 * ratio) * 100) / 100;
  return { control, taxMult, banditSpawnMult, dungeonThreatMult };
}

/** Monthly Regional Control update: war/siege/risings erode control; peace + Marshal + Fighters Guild restore it. */
export function monthlyControl(/** @type {RealmState} */ s, /** @type {Event[]} */ out) {
  const map = (s.control ??= {});
  for (const t of Object.values(s.titles)) {
    if (t.tier !== 'duchy') continue;
    const r = t.region;
    if (!(r in map)) map[r] = DEFAULT_CONTROL;
    const atWar = s.wars.some((w) => w.a === t.id || w.b === t.id);
    const inRising = (s.risings ?? []).some((ri) => ri.title === t.id);
    const marshal = t.holder ? councilSkill(s, t.holder, 'marshal') : 0;
    const guardMult = estateModifiers(s, r).guardStrengthMult;
    let delta = 0;
    if (atWar) delta -= 4;
    if (inRising) delta -= 6;
    if (!atWar && !inRising && map[r] < 100) {
      delta += Math.max(1, Math.round((2 + marshal * 0.15) * guardMult));
    }
    if (delta !== 0) shiftControl(s, r, delta, out);
  }
}
