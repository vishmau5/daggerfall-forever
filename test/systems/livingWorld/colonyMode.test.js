// @ts-check
// RIMWORLD / DWARF FORTRESS COLONY MODE UNIT TESTS
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resetColonies,
  ensureColony,
  colonyOf,
  listColonies,
  foundSettlement,
  setWorkPriority,
  setScheduleBlock,
  toggleDraft,
  setZone,
  setRation,
  estimateDailyProduction,
  tickColonyDay,
  issueColonyOrder,
  colonyAlerts,
  inspectColonist,
  supplyColonistMood,
  snapshotColonies,
  restoreColonies,
} from '../../../src/systems/livingWorld/colonyMode.js';
import { resetDfMinds, mindOf, pushThought } from '../../../src/systems/livingWorld/dfNpcMind.js';
import { resetDfWorldEvents, maybeStartStrangeMood } from '../../../src/systems/livingWorld/dfWorldEvents.js';

test('Colony Mode: Work priorities, Schedule, Draft, Zones, Rations & Daily Tick feed DF minds', () => {
  resetColonies();
  resetDfMinds();
  resetDfWorldEvents();

  const col = ensureColony({
    townKey: '100,200',
    townName: 'Daggerfall Keep',
    residents: [
      { id: 'c1', name: 'Alaric', job: 'blacksmith' },
      { id: 'c2', name: 'Bram', job: 'farmer' },
    ],
    day: 1,
  });
  assert.equal(col.colonists.length, 2);

  assert.equal(setWorkPriority('100,200', 'c1', 'smith', 1), 1);
  assert.equal(setScheduleBlock('100,200', 'c1', 'eve', 'rec'), 'rec');
  assert.equal(setZone('100,200', 'c1', 'Town Walls'), 'Town Walls');
  assert.equal(setRation('100,200', 'c1', 'Lavish'), 'Lavish');

  const d0 = estimateDailyProduction(col);
  assert.ok(d0.silver > 0);

  // Drafting increases defense and marks colonist drafted
  assert.equal(toggleDraft('100,200', 'c2'), true);
  const d1 = estimateDailyProduction(col);
  assert.ok(d1.defense > d0.defense);
  assert.equal(toggleDraft('100,200', 'c2'), false);

  // Daily tick advances stockpiles and records lavish meal / rec thoughts
  const delta = tickColonyDay('100,200', 2);
  assert.ok(delta);
  assert.ok(mindOf('c1')?.thoughts.some((t) => t.tag === 'lavish_meal'));
  assert.ok(mindOf('c1')?.thoughts.some((t) => t.tag === 'recreation'));

  // Orders & Buildings
  const feast = issueColonyOrder('100,200', 'feast', 2);
  assert.equal(feast.ok, true);
  const gran = issueColonyOrder('100,200', 'build_granary', 2);
  assert.equal(gran.ok, true);
  assert.equal(col.buildings.granary, 1);

  // Alerts + Strange Mood supply + Inspector
  pushThought('c2', { tag: 'panic', label: 'panicked during a raid', delta: 120, day: 2 });
  maybeStartStrangeMood({ artisanId: 'c1', artisanName: 'Alaric', townKey: '100,200', day: 2, force: true });
  const alerts = colonyAlerts(col, 2);
  assert.ok(alerts.some((a) => a.label.includes('Break:')));
  assert.ok(alerts.some((a) => a.label.includes('Strange Mood:')));

  const sheet = inspectColonist('100,200', 'c1', 2);
  assert.ok(sheet?.narrative.includes('Alaric'));
  assert.ok(sheet?.strangeMood);

  col.stock.silver = 400;
  const sup = supplyColonistMood('100,200', 'c1', 2);
  assert.equal(sup.ok, true);

  // Save/Restore
  const snap = snapshotColonies();
  resetColonies();
  assert.equal(colonyOf('100,200'), null);
  restoreColonies(snap);
  assert.equal(colonyOf('100,200')?.buildings.granary, 1);
});

