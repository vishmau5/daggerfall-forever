// PUT AWAY (Daggerfall Ultimate, Android): the game saved as the phone puts it away. A browser asks before it closes a page and the game
// saves on that question; Android asks nothing - an app in the background is ended whenever the phone wants its memory, and everything
// since the last save went with it. So the moment the app leaves the screen it is saved, into the character's AutoSave slot alone: a
// quick save or a named one is never written over.

export const PUT_AWAY_SLOT = 'AutoSave';
/** The least between two such saves - a glance at a message and back again writes one. */
export const PUT_AWAY_EVERY_MS = 20000;

/**
 * @param {{ phone: () => boolean, may: () => boolean, save: (slot: string) => unknown, now?: () => number }} d
 *   `may`: a living character stands in the world and nothing refuses a save (a death, a duel)
 * @returns {() => boolean} the door the page's hiding opens; answers whether it saved
 */
export function createPutAwaySave({ phone, may, save, now = () => performance.now() }) {
  let last = -Infinity;
  return () => {
    if (!phone() || now() - last < PUT_AWAY_EVERY_MS) return false;
    try {
      if (!may()) return false;
      const done = save(PUT_AWAY_SLOT) !== false;
      if (done) last = now();
      return done;
    } catch (e) {
      console.error('[phone] the save as the game was put away failed', e);
      return false;
    }
  };
}
