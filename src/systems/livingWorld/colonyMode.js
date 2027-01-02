// @ts-check
// SETTLEMENT COLONY MODE (RimWorld & Dwarf Fortress-inspired, Daggerfall Ultimate):
// Unlocks when the player owns/rules a settlement. Manages settlement NPCs with:
//   - Work Priorities (0..4 grid across 8 RimWorld/DF jobs)
//   - 24h Schedule (Dawn/Day/Eve/Night: work / rec / sleep / pray / any)
//   - Draft / Undraft, Zone Restrictions & Meal Rations
//   - Colony Stockpile (Food, Wood, Stone, Ore, Meds, Silver) & Daily Tick
//   - Live Alerts (Break Risk, Strange Mood, Low Food, Wounded, Blood Feud)
//   - Colony Orders & Buildings (Feast, Fortify, Muster Militia, Granary, Clinic, Forge)
//   - Direct integration with dfNpcMind.js (thoughts, stress, mood, traits, scars)

import { lwSeed, textSeed } from './seed.js';
import {
  personalityOf,
  mindOf,
  pushThought,
  moodLabelOf,
  pendingAvengers,
  buildNpcInspectSheet,
} from './dfNpcMind.js';
import { activeStrangeMood, listStrangeMoods, supplyStrangeMood } from './dfWorldEvents.js';
import { woundsOf, walkSpeedMultOf } from './streetGrudges.js';

export const WORK_TYPES = Object.freeze([
  { id: 'guard', label: 'Guard', icon: '⚔' },
  { id: 'farm', label: 'Farm', icon: '🌾' },
  { id: 'mine', label: 'Mine', icon: '⛏' },
  { id: 'wood', label: 'Wood', icon: '🪓' },
  { id: 'smith', label: 'Smith', icon: '⚒' },
  { id: 'heal', label: 'Heal', icon: '✚' },
  { id: 'cook', label: 'Cook', icon: '🍲' },
  { id: 'haul', label: 'Haul', icon: '📦' },
]);

export const SCHEDULE_BLOCKS = Object.freeze(['dawn', 'day', 'eve', 'night']);
export const SCHEDULE_MODES = Object.freeze(/** @type {const} */ (['work', 'rec', 'sleep', 'pray', 'any']));
export const ZONE_MODES = Object.freeze(/** @type {const} */ (['Unrestricted', 'Town Walls', 'Indoor Shelter', 'Barracks']));
export const RATION_MODES = Object.freeze(/** @type {const} */ (['Lavish', 'Fine', 'Simple']));

const FIRST_NAMES = Object.freeze(['Alaric', 'Bram', 'Cedric', 'Daria', 'Elowen', 'Fendrel', 'Gareth', 'Halvor', 'Isolde', 'Joren', 'Kael', 'Lyra', 'Maren', 'Nolan', 'Orla', 'Rowan']);
export const SETTLEMENT_TYPES = Object.freeze(/** @type {const} */ (['town', 'bandit_camp', 'ally_camp']));
const MAX_COLONIES = 16;
const MAX_COLONISTS = 14;

/**
 * @typedef {'town'|'bandit_camp'|'ally_camp'} SettlementType
 * @typedef {'work'|'rec'|'sleep'|'pray'|'any'} ScheduleMode
 * @typedef {'Unrestricted'|'Town Walls'|'Indoor Shelter'|'Barracks'} ZoneMode
 * @typedef {'Lavish'|'Fine'|'Simple'} RationMode
 *
 * @typedef {{
 *   id: string,
 *   name: string,
 *   job: string,
 *   drafted: boolean,
 *   zone: ZoneMode,
 *   ration: RationMode,
 *   work: Record<string, number>,
 *   schedule: { dawn: ScheduleMode, day: ScheduleMode, eve: ScheduleMode, night: ScheduleMode },
 *   currentTask: string,
 * }} ColonistRecord
 *
 * @typedef {{
 *   townKey: string,
 *   townName: string,
 *   type: SettlementType,
 *   region: number,
 *   regionName: string,
 *   hostTownKey: string | null,
 *   lordName: string | null,
 *   hostileToLord: boolean,
 *   stock: { food: number, wood: number, stone: number, ore: number, medicine: number, silver: number },
 *   buildings: { granary: number, clinic: number, forge: number, walls: number },
 *   colonists: ColonistRecord[],
 *   lastDay: number,
 *   log: string[],
 * }} ColonyState
 */

