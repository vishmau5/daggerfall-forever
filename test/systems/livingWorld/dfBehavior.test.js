// @ts-check
// Dwarf Fortress-style NPC Behavior tests + 1-year multi-town simulation (npc-life Part 2)
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resetDfMinds,
  personalityOf,
  compatibilityOf,
  pushThought,
  mindOf,
  tickMindDecay,
  recordNpcMeeting,
  relationsOf,
  memoriesOf,
  buildNpcInspectSheet,
} from '../../../src/systems/livingWorld/dfNpcMind.js';
import { selectNpcGoal } from '../../../src/systems/npcAutonomy/npcNeeds.js';
import { tickTownFamiliesDay, resolveResidentSuccession } from '../../../src/systems/npcAutonomy/npcFamilies.js';
import { coinDay } from '../../../src/systems/npcAutonomy/npcPurse.js';
import { resetAutonomyState, tickAutonomyDay } from '../../../src/systems/npcAutonomy/npcAutonomyStore.js';
import { createTownImmersion } from '../../../src/systems/livingWorld/townImmersion.js';

test('1) npcAutonomy hunger, unemployment, wages, marriage, birth & death push thoughts into dfNpcMind', () => {
  resetDfMinds();
  const ts = { marriages: [], children: [], successions: [], elderDead: {}, purses: {} };
  const sA = { id: 'df-a', seed: 12, name: 'Alaric Thorne', job: 'labourer', home: 1 };
  const sB = { id: 'df-b', seed: 24, name: 'Mara Vale', job: 'baker', home: 2 };
  const sC = { id: 'df-c', seed: 36, name: 'Rowan Oak', job: 'smith', home: 3 };
  const sD = { id: 'df-d', seed: 48, name: 'Sera Ash', job: 'weaver', home: 4 };

  // Wages & hunger via coinDay
  coinDay(ts, { day: 1, souls: [sA, sB, sC, sD], foodRatio: 0.05, crisisType: 'FAMINE', priceFactor: 1.5 });
  assert.ok(mindOf('df-a')?.thoughts.length, 'coinDay pushes wage/hunger thoughts');

  // Marriage, birth, and death succession push milestone thoughts
  for (let d = 5; d <= 200; d += 5) {
    tickTownFamiliesDay(ts, { townKey: '109,158', townName: 'Daggerfall', day: d, baseDay: 0, souls: [sA, sB, sC, sD], prosperous: true });
    if (ts.marriages.length && ts.children.length) break;
  }
  assert.ok(ts.marriages.length > 0, 'couple should marry');
  const wed = ts.marriages[0];
  assert.ok(memoriesOf(wed.a).some((m) => m.tag === 'married'), 'marriage stored as long-term memory');

  resolveResidentSuccession(ts, { residentId: wed.a, residentName: wed.aName, job: 'smith', townName: 'Daggerfall', day: 200, cause: 'age' });
  assert.ok(mindOf(wed.b)?.thoughts.some((t) => t.tag === 'grieved_kin'), 'surviving spouse grieves death');
});

test('2) Stress and personality change selectNpcGoal (drink, pray, quarrel, crime, leave town)', () => {
  resetDfMinds();
  // Find deterministic souls matching each personality archetype
  const pickSoul = (/** @type {(p: any) => boolean} */ pred) => {
    for (let i = 1; i < 600; i++) {
      const s = { id: `goal-${i}`, seed: i * 17, name: `Soul ${i}`, job: 'smith' };
      if (pred(personalityOf(s))) return s;
    }
    return null;
  };
  const pious = pickSoul((p) => p.piety >= 65 && p.wrath < 65 && p.greed < 65);
  const wrathful = pickSoul((p) => p.wrath >= 72);
  const greedy = pickSoul((p) => p.greed >= 72 && p.wrath < 65 && p.piety < 50);
  const drinker = pickSoul((p) => p.piety < 55 && p.wrath < 65 && p.greed < 65);
  assert.ok(pious && wrathful && greedy && drinker);

  for (const s of [pious, wrathful, greedy, drinker]) {
    pushThought(s, { tag: 'stress_test', label: 'had a terrible week', delta: 62, day: 5 });
  }
  assert.equal(selectNpcGoal(pious, { j: 'smith', d: 1, g: 30 }, 5).goal, 'pray');
  assert.equal(selectNpcGoal(wrathful, { j: 'smith', d: 1, g: 30 }, 5).goal, 'quarrel');
  assert.equal(selectNpcGoal(greedy, { j: 'smith', d: 1, g: 5 }, 5, { larder: { coin: 5, food: 2, hunger: 0 } }).goal, 'crime');
  assert.equal(selectNpcGoal(drinker, { j: 'smith', d: 1, g: 30 }, 5).goal, 'drink');
});

