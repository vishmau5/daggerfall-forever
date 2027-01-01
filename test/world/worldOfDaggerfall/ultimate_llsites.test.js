// LL-SITES (Daggerfall Ultimate): THE WORLD OF DAGGERFALL PROJECT'S SITES, ASKED WHERE THEY STAND.
//
// The Project's lists (0.4.0, KIT87-89) name their layouts LL_WOD_* and stand them by Location Loader's law: centred on
// their spot, turned and scaled. The rules that ask a site before it stands - the roads (world/road/roadClearance.js), the
// Oblivion Gate's clearing (world/gate/gateClearance.js) and the woods' (world/terrain/terrainGen.js placesFor) - still read
// 2.0's names and 2.0's corner. So a rock field was a whole site, lost to one boulder near a road; a turned camp's tents
// were looked for beside it; and a mountain, whose rect is its whole square, was a camp the woods keep off: no tree and
// no plant grew on any square with a mountain or a foothill.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

import { siteObjectXZ, wodPiecewise, wodSiteClear, wodSiteFootprint, WOD_SITE_OBJECT_RADIUS_M } from '../../../src/world/road/roadClearance.js';
import { gateSiteTest } from '../../../src/world/gate/gateClearance.js';
import { LocationSession, pickLocations, placeObjects } from '../../../src/world/worldOfDaggerfall/wodLocationLoader.js';
import { decodeRegionPack } from '../../../src/world/worldOfDaggerfall/wodLocationPack.js';
import { loadLocationPrefab } from '../../../src/world/worldOfDaggerfall/wodLocationData.js';
import { generatePixelTerrain } from '../../../src/world/terrain/terrainGen.js';
import { MAP_W, MAP_H } from '../../../src/world/road/roadNetwork.js';
import { E as EAST, W as WEST } from '../../../src/systems/travel/travelPaths.js';
import { hostText } from '../../hostText.mjs';

const V = new URL('../../../vendor/world-of-daggerfall/', import.meta.url);
const prefabs = new Map(readdirSync(new URL('LocationPrefab/', V)).map((f) => [f.replace(/\.txt$/, ''), loadLocationPrefab(readFileSync(new URL(`LocationPrefab/${f}`, V), 'utf8'))]));
const session = new LocationSession();
session.appendRegion(17, decodeRegionPack(new Uint8Array(readFileSync(new URL('Locations/17.bin', V)))));
const picksAt = (x, y, siteClear = null) => pickLocations({ mapPixelX: x, mapPixelY: y, hasLocation: false, worldHeight: 50 }, session, (n) => prefabs.get(n) ?? null, null, siteClear);
const pixels = [...new Map([...Array(session.count).keys()].map((i) => [session.worldX[i] + session.worldY[i] * 1000, [session.worldX[i], session.worldY[i]]])).values()];

test('LL-SITES: a site\'s objects are asked where the placement stands them - turned and scaled about its centre (2.0\'s from its corner)', () => {
  let asked = 0, turned = 0, worst = 0, corner = 0;
  for (const [x, y] of pixels.filter((_, i) => i % 3 === 0)) {
    for (const p of picksAt(x, y)) {
      const stood = placeObjects(p, 0.1, () => true);
      assert.equal(stood.length, p.prefab.obj.length);
      p.prefab.obj.forEach((o, k) => {
        const [ax, az] = siteObjectXZ(p.rect, o);
        worst = Math.max(worst, Math.hypot(ax - stood[k].pos[0], az - stood[k].pos[2]));
        corner = Math.max(corner, Math.hypot(p.rect.x * 6.4 + o.pos.x - stood[k].pos[0], p.rect.y * 6.4 + o.pos.z - stood[k].pos[2]));
        asked++;
      });
      if (p.rect.ll.rot % 360 !== 0) turned++;
    }
  }
  assert.ok(asked > 20000 && turned > 500, `${asked} objects of ${turned} turned sites`);
  assert.ok(worst < 1e-3, `off by ${worst} m at most`);
  assert.ok(corner > 100, `the corner's answer was off by up to ${corner.toFixed(0)} m`);
  assert.deepEqual(siteObjectXZ({ x: 10, y: 20, width: 2, height: 2 }, { pos: { x: 3, y: 9, z: 4 } }), [67, 132], '2.0\'s own: the rect\'s corner and the offset');
});

