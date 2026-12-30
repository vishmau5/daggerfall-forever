// @ts-check
// BOW-BLOOM's ring: a circle round the screen's centre the size of the bow's bloom, drawn while it is open. Started
// by the first bloomed shot (bowShotAim), so no host wires it; the bow's pace mark starts with it. A departure: DFU
// has no bloom.
import { bowBloomNow, bowBloomShot, bowKindOf, bowShotStamp } from '../combat/bowBloom.js';
import { startBowPaceMark } from './bowPaceMark.js';
import { fieldOfView } from './viewSettings.js';

/** The ring's diameter in pixels for a bloom of `deg` on a view `height` tall at vertical field of view `fov` (radians). */
export const bloomRingPx = (deg, height, fov) =>
  Math.round((2 * (height / 2) * Math.tan((deg * Math.PI) / 180)) / Math.tan(fov / 2));

let _ring = /** @type {HTMLElement | null} */ (null);
let _ringRaf = 0;
let _lastPx = -1;

/** Draw the ring now: shown at the bloom's size, hidden once it closes. */
export function paintBowBloomRing(ring, deg, height, fov) {
  const px = deg > 0.05 ? bloomRingPx(deg, height, fov) : 0;
  const show = px >= 4;
  const wantDisplay = show ? 'block' : 'none';
  if (ring.style.display !== wantDisplay) ring.style.display = wantDisplay;
  if (show && px !== _lastPx) {
    _lastPx = px;
    ring.style.width = `${px}px`;
    ring.style.height = `${px}px`;
  } else if (!show) {
    _lastPx = -1;
  }
  return show;
}

function startRing() {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    !document.body ||
    typeof requestAnimationFrame === 'undefined'
  )
    return;
  if (!_ring) {
    const ring = document.createElement('div');
    Object.assign(ring.style, {
      position: 'fixed',
      left: '50%',
      top: '50%',
      transform: 'translate(-50%, -50%)',
      borderRadius: '50%',
      border: '2px solid rgba(240, 230, 210, 0.75)',
      boxShadow: '0 0 2px rgba(0, 0, 0, 0.8)',
      pointerEvents: 'none',
      zIndex: '30',
      display: 'none',
    });
    document.body.appendChild(ring);
    _ring = ring;
  }
  if (_ringRaf) return;
  const ring = _ring;
  const frame = () => {
    _ringRaf = 0;
    const deg = bowBloomNow();
    paintBowBloomRing(ring, deg, window.innerHeight, fieldOfView());
    if (deg > 0.05) _ringRaf = requestAnimationFrame(frame);
  };
  _ringRaf = requestAnimationFrame(frame);
}

/** A player's shot along `dir` from bow `weapon`: where it flies (combat/bowBloom.js), the ring and pace mark started. */
export function bowShotAim(dir, weapon = null) {
  startRing();
  startBowPaceMark();
  return bowBloomShot(dir, undefined, undefined, bowKindOf(weapon));
}
/** The dungeon lane's `extra` for a player's shot: BOW-FAST's stacks and BOW-KINDS' pull for a bow's (a gun's none), and a
 *  conjured round's word. */
export const bowShotExtra = (gun, summoned, weapon = null) => ({
  ...(gun ? {} : bowShotStamp(weapon)),
  ...(summoned ? { summoned: true } : {}),
});