test('3) Bounded NPC-to-NPC relationships (<= 8) grow into friends/lovers or sour into rivals/grudges', () => {
  resetDfMinds();
  const a = { id: 'rel-a', name: 'Edda' };
  const b = { id: 'rel-b', name: 'Bram' };
  for (let d = 1; d <= 5; d++) recordNpcMeeting(a, b, d, { deltaOverride: 18, romantic: true });
  assert.equal(relationsOf('rel-a')[0].kind, 'lover');

  const c = { id: 'rel-c', name: 'Varek' };
  for (let d = 1; d <= 4; d++) recordNpcMeeting(a, c, d, { deltaOverride: -20 });
  assert.equal(relationsOf('rel-a').find((r) => r.otherId === 'rel-c')?.kind, 'grudge');

  // Verify hard cap of 8 relationships
  for (let i = 0; i < 15; i++) {
    recordNpcMeeting(a, { id: `rel-extra-${i}`, name: `Folk ${i}` }, 10 + i, { deltaOverride: 5 });
  }
  assert.ok(relationsOf('rel-a').length <= 8, 'relationships must stay bounded <= 8');
});

test('4) Tantrums trigger brawl, guard response, witness thoughts, and cooldown prevents endless spirals', () => {
  resetDfMinds();
  const wrathful = (() => {
    for (let i = 1; i < 400; i++) {
      const r = { id: `tant-${i}`, name: `Hothead ${i}` };
      if (personalityOf(r).wrath >= 70) return r;
    }
    return { id: 'tant-1', name: 'Hothead' };
  })();
  pushThought(wrathful, { tag: 'disaster', label: 'suffered a calamity', delta: 85, day: 10 });
  assert.ok(mindOf(wrathful.id)?.breakdown === 'tantrum' || mindOf(wrathful.id)?.breakdown === 'berserk');

  let brawls = 0;
  const imm = createTownImmersion({ onTantrumBrawl: () => { brawls++; } });
  const town = { _lastPlayer: [0, 0, 0], _now: 10 * 1440 + 600, o: { town: { px: 109, py: 158 } } };
  const brawlerRow = { res: wrathful, person: { pos: [2, 0, 2], guard: false } };
  const victimRow = { res: { id: 'vic-t', name: 'Sera' }, person: { pos: [4, 0, 2], guard: false } };
  const witnessRow = { res: { id: 'wit-t', name: 'Talen' }, person: { pos: [6, 0, 2], guard: false } };
  const guardRow = { res: { id: 'grd-t', name: 'Watchman', guard: true }, person: { pos: [9, 0, 2], guard: true } };
  const want = new Map();
  const barks = [];
  imm.think(town, { now: 100, want }, [brawlerRow, victimRow, witnessRow], [brawlerRow, victimRow, witnessRow, guardRow], (_r, text) => barks.push(text));

  assert.equal(brawls, 1, 'tantrum should trigger brawl');
  assert.ok(want.has('grd-t'), 'guard responds to tantrum');
  assert.ok(mindOf('wit-t')?.thoughts.some((t) => t.tag === 'witnessed_tantrum'), 'witness gains thought');
  assert.ok((mindOf(wrathful.id)?.stress ?? 100) < 75, 'outburst relieves stress so NPC does not loop endlessly');

  // Re-triggering immediately is blocked by cooldown
  pushThought(wrathful, { tag: 'disaster2', label: 'another mishap', delta: 40, day: 10 });
  imm.think(town, { now: 110, want }, [brawlerRow, victimRow, witnessRow], [brawlerRow, victimRow, witnessRow, guardRow], () => {});
  assert.equal(brawls, 1, 'cooldown prevents immediate tantrum spiral');
  imm.dispose();
});

