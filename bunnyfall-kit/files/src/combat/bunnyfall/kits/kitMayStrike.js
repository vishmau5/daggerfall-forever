// @ts-check
// dff-bunnyfall kit (BF-KIT1): Bunnyfall's abilityMayStrike (abilities/previewHits.js) for Daggerfall Forever - a foe
// the player's kit effects may touch: alive, and not one the player's own blows spare (an ally, a shipmate, a refugee,
// a sparring partner; combat/friendlyFire.js).
import { isAoeAlly, sparedByPlayer } from '../../friendlyFire.js';
/** @param {any} foe */
export const abilityMayStrike = (foe) => !!foe && !foe.dead && !(foe.entity?.health <= 0) && !isAoeAlly(foe) && !sparedByPlayer(foe);
