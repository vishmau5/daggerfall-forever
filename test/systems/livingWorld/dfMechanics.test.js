// @ts-check
// DWARF FORTRESS-INSPIRED LIVING WORLD MECHANICS (#1 - #8) UNIT TESTS
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resetDfMinds,
  personalityOf,
  describePersonality,
  compatibilityOf,
  pushThought,
  mindOf,
  moodLabelOf,
  evaluateUnmetNeed,
  kinWebOf,
  recordBloodFeud,
  pendingAvengers,
  claimAvenger,
  buildNpcInspectSheet,
  snapshotDfMinds,
  restoreDfMinds,
} from '../../../src/systems/livingWorld/dfNpcMind.js';
import {
  resetDfWorldEvents,
  maybeStartStrangeMood,
  activeStrangeMood,
  supplyStrangeMood,
  tickStrangeMoods,
  forgedArtifacts,
  seedRumor,
  carryRumorByParty,
  deliverRumorsToTown,
  rumorsKnownInTown,
  snapshotDfWorldEvents,
  restoreDfWorldEvents,
} from '../../../src/systems/livingWorld/dfWorldEvents.js';
import {
  resetStreetGrudges,
  recordWound,
  woundsOf,
  walkSpeedMultOf,
  woundSummaryOf,
  snapshotStreetGrudges,
  restoreStreetGrudges,
} from '../../../src/systems/livingWorld/streetGrudges.js';
import { createFocusInteract } from '../../../src/systems/livingWorld/focusInteract.js';
import { serviceRefusalReason } from '../../../src/systems/livingWorld/townImmersion.js';

test('#1 & #2 Thoughts, Stress Spiral, Breakdowns & Deterministic Personality Facets', () => {
  resetDfMinds();
  const a1 = personalityOf({ id: 'res-alaric', name: 'Alaric', job: 'blacksmith' });
  const a2 = personalityOf({ id: 'res-alaric', name: 'Alaric', job: 'blacksmith' });
  assert.deepEqual(a1, a2, 'seeded personality must be deterministic');
  assert.ok(describePersonality(a1).length > 0);

  // Rolling 8-thought buffer & stress spiral -> breakdown
  for (let i = 0; i < 10; i++) {
    pushThought({ id: 'res-stress', name: 'Bram' }, { tag: `bad_${i}`, label: `suffered mishap ${i}`, delta: 12, day: i });
  }
  const m = mindOf('res-stress');
  assert.ok(m);
  assert.equal(m.thoughts.length, 8, 'rolling buffer caps at 8 thoughts');
  assert.ok(m.stress >= 75);
  assert.notEqual(m.breakdown, 'none');
  assert.ok(moodLabelOf(m.stress, m.breakdown).length > 0);

  // Withdrawal / tantrum refuses shop service
  if (m.breakdown === 'withdrawal' || m.breakdown === 'tantrum' || m.breakdown === 'berserk') {
    assert.ok(serviceRefusalReason({ keeperId: 'res-stress' }));
  }

  // Compatibility comparison
  const c = compatibilityOf({ id: 'res-a' }, { id: 'res-b' });
  assert.equal(typeof c.score, 'number');
  assert.equal(typeof c.clash, 'boolean');

  // Save/restore round-trip
  const snap = snapshotDfMinds();
  resetDfMinds();
  assert.equal(mindOf('res-stress'), null);
  restoreDfMinds(snap);
  assert.equal(mindOf('res-stress')?.thoughts.length, 8);
});

test('#3 Needs & Emergent Daily Goals + #7 Family Trees & Blood Feuds', () => {
  resetDfMinds();
  const victim = { id: 'v-1', name: 'Cedric' };
  const vp = personalityOf(victim);
  // Find a deterministic relative sharing the same surname
  let kin = null;
  for (let i = 0; i < 300; i++) {
    const cand = { id: `kin-${i}`, name: `Kin ${i}` };
    if (personalityOf(cand).surname === vp.surname) { kin = cand; break; }
  }
  assert.ok(kin, 'should find a deterministic relative sharing surname');
  const web = kinWebOf(victim, [victim, kin]);
  assert.ok(web.family.some((f) => f.id === kin.id));

  const feud = recordBloodFeud({ victimId: victim.id, victimName: victim.name, kind: 'slain', day: 10, townResidents: [victim, kin] });
  assert.ok(feud);
  assert.equal(pendingAvengers(10).length, 0);
  assert.equal(pendingAvengers(11).length, 1);

  // Grieving kin gets urgent 'grieve' need override
  const need = evaluateUnmetNeed(kin, { hour: 12, day: 11 });
  assert.equal(need?.need, 'grieve');
  assert.ok(need && need.urgency >= 90);

  claimAvenger(victim.id);
  assert.equal(pendingAvengers(12).length, 0);
});

