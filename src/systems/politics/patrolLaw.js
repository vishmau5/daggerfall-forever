// @ts-check
// TOWN POLITICS, SOLDIER PATROLS, HIERARCHY, PROGRESSION & GEAR (Daggerfall Ultimate):
// - Patrol places (named town districts + custom street patrol posts)
// - Military Hierarchy (Recruit -> Footman -> Corporal -> Sergeant -> Lieutenant -> General)
// - Generals commanding squads capped strictly at SQUAD_MAX (10) soldiers
// - Level & EXP progression (1..20) driven by enemy kills & mission completions
// - Gifted Weapons, Shields & Armour (including unique/magic/legendary/artifact/ES Relics)
// Pure leaf module — zero DOM or WebGL imports.
//
// Canonical storage on a town record `rec` (townPolitics.js):
//   rec.pp: [{ i, x, z, name? }]              up to PATROL_POSTS_MOST custom patrol posts (location-frame metres)
//   rec.sq: [{ id, gen, m: string[], place }] up to SQUADS_MOST Generals, each commanding up to SQUAD_MAX (10) soldiers
//   rec.wk[id]: { ..., p?, lv?, xp?, kl?, ms?, rk?, eq? }
//     p:  optional individual patrol place for an unassigned town soldier
//     lv: soldier level (1..20, omitted when 1)
//     xp: current XP toward next level (omitted when 0)
//     kl: lifetime enemy kills (omitted when 0)
//     ms: lifetime missions completed (omitted when 0)
//     rk: optional field-promoted hierarchy tier (0..4, omitted when 0)
//     eq: { w?: Item, s?: Item, a?: Item[] } gifted weapon, shield, and armour pieces

export const SQUAD_MAX = 10;
export const SQUADS_MOST = 6;
export const PATROL_POSTS_MOST = 6;

export const PATROL_PLACES = Object.freeze([
  'all',
  'gates',
  'square',
  'market',
  'taverns',
  'streets',
  'docks',
]);
/** @typedef {typeof PATROL_PLACES[number]} PatrolPlaceId */
/** @typedef {{ i: number, x: number, z: number, name?: string }} PatrolPost */
/** @typedef {{ id: number, gen: string, m: string[], place: string, name?: string }} SoldierSquad */

// ---- Military Hierarchy
export const SOLDIER_RANKS = Object.freeze([
  Object.freeze({ id: 'recruit', tier: 0, minLevel: 1, hitBonus: 0, lifeBonus: 0, promoteGold: 0 }),
  Object.freeze({ id: 'footman', tier: 1, minLevel: 3, hitBonus: 0.05, lifeBonus: 0.06, promoteGold: 40 }),
  Object.freeze({ id: 'corporal', tier: 2, minLevel: 6, hitBonus: 0.10, lifeBonus: 0.12, promoteGold: 90 }),
  Object.freeze({ id: 'sergeant', tier: 3, minLevel: 10, hitBonus: 0.16, lifeBonus: 0.20, promoteGold: 180 }),
  Object.freeze({ id: 'lieutenant', tier: 4, minLevel: 15, hitBonus: 0.22, lifeBonus: 0.28, promoteGold: 320 }),
  Object.freeze({ id: 'general', tier: 5, minLevel: 1, hitBonus: 0.30, lifeBonus: 0.35, promoteGold: 0 }),
]);
export const MAX_ENLISTED_TIER = 4; // Lieutenant; tier 5 (General) is appointed squad command

// ---- Level & EXP Progression
export const SOLDIER_LEVEL_MAX = 20;
export const XP_ENEMY_KILL = 35;
export const XP_SQUAD_KILL_ASSIST = 15;
export const XP_MISSION_ERRAND = 50;
export const XP_MISSION_BATTLE = 80;
export const XP_MISSION_QUEST = 100;
export const XP_DAILY_PATROL = 5;

