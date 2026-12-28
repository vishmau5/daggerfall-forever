// @ts-check
// NO-DIRECTIONS (Daggerfall Ultimate): an attack is one press. Bunnyfall 0.2.245-0.247 (Killbow/bunnyfall src/combat/swingIntent.js) chose
// the cut by the movement keys held, and the phone's Attack button by a slide; both are gone. Every swing is a plain one, left and right in
// turn, with `chosen: false` so it carries neutral swing modifiers, however the player moves; a charged heavy blow is an overhead chop.

/** @param {any} _keys the movement keys, which no longer matter @param {string | null} [last] the swing before this one @returns {{ strike: string, chosen: boolean }} */
export const intentStrike = (_keys, last = null) => ({ strike: last === 'StrikeRight' ? 'StrikeLeft' : 'StrikeRight', chosen: false });
/** @param {any} [_keys] @returns {string} */
export const heavyStrike = (_keys) => 'StrikeDown';
