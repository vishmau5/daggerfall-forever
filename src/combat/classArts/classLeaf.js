// @ts-check
// CLASS ARTS, a leaf: two words other systems ask without reaching the abilities themselves. It imports nothing.
let landing = -1e9;
const now = () => globalThis.performance?.now?.() ?? 0;
/** A spell that is not the player's own begins, or has done, landing on the player (scenes/hostMagic.js). */
export function spellAtMe(/** @type {boolean} */ begins) { landing = begins ? now() : -1e9; }
/** Whether the harm at the door now is such a spell's: only while it lands, so a landing that broke off is soon forgotten. */
export const spellLanding = () => now() - landing < 60;
let hands = 1;
/** Fast Hands: the share of the usual time a potion or a meal takes (1 for all but a Thief). */
export const handsShare = () => hands;
export function setHandsShare(/** @type {number} */ n) { hands = n > 0 ? n : 1; }
