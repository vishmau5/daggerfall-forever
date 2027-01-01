// @ts-check
// THE REALM SIMULATION, PHASE 3 — LATE-GAME NUMIDIUM CRISIS TRACKER (Daggerfall Ultimate): major Iliac Bay powers (Daggerfall, Wayrest,
// Sentinel, Orsinium) race for the Totem of Tiber Septim and the Mantella. Pure & headless.
import { alive, dice, YEAR } from './characters.js';
import { councilSkill } from './council.js';
import { dId } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').NumidiumState} NumidiumState @typedef {import('./types.d.ts').Event} Event */

/** Major powers racing for the Numidium: Daggerfall (17), Sentinel (20), Wayrest (23), Orsinium (26). */
export const NUMIDIUM_POWERS = Object.freeze([17, 20, 23, 26]);
export const CRISIS_TRIGGER_YEARS = 5;

/** Ensures `s.numidium` is initialized. */
export function ensureNumidium(/** @type {RealmState} */ s) {
  if (s.numidium) return s.numidium;
  const progress = /** @type {Record<number, number>} */ ({});
  for (const r of NUMIDIUM_POWERS) progress[r] = 0;
  s.numidium = {
    phase: 'dormant',
    totemHolder: null,
    mantellaHolder: null,
    progress,
    winner: null,
    tension: 0,
  };
  return s.numidium;
}

/** Explicitly starts the Numidium Crisis (if dormant). */
export function startNumidiumCrisis(/** @type {RealmState} */ s, /** @type {Event[]|null} */ out = null) {
  const n = ensureNumidium(s);
  if (n.phase !== 'dormant') return n;
  n.phase = 'awakening';
  n.startDay = s.day;
  n.tension = 20;
  if (out) out.push({ t: 'numidiumAwakening', day: s.day, tension: n.tension });
  return n;
}

/** Grants the Totem of Tiber Septim to a major power region. */
export function claimTotem(/** @type {RealmState} */ s, /** @type {number} */ region, /** @type {Event[]|null} */ out = null) {
  const n = ensureNumidium(s);
  if (n.phase === 'dormant') startNumidiumCrisis(s, out);
  n.totemHolder = region;
  n.progress[region] = Math.min(100, (n.progress[region] ?? 0) + 25);
  if (n.phase === 'awakening' || n.phase === 'totem_hunt') n.phase = 'mantella_race';
  n.tension = Math.min(100, n.tension + 20);
  if (out) out.push({ t: 'numidiumTotemClaimed', day: s.day, region, holder: region, phase: n.phase });
  return n;
}

/** Grants the Mantella to a major power region; if the same power holds both (or hits 100 progress), activates the Numidium. */
export function claimMantella(/** @type {RealmState} */ s, /** @type {number} */ region, /** @type {Event[]|null} */ out = null) {
  const n = ensureNumidium(s);
  if (n.phase === 'dormant') startNumidiumCrisis(s, out);
  n.mantellaHolder = region;
  n.progress[region] = Math.min(100, (n.progress[region] ?? 0) + 35);
  n.tension = Math.min(100, n.tension + 25);
  if (out) out.push({ t: 'numidiumMantellaClaimed', day: s.day, region, holder: region, phase: n.phase });
  if (n.totemHolder === region || n.progress[region] >= 100) {
    n.phase = 'activated';
    n.winner = region;
    n.tension = 100;
    if (out) out.push({ t: 'numidiumActivated', day: s.day, region, winner: region });
  }
  return n;
}

/** Monthly Numidium Crisis tick: awakens in late-game, advances major powers' race for the Totem & Mantella. */
export function monthlyNumidium(/** @type {RealmState} */ s, /** @type {Event[]} */ out) {
  const n = ensureNumidium(s);
  if (n.phase === 'resolved') return;
  const speed = Math.max(0.25, Math.min(3, Number(s.rules?.crisisSpeed ?? 1)));
  if (n.phase === 'dormant') {
    if (s.day - s.day0 >= Math.round((CRISIS_TRIGGER_YEARS * YEAR) / speed)) {
      startNumidiumCrisis(s, out);
    }
    return;
  }
  if (n.phase === 'activated') {
    n.phase = 'resolved';
    out.push({ t: 'numidiumResolved', day: s.day, region: n.winner ?? undefined, winner: n.winner });
    return;
  }

  // Advance from awakening -> totem_hunt
  if (n.phase === 'awakening') {
    n.tension = Math.min(100, n.tension + Math.max(2, Math.round(5 * speed)));
    if (n.tension >= 35) {
      n.phase = 'totem_hunt';
      out.push({ t: 'numidiumTotemHunt', day: s.day, tension: n.tension });
    }
  }

  // Each active major power advances its research/espionage progress
  for (const r of NUMIDIUM_POWERS) {
    const d = s.titles[dId(r)];
    const holder = d?.holder ? s.chars[d.holder] : null;
    if (!holder || !alive(holder)) continue;
    const mage = councilSkill(s, holder.id, 'courtMage');
    const spy = councilSkill(s, holder.id, 'spymaster');
    const rawGain = 1 + Math.floor((holder.skills.intrigue + holder.skills.learning + mage + spy) / 22) + (dice(s, r + holder.seed, 0x90d, 3) === 0 ? 1 : 0);
    const gain = Math.max(1, Math.round(rawGain * speed));
    n.progress[r] = Math.min(100, (n.progress[r] ?? 0) + gain);
    if (n.phase === 'totem_hunt' && n.totemHolder == null && n.progress[r] >= 50) {
      claimTotem(s, r, out);
    } else if (n.phase === 'mantella_race' && n.mantellaHolder == null && n.progress[r] >= 85) {
      claimMantella(s, r, out);
    }
  }

  // If Totem and Mantella are split between two powers, tension rises until one reaches 100
  if (n.phase === 'mantella_race' && n.totemHolder != null && n.mantellaHolder != null && n.totemHolder !== n.mantellaHolder) {
    n.tension = Math.min(100, n.tension + 4);
    const leader = NUMIDIUM_POWERS.find((r) => (n.progress[r] ?? 0) >= 100);
    if (leader != null) {
      n.phase = 'activated';
      n.winner = leader;
      n.tension = 100;
      out.push({ t: 'numidiumActivated', day: s.day, region: leader, winner: leader });
    }
  }
}
