// @ts-check
// THE CREATION KIT, THE DUNGEON (Daggerfall Ultimate): a dungeon of a mod as the game's own kind of dungeon block, so its doors open,
// its levers pull, its enemies wake and its map draws by the game's own rules. `blockOf` builds the block; `roomFrom` reads one of the
// player's own original blocks into the editor as a start; the shapes are world/rdbLayout.js's.
import { RDB_RESOURCE_TYPES, ROTATION_DIVISOR } from '../../formats/blocksFile.js';
import { GLOBAL_SCALE } from '../../world/meshReader.js';
import { PIECES_MAX } from './kitLaw.js';

export const KIT_BLOCK = 'KITDUNGN.RDB', KIT_BLOCK_INDEX = 900700, KIT_LOCATION_ID = 0x7fffd000, KIT_POSITION = 2 ** 37;
export const EXIT_MODEL = 70300, EDITOR = 199, TREASURE = 19, FOE = 15, START = 10, ENTER = 8;
/** The looks a dungeon may have: its climate and the wall pictures that go with it. */
export const CLIMES = Object.freeze([{ worldClimate: 224, climateType: 0 }, { worldClimate: 226, climateType: 100 }, { worldClimate: 231, climateType: 300 }, { worldClimate: 227, climateType: 400 }]);
/** The game's own actions a maker picks from, by their flag. */
export const USE = Object.freeze({ up: 4, down: 5, east: 2, west: 3, north: 6, south: 7, turn: 8, go: 14, lock: 16, unlock: 17, open: 18, close: 20, hurt: 21, poison: 26, drain: 28, chain: 30 });
export const TRIGGER = Object.freeze({ step: 1, press: 2, hit: 5, linked: 0 });

const none = () => ({ position: 0, axis: 0, duration: 0, magnitude: 0, nextObjectOffset: 0, flags: 0, previousObjectOffset: 0, nextObjectIndex: 0 });
const noModel = () => ({ xRotation: 0, yRotation: 0, zRotation: 0, modelIndex: 0, triggerFlagStartingLock: 0, triggerFlag_StartingLock: 0, soundIndex: 0, actionOffset: 0, actionResource: none() });
const flat = (/** @type {number} */ a, /** @type {number} */ r, x = {}) => ({ position: 0, textureBitfield: ((a << 7) | (r & 0x7f)) & 0xffff, textureArchive: a, textureRecord: r, flags: 0, magnitude: 0, soundIndex: 0, factionOrMobileId: 0, nextObjectOffset: -1, action: 0, isCustomData: false, ...x });
const noLight = () => ({ unknown1: 0, unknown2: 0, radius: 0 });
const deg = (/** @type {number} */ d) => Math.round(-d * ROTATION_DIVISOR);

