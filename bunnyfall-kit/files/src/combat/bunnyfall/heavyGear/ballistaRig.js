// @ts-check
// dff-bunnyfall kit: the Royal Ballista in the hands (Killbow/bunnyfall src/combat/heavyGearArt.js + heavyGearRig.js,
// AGPL-3.0). Its own five-cell strip on the bow's seven-frame machine, and a drawn ballista slows the player on foot to
// 60%. Daggerfall Forever's weapon rig asks for the art (artFor, BF-GEAR2) and steps the foot burden each frame.
import { WEAPON_TYPES, BOW_ANIMS, ALIGN } from '../../fpsWeapon.js';
import { decodePng } from '../../../systems/textureReplacement.js';
import { toScreenOrder } from '../../../formats/color32Order.js';
import { APP_ROOT } from '../../../systems/appRoot.js';
import { registerFootSpeedMod } from '../../../player/motor.js';
import { isBallistaItem, BALLISTA_FOOT_MULT } from './heavyGearIds.js';

export const BALLISTA_STRIP = Object.freeze({ file: 'art/bunnyfall-ballista/ballista-frames.png', cells: 5 });
// Maps the bow machine's seven frames (0 idle, 1 to 2 drawing, 3 hold, 4 to 6 loosed) onto ballista strip cells.
export const BALLISTA_FRAME_MAP = Object.freeze([0, 0, 0, 0, 1, 2, 3]);
export const BALLISTA_ANIMS = Object.freeze(BOW_ANIMS.map((a) => Object.freeze({ ...a, Alignment: ALIGN.Center, Offset: 0 })));

const url = (/** @type {string} */ file) => new URL(file, APP_ROOT ?? globalThis.document?.baseURI ?? 'http://localhost/').href;

function cropImage(/** @type {any} */ img, /** @type {{ x: number, y: number, w: number, h: number }} */ box) {
  const out = new Uint8ClampedArray(box.w * box.h * 4);
  for (let y = 0; y < box.h; y++) {
    const src = ((y + box.y) * img.width + box.x) * 4;
    for (let k = 0; k < box.w * 4; k++) out[y * box.w * 4 + k] = img.data[src + k];
  }
  return { width: box.w, height: box.h, data: out };
}

/** The ballista's frames, in the shape the rig's art cache holds (weaponType, anims, records). @param {any} renderer */
export async function loadBallistaArt(renderer) {
  const r = await fetch(url(BALLISTA_STRIP.file));
  if (!r.ok) throw new Error(`${BALLISTA_STRIP.file}: ${r.status}`);
  const img = await decodePng(new Uint8Array(await r.arrayBuffer()));
  const w = Math.floor(img.width / BALLISTA_STRIP.cells), h = img.height;
  const tex = [];
  for (let i = 0; i < BALLISTA_STRIP.cells; i++) tex.push(renderer.uploadTexture('img', `bf-ballista:${i}`, toScreenOrder(cropImage(img, { x: i * w, y: 0, w, h }))));
  return { weaponType: WEAPON_TYPES.Bow, anims: BALLISTA_ANIMS, records: [{ width: w, height: h, frames: BALLISTA_FRAME_MAP.map((i) => tex[i]) }] };
}

let _drawn = false;
registerFootSpeedMod('bf-royal-ballista', () => (_drawn ? BALLISTA_FOOT_MULT : 1));
/** Once a frame from the rig: whether a ballista is drawn (it slows the feet). */
export function stepBallistaRig(/** @type {{ weapon: any, sheathed: boolean, paralyzed: boolean }} */ o) {
  _drawn = !o.sheathed && !o.paralyzed && isBallistaItem(o.weapon);
}
