// @ts-check
// DWARF FORTRESS-INSPIRED STRANGE MOODS & RUMOR PROPAGATION (Daggerfall Ultimate):
// 4. Strange Moods (Fey / Secretive / Possessed craftsman inspiration -> named legendary artifacts or meltdown)
// 5. Rumor Propagation & Information Asymmetry (news travels physically with road parties/caravans & distorts)

import { lwSeed, textSeed } from './seed.js';
import { pushThought, personalityOf } from './dfNpcMind.js';
import { createWeapon } from '../../combat/enemyEquipment.js';
import { setItemFields, templateByIndex } from '../item/itemTemplates.js';
import { WEAPON_MATERIALS } from '../../characters/weapons.js';

const MAX_STRANGE_MOODS = 8;
const MAX_ARTIFACTS = 24;
const MAX_RUMORS_PER_TOWN = 12;
const MAX_TOWNS = 48;

const MOOD_KINDS = Object.freeze(/** @type {const} */ (['fey', 'secretive', 'possessed']));
const RARE_MATERIALS = Object.freeze([
  { id: 'daedra_heart', label: 'Daedra Heart', goldFallback: 220 },
  { id: 'mithril_ingot', label: 'Mithril Ingot', goldFallback: 180 },
  { id: 'soul_gem', label: 'Filled Soul Gem', goldFallback: 250 },
  { id: 'ebony_ore', label: 'Raw Ebony', goldFallback: 260 },
  { id: 'dwarven_cog', label: 'Dwarven Gearwork', goldFallback: 190 },
]);
const ARTIFACT_PREFIXES = Object.freeze(['Sun', 'Dusk', 'Oath', 'Storm', 'Frost', 'Grief', 'Star', 'Crown', 'Ashen', 'Dawn']);
const ARTIFACT_NOUNS = Object.freeze(['breaker', 'whisper', 'edge', 'ward', 'song', 'fang', 'spire', 'vigil', 'reaver', 'mantle']);
const ENGRAVING_MOTIFS = Object.freeze([
  'a weeping dragon coiled around a tower',
  'two crossed blades beneath an eclipsed moon',
  'a caravan braving a winter gale',
  'a roaring lion crowned in laurel',
  'the Nine Divines watching over the Iliac Bay',
]);

/**
 * @typedef {{
 *   artisanId: string,
 *   artisanName: string,
 *   townKey: string,
 *   kind: 'fey'|'secretive'|'possessed',
 *   materialId: string,
 *   materialLabel: string,
 *   goldCost: number,
 *   startedDay: number,
 *   deadlineDay: number,
 *   state: 'demanding'|'forged'|'failed',
 *   artifact?: CraftedArtifact|null,
 * }} StrangeMood
 *
 * @typedef {{
 *   id: string,
 *   name: string,
 *   creator: string,
 *   townKey: string,
 *   day: number,
 *   moodKind: 'fey'|'secretive'|'possessed',
 *   materialLabel: string,
 *   engraving: string,
 *   value: number,
 * }} CraftedArtifact
 *
 * @typedef {{
 *   id: string,
 *   originTown: string,
 *   kind: 'murder'|'duel'|'dragon'|'artifact'|'feud'|'secret'|'deed',
 *   text: string,
 *   day: number,
 *   hops: number,
 *   distorted: boolean,
 * }} LocalRumor
 */

/** @type {Map<string, StrangeMood>} */
const _moods = new Map();
/** @type {CraftedArtifact[]} */
const _artifacts = [];
/** @type {Map<string, LocalRumor[]>} */
const _townRumors = new Map();
/** @type {Map<string, LocalRumor[]>} */
const _partyMailbag = new Map();

export function resetDfWorldEvents() {
  _moods.clear();
  _artifacts.length = 0;
  _townRumors.clear();
  _partyMailbag.clear();
}

// =========================================================================
// #4 STRANGE MOODS (CRAFTSMAN INSPIRATION)
// =========================================================================

