// @ts-check
// OLD PLACES, THE WALLS: a block of the player's own with a curtain wall stood round it - Castle Llugwych's in grey stone, a Brotherhood
// sanctuary's low and black. The block itself is untouched: a copy of it, under a name of our own, carries one model more. The wall keeps
// to the block's rim, and every side has a gate that stands open, so whichever way a door faces there is a way out to it.
import { MeshBuilder } from '../detStandIns.js';
import { CAPITAL_ART as A, art, gatedRun, squareTower, roundTower } from '../capitalShapes.js';
import { vanillaTexels } from '../capitalModels.js';
import { registerCustomModel } from '../customModels.js';
import { registerPortBlockOf } from '../../formats/worldData/worldDataReplacement.js';

export const WALL_MODELS = Object.freeze({ castle: 5991001, sanctuary: 5991002 });
/** Half a block, and how far inside its rim a wall runs, in metres. */
const HALF = 51.2, IN = 4.2;
export function buildOldWall(/** @type {'castle'|'sanctuary'} */ kind) {
  const mb = new MeshBuilder(), dark = kind === 'sanctuary', e = HALF - IN, stone = art(dark ? A.blueSlate : A.wallStone), thick = dark ? 1.2 : 2, h = dark ? 4.2 : 7.5, gate = 9, high = dark ? 3.4 : 5;
  const c = /** @type {[number, number][]} */ ([[-e, -e], [e, -e], [e, e], [-e, e]]);
  for (let i = 0; i < 4; i++) {   // each run with its outer face outward, so the merlons stand on it
    const p = c[(i + 1) % 4], q = c[i];
    gatedRun(mb, stone, p, q, thick, h, e, gate, high, 4);
  }
  for (const [x, z] of c) if (dark) squareTower(mb, x, z, 4, 6.4, { roofH: 0, wall: stone, foot: -4 }); else roundTower(mb, x, z, 3, 11, { wall: stone });
  // a pair of posts at every gate, a cloth on each
  for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) for (const s of [-1, 1]) {
    const off = gate / 2 + 1.4, x = nx * e + (nx ? 0 : s * off), z = nz * e + (nz ? 0 : s * off), side = dark ? 2 : 3.2;
    mb.box(stone, [x, (h + 1) / 2 - 2, z], [side, h + 5, side], 0.25);
    const ox = nx * (side / 2 + 0.06), oz = nz * (side / 2 + 0.06);
    mb.box(art(dark ? A.dark : A.cloth), [x + ox, h * 0.58, z + oz], nx ? [0.08, h * 0.45, 1.1] : [1.1, h * 0.45, 0.08], 0.4);
  }
  return vanillaTexels(mb.build());
}

const COPIES = /** @type {Map<string, string>} */ (new Map());   // our name -> the block it is made of
const INDEX = 909000;
/** The block a name of ours is a copy of, or the name itself. */
export const sourceOfBlock = (/** @type {string} */ name) => COPIES.get(name) ?? name;
/** The walled copy of a block: its name. @param {string} name @param {'castle'|'sanctuary'} kind */
export function walledBlock(name, kind) {
  const mine = `OLD${kind === 'castle' ? 'C' : 'S'}${name}`;
  if (COPIES.has(mine)) return mine;
  const index = INDEX + COPIES.size;
  const ok = registerPortBlockOf(mine, (/** @type {any} */ blocks) => {
    const b = blocks?.getBlockByName(name), rmb = b?.rmbBlock;
    if (!rmb) return null;
    const id = WALL_MODELS[kind];
    const wall = { objectId1: Math.floor(id / 100), objectId2: id % 100, modelId: String(id), modelIdNum: id, objectType: 0, unknown1: 0, unknown2: 0, unknown3: 0, xPos1: 0, yPos1: 0, zPos1: 0, xPos: 2048, yPos: 0, zPos: -2048, nullValue2: 0, xRotation: 0, yRotation: 0, zRotation: 0, unknown4: 0, unknown5: 0 };
    return { ...b, index, name: mine, servedName: mine, rmbBlock: { ...rmb, misc3dObjectRecords: [...(rmb.misc3dObjectRecords ?? []), wall] } };
  }, index);
  if (!ok) return null;
  COPIES.set(mine, name);
  return mine;
}
export function registerOldWalls() { for (const [kind, id] of Object.entries(WALL_MODELS)) registerCustomModel(id, () => buildOldWall(/** @type {any} */ (kind)), () => true, { climateFree: true }); }
