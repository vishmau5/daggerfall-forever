// @ts-check
// STREET GRUDGES & PHYSICAL STATE (Daggerfall Ultimate):
// Persistent per-NPC grudge/fistfight memory (bounded, < 1 KB save footprint) and
// player physical-state evaluation (blood-spattered, muddy, masked/hooded, staggered).

const MAX_GRUDGES = 48;
const MAX_WOUNDS_PER_NPC = 4;
const BLOOD_DURATION_MS = 180_000;
const MUD_DURATION_MS = 150_000;
const BANDAGE_DAYS = 5;

const WOUND_TEMPLATES = Object.freeze([
  { bodyPart: 'cheek', kind: 'scarred cheek', permanent: true, limp: false },
  { bodyPart: 'jaw', kind: 'broken jaw', permanent: false, limp: false },
  { bodyPart: 'leg', kind: 'limping leg', permanent: true, limp: true },
  { bodyPart: 'arm', kind: 'bandaged arm', permanent: false, limp: false },
  { bodyPart: 'eye', kind: 'lost eye', permanent: true, limp: false },
  { bodyPart: 'hand', kind: 'maimed hand', permanent: true, limp: false },
]);

/**
 * @typedef {{
 *   bodyPart: string,
 *   kind: string,
 *   weapon: string,
 *   permanent: boolean,
 *   limp: boolean,
 *   day: number,
 * }} WoundEntry
 *
 * @typedef {{
 *   id: string,
 *   name: string,
 *   kind: 'punched'|'robbed'|'antagonized'|'threatened',
 *   count: number,
 *   lastDay: number,
 *   bandagedUntilDay: number,
 *   wounds?: WoundEntry[],
 * }} GrudgeEntry
 */

/** @type {Map<string, GrudgeEntry>} */
const _grudges = new Map();

let _bloodUntil = 0;
let _mudUntil = 0;
let _lastCleanDay = -1;

/** Reset all runtime grudge and physical-state caches (called on New Game / QuickLoad). */
export function resetStreetGrudges() {
  _grudges.clear();
  _bloodUntil = 0;
  _mudUntil = 0;
  _lastCleanDay = -1;
}

/**
 * Record a grudge against the player for a specific resident.
 * @param {string} id
 * @param {{ name?: string, kind?: 'punched'|'robbed'|'antagonized'|'threatened', day?: number }} [opts]
 * @returns {GrudgeEntry|null}
 */
export function recordGrudge(id, { name = '', kind = 'punched', day = 0 } = {}) {
  const key = String(id ?? '').trim();
  if (!key) return null;
  const prev = _grudges.get(key);
  const count = (prev?.count ?? 0) + 1;
  const bandagedUntilDay = kind === 'punched'
    ? Math.max(prev?.bandagedUntilDay ?? 0, day + BANDAGE_DAYS)
    : (prev?.bandagedUntilDay ?? 0);
  /** @type {GrudgeEntry} */
  const entry = {
    id: key,
    name: name || prev?.name || '',
    kind,
    count,
    lastDay: day,
    bandagedUntilDay,
    wounds: prev?.wounds ? prev.wounds.slice() : [],
  };
  _grudges.delete(key);
  _grudges.set(key, entry);
  if (_grudges.size > MAX_GRUDGES) {
    const oldest = _grudges.keys().next().value;
    if (oldest != null) _grudges.delete(oldest);
  }
  return entry;
}

/**
 * Look up a resident's remembered grudge, or null if none.
 * @param {string} id
 * @returns {GrudgeEntry|null}
 */
export function grudgeOf(id) {
  if (id == null) return null;
  return _grudges.get(String(id)) ?? null;
}

/**
 * Whether a resident is visibly bandaged/bruised from a recent fistfight with the player.
 * @param {string} id
 * @param {number} day
 * @returns {boolean}
 */
export function isGrudgeBandaged(id, day) {
  const g = grudgeOf(id);
  return !!g && g.bandagedUntilDay > day;
}

/**
 * #6 Permanent Scars, Missing Limbs & Persistent Wounds:
 * Record a lasting injury on a surviving NPC along with the weapon that dealt it.
 * @param {string} id
 * @param {{ name?: string, weapon?: string, bodyPart?: string, kind?: string, permanent?: boolean, day?: number }} [opts]
 * @returns {WoundEntry|null}
 */
export function recordWound(id, { name = '', weapon = 'fists', bodyPart = '', kind = '', permanent, day = 0 } = {}) {
  const key = String(id ?? '').trim();
  if (!key) return null;
  const entry = grudgeOf(key) ?? recordGrudge(key, { name, kind: 'punched', day });
  if (!entry) return null;
  if (!Array.isArray(entry.wounds)) entry.wounds = [];

  const idx = (key.length + entry.count + Math.max(0, Math.round(day))) % WOUND_TEMPLATES.length;
  const tpl = WOUND_TEMPLATES.find((w) => bodyPart && w.bodyPart === bodyPart) ?? WOUND_TEMPLATES[idx];
  /** @type {WoundEntry} */
  const wound = {
    bodyPart: bodyPart || tpl.bodyPart,
    kind: kind || tpl.kind,
    weapon: String(weapon || 'fists'),
    permanent: permanent != null ? !!permanent : tpl.permanent,
    limp: (bodyPart || tpl.bodyPart) === 'leg' || tpl.limp,
    day: Math.round(Number(day) || 0),
  };
  if (!entry.wounds.some((w) => w.bodyPart === wound.bodyPart)) {
    entry.wounds.push(wound);
    if (entry.wounds.length > MAX_WOUNDS_PER_NPC) entry.wounds.shift();
  }
  return wound;
}