/**
 * Trigger a Strange Mood for a skilled artisan (or return existing active mood).
 * @param {{ artisanId: string, artisanName: string, townKey: string, day: number, force?: boolean, rnd?: () => number }} opts
 * @returns {StrangeMood|null}
 */
export function maybeStartStrangeMood({ artisanId, artisanName, townKey, day, force = false, rnd = Math.random }) {
  const key = String(artisanId ?? '').trim();
  if (!key) return null;
  const existing = _moods.get(key);
  if (existing && existing.state === 'demanding') return existing;
  if (!force && rnd() > 0.04) return null;

  const seed = lwSeed(textSeed(key), day * 17 + 3);
  const kind = MOOD_KINDS[seed % MOOD_KINDS.length];
  const mat = RARE_MATERIALS[(seed >>> 3) % RARE_MATERIALS.length];
  /** @type {StrangeMood} */
  const mood = {
    artisanId: key,
    artisanName: artisanName || 'Master Artisan',
    townKey: String(townKey || 'local'),
    kind,
    materialId: mat.id,
    materialLabel: mat.label,
    goldCost: mat.goldFallback,
    startedDay: day,
    deadlineDay: day + 4,
    state: 'demanding',
    artifact: null,
  };
  _moods.set(key, mood);
  if (_moods.size > MAX_STRANGE_MOODS) {
    const oldest = _moods.keys().next().value;
    if (oldest != null) _moods.delete(oldest);
  }
  pushThought(key, {
    tag: 'strange_mood',
    label: `was gripped by a ${kind} inspiration demanding ${mat.label}`,
    delta: kind === 'possessed' ? 30 : 12,
    day,
  });
  return mood;
}

/** Look up an active demanding Strange Mood for an artisan. */
export function activeStrangeMood(/** @type {string} */ artisanId) {
  const m = _moods.get(String(artisanId));
  return m && m.state === 'demanding' ? m : null;
}

/** List all active demanding Strange Moods in a town (or globally if omitted). */
export function listStrangeMoods(/** @type {string|null} */ townKey = null) {
  const out = [];
  for (const m of _moods.values()) {
    if (m.state !== 'demanding') continue;
    if (townKey && m.townKey !== townKey) continue;
    out.push(m);
  }
  return out;
}

/**
 * Supply the requested rare material (or sponsor its procurement in gold) to fulfill a Strange Mood.
 * Forges a named procedural legendary artifact and records it in the world chronicle + local rumor web.
 * @param {string} artisanId
 * @param {{ day?: number, hasMaterial?: boolean, gold?: number }} [opts]
 * @returns {{ ok: boolean, goldCost: number, artifact: CraftedArtifact|null, line: string }}
 */
export function supplyStrangeMood(artisanId, { day = 0, hasMaterial = false, gold = 0 } = {}) {
  const m = activeStrangeMood(artisanId);
  if (!m) return { ok: false, goldCost: 0, artifact: null, line: 'This artisan is not seeking inspiration.' };
  const cost = hasMaterial ? 0 : m.goldCost;
  if (!hasMaterial && gold < cost) {
    return {
      ok: false,
      goldCost: 0,
      artifact: null,
      line: `Bring ${m.materialLabel} (or ${cost}g to source it) before the inspiration fades!`,
    };
  }
  const p = personalityOf({ id: m.artisanId, name: m.artisanName });
  const seed = lwSeed(textSeed(m.artisanId), day * 29 + 11);
  const name = `${ARTIFACT_PREFIXES[seed % ARTIFACT_PREFIXES.length]}${ARTIFACT_NOUNS[(seed >>> 4) % ARTIFACT_NOUNS.length]}`;
  const motif = ENGRAVING_MOTIFS[(seed >>> 7) % ENGRAVING_MOTIFS.length];
  const engraving = `Forged in ${m.kind} inspiration by ${m.artisanName} of House ${p.surname} using ${m.materialLabel}; engraved with ${motif}.`;
  /** @type {CraftedArtifact} */
  const artifact = {
    id: `art:${m.artisanId}:${day}`,
    name,
    creator: m.artisanName,
    townKey: m.townKey,
    day,
    moodKind: m.kind,
    materialLabel: m.materialLabel,
    engraving,
    value: Math.round(900 + (seed % 1400)),
  };
  m.state = 'forged';
  m.artifact = artifact;
  _artifacts.push(artifact);
  if (_artifacts.length > MAX_ARTIFACTS) _artifacts.shift();

  pushThought(m.artisanId, {
    tag: 'forged_artifact',
    label: `completed the legendary artifact ${name}`,
    delta: -95,
    day,
  });
  seedRumor({
    originTown: m.townKey,
    kind: 'artifact',
    text: `${m.artisanName} forged a legendary work called ${name} in a ${m.kind} trance!`,
    day,
  });
  return {
    ok: true,
    goldCost: cost,
    artifact,
    line: `Behold — ${name}! ${engraving}`,
  };
}

