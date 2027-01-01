// @ts-check
import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import {
  NEUTRAL_GRAND_STRATEGY_MODS,
  getGrandStrategyMods,
  setCurrentPoliticsRegionProvider,
  setGrandStrategyModsProvider,
} from '../../../src/systems/politics/grandStrategyBridge.js';
import {
  clearAllPoliticsSlots,
  deletePoliticsSlot,
  listPoliticsSlots,
  loadPoliticsSlot,
  savePoliticsSlot,
} from '../../../src/systems/politics/politicsStorage.js';
import { createRealm } from '../../../src/systems/politics/realmSimPorts.js';
import { create } from '../../../src/systems/realmSim/state.js';
import { createScheduler } from '../../../src/systems/realmSim/scheduler.js';
import { hasPendingDilemma, resolveDilemma, triggerDilemma } from '../../../src/systems/realmSim/dilemmas.js';
import { roleOf } from '../../../src/systems/realmSim/council.js';
import { ensureEstates, shiftEstate } from '../../../src/systems/realmSim/estates.js';
import { shiftControl } from '../../../src/systems/realmSim/control.js';
import { imposeEmbargo } from '../../../src/systems/realmSim/trade.js';
import { pack, unpack } from '../../../src/systems/realmSim/save.js';
import { dId } from '../../../src/systems/realmSim/titles.js';
import { tavernMenuPrice, roomPrice } from '../../../src/systems/tavern.js';
import { stockShopShelf } from '../../../src/systems/shopStock.js';
import { BUILDING_TYPES } from '../../../src/world/buildingNames.js';
import { startCourt, lowerRepForCrime, CRIMES } from '../../../src/systems/court.js';
import { intermittentEnemySpawn } from '../../../src/systems/encounters.js';
import { runRealmSimSoak } from '../../../tools/realmSimSoak.mjs';

function makeRealmHost(overrides = {}) {
  const SObj = {
    day: 100,
    rec: {},
    ties: {},
    did: {},
    court: { tr: [1], hooks: {} },
    cr: { kw: [] },
    rs: { dr: 0 },
  };
  const places = new Map([
    ['100,100', { px: 100, py: 100, region: 17, type: 0, wild: false, name: 'Daggerfall' }],
    ['103,102', { px: 103, py: 102, region: 17, type: 1, wild: false, name: 'Aldingwall' }],
    ['106,104', { px: 106, py: 104, region: 17, type: 1, wild: false, name: 'Bhoriane' }],
    ['130,160', { px: 130, py: 160, region: 20, type: 0, wild: false, name: 'Sentinel' }],
    ['133,162', { px: 133, py: 162, region: 20, type: 1, wild: false, name: 'Antiphyllos' }],
  ]);
  const modals = [];
  const newsLog = [];
  let day = 100;
  const host = {
    o: {
      solo: true,
      realm: () => true,
      region: () => 17,
      regionName: (r) => (r === 17 ? 'Daggerfall' : 'Sentinel'),
      name: () => 'Hero',
      person: (p) => `Lord ${p % 99}`,
      busy: () => false,
      choose: (lines, options) => modals.push({ lines, options }),
    },
    S: () => SObj,
    place: (k) => places.get(k) ?? null,
    nameOf: (k) => places.get(k)?.name ?? k,
    today: () => day,
    rec: () => null,
    men: () => 150,
    mine: () => false,
    myTowns: () => [],
    lordName: (l) => `Lord ${l?.p ?? 0}`,
    lord: () => ({ p: 1 }),
    plain: (p) => `First Last${p % 10}`,
    news: (msg) => newsLog.push(msg),
    inRegion: (r) => [...places.values()].filter((p) => p.region === r),
    regions: () => [17, 20],
    tell: () => {},
    me: () => 'slot-test-1',
    list: () => {},
    addWar: () => false,
    spend: () => {},
    crown: () => ({
      seat: (r) => (r === 17 ? '100,100' : '130,160'),
      beside: (r) => (r === 17 ? [20] : [17]),
      begin: () => true,
    }),
    house: () => ({ person: () => 0, plotAgainst: () => {}, traitWords: () => '', rowsFor: () => [] }),
    courts: () => ({ bound: () => false }),
    annals: () => ({ kingDies: () => {}, write: () => {} }),
    ...overrides,
  };
  return {
    host,
    SObj,
    modals,
    newsLog,
    setDay: (d) => { day = d; },
    realm: createRealm(host),
  };
}

