// HOW MOUNTAINOUS THE WILDERNESS IS (src/world/worldOfDaggerfall/wodMountains.js), over the mod's own lists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { MOUNTAIN_CHOICES, WOD_MOUNTAIN_SITE, mountainStands } from '../../../src/world/worldOfDaggerfall/wodMountains.js';
import { decodeRegionPack } from '../../../src/world/worldOfDaggerfall/wodLocationPack.js';
import { FEATURES, checkFeature } from '../../../src/systems/features.js';
import { whereIs } from '../../../src/ui/settings/settingsMap.js';

const D = 'vendor/world-of-daggerfall/Locations/', sites = [], others = [];
for (const f of readdirSync(D)) { const r = decodeRegionPack(new Uint8Array(readFileSync(D + f))); for (let i = 0; i < r.count; i++) (WOD_MOUNTAIN_SITE.test(r.prefab[i]) ? sites : others).push({ prefabName: r.prefab[i], locationID: r.locationID[i] }); }

test('WOD MOUNTAINS: of the mod\'s own mountains a quarter stand in the ranges and an eighth elsewhere, every other site whole', () => {
  assert.ok(sites.length > 30000);
  const share = (c, range) => sites.filter((p) => mountainStands(p, c, range)).length / sites.length;
  for (const [c, range, want] of [['all', true, 1], ['less', true, 1 / 4], ['less', false, 1 / 8], ['few', true, 1 / 12], ['few', false, 1 / 24], ['none', true, 0], [undefined, true, 1 / 4]]) assert.ok(Math.abs(share(c, range) - want) < 0.012, `${c} ${range} ${share(c, range)}`);
  assert.ok(others.every((p) => mountainStands(p, 'none', false)), 'camps, farms, forts, rocks and roads are not touched');
  assert.ok(!others.some((p) => /LL_WOD_Mountain/.test(p.prefabName)));
});
test('WOD MOUNTAINS: a public room keeps them all, and the switch is where the wilderness is', () => {
  assert.match(readFileSync('src/world/worldOfDaggerfall/worldOfDaggerfall.js', 'utf8'), /ownWorld\(\) \? kit93Pref\('wodMountains'\) \?\? 'less' : 'all'/);
  const f = FEATURES.find((x) => x.id === 'dff-wod-mountains');
  assert.deepEqual(checkFeature(f), []); assert.equal(whereIs('feat:dff-wod-mountains')?.section?.id, 'encounters');
  assert.deepEqual(f.control.tiers.map((x) => x[0]).slice().sort(), [...MOUNTAIN_CHOICES].sort());
});
