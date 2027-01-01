// @ts-check
// OLD PLACES: where each place of oldPlacesList.js stands and what it is made of. Everything is the player's own game's: the blocks out of
// BLOCKS.BSA, the land and the climate out of the map. A place is asked for as its region is read (formats/worldData/worldDataReplacement.js
// registerPlaceMaker), put on free ground of that region, and answered as a mod's `locationnew` file would be - after every other
// mod's, so no place already in a save moves. The same map always gives the same places.
import { REGION_NAMES, REGION_TEMPLES } from '../../formats/mapsFile.js';
import { blockBuildingCount } from '../../systems/talk/talkTopics.js';
import { BUILDING_TYPES, isNamedBuildingType } from '../buildingNames.js';
import { OLD_PLACES } from './oldPlacesList.js';

/** Location ids of our own, past the two bytes the game's own take. */
export const OLD_PLACE_ID = 720000, OLD_DUNGEON_ID = 730000;
const MAP_W = 1000, MAP_H = 500, OCEAN = 223, GUILDS = /** @type {Record<string, number>} */ ({ MAGE: 40, FIGH: 41, THIE: 42, DARK: 108 });
/** High Rock's towns are built of the A blocks, the deserts' of the B, the southern green of the G. */
const styleOf = (/** @type {number} */ climate) => (climate === 224 || climate === 225 ? 'B' : climate === 229 || climate === 227 ? 'G' : 'A');

