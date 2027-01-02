// @ts-check
// DWARF FORTRESS-INSPIRED NPC MIND, PERSONALITY, NEEDS, KIN & INSPECT SHEET (Daggerfall Ultimate):
// 1. Thoughts, Moods & Stress Spiral (rolling 8-thought ring buffer + -100..100 stress + breakdowns)
// 2. Deterministic Personality Facets, Values & Preferences (zero-save-cost seeded hashes)
// 3. Unmet Needs & Emergent Daily Goal Overrides (lightweight m.want nudges)
// 7. Family Trees, Kin Web & Blood Feuds (grieving relatives & hired avengers)
// 8. Inspectable "Thoughts & Preferences" Narrative Sheet

import { lwSeed, textSeed } from './seed.js';
import { grudgeOf, isGrudgeBandaged, woundsOf, woundSummaryOf } from './streetGrudges.js';
import { surnameOf } from '../npcAutonomy/npcFamilies.js';

const MAX_THOUGHTS = 8;
const MAX_MEMORIES = 6;
const MAX_RELATIONS = 8;
export const MEMORY_TTL_DAYS = 365 * 5; // 5 in-game years
const MAX_MINDS = 96;
const MAX_FEUDS = 32;

const MILESTONE_TAGS = Object.freeze(new Set([
  'married', 'child_born', 'grieved_kin', 'forged_artifact', 'migrated',
  'robbed', 'jailed_shame', 'tantrum_brawl', 'became_lover', 'became_rival', 'deep_grudge',
]));

const DRINKS = Object.freeze(['spiced ale', 'flin', 'shein wine', 'honey mead', 'nordic cider', 'bitter stout']);
const WEAPONS = Object.freeze(['steel hammers', 'longswords', 'daggers', 'war axes', 'ash bows', 'silver maces']);
const METALS = Object.freeze(['steel', 'silver', 'mithril', 'dwarven bronze', 'ebony', 'iron']);
const CREATURES = Object.freeze(['wolves', 'hawks', 'horses', 'ravens', 'stags', 'hounds']);
const WEATHERS = Object.freeze(['rainy mornings', 'crisp snow', 'clear sunshine', 'autumn fog', 'summer storms']);
const DEITIES = Object.freeze(['Akatosh', 'Mara', 'Stendarr', 'Zenithar', 'Kynareth', 'Dibella', 'Arkay', 'Julianos']);
const DISLIKES = Object.freeze(['elves', 'bandits', 'tax collectors', 'necromancers', 'rats', 'thunderstorms', 'drunkards', 'daedra']);
const JOBS = Object.freeze(['blacksmith', 'merchant', 'carpenter', 'herbalist', 'baker', 'weaver', 'mason', 'tanner', 'alchemist', 'scribe', 'guard']);
const SURNAMES = Object.freeze(['Ashford', 'Blackwood', 'Briar', 'Crowe', 'Dunmore', 'Fairfax', 'Gale', 'Hawthorne', 'Ironhand', 'Kestrel', 'Mercer', 'Oakhart', 'Redmayne', 'Stone', 'Thorne', 'Vane', 'Weyland', 'Yarrow']);

/**
 * @typedef {{
 *   bravery: number,
 *   greed: number,
 *   empathy: number,
 *   wrath: number,
 *   piety: number,
 *   curiosity: number,
 *   favDrink: string,
 *   favWeapon: string,
 *   favMetal: string,
 *   favCreature: string,
 *   favWeather: string,
 *   favDeity: string,
 *   dislikes: string,
 *   surname: string,
 *   job: string,
 * }} NpcPersonality
 *
 * @typedef {{ tag: string, label: string, delta: number, day: number }} NpcThought
 *
 * @typedef {{ tag: string, label: string, day: number, tone: 'good'|'bad' }} NpcMemory
 *
 * @typedef {{ otherId: string, otherName: string, affinity: number, kind: 'lover'|'friend'|'acquaintance'|'rival'|'grudge', lastDay: number }} NpcRelation
 *
 * @typedef {'none'|'tantrum'|'withdrawal'|'catatonic'|'berserk'|'catharsis'} BreakdownKind
 *
 * @typedef {{
 *   id: string,
 *   stress: number,
 *   thoughts: NpcThought[],
 *   memories: NpcMemory[],
 *   relations: NpcRelation[],
 *   breakdown: BreakdownKind,
 *   lastDay: number,
 *   lastDecayDay: number,
 * }} NpcMindState
 *
 * @typedef {{
 *   victimId: string,
 *   victimName: string,
 *   family: string,
 *   kind: 'slain'|'robbed'|'maimed',
 *   day: number,
 *   avengerDueDay: number,
 *   avengerName: string,
 *   avengerRole: 'spouse'|'sibling'|'guildmate'|'mercenary',
 *   spawned?: boolean,
 *   resolved: boolean,
 * }} BloodFeud
 */