/**
 * Expire overdue Strange Moods: denied artisans suffer a melancholic or berserk meltdown.
 * @param {number} day
 * @returns {Array<{ artisanId: string, artisanName: string, outcome: 'berserk'|'withdrawal' }>}
 */
export function tickStrangeMoods(day) {
  const failed = [];
  for (const m of _moods.values()) {
    if (m.state !== 'demanding' || day <= m.deadlineDay) continue;
    m.state = 'failed';
    const outcome = m.kind === 'possessed' ? 'berserk' : 'withdrawal';
    pushThought(m.artisanId, {
      tag: 'mood_failed',
      label: `went mad when denied ${m.materialLabel}`,
      delta: 95,
      day,
    });
    failed.push({ artisanId: m.artisanId, artisanName: m.artisanName, outcome });
  }
  return failed;
}

/** All legendary artifacts forged via Strange Moods (for world chronicle display). */
export function forgedArtifacts() {
  return _artifacts.slice();
}

const STRANGE_MOOD_WEAPON_TEMPLATES = Object.freeze([116, 118, 120, 123, 126, 127]); // Longsword, Claymore, Broadsword, Battleaxe, Warhammer, Mace

/**
 * Mint a real canonical Daggerfall item for a forged Strange Mood artifact (using createWeapon + setItemFields).
 * @param {CraftedArtifact|null|undefined} artifact
 */
export function mintStrangeMoodItem(artifact) {
  if (!artifact?.name) return null;
  const seed = textSeed(String(artifact.id || artifact.name));
  const templateIndex = STRANGE_MOOD_WEAPON_TEMPLATES[seed % STRANGE_MOOD_WEAPON_TEMPLATES.length];
  const matByLabel = /ebony/i.test(artifact.materialLabel)
    ? WEAPON_MATERIALS.Ebony
    : /daedr/i.test(artifact.materialLabel)
      ? WEAPON_MATERIALS.Daedric
      : /mithril/i.test(artifact.materialLabel)
        ? WEAPON_MATERIALS.Mithril
        : /dwarv/i.test(artifact.materialLabel)
          ? WEAPON_MATERIALS.Dwarven
          : WEAPON_MATERIALS.Adamantium;
  const base = /** @type {any} */ (createWeapon(templateIndex, matByLabel, () => ((seed % 997) / 997)));
  const item = /** @type {any} */ (setItemFields(base));
  item.uid = item.uid ?? ((Date.now() * 1000 + (seed % 997)) >>> 0);
  if (!Number.isFinite(item.weightInKg) || item.weightInKg <= 0) {
    item.weightInKg = Number(templateByIndex(item.templateIndex)?.baseWeight) || 2.5;
  }
  item.customName = artifact.name;
  item.shortName = artifact.name;
  item.value = Math.max(Number(item.value) || 0, Math.round(Number(artifact.value) || 900));
  item.isArtifact = true;
  item.strangeMoodId = artifact.id;
  item.engraving = artifact.engraving;
  return item;
}

