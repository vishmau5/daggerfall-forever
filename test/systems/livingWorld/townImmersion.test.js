import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createTownImmersion } from '../../../src/systems/livingWorld/townImmersion.js';
import { createTownAtmosphereAudio } from '../../../src/audio/townAtmosphereAudio.js';
import { processCrossSystemCascades } from '../../../src/systems/realmSim/eventBus.js';

function makeRow(id, x, z, opts = {}) {
  return {
    active: true,
    visible: true,
    flee: false,
    res: { id, guard: !!opts.guard, slot: opts.slot ?? 1 },
    person: { pos: [x, 0, z], moving: !!opts.moving, guard: !!opts.guard, idlePose: null, carryingLantern: false, highAlert: false },
  };
}

describe('Living Town Immersion (#2-#10)', () => {
  it('emits CK3 Grand Strategy barks, NPC-to-NPC conversations, and world-event crier proclamations', () => {
    const spoken = [];
    const say = (row, text, loud = false) => spoken.push({ id: row.res.id, text, loud });
    const imm = createTownImmersion({
      grandStrategy: () => ({ atWar: true, embargoes: 1, control: 35, numidiumStage: 0 }),
      playerProfile: () => ({ dread: 10, inTavern: false }),
      hour: () => 11,
      weather: () => 'sunny',
      rnd: () => 0.1,
    });
    const town = { _lastPlayer: [0, 0, 0], _now: 660 };
    const m = { now: 100, want: new Map() };
    const r1 = makeRow('c1', 4, 0);
    const r2 = makeRow('c2', 6.5, 0);

    // Emit a Grand Strategy war event (#9) via the shared event bus
    processCrossSystemCascades(/** @type {any} */ ({ day: 1, titles: {}, chars: {}, wars: {}, guilds: {}, trade: { routes: [] }, control: {} }), [/** @type {any} */ ({ t: 'war_declared', region: 17 })]);

    imm.think(town, m, [r1, r2], [r1, r2], say);

    // #9 Crier proclamation
    assert.ok(spoken.some((s) => s.loud && /War has been declared/i.test(s.text)), 'should shout war proclamation');
    // #2 CK3 ambient bark
    assert.ok(spoken.some((s) => /banners|war|spearheads/i.test(s.text)), 'should emit CK3 war bark');
    // #3 NPC-to-NPC conversation started + both set to converse
    assert.equal(r1.person.idlePose, 'converse');
    assert.equal(r2.person.idlePose, 'converse');
    // Step 4 seconds so r2 replies
    m.now = 105;
    imm.think(town, m, [r1, r2], [r1, r2], say);
    assert.ok(spoken.some((s) => s.id === 'c2'), 'second NPC should reply in micro-conversation');

    imm.dispose();
  });

  it('reacts to High Dread, Vampire/Artifact appearance, local deed memory, and guard night lanterns/salutes', () => {
    const spoken = [];
    const say = (row, text) => spoken.push({ id: row.res.id, text });
    const imm = createTownImmersion({
      grandStrategy: () => ({ atWar: false, control: 40 }),
      playerProfile: () => ({ dread: 75, isVampire: false, artifactName: 'Mehrunes Razor', inTavern: false }),
      hour: () => 22,
      weather: () => 'snow',
      rnd: () => 0.2,
    });
    imm.recordDeed('siege_broken', 'broke the Wayrest siege', true);

    const town = { _lastPlayer: [0, 0, 0], _now: 1320 };
    const m = { now: 200, want: new Map() };
    const civ = makeRow('c1', 3, 0);
    const g1 = makeRow('g1', 4, 1, { guard: true });
    const g2 = makeRow('g2', 5.5, 1, { guard: true });

    imm.think(town, m, [civ], [civ, g1, g2], say);

    // #4 High Dread -> civilian backs away & cowers
    assert.equal(civ.person.idlePose, 'cower');
    assert.ok(m.want.has('c1'), 'civilian should step back from high-dread player');
    assert.ok(spoken.some((s) => /Step aside|pass|voice down/i.test(s.text)), 'should utter dread bark');
    // #5 Deed memory
    assert.ok(spoken.some((s) => /broke the Wayrest siege/i.test(s.text)), 'named local should remember player deed');
    // #6 Guard night lantern, high alert, and 22:00 shift-change salute
    assert.equal(g1.person.carryingLantern, true);
    assert.equal(g1.person.highAlert, true);
    assert.equal(g1.person.idlePose, 'salute');
    assert.equal(g2.person.idlePose, 'salute');

    imm.dispose();
  });

  it('triggers tavern atmosphere micro-events and runs procedural soundscape safely headless', () => {
    const spoken = [];
    const imm = createTownImmersion({
      playerProfile: () => ({ dread: 0, inTavern: true }),
      hour: () => 20,
      weather: () => 'rain',
      rnd: () => 0.05,
    });
    const town = { _lastPlayer: [0, 0, 0], _now: 1200 };
    const m = { now: 50, want: new Map() };
    const patron = makeRow('p1', 3, 1);
    imm.think(town, m, [patron], [patron], (r, text) => spoken.push(text));
    assert.ok(spoken.some((t) => t.includes('♪')), 'tavern should emit bard song line');

    // #10 Procedural soundscape fails gracefully when AudioContext is absent
    const audio = createTownAtmosphereAudio();
    assert.equal(audio.isMuted(), false);
    audio.update({ nowS: 10, crowdCount: 8, nearGuards: 2, inTavern: true, hour: 20, storm: false });
    audio.setMuted(true);
    assert.equal(audio.isMuted(), true);
    audio.setPaused(true);
    audio.dispose();
    imm.dispose();
  });
});