const POST_RE = /^post:(\d+)$/;
const WORKER_ID_RE = /^[\w.~:-]{1,40}$/;
const SHIELD_TEMPLATES = new Set([109, 110, 111, 112]); // Buckler, Round, Kite, Tower Shield
const AMMO_TEMPLATES = new Set([131, 564]); // Arrow, Starflight Infinite Arrow
const MAX_SOLDIER_ARMOR = 7;

/** EXP required to advance from `level` to `level + 1`. Returns 0 at max level. */
export function xpForNextLevel(/** @type {number} */ level) {
  const lv = Math.max(1, Math.min(SOLDIER_LEVEL_MAX, Math.floor(Number(level) || 1)));
  if (lv >= SOLDIER_LEVEL_MAX) return 0;
  return Math.round(60 * lv + 25 * (lv - 1) * (lv - 1));
}

/** Automatic hierarchy tier (0..4) unlocked by soldier level. */
export function autoRankTier(/** @type {number} */ level) {
  const lv = Math.max(1, Math.min(SOLDIER_LEVEL_MAX, Math.floor(Number(level) || 1)));
  let tier = 0;
  for (let i = 0; i <= MAX_ENLISTED_TIER; i++) {
    if (lv >= SOLDIER_RANKS[i].minLevel) tier = i;
  }
  return tier;
}

/** Effective hierarchy rank record for a soldier (tier 5 if leading a squad as General, else max of level rank and field promotion). */
export function soldierRankOf(/** @type {any} */ workerRec, /** @type {boolean} */ isGeneral = false) {
  if (isGeneral) return SOLDIER_RANKS[5];
  const lv = soldierLevelOf(workerRec);
  const promoted = Math.max(0, Math.min(MAX_ENLISTED_TIER, Math.floor(Number(workerRec?.rk) || 0)));
  const tier = Math.max(autoRankTier(lv), promoted);
  return SOLDIER_RANKS[tier] ?? SOLDIER_RANKS[0];
}

/** Soldier level (1..SOLDIER_LEVEL_MAX). */
export function soldierLevelOf(/** @type {any} */ workerRec) {
  return Math.max(1, Math.min(SOLDIER_LEVEL_MAX, Math.floor(Number(workerRec?.lv) || 1)));
}

/** Soldier current XP toward next level. */
export function soldierXpOf(/** @type {any} */ workerRec) {
  return Math.max(0, Math.floor(Number(workerRec?.xp) || 0));
}

/**
 * Award EXP to a soldier worker record in place, processing multi-level-ups and automatic rank advancement.
 * @param {any} workerRec
 * @param {number} amount
 * @param {{ kills?: number, missions?: number, isGeneral?: boolean }} [meta]
 * @returns {{ gained: number, oldLevel: number, newLevel: number, leveledUp: boolean, oldTier: number, newTier: number, promoted: boolean }}
 */
export function grantSoldierXp(workerRec, amount, { kills = 0, missions = 0, isGeneral = false } = {}) {
  const oldLevel = soldierLevelOf(workerRec);
  const oldTier = soldierRankOf(workerRec, isGeneral).tier;
  const gain = Math.max(0, Math.round(Number(amount) || 0));
  if (kills > 0) {
    workerRec.kl = Math.max(0, Math.floor(Number(workerRec.kl) || 0)) + Math.floor(kills);
  }
  if (missions > 0) {
    workerRec.ms = Math.max(0, Math.floor(Number(workerRec.ms) || 0)) + Math.floor(missions);
  }
  let lv = oldLevel;
  let xp = soldierXpOf(workerRec) + gain;
  while (lv < SOLDIER_LEVEL_MAX) {
    const need = xpForNextLevel(lv);
    if (need <= 0 || xp < need) break;
    xp -= need;
    lv += 1;
  }
  if (lv >= SOLDIER_LEVEL_MAX) {
    lv = SOLDIER_LEVEL_MAX;
    xp = 0;
  }
  if (lv > 1) workerRec.lv = lv; else delete workerRec.lv;
  if (xp > 0) workerRec.xp = xp; else delete workerRec.xp;
  const newTier = soldierRankOf(workerRec, isGeneral).tier;
  return {
    gained: gain,
    oldLevel,
    newLevel: lv,
    leveledUp: lv > oldLevel,
    oldTier,
    newTier,
    promoted: newTier > oldTier,
  };
}