// =========================================================================
// #5 RUMOR PROPAGATION & INFORMATION ASYMMETRY
// =========================================================================

const DISTORTIONS = Object.freeze([
  [/one /i, 'a dozen '],
  [/a duel/i, 'a bloody ambush'],
  [/forged a legendary work/i, 'struck a dark bargain to forge a cursed relic'],
  [/was slain/i, 'vanished under mysterious circumstances'],
  [/robbed/i, 'ransacked the whole street'],
]);

/**
 * Slightly distort a rumor as it travels from town to town (telephone-game asymmetry).
 * @param {LocalRumor} rumor
 * @param {number} seed
 * @returns {LocalRumor}
 */
export function distortRumor(rumor, seed = 0) {
  let text = rumor.text;
  let distorted = rumor.distorted;
  if (lwSeed(seed, rumor.hops + 13) % 3 === 0) {
    for (const [pat, rep] of DISTORTIONS) {
      if (pat.test(text)) {
        text = text.replace(pat, rep);
        distorted = true;
        break;
      }
    }
    if (!distorted) {
      text = `Word from the road says ${text.charAt(0).toLowerCase()}${text.slice(1)}`;
      distorted = true;
    }
  }
  return {
    ...rumor,
    text,
    hops: rumor.hops + 1,
    distorted,
  };
}

/**
 * Seed a local rumor strictly in its origin town (never teleports globally).
 * @param {{ originTown: string, kind: LocalRumor['kind'], text: string, day?: number }} opts
 * @returns {LocalRumor}
 */
export function seedRumor({ originTown, kind, text, day = 0 }) {
  const town = String(originTown || 'local');
  let list = _townRumors.get(town);
  if (!list) {
    list = [];
    _townRumors.set(town, list);
    if (_townRumors.size > MAX_TOWNS) {
      const oldest = _townRumors.keys().next().value;
      if (oldest != null) _townRumors.delete(oldest);
    }
  }
  const id = `r:${town}:${day}:${lwSeed(textSeed(text), day)}`;
  const existing = list.find((r) => r.text === text);
  if (existing) return existing;
  /** @type {LocalRumor} */
  const rumor = { id, originTown: town, kind, text, day, hops: 0, distorted: false };
  list.unshift(rumor);
  if (list.length > MAX_RUMORS_PER_TOWN) list.pop();
  return rumor;
}

/**
 * A road party or caravan departing `fromTownKey` picks up the latest local rumors.
 * @param {string} partyId
 * @param {string} fromTownKey
 * @param {number} [maxCarry]
 * @returns {number} count of rumors picked up
 */
export function carryRumorByParty(partyId, fromTownKey, maxCarry = 3) {
  const list = _townRumors.get(String(fromTownKey));
  if (!list?.length) return 0;
  const bag = list.slice(0, maxCarry).map((r) => ({ ...r }));
  _partyMailbag.set(String(partyId), bag);
  return bag.length;
}

/**
 * Deliver rumors carried by a road party/caravan upon arriving at `toTownKey`.
 * Applies hop counter and optional distortion; returns newly learned rumors.
 * @param {string} partyId
 * @param {string} toTownKey
 * @param {number} [day]
 * @returns {LocalRumor[]}
 */
export function deliverRumorsToTown(partyId, toTownKey, day = 0) {
  const bag = _partyMailbag.get(String(partyId));
  if (!bag?.length) return [];
  _partyMailbag.delete(String(partyId));
  const dest = String(toTownKey);
  let list = _townRumors.get(dest);
  if (!list) {
    list = [];
    _townRumors.set(dest, list);
  }
  const delivered = [];
  for (let i = 0; i < bag.length; i++) {
    const r = bag[i];
    if (r.originTown === dest) continue;
    if (list.some((x) => x.id === r.id)) continue;
    const carried = distortRumor(r, lwSeed(textSeed(partyId), day + i));
    list.unshift(carried);
    if (list.length > MAX_RUMORS_PER_TOWN) list.pop();
    delivered.push(carried);
  }
  return delivered;
}