/** @type {Map<string, ColonyState>} */
const _colonies = new Map();

export function resetColonies() {
  _colonies.clear();
}

function defaultWorkFor(/** @type {string} */ job, /** @type {number} */ seed) {
  /** @type {Record<string, number>} */
  const w = { guard: 0, farm: 3, mine: 0, wood: 3, smith: 0, heal: 0, cook: 3, haul: 2 };
  const j = job.toLowerCase();
  if (/guard|watch|raider|cutthroat|lookout|scout/.test(j)) { w.guard = 1; w.haul = 3; w.farm = 0; }
  else if (/smith|armor|weapon/.test(j)) { w.smith = 1; w.mine = 2; }
  else if (/alchem|herb|healer|priest/.test(j)) { w.heal = 1; w.farm = 2; }
  else if (/baker|cook|inn/.test(j)) { w.cook = 1; w.farm = 2; }
  else if (/mason|carpenter|woodsman/.test(j)) { w.wood = 1; w.mine = 2; }
  else if (/merchant|scribe|smuggler|fence|quartermaster/.test(j)) { w.haul = 1; w.cook = 2; }
  else { w.farm = 1; w.wood = 2; }
  if (seed % 4 === 0 && !w.guard) w.guard = 3;
  return w;
}

function makeColonist(/** @type {{ id: string, name?: string, job?: string, guard?: boolean }} */ res) {
  const id = String(res.id);
  const p = personalityOf(res);
  const seed = textSeed(id);
  const name = res.name || `${FIRST_NAMES[seed % FIRST_NAMES.length]} ${p.surname}`;
  const job = res.job || p.job;
  /** @type {ColonistRecord} */
  return {
    id,
    name,
    job,
    drafted: false,
    zone: 'Unrestricted',
    ration: 'Fine',
    work: defaultWorkFor(job, seed),
    schedule: {
      dawn: p.piety >= 70 ? 'pray' : 'work',
      day: 'work',
      eve: 'rec',
      night: 'sleep',
    },
    currentTask: 'Idle',
  };
}

/**
 * Ensure a ColonyState exists for an owned settlement, syncing any live residents in town.
 * @param {{ townKey: string, townName?: string, residents?: Array<any>, day?: number }} opts
 * @returns {ColonyState}
 */
export function ensureColony({ townKey, townName = 'Settlement', residents = [], day = 0 }) {
  const key = String(townKey || 'local');
  let col = _colonies.get(key);
  if (!col) {
    const seed = textSeed(key);
    const seededList = residents.length
      ? residents.slice(0, MAX_COLONISTS).map((r) => makeColonist(r))
      : Array.from({ length: 6 }, (_, i) => {
        const cid = `col:${key}:${i}`;
        const p = personalityOf(cid);
        return makeColonist({ id: cid, name: `${FIRST_NAMES[lwSeed(seed, i + 5) % FIRST_NAMES.length]} ${p.surname}`, job: p.job });
      });
    col = {
      townKey: key,
      townName: townName || 'Settlement',
      type: 'town',
      region: -1,
      regionName: '',
      hostTownKey: null,
      lordName: null,
      hostileToLord: false,
      stock: { food: 65, wood: 50, stone: 35, ore: 20, medicine: 12, silver: 180 },
      buildings: { granary: 0, clinic: 0, forge: 0, walls: 1 },
      colonists: seededList,
      lastDay: day,
      log: [`Colony charter established in ${townName || 'Settlement'}.`],
    };
    _colonies.set(key, col);
    if (_colonies.size > MAX_COLONIES) {
      const oldest = _colonies.keys().next().value;
      if (oldest != null) _colonies.delete(oldest);
    }
  } else {
    if (townName) col.townName = townName;
    // Sync newly seen live residents up to MAX_COLONISTS
    for (let i = 0; i < residents.length && col.colonists.length < MAX_COLONISTS; i++) {
      const r = residents[i];
      if (!r?.id || r.child) continue;
      if (!col.colonists.some((c) => c.id === String(r.id))) {
        col.colonists.push(makeColonist(r));
      }
    }
  }
  updateCurrentTasks(col);
  return col;
}

export function colonyOf(/** @type {string} */ townKey) {
  return _colonies.get(String(townKey)) ?? null;
}