afterEach(() => {
  setGrandStrategyModsProvider(null);
  setCurrentPoliticsRegionProvider(null);
});

describe('1) Gameplay Bridge — Shops, Taverns, Encounters, Guards & Bounties', () => {
  it('connects Guild Loyalty and Trade Embargoes to shop/tavern pricing and shop item availability', () => {
    const baseAle = tavernMenuPrice(0);
    const baseRoom = roomPrice(2, { dayOfYear: 10 }, 10, { mercantile: 30, personality: 50 });

    setCurrentPoliticsRegionProvider(() => 17);
    setGrandStrategyModsProvider(() => ({
      ...NEUTRAL_GRAND_STRATEGY_MODS,
      shopPriceMult: 1.45,
      tavernPriceMult: 1.5,
      itemAvailabilityMult: 0.45,
      embargoCount: 2,
    }));

    assert.ok(tavernMenuPrice(0) >= baseAle, 'embargo + disloyal guild raises tavern drink price');
    assert.ok(roomPrice(2, { dayOfYear: 10 }, 10, { mercantile: 30, personality: 50 }) > baseRoom, 'embargo raises tavern room cost');

    // Deterministic stock comparison: normal availability vs embargoed scarcity
    let seqA = 0, seqB = 0;
    const rngA = () => ((++seqA * 37) % 100) / 100;
    const rngB = () => ((++seqB * 37) % 100) / 100;

    setGrandStrategyModsProvider(() => ({ ...NEUTRAL_GRAND_STRATEGY_MODS, itemAvailabilityMult: 1.0 }));
    const normalShelf = stockShopShelf({ buildingType: BUILDING_TYPES.Armorer, quality: 14 }, { level: 5, regionIndex: 17 }, { rolls: rngA });

    setGrandStrategyModsProvider(() => ({ ...NEUTRAL_GRAND_STRATEGY_MODS, itemAvailabilityMult: 0.45 }));
    const embargoShelf = stockShopShelf({ buildingType: BUILDING_TYPES.Armorer, quality: 14 }, { level: 5, regionIndex: 17 }, { rolls: rngB });

    assert.ok(embargoShelf.length < normalShelf.length, `embargo reduces shelf stock (${embargoShelf.length} < ${normalShelf.length})`);
  });

  it('connects Regional Control to wilderness and dungeon encounter rates', () => {
    const countSpawns = (inside, inDungeon, isResting, mults) => {
      setGrandStrategyModsProvider(() => ({ ...NEUTRAL_GRAND_STRATEGY_MODS, ...mults }));
      let hits = 0;
      for (let i = 0; i < 60; i++) {
        const rollVal = i / 60;
        const r = intermittentEnemySpawn(
          {
            gameMinutes: 0,
            skyMinutes: 720,
            inside,
            inLocationRect: false,
            inDungeon,
            isResting,
            enemyAlertActive: true,
            climateIndex: 231,
            dungeonType: inDungeon ? 0 : null,
            playerLevel: 5,
            regionIndex: 17,
          },
          () => rollVal,
        );
        if (r) hits++;
      }
      return hits;
    };

    const wildNormal = countSpawns(false, false, false, { banditSpawnMult: 1.0 });
    const wildLawless = countSpawns(false, false, false, { banditSpawnMult: 2.0 });
    assert.ok(wildLawless > wildNormal, `lawless control increases wilderness spawns (${wildLawless} > ${wildNormal})`);

    const dungNormal = countSpawns(true, true, true, { dungeonThreatMult: 1.0 });
    const dungLawless = countSpawns(true, true, true, { dungeonThreatMult: 1.6 });
    assert.ok(dungLawless > dungNormal, `lawless control increases dungeon ambush spawns (${dungLawless} > ${dungNormal})`);
  });

  it('connects Ruler Opinion, Dread, and Active Wars to guard hostility and court bounty penalties', () => {
    const mkPlayer = () => ({ legalRep: { 17: -10 }, goldPieces: 5000, items: [] });

    setGrandStrategyModsProvider(() => ({ ...NEUTRAL_GRAND_STRATEGY_MODS, bountyPenaltyMult: 1.0, guardHostilityBias: 0 }));
    const courtNormal = startCourt(mkPlayer(), 17, CRIMES.Assault, { rolls: () => 0.9, dfRand: () => 1 });

    setGrandStrategyModsProvider(() => ({ ...NEUTRAL_GRAND_STRATEGY_MODS, bountyPenaltyMult: 1.6, guardHostilityBias: 35, atWar: true, rulerDread: 80, rulerOpinion: -60 }));
    const courtHostile = startCourt(mkPlayer(), 17, CRIMES.Assault, { rolls: () => 0.9, dfRand: () => 1 });

    assert.ok(courtHostile && courtNormal && courtHostile.fine > courtNormal.fine, `hostile/wartime ruler increases court fine (${courtHostile?.fine} > ${courtNormal?.fine})`);

    const pNormal = mkPlayer();
    setGrandStrategyModsProvider(() => ({ ...NEUTRAL_GRAND_STRATEGY_MODS, guardHostilityBias: 0 }));
    lowerRepForCrime(pNormal, 17, CRIMES.Theft, { curfew: true });

    const pHostile = mkPlayer();
    setGrandStrategyModsProvider(() => ({ ...NEUTRAL_GRAND_STRATEGY_MODS, guardHostilityBias: 30 }));
    lowerRepForCrime(pHostile, 17, CRIMES.Theft, { curfew: true });

    assert.ok(pHostile.legalRep[17] < pNormal.legalRep[17], 'guard hostility bias increases legal rep penalty');
  });

  it('computes live grandStrategyMods from RealmSim estates, embargoes, control, ruler opinion/dread, and wars', () => {
    const { realm } = makeRealmHost();
    const s = realm.state;
    assert.ok(s, 'realm initialized');
    imposeEmbargo(s, 17, 20, 360);
    shiftEstate(s, 17, 'mages', -35, 20);
    shiftControl(s, 17, -50);
    const holderId = s.titles[dId(17)].holder;
    s.chars[holderId].dread = 75;
    s.wars.push({ a: dId(17), b: dId(20), cause: 'claim', since: s.day, by: holderId });

    const mods = realm.grandStrategyMods(17);
    assert.ok(mods.shopPriceMult > 1.1, 'embargo + low guild loyalty raises shopPriceMult');
    assert.ok(mods.tavernPriceMult > 1.1, 'embargo + low guild loyalty raises tavernPriceMult');
    assert.ok(mods.itemAvailabilityMult < 0.9, 'embargo reduces itemAvailabilityMult');
    assert.ok(mods.banditSpawnMult > 1.4, 'low control raises banditSpawnMult');
    assert.ok(mods.dungeonThreatMult > 1.2, 'low control raises dungeonThreatMult');
    assert.ok(mods.bountyPenaltyMult >= 1.4, 'high dread + war raises bountyPenaltyMult');
    assert.ok(mods.guardHostilityBias > 15, 'high dread + war raises guardHostilityBias');
    assert.equal(mods.atWar, true);
    assert.equal(mods.embargoCount, 1);
  });
});

