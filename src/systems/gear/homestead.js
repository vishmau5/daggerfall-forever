// Daggerfall Ultimate - HOMESTEADS (after Skyrim's Hearthfire): buy a piece of wild land, then build a house on it a part at a
// time - a small house, a main hall behind it, a west, a north and an east wing each one of three - and furnish its rooms.
//
// Reached from Build mode's Homestead tab (systems/gear/placeGear.js registerBuildTab) and from the drafting table that
// stands on the land. The work is paid in timber, stone and iron: first the homestead's own pile (cut and quarried on the
// land, or gathered by its steward), then the planks, logs, stone and iron ingots in the pack and the professions' Stores,
// and gold for the rest. The house is one baked model (world/homesteadModel.js), walked into with no loading: it stands in
// the world as placed gear does. Its chests, lanterns and garden plots ARE placed gear, so they store, light and grow by
// that law; its beds sleep and its hearths cook and warm by the camps' (scenes/camps.js, which hosts this).
//
// A CASTLE is a homestead of another plan (planOf): the player's one, on open land of the region they are lord of
// (gear/lordship.js), its keep, walls, towers, barracks and chapel bought from Build mode's Castle tab in the same way.
//
// Kept in natives, saved with the game (registerModSaveData).
import { drawnFlat, showNudity } from '../../characters/nudeFlats.js';
import { registerModSaveData } from '../modSaveData.js';
import { getPref } from '../uiPrefs.js';
import { t } from '../textManager.js';
import { worldMinutes } from '../worldTick.js';
import { totalGoldAmount, deductGold, addGold } from '../court.js';
import { housesRefusedRepText } from '../banking.js';
import { evaluateHousePurchaseReputation } from '../living/reputationConsequences.js';
import { offlineStoreCount, spendOfflineStore } from '../offlineProfessions.js';
import { LOGS, PLANKS, STONES, INGOTS } from '../../net/professionLaw.js';
import { registerCustomModel } from '../../world/customModels.js';
import { registerBuildTab, openBuildTab, addGearAt, gearEntries, moveGear } from './placeGear.js';
import {
  buildCastleModel, castleNeeds, castleFurnished, CASTLE_PARTS, CASTLE_ROOMS, CASTLE_STYLES, CASTLE_LAND, CASTLE_CLEAR_Z, CASTLE_BENCH_AT,
  CASTLE_BEDS, CASTLE_FIRES, CASTLE_GEAR, CASTLE_FOOT_M, THRONE_AT, GUARD_POSTS,
} from '../../world/castleModel.js';
import { lordOf, makeLord, petitionStanding, LORD_NEEDS, taxPerDay, gatherTaxes, regionPays, courtCase, judge, TAX_DAY } from './lordship.js';
import { trs } from '../../world/mat4.js';
import { localAabb, transformedAabb } from '../../render/frustum.js';
import { FlatAnim } from '../../render/flatAnimation.js';
import { GLOBAL_SCALE, RAY_DISTANCE } from '../../player/activate.js';
import {
  buildHomesteadModel, homesteadNeeds, furnishedRooms, HOMESTEAD_ROOMS, HOMESTEAD_WINGS, HOMESTEAD_LAND, HOMESTEAD_STYLES,
  HOMESTEAD_BEDS, HOMESTEAD_FIRES, HOMESTEAD_GEAR, BENCH_AT, GALLERY_Y, FOOT_M,
} from '../../world/homesteadModel.js';
import { isNpcAutonomyOn, AUTONOMY_LIMITS } from '../npcAutonomy/npcAutonomyConfig.js';
import { FAMILY_RECRUIT_GOLD, evaluateEstateResidentPos } from '../npcAutonomy/homesteadFolk.js';
import {
  getEstateState,
  recruitEstateFamily,
  cycleEstateMemberJob,
  collectEstateCraftGold,
  tickEstateAutonomy,
  removeEstateState,
  maxFamiliesForHome,
} from '../npcAutonomy/npcAutonomyStore.js';

export const HOMESTEAD_VENDOR = 'dff-homestead';
export const HOMESTEADS_MAX = 3;
export const LAND_PRICE = 5000;
export const STEWARD_PRICE = 1000;
/** What a part costs, and what a unit of each is bought for. */
export const HOMESTEAD_COST = Object.freeze({
  small: Object.freeze({ timber: 20, stone: 20, iron: 4 }),
  hall: Object.freeze({ timber: 60, stone: 60, iron: 12 }),
  wing: Object.freeze({ timber: 30, stone: 30, iron: 6 }),
  furnish: Object.freeze({ timber: 12, stone: 0, iron: 2 }),
  garden: Object.freeze({ timber: 8, stone: 4, iron: 0 }),
});
export const MATERIAL_GOLD = Object.freeze({ timber: 12, stone: 5, iron: 20 });
export const CASTLE_COST = Object.freeze({
  keep: Object.freeze({ timber: 120, stone: 400, iron: 60 }),
  walls: Object.freeze({ timber: 60, stone: 500, iron: 40 }),
  towers: Object.freeze({ timber: 60, stone: 300, iron: 30 }),
  barracks: Object.freeze({ timber: 80, stone: 120, iron: 24 }),
  chapel: Object.freeze({ timber: 50, stone: 160, iron: 10 }),
  furnish: Object.freeze({ timber: 40, stone: 10, iron: 10 }),
});
const KINDS = Object.freeze(['timber', 'stone', 'iron']);
/** An hour's work on the land, and the steward's day. */
export const WORK_HOUR = Object.freeze({ timber: 6, stone: 8 });
export const STEWARD_DAY = Object.freeze({ timber: 8, stone: 8, iron: 2 });
export const PILE_MAX = 200, CASTLE_PILE_MAX = 600;
/** The professions' goods that count as each. */
const SOURCES = Object.freeze({
  timber: Object.freeze([...LOGS, ...PLANKS]),
  stone: Object.freeze([...STONES]),
  iron: Object.freeze(INGOTS.filter((m) => m.key === 'ingot:iron' || m.key === 'ingot:steel')),
});
const CLAIM_AHEAD = 15, MAX_RISE = 3.6, APART_M = 70, STAND_M = 250, NEAR_M = 48, REACH = 3.2, CLEAR_Z = 11, FLOOR_OVER = 0.25, RETRY_MS = 5000;   // a model that could not be made is asked for again after this
const GEAR_T = Object.freeze({ chest: 5880, lantern: 5881, plot: 5918 });
const MODEL_BASE = 5950000;
const STEWARD_FLAT = Object.freeze([182, 27]), FIRE_FLAT = Object.freeze([210, 1]);
const STEWARD_AT = Object.freeze([-2.2, 0, -5]), CASTLE_STEWARD_AT = Object.freeze([2.8, 0, -20.4]), GUARD_FLAT = Object.freeze([183, 3]);   // the capitals' castles' own guard (world/capitalCastles.js)
const RESIDENT_FLAT_M = Object.freeze([182, 20]), RESIDENT_FLAT_F = Object.freeze([182, 23]);
const _estatePosScratch = [0, 0, 0];

export const homesteadsOn = () => getPref('homesteads') !== false;
export const castlesOn = () => getPref('castles') !== false;