export function listColonies() {
  return [..._colonies.values()];
}

const BANDIT_JOBS = Object.freeze(['raider', 'cutthroat', 'lookout', 'smuggler', 'fence']);
const ALLY_JOBS = Object.freeze(['scout', 'guard', 'woodsman', 'healer', 'quartermaster']);

/**
 * Create a new player-founded settlement camp ('bandit_camp' or 'ally_camp').
 * Founding a Bandit Camp in a lord's land triggers enmity with the lord of that land.
 * @param {{
 *   type: 'bandit_camp'|'ally_camp',
 *   townKey?: string,
 *   townName?: string,
 *   region?: number,
 *   regionName?: string,
 *   hostTownKey?: string|null,
 *   lordName?: string|null,
 *   day?: number,
 *   onBanditHostility?: ((info: { townKey: string, townName: string, region: number, hostTownKey: string|null, lordName: string|null }) => { hostile?: boolean, lordName?: string|null, townKey?: string|null, townName?: string|null } | void)|null,
 * }} opts
 */
export function foundSettlement({
  type,
  townKey,
  townName,
  region = -1,
  regionName = '',
  hostTownKey = null,
  lordName = null,
  day = 0,
  onBanditHostility = null,
}) {
  const kind = type === 'bandit_camp' ? 'bandit_camp' : 'ally_camp';
  let idx = 1;
  let key = townKey ? String(townKey) : `camp:${kind}:${region}:${idx}`;
  while (_colonies.has(key)) {
    idx += 1;
    key = `camp:${kind}:${region}:${idx}`;
  }
  const landLabel = regionName || 'the Wilds';
  const defaultName = kind === 'bandit_camp' ? `Bandit Camp (${landLabel})` : `Ally Camp (${landLabel})`;
  const name = (townName && townName.trim()) ? townName.trim().slice(0, 48) : defaultName;
  const seed = textSeed(key);
  const jobs = kind === 'bandit_camp' ? BANDIT_JOBS : ALLY_JOBS;
  const colonists = jobs.map((job, i) => {
    const cid = `${key}:m${i}`;
    const p = personalityOf(cid);
    return makeColonist({
      id: cid,
      name: `${FIRST_NAMES[lwSeed(seed, i + 11) % FIRST_NAMES.length]} ${p.surname}`,
      job,
    });
  });

  let resolvedHostKey = hostTownKey;
  let resolvedLord = lordName;
  let hostileToLord = false;
  if (kind === 'bandit_camp') {
    const res = onBanditHostility?.({
      townKey: key,
      townName: name,
      region,
      hostTownKey,
      lordName,
    });
    if (res && typeof res === 'object') {
      if (res.townKey !== undefined) resolvedHostKey = res.townKey ?? resolvedHostKey;
      if (res.lordName !== undefined) resolvedLord = res.lordName ?? resolvedLord;
      hostileToLord = !!res.hostile;
    } else if (hostTownKey || lordName) {
      hostileToLord = true;
    }
  }

  /** @type {ColonyState} */
  const col = {
    townKey: key,
    townName: name,
    type: kind,
    region,
    regionName,
    hostTownKey: resolvedHostKey,
    lordName: resolvedLord,
    hostileToLord,
    stock: kind === 'bandit_camp'
      ? { food: 45, wood: 40, stone: 20, ore: 15, medicine: 8, silver: 240 }
      : { food: 60, wood: 55, stone: 25, ore: 15, medicine: 16, silver: 150 },
    buildings: { granary: 0, clinic: 0, forge: 0, walls: 1 },
    colonists,
    lastDay: day,
    log: [
      kind === 'bandit_camp'
        ? (hostileToLord && resolvedLord
            ? `Founded Bandit Camp "${name}" — ${resolvedLord} now considers you an enemy!`
            : `Founded Bandit Camp "${name}" in ${landLabel}.`)
        : `Founded Ally Camp "${name}" in ${landLabel}.`,
    ],
  };
  _colonies.set(key, col);
  if (_colonies.size > MAX_COLONIES) {
    const oldest = _colonies.keys().next().value;
    if (oldest != null) _colonies.delete(oldest);
  }
  updateCurrentTasks(col);
  return col;
}

