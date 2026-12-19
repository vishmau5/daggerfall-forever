// @ts-check
// BF-REN3 (Bunnyfall app-v0.1.14679, E6 "Fight profiles: six archetypes steer the tactics brain by creature id"):
// every classic and class creature fights as one of six archetypes, each a table of knobs DFF's tactics brain already
// has (ai/tactics.js, the Enhanced AI): its stance while it waits, wind-up and cooldown, feints, what it does after its
// blow, the kite band, attack tokens, and when it breaks. Bunnyfall's bestiary/profiles.js + ai/profileTactics.js in
// one file; a revenant, a Shadow Boss and an Apotheosis avatar keep their own rules. Pref bfFightProfiles (on).
import { getPref } from '../../../systems/uiPrefs.js';

/** How long a fallen or unseen member still counts in its pack's roster (seconds). */
export const ROSTER_KEEP_S = 30;
/** How long a broken pack runs (seconds; a lone coward runs TACT.FLEE_SECONDS). */
export const BREAK_SECONDS = 6;
/** Stances: the ring behind the target a stalker works round to, its step round it, the flank ring, arrival. */
export const STANCE = Object.freeze({ STALK_R: 2.6, STALK_STEP: 0.7, FLANK_R: 3.5, ARRIVED: 0.6, STEP_SPEED: 0.7 });

export const ARCHETYPES = Object.freeze({
  // Do not trade: dodge the shape and punish the long stand after it.
  brute: Object.freeze({ name: 'brute', stance: 'presses', windup: 1.15, cadence: 1.25, recover: Object.freeze([1.2, 1.8]), hop: 0, backoff: 'never', coward: false }),
  // Reads as a fencer: quicker blows and feints at any level.
  duelist: Object.freeze({ name: 'duelist', stance: 'presses', windup: 1, cadence: 0.8, feints: 'always', backoff: 'hurt' }),
  // Bites from your side while the pack is with it, and the pack breaks once half of it is down.
  pack: Object.freeze({ name: 'pack', stance: 'flanks', windup: 1, cadence: 1, backoff: 'hurt', breakShare: 0.5, strikeFrom: 60, patience: 1.5, packed: true }),
  // Keeps its distance to cast or shoot, and runs when cornered and hurt (its kite band x1.5 the classic one).
  caster: Object.freeze({ name: 'caster', stance: 'presses', windup: 1, cadence: 1, backoff: 'hurt', coward: true, kite: 1.5 }),
  // Many and weak: one more of them may attack at once, and the last one runs.
  swarm: Object.freeze({ name: 'swarm', stance: 'presses', windup: 1, cadence: 1.5, backoff: 'hurt', tokens: 1, solo: 3 }),
  // Circles to your back, strikes when you look away, and slips out of reach after every blow.
  stalker: Object.freeze({ name: 'stalker', stance: 'stalks', windup: 1, cadence: 1, backoff: 'strike', strikeFrom: 110, patience: 3 }),
});

const ids = (arch, list) => list.map((id) => [id, arch]);
/** Creature id to archetype name (Bunnyfall's table). The Horse (39) has none. */
export const PROFILE_OF = Object.freeze(new Map([
  ...ids('swarm', [0, 2, 3]),
  ...ids('caster', [1, 21, 32, 33, 35, 38]),
  ...ids('pack', [4, 5, 6, 9, 14, 20, 34, 40]),
  ...ids('duelist', [7, 8, 12, 15, 25, 26, 28, 29, 30, 42]),
  ...ids('stalker', [10, 11, 13, 18, 23]),
  ...ids('brute', [16, 17, 19, 22, 24, 27, 31, 36, 37, 41]),
  ...ids('caster', [128, 130, 131, 132, 134, 141, 142]),
  ...ids('duelist', [129, 136, 140, 143, 144, 145, 146]),
  ...ids('stalker', [133, 135, 137, 138, 139]),
  ...ids('swarm', [256, 257, 260, 281, 288]),
  ...ids('duelist', [258, 259, 261, 266, 275, 285]),
  ...ids('pack', [262, 263, 264, 267, 271, 277, 278, 280, 287]),
  ...ids('brute', [265, 269, 270, 272, 276, 279, 282, 284, 286, 289, 290]),
  ...ids('stalker', [268, 273, 274, 283]),
  ...ids('caster', [384, 388, 389, 398]),
  ...ids('duelist', [385, 386, 390, 391, 393, 395, 396, 397]),
  ...ids('stalker', [387, 392, 394]),
]));

export function profileOf(mobileType) {
  const a = PROFILE_OF.get(mobileType);
  return a ? ARCHETYPES[a] : null;
}

const on = () => {
  try {
    return getPref('bfFightProfiles') !== false;
  } catch {
    return true;
  }
};

/** The archetype an enemy fights as, or null. @param {any} ent */
export function profileFor(ent) {
  if (!ent || ent.revenant || ent.shadowBoss || ent.apotheosisAvatar || ent.isPlayer || !on()) return null;
  return profileOf(ent.mobileType);
}