// ── THE WORDS ───────────────────────────────────────────────────────────────────────────────────────────────────────
const NAME = Object.freeze({
  small: () => t('homestead.small', 'Small House'), hall: () => t('homestead.hall', 'Main Hall'), garden: () => t('homestead.garden', 'Garden'),
  bedrooms: () => t('homestead.bedrooms', 'Bedrooms'), tower: () => t('homestead.tower', 'Mage Tower'), greenhouse: () => t('homestead.greenhouse', 'Greenhouse'),
  trophyRoom: () => t('homestead.trophyRoom', 'Trophy Room'), alchemyLab: () => t('homestead.alchemyLab', 'Alchemy Laboratory'), storeroom: () => t('homestead.storeroom', 'Storeroom'),
  library: () => t('homestead.library', 'Library'), armory: () => t('homestead.armory', 'Armory'), kitchen: () => t('homestead.kitchen', 'Kitchen'),
  keep: () => t('castle.keep', 'Keep'), walls: () => t('castle.walls', 'Curtain Walls'), towers: () => t('castle.towers', 'Towers'), barracks: () => t('castle.barracks', 'Barracks'), chapel: () => t('castle.chapel', 'Chapel'),
});
export const partName = (id) => NAME[id]?.() ?? id;
const SAY = Object.freeze({
  tab: () => t('homestead.tab', 'Homestead'),
  claim: (gold) => t('homestead.claim', 'Buy this land ({gold} gold)', { gold }),
  hint: () => t('homestead.hint', 'Face open, fairly level ground away from towns and roads, then buy it.'),
  badLand: () => t('homestead.badLand', 'You cannot build here: the ground is too steep, or too near water, a road or a town.'),
  tooMany: () => t('homestead.tooMany', 'You hold as many homesteads as you may.'),
  poor: (gold) => t('homestead.poor', 'You need {gold} gold.', { gold }),
  claimed: () => t('homestead.claimed', 'This land is yours. Raise your house from the drafting table.'),
  build: (name) => t('homestead.build', 'Build: {name}', { name }),
  furnish: (name) => t('homestead.furnish', 'Furnish: {name}', { name }),
  done: (name) => t('homestead.done', 'Finished: {name}.', { name }),
  mats: (m) => t('homestead.mats', 'Timber {timber}, stone {stone}, iron {iron}', { timber: m.timber, stone: m.stone, iron: m.iron }),
  buyRest: (gold) => t('homestead.buyRest', 'You are short of materials. Press again to buy the rest for {gold} gold.', { gold }),
  cut: () => t('homestead.cut', 'Cut timber (1 hour)'),
  quarry: () => t('homestead.quarry', 'Quarry stone (1 hour)'),
  foes: () => t('homestead.foes', 'Not while enemies are near.'),
  full: () => t('homestead.full', 'The pile can hold no more.'),
  steward: (gold) => t('homestead.steward', 'Hire a steward ({gold} gold)', { gold }),
  hired: () => t('homestead.hired', 'Your steward will gather materials for the homestead every day.'),
  style: () => t('homestead.style', 'Change the look'),
  leave: () => t('homestead.leave', 'Give up this land'),
  leaveSure: () => t('homestead.leaveSure', 'Press again to give up this land and the house on it.'),
  packFirst: () => t('homestead.packFirst', 'First pack up everything you have set down on this land.'),
  left: (gold) => t('homestead.left', 'You give up the land and get {gold} gold back.', { gold }),
  bench: () => t('homestead.bench', 'Drafting Table'),
  bed: () => t('homestead.bed', 'Your Bed'),
  stewardName: () => t('homestead.stewardName', 'Steward'),
});

const LORD = Object.freeze({
  tab: () => t('castle.tab', 'Castle'),
  lord: () => t('castle.lord', 'Lord'), lady: () => t('castle.lady', 'Lady'),
  title: (title, region) => t('castle.title', '{title} of {region}', { title, region }),
  petition: (title, gold) => t('castle.petition', 'Petition the crown for the title {title} ({gold} gold)', { title, gold }),
  needs: (n, has) => t('castle.needs', 'The crown asks for level {level}, legal standing {legal} in this region and standing {noble} with its nobles. Yours: {hasLevel}, {hasLegal}, {hasNoble}.', { level: n.level, legal: n.legal, noble: n.noble, hasLevel: has.level, hasLegal: has.legal, hasNoble: has.noble }),
  refused: () => t('castle.refused', 'The crown refuses your petition.'),
  granted: (title) => t('castle.granted', 'The crown grants your petition. You are now {title}, and may raise a castle in the region.', { title }),
  claim: () => t('castle.claim', 'Raise your castle here'),
  hint: () => t('castle.hint', 'Face a wide, fairly level stretch of open ground away from towns and roads.'),
  wrongRegion: (region) => t('castle.wrongRegion', 'Your castle must stand in the region you rule: {region}.', { region }),
  claimed: () => t('castle.claimed', 'The ground is marked out. Raise your castle from the drafting table.'),
  vault: (gold, day) => t('castle.vault', 'Treasury: {gold} gold. Taxes: {day} gold a day.', { gold, day }),
  withheld: () => t('castle.withheld', 'The region pays you nothing while its law stands against you.'),
  collect: () => t('castle.collect', 'Empty the treasury'),
  collected: (gold) => t('castle.collected', 'You take {gold} gold from the treasury.', { gold }),
  tax: (rate) => t('castle.tax', 'Taxes: {rate}', { rate }),
  rate: (i) => [() => t('castle.light', 'light'), () => t('castle.fair', 'fair'), () => t('castle.heavy', 'heavy')][i](),
  idle: () => t('castle.idle', 'No one waits at your court. Petitioners come once a week.'),
  plea: (i) => [
    () => t('castle.plea.harvest', 'At court: a farmer has lost the harvest and asks for your help.'),
    () => t('castle.plea.debt', 'At court: a widow asks you to pay what her husband owed.'),
    () => t('castle.plea.well', 'At court: the villagers ask you for a new well.'),
  ][i](),
  grant: (gold) => t('castle.grant', 'Grant it ({gold} gold)', { gold }),
  deny: () => t('castle.deny', 'Refuse'),
  thanks: () => t('castle.thanks', 'The people speak well of their ruler.'),
  denied: () => t('castle.denied', 'The petitioner leaves with nothing.'),
  throne: () => t('castle.throne', 'Your Throne'),
  guard: () => t('castle.guard', 'Castle Guard'),
  left: () => t('castle.left', 'You give up the castle. The title remains yours.'),
});
/** The player's own style: Lord or Lady of a region. */
const styleOf = (entity, name) => LORD.title(entity?.gender === 'female' ? LORD.lady() : LORD.lord(), name);