/** Pick each colonist's active task from draft / breakdown / highest work priority. */
function updateCurrentTasks(/** @type {ColonyState} */ col) {
  for (const c of col.colonists) {
    const m = mindOf(c.id);
    if (m && m.breakdown !== 'none' && m.breakdown !== 'catharsis') {
      c.currentTask = moodLabelOf(m.stress, m.breakdown);
      continue;
    }
    if (activeStrangeMood(c.id)) {
      c.currentTask = 'Strange Mood!';
      continue;
    }
    if (c.drafted) {
      c.currentTask = 'Drafted (Patrol)';
      continue;
    }
    let bestJob = 'Idle';
    let bestPri = 99;
    for (const wt of WORK_TYPES) {
      const pri = c.work[wt.id] ?? 0;
      if (pri > 0 && pri < bestPri) { bestPri = pri; bestJob = wt.label; }
    }
    c.currentTask = bestJob;
  }
}

/** Cycle a colonist's work priority (0 -> 1 -> 2 -> 3 -> 4 -> 0, or set explicit value). */
export function setWorkPriority(/** @type {string} */ townKey, /** @type {string} */ npcId, /** @type {string} */ workId, /** @type {number} */ value = -1) {
  const col = colonyOf(townKey);
  const c = col?.colonists.find((x) => x.id === npcId);
  if (!col || !c) return 0;
  const cur = c.work[workId] ?? 0;
  const next = value >= 0 ? Math.max(0, Math.min(4, Math.round(value))) : (cur >= 4 ? 0 : cur + 1);
  c.work[workId] = next;
  updateCurrentTasks(col);
  return next;
}

/** Cycle or set a colonist's schedule block ('dawn'|'day'|'eve'|'night'). */
export function setScheduleBlock(/** @type {string} */ townKey, /** @type {string} */ npcId, /** @type {'dawn'|'day'|'eve'|'night'} */ block, /** @type {ScheduleMode|null} */ mode = null) {
  const col = colonyOf(townKey);
  const c = col?.colonists.find((x) => x.id === npcId);
  if (!col || !c || !SCHEDULE_BLOCKS.includes(block)) return 'work';
  const cur = c.schedule[block] ?? 'work';
  const idx = SCHEDULE_MODES.indexOf(cur);
  const next = mode ?? SCHEDULE_MODES[(idx + 1) % SCHEDULE_MODES.length];
  c.schedule[block] = next;
  return next;
}

/** Toggle Draft/Undraft for a colonist. */
export function toggleDraft(/** @type {string} */ townKey, /** @type {string} */ npcId) {
  const col = colonyOf(townKey);
  const c = col?.colonists.find((x) => x.id === npcId);
  if (!col || !c) return false;
  c.drafted = !c.drafted;
  updateCurrentTasks(col);
  return c.drafted;
}

/** Cycle or set a colonist's allowed Zone restriction. */
export function setZone(/** @type {string} */ townKey, /** @type {string} */ npcId, /** @type {ZoneMode|null} */ zone = null) {
  const col = colonyOf(townKey);
  const c = col?.colonists.find((x) => x.id === npcId);
  if (!col || !c) return 'Unrestricted';
  const idx = ZONE_MODES.indexOf(c.zone);
  c.zone = zone ?? ZONE_MODES[(idx + 1) % ZONE_MODES.length];
  return c.zone;
}

/** Cycle or set a colonist's meal ration tier. */
export function setRation(/** @type {string} */ townKey, /** @type {string} */ npcId, /** @type {RationMode|null} */ ration = null) {
  const col = colonyOf(townKey);
  const c = col?.colonists.find((x) => x.id === npcId);
  if (!col || !c) return 'Fine';
  const idx = RATION_MODES.indexOf(c.ration);
  c.ration = ration ?? RATION_MODES[(idx + 1) % RATION_MODES.length];
  return c.ration;
}

/**
 * Compute daily projected resource deltas for UI readout and daily tick.
 * @param {ColonyState} col
 */
