// @ts-check
import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import {
  activeSkirmishAt,
  applyFirstPersonBattleResult,
  captureNoble,
  dailyArmiesAndSieges,
  disbandArmy,
  findRegionPath,
  hireMercenaries,
  marchArmy,
  monthlyArmies,
  raiseLevy,
  ransomPrisoner,
} from '../../../src/systems/realmSim/armies.js';
import { formMarriageAlliance } from '../../../src/systems/realmSim/alliances.js';
import { claimMantella, claimTotem } from '../../../src/systems/realmSim/numidium.js';
import { pack, unpack } from '../../../src/systems/realmSim/save.js';
import { create } from '../../../src/systems/realmSim/state.js';
import { dId } from '../../../src/systems/realmSim/titles.js';
import { checkVictory } from '../../../src/systems/realmSim/victory.js';
import { offerJoinBattlePrompt, scaleSkirmishEncounter } from '../../../src/systems/politics/skirmishBridge.js';
import {
  applyScenarioStart,
  clearGrandStrategyMods,
  getBaseGrandStrategyData,
  getGrandStrategyData,
  hotReloadGrandStrategyData,
  loadGrandStrategyModsFromDir,
  registerGrandStrategyMod,
  setModEnabled,
  validateGrandStrategyData,
} from '../../../src/systems/politics/grandStrategyData.js';
import { migratePoliticsPayload, POLITICS_SAVE_SCHEMA_VERSION } from '../../../src/systems/politics/politicsStorage.js';

const BESIDE = { 17: [19, 23], 19: [17, 20, 23], 20: [19, 23], 23: [17, 19, 20, 26], 26: [23] };

function makeBayState(seed = 0x2ea1) {
  const regions = [17, 19, 20, 23, 26];
  const lands = regions.map((r, idx) => ({
    r,
    seat: `${100 + idx * 10},100`,
    people: r,
    at: /** @type {[number, number]} */ ([100 + idx * 10, 100]),
    towns: [
      { k: `${100 + idx * 10},100`, p: r * 100 + 1 },
      { k: `${100 + idx * 10 + 2},102`, p: r * 100 + 2 },
    ],
  }));
  return create({ seed, day: 100, lands });
}

afterEach(() => {
  clearGrandStrategyMods();
});

