// CLASS ARTS (Daggerfall Ultimate): the eighteen classes' own three abilities - the law's data, every press, what lasts, and the circle's list.
import '../modsOff.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { setPlayerDoor } from '../../src/systems/playerDoor.js';
import { CLASS_CAREERS } from '../../src/systems/chargen.js';
import { SKILLS } from '../../src/systems/skills.js';
import * as L from '../../src/combat/classArts/classArtsLaw.js';
import { stepClassArts, _testClassArts, setClassScene, handBlow } from '../../src/combat/classArts/classArts.js';
import { handsShare, spellAtMe } from '../../src/combat/classArts/classLeaf.js';
import { bfAbilityHand, bfAbilityRefusalText, bindBfAbilityView } from '../../src/combat/bunnyfall/abilities/bfAbilities.js';
import { tellTechniqueLanded, tellTechniqueUsed } from '../../src/combat/technique/techniqueBlow.js';
import { blowTakenScale } from '../../src/systems/blowTaken.js';
import { hurtPlayer } from '../../src/characters/playerEntity.js';
import { runSpeedMult } from '../../src/player/motor.js';
import { swingPacePct } from '../../src/characters/weaponStates.js';
import { afterimagesLeft } from '../../src/combat/bunnyfall/abilities/bfAfterimages.js';
import { techniqueWait, swingBlow } from '../../src/combat/techniques.js';
import { ChargenFlow } from '../../src/ui/chargen.js';
import { setPref } from '../../src/systems/uiPrefs.js';

const foeAt = (x, z, over = {}) => ({ ai: { feet: [x, 0, z], yaw: Math.PI, isHostile: true, detected: true, makeEnemyHostileToAttacker() { this.isHostile = true; } }, entity: { health: 200, maxHealth: 200, level: 5, magicka: 50, items: [], stats: {}, activeEffects: [] }, ...over });
const DAGGER = { group: 'Weapons', templateIndex: 113, material: 0 }, BOW = { group: 'Weapons', templateIndex: 129, material: 0 };
let n = 0;
const player = (cls, over = {}) => ({ isPlayer: true, name: `T${n++}`, career: { name: cls }, level: 10, health: 80, maxHealth: 100, magicka: 100, maxMagicka: 200, fatigue: 5000, stats: { strength: 60, intelligence: 60, luck: 50, agility: 60, speed: 60, endurance: 50 }, skills: [], items: [], activeEffects: [], ...over });
const floor = { surfaceHit: (o, d) => (d[1] < 0 ? { dist: o[1] } : null), raycast: (o, d, m) => (d[1] < 0 && o[1] / -d[1] <= m ? o[1] / -d[1] : NaN) };
function game(cls, foes = [], { w = DAGGER, rand = () => 0, e = player(cls) } = {}) {
  const faced = [], motor = { pos: [0, 0, 0], grounded: true, spawn(...p) { this.pos = p; }, techniqueLaunch() { return true; } }, hits = [], casts = [], cam = { pos: [0, 1.6, 0], feet: [0, 0, 0], yaw: 0, pitch: -0.05 }, pw = { weapon: w, machine: { now: 5, cooldownUntil: 9 } };
  setPlayerDoor(/** @type {any} */ ({ feet: () => cam.feet, foes: () => foes, player: () => e, hurtFoe: (f, k) => { hits.push([f, k]); f.entity.health -= k; if (f.entity.health <= 0) f.dead = true; }, castOnFoe: (x, b) => casts.push([x, b]), fx() {} }));
  setClassScene({ allies: () => [], night: () => true, inside: () => false });
  const x = _testClassArts({ rand, me: e, pw, cam });
  const step = (held = [], dt = 0.05, over = {}) => stepClassArts({ dt, entity: e, pw, held, cam, motor, collider: floor, door: { face: (p) => { faced.push(p); } }, ...over });
  const press = (slot) => { const k = [false, false, false, false]; k[slot - 1] = true; step([]); const out = step(k); step([]); return out; };
  const run = (s) => { for (let i = 0; i < s / 0.1; i++) step([], 0.1); };
  return { ...x, e, pw, cam, foes, hits, casts, motor, faced, step, press, run };
}

