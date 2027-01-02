// @ts-check
// THE REALM SIMULATION — FEUDAL VASSAL CONTRACTS & CROWN AUTHORITY (Daggerfall Ultimate):
// Per-vassal tax/levy sliders + special feudal clauses (Council Rights, Title Protection,
// War Declaration, Forced Partition) modifiable by spending a Hook or taking Tyranny, plus
// realm-wide Crown Authority (Levels 1-4). Pure & headless.
import { alive, isPlayer } from './characters.js';
import { dynastyLegacyBonuses } from './legacies.js';
import { remember } from './opinions.js';
import { pass } from './state.js';
import { dId, heldBy, index, vassalsOf } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Event} Event @typedef {import('./types.d.ts').Title} Title */

export const CROWN_AUTHORITY_LEVELS = Object.freeze({
  1: Object.freeze({ level: 1, name: 'Autonomous Vassals', minTax: 0.05, minLevy: 0.15, vassalOpinion: 5, canRevoke: false, banVassalWars: false }),
  2: Object.freeze({ level: 2, name: 'Limited Crown Authority', minTax: 0.10, minLevy: 0.25, vassalOpinion: 0, canRevoke: true, banVassalWars: false }),
  3: Object.freeze({ level: 3, name: 'High Crown Authority', minTax: 0.20, minLevy: 0.40, vassalOpinion: -10, canRevoke: true, banVassalWars: true }),
  4: Object.freeze({ level: 4, name: 'Absolute Crown Authority', minTax: 0.35, minLevy: 0.60, vassalOpinion: -20, canRevoke: true, banVassalWars: true }),
});

/** Reads a ruler's current Crown Authority level (1..4, default 2). */
export function crownAuthorityOf(/** @type {RealmState} */ s, /** @type {string} */ rulerId) {
  const lvl = Number(s.crownAuthority?.[rulerId] ?? 2);
  return Math.max(1, Math.min(4, Math.round(lvl)));
}

/** Reads a ruler's current Tyranny score. */
export function tyrannyOf(/** @type {RealmState} */ s, /** @type {string} */ rulerId) {
  return Math.max(0, Math.round(Number(s.tyranny?.[rulerId] ?? 0)));
}

/** Adds Tyranny to `rulerId` (scaled by Law Dynasty Legacy) and drops vassal opinions. */
export function addTyranny(/** @type {RealmState} */ s, /** @type {string} */ rulerId, /** @type {number} */ amount, /** @type {Event[]|null} */ out = null) {
  if (amount <= 0) return 0;
  const char = !isPlayer(rulerId) ? s.chars[rulerId] : null;
  const houseId = char?.houseId ?? Object.values(s.houses ?? {}).find((h) => h.region === heldBy(s, rulerId)[0]?.region)?.id ?? null;
  const mult = houseId ? dynastyLegacyBonuses(s, houseId).tyrannyMult : 1;
  const gain = Math.max(1, Math.round(amount * mult));
  s.tyranny ??= {};
  s.tyranny[rulerId] = Math.min(200, (s.tyranny[rulerId] ?? 0) + gain);
  for (const vid of vassalsOf(s, rulerId)) {
    if (!isPlayer(vid) && alive(s.chars[vid])) remember(s, vid, rulerId, 'tyranny', -Math.min(40, gain));
  }
  if (out) out.push({ t: 'tyrannyGained', day: s.day, rulerId, amount: gain, total: s.tyranny[rulerId] });
  return gain;
}

/** Raises or lowers Crown Authority (1..4) for `rulerId`. Raising increases vassal unrest/tyranny unless Hook-backed. */
export function setCrownAuthority(/** @type {RealmState} */ s, /** @type {string} */ rulerId, /** @type {number} */ targetLevel, /** @type {Event[]|null} */ out = null) {
  const next = Math.max(1, Math.min(4, Math.round(targetLevel)));
  const prev = crownAuthorityOf(s, rulerId);
  if (next === prev) return { ok: false, level: prev, reason: 'Already at that Crown Authority level.' };
  s.crownAuthority ??= {};
  s.crownAuthority[rulerId] = next;
  if (next > prev) {
    for (const vid of vassalsOf(s, rulerId)) {
      if (!isPlayer(vid) && alive(s.chars[vid])) remember(s, vid, rulerId, 'crown_auth', -8 * (next - prev));
    }
  } else {
    for (const vid of vassalsOf(s, rulerId)) {
      if (!isPlayer(vid) && alive(s.chars[vid])) remember(s, vid, rulerId, 'crown_lenient', 6 * (prev - next));
    }
  }
  if (out) out.push({ t: 'crownAuthorityChanged', day: s.day, rulerId, from: prev, to: next, region: heldBy(s, rulerId)[0]?.region ?? -1 });
  return { ok: true, level: next, spec: /** @type {any} */ (CROWN_AUTHORITY_LEVELS)[next] };
}

/** Returns normalized special clauses on a feudal contract. */
export function contractClausesOf(/** @type {Title} */ title) {
  const c = /** @type {any} */ (title.contract);
  return {
    councilRights: Boolean(c?.clauses?.councilRights),
    titleProtection: Boolean(c?.clauses?.titleProtection),
    warDeclaration: Boolean(c?.clauses?.warDeclaration),
  };
}

/**
 * Modifies a vassal's feudal contract (tax 0..0.5, levy 0..0.75, special clauses).
 * Unfavorable shifts require either spending a Hook on the vassal (`useHook: true`) OR taking Tyranny.
 */