export function rngOf(/** @type {string} */ s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return () => { h = (h + 0x6d2b79f5) | 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

const KINDS = /** @type {Record<string, { type: string, w: number, h: number, set: string[], gap: number, people?: boolean }>} */ (Object.freeze({
  city: { type: 'TownCity', w: 5, h: 4, gap: 2, people: true, set: ['MARK', 'PALA', 'TEMP', 'TVRN', 'TVRN', 'MAGE', 'FIGH', 'GENR', 'GENR', 'WEAP', 'ARMR', 'ALCH', 'BANK', 'BOOK', 'CLOT', 'GEMS', 'PAWN', 'LIBR', 'RESI', 'RESI'] },
  town: { type: 'TownHamlet', w: 4, h: 3, gap: 2, people: true, set: ['GENR', 'TVRN', 'TEMP', 'WEAP', 'ALCH', 'CLOT', 'PAWN', 'RESI', 'RESI', 'RESI', 'RESI', 'FIGH'] },
  village: { type: 'TownVillage', w: 3, h: 2, gap: 2, people: true, set: ['TVRN', 'GENR', 'RESI', 'RESI', 'RESI', 'TEMP'] },
  dungeon: { type: 'DungeonKeep', w: 1, h: 1, gap: 1, set: ['DUNG'] },
  farm: { type: 'HomeFarms', w: 1, h: 1, gap: 1, set: ['FARM'] }, shack: { type: 'HomePoor', w: 1, h: 1, gap: 1, set: ['SHCK'] }, tavern: { type: 'Tavern', w: 1, h: 1, gap: 1, set: ['TVRN'] },
  shrine: { type: 'ReligionCult', w: 1, h: 1, gap: 1, set: ['SHRI'] }, manor: { type: 'HomeWealthy', w: 1, h: 1, gap: 1, set: ['MANR'] }, grave: { type: 'Graveyard', w: 1, h: 1, gap: 1, set: ['GRVE'] },
  sanctuary: { type: 'HomeWealthy', w: 1, h: 1, gap: 1, set: ['DARK'] },
}));
const DUNGEON_KINDS = ['Crypt', 'HumanStronghold', 'Prison', 'DesecratedTemple', 'Mine', 'NaturalCave', 'VampireHaunt', 'Laboratory', 'RuinedCastle', 'SpiderNest', 'Cemetery', 'OrcStronghold'];
/** Inner dungeon blocks that hold a way in, and inner blocks of any kind: the game's own numbers. */
const STARTS = [1, 14, 15, 17, 20, 21, 28, 29, 34, 38, 51, 52, 62, 64, 67, 71, 72, 74, 83, 88, 90, 92], INNER = [0, 1, 8, 15, 22, 24, 25, 28, 32, 35, 37, 45, 47, 49, 60, 75, 82];

/** The map's land by region: each region's pixels whose eight neighbours are its own too, so nothing stands in the sea or over a border. */
export function landOf(/** @type {any} */ maps) {
  const at = new Int16Array(MAP_W * MAP_H), out = /** @type {Map<number, number[]>} */ (new Map());
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W - 1; x++) { const p = maps.getPoliticIndex(x, y); at[y * MAP_W + x] = p >= 128 && maps.getClimateIndex(x, y) !== OCEAN ? p - 127 : 0; }
  for (let y = 3; y < MAP_H - 3; y++) for (let x = 3; x < MAP_W - 4; x++) {
    const i = y * MAP_W + x, r = at[i];
    if (!r || at[i - 1] !== r || at[i + 1] !== r || at[i - MAP_W] !== r || at[i + MAP_W] !== r || at[i - MAP_W - 1] !== r || at[i - MAP_W + 1] !== r || at[i + MAP_W - 1] !== r || at[i + MAP_W + 1] !== r) continue;
    const list = out.get(r - 1); if (list) list.push(i); else out.set(r - 1, [i]);
  }
  return out;
}
export const pixelOf = (/** @type {any} */ row) => [Math.floor(row.longitude / 128), MAP_H - 1 - Math.floor(row.latitude / 128)];
/** Free ground: no other place within `gap` pixels; the gap given up before the place is. */
function groundFor(/** @type {() => number} */ rand, /** @type {number[]} */ land, /** @type {Set<number>} */ taken, /** @type {number} */ gap) {
  for (let g = gap; g >= 0; g--) for (let k = 0; k < 160; k++) {
    const i = land[Math.floor(rand() * land.length)];
    let free = true;
    for (let y = -g; free && y <= g; y++) for (let x = -g; x <= g; x++) if (taken.has(i + y * MAP_W + x)) { free = false; break; }
    if (free) return i;
  }
  return -1;
}

/** The block names the player's BLOCKS.BSA has, by their first four letters. */
const shelves = new WeakMap();
function shelfOf(/** @type {any} */ blocks) {
  let s = shelves.get(blocks);
  if (s) return s;
  s = new Map();
  for (let i = 0; i < blocks.count; i++) { const n = String(blocks.getBlockName(i) ?? '').toUpperCase(); if (!n.endsWith('.RMB')) continue; const k = n.slice(0, 4); if (s.has(k)) s.get(k).push(n); else s.set(k, [n]); }
  shelves.set(blocks, s);
  return s;
}
function blockFor(/** @type {() => number} */ rand, /** @type {any} */ blocks, /** @type {string} */ prefix, /** @type {string} */ style) {
  const all = shelfOf(blocks).get(prefix) ?? [], mine = all.filter((/** @type {string} */ n) => n[4] === style), list = mine.length ? mine : all.filter((/** @type {string} */ n) => n[4] === 'A').length ? all.filter((/** @type {string} */ n) => n[4] === 'A') : all;
  return list.length ? list[Math.floor(rand() * list.length)] : null;
}

/** What the town's signs read: one row for each named building its blocks hold, in the order a town's own list is drawn. */
export function buildingsOf(/** @type {string[]} */ names, /** @type {any} */ blocks, /** @type {number} */ region, /** @type {number} */ id, /** @type {(name: string) => string} */ sourceOf = (n) => n) {
  const rand = rngOf(`${id}:signs`), out = /** @type {any[]} */ ([]);
  for (const name of names) {
    const block = blocks.getBlockByName(sourceOf(name)), list = block?.rmbBlock?.fldHeader?.buildingDataList ?? [], n = Math.min(list.length, blockBuildingCount(block) ?? list.length);
    for (let i = 0; i < n; i++) {
      const type = list[i].buildingType;
      if (!isNamedBuildingType(type)) continue;
      const own = list[i].factionId || 0;
      const factionId = type === BUILDING_TYPES.Temple ? own || REGION_TEMPLES[region] || 82 : type === BUILDING_TYPES.GuildHall ? own || GUILDS[sourceOf(name).slice(0, 4)] || 0 : own;
      out.push({ nameSeed: 1 + Math.floor(rand() * 32766), serviceTimeLimit: 0, unknown: 0, unknown2: 0, unknown3: 0, unknown4: 0, factionId, sector: out.length + 1, locationId: id, buildingType: type, quality: 4 + Math.floor(rand() * 14) });
    }
  }
  return out;
}

function dungeonOf(/** @type {() => number} */ rand, /** @type {any} */ blocks, /** @type {string} */ name, /** @type {any} */ header) {
  const has = (/** @type {string} */ n) => blocks.getBlockIndex(n) >= 0, pad = (/** @type {number} */ n) => String(n).padStart(7, '0');
  const pick = (/** @type {number[]} */ from, /** @type {string} */ l) => { for (let k = 0; k < 24; k++) { const n = `${l}${pad(from[Math.floor(rand() * from.length)])}.RDB`; if (has(n)) return n; } return null; };
  const start = pick(STARTS, 'N');
  if (!start) return null;
  const inner = /** @type {Map<string, string>} */ (new Map([['0,0', start]])), want = 2 + Math.floor(rand() * 4);
  for (let k = 0; inner.size < want && k < 40; k++) {
    const [x, z] = [...inner.keys()][Math.floor(rand() * inner.size)].split(',').map(Number), [dx, dz] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rand() * 4)], key = `${x + dx},${z + dz}`;
    if (inner.has(key)) continue;
    const n = pick(INNER, 'N'); if (n) inner.set(key, n);
  }
  const out = [...inner].map(([k, n]) => { const [x, z] = k.split(',').map(Number); return { X: x, Z: z, IsStartingBlock: k === '0,0', BlockName: n, WaterLevel: 10000, CastleBlock: false }; }), shut = new Set();
  // every open side closed by a border block, as the game closes its own
  for (const k of inner.keys()) { const [x, z] = k.split(',').map(Number); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const key = `${x + dx},${z + dz}`; if (inner.has(key) || shut.has(key)) continue; shut.add(key); const n = pick([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], 'B'); if (!n) return null; out.push({ X: x + dx, Z: z + dz, IsStartingBlock: false, BlockName: n, WaterLevel: 10000, CastleBlock: false }); } }
  return { RecordElement: { Header: { ...header, IsExterior: 0, IsInterior: 1, LocationId: header.LocationId - OLD_PLACE_ID + OLD_DUNGEON_ID, ExteriorLocationId: header.LocationId, LocationName: name } }, Header: { BlockCount: out.length }, Blocks: out };
}

