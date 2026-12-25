// LORDSHIP AND CASTLES (src/systems/gear/lordship.js, src/systems/gear/homestead.js, src/world/castleModel.js): the castle walks -
// steps, gate, throne room, the lord's chamber, the wall's walk, barracks and chapel, by the player's own motor - and its law:
// what the crown asks, where a castle may stand, its taxes, its court, its save.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Collider } from '../../../src/player/collider.js';
import { PlayerMotor } from '../../../src/player/motor.js';
import { FURNITURE } from '../../../src/world/interior/fabricInteriorKit.js';
import { buildCastleModel, castleNeeds, CASTLE_PARTS, CASTLE_ROOMS, CASTLE_FURNITURE, CASTLE_STYLES, CHAMBER_Y, WALL_Y } from '../../../src/world/castleModel.js';
import { createHomesteadHost, homesteads, castle, homesteadWork, stewardGathers, CASTLE_COST, CASTLE_PILE_MAX, HOMESTEAD_VENDOR } from '../../../src/systems/gear/homestead.js';
import { lordOf, LORD_NEEDS, LORD_HONOUR, petitionStanding, taxPerDay, gatherTaxes, courtCase, TAX_DAY, VAULT_MAX, LORDSHIP_VENDOR } from '../../../src/systems/gear/lordship.js';
import { gearEntries } from '../../../src/systems/gear/placeGear.js';
import { createRegionConditions, turnOnConditionFlag, REGION_FLAGS } from '../../../src/systems/region/regionConditions.js';
import { modSaveRecords, restoreModSaveRecords, newGameModSaveRecords } from '../../../src/systems/modSaveData.js';
import { FEATURES, checkFeature } from '../../../src/systems/features.js';
import { whereIs } from '../../../src/ui/settings/settingsMap.js';

const DAY = 1440, ALL = Object.keys(CASTLE_ROOMS);
const classicModel = (id) => {
  const [x0, x1, z0, z1, h] = FURNITURE[id].slice(0, 5).map((v) => v * 0.025), P = [];
  for (const y of [-h / 2, h / 2]) for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) P.push(x, y, z);
  return { positions: Float32Array.from(P), normals: new Float32Array(24).fill(0.577), uvs: new Float32Array(16), indices: Uint32Array.from([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7, 4, 5, 6, 4, 6, 7, 0, 2, 1, 0, 3, 2]), subMeshes: [{ textureArchive: 90, textureRecord: id % 7, startIndex: 0, primitiveCount: 12 }] };
};

test('CASTLE: every stage and look of it is a sound mesh of few pictures, its furniture the kit\'s own', () => {
  for (const f of Object.values(CASTLE_FURNITURE).flat()) assert.ok(FURNITURE[f.id], `${f.id}`);
  for (let n = 0; n <= CASTLE_PARTS.length; n++) for (const style of CASTLE_STYLES.keys()) for (const fur of [[], ALL]) {
    const m = buildCastleModel({ parts: CASTLE_PARTS.slice(0, n), fur, style }, { classicModel });
    for (const k of ['positions', 'normals', 'uvs']) assert.ok(m[k].every(Number.isFinite), k);
    assert.ok(m.indices.every((i) => i < m.positions.length / 3));
    assert.ok(m.subMeshes.length <= 20 && m.indices.length / 3 < 9000, `${m.subMeshes.length} pictures, ${m.indices.length / 3} triangles`);
  }
  assert.deepEqual(castleNeeds({ parts: [], fur: ALL }), []);
});