describe('A) Field Armies, Sieges, Capture/Ransom & First-Person Skirmish Bridge', () => {
  it('raises Levies and hires Mercenary Companies, marches along Iliac Bay nodes, and deducts monthly upkeep', () => {
    const s = makeBayState();
    const h17 = s.titles[dId(17)].holder;
    s.chars[h17].gold = 1000;

    const levy = raiseLevy(s, h17, 17, 300);
    const mercs = hireMercenaries(s, h17, 17, 'iron_band');
    assert.ok(levy && mercs);
    assert.equal(s.armies.length, 2);
    assert.ok(s.chars[h17].gold < 1000, 'mercenary hire deducted gold');

    const path = findRegionPath(17, 26, BESIDE);
    assert.deepEqual(path, [17, 23, 26]);
    marchArmy(s, levy.id, 26, BESIDE);
    assert.deepEqual(levy.path, [23, 26]);

    // Step 5 days -> arrives at Wayrest (23)
    const ev = [];
    for (let i = 0; i < 5; i++) dailyArmiesAndSieges(s, { day: s.day + i, beside: BESIDE, holders: {}, men: {}, bound: [], busy: [], near: [], served: {}, named: {} }, ev);
    assert.equal(levy.region, 23, 'army arrived at intermediate node Wayrest');

    // Monthly upkeep deducts gold
    const goldBefore = s.chars[h17].gold;
    monthlyArmies(s, { day: s.day, beside: BESIDE, holders: {}, men: {}, bound: [], busy: [], near: [], served: {}, named: {} }, ev);
    assert.ok(s.chars[h17].gold < goldBefore, 'monthly army upkeep deducted gold');
    assert.equal(disbandArmy(s, mercs.id), true);
  });

  it('runs daily field battles & sieges driving War Score, draining Regional Control, and capturing/ransoming nobles', () => {
    const s = makeBayState();
    const h17 = s.titles[dId(17)].holder;
    const h20 = s.titles[dId(20)].holder;
    s.wars.push({ a: dId(17), b: dId(20), cause: 'claim', since: s.day, by: h17, score: 0 });

    const a1 = raiseLevy(s, h17, 20, 450);
    const a2 = raiseLevy(s, h20, 20, 250);
    const ev = [];
    dailyArmiesAndSieges(s, { day: s.day, beside: BESIDE, holders: {}, men: {}, bound: [], busy: [], near: [], served: {}, named: {} }, ev);
    assert.ok(s.wars[0].battles >= 1, 'opposing armies fought field battle');
    assert.ok(a1.men < 450 && a2.men < 250, 'both armies suffered casualties');

    // Remove defender army so attacker camps and sieges Sentinel (20)
    disbandArmy(s, a2.id);
    const ctrlBefore = s.control?.[20] ?? 80;
    for (let i = 0; i < 12; i++) {
      dailyArmiesAndSieges(s, { day: s.day + i, beside: BESIDE, holders: {}, men: {}, bound: [], busy: [], near: [], served: {}, named: {} }, ev);
    }
    assert.ok((s.control?.[20] ?? 80) < ctrlBefore, 'siege drained regional control');
    assert.ok(s.wars[0].score > 0, 'battle + siege drove war score');

    // Capture & Ransom noble (siege may already have captured h20!)
    s.chars[h20].gold = 600;
    if (!s.prisoners.some((p) => p.charId === h20)) captureNoble(s, h20, h17, 20, ev);
    assert.ok(s.prisoners.some((p) => p.charId === h20), 'noble captured in siege or battle');
    const captorGold = s.chars[h17].gold;
    assert.equal(ransomPrisoner(s, h20, ev), true);
    assert.equal(s.prisoners.length, 0);
    assert.ok(s.chars[h17].gold > captorGold, 'ransom transferred gold to captor');
  });

  it('offers Join Battle prompt and applies First-Person 3D skirmish victory back to War Score, Prestige & Dread', () => {
    const s = makeBayState();
    const h17 = s.titles[dId(17)].holder;
    const h20 = s.titles[dId(20)].holder;
    s.wars.push({ a: dId(17), b: dId(20), cause: 'claim', since: s.day, by: h17, score: 0 });
    raiseLevy(s, h17, 20, 350);
    raiseLevy(s, h20, 20, 320);

    const sk = activeSkirmishAt(s, 20);
    assert.ok(sk && sk.kind === 'battle');
    const scaled = scaleSkirmishEncounter(sk);
    assert.ok(scaled && scaled.enemyCount >= 3 && scaled.enemyCount <= 10);

    let prompted = null;
    offerJoinBattlePrompt(s, 20, {
      choose: (lines, opts) => { prompted = { lines, opts }; },
    });
    assert.ok(prompted && prompted.opts.length === 3);

    const houseBefore = Object.values(s.houses ?? {}).find((h) => h.region === 20)?.prestige ?? 0;
    const res = applyFirstPersonBattleResult(s, 20, { victory: true, kills: 6, side: 'attacker', playerId: 'P:0' });
    assert.equal(res.ok, true);
    assert.ok(res.warScoreDelta >= 30, 'player victory swung strategic war score');
    assert.ok(res.prestigeGain >= 100 && res.dreadGain > 0, 'granted Prestige & Dread');
    const houseAfter = Object.values(s.houses ?? {}).find((h) => h.region === 20)?.prestige ?? 0;
    assert.ok(houseAfter > houseBefore);
  });
});

describe('B) Victory Triggers (Hegemony, Diplomatic, Economic, Numidium) & Chronicle Epilogue', () => {
  it('triggers Hegemony, Diplomatic Dominance, Economic Monopoly, and Numidium Activation cleanly', () => {
    // 1. Numidium (Warp in the West)
    const s1 = makeBayState();
    claimTotem(s1, 17);
    claimMantella(s1, 17);
    const v1 = checkVictory(s1);
    assert.equal(v1?.kind, 'numidium');
    assert.equal(v1?.title, 'The Warp in the West');
    assert.equal(v1?.chronicle.length, 3);

    // 2. Hegemony (5 duchies)
    const s2 = makeBayState();
    const h17 = s2.titles[dId(17)].holder;
    for (const r of [19, 20, 23, 26]) s2.titles[dId(r)].holder = h17;
    const v2 = checkVictory(s2);
    assert.equal(v2?.kind, 'hegemony');

    // 3. Diplomatic Dominance (4 alliances + positive opinion)
    const s3 = makeBayState();
    const r17 = s3.titles[dId(17)].holder;
    for (const r of [19, 20, 23, 26]) {
      const hr = s3.titles[dId(r)].holder;
      formMarriageAlliance(s3, r17, hr, [r17, hr]);
      s3.opinions[`${hr}>${r17}`] = [{ why: 'wed', value: 45, since: s3.day }];
    }
    const v3 = checkVictory(s3);
    assert.equal(v3?.kind, 'diplomatic');

    // 4. Economic Monopoly
    const s4 = makeBayState();
    const e17 = s4.titles[dId(17)].holder;
    s4.chars[e17].gold = 10000;
    s4.estates = { 17: { mages: { loyalty: 80, influence: 60 }, fighters: { loyalty: 75, influence: 50 }, thieves: { loyalty: 70, influence: 40 }, temples: { loyalty: 80, influence: 50 } } };
    const v4 = checkVictory(s4);
    assert.equal(v4?.kind, 'economic');
  });
});