// ── THE RECORDS ─────────────────────────────────────────────────────────────────────────────────────────────────────
/** @type {any[]} { id, n, lf: the Landforms row its height was taken under, yaw, price, style, small, hall, west, north, east, fur: [room], garden, pile: { timber, stone, iron }, steward: minute | null } - a castle: { kind: 'castle', parts: [part], region, tax: 0 | 1 | 2, vault, taxed, week, court, cases } beside them */
let homes = [];
const ROOMS = new Set(['small', 'hall', ...Object.values(HOMESTEAD_WINGS).flat()]);
const isCastle = (h) => h.kind === 'castle';
const whole = (v, hi) => Math.max(0, Math.min(hi, Math.trunc(Number(v) || 0)));
function clean(h) {
  if (!h || !Array.isArray(h.n) || h.n.length !== 3 || !h.n.every(Number.isFinite)) return null;
  const castle = h.kind === 'castle', pileMax = castle ? CASTLE_PILE_MAX : PILE_MAX, minute = (v) => (Number.isFinite(v) ? v : null);
  if (castle && !(Number.isInteger(h.region) && h.region >= 0)) return null;
  const wing = (w) => (HOMESTEAD_WINGS[w].includes(h[w]) ? h[w] : null);
  return {
    id: Math.max(1, Math.trunc(Number(h.id) || 1)), n: [...h.n], ...(typeof h.lf === 'boolean' ? { lf: h.lf } : {}), yaw: (Math.round((Number(h.yaw) || 0) / 90) * 90 + 360) % 360, price: whole(h.price, 1e6),
    style: whole(h.style, HOMESTEAD_STYLES.length - 1), small: h.small === true, hall: h.hall === true, west: wing('west'), north: wing('north'), east: wing('east'),
    fur: Array.isArray(h.fur) ? h.fur.filter((r) => (castle ? r in CASTLE_ROOMS : ROOMS.has(r))) : [], garden: h.garden === true,
    pile: { timber: whole(h.pile?.timber, pileMax), stone: whole(h.pile?.stone, pileMax), iron: whole(h.pile?.iron, pileMax) },
    steward: minute(h.steward),
    ...(castle ? {
      kind: 'castle', region: h.region, parts: CASTLE_PARTS.filter((p) => Array.isArray(h.parts) && h.parts.includes(p)), tax: h.tax === undefined ? 1 : whole(h.tax, TAX_DAY.length - 1),
      vault: whole(h.vault, 1e6), taxed: minute(h.taxed), week: whole(h.week, 6), court: minute(h.court), cases: whole(h.cases, 999),
    } : {}),
  };
}
const _live = new Set();   // the hosts standing the homes (one a world), told when the records are replaced
registerModSaveData(HOMESTEAD_VENDOR, {
  newSaveData: () => ({ v: 1, homes: [] }),
  getSaveData: () => ({ v: 1, homes: homes.map(clean) }),
  restoreSaveData: (data) => {
    for (const host of _live) host.takeDown();
    homes = (Array.isArray(data?.homes) ? data.homes : []).map(clean).filter(Boolean);
    const houses = homes.filter((h) => !isCastle(h)).slice(0, HOMESTEADS_MAX);
    homes = [...houses, ...homes.filter(isCastle).slice(0, 1)];
    armed = null;
  },
});
export const homesteads = () => homes;
/** The player's castle, or null. */
export const castle = () => homes.find(isCastle) ?? null;

// ── THE LAW ─────────────────────────────────────────────────────────────────────────────────────────────────────────
/** What may be done to a homestead now: [{ do: 'build' | 'furnish', part, wing?, cost }], in the order it is offered. */
export function homesteadWork(h) {
  if (isCastle(h)) return castleWork(h);
  const out = [], C = HOMESTEAD_COST;
  if (!h.small) return [{ do: 'build', part: 'small', cost: C.small }];
  if (!h.fur.includes('small')) out.push({ do: 'furnish', part: 'small', cost: C.furnish });
  if (!h.hall) out.push({ do: 'build', part: 'hall', cost: C.hall });
  else {
    if (!h.fur.includes('hall')) out.push({ do: 'furnish', part: 'hall', cost: C.furnish });
    for (const wing of Object.keys(HOMESTEAD_WINGS)) {
      if (!h[wing]) for (const part of HOMESTEAD_WINGS[wing]) out.push({ do: 'build', part, wing, cost: C.wing });
      else if (!h.fur.includes(h[wing])) out.push({ do: 'furnish', part: h[wing], cost: C.furnish });
    }
  }
  if (!h.garden) out.push({ do: 'build', part: 'garden', cost: C.garden });
  return out;
}
function castleWork(h) {
  const out = [], C = CASTLE_COST, has = (p) => h.parts.includes(p);
  if (!has('keep')) return [{ do: 'build', part: 'keep', cost: C.keep }];
  for (const part of CASTLE_PARTS) {
    if (!has(part)) { if (part !== 'towers' || has('walls')) out.push({ do: 'build', part, cost: C[part] }); }
    else if (part in CASTLE_ROOMS && !h.fur.includes(part)) out.push({ do: 'furnish', part, cost: C.furnish });
  }
  return out;
}
const packed = (items, m) => (items ?? []).filter((it) => it?.templateIndex === m.templateIndex).reduce((n, it) => n + (it.stackCount ?? 1), 0);
/** How much of a material the player can put to a homestead: its pile, the pack, the professions' Stores. */
export const materialHeld = (h, entity, kind) => h.pile[kind] + SOURCES[kind].reduce((n, m) => n + packed(entity?.items, m) + offlineStoreCount(m.key), 0);
/** The gold that would buy what a cost still lacks. */
export const goldFor = (h, entity, cost) => KINDS.reduce((g, k) => g + Math.max(0, cost[k] - materialHeld(h, entity, k)) * MATERIAL_GOLD[k], 0);
function takeMaterials(h, entity, cost) {
  for (const k of KINDS) {
    let left = cost[k];
    const own = Math.min(left, h.pile[k]);
    h.pile[k] -= own; left -= own;
    for (const m of SOURCES[k]) {   // the pack
      const items = entity?.items ?? [];
      for (let i = items.length - 1; i >= 0 && left > 0; i--) {
        if (items[i]?.templateIndex !== m.templateIndex) continue;
        const n = items[i].stackCount ?? 1, use = Math.min(n, left);
        if (use === n) items.splice(i, 1); else items[i].stackCount = n - use;
        left -= use;
      }
    }
    for (const m of SOURCES[k]) if (left > 0) left -= spendOfflineStore(m.key, left);
  }
}
/** A steward's days since the last count, laid on the pile. Answers whether any were. */
export function stewardGathers(h, now) {
  if (h.steward == null) return false;
  if (now < h.steward) { h.steward = now; return false; }
  const days = Math.floor((now - h.steward) / 1440);
  if (days < 1) return false;
  h.steward += days * 1440;
  for (const k of KINDS) h.pile[k] = Math.min(planOf(h).pileMax, h.pile[k] + days * STEWARD_DAY[k]);
  return true;
}
/** A point of the house's frame in the world's axes, from its origin. */
export function turned(yaw, x, z) {
  const a = (yaw * Math.PI) / 180, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a));
  return [c * x + s * z, -s * x + c * z];
}
/** The land's own frame of a world offset - turned's inverse. */
export const unturned = (yaw, x, z) => turned(-yaw, x, z);
/** Whether a point of the house's frame is under its roof. */
export function underRoof(h, x, y, z) {
  if (y < -0.5) return false;
  for (const { r, h: top } of planOf(h).rooms(h)) {
    if (x > r[0] && x < r[1] && z > r[2] && z < r[3] && y < top) return true;
  }
  return false;
}
const overFloor = (h, x, z) => planOf(h).floors(h).some((r) => x > r[0] - 0.6 && x < r[1] + 0.6 && z > r[2] - 0.6 && z < r[3] + 0.6);
/** THE TWO PLANS: what the host asks of a house and of a castle. */
const houseRooms = (h, first) => [['small', first], ['hall', h.hall], ['west', h.west], ['north', h.north], ['east', h.east]].filter(([, there]) => there).map(([room]) => HOMESTEAD_ROOMS[room]);
const HOUSE = Object.freeze({
  tab: 'homestead', land: HOMESTEAD_LAND, clearZ: CLEAR_Z, foot: FOOT_M, ahead: CLAIM_AHEAD, rise: MAX_RISE, pileMax: PILE_MAX, styles: HOMESTEAD_STYLES.length,
  bench: BENCH_AT, beds: HOMESTEAD_BEDS, fires: HOMESTEAD_FIRES, gear: HOMESTEAD_GEAR, stewardAt: STEWARD_AT,
  rooms: (h) => houseRooms(h, h.small), floors: (h) => houseRooms(h, true).map((x) => x.r), furnished: furnishedRooms, staffed: (h) => h.hall,
});
const CASTLE = Object.freeze({
  tab: 'castle', land: CASTLE_LAND, clearZ: CASTLE_CLEAR_Z, foot: CASTLE_FOOT_M, ahead: 31, rise: 5.2, pileMax: CASTLE_PILE_MAX, styles: CASTLE_STYLES.length,
  bench: CASTLE_BENCH_AT, beds: CASTLE_BEDS, fires: CASTLE_FIRES, gear: CASTLE_GEAR, stewardAt: CASTLE_STEWARD_AT,
  rooms: (h) => h.parts.filter((p) => p in CASTLE_ROOMS).map((p) => CASTLE_ROOMS[p]), floors: () => [[-20, 20, -26, 16]], furnished: castleFurnished, staffed: (h) => h.parts.includes('keep'),
});
const planOf = (h) => (isCastle(h) ? CASTLE : HOUSE);

