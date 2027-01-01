// @ts-check
// THE REALM SIMULATION, PHASE 3 — AGGRESSIVE EXPANSION & DEFENSIVE COALITIONS (Daggerfall Ultimate): rulers who conquer too fast accrue AE
// and trigger Defensive Coalitions of threatened neighbors. Pure & headless.
import { alive, isPlayer } from './characters.js';
import { opinion } from './opinions.js';
import { dId, heldBy } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Snapshot} Snapshot @typedef {import('./types.d.ts').Coalition} Coalition @typedef {import('./types.d.ts').Event} Event */

export const AE_COALITION_AT = 50;
export const AE_LEAVE_AT = 25;
export const AE_YEARLY_DECAY = 6;

/** Current Aggressive Expansion (0..100) of a ruler. */
export const aeOf = (/** @type {RealmState} */ s, /** @type {string} */ charId) => s.ae?.[charId] ?? 0;

/** Adds Aggressive Expansion to a ruler (e.g. after fast conquests). */
export function addAE(/** @type {RealmState} */ s, /** @type {string} */ charId, /** @type {number} */ amount) {
  if (!amount || !charId) return 0;
  const ae = (s.ae ??= {});
  const next = Math.max(0, Math.min(100, Math.round(((ae[charId] ?? 0) + amount) * 10) / 10));
  if (next > 0) ae[charId] = next; else delete ae[charId];
  return next;
}

/** Evaluates defensive coalition formation & disbanding against high-AE rulers. */
export function updateCoalitions(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {Event[]} */ out) {
  const aeMap = s.ae;
  if (!aeMap) return;
  const list = (s.coalitions ??= []);
  for (const [targetId, aeVal] of Object.entries(aeMap)) {
    const target = s.chars[targetId];
    let co = list.find((x) => x.target === targetId) ?? null;
    if (!target || !alive(target) || aeVal < AE_LEAVE_AT) {
      if (co) {
        s.coalitions = s.coalitions.filter((x) => x !== co);
        out.push({ t: 'coalitionDisbanded', day: s.day, region: target?.region, target: target?.seed ?? targetId });
      }
      continue;
    }
    if (aeVal < AE_COALITION_AT && !co) continue;

    // Candidate coalition members: independent duchy/kingdom rulers neighboring target's regions with negative opinion
    const targetRegions = heldBy(s, targetId).filter((t) => t.tier === 'duchy').map((t) => t.region);
    const neighborRulers = new Set();
    for (const r of targetRegions) {
      for (const q of snap.beside[r] ?? []) {
        const h = s.titles[dId(q)]?.holder;
        if (h && h !== targetId && !isPlayer(h) && alive(s.chars[h])) neighborRulers.add(h);
      }
    }
    const willing = [...neighborRulers].filter((id) => opinion(s, id, targetId) < 10);
    if (co) {
      co.members = [...new Set([...co.members.filter((m) => alive(s.chars[m]) && m !== targetId), ...willing])];
      if (co.members.length < 2) {
        s.coalitions = s.coalitions.filter((x) => x !== co);
        out.push({ t: 'coalitionDisbanded', day: s.day, region: target.region, target: target.seed });
      }
    } else if (willing.length >= 2) {
      co = /** @type {Coalition} */ ({ id: s.next++, target: targetId, members: willing, since: s.day });
      list.push(co);
      out.push({ t: 'coalitionFormed', day: s.day, region: target.region, target: target.seed, targetName: target.name, members: willing.length, ae: aeVal });
    }
  }
}

/** Yearly Aggressive Expansion decay. */
export function decayAE(/** @type {RealmState} */ s) {
  if (!s.ae) return;
  for (const [k, v] of Object.entries(s.ae)) {
    const next = Math.max(0, Math.round((v - AE_YEARLY_DECAY) * 10) / 10);
    if (next <= 0 || !alive(s.chars[k])) delete s.ae[k];
    else s.ae[k] = next;
  }
}