/** Combat multipliers contributed by a soldier's Level and Hierarchy Rank. */
export function soldierCombatBonus(/** @type {any} */ workerRec, /** @type {boolean} */ isGeneral = false) {
  const lv = soldierLevelOf(workerRec);
  const rank = soldierRankOf(workerRec, isGeneral);
  const hit = 1 + (lv - 1) * 0.06 + rank.hitBonus;
  const life = 1 + (lv - 1) * 0.08 + rank.lifeBonus;
  return { level: lv, rank, hit, life };
}

// ---- Soldier Equipment (Unique Weapons, Shields & Armour)
/** Whether an item is a shield. */
export function isSoldierShield(/** @type {any} */ item) {
  if (!item || typeof item !== 'object') return false;
  if (item.isQuestItem || item.questUID || item.boundConjured) return false;
  return item.group === 'Armor' && SHIELD_TEMPLATES.has(Number(item.templateIndex));
}

/** Whether an item is an equippable melee/ranged weapon for a town soldier (excluding ammo/quest/bound). */
export function isSoldierWeapon(/** @type {any} */ item) {
  if (!item || typeof item !== 'object') return false;
  if (item.isQuestItem || item.questUID || item.boundConjured) return false;
  if (item.group !== 'Weapons') return false;
  return !AMMO_TEMPLATES.has(Number(item.templateIndex));
}

/** Whether an item is an equippable piece of non-shield armour for a town soldier. */
export function isSoldierArmor(/** @type {any} */ item) {
  if (!item || typeof item !== 'object') return false;
  if (item.isQuestItem || item.questUID || item.boundConjured) return false;
  if (item.group !== 'Armor') return false;
  return !SHIELD_TEMPLATES.has(Number(item.templateIndex));
}

/** True when an item is unique, artifact, ES Relic, enchanted, legendary, or exalted. */
export function isUniqueGear(/** @type {any} */ item) {
  if (!item || typeof item !== 'object') return false;
  return Boolean(
    item.isArtifact ||
    item.esArtifact ||
    item.apotheosisGodWeapon ||
    item.legendary ||
    item.rarity === 'legendary' ||
    item.rarity === 'exalted' ||
    item.rarity === 'rare' ||
    item.rarity === 'magic' ||
    item.enchantments?.length ||
    item.customEnchantments?.length ||
    item.magic,
  );
}

/** Deep-clone an item cleanly for storage on a soldier, stripping stale `equipSlot`. */
export function cloneGearItem(/** @type {any} */ item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  const copy = JSON.parse(JSON.stringify(item));
  delete copy.equipSlot;
  return copy;
}

/** Sanitize a soldier's `eq` loadout read back from a save or co-op peer. */
export function cleanSoldierGear(/** @type {any} */ eq) {
  if (!eq || typeof eq !== 'object' || Array.isArray(eq)) return null;
  /** @type {{ w?: any, s?: any, a?: any[] }} */
  const out = {};
  if (isSoldierWeapon(eq.w)) {
    const w = cloneGearItem(eq.w);
    if (w) out.w = w;
  }
  if (isSoldierShield(eq.s)) {
    const s = cloneGearItem(eq.s);
    if (s) out.s = s;
  }
  if (Array.isArray(eq.a)) {
    const seenSlots = new Set();
    const armor = [];
    for (const piece of eq.a) {
      if (armor.length >= MAX_SOLDIER_ARMOR) break;
      if (!isSoldierArmor(piece)) continue;
      const key = Number(piece.templateIndex);
      if (seenSlots.has(key)) continue;
      seenSlots.add(key);
      const copy = cloneGearItem(piece);
      if (copy) armor.push(copy);
    }
    if (armor.length) out.a = armor;
  }
  return out.w || out.s || out.a?.length ? out : null;
}

