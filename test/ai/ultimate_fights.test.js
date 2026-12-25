// DAGGERFALL ULTIMATE'S FIGHTS (Bunnyfall's BF-REN1 and KIT113, brought into Daggerfall Ultimate): every creature shows its
// heavy blow before it lands, and each fights as one of six styles. The original's laws under them - who telegraphs, how a
// blow is wound up, dodged, feinted and punished - are held with both switches off in test/characters/enemy (tact4, tell3 to
// tell7), test/characters/feudmerge and test/ai/tell8_online. Here they are on, as the game ships; and each switch, off,
// puts the original's law back whole.
import '../modsOff.js';
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { setPref } from '../../src/systems/uiPrefs.js';
import { Collider } from '../../src/player/collider.js';
import { EnemyAI } from '../../src/characters/enemy/enemyMotor.js';
import { EnemyAttack } from '../../src/characters/enemy/enemyAttack.js';
import { MOBILE_TYPES as M } from '../../src/characters/mobile/mobileTypes.js';
import { TACT, setTacticsClock, resetTactics, noteLocalPlayer } from '../../src/ai/tactics.js';
import { liveBlows, resetBlows, blowConnects, blowTier, throwsBlows, blowFamily, blowShapesOf, BLOW } from '../../src/ai/foeBlows.js';
import { BF_REN1_KINDS } from '../../src/ai/blowShapes.js';
import { TELL, windupSeconds } from '../../src/ai/tells.js';
import { PROFILE_OF, ARCHETYPES, BREAK_SECONDS, profileFor, profileOf, afterBlow, profileBreaks, kiteBand } from '../../src/combat/bunnyfall/renaissance/fightProfiles.js';

const DT = 1 / 60;
let T = 0;
setTacticsClock(() => T);
beforeEach(() => { resetTactics(); resetBlows(); T = 0; setPref('enhancedAI', true); setPref('bfFightProfiles', true); setPref('bfFoeTells', true); });

function foe({ level = 12, mobileType = M.Orc, at = [0, 0, 8], ent: extra = {} } = {}) {
  const ent = { health: 300, maxHealth: 300, mobileType, level, ...extra };
  const ai = new EnemyAI(new Collider(() => 0), [...at], Math.atan2(-at[0], -at[2]), { vitals: () => ent });
  return { ai, atk: new EnemyAttack({ liveSpeed: () => 50, playerLevel: () => 5, reflexes: 2 }), ent };
}
function run(f, secs, player) {
  for (let s = 0; s < Math.round(secs / DT); s++) {
    T += DT;
    noteLocalPlayer(player, [0, 0, 1]);
    f.ai.update(DT, player); f.atk.update(DT, f.ai, player);
    if (f.ai._blowVerdict != null && T - (f.ai._blowAt ?? T) >= 0.1) blowConnects(f.ai, false, T);
  }
}
/** Math.random pinned at `r` while `fn` runs (0.05: a blow's chance passes, the first shape, a feint). */
function pinned(r, fn) { const had = Math.random; Math.random = () => r; try { return fn(); } finally { Math.random = had; } }
function untilWindup(f, player, secs = 60) {
  for (let s = 0; s < Math.round(secs / DT); s++) { run(f, DT, player); if (f.ai._tac?.state === 'windup') return liveBlows().get(f.ai) ?? null; }
  return null;
}

test('BF-REN1: every monster shows its heavy blow - beasts and brutes from level 1, armed ones from level 5; the class casters and the horse never', () => {
  assert.equal(blowFamily(M.Rat), 'beast');
  assert.equal(blowFamily(M.Ghost), 'blade');
  assert.equal(blowFamily(M.Zombie), 'brute');
  for (const kind of BF_REN1_KINDS) assert.ok(blowShapesOf(kind).length > 0 && throwsBlows({ level: 5, mobileType: kind }), `kind ${kind}`);
  assert.equal(throwsBlows({ level: 1, mobileType: M.Rat }), true, 'a beast from level 1');
  assert.equal(throwsBlows({ level: 1, mobileType: M.GrizzlyBear }), true);
  assert.equal(throwsBlows({ level: 1, mobileType: M.Zombie }), true, 'a brute from level 1');
  assert.equal(throwsBlows({ level: 4, mobileType: M.Ghost }), false, 'a blade not before 5');
  assert.equal(throwsBlows({ level: 5, mobileType: M.Ghost }), true);
  for (const caster of [M.Mage, M.Sorcerer, M.Healer, M.Horse_Invalid ?? 39]) assert.equal(throwsBlows({ level: 30, mobileType: caster }), false, `kind ${caster}`);
});