test('THE LAW: every class the game has, three each, no id twice, each strike in the runner\'s own shape', () => {
  assert.deepEqual([...L.CLASS_NAMES_18].sort(), [...CLASS_CAREERS].sort());
  const ids = L.CLASS_NAMES_18.flatMap((c) => { assert.equal(L.CLASS_ARTS[c].length, 3, c); return L.CLASS_ARTS[c].map((x) => x.id); });
  assert.equal(ids.length, 54); assert.equal(new Set(ids).size, 54);
  for (const id of ids) { const x = L.artOf(id).art; assert.ok(x.name && x.text.length < 230 && ['tech', 'act', 'toggle', 'cycle', 'passive'].includes(x.how), id); if (x.how === 'tech') { const k = L.CLASS_TECHNIQUES[L.TECH + id]; assert.ok(k.base > 0 && k.cooldown > 0 && k.strike && k.bf, id); assert.equal(techniqueWait(L.TECH + id), 0); assert.ok(swingBlow(L.TECH + id, 0, { feet: [0, 0, 0], yaw: 0 })?.mult > 0, `${id}: the runner knows its blow`); } }
});

test('A CLASS OF ONE\'S OWN: the nearest by its skills, or the one chosen; the eighteen their own', () => {
  assert.equal(L.classOf({ name: 'Knight' }), 'Knight'); assert.equal(L.classOf({ name: 'monk ' }), 'Monk'); assert.equal(L.classOf(null), null);
  const S = SKILLS, own = (p, m = [], k = []) => ({ name: 'Zed', primarySkills: p, majorSkills: m, minorSkills: k });
  assert.equal(L.classOf(own([S.Archery, S.CriticalStrike, S.Dodging])), 'Archer');
  assert.equal(L.classOf(own([S.Restoration, S.Medical, S.Alteration])), 'Healer');
  assert.equal(L.classOf(own([S.Lockpicking, S.Stealth, S.Climbing])), 'Burglar');
  assert.equal(L.classOf(own([S.HandToHand, S.Dodging, S.Medical])), 'Monk');
  assert.equal(L.classOf(own([S.Archery]), 'Bard'), 'Bard'); assert.ok(L.isOwnClass(own([1]))); assert.ok(!L.isOwnClass({ name: 'Bard' }));
});

test('THE KEYS: a strike is the runner\'s hand; the rest never reach it, nor does the fourth key', () => {
  const g = game('Warrior', [foeAt(0, 2)]);
  assert.deepEqual(g.step([true, true, true, true, false, false, true, true]), [false, false, true, false, false, false, true, true]);
  const h = bfAbilityHand(3, g.e, g.pw); assert.equal(h.id, 'ca.sunder-armor'); assert.equal(h.item, DAGGER);
  assert.equal(bfAbilityHand(1, g.e, g.pw), null); assert.equal(bfAbilityHand(4, g.e, g.pw), null); assert.match(bfAbilityRefusalText(4, g.e, g.pw), /no ability there/);
  const r = game('Ranger'); assert.equal(bfAbilityHand(2, r.e, r.pw), null); assert.match(bfAbilityRefusalText(2, r.e, r.pw), /needs a bow/);
  const b = game('Ranger', [], { w: BOW }); assert.equal(bfAbilityHand(2, b.e, b.pw).tech.bf.arrows, 4);
  bindBfAbilityView(b.e, b.pw); const v = globalThis.__dffAbilities(); assert.deepEqual(v.list.map((x) => x.name), ['Dread Ambusher', 'Rapid Fire', 'Pinning Shot']); assert.equal(v.cls.cls, 'Ranger'); assert.ok(v.list[0].passive);
  setPref('classArts', false); try { const o = game('Warrior'); assert.deepEqual(o.step([true, true, true, true]), [true, true, true, true]); assert.equal(globalThis.__dffAbilities().cls, null); } finally { setPref('classArts', true); }
});

