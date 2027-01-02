// @ts-check
// THE REALM SIMULATION — DUNGEON & PRISONERS (Daggerfall Ultimate):
// Uses canonical `s.prisoners` (zero shadow state) to track captured nobles & knights with
// Ransom, Release for Hook, Recruit, and Execute (Dread + Tyranny) actions. Pure & headless.
import { alive, isPlayer } from './characters.js';
import { addTyranny } from './contracts.js';
import { dynastyLegacyBonuses } from './legacies.js';
import { lifestyleModifiers } from './lifestyles.js';
import { ensureKnights } from './maaKnights.js';
import { remember } from './opinions.js';
import { die } from './succession.js';
import { heldBy } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Event} Event @typedef {import('./types.d.ts').Prisoner} Prisoner */

/** Lists all prisoners currently held by `captorId`. */
export function listPrisoners(/** @type {RealmState} */ s, /** @type {string} */ captorId) {
  return (s.prisoners ?? []).filter((p) => p.captorId === captorId);
}

/** Imprisons a living character in `captorId`'s dungeon (idempotent). */
export function imprisonCharacter(
  /** @type {RealmState} */ s,
  /** @type {string} */ captorId,
  /** @type {string} */ charId,
  /** @type {number} */ region = -1,
  /** @type {Event[]|null} */ out = null,
) {
  s.prisoners ??= [];
  if (s.prisoners.some((p) => p.charId === charId && p.captorId === captorId)) return null;
  const ch = s.chars[charId];
  const tier = heldBy(s, charId)[0]?.tier;
  const ransom = tier === 'kingdom' ? 250 : tier === 'duchy' ? 150 : 80;
  /** @type {Prisoner} */
  const rec = {
    charId,
    captorId,
    since: s.day,
    region: region >= 0 ? region : (ch?.region ?? -1),
    ransom,
    ...(ch?.name ? { name: ch.name } : {}),
  };
  s.prisoners.push(rec);
  if (out) out.push({ t: 'characterImprisoned', day: s.day, region: rec.region, captorId, charId, ransom });
  return rec;
}

function takePrisoner(/** @type {RealmState} */ s, /** @type {string} */ captorId, /** @type {string} */ charId) {
  const list = s.prisoners ?? [];
  const idx = list.findIndex((p) => p.captorId === captorId && p.charId === charId);
  if (idx < 0) return null;
  const [rec] = list.splice(idx, 1);
  return rec;
}

function clearKnightCapture(/** @type {RealmState} */ s, /** @type {string} */ knightId) {
  for (const list of Object.values(s.knights ?? {})) {
    const k = list.find((x) => x.id === knightId);
    if (k) { k.capturedBy = null; return k; }
  }
  return null;
}

/** Ransoms a prisoner for Gold (boosted by Guile Dynasty Legacy) and releases them. Credits player via `goldPort`. */
export function ransomPrisoner(/** @type {RealmState} */ s, /** @type {string} */ captorId, /** @type {string} */ charId, /** @type {Event[]|null} */ out = null, /** @type {{ giveGold?: (n: number) => void }|null} */ goldPort = null) {
  const rec = takePrisoner(s, captorId, charId);
  if (!rec) return { ok: false, gold: 0, reason: 'Prisoner not found.' };
  const house = Object.values(s.houses ?? {}).find((h) => h.region === (heldBy(s, captorId)[0]?.region ?? rec.region));
  const mult = house ? dynastyLegacyBonuses(s, house.id).ransomMult : 1;
  const paid = Math.max(20, Math.round((rec.ransom || 80) * mult));
  const ch = s.chars[charId];
  if (ch) ch.gold = Math.max(0, ch.gold - paid);
  const cap = !isPlayer(captorId) ? s.chars[captorId] : null;
  if (isPlayer(captorId) && goldPort?.giveGold) goldPort.giveGold(paid);
  else if (cap) cap.gold += paid;
  clearKnightCapture(s, charId);
  if (out) out.push({ t: 'prisonerRansomed', day: s.day, region: rec.region, captorId, charId, gold: paid });
  return { ok: true, gold: paid };
}

/** Releases a prisoner in exchange for a Strong Hook on them. */
export function releaseForHook(/** @type {RealmState} */ s, /** @type {string} */ captorId, /** @type {string} */ charId, /** @type {Event[]|null} */ out = null) {
  const rec = takePrisoner(s, captorId, charId);
  if (!rec) return { ok: false, reason: 'Prisoner not found.' };
  if (!s.hooks.some((h) => h.by === captorId && h.on === charId)) {
    s.hooks.push({ by: captorId, on: charId, strong: true, since: s.day });
  }
  clearKnightCapture(s, charId);
  if (s.chars[charId]) remember(s, charId, captorId, 'spared', 5);
  if (out) out.push({ t: 'prisonerReleasedHook', day: s.day, region: rec.region, captorId, charId, strong: true });
  return { ok: true };
}

/** Recruits a prisoner into `captorId`'s Knight roster & court. */
export function recruitPrisoner(/** @type {RealmState} */ s, /** @type {string} */ captorId, /** @type {string} */ charId, /** @type {Event[]|null} */ out = null) {
  const rec = takePrisoner(s, captorId, charId);
  if (!rec) return { ok: false, reason: 'Prisoner not found.' };
  const ch = s.chars[charId];
  const oldKnight = clearKnightCapture(s, charId);
  const knights = ensureKnights(s, captorId);
  const recruited = {
    id: `kn:rec:${charId}`,
    name: rec.name ?? ch?.name ?? oldKnight?.name ?? `Recruit ${charId}`,
    prowess: oldKnight?.prowess ?? Math.max(10, (ch?.skills?.martial ?? 10) + 4),
    kills: oldKnight?.kills ?? 0,
    capturedBy: /** @type {string|null} */ (null),
    alive: true,
  };
  if (!knights.some((k) => k.id === recruited.id)) knights.push(recruited);
  if (ch) remember(s, charId, captorId, 'recruited', 15);
  if (out) out.push({ t: 'prisonerRecruited', day: s.day, region: rec.region, captorId, charId, knightName: recruited.name });
  return { ok: true, knight: recruited };
}

/** Executes a prisoner: kills the noble/knight, grants Dread (+Dark Insights bonus), and incurs Tyranny. */
export function executePrisoner(/** @type {RealmState} */ s, /** @type {string} */ captorId, /** @type {string} */ charId, /** @type {Event[]|null} */ out = null) {
  const rec = takePrisoner(s, captorId, charId);
  if (!rec) return { ok: false, dreadGain: 0, tyrannyGain: 0, reason: 'Prisoner not found.' };
  const lf = lifestyleModifiers(s, captorId);
  const dreadGain = 15 + lf.dreadGain;
  const cap = !isPlayer(captorId) ? s.chars[captorId] : null;
  if (cap && alive(cap)) cap.dread = Math.min(100, cap.dread + dreadGain);

  const tyrannyGain = addTyranny(s, captorId, 15, out);
  const ch = s.chars[charId];
  if (ch && alive(ch)) {
    die(s, ch, 'executed', captorId, out ?? []);
  }
  const kn = clearKnightCapture(s, charId);
  if (kn) kn.alive = false;

  if (out) {
    out.push({
      t: 'prisonerExecuted',
      day: s.day,
      region: rec.region,
      captorId,
      charId,
      dreadGain,
      tyrannyGain,
    });
  }
  return { ok: true, dreadGain, tyrannyGain };
}
