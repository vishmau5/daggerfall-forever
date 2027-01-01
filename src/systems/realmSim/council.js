// @ts-check
// THE REALM SIMULATION, COUNCIL & POWERFUL VASSALS (Daggerfall Ultimate): 5 council roles (Chancellor, Marshal, Steward, Spymaster, Court Mage).
// Powerful vassals excluded from the council suffer a heavy Opinion penalty (-40) and gravitate toward Liberty or Claimant factions. Pure.
import { alive, isPlayer } from './characters.js';
import { levyOf, primary, vassalsOf } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Snapshot} Snapshot @typedef {import('./types.d.ts').CouncilRole} CouncilRole @typedef {import('./types.d.ts').Council} Council @typedef {import('./types.d.ts').Event} Event */

export const COUNCIL_ROLES = Object.freeze(/** @type {readonly CouncilRole[]} */ (['chancellor', 'marshal', 'steward', 'spymaster', 'courtMage']));
export const ROLE_SKILL = Object.freeze(/** @type {Record<CouncilRole, 'diplomacy'|'martial'|'stewardship'|'intrigue'|'learning'>} */ ({
  chancellor: 'diplomacy',
  marshal: 'martial',
  steward: 'stewardship',
  spymaster: 'intrigue',
  courtMage: 'learning',
}));
export const COUNCIL_SNUB_PENALTY = -40;
export const COUNCIL_SEAT_BONUS = 10;

/** Returns the top powerful direct vassals of a duchy/kingdom liege, ranked by levy strength. */
export function powerfulVassals(/** @type {RealmState} */ s, /** @type {Snapshot|null} */ snap, /** @type {string} */ liegeId) {
  const top = primary(s, liegeId);
  if (!top || top.tier === 'county') return [];
  const cap = top.tier === 'kingdom' ? 4 : 3;
  const serve = vassalsOf(s, liegeId).filter((v) => !isPlayer(v) && alive(s.chars[v]));
  if (serve.length < 2) return [];
  const menMap = snap?.men ?? /** @type {any} */ (s.by)?.men ?? null;
  if (snap?.men && s.by) /** @type {any} */ (s.by).men = snap.men;
  const power = (/** @type {string} */ id) => {
    const p = primary(s, id);
    if (!p) return 0;
    const men = menMap ? levyOf(s, menMap, p.id) : 0;
    return men > 0 ? men : (p.tier === 'duchy' ? 200 : 50) + (s.chars[id]?.skills.martial ?? 5) * 3;
  };
  return serve
    .map((id) => ({ id, p: power(id) }))
    .sort((a, b) => b.p - a.p || (a.id < b.id ? -1 : 1))
    .slice(0, Math.min(cap, Math.max(1, Math.ceil(serve.length / 2))))
    .map((x) => x.id);
}

/** Whether `charId` currently sits on `liegeId`'s council. */
export function isOnCouncil(/** @type {RealmState} */ s, /** @type {string} */ liegeId, /** @type {string} */ charId) {
  const cn = s.councils?.[liegeId];
  if (!cn) return false;
  for (const r of COUNCIL_ROLES) if (cn[r] === charId) return true;
  return false;
}

/** Whether `vassalId` is a powerful vassal of `liegeId` who is excluded from the council. */
export function isExcludedPowerfulVassal(/** @type {RealmState} */ s, /** @type {string} */ liegeId, /** @type {string} */ vassalId, /** @type {Snapshot|null} */ snap = null) {
  if (!s.councils?.[liegeId]) return false;
  if (isOnCouncil(s, liegeId, vassalId)) return false;
  return powerfulVassals(s, snap, liegeId).includes(vassalId);
}

/** Returns the council seat held by `charId` under `liegeId`, or null. */
export function roleOf(/** @type {RealmState} */ s, /** @type {string} */ liegeId, /** @type {string} */ charId) {
  const cn = s.councils?.[liegeId];
  if (!cn) return null;
  for (const r of COUNCIL_ROLES) if (cn[r] === charId) return r;
  return null;
}

/** Skill value (0..20) of the seated councillor for `role` under `liegeId`, or 0 if vacant/dead. */
export function councilSkill(/** @type {RealmState} */ s, /** @type {string} */ liegeId, /** @type {CouncilRole} */ role) {
  const cid = s.councils?.[liegeId]?.[role];
  if (!cid || !alive(s.chars[cid])) return 0;
  return s.chars[cid].skills[ROLE_SKILL[role]] ?? 0;
}