describe('2) Interactive CK3 Dilemmas & Sim Clock Pause', () => {
  it('pauses the scheduler while a dilemma is pending and resumes immediately after resolution', () => {
    const lands = [
      { r: 17, seat: '100,100', people: 17, at: [100, 100], towns: [{ k: '100,100', p: 101 }, { k: '103,102', p: 102 }, { k: '106,104', p: 103 }] },
    ];
    const s = create({ seed: 0x1234, day: 10, lands });
    const sched = createScheduler({
      state: () => s,
      snapshot: (day) => ({ day, holders: {}, men: {}, beside: {}, bound: [], busy: [], near: [17], served: {}, named: {}, interactiveDilemmas: false }),
    });

    const dl = triggerDilemma(s, 'council_demand', 17, null, 'P:0');
    assert.ok(dl && hasPendingDilemma(s));
    assert.equal(sched.paused, true, 'scheduler auto-pauses when dilemma is pending');

    sched.come(25);
    sched.run(Infinity);
    assert.equal(s.day, 10, 'sim day must not advance while dilemma is unanswered');

    const res = resolveDilemma(s, dl.id, 'grant', null, 'P:0');
    assert.equal(res.ok, true);
    assert.equal(sched.paused, false, 'scheduler unpauses once dilemma is resolved');
    assert.equal(roleOf(s, dl.liegeId, dl.actorId), dl.role, 'grant choice appointed vassal to council');

    sched.run(Infinity);
    assert.equal(s.day, 25, 'sim clock catches up cleanly after unpausing');
  });

  it('presents interactive dilemma modal via o.choose in realmSimPorts and resolves all 3 dilemma kinds', () => {
    const { realm, modals, newsLog } = makeRealmHost();
    assert.ok(realm.state);

    for (const kind of ['council', 'secret', 'guild']) {
      const msg = realm.force('dilemma', kind);
      assert.match(msg, /Triggered CK3 dilemma/);
      assert.equal(realm.paused, true, `${kind} dilemma pauses realm clock`);
      assert.equal(modals.length, 1, `${kind} dilemma opened interactive choice modal`);

      const modal = modals.pop();
      assert.ok(modal.options.length === 3);
      modal.options[0].act();

      assert.equal(realm.paused, false, `${kind} dilemma unpaused realm clock after choice`);
    }
    assert.ok(newsLog.length >= 3, 'each dilemma resolution emitted player feedback');
    assert.ok(ensureEstates(realm.state, 17).mages.loyalty > 50, 'guild concession boosted estate loyalty');
  });
});

