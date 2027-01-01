// @ts-check
// The `appearance` console command: the player's look, changed in the world and worn at once (characters/bodyLook.js).
import { autoBuildArms } from '../combat/weapon/weaponRig.js';

/** @param {{ me: any, reset: boolean, enhanced: boolean, show: (w: any) => any, relock: () => void }} o @returns {string|Promise<string>} */
export function openAppearance({ me, reset, enhanced, show, relock }) {
  const wear = () => { autoBuildArms(me).catch((/** @type {any} */ e) => console.warn('[look] the body would not be rebuilt', e?.message ?? e)); };
  if (reset) { me.bodyLook = null; wear(); return 'Your body is its race\'s own again.'; }
  if (!enhanced) return 'Your look can be changed with the enhanced interface only.';
  return import('../ui/enhanced/lookPanel.js').then(({ createLookWindow }) => {
    // the console closes first, and gives the pointer back as it does
    setTimeout(() => {
      const w = createLookWindow({ who: me, relock, onDone: (got) => { me.faceIndex = got.faceIndex; me.bodyLook = got.bodyLook; wear(); } });
      if (show(w) === false) w.close();
    }, 80);
    return 'Close the console to change your look.';
  });
}
