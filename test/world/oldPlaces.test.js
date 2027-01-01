// OLD PLACES: Betony, the older maps' towns, the walled strongholds - made of whatever blocks the player's game has.
import test from 'node:test';
import assert from 'node:assert/strict';
import { REGION_NAMES } from '../../src/formats/mapsFile.js';
import { BETONY, OLD_PLACES, OLD_TOWNS, SANCTUARIES } from '../../src/world/oldPlaces/oldPlacesList.js';
import { OLD_PLACE_ID, landOf, pixelOf, placesFor } from '../../src/world/oldPlaces/oldPlacesMake.js';
import { buildOldWall, sourceOfBlock, walledBlock } from '../../src/world/oldPlaces/oldWalls.js';
import { installOldPlaces, isLlugwych } from '../../src/world/oldPlaces/oldPlaces.js';
import { _resetWorldDataReplacement, bindWorldDataBlocks, editLocation, getDFBlockReplacementData, getDFLocationReplacementData, getDFRegionAdditionalLocationData, getNewDFBlockIndex } from '../../src/formats/worldData/worldDataReplacement.js';
import { drawNamedBuildings } from '../../src/systems/talk/talkTopics.js';

// a small map of bands, one region each, sea between them; and a shelf of blocks with a shop or two in each
const maps = { politicPak: {}, getPoliticIndex: (x, y) => (x % 100 > 92 || y < 5 ? 64 : 128 + Math.floor(x / 100) * 7 + Math.floor(y / 72)), getClimateIndex: (x) => (x % 100 > 92 ? 223 : x > 500 ? 224 : 231) };
const TYPES = { TVRN: 15, GENR: 7, WEAP: 13, ARMR: 1, ALCH: 0, BANK: 3, BOOK: 5, CLOT: 6, GEMS: 8, LIBR: 10, PAWN: 12, TEMP: 14, MAGE: 11, FIGH: 11, DARK: 11, PALA: 16 };
const NAMES = ['MARK', 'PALA', 'TEMP', 'TVRN', 'MAGE', 'FIGH', 'GENR', 'WEAP', 'ARMR', 'ALCH', 'BANK', 'BOOK', 'CLOT', 'GEMS', 'PAWN', 'LIBR', 'RESI', 'DUNG', 'FARM', 'SHCK', 'SHRI', 'MANR', 'GRVE', 'DARK'].flatMap((p) => ['AA00', 'AA01', 'BA00'].map((x) => `${p}${x}.RMB`)).concat(['CUSTAA07.RMB'], [1, 14, 15, 17, 20, 21, 0, 8, 22].map((n) => `N${String(n).padStart(7, '0')}.RDB`), Array.from({ length: 15 }, (_, n) => `B${String(n).padStart(7, '0')}.RDB`));
const blocks = { count: NAMES.length, getBlockName: (i) => NAMES[i] ?? null, getBlockIndex: (n) => NAMES.indexOf(n), getBlockByName: (n) => (NAMES.includes(n) ? { name: n, index: NAMES.indexOf(n), rmbBlock: { fldHeader: { numBlockDataRecords: 2, buildingDataList: [{ buildingType: TYPES[n.slice(0, 4)] ?? 18, factionId: 0 }, { buildingType: 18, factionId: 0 }] }, subRecords: [{}, {}], misc3dObjectRecords: [] } } : null) };
const region = () => ({ locationCount: 1, mapNames: ['Old One'], mapTable: [{ mapId: 7, longitude: 50 * 128, latitude: 400 * 128 }], mapNameLookup: new Map([['Old One', 0]]), mapIdLookup: new Map([[7, 0]]) });
const ALL = { on: () => true };