describe('3) Save/Load Persistence (IndexedDB/localStorage) & Clean New-World Reset', () => {
  it('persists full political state per save slot and supports clean new-world reset', async () => {
    await clearAllPoliticsSlots();
    const { realm, SObj } = makeRealmHost();
    const s = realm.state;
    assert.ok(s);

    imposeEmbargo(s, 17, 20, 360);
    shiftEstate(s, 17, 'fighters', -20, 15);
    shiftControl(s, 17, -30);
    triggerDilemma(s, 'guild_ultimatum', 17, null, 'P:slot-test-1');

    const packed = pack(s);
    await savePoliticsSlot('hero-slot-1', packed);
    const slots = await listPoliticsSlots();
    assert.ok(slots.includes('hero-slot-1'));

    const loadedRaw = await loadPoliticsSlot('hero-slot-1');
    const loaded = unpack(loadedRaw);
    assert.ok(loaded);
    assert.equal(loaded.trade.embargoes.length, 1);
    assert.equal(loaded.control[17], s.control[17]);
    assert.equal(loaded.estates[17].fighters.loyalty, s.estates[17].fighters.loyalty);
    assert.equal(loaded.pendingDilemmas.length, 1);

    // Clean new-world reset wipes old state & creates fresh seed
    const oldSeed = s.seed;
    const resetOk = realm.resetWorld(0x9999, 'hero-slot-1');
    assert.equal(resetOk, true);
    assert.notEqual(realm.state.seed, oldSeed);
    assert.equal(realm.state.seed, 0x9999);
    assert.equal(realm.state.pendingDilemmas?.length ?? 0, 0);
    assert.ok(SObj.sim, 'modSaveData sim updated with fresh world');

    await deletePoliticsSlot('hero-slot-1');
    await clearAllPoliticsSlots();
  });
});

describe('4) 10-Year Headless CLI Soak Test (3,650 Daily Ticks)', () => {
  it('simulates 3,650 consecutive daily ticks with 0 NaNs, 0 deadlocked wars, and bounded memory', () => {
    const res = runRealmSimSoak({ years: 10, seed: 0x2ea1, triggerDilemmas: true });
    assert.equal(res.ok, true, `Soak test failed: ${res.failures.join('; ')}`);
    assert.equal(res.totalDays, 3650);
    assert.ok(res.dilemmasResolved >= 9, `dilemmas exercised during soak (${res.dilemmasResolved})`);
    assert.ok(res.maxWarAge <= 420, `no deadlocked wars (max war age ${res.maxWarAge}d)`);
  });
});