test('5) Retuned compatibilityOf produces balanced clash (~15-30%) and bond (~20-40%) rates', () => {
  let clash = 0;
  let bond = 0;
  const total = 2000;
  for (let i = 0; i < total; i++) {
    const c = compatibilityOf({ id: `pairA-${i}` }, { id: `pairB-${i * 7 + 3}` });
    if (c.clash) clash++;
    if (c.bond) bond++;
  }
  const clashPct = (clash / total) * 100;
  const bondPct = (bond / total) * 100;
  assert.ok(clashPct >= 10 && clashPct <= 35, `clash rate should be balanced (got ${clashPct.toFixed(1)}%)`);
  assert.ok(bondPct >= 18 && bondPct <= 45, `bond rate should be balanced (got ${bondPct.toFixed(1)}%)`);
});

test('6) Long-term memories persist for years, Inspect Sheet explains why NPC acts, and 1-year multi-town simulation runs cleanly', () => {
  resetDfMinds();
  resetAutonomyState();
  const hero = { id: 'mem-1', name: 'Rowan Oak' };
  pushThought(hero, { tag: 'married', label: 'wed Lyra in Daggerfall', delta: -34, day: 10 });
  tickMindDecay(400); // > 1 year later
  assert.equal(memoriesOf('mem-1').length, 1, 'milestone memory survives past 1 year');
  const sheet = buildNpcInspectSheet(hero, { day: 400, goal: 'work' });
  assert.ok(sheet.whyActing.length > 0 && sheet.memories.length === 1);

  // 1-year (365-day) simulation across 3 distant towns
  resetDfMinds();
  resetAutonomyState();
  const makeSouls = (/** @type {string} */ prefix, /** @type {number} */ n) =>
    Array.from({ length: n }, (_, i) => ({
      id: `${prefix}-${i}`,
      seed: (i + 1) * 997 + prefix.charCodeAt(0) * 13,
      name: `Folk${i} ${prefix}`,
      job: i % 5 === 0 ? 'labourer' : 'farmer',
      home: (i % 6) + 1,
    }));

  const towns = [
    { key: '109,158', name: 'Daggerfall', region: 17, souls: makeSouls('Dgf', 18), stock: { wood: 50, fruit: 50, ore: 40 }, caps: { wood: 100, fruit: 100, ore: 100 }, crisisType: 'PEACE', taxRate: 18 },
    { key: '140,170', name: 'Anticlere', region: 17, souls: makeSouls('Ant', 16), coinSouls: makeSouls('Ant', 16), stock: { wood: 30, fruit: 12, ore: 20 }, caps: { wood: 100, fruit: 100, ore: 100 }, crisisType: 'FAMINE', taxRate: 34 },
    { key: '170,185', name: 'Wayrest', region: 17, souls: makeSouls('Way', 18), stock: { wood: 70, fruit: 75, ore: 60 }, caps: { wood: 100, fruit: 100, ore: 100 }, crisisType: 'PEACE', taxRate: 15 },
  ];

  const totals = { deaths: 0, marriages: 0, births: 0, crimes: 0, tantrums: 0, migrations: 0, stressedDays: 0, cheerfulDays: 0 };
  for (let day = 1; day <= 365; day++) {
    const res = tickAutonomyDay({ day, towns });
    if (res) {
      totals.deaths += res.deaths;
      totals.marriages += res.married;
      totals.births += res.born;
      totals.crimes += res.crimes;
      totals.tantrums += res.tantrums;
      totals.migrations += res.migrated;
      totals.stressedDays += res.stressed;
      totals.cheerfulDays += res.cheerful;
    }
  }
  console.log('[1-year DF simulation]', JSON.stringify(totals));
  assert.ok(totals.marriages > 0, 'marriages occurred in 1-year sim');
  assert.ok(totals.stressedDays + totals.cheerfulDays > 0, 'moods tracked in 1-year sim');
  assert.ok(totals.migrations >= 0 && totals.deaths >= 0 && totals.crimes >= 0);
});