/** Collect every item currently equipped on a soldier's `eq` object. */
export function allSoldierGearItems(/** @type {any} */ eq) {
  /** @type {any[]} */
  const out = [];
  if (!eq || typeof eq !== 'object') return out;
  if (eq.w) out.push(eq.w);
  if (eq.s) out.push(eq.s);
  if (Array.isArray(eq.a)) {
    for (const piece of eq.a) {
      if (piece) out.push(piece);
    }
  }
  return out;
}

const RARITY_BONUS = Object.freeze({ magic: 0.08, rare: 0.14, legendary: 0.24, exalted: 0.34 });

/** Combat hit & survivability bonus derived from gifted weapon, shield & armour quality/uniqueness. */
export function gearCombatBonus(/** @type {any} */ eq) {
  let hitAdd = 0;
  let lifeAdd = 0;
  if (!eq || typeof eq !== 'object') return { hit: 1, life: 1 };
  const tierBonus = (/** @type {any} */ item) => {
    if (!item) return 0;
    let b = 0;
    const rawMat = Math.max(0, Number(item.nativeMaterialValue ?? item.material ?? 0));
    const matTier = item.group === 'Armor' ? (rawMat >= 0x0200 ? Math.min(10, rawMat - 0x0200 + 1) : rawMat >= 0x0100 ? 1 : 0) : Math.min(10, rawMat);
    b += Math.min(0.25, matTier * 0.025);
    if (item.isArtifact || item.esArtifact || item.apotheosisGodWeapon) b += 0.32;
    else if (item.rarity && Object.hasOwn(RARITY_BONUS, item.rarity)) b += /** @type {any} */ (RARITY_BONUS)[item.rarity];
    if (item.enchantments?.length || item.customEnchantments?.length) b += 0.1;
    if (item.itemQuality && Number(item.itemQuality) > 0) b += Math.min(0.12, Number(item.itemQuality) * 0.03);
    return b;
  };
  if (eq.w) {
    hitAdd += 0.1 + tierBonus(eq.w);
  }
  if (eq.s) {
    lifeAdd += 0.08 + tierBonus(eq.s) * 0.6;
  }
  if (Array.isArray(eq.a)) {
    for (const piece of eq.a) {
      lifeAdd += 0.05 + tierBonus(piece) * 0.45;
    }
  }
  return {
    hit: Math.round((1 + Math.min(0.95, hitAdd)) * 1000) / 1000,
    life: Math.round((1 + Math.min(1.1, lifeAdd)) * 1000) / 1000,
  };
}

// ---- Patrol Places & Squads (max 10)
/** Parse custom post id from `'post:<n>'`, or null. */
export function postIdOf(/** @type {any} */ place) {
  if (typeof place !== 'string') return null;
  const m = POST_RE.exec(place);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isInteger(n) && n >= 1 ? n : null;
}

/** True when `place` is a built-in patrol zone or a custom patrol post id (`post:<n>`). */
export function isPatrolPlace(/** @type {any} */ place, /** @type {readonly PatrolPost[] | null} */ posts = null) {
  if (typeof place !== 'string') return false;
  if (PATROL_PLACES.includes(/** @type {any} */ (place))) return true;
  const pid = postIdOf(place);
  if (pid == null) return false;
  return posts ? posts.some((p) => p.i === pid) : true;
}

/** Clamp any patrol place string to a valid built-in zone or existing custom post, falling back to `'all'`. */
export function normalizePatrolPlace(/** @type {any} */ place, /** @type {readonly PatrolPost[] | null} */ posts = null) {
  return isPatrolPlace(place, posts) ? String(place) : 'all';
}