test('the list: every region is the Bay\'s, no name twice in one, and the sets as told', () => {
  assert.equal(BETONY.length, 24); assert.equal(SANCTUARIES.length, 4); assert.ok(OLD_TOWNS.filter((p) => /city|town|village/.test(p.kind)).length >= 50);
  for (const p of OLD_PLACES) assert.ok(REGION_NAMES.indexOf(p.region) >= 0 && REGION_NAMES.indexOf(p.region) < 62, p.region);
  assert.equal(new Set(OLD_PLACES.map((p) => `${p.region}|${p.name}`)).size, OLD_PLACES.length); assert.ok(OLD_PLACES.every((p) => p.name.length <= 32 && p.name === p.name.trim()));
});
test('each stands on dry ground of its own region, on a pixel of its own, and the same every time', () => {
  const land = landOf(maps);
  for (const r of [0, 17, 20, 23]) {
    const a = placesFor(r, region(), maps, blocks, ALL), b = placesFor(r, region(), maps, blocks, ALL);
    assert.deepEqual(a, b); if (!land.get(r)) { assert.equal(a.length, 0); continue; }
    assert.equal(a.length, OLD_PLACES.filter((p) => p.region === REGION_NAMES[r]).length, `${r}`);
    const at = a.map((x) => pixelOf({ longitude: x.MapTableData.Longitude, latitude: x.MapTableData.Latitude })); assert.equal(new Set(at.map(String)).size, at.length);
    at.forEach(([x, y], i) => { assert.equal(maps.getPoliticIndex(x, y), r + 128); assert.notEqual(maps.getClimateIndex(x, y), 223); assert.equal(a[i].MapTableData.MapId, y * 1000 + x); assert.equal(Math.floor(a[i].Exterior.RecordElement.Header.X / 32768), x); });
  }
});
test('a town\'s grid is full of blocks the game has; the desert builds in its own style; a dungeon has one way in and no open side', () => {
  const all = [0, 17, 20, 23].flatMap((r) => placesFor(r, region(), maps, blocks, ALL));
  for (const p of all) { const e = p.Exterior.ExteriorData; assert.equal(e.BlockNames.length, e.Width * e.Height); for (const n of e.BlockNames) assert.ok(NAMES.includes(n), n); if (p.Climate.WorldClimate === 224) assert.ok(e.BlockNames.every((n) => n[4] === 'B')); }
  const dun = all.filter((p) => p.HasDungeon); assert.ok(dun.length > 3);
  for (const p of dun) { const b = p.Dungeon.Blocks, at = new Map(b.map((x) => [`${x.X},${x.Z}`, x])); assert.equal(b.filter((x) => x.IsStartingBlock).length, 1); assert.equal(at.size, b.length);
    for (const x of b) if (x.BlockName[0] === 'N') for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) assert.ok(at.has(`${x.X + dx},${x.Z + dz}`)); }
});
test('a set switched off adds nothing; a name or an ocean in the way is passed by; a game with no such blocks is left alone', () => {
  assert.equal(placesFor(17, region(), maps, blocks, { on: () => false }).length, 0);
  const r = region(); r.mapNames.push('Eagle Brook'); assert.ok(!placesFor(17, r, maps, blocks, ALL).some((p) => p.Name === 'Eagle Brook'));
  assert.deepEqual(placesFor(17, region(), maps, { count: 0 }, ALL), []); assert.deepEqual(placesFor(17, region(), null, blocks, ALL), []);
});
test('on the door: added after the game\'s own, each with its index, its signs drawn whole, and the same when read again', () => {
  _resetWorldDataReplacement(); bindWorldDataBlocks(blocks); installOldPlaces();
  const r = region(); assert.equal(getDFRegionAdditionalLocationData(17, r, maps), true); assert.ok(r.locationCount > 4 && r.mapNames[0] === 'Old One');
  for (let i = 1; i < r.locationCount; i++) { const loc = getDFLocationReplacementData(17, i); assert.equal(loc.locationIndex, i); assert.ok(loc.exterior.recordElement.header.locationId >= OLD_PLACE_ID); assert.equal(loc.exterior.buildingCount, loc.exterior.buildings.length);
    const grid = loc.exterior.exteriorData.blockNames.map((n) => ({ dfBlock: blocks.getBlockByName(sourceOfBlock(n)) })), drawn = drawNamedBuildings(loc.exterior.buildings, grid);
    for (const list of (drawn.lists ?? drawn.out ?? drawn.perBlock ?? drawn).values()) for (const d of list.slice(0, 2)) if (d.buildingType < 17) assert.ok(d.quality > 0 && d.nameSeed > 0); }
  const again = region(); assert.equal(getDFRegionAdditionalLocationData(17, again, maps), true); assert.deepEqual(again.mapNames, r.mapNames);
  const hold = getDFLocationReplacementData(17, r.mapNameLookup.get('Blackthorn Sanctuary')), name = hold.exterior.exteriorData.blockNames[0]; assert.ok(name.startsWith('OLDSDARK')); assert.equal(hold.exterior.buildings[0].factionId, 108);
  const b = getDFBlockReplacementData(getNewDFBlockIndex(name), name); assert.equal(b.rmbBlock.misc3dObjectRecords.length, 1); assert.equal(blocks.getBlockByName(sourceOfBlock(name)).rmbBlock.misc3dObjectRecords.length, 0);
});
test('Castle Llugwych gets its wall, once, and nothing else of it is touched', () => {
  const loc = { name: 'Castle Llugwych', regionIndex: 40, dungeon: { blocks: [1] }, exterior: { exteriorData: { width: 1, height: 1, blockNames: ['CUSTAA07.RMB'] } } }; assert.ok(isLlugwych(loc));
  editLocation(loc); editLocation(loc); assert.deepEqual(loc.exterior.exteriorData.blockNames, ['OLDCCUSTAA07.RMB']); assert.deepEqual(loc.dungeon.blocks, [1]); assert.equal(sourceOfBlock('OLDCCUSTAA07.RMB'), 'CUSTAA07.RMB');
  const other = { name: 'Castle Llugwych', regionIndex: 3, exterior: { exteriorData: { width: 1, height: 1, blockNames: ['CUSTAA07.RMB'] } } }; editLocation(other); assert.equal(other.exterior.exteriorData.blockNames[0], 'CUSTAA07.RMB');
  assert.equal(walledBlock('CUSTAA07.RMB', 'castle'), 'OLDCCUSTAA07.RMB');
});
test('the walls keep inside the block, leave the middle clear and a gate open on every side', () => {
  for (const kind of ['castle', 'sanctuary']) { const m = buildOldWall(kind), p = m.positions; assert.ok(m.indices.length > 300);
    for (let i = 0; i < p.length; i += 3) { assert.ok(Number.isFinite(p[i] + p[i + 1] + p[i + 2])); assert.ok(Math.abs(p[i]) <= 51.3 && Math.abs(p[i + 2]) <= 51.3, `${p[i]} ${p[i + 2]}`); assert.ok(Math.max(Math.abs(p[i]), Math.abs(p[i + 2])) > 42, 'the middle is clear');
      if (p[i + 1] < 3) assert.ok(Math.min(Math.abs(p[i]), Math.abs(p[i + 2])) > 4, 'the gateway is clear'); } }
});