const lands = new WeakMap();
/**
 * The places a region gets, as `locationnew` files. `on(set)` whether a set is wanted; `wrap(name)` the walled copy of a block
 * (oldWalls.js), or null. @param {number} region @param {any} dfRegion @param {any} maps @param {any} blocks
 * @param {{ on: (set: string) => boolean, wrap?: (name: string) => string | null }} o
 */
export function placesFor(region, dfRegion, maps, blocks, { on, wrap = () => null }) {
  const mine = OLD_PLACES.map((p, n) => ({ p, n })).filter(({ p }) => p.region === REGION_NAMES[region] && on(p.set));
  if (!mine.length || !maps?.politicPak || !blocks?.count) return [];
  let land = lands.get(maps.politicPak);
  if (!land) lands.set(maps.politicPak, land = landOf(maps));
  const ground = land.get(region);
  if (!ground?.length) return [];
  const taken = new Set(dfRegion.mapTable.map((/** @type {any} */ r) => { const [x, y] = pixelOf(r); return y * MAP_W + x; })), names = new Set(dfRegion.mapNames), out = [];
  for (const { p, n } of mine) {
    if (names.has(p.name)) continue;   // the game, or another mod, has it
    const rand = rngOf(`${p.region}:${p.name}`), K = KINDS[p.kind], i = groundFor(rand, ground, taken, K.gap);
    if (i < 0) continue;
    const px = i % MAP_W, py = Math.floor(i / MAP_W), climate = maps.getClimateIndex(px, py), style = styleOf(climate), id = OLD_PLACE_ID + n, cells = K.w * K.h;
    const list = [];
    for (let c = 0; c < cells; c++) list.push(blockFor(rand, blocks, K.set[c % K.set.length], style) ?? blockFor(rand, blocks, 'RESI', style));
    if (list.some((x) => !x)) continue;
    // the middle of the grid keeps the market and the palace; the rest are dealt round it
    const order = [...list.keys()].sort((a, b) => Math.hypot((a % K.w) - (K.w - 1) / 2, Math.floor(a / K.w) - (K.h - 1) / 2) - Math.hypot((b % K.w) - (K.w - 1) / 2, Math.floor(b / K.w) - (K.h - 1) / 2)), grid = new Array(cells);
    order.forEach((cell, k) => { grid[cell] = list[k]; });
    if (p.kind === 'sanctuary') { const walled = wrap(grid[0]); if (walled) grid[0] = walled; }
    const header = { X: px * 32768 + 1024, Y: (MAP_H - 1 - py) * 32768 + 1024, IsExterior: 32768, Unknown2: 0, LocationId: id, IsInterior: 0, ExteriorLocationId: 0, LocationName: p.name };
    const dungeon = p.kind === 'dungeon' ? dungeonOf(rand, blocks, p.name, header) : null;
    if (p.kind === 'dungeon' && !dungeon) continue;
    taken.add(i); names.add(p.name);
    out.push({
      Loaded: true, Name: p.name, RegionName: p.region, HasDungeon: !!dungeon,
      MapTableData: { MapId: py * 1000 + px, Latitude: (MAP_H - 1 - py) * 128, Longitude: px * 128, LocationType: K.type, DungeonType: dungeon ? DUNGEON_KINDS[Math.floor(rand() * DUNGEON_KINDS.length)] : 'NoDungeon', Discovered: !!K.people, Key: 0 },
      Exterior: { RecordElement: { Header: header }, BuildingCount: 0, Buildings: [], ExteriorData: { AnotherName: p.name, MapId: py * 1000 + px, LocationId: id, Width: K.w, Height: K.h, PortTownAndUnknown: 0, BlockNames: grid } },
      ...(dungeon ? { Dungeon: dungeon } : {}), Climate: { WorldClimate: climate }, Politic: region + 128, RegionIndex: region, LocationIndex: 0,
    });
  }
  return out;
}
/** The signs are read out of the blocks only when the place is first looked at: sixty towns' blocks are not opened to load a map. */
export function lateBuildings(/** @type {any} */ loc, /** @type {any} */ blocks, /** @type {(name: string) => string} */ sourceOf) {
  let rows = /** @type {any[]|null} */ (null);
  const get = () => (rows ??= buildingsOf(loc.exterior.exteriorData.blockNames, blocks, loc.regionIndex, loc.exterior.recordElement.header.locationId, sourceOf));
  Object.defineProperty(loc.exterior, 'buildings', { get, set: (v) => { rows = v; }, enumerable: true, configurable: true });
  Object.defineProperty(loc.exterior, 'buildingCount', { get: () => get().length, set() {}, enumerable: true, configurable: true });
  return loc;
}