// ── THE MODEL ───────────────────────────────────────────────────────────────────────────────────────────────────────
const _ids = new Map();   // a configuration's key -> its model id, this session's
export function homesteadModelId(h) {
  const c = isCastle(h) ? { castle: true, style: h.style, parts: [...h.parts], fur: castleFurnished(h) } : { style: h.style, small: h.small, hall: h.hall, west: h.west, north: h.north, east: h.east, fur: furnishedRooms(h) };
  const key = JSON.stringify(c);
  let id = _ids.get(key);
  if (id == null) {
    id = MODEL_BASE + _ids.size;
    _ids.set(key, id);
    registerCustomModel(id, (ctx) => (c.castle ? buildCastleModel(c, ctx) : buildHomesteadModel(c, ctx)), () => true, { climateFree: true, needs: c.castle ? castleNeeds(c) : homesteadNeeds(c) });
  }
  return id;
}

// ── THE HOST ────────────────────────────────────────────────────────────────────────────────────────────────────────
/**
 * The homesteads stood in a streaming world (scenes/camps.js makes one beside the placed gear). `host` its gear door -
 * { toNatives, fromNatives, collider(), meshes, landOk(x, z, r), landform(), clearTrees(inside), liftPlayer(feet), restInBed() } -
 * `camera()` -> { feet, yaw }, `place()`, `say`, `entity`, `advanceMinutes(n)`, and the renderer's flats.
 */
