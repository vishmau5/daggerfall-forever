// @ts-check
// BODY-WEIGHT (Daggerfall Ultimate): A FOE HAS A BODY. The idea is KINETIC's (gabrielczeta-ctrl, a physical-combat mod for
// Morrowind on OpenMW); the code is this port's own, made for Daggerfall's flats - none of KINETIC's is here.
//
//   A BLOW has weight: the weapon's, how far the swing was charged, how fast you came in, and how deep it cut. The body
//   has its own: its Strength, its health left. One against the other, never a die:
//     flinch     it rocks the way it was struck
//     stagger    it reels, and is held a moment
//     down       it falls, lies, and gets up again - not a boss, a giant, a flyer or a swimmer, and not twice in a while
//   MOMENTUM: running or falling into a blow gives it up to 15% more damage and a harder shove.
//   FLOW: a cut that starts where the last one that landed ended comes 12% faster.
//   DYING (bunnyfall/deathFall.js asks `fatalBlow`): the knees go, it kneels, it slumps; a heavy enough blow drops it at once.
//
// Only a foe this game runs is held or put down: one a friend's phone runs rocks here and stands there. Off on a public
// server (its foes are everyone's), with the switch "Weighted bodies", and with Combat feel off.
import { getPref } from '../systems/uiPrefs.js';
import { ownWorld } from '../systems/online/ownWorld.js';
import { playerDoor } from '../systems/playerDoor.js';
import { tacticsNow } from '../ai/tacticsClock.js';
import { combatFeelTier, weaponFeelWeight } from './combatFeel.js';
import { bossLike, holdFoe, localFoe } from './bunnyfall/kits/kitCore.js';

export const BODY = Object.freeze({
  STAGGER: 0.9, DOWN: 1.35,             // what a blow must weigh against the body
  FLINCH_S: 0.28, STAGGER_S: 0.55,      // how long each rocks
  FALL_S: 0.32, LIE_S: 0.65, RISE_S: 0.6,
  DOWN_REST_S: 7,                       // up again, this long before it can be put down once more
  FLAT: 82 * Math.PI / 180,
  RUN_FROM: 4, RUN_FULL: 8, DROP_FROM: 2, DROP_FULL: 7,   // m/s
  MOMENTUM_DAMAGE: 0.15,
  FLOW_S: 0.9, FLOW_TEMPO: 1.12,
  GIANT_M: 3.2,
});
const DOWN_S = BODY.FALL_S + BODY.LIE_S + BODY.RISE_S;
const clamp01 = (/** @type {number} */ v) => (v > 0 ? Math.min(1, v) : 0);

export const bodyWeightOn = () => getPref('bodyWeight') !== false && combatFeelTier() !== 'off' && ownWorld();

// ---- how fast the player comes in ----
/** @type {number[] | null} */ let _was = null;
const _vel = [0, 0, 0];
/** Every frame, from the weapon rig. @param {ArrayLike<number> | null} feet @param {number} dt */
export function stepBodyWeight(feet, dt) {
  if (!feet || !(dt > 0)) { if (!feet) { _was = null; _vel.fill(0); } return; }
  if (_was) {
    const k = Math.min(1, dt * 12), far = Math.hypot(feet[0] - _was[0], feet[2] - _was[2]) / dt;
    for (let a = 0; a < 3; a++) _vel[a] += ((far > 40 ? 0 : (feet[a] - _was[a]) / dt) - _vel[a]) * k;   // a door or a journey is no run
  }
  _was = [feet[0], feet[1], feet[2]];
}
/** 0..1: how much of the body is behind a blow along `dir` (unit xz). @param {number[]} vel @param {number[]} dir */
export function momentumOf(vel, dir) {
  const run = clamp01((vel[0] * dir[0] + vel[2] * dir[1] - BODY.RUN_FROM) / (BODY.RUN_FULL - BODY.RUN_FROM));
  return Math.max(run, clamp01((-vel[1] - BODY.DROP_FROM) / (BODY.DROP_FULL - BODY.DROP_FROM)));
}

/** What a blow weighs against the body it lands on. Pure. */
export function blowAgainst({ weight = 1, heavy = null, momentum = 0, damage = 0, max = 1, health = max, strength = 50 } = {}) {
  const blow = 0.55 * weight + 0.5 * (heavy ?? 0) + (heavy != null ? 0.1 : 0) + 0.35 * clamp01(momentum) + 1.1 * clamp01(damage / Math.max(1, max));
  return blow / (0.75 + 0.5 * clamp01(strength / 100) + 0.2 * clamp01(health / Math.max(1, max)));
}

