// @ts-check
// THE THING MADE READY TO THROW: a flask or bomb used from the pack or a quick slot is what the Throw button takes next
// (combat/thrownItemsRig.js). A module of its own, so that the use of an item need not know the aiming.
let _ready = /** @type {any} */ (null);
export const readyThrow = (/** @type {any} */ item) => { _ready = item ?? null; };
/** What was made ready, once: the aiming takes it and it is no longer waiting. */
export const takeReadyThrow = () => { const x = _ready; _ready = null; return x; };
