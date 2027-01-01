// @ts-check
// THE REALM SIMULATION, SECRETS & SPYMASTER DISCOVERY (Daggerfall Ultimate): murder plots, Daedric pacts, and illegitimate heirs.
// Spymasters (and Court Mages for Daedric pacts) uncover secrets and turn them into Weak or Strong Hooks via blackmail, or expose them. Pure.
import { alive, dice, isPlayer } from './characters.js';
import { councilSkill } from './council.js';
import { remember } from './opinions.js';
import { grant } from './schemes.js';
import { applyActionStress } from './stress.js';
import { liegeOf, primary, vassalsOf } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Secret} Secret @typedef {import('./types.d.ts').SecretKind} SecretKind @typedef {import('./types.d.ts').Event} Event */

export const SECRETS_MOST = 180;
export const SECRET_KINDS = Object.freeze(/** @type {readonly SecretKind[]} */ (['murder_plot', 'daedric_pact', 'illegitimate_heir']));

/** Strong-hook worthy secrets. */
export const isStrongSecret = (/** @type {SecretKind} */ kind) => kind === 'murder_plot' || kind === 'daedric_pact' || kind === 'illegitimate_heir';

/** Records a new secret on `owner` (avoiding duplicates of the same kind + related). */
export function addSecret(/** @type {RealmState} */ s, /** @type {SecretKind} */ kind, /** @type {string} */ owner, /** @type {string|undefined} */ related = undefined) {
  if (!s.chars[owner] || !alive(s.chars[owner])) return null;
  const list = (s.secrets ??= []);
  if (list.length >= SECRETS_MOST) return null;
  const dup = list.find((x) => !x.exposed && x.owner === owner && x.kind === kind && x.related === related);
  if (dup) return dup;
  const sc = /** @type {Secret} */ ({ id: s.next++, kind, owner, knownBy: [owner], since: s.day, ...(related ? { related } : {}) });
  list.push(sc);
  return sc;
}

/** Organic secret generation for a character during their monthly tick. */
export function maybeSeedSecret(/** @type {RealmState} */ s, /** @type {string} */ charId) {
  const c = s.chars[charId];
  if (!c || !alive(c) || c.kept) return null;
  const top = primary(s, charId);
  if (!top || top.tier === 'county') return null;
  // Daedric pact: ambitious/cruel/deceitful rulers occasionally make dark pacts
  const darkScore = (c.traits.includes(5) ? 2 : 0) + (c.traits.includes(10) ? 2 : 0) + (c.traits.includes(15) ? 2 : 0) - (c.traits.includes(6) ? 3 : 0);
  if (darkScore > 0 && dice(s, c.seed, 0xdae, 600) < darkScore) {
    return addSecret(s, 'daedric_pact', charId);
  }
  return null;
}

/**
 * Spymaster (and Court Mage for Daedric pacts) monthly sweep to uncover secrets in the realm.
 */
export function spymasterSweep(/** @type {RealmState} */ s, /** @type {string} */ liegeId, /** @type {Event[]} */ out) {
  const secrets = s.secrets;
  if (!secrets || !secrets.length) return null;
  const spySkill = councilSkill(s, liegeId, 'spymaster');
  const mageSkill = councilSkill(s, liegeId, 'courtMage');
  if (spySkill <= 0 && mageSkill <= 0) return null;

  const liege = s.chars[liegeId];
  if (!liege || !alive(liege)) return null;
  const scope = new Set([liegeOf(s, liegeId), ...vassalsOf(s, liegeId)].filter(Boolean));
  const candidates = secrets.filter((sc) => !sc.exposed && sc.owner !== liegeId && !sc.knownBy.includes(liegeId) && alive(s.chars[sc.owner]) && (scope.has(sc.owner) || s.chars[sc.owner].region === liege.region));
  if (!candidates.length) return null;

  const target = candidates[dice(s, liege.seed, 0x5ec, candidates.length)];
  const owner = s.chars[target.owner];
  const attack = target.kind === 'daedric_pact' ? Math.max(spySkill, mageSkill) + Math.floor(Math.min(spySkill, mageSkill) / 2) : spySkill;
  const defense = (owner.skills.intrigue ?? 8) + Math.floor(councilSkill(s, target.owner, 'spymaster') * 0.75);
  const chance = Math.max(4, Math.min(60, 12 + (attack - defense) * 2.5));
  if (dice(s, target.id, 0x5ed, 100) >= chance) return null;

  target.knownBy.push(liegeId);
  out.push({ t: 'secretFound', day: s.day, region: owner.region, secretId: target.id, kind: target.kind, by: liege.seed, owner: owner.seed, ownerName: owner.name });

  // AI decides whether to blackmail for a Hook (preferred by deceitful/ambitious) or expose (preferred by just/honest)
  if (!isPlayer(liegeId)) {
    if (liege.traits.includes(6) || liege.traits.includes(4)) {
      exposeSecret(s, liegeId, target.id, out);
    } else {
      blackmailSecret(s, liegeId, target.id, out);
    }
  }
  return target;
}

/** Blackmail a secret's owner to gain a Weak or Strong Hook. */
export function blackmailSecret(/** @type {RealmState} */ s, /** @type {string} */ byId, /** @type {number} */ secretId, /** @type {Event[]} */ out) {
  const sc = s.secrets?.find((x) => x.id === secretId && !x.exposed && x.knownBy.includes(byId));
  if (!sc || sc.owner === byId || !alive(s.chars[sc.owner])) return null;
  const strong = isStrongSecret(sc.kind);
  const hook = grant(s, byId, sc.owner, strong);
  remember(s, sc.owner, byId, 'blackmail', strong ? -30 : -15);
  applyActionStress(s, s.chars[sc.owner], 'blackmailed', out);
  out.push({ t: 'secretBlackmailed', day: s.day, region: s.chars[sc.owner].region, secretId: sc.id, kind: sc.kind, by: s.chars[byId]?.seed ?? byId, owner: s.chars[sc.owner].seed, strong });
  return hook;
}

/** Expose a secret publicly, causing severe realm-wide opinion and stress fallout. */
export function exposeSecret(/** @type {RealmState} */ s, /** @type {string} */ byId, /** @type {number} */ secretId, /** @type {Event[]} */ out) {
  const sc = s.secrets?.find((x) => x.id === secretId && !x.exposed && x.knownBy.includes(byId));
  if (!sc || !alive(s.chars[sc.owner])) return false;
  sc.exposed = true;
  const owner = s.chars[sc.owner];
  const penalty = sc.kind === 'daedric_pact' ? -45 : sc.kind === 'murder_plot' ? -40 : -25;
  for (const v of vassalsOf(s, owner.id)) remember(s, v, owner.id, 'secret', penalty);
  const liege = liegeOf(s, owner.id);
  if (liege && !isPlayer(liege)) remember(s, liege, owner.id, 'secret', penalty);
  if (byId !== owner.id) remember(s, owner.id, byId, 'secret', -50);
  if (sc.kind === 'murder_plot' || sc.kind === 'daedric_pact') owner.dread = Math.min(100, owner.dread + 12);
  applyActionStress(s, owner, 'secretExposed', out);
  out.push({ t: 'secretExposed', day: s.day, region: owner.region, secretId: sc.id, kind: sc.kind, by: s.chars[byId]?.seed ?? byId, owner: owner.seed, ownerName: owner.name });
  return true;
}