/** Sanitize custom patrol posts read back from a save or co-op peer. @returns {PatrolPost[] | null} */
export function cleanPatrolPosts(/** @type {any} */ pp) {
  if (!Array.isArray(pp)) return null;
  const seen = new Set();
  /** @type {PatrolPost[]} */
  const out = [];
  for (const raw of pp) {
    if (out.length >= PATROL_POSTS_MOST) break;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const i = Math.floor(Number(raw.i));
    if (!Number.isInteger(i) || i < 1 || seen.has(i)) continue;
    const x = Number(raw.x);
    const z = Number(raw.z);
    if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
    seen.add(i);
    const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 32) : undefined;
    out.push({ i, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, ...(name ? { name } : {}) });
  }
  return out.length ? out : null;
}

/**
 * Sanitize Generals & Squads read back from a save or co-op peer.
 * Enforces: valid soldier IDs (when `wk` supplied), unique Generals, disjoint squads, and strict `SQUAD_MAX` (10) cap.
 * @param {any} sq
 * @param {Record<string, any> | null} [wk]
 * @param {readonly PatrolPost[] | null} [pp]
 * @returns {SoldierSquad[] | null}
 */
export function cleanSquads(sq, wk = null, pp = null) {
  if (!Array.isArray(sq)) return null;
  const isValidId = (/** @type {any} */ id) =>
    typeof id === 'string' && WORKER_ID_RE.test(id) && id !== '__proto__' && (!wk || wk[id]?.j === 'soldier');
  const seenIds = new Set();
  const generals = new Set();
  /** @type {SoldierSquad[]} */
  const pass1 = [];
  for (const raw of sq) {
    if (pass1.length >= SQUADS_MOST) break;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const id = Math.floor(Number(raw.id));
    if (!Number.isInteger(id) || id < 1 || seenIds.has(id)) continue;
    if (!isValidId(raw.gen) || generals.has(raw.gen)) continue;
    seenIds.add(id);
    generals.add(raw.gen);
    const place = normalizePatrolPlace(raw.place, pp);
    const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 32) : undefined;
    pass1.push({
      id,
      gen: raw.gen,
      m: Array.isArray(raw.m) ? raw.m : [],
      place,
      ...(name ? { name } : {}),
    });
  }
  const takenMembers = new Set(generals);
  /** @type {SoldierSquad[]} */
  const out = [];
  for (const s of pass1) {
    const members = [];
    for (const mid of s.m) {
      if (members.length >= SQUAD_MAX) break;
      if (!isValidId(mid) || takenMembers.has(mid)) continue;
      takenMembers.add(mid);
      members.push(mid);
    }
    out.push({ id: s.id, gen: s.gen, m: members, place: s.place, ...(s.name ? { name: s.name } : {}) });
  }
  return out.length ? out : null;
}

/** Find which squad (if any) a soldier belongs to, and whether they are its General. */
export function squadOfSoldier(/** @type {readonly SoldierSquad[] | null | undefined} */ sq, /** @type {string} */ id) {
  if (!Array.isArray(sq) || !id) return null;
  for (const s of sq) {
    if (s.gen === id) return { squad: s, isGeneral: true };
    if (s.m.includes(id)) return { squad: s, isGeneral: false };
  }
  return null;
}

/** Effective patrol place for a town soldier: squad's patrol place if in a squad, else individual override, else `'all'`. */
export function soldierPatrolPlace(/** @type {any} */ rec, /** @type {string} */ id) {
  const pp = rec?.pp ?? null;
  const hit = squadOfSoldier(rec?.sq, id);
  if (hit) return normalizePatrolPlace(hit.squad.place, pp);
  return normalizePatrolPlace(rec?.wk?.[id]?.p, pp);
}

/** Find a custom patrol post object referenced by `place` (`post:<n>`), or null. */
export function findPatrolPost(/** @type {any} */ rec, /** @type {string} */ place) {
  const pid = postIdOf(place);
  if (pid == null || !Array.isArray(rec?.pp)) return null;
  return rec.pp.find((/** @type {PatrolPost} */ p) => p.i === pid) ?? null;
}