// ---- the struck body ----
/** @type {WeakMap<object, { kind: string, at: number, way: number[], size: number, downAt: number }>} */
const bodies = new WeakMap();
/** @type {WeakMap<object, { score: number, at: number, down: boolean }>} a foe's batch -> the last blow it took */
const blows = new WeakMap();

const SIDE = /** @type {Record<string, number>} */ ({ StrikeLeft: -1, StrikeDownLeft: -0.7, StrikeRight: 1, StrikeDownRight: 0.7 });
/** The way a body rocks: away from the striker, and with the cut. @param {number[]} dir @param {string | undefined} state */
export function rockWay(dir, state) {
  const s = SIDE[state ?? ''] ?? 0, x = dir[0] - dir[1] * s, z = dir[1] + dir[0] * s, l = Math.hypot(x, z) || 1;
  return [x / l, z / l];
}
const canGoDown = (/** @type {any} */ foe) => {
  const b = foe.mobile?.basics?.behaviour ?? 'General';
  return b !== 'Flying' && b !== 'Aquatic' && b !== 'Spectral' && !bossLike(foe.entity) && !(foe.batch?.size?.h > BODY.GIANT_M);
};
const dirTo = (/** @type {any} */ foe) => {
  const me = playerDoor()?.feet?.() ?? _was, at = foe?.ai?.feet;
  if (!me || !at) return [0, 1];
  const x = at[0] - me[0], z = at[2] - me[2], l = Math.hypot(x, z);
  return l > 1e-6 ? [x / l, z / l] : [0, 1];
};

/**
 * The player's blow landed on `foe` for `damage`: the damage with the body's weight behind it, and the body's answer.
 * @param {any} foe @param {number} damage @param {{ weapon?: any, state?: string, heavy?: number | null }} [o]
 */
export function bodyStruck(foe, damage, { weapon = null, state = '', heavy = null } = {}) {
  if (!(damage > 0) || !foe?.entity || !bodyWeightOn()) return damage;
  const dir = dirTo(foe), momentum = momentumOf(_vel, dir), e = foe.entity;
  const dealt = momentum > 0 ? Math.max(1, Math.round(damage * (1 + BODY.MOMENTUM_DAMAGE * momentum))) : damage;
  const max = e.maxHealth > 0 ? e.maxHealth : Math.max(1, e.health ?? 1);
  const score = blowAgainst({ weight: weaponFeelWeight(weapon), heavy, momentum, damage: dealt, max, health: e.health ?? max, strength: e.stats?.strength ?? 50 });
  const now = tacticsNow(), was = bodies.get(foe);
  const lying = !!was && was.kind === 'down' && now < was.at + DOWN_S;
  if (foe.batch) blows.set(foe.batch, { score, at: now, down: lying });
  if (lying) return dealt;   // it lies there: the blow lands, the body has nowhere to go
  let kind = score >= BODY.STAGGER && !bossLike(e) ? 'stagger' : 'flinch';
  const mine = localFoe(foe);
  if (score >= BODY.DOWN && mine && canGoDown(foe) && !(was && was.downAt > 0 && now < was.downAt + DOWN_S + BODY.DOWN_REST_S) && holdFoe(foe, DOWN_S)) {
    kind = 'down';
    const m = foe.attack?.machine;   // the swing it was in goes down with it
    if (m) { m.state = 'Idle'; m.acc = 0; foe.attack._held = false; }
  }
  else if (kind === 'stagger' && mine) holdFoe(foe, BODY.STAGGER_S * 0.7);
  bodies.set(foe, { kind, at: now, way: rockWay(dir, state), size: Math.min(1, 0.45 + 0.6 * score), downAt: kind === 'down' ? now : was?.downAt ?? 0 });
  return dealt;
}

/** Is this foe on the ground from a blow of mine? @param {any} foe */
export const isDown = (foe, now = tacticsNow()) => { const b = bodies.get(foe); return !!b && b.kind === 'down' && now < b.at + DOWN_S; };