/** Return all recorded persistent wounds/scars for a resident. */
export function woundsOf(/** @type {string|null|undefined} */ id) {
  const g = id != null ? grudgeOf(String(id)) : null;
  return Array.isArray(g?.wounds) ? g.wounds.slice() : [];
}

/** Walk-speed multiplier for a resident (limping leg reduces walk speed to 0.68x). */
export function walkSpeedMultOf(/** @type {string|null|undefined} */ id) {
  const list = woundsOf(id);
  return list.some((w) => w.limp || w.bodyPart === 'leg') ? 0.68 : 1.0;
}

/** Readable summary of an NPC's scars/wounds and the weapons that caused them. */
export function woundSummaryOf(/** @type {string|null|undefined} */ id) {
  const list = woundsOf(id);
  if (!list.length) return '';
  return list.map((w) => `a ${w.kind} (from your ${w.weapon})`).join(', ');
}

/** Snapshot grudges and persistent wounds for save persistence (bounded plain array). */
export function snapshotStreetGrudges() {
  return {
    v: 2,
    list: [..._grudges.values()],
  };
}

/** Restore grudges and wounds from save data (backward-compatible with v1). @param {any} data */
export function restoreStreetGrudges(data) {
  _grudges.clear();
  const list = Array.isArray(data?.list) ? data.list : [];
  for (const row of list.slice(-MAX_GRUDGES)) {
    if (!row || !row.id) continue;
    const wounds = Array.isArray(row.wounds)
      ? row.wounds.slice(-MAX_WOUNDS_PER_NPC).map((/** @type {any} */ w) => ({
        bodyPart: String(w?.bodyPart ?? 'cheek'),
        kind: String(w?.kind ?? 'scarred cheek'),
        weapon: String(w?.weapon ?? 'fists'),
        permanent: !!w?.permanent,
        limp: !!w?.limp,
        day: Math.round(Number(w?.day) || 0),
      }))
      : [];
    _grudges.set(String(row.id), {
      id: String(row.id),
      name: String(row.name ?? ''),
      kind: row.kind === 'robbed' || row.kind === 'antagonized' || row.kind === 'threatened' ? row.kind : 'punched',
      count: Math.max(1, Math.round(Number(row.count) || 1)),
      lastDay: Math.round(Number(row.lastDay) || 0),
      bandagedUntilDay: Math.round(Number(row.bandagedUntilDay) || 0),
      wounds,
    });
  }
}

/** Mark the player as blood-spattered after melee combat/kills. */
export function markPlayerBloody(nowMs = Date.now()) {
  _bloodUntil = Math.max(_bloodUntil, nowMs + BLOOD_DURATION_MS);
}

/** Mark the player as muddy/rain-soaked outdoors. */
export function markPlayerMuddy(nowMs = Date.now()) {
  _mudUntil = Math.max(_mudUntil, nowMs + MUD_DURATION_MS);
}

/** Wash off blood and mud (water, swimming, bathing, resting). */
export function washPlayer(day = -1) {
  _bloodUntil = 0;
  _mudUntil = 0;
  if (day >= 0) _lastCleanDay = day;
}

/**
 * Evaluate the player's current physical appearance for NPC reactions.
 * @param {{
 *   nowMs?: number,
 *   day?: number,
 *   inWater?: boolean,
 *   weather?: string|null,
 *   health?: number,
 *   maxHealth?: number,
 *   fatigue?: number,
 *   maxFatigue?: number,
 *   headItem?: any,
 * }} [ctx]
 */
export function computePhysicalState(ctx = {}) {
  const nowMs = ctx.nowMs ?? Date.now();
  const day = ctx.day ?? -1;
  if (ctx.inWater) washPlayer(day);
  if (day >= 0 && _lastCleanDay >= 0 && day > _lastCleanDay) {
    _bloodUntil = 0;
    _mudUntil = 0;
  }
  const wx = String(ctx.weather ?? '').toLowerCase();
  if ((wx === 'rain' || wx === 'storm' || wx === 'thunder') && !ctx.inWater) {
    // Rain slowly rinses blood after a bit, but makes boots muddy
    markPlayerMuddy(nowMs);
  }
  const bloody = nowMs < _bloodUntil;
  const muddy = nowMs < _mudUntil;
  const headName = String(ctx.headItem?.longName ?? ctx.headItem?.shortName ?? ctx.headItem?.name ?? '').toLowerCase();
  const masked = !!(ctx.headItem && /helm|hood|mask|cowl|visor|coif/.test(headName));
  const hpRatio = (ctx.maxHealth ?? 0) > 0 ? (ctx.health ?? 0) / /** @type {number} */ (ctx.maxHealth) : 1;
  const fatRatio = (ctx.maxFatigue ?? 0) > 0 ? (ctx.fatigue ?? 0) / /** @type {number} */ (ctx.maxFatigue) : 1;
  const staggered = hpRatio < 0.32 || fatRatio < 0.18;
  return { bloody, muddy, masked, staggered };
}