/** @type {Map<string, NpcMindState>} */
const _minds = new Map();
/** @type {Map<string, BloodFeud>} */
const _feuds = new Map();

/** Reset all dynamic mind and blood-feud state (called on New Game / QuickLoad). */
export function resetDfMinds() {
  _minds.clear();
  _feuds.clear();
}

const seedPick = (/** @type {number} */ base, /** @type {number} */ salt, /** @type {readonly string[]} */ arr) =>
  arr[lwSeed(base, salt) % arr.length];

const seedFacet = (/** @type {number} */ base, /** @type {number} */ salt) =>
  lwSeed(base, salt) % 101;

function realSurnameOf(/** @type {any} */ resOrId) {
  const rawName = typeof resOrId === 'object' ? String(resOrId?.name ?? '').trim() : '';
  const parts = rawName.split(/\s+/).filter(Boolean);
  if (parts.length < 2) return null;
  const candidate = surnameOf(rawName);
  return /^[A-Za-z][A-Za-z'-]{1,}$/.test(candidate) ? candidate : null;
}

/**
 * #2 Deterministic Personality Facets, Values & Preferences (zero save cost).
 * @param {{ id?: string, name?: string, guard?: boolean, job?: string }|string} resOrId
 * @returns {NpcPersonality}
 */
export function personalityOf(resOrId) {
  const id = typeof resOrId === 'string' ? resOrId : String(resOrId?.id ?? resOrId?.name ?? 'anon');
  const base = textSeed(id);
  const guard = typeof resOrId === 'object' && !!resOrId?.guard;
  const rawJob = typeof resOrId === 'object' && resOrId?.job ? String(resOrId.job) : '';
  const explicitSurname = realSurnameOf(resOrId);
  return {
    bravery: guard ? Math.max(55, seedFacet(base, 0x11a1)) : seedFacet(base, 0x11a1),
    greed: seedFacet(base, 0x22b2),
    empathy: seedFacet(base, 0x33c3),
    wrath: seedFacet(base, 0x44d4),
    piety: seedFacet(base, 0x55e5),
    curiosity: seedFacet(base, 0x66f6),
    favDrink: seedPick(base, 0x7707, DRINKS),
    favWeapon: seedPick(base, 0x8818, WEAPONS),
    favMetal: seedPick(base, 0x9929, METALS),
    favCreature: seedPick(base, 0xaa3a, CREATURES),
    favWeather: seedPick(base, 0xbb4b, WEATHERS),
    favDeity: seedPick(base, 0xcc5c, DEITIES),
    dislikes: seedPick(base, 0xdd6d, DISLIKES),
    surname: explicitSurname ?? seedPick(base, 0xee7e, SURNAMES),
    job: rawJob || (guard ? 'watchman' : seedPick(base, 0xff8f, JOBS)),
  };
}

/**
 * Readable trait adjectives for a personality (e.g., "cautious, pious").
 * @param {NpcPersonality} p
 * @returns {string}
 */
export function describePersonality(p) {
  const traits = [];
  if (p.bravery >= 72) traits.push('bold');
  else if (p.bravery <= 28) traits.push('cautious');
  if (p.wrath >= 72) traits.push('hot-tempered');
  else if (p.empathy >= 72) traits.push('compassionate');
  if (p.piety >= 72) traits.push('pious');
  if (p.greed >= 72) traits.push('avaricious');
  if (p.curiosity >= 75 && traits.length < 3) traits.push('inquisitive');
  if (!traits.length) traits.push('level-headed');
  return traits.slice(0, 3).join(', ');
}

/**
 * Compare two NPCs' values and preferences to determine street clash vs. friendship.
 * Tuned so roughly ~20% of random pairs clash and ~30% bond (balanced social graph).
 * @param {any} resA
 * @param {any} resB
 */
export function compatibilityOf(resA, resB) {
  const a = personalityOf(resA);
  const b = personalityOf(resB);
  let score = 0;
  let topic = '';
  if (a.favDrink === b.favDrink) { score += 18; topic = a.favDrink; }
  if (a.favDeity === b.favDeity) { score += 18; topic = topic || a.favDeity; }
  if (a.favWeapon === b.favWeapon || a.favMetal === b.favMetal) { score += 12; topic = topic || a.favMetal; }
  if (a.favWeather === b.favWeather) { score += 10; topic = topic || a.favWeather; }
  if (Math.abs(a.empathy - b.empathy) <= 22) score += 10;
  if (Math.abs(a.piety - b.piety) <= 22) score += 8;
  if (a.empathy >= 60 && b.empathy >= 60) score += 10;

  if (a.wrath + b.wrath >= 135) score -= 22;
  else if (a.wrath + b.wrath >= 115) score -= 12;
  if (Math.abs(a.empathy - b.empathy) >= 48) score -= 16;
  if (Math.abs(a.piety - b.piety) >= 52) score -= 14;
  if (Math.abs(a.greed - b.greed) >= 55) score -= 10;

  return {
    score,
    clash: score <= -14,
    bond: score >= 18,
    topic: topic || a.favDrink,
  };
}

/**
 * Shop price discount multiplier from matching mood/personality/regard (-0.12 to +0.15).
 * @param {any} res
 * @param {number} [regard]
 */
export function personalityPriceMod(res, regard = 0) {
  const p = personalityOf(res);
  const mind = mindOf(res?.id);
  let mod = 1.0;
  if (mind?.breakdown === 'catharsis') mod -= 0.12;
  if (p.greed >= 75) mod += 0.08;
  if (p.empathy >= 75 && regard >= 15) mod -= 0.06;
  return Math.max(0.8, Math.min(1.25, mod));
}

function getOrCreateMind(/** @type {string} */ id, /** @type {number} */ day) {
  const key = String(id ?? '').trim();
  if (!key) return null;
  let m = _minds.get(key);
  if (!m) {
    m = { id: key, stress: 0, thoughts: [], memories: [], relations: [], breakdown: 'none', lastDay: day, lastDecayDay: day };
    _minds.set(key, m);
    if (_minds.size > MAX_MINDS) {
      const oldest = _minds.keys().next().value;
      if (oldest != null) _minds.delete(oldest);
    }
  }
  return m;
}

/**
 * Evaluate stress breakdown state from stress score + personality facets.
 * @param {number} stress
 * @param {NpcPersonality} p
 * @returns {BreakdownKind}
 */
export function evalBreakdown(stress, p) {
  if (stress <= -60) return 'catharsis';
  if (stress < 75) return 'none';
  if (stress >= 92 && p.wrath >= 55) return 'berserk';
  if (p.wrath >= 62) return 'tantrum';
  if (p.bravery <= 38) return 'catatonic';
  return 'withdrawal';
}

/**
 * #1 Push a thought into an NPC's rolling buffer and update their stress/breakdown.
 * @param {any} resOrId
 * @param {{ tag: string, label: string, delta: number, day?: number }} thought
 * @returns {NpcMindState|null}
 */
export function pushThought(resOrId, { tag, label, delta, day = 0 }) {
  const id = typeof resOrId === 'string' ? resOrId : String(resOrId?.id ?? '');
  const m = getOrCreateMind(id, day);
  if (!m) return null;
  const p = personalityOf(resOrId);

  // Personality facet scaling on emotional impact
  let scaled = Number(delta) || 0;
  if (tag === 'soaked_rain' && p.favWeather === 'rainy mornings') {
    scaled = -8;
    label = 'enjoyed the cool rain';
    tag = 'loved_rain';
  } else if (tag === 'insulted' && p.wrath >= 65) {
    scaled = Math.round(scaled * 1.45);
  } else if (tag === 'witnessed_death' && p.bravery <= 35) {
    scaled = Math.round(scaled * 1.4);
  } else if ((tag === 'prayed' || tag === 'desecrated') && p.piety >= 65) {
    scaled = Math.round(scaled * 1.35);
  } else if (tag === 'robbed' && p.greed >= 65) {
    scaled = Math.round(scaled * 1.4);
  }

  // Limit repeated weather and war stress thoughts so ambient conditions never cause endless stress spirals
  if (tag === 'soaked_rain' || tag === 'loved_rain' || tag === 'war_fear') {
    const cooldownDays = tag === 'war_fear' ? 2 : 1;
    const recentAmbient = m.thoughts.find((t) => t.tag === tag && Math.abs(day - t.day) < cooldownDays);
    if (recentAmbient) return m;
    const ambientCount = m.thoughts.filter((t) => (t.tag === 'soaked_rain' || t.tag === 'war_fear') && t.delta > 0).length;
    if (scaled > 0 && ambientCount >= 2) return m;
  }

  // Deduplicate immediate identical tag on the same day to prevent spam
  const last = m.thoughts[m.thoughts.length - 1];
  if (last && last.tag === tag && last.day === day) {
    m.stress = Math.max(-100, Math.min(100, m.stress + Math.round(scaled * 0.35)));
    m.breakdown = evalBreakdown(m.stress, p);
    return m;
  }

  m.thoughts.push({ tag, label, delta: scaled, day });
  if (m.thoughts.length > MAX_THOUGHTS) m.thoughts.shift();
  if (MILESTONE_TAGS.has(tag)) {
    const tone = scaled <= 0 ? 'good' : 'bad';
    if (!m.memories.some((mem) => mem.tag === tag && mem.label === label && Math.abs(day - mem.day) < 30)) {
      m.memories.push({ tag, label, day, tone });
      if (m.memories.length > MAX_MEMORIES) m.memories.shift();
    }
  }
  m.stress = Math.max(-100, Math.min(100, m.stress + scaled));
  m.lastDay = day;
  m.breakdown = evalBreakdown(m.stress, p);
  return m;
}

function relationKindOf(/** @type {number} */ affinity, /** @type {boolean} */ romantic) {
  if (affinity <= -60) return 'grudge';
  if (affinity <= -28) return 'rival';
  if (affinity >= 70 && romantic) return 'lover';
  if (affinity >= 28) return 'friend';
  return 'acquaintance';
}

function upsertRelation(/** @type {NpcMindState} */ m, /** @type {string} */ otherId, /** @type {string} */ otherName, /** @type {number} */ delta, /** @type {number} */ day, /** @type {boolean} */ romantic) {
  let rel = m.relations.find((r) => r.otherId === otherId);
  const prevKind = rel?.kind ?? 'acquaintance';
  if (!rel) {
    if (m.relations.length >= MAX_RELATIONS) {
      // Evict the weakest / oldest acquaintance first
      m.relations.sort((a, b) => Math.abs(a.affinity) - Math.abs(b.affinity) || a.lastDay - b.lastDay);
      m.relations.shift();
    }
    rel = { otherId, otherName: otherName || 'Neighbour', affinity: 0, kind: 'acquaintance', lastDay: day };
    m.relations.push(rel);
  }
  rel.otherName = otherName || rel.otherName;
  rel.affinity = Math.max(-100, Math.min(100, rel.affinity + delta));
  rel.lastDay = day;
  rel.kind = relationKindOf(rel.affinity, romantic);
  return { rel, prevKind };
}

/**
 * Update bounded NPC-to-NPC relationships on a real meeting (street conversation, tavern, etc.).
 * @param {any} resA
 * @param {any} resB
 * @param {number} day
 * @param {{ deltaOverride?: number, romantic?: boolean }} [opts]
 */
export function recordNpcMeeting(resA, resB, day = 0, opts = {}) {
  const idA = String(resA?.id ?? '').trim();
  const idB = String(resB?.id ?? '').trim();
  if (!idA || !idB || idA === idB) return null;
  const mA = getOrCreateMind(idA, day);
  const mB = getOrCreateMind(idB, day);
  if (!mA || !mB) return null;
  const compat = compatibilityOf(resA, resB);
  const delta = Number.isFinite(opts.deltaOverride)
    ? /** @type {number} */ (opts.deltaOverride)
    : compat.bond ? 18 : compat.clash ? -20 : 6;
  const romantic = opts.romantic ?? (compat.bond && (lwSeed(textSeed(idA), textSeed(idB)) % 3 === 0));
  const nameA = String(resA?.name || 'Neighbour');
  const nameB = String(resB?.name || 'Neighbour');
  const aUp = upsertRelation(mA, idB, nameB, delta, day, romantic);
  const bUp = upsertRelation(mB, idA, nameA, delta, day, romantic);

  if (aUp.rel.kind !== aUp.prevKind) {
    if (aUp.rel.kind === 'lover') pushThought(resA, { tag: 'became_lover', label: `fell in love with ${nameB}`, delta: -24, day });
    else if (aUp.rel.kind === 'rival') pushThought(resA, { tag: 'became_rival', label: `made a bitter rival of ${nameB}`, delta: 16, day });
    else if (aUp.rel.kind === 'grudge') pushThought(resA, { tag: 'deep_grudge', label: `swore a lasting grudge against ${nameB}`, delta: 22, day });
  }
  if (bUp.rel.kind !== bUp.prevKind) {
    if (bUp.rel.kind === 'lover') pushThought(resB, { tag: 'became_lover', label: `fell in love with ${nameA}`, delta: -24, day });
    else if (bUp.rel.kind === 'rival') pushThought(resB, { tag: 'became_rival', label: `made a bitter rival of ${nameA}`, delta: 16, day });
    else if (bUp.rel.kind === 'grudge') pushThought(resB, { tag: 'deep_grudge', label: `swore a lasting grudge against ${nameA}`, delta: 22, day });
  }
  return { compat, a: aUp.rel, b: bUp.rel };
}

/** Return an NPC's bounded relationship list (<= 8). */
export function relationsOf(/** @type {string|null|undefined} */ id) {
  const m = mindOf(id);
  return m ? m.relations.slice() : [];
}

/** Return an NPC's long-term milestone memories (kept for years). */
export function memoriesOf(/** @type {string|null|undefined} */ id) {
  const m = mindOf(id);
  return m ? m.memories.slice() : [];
}

/**
 * Look up an NPC's dynamic mind state, or null if untouched.
 * @param {string|null|undefined} id
 * @returns {NpcMindState|null}
 */
export function mindOf(id) {
  if (id == null) return null;
  return _minds.get(String(id)) ?? null;
}

/**
 * Readable mood label from scalar stress (-100..100).
 * @param {number} stress
 * @param {BreakdownKind} [breakdown]
 */
export function moodLabelOf(stress, breakdown = 'none') {
  if (breakdown === 'berserk') return 'Berserk';
  if (breakdown === 'tantrum') return 'Throwing a Tantrum';
  if (breakdown === 'withdrawal') return 'Withdrawn (Depressed)';
  if (breakdown === 'catatonic') return 'Panic-Stricken';
  if (breakdown === 'catharsis') return 'Ecstatic (Catharsis)';
  if (stress >= 55) return 'Stressed';
  if (stress >= 25) return 'Uneasy';
  if (stress <= -35) return 'Cheerful';
  if (stress <= -15) return 'Content';
  return 'Calm';
}

/**
 * Daily decay of stress toward 0 so NPCs can recover over days, even on days they receive new thoughts.
 * @param {number} currentDay
 */
export function tickMindDecay(currentDay) {
  for (const m of _minds.values()) {
    const prevDecay = Number.isFinite(m.lastDecayDay) ? m.lastDecayDay : m.lastDay;
    const dtDays = currentDay - prevDecay;
    if (dtDays <= 0) continue;
    const ease = Math.min(Math.abs(m.stress), dtDays * 5);
    m.stress += m.stress > 0 ? -ease : ease;
    m.lastDecayDay = currentDay;
    if (m.memories.length) {
      m.memories = m.memories.filter((mem) => currentDay - mem.day <= MEMORY_TTL_DAYS);
    }
    m.breakdown = evalBreakdown(m.stress, personalityOf(m.id));
  }
}

/**
 * #3 Needs & Emergent Daily Goals: evaluate whether an NPC has an urgent unmet need
 * that should pull them off their regular schedule via a lightweight `m.want` override.
 * @param {any} res
 * @param {{ hour?: number, day?: number }} [ctx]
 * @returns {{ need: 'grieve'|'drink'|'pray'|'socialize'|'craft'|'admire'|'excitement', urgency: number, targetKind: 'temple'|'tavern'|'market'|'forge'|'square', bark: string }|null}
 */
export function evaluateUnmetNeed(res, ctx = {}) {
  if (!res?.id || res.guard || res.child) return null;
  const p = personalityOf(res);
  const m = mindOf(res.id);
  const hour = ctx.hour ?? 12;
  const day = ctx.day ?? 0;

  // Grieving kin overrides work to visit temple or drink at tavern
  if (m?.thoughts.some((t) => t.tag === 'grieved_kin' && day - t.day <= 4)) {
    const toTemple = p.piety >= 45;
    return {
      need: 'grieve',
      urgency: 95,
      targetKind: toTemple ? 'temple' : 'tavern',
      bark: toTemple
        ? `I cannot work today... I must light a candle at ${p.favDeity}'s altar.`
        : `Pour me ${p.favDrink}. I need to drown this grief.`,
    };
  }
  // High stress drives stressed citizens to tavern or temple
  if (m && m.stress >= 45) {
    if (p.piety >= 60) {
      return {
        need: 'pray',
        urgency: 75,
        targetKind: 'temple',
        bark: `My nerves are frayed — I need a quiet prayer to ${p.favDeity}.`,
      };
    }
    return {
      need: 'drink',
      urgency: 72,
      targetKind: 'tavern',
      bark: `Enough of this day — I am heading for a mug of ${p.favDrink}.`,
    };
  }
  // Deterministic emergent daily urge (low frequency, ~1 in 6 hours for matching facet)
  const slot = lwSeed(textSeed(String(res.id)), day * 31 + Math.floor(hour / 3)) % 12;
  if (slot === 0 && p.piety >= 70 && hour >= 7 && hour <= 19) {
    return { need: 'pray', urgency: 50, targetKind: 'temple', bark: `Time to offer a prayer to ${p.favDeity}.` };
  }
  if (slot === 1 && hour >= 17 && hour <= 23) {
    return { need: 'drink', urgency: 48, targetKind: 'tavern', bark: `A cup of ${p.favDrink} would hit the spot.` };
  }
  if (slot === 2 && p.empathy >= 65 && hour >= 10 && hour <= 18) {
    return { need: 'socialize', urgency: 42, targetKind: 'square', bark: 'Too quiet indoors — I want to hear the town gossip.' };
  }
  if (slot === 3 && p.curiosity >= 70 && hour >= 9 && hour <= 17) {
    return { need: 'admire', urgency: 40, targetKind: 'market', bark: `Wonder if any ${p.favMetal} craftwork arrived at the stalls.` };
  }
  return null;
}

/**
 * #7 Family Trees & Kin Web: uses real families from npcAutonomy/npcFamilies.js (marriages, children, households)
 * and real surnames first, falling back to surname matching only when autonomy family state is absent.
 * @param {any} res
 * @param {Array<any>} [townResidents]
 * @param {any} [townState]
 */
export function kinWebOf(res, townResidents = [], townState = null) {
  const p = personalityOf(res);
  const myId = String(res?.id ?? '');
  const family = [];
  const seenFamily = new Set();
  const guildmates = [];
  let surname = p.surname;

  const pushFamily = (/** @type {string} */ id, /** @type {string} */ name, /** @type {string} */ relation) => {
    if (!id || id === myId || seenFamily.has(id)) return;
    seenFamily.add(id);
    family.push({ id, name: name || 'Relative', relation });
  };

  // 1. Canonical marriages & children from npcAutonomy/npcFamilies.js
  if (townState && typeof townState === 'object') {
    const marriages = Array.isArray(townState.marriages) ? townState.marriages : [];
    const children = Array.isArray(townState.children) ? townState.children : [];
    const myMarriage = marriages.find((/** @type {any} */ m) => m && (String(m.a) === myId || String(m.b) === myId));
    if (myMarriage) {
      if (myMarriage.surname) surname = String(myMarriage.surname);
      const isA = String(myMarriage.a) === myId;
      pushFamily(String(isA ? myMarriage.b : myMarriage.a), String(isA ? myMarriage.bName : myMarriage.aName), 'spouse');
    }
    for (const c of children) {
      if (!c) continue;
      if (String(c.parentA) === myId || String(c.parentB) === myId) {
        pushFamily(String(c.id), String(c.name || 'Child'), 'child');
      } else if (String(c.id) === myId) {
        if (c.surname) surname = String(c.surname);
        const byId = (/** @type {string} */ pid) => townResidents.find((r) => String(r?.id) === pid)?.name || 'Parent';
        if (c.parentA) pushFamily(String(c.parentA), byId(String(c.parentA)), 'parent');
        if (c.parentB) pushFamily(String(c.parentB), byId(String(c.parentB)), 'parent');
        for (const sib of children) {
          if (sib && String(sib.id) !== myId && (sib.parentA === c.parentA || sib.parentB === c.parentB)) {
            pushFamily(String(sib.id), String(sib.name || 'Sibling'), 'sibling');
          }
        }
      }
    }
  }

  // 2. Same household (census home) or matching surname among town residents
  const myRealSurname = realSurnameOf(res);
  const myHome = res?.home != null ? res.home : null;
  for (let i = 0; i < townResidents.length; i++) {
    const o = townResidents[i];
    if (!o || String(o.id) === myId) continue;
    const op = personalityOf(o);
    const oRealSurname = realSurnameOf(o);
    const sameHome = myHome != null && o.home != null && o.home === myHome;
    const sameRealSurname = !!(myRealSurname && oRealSurname && myRealSurname === oRealSurname);
    const sameFallbackSurname = !townState && !myRealSurname && !oRealSurname && op.surname === p.surname;
    if (sameHome || sameRealSurname || sameFallbackSurname) {
      const rel = sameHome ? 'household' : 'sibling';
      pushFamily(String(o.id), String(o.name || 'Relative'), rel);
    } else if (op.job === p.job && guildmates.length < 3) {
      guildmates.push({ id: String(o.id), name: String(o.name || 'Guildmate'), relation: 'guildmate' });
    }
  }
  return { surname, job: p.job, family: family.slice(0, 4), guildmates };
}

/**
 * #7 Record a Blood Feud when the player slays, robs, or maims a townsperson.
 * Pushes grief thoughts onto their kin and schedules a relative or hired mercenary avenger.
 * @param {{ victimId: string, victimName: string, kind: 'slain'|'robbed'|'maimed', day: number, townResidents?: Array<any> }} opts
 * @returns {BloodFeud|null}
 */
export function recordBloodFeud({ victimId, victimName, kind, day, townResidents = [] }) {
  const key = String(victimId ?? '').trim();
  if (!key) return null;
  const p = personalityOf({ id: key, name: victimName });
  const web = kinWebOf({ id: key, name: victimName }, townResidents);

  // Push grief / outrage thoughts onto known kin and guildmates
  for (const rel of web.family) {
    pushThought(rel.id, {
      tag: 'grieved_kin',
      label: kind === 'slain' ? `grieved the death of ${victimName}` : `seethed over the attack on ${victimName}`,
      delta: kind === 'slain' ? 42 : 24,
      day,
    });
  }
  for (const gm of web.guildmates) {
    pushThought(gm.id, {
      tag: 'guild_outrage',
      label: `heard ${victimName} was ${kind}`,
      delta: kind === 'slain' ? 22 : 12,
      day,
    });
  }

  const avengerRel = web.family[0] ?? web.guildmates[0] ?? null;
  const avengerRole = avengerRel ? /** @type {'spouse'|'sibling'|'guildmate'} */ (avengerRel.relation) : 'mercenary';
  const avengerName = avengerRel
    ? avengerRel.name
    : `${seedPick(textSeed(key), day + 9, ['Varek', 'Soren', 'Brynn', 'Kael', 'Maren', 'Torin'])} ${p.surname}`;
  const delay = kind === 'slain' ? 1 : 2;
  /** @type {BloodFeud} */
  const feud = {
    victimId: key,
    victimName: victimName || 'a townsperson',
    family: p.surname,
    kind,
    day,
    avengerDueDay: day + delay,
    avengerName,
    avengerRole,
    resolved: false,
  };
  _feuds.delete(key);
  _feuds.set(key, feud);
  if (_feuds.size > MAX_FEUDS) {
    const oldest = _feuds.keys().next().value;
    if (oldest != null) _feuds.delete(oldest);
  }
  return feud;
}

/** Look up an active blood feud by victim ID or family surname. */
export function feudFor(/** @type {string} */ victimIdOrSurname) {
  const direct = _feuds.get(String(victimIdOrSurname));
  if (direct) return direct;
  for (const f of _feuds.values()) {
    if (!f.resolved && f.family === victimIdOrSurname) return f;
  }
  return null;
}

/** Return unresolved, unspawned blood feuds whose avenger is due on or before `day`. */
export function pendingAvengers(/** @type {number} */ day) {
  const out = [];
  for (const f of _feuds.values()) {
    if (!f.resolved && !f.spawned && day >= f.avengerDueDay) out.push(f);
  }
  return out;
}

/** Mark a blood feud avenger as spawned into a live encounter (still unresolved until the meeting ends). */
export function markAvengerSpawned(/** @type {string} */ victimId) {
  const f = _feuds.get(String(victimId));
  if (!f) return null;
  f.spawned = true;
  return f;
}

/** Mark a blood feud as resolved after the avenger confrontation concludes. */
export function resolveBloodFeud(/** @type {string} */ victimId) {
  const f = _feuds.get(String(victimId));
  if (!f) return null;
  f.spawned = true;
  f.resolved = true;
  return f;
}

/** Mark a blood feud avenger confrontation as spawned/resolved. */
export function claimAvenger(/** @type {string} */ victimId) {
  return resolveBloodFeud(victimId);
}

/**
 * #8 Build the Dwarf Fortress-style Inspectable "Thoughts & Preferences" Sheet for any NPC.
 * @param {any} res
 * @param {{ day?: number, regard?: number, strangeMood?: any, townResidents?: Array<any> }} [ctx]
 */
export function buildNpcInspectSheet(res, ctx = {}) {
  const id = String(res?.id ?? '');
  const name = String(res?.name || 'Townsperson');
  const day = ctx.day ?? 0;
  const p = personalityOf(res);
  const m = mindOf(id);
  const stress = m?.stress ?? 0;
  const breakdown = m?.breakdown ?? 'none';
  const mood = moodLabelOf(stress, breakdown);
  const traits = describePersonality(p);
  const grudge = grudgeOf(id);
  const wounds = woundsOf(id);
  const bandaged = isGrudgeBandaged(id, day);
  const web = kinWebOf(res, ctx.townResidents ?? []);
  const feud = feudFor(id) || feudFor(p.surname);

  const recentThoughts = m?.thoughts.slice(-5).reverse() ?? [];
  const memories = m?.memories.slice().reverse() ?? [];
  const relations = m?.relations.slice().sort((a, b) => Math.abs(b.affinity) - Math.abs(a.affinity)) ?? [];
  const thoughtClause = recentThoughts.length
    ? `Lately they have been ${mood.toLowerCase()} after ${recentThoughts.slice(0, 2).map((t) => t.label).join(' and ')}.`
    : `Lately they have been ${mood.toLowerCase()} and going about their daily routine.`;
  const scarClause = wounds.length ? ` Bears ${woundSummaryOf(id)}.` : '';
  const memClause = memories.length ? ` Still remembers: ${memories[0].label}.` : '';
  const goalText = ctx.goal ? ` Currently inclined to ${String(ctx.goal).replace(/_/g, ' ')}.` : '';
  const whyActing = `${mood} (stress ${stress}): ${recentThoughts[0]?.label ?? memories[0]?.label ?? 'steady routine'}.${goalText}`;

  const narrative = `${name} of House ${p.surname} is a ${traits} ${p.job}. ` +
    `They like ${p.favWeapon}, ${p.favDrink}, and ${p.favWeather}, revere ${p.favDeity}, and dislike ${p.dislikes}. ` +
    `${thoughtClause}${memClause}${scarClause}`;

  return {
    id,
    name,
    surname: p.surname,
    job: p.job,
    traits,
    facets: {
      bravery: p.bravery,
      greed: p.greed,
      empathy: p.empathy,
      wrath: p.wrath,
      piety: p.piety,
      curiosity: p.curiosity,
    },
    preferences: {
      drink: p.favDrink,
      weapon: p.favWeapon,
      metal: p.favMetal,
      creature: p.favCreature,
      weather: p.favWeather,
      deity: p.favDeity,
      dislikes: p.dislikes,
    },
    stress,
    mood,
    breakdown,
    thoughts: recentThoughts,
    memories,
    relations,
    whyActing,
    wounds,
    bandaged,
    grudge,
    regard: ctx.regard ?? 0,
    kin: web,
    feud,
    strangeMood: ctx.strangeMood ?? null,
    narrative,
  };
}

/** Snapshot dynamic minds and blood feuds for save persistence (< 3 KB). */
export function snapshotDfMinds() {
  return {
    v: 1,
    minds: [..._minds.values()],
    feuds: [..._feuds.values()],
  };
}

/** Restore dynamic minds and blood feuds from save data. @param {any} data */
export function restoreDfMinds(data) {
  resetDfMinds();
  const minds = Array.isArray(data?.minds) ? data.minds : [];
  for (const row of minds.slice(-MAX_MINDS)) {
    if (!row?.id) continue;
    const id = String(row.id);
    const stress = Math.max(-100, Math.min(100, Math.round(Number(row.stress) || 0)));
    const thoughts = Array.isArray(row.thoughts)
      ? row.thoughts.slice(-MAX_THOUGHTS).map((/** @type {any} */ t) => ({
        tag: String(t?.tag ?? ''),
        label: String(t?.label ?? ''),
        delta: Math.round(Number(t?.delta) || 0),
        day: Math.round(Number(t?.day) || 0),
      }))
      : [];
    const lastDay = Math.round(Number(row.lastDay) || 0);
    const lastDecayDay = Number.isFinite(Number(row.lastDecayDay)) ? Math.round(Number(row.lastDecayDay)) : lastDay;
    const memories = Array.isArray(row.memories)
      ? row.memories.slice(-MAX_MEMORIES).map((/** @type {any} */ mem) => ({
        tag: String(mem?.tag ?? ''),
        label: String(mem?.label ?? ''),
        day: Math.round(Number(mem?.day) || 0),
        tone: mem?.tone === 'good' ? /** @type {'good'} */ ('good') : /** @type {'bad'} */ ('bad'),
      }))
      : [];
    const relations = Array.isArray(row.relations)
      ? row.relations.slice(-MAX_RELATIONS).map((/** @type {any} */ rel) => ({
        otherId: String(rel?.otherId ?? ''),
        otherName: String(rel?.otherName ?? 'Neighbour'),
        affinity: Math.max(-100, Math.min(100, Math.round(Number(rel?.affinity) || 0))),
        kind: rel?.kind === 'lover' || rel?.kind === 'friend' || rel?.kind === 'rival' || rel?.kind === 'grudge' ? rel.kind : 'acquaintance',
        lastDay: Math.round(Number(rel?.lastDay) || 0),
      }))
      : [];
    _minds.set(id, {
      id,
      stress,
      thoughts,
      memories,
      relations,
      breakdown: evalBreakdown(stress, personalityOf(id)),
      lastDay,
      lastDecayDay,
    });
  }
  const feuds = Array.isArray(data?.feuds) ? data.feuds : [];
  for (const f of feuds.slice(-MAX_FEUDS)) {
    if (!f?.victimId) continue;
    _feuds.set(String(f.victimId), {
      victimId: String(f.victimId),
      victimName: String(f.victimName ?? 'a townsperson'),
      family: String(f.family ?? ''),
      kind: f.kind === 'robbed' || f.kind === 'maimed' ? f.kind : 'slain',
      day: Math.round(Number(f.day) || 0),
      avengerDueDay: Math.round(Number(f.avengerDueDay) || 0),
      avengerName: String(f.avengerName ?? 'Avenger'),
      avengerRole: f.avengerRole === 'spouse' || f.avengerRole === 'sibling' || f.avengerRole === 'guildmate' ? f.avengerRole : 'mercenary',
      resolved: !!f.resolved,
    });
  }
}