test('#4 Strange Moods: Supplying materials forges a named artifact; denial triggers meltdown', () => {
  resetDfMinds();
  resetDfWorldEvents();
  const mood = maybeStartStrangeMood({ artisanId: 'smith-1', artisanName: 'Gareth', townKey: 'town:1', day: 5, force: true });
  assert.ok(mood);
  assert.equal(activeStrangeMood('smith-1')?.state, 'demanding');

  const res = supplyStrangeMood('smith-1', { day: 6, gold: 500 });
  assert.equal(res.ok, true);
  assert.ok(res.artifact?.name);
  assert.ok(res.artifact?.engraving.includes('Gareth'));
  assert.equal(forgedArtifacts().length, 1);
  assert.equal(mindOf('smith-1')?.breakdown, 'catharsis');

  // Denied mood expires into meltdown
  maybeStartStrangeMood({ artisanId: 'smith-2', artisanName: 'Mora', townKey: 'town:1', day: 5, force: true });
  const failed = tickStrangeMoods(12);
  assert.equal(failed.length, 1);
  assert.equal(failed[0].artisanId, 'smith-2');
  assert.ok(mindOf('smith-2') && (mindOf('smith-2')?.stress ?? 0) >= 75);

  // Snapshot / restore
  const snap = snapshotDfWorldEvents();
  resetDfWorldEvents();
  assert.equal(forgedArtifacts().length, 0);
  restoreDfWorldEvents(snap);
  assert.equal(forgedArtifacts().length, 1);
});

test('#5 Rumor Propagation & Information Asymmetry: news travels via road parties, never teleports', () => {
  resetDfWorldEvents();
  seedRumor({ originTown: 'daggerfall', kind: 'duel', text: 'Alaric won a duel in the square!', day: 3 });
  assert.equal(rumorsKnownInTown('daggerfall').length, 1);
  assert.equal(rumorsKnownInTown('wayrest').length, 0, 'distant town does not know yet');

  const carried = carryRumorByParty('caravan-1', 'daggerfall');
  assert.equal(carried, 1);
  const delivered = deliverRumorsToTown('caravan-1', 'wayrest', 5);
  assert.equal(delivered.length, 1);
  assert.equal(delivered[0].hops, 1);
  assert.equal(rumorsKnownInTown('wayrest').length, 1, 'wayrest learns after caravan arrives');
});

test('#6 Permanent Scars & Persistent Wounds + #8 Inspectable Sheet via FocusInteract', () => {
  resetStreetGrudges();
  resetDfMinds();
  resetDfWorldEvents();

  const w = recordWound('npc-scar', { name: 'Halvor', weapon: 'Steel Claymore', bodyPart: 'leg', day: 8 });
  assert.ok(w);
  assert.equal(woundsOf('npc-scar').length, 1);
  assert.equal(walkSpeedMultOf('npc-scar'), 0.68, 'leg wound causes limp');
  assert.ok(woundSummaryOf('npc-scar').includes('Steel Claymore'));

  // Persist wounds across v2 snapshot
  const snap = snapshotStreetGrudges();
  resetStreetGrudges();
  restoreStreetGrudges(snap);
  assert.equal(woundsOf('npc-scar').length, 1);
  assert.equal(walkSpeedMultOf('npc-scar'), 0.68);

  // #8 Inspect action builds full narrative sheet
  pushThought({ id: 'npc-scar', name: 'Halvor' }, { tag: 'soaked_rain', label: 'got soaked in the rain', delta: 8, day: 8 });
  const fi = createFocusInteract({ day: () => 8, gold: () => 400, weaponName: () => 'Steel Claymore' });
  const res = /** @type {any} */ (fi.act({ id: 'npc-scar', name: 'Halvor', job: 'blacksmith' }, 'inspect', 100));
  assert.equal(res.ok, true);
  assert.ok(res.inspectSheet?.narrative.includes('Halvor'));
  assert.ok(res.inspectSheet?.narrative.includes('Steel Claymore'));
  assert.ok(res.inspectSheet?.thoughts.length >= 1);

  const direct = buildNpcInspectSheet({ id: 'npc-scar', name: 'Halvor' }, { day: 8 });
  assert.equal(direct.wounds.length, 1);
});