test('CASTLE: the player climbs the steps, enters the gate and walks to the throne, the chamber, the barracks, the chapel and the wall', () => {
  const m = buildCastleModel({ parts: [...CASTLE_PARTS], fur: ALL, style: 0 }, { classicModel }), up = 4;
  const col = new Collider(() => -up), player = new PlayerMotor(col);
  col.addMesh('homestead:1', m.positions, m.indices, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
  const walk = (...route) => {
    for (const [x, z, y] of route) {
      let i = 0;
      for (; i < 1500; i++) {
        const dx = x - player.pos[0], dz = z - player.pos[2];
        if (Math.hypot(dx, dz) < 0.25) break;
        player.update(1 / 60, { forward: 1, strafe: 0 }, Math.atan2(dx, dz));
      }
      const at = [...player.pos].map((v) => v.toFixed(2)).join(', ');
      assert.ok(i < 1500, `stopped at ${at} on the way to ${x}, ${z}`);
      if (y != null) assert.ok(Math.abs(player.pos[1] - y) < 0.2, `at ${at}, not on ${y}`);
    }
  };
  player.spawn(0, -up, 30);
  walk([0, 18, null], [0, 12, 0], [0, -7, 0], [0, -10.5, 0], [0, -18, 0]);
  walk([0, -10], [-6, -9.85, 0], [-8, -9.85, 0], [-8, -18.2, CHAMBER_Y], [-5, -18.2, CHAMBER_Y], [0, -15.5, CHAMBER_Y]);
  player.spawn(0, 0, -5);
  walk([9.5, -1, 0], [12.6, -1, 0], [9.5, -1], [-8.5, -1, 0], [-11, -1, 0]);
  player.spawn(-18, 0, 6);
  walk([-18, -4.6, WALL_Y], [-18.9, -12, WALL_Y]);
  for (const [x, z, yaw] of [[-18, 9, -Math.PI / 2], [9, 8, 0], [18.3, 9, Math.PI / 2]]) {   // and a wall is a wall
    player.spawn(x, 0, z);
    for (let i = 0; i < 300; i++) player.update(1 / 60, { forward: 1, strafe: 0 }, yaw);
    assert.ok(Math.abs(player.pos[0]) < 20 && player.pos[2] < 16, `out of the walls at ${[...player.pos]}`);
  }
});

function rig({ gold = 1e6, legal = 40, noble = 20, level = 12, region = 5 } = {}) {
  newGameModSaveRecords();
  const said = [], groups = new Array(11).fill(0);
  groups[3] = noble;
  const entity = { goldPieces: gold, items: [], level, gender: 'female', legalRep: { [region]: legal }, sGroupReputations: groups, regionConditions: createRegionConditions() };
  const state = { region };
  const col = new Collider(() => 10);
  const host = createHomesteadHost({
    host: {
      toNatives: (p) => [p[0] * 40, p[1], p[2] * 40], fromNatives: (n) => [n[0] / 40, n[1], n[2] / 40], collider: () => col, landOk: () => true,
      region: () => state.region, regionName: (r) => `R${r}`, meshes: { getGpuMesh: async () => null },
    },
    camera: () => ({ feet: state.feet ?? [0, 10, 0], yaw: 0 }), place: () => ({}), say: (l) => said.push(l), entity,
  });
  return { host, said, entity, state };
}
/** A rig whose player is lord and stands before a castle, every part of it built. */
function ruled(o) {
  const r = rig(o);
  assert.ok(r.host.petition());
  const h = r.host.claimCastle();
  for (let w = homesteadWork(h)[0]; w; w = homesteadWork(h)[0]) if (!r.host.work(h, w)) assert.ok(r.host.work(h, w));
  return { ...r, h };
}

test('LORDSHIP: the crown asks a level, a name in the region and among its nobles, and its price; each refused alone', () => {
  for (const o of [{ level: LORD_NEEDS.level - 1 }, { legal: LORD_NEEDS.legal - 1 }, { noble: LORD_NEEDS.noble - 1 }, { gold: LORD_NEEDS.gold - 1 }]) {
    const r = rig(o);
    assert.equal(r.host.petition(), false, JSON.stringify(o));
    assert.equal(lordOf(), null);
    assert.equal(r.entity.goldPieces, o.gold ?? 1e6);
    assert.equal(r.host.claimCastle(), null, 'no title, no castle');
  }
  const r = rig();
  assert.ok(r.host.petition());
  assert.equal(lordOf(), 5);
  assert.equal(r.entity.goldPieces, 1e6 - LORD_NEEDS.gold);
  assert.equal(r.entity.sGroupReputations[3], 20 + LORD_HONOUR);
  assert.match(r.said.at(-1), /Lady of R5/);
  assert.equal(r.host.petition(), false, 'once');
  const ruler = { dict: new Map([[201, { id: 201, type: 7, region: 5, children: [300] }], [300, { id: 300, type: 4, rep: 30 }]]) };
  assert.ok(petitionStanding({ level: 20, legalRep: { 5: 50 }, sGroupReputations: [0, 0, 0, -5], factionRep: ruler }, 5).ok, 'the ruler\'s favour serves as the nobles\'');
});

test('LORDSHIP: one castle, in the region ruled, built in its order and beside the homesteads, not among their three', () => {
  const r = rig();
  r.host.petition();
  r.state.region = 6;
  assert.equal(r.host.claimCastle(), null);
  r.state.region = 5;
  const h = r.host.claimCastle();
  assert.ok(h);
  assert.equal(castle(), h);
  assert.equal(r.host.claimCastle(), null);
  assert.deepEqual(homesteadWork(h).map((w) => w.part), ['keep']);
  const gold = r.entity.goldPieces, w = homesteadWork(h)[0];
  r.host.work(h, w); r.host.work(h, w);
  assert.ok(r.entity.goldPieces < gold);
  assert.deepEqual(homesteadWork(h).map((x) => `${x.do} ${x.part}`), ['furnish keep', 'build walls', 'build barracks', 'build chapel']);
  assert.ok(CASTLE_COST.keep.stone <= CASTLE_PILE_MAX, 'the pile can hold what a part asks');
  h.steward = 0; stewardGathers(h, 1e7);
  assert.equal(h.pile.stone, CASTLE_PILE_MAX);
  assert.equal(r.host.rows()[1]?.run, undefined, 'the Homestead tab is not the castle\'s');
  assert.ok(r.host.castleRows().length > 6);
});

test('LORDSHIP: taxes a day by their rate, the garrison and the region\'s troubles; none from a region that holds its lord in contempt', () => {
  const { h, entity } = ruled();
  h.fur = ['keep'];
  assert.equal(taxPerDay(h, entity), TAX_DAY[1]);
  h.fur = ['keep', 'barracks'];
  assert.equal(taxPerDay(h, entity), Math.round(TAX_DAY[1] * 1.25));
  turnOnConditionFlag(entity.regionConditions, 5, REGION_FLAGS.FamineOngoing, () => 0.5);
  assert.equal(taxPerDay(h, entity), Math.round(TAX_DAY[1] * 1.25 * 2 / 3));
  h.taxed = 1000; h.vault = 0; h.week = 0; h.tax = 2;
  const day = taxPerDay(h, entity), rep = entity.legalRep[5];
  assert.equal(gatherTaxes(h, entity, 1000 + DAY - 1), 0);
  assert.equal(gatherTaxes(h, entity, 1000 + 7 * DAY), 7 * day);
  assert.equal(entity.legalRep[5], rep - 3, 'a heavy week tells');
  h.tax = 0; gatherTaxes(h, entity, 1000 + 14 * DAY);
  assert.equal(entity.legalRep[5], rep - 2, 'a light one mends');
  gatherTaxes(h, entity, 1e8);
  assert.equal(h.vault, VAULT_MAX);
  assert.ok(entity.legalRep[5] <= 60);
  h.vault = 0; entity.legalRep[5] = -1;
  assert.equal(gatherTaxes(h, entity, 1e8 + 30 * DAY), 0);
  assert.equal(h.taxed > 1e8, true, 'and those days are not owed later');
});

test('LORDSHIP: the treasury emptied into the purse; court held once a week, a plea granted paid for and remembered', () => {
  const { h, entity, host } = ruled();
  h.vault = 700;
  const gold = entity.goldPieces;
  assert.ok(host.collect(h));
  assert.equal(entity.goldPieces, gold + 700);
  assert.equal(host.collect(h), false);
  const c = courtCase(h, entity, 5000), rep = entity.legalRep[5];
  assert.ok(host.holdCourt(h, true));
  assert.equal(entity.goldPieces, gold + 700 - c.gold);
  assert.equal(entity.legalRep[5], rep + 3);
  assert.equal(entity.sGroupReputations[0], 1);
  assert.equal(host.holdCourt(h, true), false, 'not twice in a week');
  assert.equal(courtCase(h, entity, h.court + 7 * DAY).id, 1, 'another comes');
});

test('LORDSHIP: the title, the castle and its rule are saved; the castle given up pays out its treasury and leaves the title', () => {
  const { h, entity, host } = ruled();
  h.vault = 321; h.tax = 2;
  assert.ok(gearEntries().length >= 8, 'its chests and lanterns are placed gear');
  assert.equal(host.leave(h), false, 'not while they stand on it');
  const saved = JSON.parse(JSON.stringify(modSaveRecords()));
  newGameModSaveRecords();
  assert.equal(lordOf(), null);
  assert.equal(castle(), null);
  restoreModSaveRecords(saved);
  assert.equal(lordOf(), 5);
  assert.deepEqual([castle().vault, castle().tax, castle().parts, castle().region], [321, 2, [...CASTLE_PARTS], 5]);
  restoreModSaveRecords({ [LORDSHIP_VENDOR]: { title: { region: 'x' } }, [HOMESTEAD_VENDOR]: { homes: [{ kind: 'castle', n: [0, 0, 0] }, { kind: 'castle', region: 3, n: [0, 0, 0], parts: ['keep', 'nonsense'], tax: 9 }] } });
  assert.equal(lordOf(), null);
  assert.deepEqual(homesteads().map((x) => [x.region, x.parts, x.tax]), [[3, ['keep'], 2]]);
  const bare = rig(); bare.host.petition();
  const b = bare.host.claimCastle(); b.vault = 50;
  const gold = bare.entity.goldPieces;
  bare.host.leave(b); assert.ok(bare.host.leave(b));
  assert.equal(bare.entity.goldPieces, gold + 50);
  assert.equal(castle(), null);
  assert.equal(lordOf(), 5);
  assert.ok(entity);
});

test('LORDSHIP: its switch is a world setting', () => {
  assert.deepEqual(checkFeature(FEATURES.find((x) => x.id === 'dff-castles')), []);
  assert.deepEqual([whereIs('feat:dff-castles')?.tab?.id, whereIs('feat:dff-castles')?.section?.id], ['world', 'towns']);
});
