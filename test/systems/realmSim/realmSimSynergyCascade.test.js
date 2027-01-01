// @ts-check
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { raiseLevy } from '../../../src/systems/realmSim/armies.js';
import { apply } from '../../../src/systems/realmSim/commands.js';
import { controlOf } from '../../../src/systems/realmSim/control.js';
import { dailyDomainTick, ensureCultureTech, grantArtifact, startBuilding } from '../../../src/systems/realmSim/domain.js';
import { ensureEstates } from '../../../src/systems/realmSim/estates.js';
import { explainRegionModifiers, onRealmEvent, processCrossSystemCascades } from '../../../src/systems/realmSim/eventBus.js';
import { ensureNumidium } from '../../../src/systems/realmSim/numidium.js';
import { create } from '../../../src/systems/realmSim/state.js';
import { dId } from '../../../src/systems/realmSim/titles.js';

function makeSynergyState() {
  return create({
    seed: 0x2ea1,
    day: 50,
    lands: [
      { r: 17, seat: '100,100', people: 17, at: [100, 100], towns: [{ k: '100,100', p: 1701 }] },
      { r: 23, seat: '175,110', people: 23, at: [175, 110], towns: [{ k: '175,110', p: 2301 }] },
    ],
  });
}

describe('End-to-End Cross-System Synergy Cascade', () => {
  it('ripples a single Trade Embargo across Guilds, Regional Control, Levies, and 3D Gameplay Explanations', () => {
    const s = makeSynergyState();
    const h17 = s.titles[dId(17)].holder;
    const baseMages = ensureEstates(s, 17).mages.loyalty;
    const baseCtrl = controlOf(s, 17);
    const baseExplain = explainRegionModifiers(s, 17);
    const baseLevy = raiseLevy(s, h17, 17, 300);
    const baseMen = baseLevy.men;
    s.armies = [];

    const seen = [];
    const unsub = onRealmEvent('embargoImposed', (_st, ev) => seen.push(ev.t));

    // Single political command: Wayrest (23) embargoes Daggerfall (17)
    const out = [];
    apply(s, { t: 'embargo', by: 23, target: 17, days: 360 }, out);
    unsub();

    assert.ok(seen.includes('embargoImposed'), 'unified event bus dispatched embargoImposed');
    assert.ok(ensureEstates(s, 17).mages.loyalty < baseMages, 'embargo dropped target Mages Guild loyalty');
    assert.ok(controlOf(s, 17) < baseCtrl, 'embargo dropped target Regional Control');

    const afterLevy = raiseLevy(s, h17, 17, 300);
    assert.ok(afterLevy.men < baseMen, `lower control weakened raised levies (${afterLevy.men} < ${baseMen})`);

    const afterExplain = explainRegionModifiers(s, 17);
    assert.ok(afterExplain.shopPriceMult > baseExplain.shopPriceMult, 'embargo + lower guild loyalty raised 3D shop price');
    assert.ok(
      afterExplain.explanations.some((line) => line.includes('Shop Price') && line.includes('Trade Embargo')),
      `explanatory breakdown names exact causes: ${afterExplain.explanations.join(' | ')}`,
    );
  });

  it('cascades Domain Building completion into Cultural Innovation progress and Daedric Artifact loot into Dread, Prestige & Numidium Crisis', () => {
    const s = makeSynergyState();
    const h17 = s.titles[dId(17)].holder;
    s.chars[h17].gold = 900;

    // Seed an active Breton innovation in progress
    const tech = ensureCultureTech(s, 'breton');
    tech.progress.siege_engines = 20;

    const bRes = startBuilding(s, h17, 17, 'mages_conclave');
    assert.equal(bRes.ok, true);
    s.day = bRes.finishDay;
    const ev = [];
    dailyDomainTick(s, ev);
    processCrossSystemCascades(s, ev);
    assert.ok(tech.progress.siege_engines >= 30, 'Mages Conclave completion accelerated Breton cultural innovation');

    // Loot Oghma Infinium -> boosts Dread, House Prestige, and Numidium Crisis progress for Daggerfall (17)
    const dreadBefore = s.chars[h17].dread;
    const prestigeBefore = Object.values(s.houses ?? {}).find((h) => h.region === 17)?.prestige ?? 0;
    const nmBefore = ensureNumidium(s).progress[17] ?? 0;

    const artEv = [];
    grantArtifact(s, h17, 'oghma_infinium', 'dungeon', artEv);
    processCrossSystemCascades(s, artEv);

    assert.ok(s.chars[h17].dread > dreadBefore, 'Daedric artifact boosted ruler Dread');
    const prestigeAfter = Object.values(s.houses ?? {}).find((h) => h.region === 17)?.prestige ?? 0;
    assert.ok(prestigeAfter > prestigeBefore, 'Daedric artifact boosted House Prestige');
    assert.ok(ensureNumidium(s).progress[17] > nmBefore, 'Oghma Infinium advanced Daggerfall Numidium Crisis progress');
  });
});