/**
 * Reconcile squads after a soldier leaves or falls.
 * If a General is no longer a soldier: when `promote` is true and the squad has members, promotes the highest-ranking
 * / highest-level member (or caller's `pickNext(members)`); otherwise disbands the squad.
 * @param {any} rec
 * @param {{ promote?: boolean, pickNext?: ((members: string[]) => string | null) | null }} [opts]
 * @returns {{ lostGenerals: string[], promoted: { squadId: number, oldGen: string, newGen: string }[] }}
 */
export function reconcileSquads(rec, { promote = false, pickNext = null } = {}) {
  /** @type {string[]} */
  const lostGenerals = [];
  /** @type {{ squadId: number, oldGen: string, newGen: string }[]} */
  const promoted = [];
  if (!rec || !Array.isArray(rec.sq) || !rec.sq.length) return { lostGenerals, promoted };
  const wk = rec.wk ?? {};
  const isSoldier = (/** @type {string} */ id) => wk[id]?.j === 'soldier';
  /** @type {SoldierSquad[]} */
  const next = [];
  for (const s of rec.sq) {
    const aliveMembers = (s.m ?? []).filter(isSoldier);
    if (isSoldier(s.gen)) {
      next.push({ ...s, m: aliveMembers.slice(0, SQUAD_MAX), place: normalizePatrolPlace(s.place, rec.pp ?? null) });
    } else {
      lostGenerals.push(s.gen);
      if (promote && aliveMembers.length > 0) {
        const chosen = pickNext?.(aliveMembers) ?? [...aliveMembers].sort((a, b) => {
          const ra = soldierRankOf(wk[a], false).tier;
          const rb = soldierRankOf(wk[b], false).tier;
          return rb - ra || soldierLevelOf(wk[b]) - soldierLevelOf(wk[a]);
        })[0];
        const rest = aliveMembers.filter((id) => id !== chosen);
        promoted.push({ squadId: s.id, oldGen: s.gen, newGen: chosen });
        next.push({ ...s, gen: chosen, m: rest.slice(0, SQUAD_MAX), place: normalizePatrolPlace(s.place, rec.pp ?? null) });
      }
    }
  }
  const cleaned = cleanSquads(next, wk, rec.pp ?? null);
  if (cleaned) rec.sq = cleaned; else delete rec.sq;
  return { lostGenerals, promoted };
}

/**
 * Tactical battle edge (0..8) contributed by Generals, subordinate officers, soldier levels, and gifted unique gear.
 * @param {any} rec
 * @param {(id: string) => number} [ableOf] returns soldier's combat ability (~0.6..2.0)
 */
export function squadBattleEdge(rec, ableOf = () => 1) {
  let total = 0;
  const wk = rec?.wk ?? {};
  if (Array.isArray(rec?.sq)) {
    for (const s of rec.sq) {
      const members = Math.min(SQUAD_MAX, Array.isArray(s.m) ? s.m.length : 0);
      const genAble = Math.max(0.5, Number(ableOf(s.gen)) || 1);
      const genLv = soldierLevelOf(wk[s.gen]);
      let officerBonus = 0;
      for (const mid of (s.m ?? []).slice(0, SQUAD_MAX)) {
        const tier = soldierRankOf(wk[mid], false).tier;
        if (tier >= 3) officerBonus += 0.12;
      }
      total += (0.5 + members * 0.18 + (genLv - 1) * 0.04 + officerBonus) * genAble;
    }
  }
  for (const x of Object.values(wk)) {
    if (x?.j !== 'soldier') continue;
    const lv = soldierLevelOf(x);
    if (lv > 1) total += (lv - 1) * 0.03;
    const gb = gearCombatBonus(x.eq);
    if (gb.hit > 1 || gb.life > 1) total += ((gb.hit - 1) + (gb.life - 1)) * 0.4;
  }
  return Math.min(8, Math.round(total * 100) / 100);
}