export function modifyVassalContract(
  /** @type {RealmState} */ s,
  /** @type {string} */ liegeId,
  /** @type {string} */ titleId,
  /** @type {{ tax?: number, levy?: number, councilRights?: boolean, titleProtection?: boolean, warDeclaration?: boolean }} */ patch,
  /** @type {{ useHook?: boolean }} */ opts = {},
  /** @type {Event[]|null} */ out = null,
) {
  const title = s.titles[titleId];
  if (!title || !title.holder) return { ok: false, reason: 'Title not found.' };
  const vassalId = title.holder;
  if (vassalId === liegeId) return { ok: false, reason: 'Cannot modify your own contract.' };

  const curTax = title.contract.tax;
  const curLevy = title.contract.levy;
  const curClauses = contractClausesOf(title);

  const caSpec = /** @type {any} */ (CROWN_AUTHORITY_LEVELS)[crownAuthorityOf(s, liegeId)] ?? CROWN_AUTHORITY_LEVELS[2];
  const nextTax = patch.tax != null ? Math.max(caSpec.minTax, Math.min(0.5, Math.round(patch.tax * 100) / 100)) : Math.max(caSpec.minTax, curTax);
  const nextLevy = patch.levy != null ? Math.max(caSpec.minLevy, Math.min(0.75, Math.round(patch.levy * 100) / 100)) : Math.max(caSpec.minLevy, curLevy);
  const nextClauses = {
    councilRights: patch.councilRights != null ? !!patch.councilRights : curClauses.councilRights,
    titleProtection: patch.titleProtection != null ? !!patch.titleProtection : curClauses.titleProtection,
    warDeclaration: patch.warDeclaration != null ? !!patch.warDeclaration : curClauses.warDeclaration,
  };

  // Positive score = harsher for vassal; negative = concession to vassal
  let burden = 0;
  burden += Math.round((nextTax - curTax) * 10);
  burden += Math.round((nextLevy - curLevy) * 8);
  if (nextClauses.councilRights !== curClauses.councilRights) burden += nextClauses.councilRights ? -2 : 2;
  if (nextClauses.titleProtection !== curClauses.titleProtection) burden += nextClauses.titleProtection ? -2 : 2;
  if (nextClauses.warDeclaration !== curClauses.warDeclaration) burden += nextClauses.warDeclaration ? -1 : 1;

  let spentHook = false;
  let tyrannyAdded = 0;
  if (burden > 0) {
    if (opts.useHook) {
      const idx = (s.hooks ?? []).findIndex((h) => h.by === liegeId && h.on === vassalId);
      if (idx < 0) return { ok: false, reason: 'No active Hook on this vassal.' };
      s.hooks.splice(idx, 1);
      spentHook = true;
    } else {
      tyrannyAdded = addTyranny(s, liegeId, Math.max(10, burden * 8), out);
    }
  } else if (burden < 0 && !isPlayer(vassalId) && alive(s.chars[vassalId])) {
    remember(s, vassalId, liegeId, 'fair_contract', Math.min(25, Math.abs(burden) * 6));
  }

  title.contract = /** @type {any} */ ({ tax: nextTax, levy: nextLevy, clauses: nextClauses });
  if (out) {
    out.push({
      t: 'contractModified',
      day: s.day,
      region: title.region,
      liegeId,
      vassalId,
      titleId,
      tax: nextTax,
      levy: nextLevy,
      clauses: nextClauses,
      spentHook,
      tyrannyAdded,
    });
  }
  return { ok: true, spentHook, tyrannyAdded, contract: title.contract };
}

/**
 * Revokes a vassal's title: enforces Crown Authority `canRevoke` and feudal `titleProtection`,
 * incurs Tyranny, drops vassal opinion, and transfers the title to `liegeId`.
 */
export function revokeTitle(/** @type {RealmState} */ s, /** @type {string} */ liegeId, /** @type {string} */ titleId, /** @type {Event[]|null} */ out = null) {
  const title = s.titles[titleId];
  if (!title || !title.holder || title.holder === liegeId) return { ok: false, reason: 'Title cannot be revoked.' };
  const ca = /** @type {any} */ (CROWN_AUTHORITY_LEVELS)[crownAuthorityOf(s, liegeId)] ?? CROWN_AUTHORITY_LEVELS[2];
  if (!ca.canRevoke) return { ok: false, reason: 'Crown Authority Level 2+ required to revoke titles.' };
  if (contractClausesOf(title).titleProtection) return { ok: false, reason: 'Vassal contract guarantees Title Protection.' };
  const prevHolder = title.holder;
  pass(s, title, liegeId, out);
  index(s);
  const tyrannyAdded = addTyranny(s, liegeId, 20, out);
  if (!isPlayer(prevHolder) && alive(s.chars[prevHolder])) remember(s, prevHolder, liegeId, 'title_revoked', -60);
  if (out) out.push({ t: 'titleRevoked', day: s.day, region: title.region, liegeId, prevHolder, titleId, tyrannyAdded });
  return { ok: true, titleId, prevHolder, tyrannyAdded };
}

/** Lists all direct vassal titles under `liegeId` (or region `r` when liege holds none in tests). */
export function vassalContractsOf(/** @type {RealmState} */ s, /** @type {string} */ liegeId, /** @type {number} */ fallbackRegion = -1) {
  const myTitleIds = new Set(heldBy(s, liegeId).map((t) => t.id));
  const list = Object.values(s.titles).filter((t) => t.holder && t.holder !== liegeId && t.liege && myTitleIds.has(t.liege));
  if (list.length || fallbackRegion < 0) return list;
  const duchyId = dId(fallbackRegion);
  return Object.values(s.titles).filter((t) => t.tier === 'county' && t.liege === duchyId && t.holder && t.holder !== liegeId);
}