/** Aggregated passive modifiers from a liege's 5 council seats. */
export function councilBonuses(/** @type {RealmState} */ s, /** @type {string} */ liegeId) {
  const dip = councilSkill(s, liegeId, 'chancellor');
  const mar = councilSkill(s, liegeId, 'marshal');
  const ste = councilSkill(s, liegeId, 'steward');
  const intr = councilSkill(s, liegeId, 'spymaster');
  const lrn = councilSkill(s, liegeId, 'courtMage');
  return {
    diplomacyBonus: dip * 0.5,
    marshalLevyMult: 1 + mar * 0.015,
    stewardGoldMult: 1 + ste * 0.025,
    spymasterDefense: intr * 1.5,
    courtMageStressRelief: Math.round(lrn * 0.35),
    courtMageArcaneEdge: lrn * 0.4,
  };
}

/** Explicitly appoint or vacate a council seat. */
export function appoint(/** @type {RealmState} */ s, /** @type {string} */ liegeId, /** @type {CouncilRole} */ role, /** @type {string|null} */ charId, /** @type {Event[]|null} */ out = null) {
  if (!COUNCIL_ROLES.includes(role)) return false;
  const councils = (s.councils ??= {});
  const cn = (councils[liegeId] ??= {});
  if (charId === null) {
    if (!(role in cn)) return false;
    delete cn[role];
    return true;
  }
  if (charId === liegeId || (!isPlayer(charId) && !alive(s.chars[charId]))) return false;
  // Remove charId from any previous seat on the same council
  for (const r of COUNCIL_ROLES) if (cn[r] === charId && r !== role) delete cn[r];
  if (cn[role] === charId) return false;
  cn[role] = charId;
  if (out) {
    const liege = s.chars[liegeId];
    const who = s.chars[charId];
    out.push({ t: 'councilChanged', day: s.day, region: liege?.region, liege: liege?.seed, role, who: who?.seed ?? charId });
  }
  return true;
}

/** Removes a dead or deposed character from all councils. */
export function vacateCharacter(/** @type {RealmState} */ s, /** @type {string} */ charId) {
  if (!s.councils) return;
  delete s.councils[charId];
  for (const cn of Object.values(s.councils)) {
    for (const r of COUNCIL_ROLES) if (cn[r] === charId) delete cn[r];
  }
}

/**
 * AI monthly council appointment/rebalance for a duchy/kingdom liege.
 * Weighs each candidate's role skill plus a bonus for placating powerful vassals,
 * while occasionally snubbing a rival/unskilled powerful vassal so politics stays dynamic.
 */
export function manageCouncil(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {string} */ liegeId, /** @type {Event[]} */ out) {
  const liege = s.chars[liegeId];
  const top = primary(s, liegeId);
  if (!liege || !alive(liege) || !top || top.tier === 'county') return;
  const serve = vassalsOf(s, liegeId).filter((v) => !isPlayer(v) && alive(s.chars[v]));
  if (!serve.length) return;
  const councils = (s.councils ??= {});
  const cn = (councils[liegeId] ??= {});
  // Clear dead or former vassals
  for (const r of COUNCIL_ROLES) {
    if (cn[r] && (!alive(s.chars[/** @type {string} */ (cn[r])]) || !serve.includes(/** @type {string} */ (cn[r])))) {
      delete cn[r];
    }
  }
  const pVassals = new Set(powerfulVassals(s, snap, liegeId));
  const used = new Set(Object.values(cn).filter(Boolean));
  const arbitrary = liege.traits.includes(7) || liege.traits.includes(15); // Arbitrary/Cruel lieges ignore powerful vassals more often
  for (const r of COUNCIL_ROLES) {
    if (cn[r]) continue;
    const sk = ROLE_SKILL[r];
    let bestId = /** @type {string|null} */ (null);
    let bestScore = -Infinity;
    for (const v of serve) {
      if (used.has(v)) continue;
      const c = s.chars[v];
      const skillVal = c.skills[sk] ?? 5;
      const pvBonus = pVassals.has(v) ? (arbitrary ? 2 : 7) : 0;
      const score = skillVal + pvBonus;
      if (score > bestScore) { bestScore = score; bestId = v; }
    }
    if (bestId) {
      appoint(s, liegeId, r, bestId, out);
      used.add(bestId);
    }
  }
}