export const profileWindup = (ent) => profileFor(ent)?.windup ?? 1;
export const profileCadence = (ent) => profileFor(ent)?.cadence ?? 1;
export const profileTokens = (ent) => profileFor(ent)?.tokens ?? 0;
export const profileCoward = (ent, classic) => profileFor(ent)?.coward ?? classic;
export const backsOffHurt = (ent) => profileFor(ent)?.backoff !== 'never';
/** The ranged kite's band [in, out]. */
export function kiteBand(ent, lo, hi) {
  const k = profileFor(ent)?.kite;
  return k ? [lo * k, hi * k] : [lo, hi];
}
export const feintsAlways = (ent, since, gap) => profileFor(ent)?.feints === 'always' && since >= gap;

/** After its blow: a brute stands still (the punish window), a stalker backs out of reach. False: the classic step. */
export function afterBlow(s, ent, now, T, roll = Math.random) {
  const p = profileFor(ent);
  if (s) s.stalkFrom = null;
  if (!s || !p) return false;
  if (p.recover) {
    s.state = 'recover';
    s.until = now + p.recover[0] + (p.recover[1] - p.recover[0]) * roll();
    s.backUntil = now + (p.hop ?? T.RECOVER_HOP);
    return true;
  }
  if (p.backoff === 'strike') {
    s.state = 'backoff';
    s.until = now + T.BACKOFF;
    s.backUntil = s.until;
    return true;
  }
  return false;
}

/** Degrees between a target's facing and the way to the enemy; null without a facing. */
export function offFacing(feet, target, fwd) {
  const vx = feet[0] - target[0],
    vz = feet[2] - target[2],
    l = Math.hypot(vx, vz),
    f = fwd ? Math.hypot(fwd[0], fwd[2]) : 0;
  if (!(l > 1e-6) || !(f > 1e-6)) return null;
  return (Math.acos(Math.max(-1, Math.min(1, (vx * fwd[0] + vz * fwd[2]) / (l * f)))) * 180) / Math.PI;
}

/** A stalker holds its blow until it stands behind its target, a pack hunter (its pack about) until it stands off the
 *  target's front, each for its patience. */
export function holdsBlow(s, ent, now, off, supported) {
  const p = profileFor(ent);
  if (!p?.strikeFrom || off == null || off >= p.strikeFrom || (p.packed && !supported)) return false;
  s.stalkFrom ??= now;
  return now - s.stalkFrom < (p.patience ?? 0);
}

/** Where its stance stands it, or null (presses: the classic ring). */
export function stancePoint(stance, feet, t, f) {
  const l = f ? Math.hypot(f[0], f[2]) : 0;
  if (!(l > 1e-6)) return null;
  const fx = f[0] / l,
    fz = f[2] / l;
  if (stance === 'stalks') {
    const here = Math.atan2(feet[0] - t[0], feet[2] - t[2]),
      back = Math.atan2(-fx, -fz);
    let d = back - here;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const a = here + Math.sign(d) * Math.min(Math.abs(d), STANCE.STALK_STEP);
    return [t[0] + Math.sin(a) * STANCE.STALK_R, feet[1], t[2] + Math.cos(a) * STANCE.STALK_R];
  }
  if (stance === 'flanks') {
    // the target's nearer side, square to its facing
    const side = (feet[0] - t[0]) * fz - (feet[2] - t[2]) * fx >= 0 ? 1 : -1;
    return [t[0] + fz * side * STANCE.FLANK_R, feet[1], t[2] - fx * side * STANCE.FLANK_R];
  }
  return null;
}

/** Walks a waiting enemy to its archetype's stance point (`walk` the brain's walkAway); false keeps the classic ring. */
export function profileHold(ai, ent, target, targetFwd, walk) {
  const p = profileFor(ent);
  if (!p || !target || !ai?.feet) return false;
  const pt = stancePoint(p.stance, ai.feet, target, targetFwd);
  if (!pt) return false;
  const dx = pt[0] - ai.feet[0],
    dz = pt[2] - ai.feet[2],
    d = Math.hypot(dx, dz);
  if (d <= STANCE.ARRIVED) return false; // there: the ring's own facing and footwork
  return walk(ai, dx / d, dz / d, STANCE.STEP_SPEED);
}

/** Whether a pack's (or a swarm's) fight on this target has broken: half the pack down, or the last of a swarm of
 *  `solo` or more left standing. Members stay on the target's board for ROSTER_KEEP_S after last seen. */
export function profileBreaks(ai, board, ent, now) {
  const p = profileFor(ent);
  if (!p || !(p.breakShare || p.solo) || !board) return false;
  const r = board.roster ?? (board.roster = new Map());
  r.set(ai, { arch: p.name, ent, seen: now });
  let total = 0,
    down = 0;
  for (const [o, e] of r) {
    if (now - e.seen > ROSTER_KEEP_S) {
      r.delete(o);
      continue;
    }
    if (e.arch !== p.name) continue;
    total++;
    if (!(e.ent.health > 0)) down++;
  }
  if (p.breakShare) return total >= 2 && down / total >= p.breakShare;
  return total >= (p.solo ?? Infinity) && total - down === 1;
}
