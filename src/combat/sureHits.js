// SURE-HITS (Daggerfall Ultimate): no hit rolls. A blow that reaches lands, whoever strikes, in a world of the player's own - offline or a
// private co-op game. The public servers keep the game's own roll: everyone there fights by one law.
//
// What used to decide WHETHER a blow landed - skill, Agility, Luck, dodging, armour, the swing - now decides HOW HARD: the old chance to hit is
// the share of the damage dealt. 60% to hit for 10 was 6 a swing over a fight, and is 6 every swing now, so no fight is longer or shorter for it
// and no skill is worth less. What a blow sets off beside its damage (a disease, a weapon's spell) keeps its old rate by the same share.
/** @type {(() => boolean) | null} */
let _sure = null;
/** The host's word whether blows land without a roll; none (the tests, the formulas alone) is the game's own law. @param {(() => boolean) | null} fn */
export const setSureHits = (fn) => {
  _sure = typeof fn === 'function' ? fn : null;
};
export const sureHits = () => !!_sure?.();

/** A blow's damage at its share: whole points, and a blow that landed is never nothing. @param {number} d @param {number} share */
export const sureDamage = (d, share) => (d > 0 && share < 1 ? Math.max(1, Math.round(d * share)) : d);
