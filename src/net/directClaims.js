// @ts-check
// CO-OP CLAIMS (Daggerfall Ultimate): a boss's receipt settled on this device. On the public servers a serpent's, a dragon's and a raid's
// receipt goes to the account service, and the hoard is given when it answers; a private game has no such service, so the receipt was kept and
// offered for ever and the hoard never came. Here the receipt pays at once - the spoils pool's own mark still gives each one once.
import { privateRunOn } from './privateServer.js';

/** The carriers' shape (net/serpent/serpentClaims.js and its twins), paid directly. @param {(entry: any) => any} pay */
export const directClaims = (pay) => ({
  add(/** @type {string} */ r, /** @type {string} */ ch, /** @type {string|null} */ nm = null, lv = 1, hd = false) {
    try { Promise.resolve(pay({ r, ch, nm, lv, hd })).catch((e) => console.warn('[claims] spoils', e?.message ?? e)); } catch (e) { console.warn('[claims] spoils', /** @type {any} */ (e)?.message ?? e); }
    return true;
  },
  tick() {},
});
/** Whether this game settles its own receipts: a private game's. */
export const settlesHere = () => privateRunOn();