export function createHomesteadHost({ host, camera, place, say, entity, advanceMinutes = null, renderer = null, getTexture = null, uploadRecordFrame = null }) {
  const stood = new Map();   // home -> { mod, modelId, loading, col, colAt, at, flats: Map, near }
  const pictures = new Map();
  let slowAt = -Infinity;
  const posOf = (h) => { try { const p = host.fromNatives(h.n); return p && p.length >= 3 && Number.isFinite(p[0] + p[1] + p[2]) ? p : null; } catch { return null; } };
  const feetOf = () => camera?.()?.feet ?? null;
  const localOf = (h, at, p) => { const [x, z] = unturned(h.yaw, p[0] - at[0], p[2] - at[2]); return [x, p[1] - at[1], z]; };
  const sceneOf = (h, at, [x, y, z]) => { const [wx, wz] = turned(h.yaw, x, z); return [at[0] + wx, at[1] + y, at[2] + wz]; };

  function dropCollider(h, s) {
    if (!s?.col) return;
    try { s.col.removeBucket?.(`homestead:${h.id}`); } catch { /* the collider went with its scene */ }
    s.col = null; s.colAt = null;
  }
  const dropFlats = (s) => { for (const f of s.flats.values()) if (f.batch) renderer?.destroyBillboardBatch?.(f.batch); s.flats.clear(); };
  function takeDown(only = null) {
    for (const [h, s] of stood) if (!only || h === only) { dropCollider(h, s); dropFlats(s); stood.delete(h); }
  }
  /** Whether what a homestead is built and furnished of has changed since the last frame: its model's id and its flats' list
   *  are worked out then, never every frame. */
  function changed(h, s) {
    const parts = h.parts?.length ?? 0, fur = h.fur?.length ?? 0, nude = showNudity(), w = s.was;
    if (w && w.style === h.style && w.small === h.small && w.hall === h.hall && w.west === h.west && w.north === h.north && w.east === h.east
      && w.steward === (h.steward != null) && w.parts === parts && w.fur === fur && w.nude === nude) return false;
    s.was = { style: h.style, small: h.small, hall: h.hall, west: h.west, north: h.north, east: h.east, steward: h.steward != null, parts, fur, nude };
    return true;
  }
  function load(h, s, nowMs) {
    if (changed(h, s)) { s.wantId = homesteadModelId(h); s.list = flatsOf(h); }
    const id = s.wantId;
    if (s.modelId === id || s.loading === id || (s.failed === id && nowMs < s.retryAt)) return;
    s.loading = id; s.failed = null;
    const fail = () => { s.failed = id; s.retryAt = nowMs + RETRY_MS; };
    Promise.resolve(host.meshes.getGpuMesh(id)).then((gpu) => {
      if (s.loading !== id) return;   // another part was built meanwhile
      s.loading = null;
      const cpu = host.meshes.cpuModels?.get?.(id) ?? null;
      if (!gpu || !cpu?.positions) { fail(); return; }
      s.mod = { gpu, cpu, box: localAabb(cpu.positions) }; s.modelId = id; s.colAt = null;
    }).catch((e) => { if (s.loading === id) { s.loading = null; fail(); } console.warn('[homestead] model', e?.message ?? e); });
  }
  /** The house lent to the collider where it stands now; whoever stands inside its foundation is set on its floor. */
  function syncCollider(h, s, at) {
    const col = host.collider?.();
    if (!col?.addMesh || !s.mod) return;
    const was = s.colAt;
    if (s.col === col && was && Math.abs(was[0] - at[0]) < 5e-4 && Math.abs(was[1] - at[1]) < 5e-4 && Math.abs(was[2] - at[2]) < 5e-4) return;
    dropCollider(h, s);
    col.addMesh(`homestead:${h.id}`, s.mod.cpu.positions, s.mod.cpu.indices, trs(at[0], at[1], at[2], 0, h.yaw, 0));
    s.col = col; s.colAt = [at[0], at[1], at[2]];
    const feet = feetOf();
    if (!feet) return;
    const [x, y, z] = localOf(h, at, feet);
    if (y < -0.05 && y > -planOf(h).foot - 2 && overFloor(h, x, z)) host.liftPlayer?.([feet[0], at[1] + 0.05, feet[2]]);
  }
  function picture([a, r]) {
    const k = `${a}_${r}`;
    if (pictures.has(k)) return pictures.get(k);
    pictures.set(k, null);
    Promise.resolve(getTexture?.(a)).then((tex) => {
      if (!tex) return;
      const count = tex.getFrameCount?.(r) ?? 1;
      for (let i = 0; i < count; i++) uploadRecordFrame?.(a, r, i);
      const size = tex.getSize(r);
      pictures.set(k, { count, size: { w: size.width * GLOBAL_SCALE, h: size.height * GLOBAL_SCALE } });
    }).catch((e) => console.warn('[homestead] picture', e?.message ?? e));
    return null;
  }
  /** The flats a homestead stands: its hearths' flames, its steward, a castle's guards. */
  const flatsOf = (h) => {
    const P = planOf(h);
    return [
      ...P.furnished(h).filter((r) => P.fires[r]).map((r) => ({ key: r, flat: FIRE_FLAT, at: P.fires[r] })),
      ...(h.steward != null && P.staffed(h) ? [{ key: 'steward', flat: drawnFlat(...STEWARD_FLAT), at: P.stewardAt }] : []),
      ...(isCastle(h) && h.fur.includes('barracks') ? GUARD_POSTS.map((at, i) => ({ key: `guard${i}`, flat: drawnFlat(...GUARD_FLAT), at })) : []),
    ];
  };
  function syncFlats(h, s, at, dt) {
    for (const f of s.list ?? []) {
      const pos = sceneOf(h, at, f.at), had = s.flats.get(f.key);
      if (had && Math.hypot(had.pos[0] - pos[0], had.pos[1] - pos[1], had.pos[2] - pos[2]) < 1e-3) { if (had.anim) had.batch.frame = had.anim.tick(dt); continue; }
      const pic = picture(f.flat);
      if (!pic || !renderer?.createBillboardBatch) continue;
      if (had?.batch) renderer.destroyBillboardBatch?.(had.batch);
      const batch = renderer.createBillboardBatch(f.flat[0], f.flat[1], pic.size, [pos]);
      batch.frame = 0;
      s.flats.set(f.key, { batch, pos, size: pic.size, fire: f.flat === FIRE_FLAT, anim: pic.count > 1 ? new FlatAnim(f.flat[0], pic.count, false) : null });
    }
    syncEstateResidents(h, s, at, dt);
  }
  /** Live walking/working settler family residents on the homestead/castle grounds (zero per-frame GC). */
  function syncEstateResidents(h, s, at, dt) {
    const es = isNpcAutonomyOn() ? getEstateState(h.id) : null;
    const members = [];
    if (es?.families?.length) {
      for (const fam of es.families) {
        for (const m of fam.members ?? []) {
          if (!m.child && members.length < AUTONOMY_LIMITS.HOMESTEAD_VISIBLE_RESIDENTS_MAX) {
            members.push({ fam, m });
          }
        }
      }
    }
    // Remove stale resident flats if autonomy toggled off or families changed
    const keepKeys = new Set();
    const minute = worldMinutes();
    for (let i = 0; i < members.length; i++) {
      const { fam, m } = members[i];
      const key = `efolk:${m.id}`;
      keepKeys.add(key);
      const state = evaluateEstateResidentPos(m, i, minute, isCastle(h), _estatePosScratch);
      const pos = sceneOf(h, at, state.pos);
      const flat = drawnFlat(...(m.job === 'guard' ? GUARD_FLAT : m.gender === 'f' ? RESIDENT_FLAT_F : RESIDENT_FLAT_M));
      const had = s.flats.get(key);
      if (had && had.flatId === `${flat[0]}_${flat[1]}` && Math.hypot(pos[0] - had.basePos[0], pos[2] - had.basePos[2]) < 40) {
        // Move billboard smoothly via batch origin delta (zero GL buffer rebuild)
        const dx = pos[0] - had.basePos[0], dy = pos[1] - had.basePos[1], dz = pos[2] - had.basePos[2];
        if (had.batch) had.batch.origin = [dx, dy, dz];
        had.pos[0] = pos[0]; had.pos[1] = pos[1]; had.pos[2] = pos[2];
        had.activity = state.activity;
        had.member = m;
        had.surname = fam.surname;
        if (had.anim) had.batch.frame = had.anim.tick(dt);
        continue;
      }
      const pic = picture(flat);
      if (!pic || !renderer?.createBillboardBatch) continue;
      if (had?.batch) renderer.destroyBillboardBatch?.(had.batch);
      const batch = renderer.createBillboardBatch(flat[0], flat[1], pic.size, [pos]);
      batch.frame = 0;
      s.flats.set(key, {
        batch,
        basePos: [pos[0], pos[1], pos[2]],
        pos: [pos[0], pos[1], pos[2]],
        size: pic.size,
        fire: false,
        flatId: `${flat[0]}_${flat[1]}`,
        member: m,
        surname: fam.surname,
        activity: state.activity,
        anim: pic.count > 1 ? new FlatAnim(flat[0], pic.count, false) : null,
      });
    }
    for (const [k, f] of s.flats) {
      if (k.startsWith('efolk:') && !keepKeys.has(k)) {
        if (f.batch) renderer?.destroyBillboardBatch?.(f.batch);
        s.flats.delete(k);
      }
    }
  }
  function tick(dt = 0, nowMs = Date.now()) {
    const feet = feetOf(), slow = nowMs - slowAt >= 500;
    if (slow) slowAt = nowMs;
    if (!homes.length || !feet) return;
    const nowMin = slow ? worldMinutes() : 0;
    const nowDay = slow ? Math.floor(nowMin / 1440) : 0;
    for (const h of homes) {
      if (slow) {
        stewardGathers(h, nowMin);
        if (isCastle(h)) gatherTaxes(h, entity, nowMin);
        if (isNpcAutonomyOn()) tickEstateAutonomy(h, nowDay, planOf(h).pileMax);
      }
      let at = posOf(h);
      if (!at || Math.hypot(at[0] - feet[0], at[2] - feet[2]) > STAND_M) { if (stood.has(h)) takeDown(h); continue; }
      let s = stood.get(h);
      if (h.lf !== host.landform?.() && resite(h, at)) at = posOf(h) ?? at;
      if (!s) stood.set(h, s = { mod: null, modelId: null, loading: null, col: null, colAt: null, at, flats: new Map() });
      s.at = at;
      load(h, s, nowMs);
      syncCollider(h, s, at);
      syncFlats(h, s, at, dt);
      if (slow) host.clearTrees?.(`${h.id}:${h.n.join()}`, at, (x, z) => onLand(h, at, x, z));
    }
  }
  /** Whether a scene point is on the homestead's cleared ground: the house's, its front yard's and its garden's. */
  const onLand = (h, at, x, z) => { const [lx, lz] = unturned(h.yaw, x - at[0], z - at[2]), L = planOf(h).land; return lx > L[0] && lx < L[1] && lz > L[2] && lz < planOf(h).clearZ; };
  /** The floating origin moved: the houses stood where they are now, before the player's next step. */
  function resync() { for (const [h, s] of stood) { const at = posOf(h); if (at) { s.at = at; syncCollider(h, s, at); syncFlats(h, s, at, 0); } } }

  function draw(r, seen = null) {
    let n = 0;
    for (const [h, s] of stood) {
      if (!s.mod) continue;
      const m = trs(s.at[0], s.at[1], s.at[2], 0, h.yaw, 0);
      if (seen && !seen(r, transformedAabb(s.mod.box, m), s.mod.gpu, m)) continue;
      if (!seen) r.drawMesh(s.mod.gpu, m, null);
      n++;
    }
    return n;
  }
  const batches = () => [...stood.values()].flatMap((s) => [...s.flats.values()].map((f) => f.batch));
  /** The hearths, as the world's own fires are told (survival/hearth.js): they warm, cook and light. */
  function fires(reach = 16) {
    if (!stood.size) return [];
    const feet = feetOf(), out = [];
    for (const s of stood.values()) for (const f of s.flats.values()) {
      if (!f.fire || !feet || Math.hypot(f.pos[0] - feet[0], f.pos[2] - feet[2]) > reach) continue;
      out.push({ x: f.pos[0], y: f.pos[1] + 0.6, z: f.pos[2], foot: f.pos[1], w: f.size.w, h: f.size.h, key: f });
    }
    return out;
  }
  const lights = () => fires(NEAR_M).map((f) => ({ x: f.x, y: f.y + 0.4, z: f.z, range: 12, key: f.key }));
  /** Whether a scene point is under a homestead's roof. */
  const sheltered = (p) => !!p && [...stood].some(([h, s]) => s.mod && underRoof(h, ...localOf(h, s.at, p)));

  function targets() {
    const out = [], feet = stood.size ? feetOf() : null;
    if (!feet) return out;
    const aim = (key, h, s, [x, y, z], w, hgt, d) => {
      const p = sceneOf(h, s.at, [x, y, z]), [hw, hd] = h.yaw % 180 ? [d, w] : [w, d];
      if (Math.hypot(p[0] - feet[0], p[2] - feet[2]) > 12) return;
      out.push({ key, aabb: { min: [p[0] - hw, p[1], p[2] - hd], max: [p[0] + hw, p[1] + hgt, p[2] + hd] }, distance: RAY_DISTANCE, reach: REACH });
    };
    for (const [h, s] of stood) {
      if (!s.mod) continue;
      const P = planOf(h);
      aim(`homestead:bench:${h.id}`, h, s, [P.bench[0], 0, P.bench[1]], 0.82, 0.95, 0.47);
      if (isCastle(h) && h.fur.includes('keep')) aim(`homestead:throne:${h.id}`, h, s, THRONE_AT, 0.55, 1.9, 0.6);
      for (const [key, f] of s.flats) if (key.startsWith('guard')) aim(`homestead:guard:${h.id}:${key}`, h, s, GUARD_POSTS[Number(key.slice(5))], 0.35, f.size.h, 0.35);
      for (const r of P.furnished(h)) for (const b of P.beds[r] ?? []) aim(`homestead:bed:${h.id}`, h, s, b, 0.85, 0.7, 0.85);
      if (s.flats.has('steward')) aim(`homestead:steward:${h.id}`, h, s, P.stewardAt, 0.35, 1.8, 0.35);
      for (const [fk, f] of s.flats) {
        if (!fk.startsWith('efolk:') || !f.pos) continue;
        if (Math.hypot(f.pos[0] - feet[0], f.pos[2] - feet[2]) > 12) continue;
        out.push({
          key: `homestead:efolk:${h.id}:${f.member.id}`,
          aabb: { min: [f.pos[0] - 0.35, f.pos[1], f.pos[2] - 0.35], max: [f.pos[0] + 0.35, f.pos[1] + (f.size?.h ?? 1.75), f.pos[2] + 0.35] },
          distance: RAY_DISTANCE,
          reach: REACH,
        });
      }
    }
    return out;
  }
  const kindOf = (key) => (typeof key === 'string' && key.startsWith('homestead:') ? key.split(':')[1] : null);
  function hoverName(key) {
    const k = kindOf(key);
    if (k === 'efolk') {
      const parts = key.split(':'), hid = Number(parts[2]), mid = parts.slice(3).join(':');
      const es = getEstateState(hid);
      const mem = es?.families?.flatMap((f) => f.members ?? []).find((m) => m.id === mid);
      return mem ? { title: `${mem.name} (${mem.job})` } : null;
    }
    return k ? { title: k === 'bed' ? SAY.bed() : k === 'steward' ? SAY.stewardName() : k === 'throne' ? LORD.throne() : k === 'guard' ? LORD.guard() : SAY.bench() } : null;
  }
  function activate(key, mode) {
    const k = kindOf(key);
    if (!k) return false;
    if (k === 'efolk') {
      const parts = key.split(':'), hid = Number(parts[2]), mid = parts.slice(3).join(':');
      const es = getEstateState(hid);
      const fam = es?.families?.find((f) => (f.members ?? []).some((m) => m.id === mid));
      const mem = fam?.members?.find((m) => m.id === mid);
      if (!mem) return true;
      if (mode === 'info') { say(t('dff.autonomy.estateInfo', '{name} of House {house} ({job}).', { name: mem.name, house: fam.surname, job: mem.job })); return true; }
      const next = cycleEstateMemberJob(hid, mid);
      say(t('dff.autonomy.estateReassign', '{name} now works as a {job}.', { name: mem.name, job: next ?? mem.job }));
      return true;
    }
    if (mode === 'info' || mode === 'dialogue' || k === 'guard') { say(hoverName(key).title); return true; }
    if (k === 'bed') { if (place?.()?.enemiesNearby) say(SAY.foes()); else host.restInBed?.(); return true; }
    const own = homes.find((h) => String(h.id) === key.split(':')[2]);
    openBuildTab(own ? planOf(own).tab : 'homestead');
    return true;
  }

  // ── THE DEEDS ────────────────────────────────────────────────────────────────────────────────────────────────────
  /** The homestead whose land the player stands on or beside. */
  function here(plan = HOUSE) {
    const feet = feetOf();
    let best = null, bd = 45;
    if (feet) for (const h of homes) { if (planOf(h) !== plan) continue; const at = posOf(h), d = at ? Math.hypot(at[0] - feet[0], at[2] - feet[2]) : Infinity; if (d < bd) { bd = d; best = h; } }
    return best;
  }
  /** The lowest and highest ground under a plan's land at `at`, or null where it is not built yet or `ok` refuses it. */
  function groundSpan(col, plan, at, yaw, ok = null) {
    let lo = Infinity, hi = -Infinity;
    const [x0, x1, z0, z1] = plan.land;
    for (let i = 0; i <= 6; i++) for (let k = 0; k <= 6; k++) {
      const [dx, dz] = turned(yaw, x0 + ((x1 - x0) * i) / 6, z0 + ((z1 - z0) * k) / 6), x = at[0] + dx, z = at[2] + dz, y = col.heightAt(x, z);
      if (!Number.isFinite(y) || (ok && i % 3 === 0 && k % 3 === 0 && !ok(x, z))) return null;
      lo = Math.min(lo, y); hi = Math.max(hi, y);
    }
    return { lo, hi };
  }
  /** THE LANDFORMS ROW WAS TURNED since a home's height was taken, and the ground moved under it: it stands again where it
   *  would be raised today, and what was set down on its land goes with it - the garden's plots back on the soil. One of a
   *  save from before the row was kept (no `lf`) is asked once, and left where it is unless the ground is plainly another. */
  function resite(h, at) {
    const row = host.landform?.(), col = host.collider?.();
    if (typeof row !== 'boolean' || !col?.heightAt) return false;   // no world's ground, or not settled yet
    const span = groundSpan(col, planOf(h), at, h.yaw);
    if (!span) return false;
    const dy = span.hi + FLOOR_OVER - at[1], keep = h.lf === undefined && Math.abs(dy) < 0.5;
    h.lf = row;
    if (keep || !dy) return false;
    h.n[1] += dy;
    moveGear(host, (p, e) => {
      if (!onLand(h, at, p[0], p[2])) return 0;
      const y = e.farm ? col.heightAt(p[0], p[2]) : NaN;
      return Number.isFinite(y) ? y - p[1] : dy;
    });
    return true;
  }
  /** The land ahead, as a house would stand on it facing the player: { at, yaw }, or null where none may. */
  function landAhead(plan = HOUSE) {
    const cam = camera?.(), col = host.collider?.();
    if (!cam?.feet || !col?.heightAt) return null;
    const where = place?.() ?? {};
    if (where.insideBuilding || where.insideDungeon || where.inTown || where.inWater) return null;
    const yaw = ((Math.round((((cam.yaw ?? 0) * 180) / Math.PI + 180) / 90) * 90) % 360 + 360) % 360;
    const [fx, fz] = turned(yaw, 0, -1), at = [cam.feet[0] + fx * plan.ahead, 0, cam.feet[2] + fz * plan.ahead];
    const span = groundSpan(col, plan, at, yaw, (x, z) => !host.landOk || host.landOk(x, z, 4));
    if (!span || span.hi - span.lo > plan.rise) return null;
    at[1] = span.hi + FLOOR_OVER;
    for (const h of homes) { const p = posOf(h); if (p && Math.hypot(p[0] - at[0], p[2] - at[2]) < APART_M) return null; }
    return { at, yaw };
  }
  /** A new record on `land`, among the rest. */
  function settle(land, fields) {
    const n = host.toNatives(land.at);
    const h = clean({ ...fields, id: 1 + homes.reduce((m, x) => Math.max(m, x.id), 0), n: [n[0], n[1], n[2]], lf: host.landform?.(), yaw: land.yaw });
    homes.push(h);
    return h;
  }
  const landPrice = () => Math.round(LAND_PRICE * (evaluateHousePurchaseReputation(entity).discountMult ?? 1));
  function claim() {
    if (homes.filter((h) => !isCastle(h)).length >= HOMESTEADS_MAX) { say(SAY.tooMany()); return null; }
    if (evaluateHousePurchaseReputation(entity).refused) { say(housesRefusedRepText()); return null; }
    const land = landAhead(), price = landPrice();
    if (!land) { say(SAY.badLand()); return null; }
    if (totalGoldAmount(entity) < price) { say(SAY.poor(price)); return null; }
    deductGold(entity, price);
    const h = settle(land, { price });
    say(SAY.claimed());
    return h;
  }
  /** The chests, lanterns and plots a room (or the garden) comes with, set down as placed gear. */
  function layGear(h, room) {
    const at = posOf(h), col = host.collider?.();
    if (!at) return;
    for (const [kind, spots] of Object.entries(planOf(h).gear[room] ?? {})) for (const [x, z, y0 = 0] of spots) {
      const p = sceneOf(h, at, [x, y0, z]);
      if (room === 'garden') { const y = col?.heightAt?.(p[0], p[2]); if (Number.isFinite(y)) p[1] = y; }
      addGearAt(GEAR_T[kind], host.toNatives(p));
    }
  }
  /** One part built or one room furnished; short of materials, the first press names the gold and the second pays it. */
  function work(h, w) {
    const gold = goldFor(h, entity, w.cost), key = `${h.id}:${w.do}:${w.part}`;
    if (gold > 0) {
      if (totalGoldAmount(entity) < gold) { armed = null; say(SAY.poor(gold)); return false; }
      if (armed !== `${key}:${gold}`) { armed = `${key}:${gold}`; say(SAY.buyRest(gold)); return false; }
      deductGold(entity, gold);
    }
    armed = null;
    takeMaterials(h, entity, w.cost);
    if (w.do === 'furnish') h.fur.push(w.part);
    else if (isCastle(h)) h.parts.push(w.part);
    else if (w.part === 'garden') h.garden = true;
    else if (w.wing) h[w.wing] = w.part;
    else h[w.part] = true;
    if (w.do === 'furnish' || w.part === 'garden') layGear(h, w.part);
    say(SAY.done(partName(w.part)));
    return true;
  }
  function labour(h, kind) {
    if (place?.()?.enemiesNearby) { say(SAY.foes()); return false; }
    if (h.pile[kind] >= planOf(h).pileMax) { say(SAY.full()); return false; }
    advanceMinutes?.(60);
    h.pile[kind] = Math.min(planOf(h).pileMax, h.pile[kind] + WORK_HOUR[kind]);
    say(SAY.mats(h.pile));
    return true;
  }
  function hire(h) {
    if (totalGoldAmount(entity) < STEWARD_PRICE) { say(SAY.poor(STEWARD_PRICE)); return false; }
    deductGold(entity, STEWARD_PRICE);
    h.steward = worldMinutes();
    say(SAY.hired());
    return true;
  }
  function leave(h) {
    const at = posOf(h);
    if (at && gearEntries().some((e) => { const p = host.fromNatives(e.n); return p && onLand(h, at, p[0], p[2]); })) { armed = null; say(SAY.packFirst()); return false; }
    if (armed !== `${h.id}:leave`) { armed = `${h.id}:leave`; say(SAY.leaveSure()); return false; }
    armed = null;
    const back = isCastle(h) ? h.vault : Math.floor(h.price / 2);   // a castle's land was the crown's: its treasury goes with its lord
    takeDown(h);
    removeEstateState(h.id);
    homes = homes.filter((x) => x !== h);
    if (back > 0) addGold(entity, back);
    say(isCastle(h) ? LORD.left() : SAY.left(back));
    return true;
  }
  /** Build mode's Homestead tab: what may be done here, a row each - { text, run } - or a line that only tells. */
  function rows() {
    const h = here();
    if (!h) return [{ text: SAY.claim(landPrice()), run: claim, gold: true }, { text: SAY.hint() }];
    return worksRows(h);
  }
  function recruitFamily(h) {
    if (!isNpcAutonomyOn()) return false;
    const cap = maxFamiliesForHome(h);
    const es = getEstateState(h.id);
    if (cap <= 0) { say(t('dff.autonomy.estateNeedRoom', 'Build living quarters first before inviting families.')); return false; }
    if ((es?.families?.length ?? 0) >= cap) { say(t('dff.autonomy.estateFull', 'Your estate cannot house any more families yet.')); return false; }
    if (totalGoldAmount(entity) < FAMILY_RECRUIT_GOLD) { say(SAY.poor(FAMILY_RECRUIT_GOLD)); return false; }
    deductGold(entity, FAMILY_RECRUIT_GOLD);
    const res = recruitEstateFamily(h, Math.floor(worldMinutes() / 1440));
    if (res.ok && res.family) say(t('dff.autonomy.estateJoined', 'House {house} has moved onto your estate and begun working.', { house: res.family.surname }));
    return res.ok;
  }
  function collectFamilyGold(h) {
    const g = collectEstateCraftGold(h.id);
    if (g < 1) return false;
    addGold(entity, g);
    say(t('dff.autonomy.estateGoldGot', 'Collected {g} gold earned by your estate families.', { g }));
    return true;
  }
  /** What may be done to a house or a castle as a building. */
  function worksRows(h) {
    const familyRows = [];
    if (isNpcAutonomyOn()) {
      const cap = maxFamiliesForHome(h);
      const es = getEstateState(h.id);
      const fams = es?.families ?? [];
      if (cap > 0) {
        familyRows.push({ text: t('dff.autonomy.estateCount', 'Resident families: {n} of {m}', { n: fams.length, m: cap }) });
        if (fams.length < cap) {
          familyRows.push({ text: t('dff.autonomy.estateInvite', 'Invite settler family ({g} gold)', { g: FAMILY_RECRUIT_GOLD }), run: () => recruitFamily(h), gold: true });
        }
        if ((es?.craftGold ?? 0) >= 1) {
          familyRows.push({ text: t('dff.autonomy.estateCollect', 'Collect family craft gold ({g} gold)', { g: Math.floor(es.craftGold) }), run: () => collectFamilyGold(h), gold: true });
        }
        for (const fam of fams) {
          const adults = (fam.members ?? []).filter((m) => !m.child);
          const jobsText = adults.map((m) => `${m.name.split(' ')[0]}: ${m.job}`).join(', ');
          familyRows.push({
            text: t('dff.autonomy.estateRow', 'House {house} — {jobs}', { house: fam.surname, jobs: jobsText }),
            run: () => {
              if (adults[0]) {
                const next = cycleEstateMemberJob(h.id, adults[0].id);
                say(t('dff.autonomy.estateReassign', '{name} now works as a {job}.', { name: adults[0].name, job: next ?? adults[0].job }));
              }
            },
          });
        }
      }
    }
    return [
      { text: SAY.mats(Object.fromEntries(KINDS.map((k) => [k, materialHeld(h, entity, k)]))) },
      ...homesteadWork(h).map((w) => ({ text: `${(w.do === 'build' ? SAY.build : SAY.furnish)(partName(w.part))} - ${SAY.mats(w.cost)}`, run: () => work(h, w), gold: goldFor(h, entity, w.cost) === 0 })),
      { text: SAY.cut(), run: () => labour(h, 'timber') },
      { text: SAY.quarry(), run: () => labour(h, 'stone') },
      ...(planOf(h).staffed(h) && h.steward == null ? [{ text: SAY.steward(STEWARD_PRICE), run: () => hire(h) }] : []),
      ...familyRows,
      { text: SAY.style(), run: () => { h.style = (h.style + 1) % planOf(h).styles; } },
      { text: SAY.leave(), run: () => leave(h) },
    ];
  }

  // ── THE LORD ─────────────────────────────────────────────────────────────────────────────────────────────────────
  const regionHere = () => { const r = host.region?.(); return Number.isInteger(r) && r >= 0 ? r : null; };
  const nameOf = (region) => host.regionName?.(region) ?? '';
  function petition() {
    const region = regionHere();
    if (region == null || castle() || lordOf() === region) return false;
    if (!petitionStanding(entity, region).ok || !regionPays(entity, region, worldMinutes())) { say(LORD.refused()); return false; }
    if (totalGoldAmount(entity) < LORD_NEEDS.gold) { say(SAY.poor(LORD_NEEDS.gold)); return false; }
    deductGold(entity, LORD_NEEDS.gold);
    makeLord(entity, region);
    say(LORD.granted(styleOf(entity, nameOf(region))));
    return true;
  }
  function claimCastle() {
    const region = lordOf();
    if (region == null || castle()) return null;
    if (regionHere() !== region) { say(LORD.wrongRegion(nameOf(region))); return null; }
    const land = landAhead(CASTLE);
    if (!land) { say(SAY.badLand()); return null; }
    const h = settle(land, { kind: 'castle', region, price: 0 });
    say(LORD.claimed());
    return h;
  }
  function collect(h) {
    const gold = h.vault;
    if (gold < 1) return false;
    h.vault = 0;
    addGold(entity, gold);
    say(LORD.collected(gold));
    return true;
  }
  function holdCourt(h, granted) {
    const now = worldMinutes(), c = courtCase(h, entity, now);
    if (!c) return false;
    if (granted) {
      if (totalGoldAmount(entity) < c.gold) { say(SAY.poor(c.gold)); return false; }
      deductGold(entity, c.gold);
    }
    judge(h, entity, granted, now);
    say(granted ? LORD.thanks() : LORD.denied());
    return true;
  }
  /** Build mode's Castle tab: the petition, the ground, then the castle and its rule. */
  function castleRows() {
    const h = here(CASTLE), own = castle(), region = regionHere(), mine = lordOf(), out = [];
    if (mine != null) out.push({ text: styleOf(entity, nameOf(mine)) });
    if (!own && region != null && region !== mine) {
      const has = petitionStanding(entity, region);
      out.push({ text: LORD.petition(styleOf(entity, nameOf(region)), LORD_NEEDS.gold), run: petition, gold: has.ok }, { text: LORD.needs(LORD_NEEDS, has) });
    }
    if (!own && mine != null) out.push({ text: LORD.claim(), run: claimCastle, gold: region === mine }, { text: region === mine ? LORD.hint() : LORD.wrongRegion(nameOf(mine)) });
    if (!h) { return out; }
    const now = worldMinutes();
    if (h.parts.includes('keep')) {
      out.push({ text: LORD.vault(h.vault, regionPays(entity, h.region, now) ? taxPerDay(h, entity) : 0) });
      if (!regionPays(entity, h.region, now)) out.push({ text: LORD.withheld() });
      if (h.vault > 0) out.push({ text: LORD.collect(), run: () => collect(h), gold: true });
      out.push({ text: LORD.tax(LORD.rate(h.tax)), run: () => { h.tax = (h.tax + 1) % TAX_DAY.length; } });
    }
    if (h.fur.includes('keep')) {
      const c = courtCase(h, entity, now);
      if (c) out.push({ text: LORD.plea(c.id) }, { text: LORD.grant(c.gold), run: () => holdCourt(h, true) }, { text: LORD.deny(), run: () => holdCourt(h, false) });
      else out.push({ text: LORD.idle() });
    }
    return [...out, ...worksRows(h)];
  }
  const self = { tick, draw, batches, fires, lights, targets, hoverName, activate, sheltered, resync, rows, here, claim, work, labour, hire, leave, petition, claimCastle, collect, holdCourt, castleRows, dispose: () => { takeDown(); _live.delete(self); if (_tabHost === self) _tabHost = null; }, takeDown };
  _live.add(self);
  _tabHost = self;
  return self;
}
let _tabHost = null;
let armed = null;   // the press that waits for its second
registerBuildTab({ id: 'homestead', name: () => SAY.tab(), on: () => homesteadsOn() && !!_tabHost, rows: () => _tabHost?.rows() ?? [] });
registerBuildTab({ id: 'castle', name: () => LORD.tab(), on: () => castlesOn() && !!_tabHost, rows: () => _tabHost?.castleRows() ?? [] });