export function estimateDailyProduction(col) {
  const out = { food: 0, wood: 0, stone: 0, ore: 0, medicine: 0, silver: 0, defense: col.buildings.walls * 12 };
  for (const c of col.colonists) {
    const m = mindOf(c.id);
    if (m && (m.breakdown === 'withdrawal' || m.breakdown === 'catatonic' || m.breakdown === 'berserk')) continue;
    const moodMult = m?.breakdown === 'catharsis' ? 1.4 : (m?.breakdown === 'tantrum' ? 0.35 : 1.0);
    const limpMult = walkSpeedMultOf(c.id);
    const workBlocks = SCHEDULE_BLOCKS.filter((b) => c.schedule[b] === 'work' || c.schedule[b] === 'any').length;
    const eff = (workBlocks / 2) * moodMult * limpMult;

    // Food consumption per colonist
    out.food -= c.ration === 'Lavish' ? 4 : (c.ration === 'Fine' ? 3 : 2);
    if (c.drafted) {
      out.defense += 14;
      continue;
    }
    const priMult = (/** @type {string} */ id) => {
      const v = c.work[id] ?? 0;
      return v === 1 ? 1.0 : v === 2 ? 0.65 : v === 3 ? 0.35 : v === 4 ? 0.15 : 0;
    };
    out.food += Math.round(priMult('farm') * 7 * eff * (1 + col.buildings.granary * 0.25));
    out.food += Math.round(priMult('cook') * 3 * eff);
    out.wood += Math.round(priMult('wood') * 6 * eff);
    out.stone += Math.round(priMult('mine') * 4 * eff);
    out.ore += Math.round(priMult('mine') * 3 * eff);
    out.silver += Math.round((priMult('smith') * 12 * (1 + col.buildings.forge * 0.35) + priMult('haul') * 7) * eff);
    out.medicine += Math.round(priMult('heal') * 2 * eff * (1 + col.buildings.clinic * 0.5));
    out.defense += Math.round(priMult('guard') * 10);
  }
  return out;
}

/**
 * Advance one colony day: apply stockpile deltas, feed DF thoughts (meals/schedule/recreation),
 * and log summary.
 * @param {string} townKey
 * @param {number} day
 */
export function tickColonyDay(townKey, day) {
  const col = colonyOf(townKey);
  if (!col) return null;
  if (Number.isFinite(col.lastDay) && day <= col.lastDay) return col;
  const delta = estimateDailyProduction(col);
  col.stock.food = Math.max(0, col.stock.food + delta.food);
  col.stock.wood = Math.max(0, col.stock.wood + delta.wood);
  col.stock.stone = Math.max(0, col.stock.stone + delta.stone);
  col.stock.ore = Math.max(0, col.stock.ore + delta.ore);
  col.stock.medicine = Math.max(0, col.stock.medicine + delta.medicine);
  col.stock.silver = Math.max(0, col.stock.silver + delta.silver);
  col.lastDay = day;

  for (const c of col.colonists) {
    const workBlocks = SCHEDULE_BLOCKS.filter((b) => c.schedule[b] === 'work').length;
    const recBlocks = SCHEDULE_BLOCKS.filter((b) => c.schedule[b] === 'rec').length;
    const prayBlocks = SCHEDULE_BLOCKS.filter((b) => c.schedule[b] === 'pray').length;
    if (col.stock.food <= 0) {
      pushThought(c.id, { tag: 'starving', label: 'went hungry from empty granaries', delta: 24, day });
    } else if (c.ration === 'Lavish') {
      pushThought(c.id, { tag: 'lavish_meal', label: 'feasted on a lavish settlement meal', delta: -12, day });
    } else if (c.ration === 'Fine') {
      pushThought(c.id, { tag: 'fine_meal', label: 'ate a hearty meal', delta: -5, day });
    }
    if (workBlocks >= 4) {
      pushThought(c.id, { tag: 'overworked', label: 'worked to exhaustion with no rest', delta: 16, day });
    }
    if (recBlocks >= 1) {
      pushThought(c.id, { tag: 'recreation', label: 'unwound at the tavern and square', delta: -8, day });
    }
    if (prayBlocks >= 1) {
      pushThought(c.id, { tag: 'prayed', label: 'found peace in daily prayer', delta: -8, day });
    }
  }
  updateCurrentTasks(col);
  col.log.unshift(`Day ${day}: Food ${delta.food >= 0 ? '+' : ''}${delta.food}, Wood +${delta.wood}, Silver +${delta.silver}.`);
  if (col.log.length > 16) col.log.pop();
  return delta;
}

/**
 * Execute a colony-wide order or construction project.
 * @param {string} townKey
 * @param {'feast'|'muster'|'stand_down'|'harvest'|'build_granary'|'build_clinic'|'build_forge'|'fortify'} order
 * @param {number} [day]
 */