/** A body's lean (radians) and how much of its height has sunk, `t` seconds after the blow. Null: it stands. Pure. */
export function poseAt(/** @type {string} */ kind, /** @type {number} */ t, size = 1) {
  if (!(t >= 0)) return null;
  if (kind === 'down') {
    if (t >= DOWN_S) return null;
    if (t < BODY.FALL_S) { const u = t / BODY.FALL_S; return { lean: BODY.FLAT * u * u, sink: 0 }; }
    if (t < BODY.FALL_S + BODY.LIE_S) return { lean: BODY.FLAT, sink: 0 };
    // it gets a knee under itself, then stands
    const u = (t - BODY.FALL_S - BODY.LIE_S) / BODY.RISE_S;
    if (u < 0.55) { const v = u / 0.55; return { lean: BODY.FLAT + (0.3 - BODY.FLAT) * v * (2 - v), sink: 0.24 * v }; }
    const v = (u - 0.55) / 0.45;
    return { lean: 0.3 * (1 - v), sink: 0.24 * (1 - v) };
  }
  const reel = kind === 'stagger', dur = reel ? BODY.STAGGER_S : BODY.FLINCH_S;
  if (t >= dur) return null;
  const u = t / dur, up = 0.18, k = u < up ? u / up : Math.pow(1 - (u - up) / (1 - up), 2);   // struck at once, back slowly
  return { lean: (reel ? 0.42 : 0.2) * size * k, sink: reel ? 0.06 * k : 0 };
}

/** The cards this file leans: remembered here, for a field written on a batch after its birth splits its shape. @type {WeakSet<object>} */
const tipped = new WeakSet();
/** The foe's flat, posed: called by its host after the flat's origin and size are written. @param {any} foe */
export function poseBody(foe) {
  const batch = foe?.batch;
  if (!batch) return;
  if (foe.townMount && batch.origin && !foe.dead) batch.origin = [batch.origin[0], batch.origin[1] + foe.townMount, batch.origin[2]];   // TOWN-POLITICS: a horseman sits in the saddle
  const b = bodies.get(foe), p = b ? poseAt(b.kind, tacticsNow() - b.at, b.size) : null;
  if (!b || !p) { if (tipped.delete(batch)) batch.tip = null; return; }
  batch.tip = [b.way[0], b.way[1], Math.max(1e-4, p.lean)];
  tipped.add(batch);
  if (p.sink > 0 && batch.origin) batch.origin = [batch.origin[0], batch.origin[1] - p.sink * Math.abs(batch.size?.h ?? 0), batch.origin[2]];
}

/** How the body whose flat this is should die: `kneel`, `drop` (a blow too heavy to kneel from) or `lying` (already down). */
export function fatalBlow(/** @type {any} */ batch) {
  if (!bodyWeightOn()) return null;
  const b = batch ? blows.get(batch) : null;
  if (!b || tacticsNow() - b.at > 1) return 'kneel';
  return b.down ? 'lying' : b.score >= BODY.DOWN ? 'drop' : 'kneel';
}

// ---- the flow of cuts ----
const NEXT = /** @type {Record<string, string[]>} */ ({
  StrikeLeft: ['StrikeRight', 'StrikeDownRight'], StrikeRight: ['StrikeLeft', 'StrikeDownLeft'],
  StrikeDownLeft: ['StrikeRight', 'StrikeUp'], StrikeDownRight: ['StrikeLeft', 'StrikeUp'],
  StrikeDown: ['StrikeUp'], StrikeUp: ['StrikeDown', 'StrikeDownLeft', 'StrikeDownRight'],
});
/** @type {WeakMap<object, { state: string, landed: string, at: number, tempo: number }>} */
const flows = new WeakMap();
const flowOf = (/** @type {any} */ pw) => { let f = flows.get(pw); if (!f) flows.set(pw, (f = { state: 'Idle', landed: '', at: -99, tempo: 1 })); return f; };
/** The swing in hand landed. @param {any} pw @param {string} state */
export function cutLanded(pw, state) { const f = flowOf(pw); f.landed = state; f.at = tacticsNow(); }
/** The tempo of the swing in hand: settled as it starts, held till it ends. @param {any} pw @param {string} state */
export function flowTempo(pw, state) {
  const f = flowOf(pw);
  if (state !== f.state) {
    f.state = state;
    f.tempo = NEXT[f.landed]?.includes(state) && tacticsNow() - f.at < BODY.FLOW_S && bodyWeightOn() ? BODY.FLOW_TEMPO : 1;
  }
  return f.tempo;
}