/** Return rumors currently known in `townKey` (strictly local — empty if news hasn't arrived). */
export function rumorsKnownInTown(/** @type {string} */ townKey) {
  return (_townRumors.get(String(townKey)) ?? []).slice();
}

/**
 * Sync rumor carrying and delivery as living-world road trips leave and arrive.
 * Pure over the passed `phaseMap` so both `livingRoads.js` and headless tests can drive it.
 * @param {Array<{ id: string, from?: { px: number, py: number }, to?: { px: number, py: number } }>} trips
 * @param {(trip: any) => { phase?: string } | null} atOf
 * @param {number} day
 * @param {Map<string, string>} phaseMap
 * @returns {{ carried: number, delivered: number }}
 */
export function syncTripRumors(trips, atOf, day, phaseMap) {
  let carried = 0;
  let delivered = 0;
  for (let i = 0; i < trips.length; i++) {
    const trip = trips[i];
    if (!trip?.id || !trip.from || !trip.to) continue;
    const at = atOf(trip);
    const phase = String(at?.phase ?? '');
    if (!phase) continue;
    const prev = phaseMap.get(trip.id);
    if (prev === phase) continue;
    phaseMap.set(trip.id, phase);
    const fromKey = `${trip.from.px},${trip.from.py}`;
    const toKey = `${trip.to.px},${trip.to.py}`;
    if (phase === 'out') {
      carried += carryRumorByParty(trip.id, fromKey);
    } else if (phase === 'stay') {
      delivered += deliverRumorsToTown(trip.id, toKey, day).length;
      carried += carryRumorByParty(`${trip.id}:back`, toKey);
    } else if (phase === 'back') {
      if (prev === 'out') delivered += deliverRumorsToTown(trip.id, toKey, day).length;
      carried += carryRumorByParty(`${trip.id}:back`, toKey);
    } else if (phase === 'done') {
      delivered += deliverRumorsToTown(`${trip.id}:back`, fromKey, day).length;
    }
  }
  if (phaseMap.size > 256) {
    const drop = phaseMap.size - 192;
    let n = 0;
    for (const k of phaseMap.keys()) { phaseMap.delete(k); if (++n >= drop) break; }
  }
  return { carried, delivered };
}

/** Snapshot Strange Moods, forged artifacts, and local town rumors for save persistence. */
export function snapshotDfWorldEvents() {
  /** @type {Record<string, LocalRumor[]>} */
  const townRumors = {};
  for (const [k, v] of _townRumors.entries()) townRumors[k] = v.slice(0, MAX_RUMORS_PER_TOWN);
  return {
    v: 1,
    moods: [..._moods.values()],
    artifacts: _artifacts.slice(-MAX_ARTIFACTS),
    townRumors,
  };
}

/** Restore Strange Moods, forged artifacts, and local town rumors from save data. @param {any} data */
export function restoreDfWorldEvents(data) {
  resetDfWorldEvents();
  if (Array.isArray(data?.moods)) {
    for (const m of data.moods.slice(-MAX_STRANGE_MOODS)) {
      if (m?.artisanId) _moods.set(String(m.artisanId), { ...m });
    }
  }
  if (Array.isArray(data?.artifacts)) {
    for (const a of data.artifacts.slice(-MAX_ARTIFACTS)) {
      if (a?.id) _artifacts.push({ ...a });
    }
  }
  if (data?.townRumors && typeof data.townRumors === 'object') {
    for (const [k, list] of Object.entries(data.townRumors).slice(-MAX_TOWNS)) {
      if (Array.isArray(list)) _townRumors.set(k, list.slice(0, MAX_RUMORS_PER_TOWN));
    }
  }
}