/** The block of a dungeon: `mobileOf(foe)` the game's number of an enemy named. */
export function blockOf(/** @type {any} */ dg, /** @type {(foe: any) => number} */ mobileOf) {
  const refs = /** @type {any[]} */ ([]), at = new Map(), objects = /** @type {any[]} */ ([]);
  const refOf = (/** @type {number} */ id, d = '') => { const k = `${id}${d}`; if (!at.has(k)) { at.set(k, refs.length); refs.push({ modelId: String(id), modelIdNum: id, description: d }); } return at.get(k); };
  const put = (/** @type {any} */ o, /** @type {number} */ type, /** @type {any} */ r) => objects.push({ position: o.i, next: 0, previous: 0, index: objects.length, xPos: Math.round(o.at[0] / GLOBAL_SCALE), yPos: Math.round(-o.at[1] / GLOBAL_SCALE), zPos: Math.round(o.at[2] / GLOBAL_SCALE), resourceOffset: 0, type, resources: { modelResource: noModel(), flatResource: flat(0, 0), lightResource: noLight(), ...r } });
  const before = new Map();   // who sets a thing going
  for (const o of dg.objs) if (o.u?.nx) before.set(o.u.nx, o.i);
  for (const o of dg.objs) {
    if (o.k === 'm' || o.k === 'x') {
      const [x, y, z] = o.r ?? [0, 0, 0], u = o.u, m = { ...noModel(), xRotation: deg(x), yRotation: deg(y), zRotation: deg(z), modelIndex: refOf(o.k === 'x' ? EXIT_MODEL : o.m, o.d ?? ''), soundIndex: u?.sn ?? 0 };
      m.triggerFlagStartingLock = m.triggerFlag_StartingLock = ((o.lk ?? 0) << 4) | ((u?.tr ?? 0) & 15);
      if (u) m.actionResource = { ...none(), axis: u.ax, duration: u.du, magnitude: u.mg, flags: u.f, nextObjectOffset: u.nx || -1, previousObjectOffset: before.get(o.i) ?? -1 };
      else if (before.has(o.i)) m.actionResource = { ...none(), flags: o.d ? USE.open : USE.chain, nextObjectOffset: -1, previousObjectOffset: before.get(o.i) };   // a door that is set going opens; a link needs an act at both ends
      put(o, RDB_RESOURCE_TYPES.Model, { modelResource: m });
    } else if (o.k === 'f') put(o, RDB_RESOURCE_TYPES.Flat, { flatResource: flat(o.f[0], o.f[1], { factionOrMobileId: o.fa ?? 0, ...(o.u ? { action: o.u.f, flags: o.u.tr, magnitude: o.u.mg, soundIndex: o.u.sn, nextObjectOffset: o.u.nx || -1 } : {}) }) });
    else if (o.k === 'l') put(o, RDB_RESOURCE_TYPES.Light, { lightResource: { ...noLight(), radius: Math.round(o.rad / (GLOBAL_SCALE * 3)) } });
    else if (o.k === 'e') put(o, RDB_RESOURCE_TYPES.Flat, { flatResource: flat(EDITOR, FOE, { factionOrMobileId: mobileOf(o.foe), ...(o.calm ? { action: 99 } : {}) }) });
    else if (o.k === 't') put(o, RDB_RESOURCE_TYPES.Flat, { flatResource: flat(EDITOR, TREASURE) });
    else if (o.k === 's') {
      const level = dg.water == null ? 0 : Math.round(dg.water / (8 * GLOBAL_SCALE)) || 1;
      put(o, RDB_RESOURCE_TYPES.Flat, { flatResource: flat(EDITOR, START, { soundIndex: level }) });
    }
  }
  return { index: KIT_BLOCK_INDEX, name: KIT_BLOCK, servedName: KIT_BLOCK, position: KIT_POSITION, type: 2, rdbBlock: { modelReferenceList: refs, modelDataList: [], objectRootList: [{ rootOffset: 0, rdbObjects: objects }], unknownObjectList: [] } };
}
/** The made place the block stands in. `look` chooses among the wall pictures. */
export function locationOf(/** @type {any} */ mod, /** @type {any} */ dg, /** @type {any} */ where = {}) {
  const id = KIT_LOCATION_ID + (dg.look % 4000);
  return {
    name: dg.name || 'Dungeon', regionIndex: where.regionIndex ?? 17, regionName: where.regionName ?? 'Daggerfall', politic: where.politic ?? 145, locationIndex: -1, hasDungeon: true, climate: { ...CLIMES[dg.clime] },
    mapTableData: { mapId: 0, locationType: -1, dungeonType: 1, longitude: 0, latitude: 0 }, exterior: { exteriorData: { locationId: id } },
    dungeon: { recordElement: { header: { locationId: id, unknown: 0 } }, blocks: [{ x: 0, z: 0, blockName: KIT_BLOCK, isStartingBlock: true, blockIndex: 0, blockNumber: 0, blockNumberStartIndexBitfield: 0 }] },
    kit: { mod: mod.id, dungeon: dg.id },
  };
}
export const isKitDungeon = (/** @type {any} */ loc) => !!loc?.kit;
/** The blocks file, answering one name more. */
export const blocksWith = (/** @type {any} */ real, /** @type {any} */ made) => ({
  getBlockIndex: (/** @type {string} */ n) => (n === KIT_BLOCK ? KIT_BLOCK_INDEX : real ? real.getBlockIndex(n) : -1),
  getBlock: (/** @type {number} */ i) => (i === KIT_BLOCK_INDEX ? made : real ? real.getBlock(i) : null),
  getBlockByName: (/** @type {string} */ n) => (n === KIT_BLOCK ? made : real?.getBlockByName?.(n) ?? null),
});