describe('C) CK3 Scenario Starts, Bookmarks & Save Schema Resilience', () => {
  it('initializes all 5 asymmetric starts and both bookmarks cleanly', () => {
    for (const factionId of ['daggerfall', 'wayrest', 'sentinel', 'orsinium', 'adventurer']) {
      for (const bookmarkId of ['3E405', '3E417']) {
        const s = makeBayState();
        const res = applyScenarioStart(s, { factionId, bookmarkId });
        assert.equal(res.faction.id, factionId);
        assert.equal(res.bookmark.id, bookmarkId);
        assert.equal(s.rules?.startFaction, factionId);
        if (bookmarkId === '3E417') assert.equal(s.numidium?.phase, 'totem_hunt');
        if (factionId === 'orsinium') assert.ok((s.ae?.[s.titles[dId(26)].holder] ?? 0) >= 35);
        if (factionId === 'daggerfall') assert.ok((s.control?.[17] ?? 80) < 80, 'Lysandus haunting control penalty applied');
        if (factionId === 'wayrest') assert.ok((s.hooks?.length ?? 0) >= 1, 'Wayrest starts with secret hooks');
      }
    }
  });

  it('migrates v1 legacy save payloads safely and rejects corrupted saves without crashing', () => {
    const s = makeBayState();
    const packed = pack(s);
    const v1Migrated = migratePoliticsPayload({ v: 1, savedAt: 1234, sim: packed });
    assert.ok(v1Migrated && v1Migrated.v === POLITICS_SAVE_SCHEMA_VERSION);
    assert.ok(unpack(v1Migrated.sim));
    assert.equal(migratePoliticsPayload({ garbage: true }), null);
    assert.equal(migratePoliticsPayload(null), null);
  });
});

describe('D) Data-Driven JSON Schema Validator, Mod Override Layer & Hot-Reload', () => {
  it('validates base JSONs, catches syntax/schema errors with exact line/path, and merges mod overrides by ID', () => {
    const base = getBaseGrandStrategyData();
    assert.equal(base.factions.length, 5);
    assert.equal(base.bookmarks.length, 2);
    assert.equal(base.houses.length, 8);
    assert.ok(base.dilemmas.length >= 33);

    // Invalid JSON syntax reports line number
    const badSyntax = validateGrandStrategyData('{\n  "factions": [\n    { bad }\n  ]\n}', { sourceName: 'broken.json' });
    assert.equal(badSyntax.ok, false);
    assert.ok(badSyntax.errors[0].line >= 1);

    // Invalid schema reports exact path
    const badSchema = validateGrandStrategyData({ factions: [{ id: '', region: 999 }] }, { sourceName: 'bad-schema.json' });
    assert.equal(badSchema.ok, false);
    assert.ok(badSchema.errors.some((e) => e.path === '$.factions[0].id'));
    assert.ok(badSchema.errors.some((e) => e.path === '$.factions[0].region'));

    // Valid mod override merges by ID without clobbering other fields
    const reg = registerGrandStrategyMod({
      id: 'rich-daggerfall',
      name: 'Rich Daggerfall Mod',
      data: { factions: [{ id: 'daggerfall', startingGold: 2500, modifiers: { tradeBonus: 0.5 } }] },
    });
    assert.equal(reg.ok, true);
    const df = getGrandStrategyData().factions.find((f) => f.id === 'daggerfall');
    assert.equal(df.startingGold, 2500);
    assert.equal(df.modifiers.tradeBonus, 0.5);
    assert.equal(df.modifiers.lysandusHaunting, true, 'untouched modifier preserved');

    // Disabling mod reverts cleanly
    setModEnabled('rich-daggerfall', false);
    assert.equal(getGrandStrategyData().factions.find((f) => f.id === 'daggerfall').startingGold, 750);

    // Runtime hot-reload command
    const reload = hotReloadGrandStrategyData('{"dilemmas":[{"id":"guild_ultimatum","title":"Custom Guild Crisis"}]}');
    assert.equal(reload.ok, true);
    assert.equal(getGrandStrategyData().dilemmas.find((d) => d.id === 'guild_ultimatum').title, 'Custom Guild Crisis');
  });

  it('loads and merges JSON mod packs directly from the mods/grand-strategy/ folder', async () => {
    const res = await loadGrandStrategyModsFromDir('mods/grand-strategy');
    assert.equal(res.ok, true, `mod folder errors: ${JSON.stringify(res.errors)}`);
    assert.ok(res.loaded.includes('iliac-golden-age'));
    const df = getGrandStrategyData().factions.find((f) => f.id === 'daggerfall');
    assert.equal(df.startingGold, 1100);
    const route = getGrandStrategyData().tradeRoutes.find((r) => r.id === 'df-wayrest');
    assert.equal(route.value, 72);
  });
});
