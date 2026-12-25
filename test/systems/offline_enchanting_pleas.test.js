import '../modsOff.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLocalProfDoor } from '../../src/systems/professions/localProfDoor.js';
import { createProfBook } from '../../src/net/profBook.js';
import { reforgeEssence } from '../../src/net/temperLaw.js';
import { disenchantXp, essenceOf, piecePoints } from '../../src/net/alchemyLaw.js';
import { RECIPES } from '../../src/net/recipeLaw.js';
import { disenchantableOf } from '../../src/ui/professions/profPages.js';
import { PLEA_OUTCOME, PLEA_TYPE, resolvePleaResponse } from '../../src/systems/living/pleaHost.js';
import { stockTravelingMerchantTrunk } from '../../src/systems/living/travelingMerchant.js';
import { makePotion, potionRecipeKey, POTION_RECIPES } from '../../src/systems/potions.js';
import { maxFatigue } from '../../src/systems/statMods.js';
import { CLIMATES } from '../../src/formats/mapsTables.js';

const KEY = 'essence:arcane';
const store = (own) => ({ [KEY]: { material: KEY, own, bought: 0 } });

async function bench(own, items = []) {
  const rec = { tracks: {}, stores: store(own), carried: {} };
  const door = createLocalProfDoor({ items }, { getRecord: () => rec, saveRecord: () => {} });
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  const book = createProfBook({ door, storage, character: () => 'c1', now: () => Date.now(), turnMs: 0, offlineAnyGoods: true });
  await book.refresh({ force: true });
  return { rec, door, book, real: () => rec.stores[KEY]?.own ?? 0, shown: () => book.state.stores.get(KEY)?.own ?? 0 };
}

test('an offline disenchant gives the Essence and XP the station shows', async () => {
  const r = RECIPES.find((x) => essenceOf(piecePoints(x)) >= 5 && x.tier >= 2);
  const piece = { provenance: 'a'.repeat(16), recipe: r.id };
  const b = await bench(3, [piece]);
  const offer = disenchantableOf([piece], { book: b.book })[0];
  const res = await b.book.disenchant(piece.provenance);
  assert.equal(res.ok, true);
  assert.equal(res.data.essence, offer.essence);
  assert.equal(res.data.xp, disenchantXp(r, 0, essenceOf(offer.points), true));
  assert.equal(b.real(), 3 + offer.essence);
  assert.equal(b.shown(), b.real());
  assert.equal((await b.door.disenchant('c1', 'f'.repeat(16), 'r')).error, 'prof-no-piece');
});

test('an offline reforge takes its real price, and nothing when short', async () => {
  const b = await bench(41);
  assert.equal((await b.book.reforge('rare', 3)).ok, true);
  assert.equal(reforgeEssence('rare', 3), 40);
  assert.equal(b.real(), 1);
  assert.equal(b.shown(), 1);
  assert.equal((await b.book.reforge('magic', 0)).ok, false);
  assert.equal(b.real(), 1);
  assert.equal((await b.door.reforge('c1', 'legendary', 'r', 0)).ok, false);
});

test('a temper short of material takes none', async () => {
  const b = await bench(0);
  const r = RECIPES.find((x) => Math.ceil(x.inputs[0].n / 2) >= 2);
  const key = r.inputs[0].key;
  b.rec.stores[key] = { material: key, own: 1, bought: 0 };
  assert.equal((await b.door.temper('c1', r.id, 1, null, 'r')).ok, false);
  assert.equal(b.rec.stores[key].own, 1);
});

const potion = (name, n = 1) => ({ ...makePotion(potionRecipeKey(POTION_RECIPES.find((r) => r.name === name).ingredients)), stackCount: n });
const player = (items = [], goldPieces = 0) => ({
  level: 5, goldPieces, health: 20, maxHealth: 60, fatigue: 640, stats: { strength: 50, endurance: 50 }, skills: {}, items,
});
const help = (type, p) =>
  resolvePleaResponse({ plea: { type, requiredGold: 20, messageKey: 'x' }, playerEntity: p, regionIndex: 17, response: 'HELP', goldOffered: p.goldPieces, nowMinutes: 1 });

test('a plea takes one fitting potion, never something merely named like one', () => {
  const p = player([potion('healing', 8)]);
  const res = help(PLEA_TYPE.STRAY_HOUND_HANDLER, p);
  assert.equal(res.outcome, PLEA_OUTCOME.HELPED);
  assert.equal(res.goldSpent, 0);
  assert.equal(p.items[0].stackCount, 7);

  const kept = [
    { group: 'MiscItems', templateIndex: 4, name: 'Potion Recipe', shortName: 'Potion Recipe' },
    { group: 'Weapons', templateIndex: 120, name: 'Sword of Healing', equipSlot: 1 },
    { ...potion('healing'), questItem: true },
    { ...potion('healing'), locked: true },
    potion('restorePower'),
  ];
  for (const type of [PLEA_TYPE.STRAY_HOUND_HANDLER, PLEA_TYPE.PLAGUE_CURE]) {
    const q = player([...kept], 100);
    assert.equal(help(type, q).goldSpent, 20);
    assert.deepEqual(q.items, kept);
  }
  const sick = player([potion('healing'), potion('cureDisease')]);
  assert.equal(help(PLEA_TYPE.PLAGUE_CURE, sick).potionUsed, true);
  assert.deepEqual(sick.items, [potion('healing')]);
});

test('plea rewards give fatigue back to a real player', () => {
  const p = player([], 100);
  help(PLEA_TYPE.STREET_PREACHER, p);
  assert.equal(p.fatigue, maxFatigue(p));
  const q = player([], 100);
  help(PLEA_TYPE.STRAY_HOUND_HANDLER, q);
  assert.equal(q.fatigue, 640 + maxFatigue(q) / 4);
});

test('road merchants carry camping gear in the mountains only', () => {
  const camps = (climateIndex) =>
    stockTravelingMerchantTrunk({ climateIndex, playerEntity: { level: 5 }, rng: () => 0.5 }).items.filter((i) => i.templateIndex === 247 && i.stackCount === 3).length;
  for (const c of [CLIMATES.Mountain, CLIMATES.MountainWoods]) assert.equal(camps(c), 1);
  for (const c of [CLIMATES.Rainforest, CLIMATES.Swamp, CLIMATES.Subtropical, CLIMATES.Woodlands, CLIMATES.Desert]) assert.equal(camps(c), 0);
});