test('EVERY PRESS runs: none throws, each costs and waits only when it did something', () => {
  for (const c of L.CLASS_NAMES_18) L.CLASS_ARTS[c].forEach((x, i) => {
    if (x.how === 'tech' || x.how === 'passive') return;
    const g = game(c, [foeAt(0, 2.5), foeAt(0.6, 3.2)]);
    if (x.id === 'destructive-wrath') g.S().drunk = 20; if (x.id === 'smite') g.S().lastHit = { foe: g.foes[0], at: 0 }; if (x.id === 'sabotage') g.foes.forEach((f) => { f.ai.detected = false; });
    const mp = g.e.magicka; const warn = console.warn, said = []; console.warn = (...a) => said.push(a);
    try { g.press(i + 1); g.run(3); } finally { console.warn = warn; }
    assert.deepEqual(said, [], x.id);
    if (x.how === 'act') assert.ok((g.S().ready[x.id] ?? 0) > 0, `${x.id} waits`);
    if (x.mp && x.id !== 'arcane-siphon') assert.ok(g.e.magicka < mp, `${x.id} costs`);
    if (x.how === 'toggle' || x.how === 'cycle') assert.ok(g.S().on[x.id], `${x.id} is on`);
  });
  for (const [c, slot] of [['Barbarian', 1], ['Mage', 2], ['Assassin', 2], ['Sorcerer', 1], ['Knight', 3]]) { const g = game(c); g.press(slot); assert.equal(g.S().ready[L.CLASS_ARTS[c][slot - 1].id] ?? 0, 0, `${c}: nobody there costs nothing`); }
});

test('EVERY STRIKE\'S rider runs, and a strike that missed lands all the same', () => {
  for (const c of L.CLASS_NAMES_18) for (const x of L.CLASS_ARTS[c]) if (x.how === 'tech') {
    const f = foeAt(0, 2), g = game(c, [f], { w: x.bow ? BOW : DAGGER }), id = L.TECH + x.id, warn = console.warn, said = []; console.warn = (...a) => said.push(a);
    try { tellTechniqueUsed(id, {}, g.e); tellTechniqueLanded({ id, bfBeat: 1 }, f, 0); g.run(1); } finally { console.warn = warn; }
    assert.deepEqual(said, []); assert.ok(g.hits.length > 0, x.id);
  }
  const f = foeAt(0, 2), g = game('Warrior', [f]);
  for (let i = 0; i < 5; i++) tellTechniqueLanded({ id: 'ca.sunder-armor' }, f, 9);
  assert.ok(Math.abs(blowTakenScale(g.e, f.entity, DAGGER) - 1.36) < 1e-9, 'three times at most');
  assert.equal(blowTakenScale(g.e, f.entity, null, { kind: 'spell' }), 1, 'armor is nothing to a spell');
  const m = foeAt(0, 2), t = game('Thief', [m]); tellTechniqueLanded({ id: 'ca.mug' }, m, 5); const gold = t.e.goldPieces; assert.ok(gold > 0); tellTechniqueLanded({ id: 'ca.mug' }, m, 5); assert.equal(t.e.goldPieces, gold, 'once each');
});

test('WHAT LASTS: rage holds death off and wears out; Reraise stands you up; the shield drinks; the siphon turns spells to Magicka', () => {
  let g = game('Barbarian'); g.press(2); assert.ok(swingPacePct({ entity: g.e }) >= 50); g.e.health = 5; assert.equal(hurtPlayer(g.e, 50), false); assert.equal(g.e.health, 1); g.run(11); assert.ok(runSpeedMult() < 1, 'worn out');
  g = game('Healer'); g.press(2); g.e.health = 5; hurtPlayer(g.e, 50); g.run(0.2); assert.equal(g.e.health, 50); g.e.health = 5; hurtPlayer(g.e, 50); assert.equal(g.e.health, 0, 'once');
  g = game('Battlemage'); g.press(1); g.e.health = 80; hurtPlayer(g.e, 20); assert.equal(g.e.health, 69); const mp = g.e.magicka; g.run(5); assert.ok(g.e.magicka < mp - 8); g.press(1); assert.ok(!g.S().on['shimmering-shield']);
  g = game('Sorcerer'); g.press(3); g.e.magicka = 10; spellAtMe(true); hurtPlayer(g.e, 25); spellAtMe(false); assert.equal(g.e.health, 80); assert.equal(g.e.magicka, 35); hurtPlayer(g.e, 25); assert.equal(g.e.health, 55, 'a fall is no spell');
  g.press(2); assert.ok(Number(g.S().mode.wrath) > 40);
  g = game('Nightblade'); g.press(3); assert.equal(afterimagesLeft(g.e), 3);
  g = game('Thief'); g.step(); assert.equal(handsShare(), 0.5); g = game('Knight'); g.step(); assert.equal(handsShare(), 1);
});