export function issueColonyOrder(townKey, order, day = 0) {
  const col = colonyOf(townKey);
  if (!col) return { ok: false, msg: 'No active colony.' };
  const pushLog = (/** @type {string} */ msg) => {
    col.log.unshift(msg);
    if (col.log.length > 16) col.log.pop();
  };

  if (order === 'feast') {
    if (col.stock.food < 20) return { ok: false, msg: 'Need at least 20 Food to hold a settlement feast.' };
    col.stock.food -= 20;
    for (const c of col.colonists) {
      pushThought(c.id, { tag: 'colony_feast', label: 'revelled at a grand settlement feast', delta: -22, day });
    }
    updateCurrentTasks(col);
    pushLog('Held a grand settlement feast (-20 Food, morale surged!).');
    return { ok: true, msg: 'Grand feast held! Every colonist gained a strong mood boost.' };
  }
  if (order === 'muster') {
    for (const c of col.colonists) c.drafted = true;
    updateCurrentTasks(col);
    pushLog('Mustered all colonists into the settlement militia!');
    return { ok: true, msg: 'All colonists drafted for defense.' };
  }
  if (order === 'stand_down') {
    for (const c of col.colonists) c.drafted = false;
    updateCurrentTasks(col);
    pushLog('Militia stood down; colonists returned to work.');
    return { ok: true, msg: 'Militia stood down.' };
  }
  if (order === 'harvest') {
    for (const c of col.colonists) { c.work.farm = 1; c.work.wood = 2; }
    updateCurrentTasks(col);
    pushLog('Ordered emergency harvest across all fields.');
    return { ok: true, msg: 'All colonists prioritized to Farming (1) & Wood (2).' };
  }
  if (order === 'build_granary') {
    if (col.stock.wood < 25 || col.stock.stone < 15) return { ok: false, msg: 'Need 25 Wood and 15 Stone for a Granary.' };
    col.stock.wood -= 25; col.stock.stone -= 15; col.buildings.granary += 1;
    pushLog(`Built Granary Lv.${col.buildings.granary} (+25% Farm output).`);
    return { ok: true, msg: `Granary Lv.${col.buildings.granary} built (+25% Farm yield).` };
  }
  if (order === 'build_clinic') {
    if (col.stock.wood < 20 || col.stock.silver < 60) return { ok: false, msg: 'Need 20 Wood and 60 Silver for a Clinic.' };
    col.stock.wood -= 20; col.stock.silver -= 60; col.buildings.clinic += 1;
    pushLog(`Built Apothecary Clinic Lv.${col.buildings.clinic} (+50% Medicine).`);
    return { ok: true, msg: `Clinic Lv.${col.buildings.clinic} built (+50% Medicine output).` };
  }
  if (order === 'build_forge') {
    if (col.stock.stone < 20 || col.stock.ore < 15) return { ok: false, msg: 'Need 20 Stone and 15 Ore for a Master Forge.' };
    col.stock.stone -= 20; col.stock.ore -= 15; col.buildings.forge += 1;
    pushLog(`Built Master Forge Lv.${col.buildings.forge} (+35% Smith silver).`);
    return { ok: true, msg: `Master Forge Lv.${col.buildings.forge} built (+35% Smith income).` };
  }
  if (order === 'fortify') {
    if (col.stock.stone < 25 || col.stock.wood < 15) return { ok: false, msg: 'Need 25 Stone and 15 Wood to reinforce walls.' };
    col.stock.stone -= 25; col.stock.wood -= 15; col.buildings.walls += 1;
    pushLog(`Fortified settlement walls to Tier ${col.buildings.walls} (+12 Defense).`);
    return { ok: true, msg: `Walls reinforced to Tier ${col.buildings.walls}.` };
  }
  return { ok: false, msg: 'Unknown order.' };
}

/**
 * RimWorld-style live colony alerts (right-edge pills).
 * @param {ColonyState} col
 * @param {number} [day]
 */
