// ULTIMATE-ITEMS (Daggerfall Ultimate): WHAT THIS VERSION ADDS CAN BE HANDED TO A FRIEND. Every item that comes from another
// player's game - a trade, a drop, a shared chest, corpse or shelf - is asked of the item law (systems/item/itemLaw.js), and a
// list with one unlawful record in it is refused whole. The place-anywhere pieces, the seeds and crops, the Royal Ballista and the
// Grappling Hook were each registered without the group they are made in, so a friend's game refused every one of them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { itemFindings } from '../../../src/systems/item/itemLaw.js';
import { validLootItem, validLootList } from '../../../src/systems/loot/loot.js';
import { GEAR_PIECES, createGearItem } from '../../../src/systems/gear/placeGear.js';
import { createBallista, createGrapplingHook } from '../../../src/combat/bunnyfall/heavyGear/heavyGear.js';
import { makeHead, installHeadIcons } from '../../../src/mods/forts/people/fortHeads.js';
import { createToxicPoisonFlask } from '../../../src/systems/alchemy/alchemyEngine.js';
import { AETHERIC_RECORDS, mintAetheric } from '../../../src/systems/aetheric.js';
import { GILDED_RECORDS, mintGilded } from '../../../src/systems/gilded.js';

const wire = (it) => JSON.parse(JSON.stringify(it));

test('ULTIMATE-ITEMS: each one is lawful in the pack and lands as itself off the wire, and a chest of them all lands whole', () => {
  installHeadIcons();   // the fort lords' heads: their template, as the world registers it
  const items = [
    ...GEAR_PIECES.map((p) => createGearItem(p.t, p.kind === 'seed' || p.kind === 'crop' || p.kind === 'build' ? 3 : 1)),
    ...[0, 2, 4].map((material) => createBallista({ material })), createGrapplingHook(),
    makeHead('Cutterface', false, 1234), makeHead('Gorbash', true, 5678),
    createToxicPoisonFlask(), createToxicPoisonFlask({ potent: true }),
    ...AETHERIC_RECORDS.map((r) => mintAetheric(r)), ...GILDED_RECORDS.map((r) => mintGilded(r)),
  ];
  assert.ok(items.length > 70 && items.every(Boolean));
  for (const it of items) {
    const name = `${it.name ?? it.longName} (${it.templateIndex})`;
    assert.deepEqual(itemFindings(it), [], name);
    const got = validLootItem(wire(it));
    assert.ok(got, `${name} is refused by a friend's game`);
    assert.deepEqual([got.templateIndex, got.group, got.stackCount ?? 1], [it.templateIndex, it.group, it.stackCount ?? 1], name);
  }
  for (let i = 0; i < items.length; i += 30) assert.equal(validLootList(wire(items.slice(i, i + 30)))?.length, items.slice(i, i + 30).length);
});