test('ON FOES: ice shatters, snares hold, fields close, a mark and a poison add up, and nothing reaches past its walls', () => {
  let f = foeAt(0, 6), g = game('Mage', [f]); f.entity.activeEffects = [{ kind: 'paralyze', roundsRemaining: 5 }]; g.press(2); assert.ok(f.dead, 'the frozen shatter');
  f = foeAt(0, 6); g = game('Mage', [f]); g.press(2); assert.ok(!f.dead && f.entity.health < 200);
  f = foeAt(0, 9); g = game('Burglar', [f]); g.press(1); g.run(1); assert.equal(g.hits.length, 0); f.ai.feet = [0, 0, 1]; g.run(3); assert.ok(g.hits.length >= 2, 'it bleeds'); assert.ok(f.ai.staggerUntil > 0, 'and is held');
  f = foeAt(0, 5); g = game('Healer', [f]); g.press(1); assert.ok(blowTakenScale(g.e, f.entity) < 0.01); g.run(7); assert.equal(blowTakenScale(g.e, f.entity), 1);
  f = foeAt(0, 5); g = game('Assassin', [f]); g.press(2); assert.ok(Math.abs(blowTakenScale({}, f.entity) - 1.3) < 1e-9);
  f = foeAt(0, 5); g = game('Bard', [f]); g.press(1); assert.ok(Math.abs(blowTakenScale(f.entity, g.e) - 0.67) < 1e-9);
  f = foeAt(0, -5); g = game('Assassin', [f]); g.press(2); assert.equal(blowTakenScale({}, f.entity), 1, 'one behind is not looked at');
  f = foeAt(0, 2); g = game('Burglar', [f]); f.ai.yaw = Math.PI; g.press(2); assert.equal(blowTakenScale({}, f.entity), 1, 'it sees you'); f.ai.yaw = 0; g.press(2); assert.ok(blowTakenScale({}, f.entity) > 1.3, 'from behind');
  assert.ok(handBlow(g.e, DAGGER) > 2 && L.aimMult(0) === 1 && L.aimMult(3) === 2.5);
});

test('SHADOW STEP: to its back at once, turned on it, with a critical blow in hand', () => {
  const f = foeAt(0, 9), g = game('Nightblade', [f]); g.press(1);
  assert.ok(Math.abs(g.motor.pos[2] - 10.3) < 0.01, `behind it: ${g.motor.pos}`); assert.deepEqual(g.faced, [[0, 0, 9]]); assert.equal(g.S().next.mult, L.CRIT);
  const n = game('Nightblade', [foeAt(0, 20)]); n.press(1); assert.deepEqual(n.motor.pos, [0, 0, 0]); assert.equal(n.S().ready['shadow-step'] ?? 0, 0);
});

test('HELD UNDER A WINDOW: no press, no clock', () => {
  const g = game('Monk'); const t0 = g.S().t; g.step([false, false, true], 1, { blocked: true }); assert.equal(g.S().t, t0); assert.equal(g.S().ready.chakra ?? 0, 0);
});

test('NO CLASS OF ONE\'S OWN at creation, unless Settings asks for it', () => {
  const careers = [{ name: 'Mage', career: {} }, { name: 'Knight', career: {} }], mk = () => Object.assign(Object.create(ChargenFlow.prototype), { careers });
  assert.equal(Object.assign(mk(), { ownClass: false }).classRowCount(), 2); assert.equal(Object.assign(mk(), { ownClass: true }).classRowCount(), 3);
});
