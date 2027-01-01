// @ts-check
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  artifactBonuses,
  beginStealArtifactScheme,
  cultureOfRegion,
  dailyDomainTick,
  ensureCultureTech,
  ensureHolding,
  equipArtifact,
  grantArtifact,
  hasInnovation,
  holdingModifiers,
  innovationModifiers,
  lootArtifact,
  monthlyDomainAndTech,
  startBuilding,
} from '../../../src/systems/realmSim/domain.js';
import { pack, unpack } from '../../../src/systems/realmSim/save.js';
import { create } from '../../../src/systems/realmSim/state.js';
import { dId } from '../../../src/systems/realmSim/titles.js';
import { getBaseGrandStrategyData } from '../../../src/systems/politics/grandStrategyData.js';

function makeDomainState() {
  return create({
    seed: 0x2ea1,
    day: 10,
    lands: [
      { r: 17, seat: '100,100', people: 17, at: [100, 100], towns: [{ k: '100,100', p: 1701 }] },
      { r: 20, seat: '130,160', people: 20, at: [130, 160], towns: [{ k: '130,160', p: 2001 }] },
      { r: 26, seat: '200,90', people: 26, at: [200, 90], towns: [{ k: '200,90', p: 2601 }] },
    ],
  });
}

describe('Domain Buildings, Cultural Innovations & Court Artifacts', () => {
  it('ticks building timers to completion, applies passive bonuses, and drives AI construction decisions', () => {
    const s = makeDomainState();
    const h17 = s.titles[dId(17)].holder;
    s.chars[h17].gold = 900;

    const res = startBuilding(s, h17, 17, 'trade_port');
    assert.equal(res.ok, true);
    assert.ok(s.chars[h17].gold < 900, 'building cost deducted');
    assert.equal(startBuilding(s, h17, 17, 'granary').ok, false, 'queue blocks concurrent build');

    const ev = [];
    s.day = res.finishDay;
    dailyDomainTick(s, ev);
    assert.equal(ensureHolding(s, 17).slots.trade_port, 1);
    assert.equal(ensureHolding(s, 17).building, null);
    assert.ok(ev.some((e) => e.t === 'buildingCompleted' && e.buildingId === 'trade_port'));
    assert.ok(holdingModifiers(s, 17).taxMult > 1.0 && holdingModifiers(s, 17).supplyBonus >= 10);

    // AI construction decision invests surplus gold automatically
    const h20 = s.titles[dId(20)].holder;
    s.chars[h20].gold = 600;
    monthlyDomainAndTech(s, ev);
    assert.ok(ensureHolding(s, 20).building, 'AI ruler queued a holding upgrade');
  });

  it('unlocks era-gated Cultural Innovations passively via development & Stewardship', () => {
    const s = makeDomainState();
    assert.equal(cultureOfRegion(17), 'breton');
    assert.equal(cultureOfRegion(20), 'redguard');
    assert.equal(cultureOfRegion(26), 'orcish');

    const ev = [];
    for (let m = 0; m < 40; m++) {
      s.day += 30;
      monthlyDomainAndTech(s, ev);
    }
    assert.equal(hasInnovation(s, 'breton', 'siege_engines'), true, 'Breton unlocked Era 1 Siege Engines');
    assert.ok(innovationModifiers(s, 'breton').siegeBonus >= 0.35);
    assert.equal(ensureCultureTech(s, 'breton').era, 2, 'advanced to Era 2 after Era 1 unlocks');
  });

  it('supports Court Artifacts equipping, dungeon/siege looting, Steal Artifact schemes, and save round-trip', () => {
    const s = makeDomainState();
    const h17 = s.titles[dId(17)].holder;
    const h20 = s.titles[dId(20)].holder;

    const blade = grantArtifact(s, h17, 'chrysamere', 'dungeon');
    assert.ok(blade && blade.equipped);
    assert.ok(artifactBonuses(s, h17).martial >= 4 && artifactBonuses(s, h17).prestige >= 1);

    const looted = lootArtifact(s, h20, 20, 'siege');
    assert.ok(looted && looted.id !== 'chrysamere');
    assert.equal(equipArtifact(s, h20, looted.id), true);

    // High-intrigue thief runs 'Steal Artifact' scheme against h17
    s.chars[h20].skills.intrigue = 24;
    s.chars[h17].skills.intrigue = 2;
    const scheme = beginStealArtifactScheme(s, h20, h17, 'chrysamere');
    assert.ok(scheme);

    const ev = [];
    for (let d = 0; d < 40 && s.artifactSchemes?.length; d++) {
      s.day++;
      dailyDomainTick(s, ev);
    }
    assert.ok(ev.some((e) => e.t === 'artifactStolen' || e.t === 'artifactTheftFailed'), 'Steal Artifact scheme resolved');

    // Pack / unpack round-trip preserves holdings, innovations, and artifacts
    ensureHolding(s, 17);
    const restored = unpack(JSON.parse(JSON.stringify(pack(s))));
    assert.ok(restored && restored.artifacts?.length >= 2);
    assert.ok(restored.holdings?.[17]);

    // Externalized JSONs loaded cleanly
    const data = getBaseGrandStrategyData();
    assert.equal(data.buildings.length, 6);
    assert.equal(data.innovations.length, 6);
    assert.equal(data.artifacts.length, 6);
  });
});
