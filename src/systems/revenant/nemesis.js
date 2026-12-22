// NEMESIS: ANYONE WHO CAN HOLD A GRUDGE MAY COME BACK. The revenant arc (revenant.js) raises only an elite or a champion
// that carries the mark. Offline and on a private server, with the Nemesis rivals setting on, any enemy with a mind and a tongue may: the one
// that kills the player always does, and a badly hurt one sometimes runs for it and returns. Beasts, the mindless, the
// watch, quest foes and the town's own people stay as they were, and so do the public servers.
import { LivingTamrielConfig } from '../living/livingConfig.js';
import { isOnlinePage } from '../online/onlineLane.js';
import { ownWorld } from '../online/ownWorld.js';
import { MUTE_KINDS } from './revenantPersonality.js';

/** An ordinary foe under the flee line runs on this roll; an elite or a champion without the mark on the second. */
export const NEMESIS_FLEE_CHANCE = 0.15;
export const NEMESIS_FLEE_CHANCE_SPECIAL = 0.3;
/** Back in one to two days of the character's own, not two to four. */
export const NEMESIS_DUE = Object.freeze([1440, 2880]);

export const nemesisOn = () => ownWorld() && LivingTamrielConfig.nemesis > 0;

/** May this foe, no revenant yet, become one without the mark? `rec` its pool's record, where there is one. */
export function nemesisMayRise(entity, rec = null) {
  if (!entity || entity.revenant || !nemesisOn()) return false;   // a named one is its owner's already (a friend's, or one gone)
  // CO-OP: only a foe this player's own street stands - a friend's is the friend's nemesis, and a shared dungeon's nobody's
  if (rec && isOnlinePage() && (rec.puppet || rec._encounter !== true)) return false;
  const kind = entity.mobileType ?? rec?.mobileType;
  if (!Number.isInteger(kind) || MUTE_KINDS.has(kind)) return false;
  return !entity.summoned && rec?.townsfolk !== true && rec?.companion == null;
}