test('LL-SITES: the Project\'s rock fields and mountains answer piece by piece, as 2.0\'s do; its camps, forts and farms go whole', () => {
  for (const n of ['LL_WOD_Rocks_Round_Small_08', 'LL_WOD_Rocks_RoundSpiky_Small_01', 'LL_WOD_Rocks_Flat_Small_10', 'LL_WOD_Mountain_05', 'LL_WOD_Mountain_Small_02', 'WOD_Rocks_Large_00', 'WOD_Mountain_02r3']) assert.equal(wodPiecewise(n), true, n);
  for (const n of ['LL_WOD_BanditCamp_06', 'LL_WOD_Farmba01', 'LL_WOD_OrcCamp_Medium_02', 'LL_WOD_Ruins_02', 'LL_WOD_WoodenBridge_04', 'WOD_Rocks_Cave_00', 'WOD_BanditCamp_03']) assert.equal(wodPiecewise(n), false, n);
  // so a boulder at the edge, on the next square's road, costs a field that boulder and not itself
  const roads = new Uint8Array(MAP_W * MAP_H), net = { roads, tracks: new Uint8Array(MAP_W * MAP_H) };
  roads[501 + 200 * MAP_W] = WEST | EAST;
  const two = { width: 4, height: 4, obj: [{ pos: { x: 0, y: 0, z: 0 } }, { pos: { x: 0, y: 0, z: 40 } }] };
  const east = { x: 118, y: 62, width: 4, height: 4, ll: { cx: 120, cy: 64, rot: 90, scale: 1 } };   // turned: the second stands 40 m EAST, over the edge
  assert.equal(wodSiteClear(net, 500, 200, 'LL_WOD_Rocks_Round_Small_08', two, east), true);
  assert.equal(wodSiteClear(net, 500, 200, 'LL_WOD_BanditCamp_06', two, east), false, 'a camp reaching the road is not stood');
  assert.equal(wodSiteClear(net, 500, 200, 'LL_WOD_BanditCamp_06', two, { ...east, ll: { ...east.ll, rot: 270 } }), true, 'turned the other way it reaches no road');
});

test('LL-SITES: the gate\'s ledger and the woods\' clearing hold the site where it stands', () => {
  const camp = { width: 4, height: 4, obj: [{ pos: { x: 0, y: 0, z: 0 } }, { pos: { x: 0, y: 0, z: 30 } }] };
  const rect = { x: 58, y: 58, width: 4, height: 4, ll: { cx: 60, cy: 60, rot: 90, scale: 0.5 } };
  const ledger = { refused: false, reach: [] };
  assert.equal(gateSiteTest(null, 500, 200, ledger)('LL_WOD_BanditCamp_06', camp, rect), true);
  assert.deepEqual(ledger.reach.map((v) => Math.round(v * 1000) / 1000), [384, 384, 384, 384, WOD_SITE_OBJECT_RADIUS_M, 399, 384, 399, 384, WOD_SITE_OBJECT_RADIUS_M]);
  const f = wodSiteFootprint(camp, rect), m = WOD_SITE_OBJECT_RADIUS_M / 6.4;
  assert.deepEqual(f, { xMin: 58, xMax: Math.ceil(60 + 15 / 6.4 + m), yMin: 58, yMax: 62 });
});

test('LL-SITES: trees and plants grow on a square a mountain stands on - it is no camp the woods keep off', () => {
  const woods = {
    getHeightMapValuesRange1Dim(mx, my, d) { const a = new Float32Array(d * d); for (let r = 0; r < d; r++) for (let c = 0; c < d; c++) a[r + c * d] = 60 + 7 * Math.sin((mx + r) * 0.7) + 5 * Math.cos((my + c) * 1.1); return a; },
    getLargeHeightMapValuesRange(_mx, _my, span) { return new Float32Array(span * 3 * span * 3).fill(3); },
    getHeightMapValue() { return 80; },
  };
  const grown = (prefabName, picks) => generatePixelTerrain({ woods, px: 300, py: 200, climateType: 2, forests: { archive: 504, hidden: false }, tilemap: new Uint8Array(128 * 128),
    wod: picks && { picks: [{ flatten: false, rect: picks, hide: !wodPiecewise(prefabName), bounds: wodSiteFootprint({ obj: [] }, picks) }] } }).nature.length;
  const square = { x: 1, y: 1, width: 126, height: 126, ll: { cx: 64, cy: 64, rot: 0, scale: 1 } };
  const bare = grown('none', null);
  assert.ok(bare > 1000, 'the square\'s own');
  assert.equal(grown('LL_WOD_Mountain_05', square), bare, 'as many with the mountain on it');
  assert.ok(grown('LL_WOD_Farmba01', square) < bare / 10, 'where a farm that size clears its ground');
  assert.match(hostText('src/scenes/world.js'), /flatten: p\.flatten, [^\n]*?rect: p\.rect, hide: !wodPiecewise\(p\.prefabName\)/, 'the build asks the same');
});