test('BF-REN1, its switch off: the original\'s law whole - the kinds it gave a blow throw none at any level, an elite\'s neither, and the rest from level 5', () => {
  setPref('bfFoeTells', false);
  for (const kind of BF_REN1_KINDS) for (const ent of [{ level: 30 }, { level: 30, eliteFoe: true }, { level: 1, revenant: { rank: 3 } }]) assert.equal(throwsBlows({ ...ent, mobileType: kind }), false, `kind ${kind}`);
  assert.equal(throwsBlows({ level: 4, mobileType: M.GrizzlyBear }), false);
  assert.equal(throwsBlows({ level: 5, mobileType: M.GrizzlyBear }), true);
  assert.equal(blowTier({ level: 4, mobileType: M.Giant }), false);
  const f = foe({ mobileType: M.Rat });
  assert.equal(pinned(0.05, () => untilWindup(f, [0, 0, 0], 20)), null, 'on the real motor: a rat only bites');
});

test('BF-REN1: a young foe\'s wind-up is a fifth longer below level 5, and never with the switch off', () => {
  const at = (level) => windupSeconds(0.8, { level }, { roll: 0.5 });
  assert.ok(Math.abs(at(4) / at(5) - 1.2) < 1e-9, `${at(4)} beside ${at(5)}`);
  setPref('bfFoeTells', false);
  assert.equal(at(4), at(5));
});

test('KIT113: every creature and class has its style; a revenant, a Shadow Boss, an avatar and a player keep their own; the switch off gives none', () => {
  for (let kind = 0; kind <= 42; kind++) assert.equal(profileOf(kind) != null, kind !== 39, `kind ${kind}`);
  for (let kind = 128; kind <= 146; kind++) assert.ok(profileOf(kind), `class ${kind}`);
  for (const style of PROFILE_OF.values()) assert.ok(ARCHETYPES[style], style);
  assert.equal(profileFor({ mobileType: M.Orc })?.name, 'duelist');
  assert.equal(profileFor({ mobileType: M.Giant })?.name, 'brute');
  for (const own of [{ revenant: { rank: 1 } }, { shadowBoss: true }, { apotheosisAvatar: true }, { isPlayer: true }]) assert.equal(profileFor({ mobileType: M.Orc, ...own }), null);
  setPref('bfFightProfiles', false);
  assert.equal(profileFor({ mobileType: M.Orc }), null);
});

test('KIT113 ON THE MOTOR: a duelist feints at any level, never two within three wind-ups; with the switch off an ordinary orc never does', () => {
  const player = [0, 0, 0];
  const f = foe();
  assert.equal(pinned(0.05, () => untilWindup(f, player))?.feint, true, 'an ordinary orc feints');
  pinned(0.05, () => run(f, 1.5, player));
  assert.equal(pinned(0.05, () => untilWindup(f, player))?.feint, undefined, 'and its next blow is honest');
  assert.ok(TELL.FEINT_GAP > 1);
  resetTactics(); resetBlows(); setPref('bfFightProfiles', false);
  assert.equal(pinned(0.05, () => untilWindup(foe(), player))?.feint, undefined);
});

test('KIT113: after its blow a brute stands still 1.2 to 1.8 s - the opening - and a stalker slips out of reach; a duelist does neither', () => {
  const step = (mobileType, roll) => { const s = { state: 'engage' }; return [afterBlow(s, { mobileType }, 10, TACT, () => roll), s]; };
  for (const [roll, until] of [[0, 11.2], [1, 11.8]]) {
    const [took, s] = step(M.Giant, roll);
    assert.deepEqual([took, s.state, Math.round(s.until * 10) / 10], [true, 'recover', until]);
  }
  const [slips, stalker] = step(M.Ghost, 0);
  assert.deepEqual([slips, stalker.state, stalker.until], [true, 'backoff', 10 + TACT.BACKOFF]);
  assert.equal(step(M.Orc, 0)[0], false);
  setPref('bfFightProfiles', false);
  assert.equal(step(M.Giant, 0)[0], false, 'off: the original\'s step back');
});

test('KIT113: a pack breaks once half of it is down, a swarm\'s last one runs, and a caster keeps further off', () => {
  const board = {}, wolf = () => ({ mobileType: M.Werewolf, health: 50 });
  const pack = [wolf(), wolf(), wolf(), wolf()], ais = pack.map(() => ({}));
  const broken = () => pack.map((ent, i) => profileBreaks(ais[i], board, ent, 1)).at(-1);
  assert.equal(broken(), false);
  pack[0].health = 0;
  assert.equal(broken(), false, 'one of four');
  pack[1].health = 0;
  assert.equal(broken(), true, 'half');
  assert.ok(BREAK_SECONDS > 0);
  const nest = {}, rats = Array.from({ length: 3 }, () => ({ mobileType: M.Rat, health: 5 })), them = rats.map(() => ({}));
  const last = () => rats.map((ent, i) => profileBreaks(them[i], nest, ent, 1)).at(-1);
  assert.equal(last(), false);
  rats[0].health = 0; rats[1].health = 0;
  assert.equal(last(), true, 'the last of the swarm');
  assert.deepEqual(kiteBand({ mobileType: M.Lich }, 4, 8), [6, 12]);
  assert.deepEqual(kiteBand({ mobileType: M.Orc }, 4, 8), [4, 8]);
  assert.ok(BLOW.sweep);
});