/** An original block read into a dungeon's own objects, moved by `off` and numbered from `next`. */
export function roomFrom(/** @type {any} */ dfBlock, off = [0, 0, 0], next = 1) {
  const rdb = dfBlock?.rdbBlock, out = /** @type {any[]} */ ([]), ids = new Map();
  if (!rdb) return out;
  const all = (rdb.objectRootList ?? []).flatMap((/** @type {any} */ g) => g.rdbObjects ?? []);
  for (const o of all) ids.set(o.position, next++);
  const round = (/** @type {number} */ v) => Math.round(v * 1000) / 1000;
  for (const o of all) {
    if (out.length >= PIECES_MAX) break;
    const i = ids.get(o.position), at = [round(o.xPos * GLOBAL_SCALE + off[0]), round(-o.yPos * GLOBAL_SCALE + off[1]), round(o.zPos * GLOBAL_SCALE + off[2])];
    if (o.type === RDB_RESOURCE_TYPES.Model) {
      const m = o.resources.modelResource, d = rdb.modelReferenceList?.[m.modelIndex], a = m.actionResource ?? none(), lock = m.triggerFlagStartingLock ?? m.triggerFlag_StartingLock ?? 0;
      if (!d || !(d.modelIdNum > 0)) continue;
      const r = [m.xRotation, m.yRotation, m.zRotation].map((v) => round((((-v / ROTATION_DIVISOR) % 360) + 360) % 360)), exit = d.modelIdNum === EXIT_MODEL;
      const act = a.flags ? { u: { f: a.flags, ax: a.axis, du: a.duration, mg: a.magnitude, tr: lock & 15, sn: m.soundIndex ?? 0, nx: ids.get(a.nextObjectOffset) ?? 0 } } : {};
      out.push({ i, k: exit ? 'x' : 'm', at, ...(exit ? {} : { m: d.modelIdNum }), ...(r.some((v) => v) ? { r } : {}), ...(!exit && /^(DOR|DDR|NEW|CAV|TRP)$/.test(d.description) ? { d: d.description } : {}), ...(lock >> 4 ? { lk: lock >> 4 } : {}), ...(exit ? {} : act) });
    } else if (o.type === RDB_RESOURCE_TYPES.Light) out.push({ i, k: 'l', at, rad: Math.max(1, Math.min(24, round((o.resources.lightResource?.radius ?? 0) * GLOBAL_SCALE * 3))) });
    else if (o.type === RDB_RESOURCE_TYPES.Flat) {
      const f = o.resources.flatResource;
      if (f.textureArchive !== EDITOR) out.push({ i, k: 'f', at, f: [f.textureArchive, f.textureRecord], ...(f.factionOrMobileId > 0 ? { fa: f.factionOrMobileId } : {}), ...(f.action > 0 ? { u: { f: f.action, ax: 0, du: 0, mg: f.magnitude, tr: f.flags, sn: f.soundIndex, nx: ids.get(f.nextObjectOffset) ?? 0 } } : {}) });
      else if (f.textureRecord === START) out.push({ i, k: 's', at });
      else if (f.textureRecord === FOE && f.factionOrMobileId > 0) out.push({ i, k: 'e', at, foe: { b: f.factionOrMobileId & 0xff } });
      else if (f.textureRecord === 16 || f.textureRecord === FOE) out.push({ i, k: 'e', at, foe: { b: 7 } });
      else if (f.textureRecord === TREASURE) out.push({ i, k: 't', at });
    }
  }
  return out;
}
/** Every block of the player's own a dungeon may start from: [{ i, name }]. */
export function roomList(/** @type {any} */ blocks) {
  const out = [];
  for (let i = 0; i < (blocks?.count ?? 0); i++) { const n = blocks.getBlockName?.(i) ?? ''; if (/^[NWSBM]\d{7}\.RDB$/i.test(n)) out.push({ i, name: n, sort: n[0].toUpperCase() }); }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