test('Colony Mode: Create Bandit Camp makes player enemy of lord of the land; Ally Camp stays peaceful', async () => {
  resetColonies();
  resetDfMinds();
  resetDfWorldEvents();

  const { createTownPolitics } = await import('../../../src/systems/politics/townPolitics.js');
  const places = [
    { px: 100, py: 200, region: 17, name: 'Daggerfall', type: 'TownCity', pop: 500 },
    { px: 110, py: 205, region: 17, name: 'Gothway Garden', type: 'TownVillage', pop: 120 },
  ];
  const said = [];
  const tp = createTownPolitics({
    solo: true,
    on: () => true,
    day: () => 5,
    minute: () => 600,
    places: () => places,
    here: () => ({ px: 110, py: 205 }),
    outdoors: () => true,
    busy: () => false,
    region: () => 17,
    who: () => 'hero-1',
    name: () => 'Hero',
    level: () => 5,
    personality: () => 50,
    speech: () => 50,
    gold: () => 500,
    pay: () => true,
    give: () => {},
    say: (msg) => said.push(msg),
    choose: () => {},
    person: (seed) => `Alden ${seed % 99}`,
    regionName: () => 'Daggerfall',
    rulesRegion: () => false,
    drawn: () => false,
  });

  // Neutral before founding
  assert.notEqual(tp.stance(110, 205), 'enemy');
  const land = tp.landLord(110, 205);
  assert.ok(land && land.townKey === '110,205');

  // Ally Camp does not provoke the lord
  const ally = foundSettlement({
    type: 'ally_camp',
    townName: 'Greenwatch Outpost',
    region: land.region,
    regionName: land.regionName,
    hostTownKey: land.townKey,
    lordName: land.lordName,
    day: 5,
  });
  assert.equal(ally.type, 'ally_camp');
  assert.equal(ally.hostileToLord, false);
  assert.notEqual(tp.stance(110, 205), 'enemy');

  // Bandit Camp in the land makes the player an enemy of the lord of the land
  const bandit = foundSettlement({
    type: 'bandit_camp',
    townName: 'Redfang Hideout',
    region: land.region,
    regionName: land.regionName,
    hostTownKey: land.townKey,
    lordName: land.lordName,
    day: 5,
    onBanditHostility: (info) => tp.onBanditCampFounded({ px: 110, py: 205, campName: info.townName }),
  });
  assert.equal(bandit.type, 'bandit_camp');
  assert.equal(bandit.hostileToLord, true);
  assert.equal(tp.stance(110, 205), 'enemy');
  assert.ok(said.some((s) => s.includes('Redfang Hideout')));
  assert.equal(listColonies().length, 2);

  // Snapshot & restore preserves settlement types and hostility
  const snap = snapshotColonies();
  resetColonies();
  restoreColonies(snap);
  const restored = colonyOf(bandit.townKey);
  assert.equal(restored?.type, 'bandit_camp');
  assert.equal(restored?.hostileToLord, true);
  assert.equal(colonyOf(ally.townKey)?.type, 'ally_camp');
});

test('Tamriel-wide parity: Town Politics, Realm Sim, and Bandit Camp enmity work in outer provinces (e.g. Skyrim/Cyrodiil/Morrowind)', async () => {
  resetColonies();
  resetDfMinds();
  resetDfWorldEvents();

  const { createTownPolitics } = await import('../../../src/systems/politics/townPolitics.js');
  const outerPlaces = [
    { px: 1180, py: 220, region: 64, name: 'Solitude', type: 0, pop: 600 },
    { px: 1240, py: 260, region: 64, name: 'Whiterun', type: 1, pop: 450 },
    { px: 1450, py: 420, region: 70, name: 'Imperial City', type: 0, pop: 900 },
    { px: -40, py: 610, region: 66, name: 'Alinor', type: 0, pop: 550 },
  ];
  const tp = createTownPolitics({
    solo: true,
    on: () => true,
    realm: () => true,
    day: () => 10,
    minute: () => 600,
    places: () => outerPlaces,
    here: () => null,
    outdoors: () => true,
    busy: () => false,
    region: () => 64,
    who: () => 'hero-outer',
    name: () => 'Dragonborn',
    level: () => 10,
    personality: () => 50,
    speech: () => 50,
    gold: () => 500,
    pay: () => true,
    give: () => {},
    say: () => {},
    choose: () => {},
    person: (seed) => `Jarl ${seed % 99}`,
    regionName: (r) => ({ 64: 'Skyrim', 70: 'Cyrodiil', 66: 'Sumurset Isle' }[r] ?? 'Tamriel'),
    rulesRegion: () => false,
    drawn: () => false,
  });

  // Realm simulation includes outer provinces (64 Skyrim, 70 Cyrodiil, 66 Sumurset Isle)
  tp.panelCtrl();
  const sim = tp.realm.state;
  assert.ok(sim, 'Realm simulation initializes for outer Tamriel provinces');
  assert.ok(sim.titles['d.64'], 'Skyrim (region 64) duchy exists in Realm Sim');
  assert.ok(sim.titles['d.70'], 'Cyrodiil (region 70) duchy exists in Realm Sim');
  assert.ok(sim.titles['d.66'], 'Sumurset Isle (region 66) with negative px exists in Realm Sim');

  // Bandit Camp in Skyrim makes player enemy of Skyrim's lord (Whiterun / Solitude)
  const skyLand = tp.landLord(1235, 255);
  assert.ok(skyLand && skyLand.townKey === '1240,260');
  const camp = foundSettlement({
    type: 'bandit_camp',
    townName: 'Bleakwind Camp',
    region: skyLand.region,
    regionName: skyLand.regionName,
    hostTownKey: skyLand.townKey,
    lordName: skyLand.lordName,
    day: 10,
    onBanditHostility: (info) => tp.onBanditCampFounded({ px: 1235, py: 255, campName: info.townName }),
  });
  assert.equal(camp.hostileToLord, true);
  assert.equal(tp.stance(1240, 260), 'enemy');
  assert.equal(tp.stance(1180, 220), 'enemy');
});