export function colonyAlerts(col, day = 0) {
  /** @type {Array<{ level: 'crit'|'warn'|'info', label: string, npcId?: string }>} */
  const alerts = [];
  if (col.stock.food < 15) alerts.push({ level: 'crit', label: `Low Food (${col.stock.food})` });
  for (const c of col.colonists) {
    const m = mindOf(c.id);
    if (m && m.stress >= 75) {
      alerts.push({ level: 'crit', label: `Break: ${c.name.split(' ')[0]} (${moodLabelOf(m.stress, m.breakdown)})`, npcId: c.id });
    } else if (m && m.stress >= 50) {
      alerts.push({ level: 'warn', label: `Break Risk: ${c.name.split(' ')[0]}`, npcId: c.id });
    }
    if (woundsOf(c.id).length) {
      alerts.push({ level: 'warn', label: `Wounded: ${c.name.split(' ')[0]}`, npcId: c.id });
    }
  }
  for (const sm of listStrangeMoods(col.townKey)) {
    alerts.push({ level: 'info', label: `Strange Mood: ${sm.artisanName} (${sm.materialLabel})`, npcId: sm.artisanId });
  }
  const feuds = pendingAvengers(day);
  if (feuds.length) alerts.push({ level: 'crit', label: `Feud Avenger: ${feuds[0].avengerName}` });
  return alerts.slice(0, 6);
}

/** Build the RimWorld/DF inspector sheet for a selected colonist. */
export function inspectColonist(/** @type {string} */ townKey, /** @type {string} */ npcId, /** @type {number} */ day = 0) {
  const col = colonyOf(townKey);
  const c = col?.colonists.find((x) => x.id === npcId);
  if (!col || !c) return null;
  return buildNpcInspectSheet(c, {
    day,
    strangeMood: activeStrangeMood(c.id),
    townResidents: col.colonists,
  });
}

/** Fulfill an artisan colonist's Strange Mood using colony silver. */
export function supplyColonistMood(/** @type {string} */ townKey, /** @type {string} */ npcId, /** @type {number} */ day = 0) {
  const col = colonyOf(townKey);
  if (!col) return { ok: false, line: 'No active colony.' };
  const res = supplyStrangeMood(npcId, { day, gold: col.stock.silver });
  if (res.ok) {
    col.stock.silver = Math.max(0, col.stock.silver - res.goldCost);
    col.log.unshift(`Artisan forged ${res.artifact?.name}!`);
    updateCurrentTasks(col);
  }
  return res;
}

export function snapshotColonies() {
  return { v: 1, list: [..._colonies.values()] };
}

/** @param {any} data */
export function restoreColonies(data) {
  _colonies.clear();
  const list = Array.isArray(data?.list) ? data.list : [];
  for (const row of list.slice(-MAX_COLONIES)) {
    if (!row?.townKey) continue;
    _colonies.set(String(row.townKey), {
      townKey: String(row.townKey),
      townName: String(row.townName ?? 'Settlement'),
      type: row.type === 'bandit_camp' || row.type === 'ally_camp' ? row.type : 'town',
      region: Number.isFinite(Number(row.region)) ? Math.round(Number(row.region)) : -1,
      regionName: typeof row.regionName === 'string' ? row.regionName : '',
      hostTownKey: typeof row.hostTownKey === 'string' ? row.hostTownKey : null,
      lordName: typeof row.lordName === 'string' ? row.lordName : null,
      hostileToLord: !!row.hostileToLord,
      stock: {
        food: Math.max(0, Math.round(Number(row.stock?.food) || 0)),
        wood: Math.max(0, Math.round(Number(row.stock?.wood) || 0)),
        stone: Math.max(0, Math.round(Number(row.stock?.stone) || 0)),
        ore: Math.max(0, Math.round(Number(row.stock?.ore) || 0)),
        medicine: Math.max(0, Math.round(Number(row.stock?.medicine) || 0)),
        silver: Math.max(0, Math.round(Number(row.stock?.silver) || 0)),
      },
      buildings: {
        granary: Math.max(0, Math.round(Number(row.buildings?.granary) || 0)),
        clinic: Math.max(0, Math.round(Number(row.buildings?.clinic) || 0)),
        forge: Math.max(0, Math.round(Number(row.buildings?.forge) || 0)),
        walls: Math.max(1, Math.round(Number(row.buildings?.walls) || 1)),
      },
      colonists: Array.isArray(row.colonists) ? row.colonists.slice(0, MAX_COLONISTS) : [],
      lastDay: Math.round(Number(row.lastDay) || 0),
      log: Array.isArray(row.log) ? row.log.slice(0, 16) : [],
    });
  }
}
