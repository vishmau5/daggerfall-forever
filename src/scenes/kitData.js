// @ts-check
// THE CREATION KIT, WHAT THERE IS TO BUILD WITH (Daggerfall Ultimate): read out of the player's own game files a little at a time - every
// piece the original dungeons are made of (by what it is and how large), their doors, moving things and pictures, every town of the
// bay, and the people. Nothing of the game's is kept here or shared: a mod holds numbers alone.
import { RDB_RESOURCE_TYPES, BLOCK_TYPES } from '../formats/blocksFile.js';
import { longitudeLatitudeToMapPixel } from '../formats/mapsFile.js';
import { roomList, EXIT_MODEL } from '../systems/kit/kitDungeon.js';
import { ENEMY_BASICS, ENEMY_NAMES } from '../characters/enemy/enemyBasics.js';
import { MOBILE_TYPES } from '../characters/mobile/mobileTypes.js';
import { t } from '../systems/textManager.js';

const DOORS = new Set(['DOR', 'DDR', 'NEW', 'CAV']);
/** Every enemy the game has: [{ b, name }]. */
export function enemyList() {
  const out = [], names = Object.fromEntries(Object.entries(MOBILE_TYPES).map(([k, v]) => [v, k.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2')]));
  for (const [k, b] of Object.entries(ENEMY_BASICS)) { const n = Number(k); if (Number.isInteger(n) && n >= 0 && n < 256 && /** @type {any} */ (b)?.maleTexture) out.push({ b: n, name: names[n] ?? ENEMY_NAMES[n] ?? `#${n}` }); }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** `{ blocks, maps, catalogue, radius(id) }`. @param {any} o */
export function createKitData({ blocks, maps, catalogue, radius, later = setTimeout }) {
  const models = new Map(), flats = new Map(); let next = 0, groups = /** @type {any[]|null} */ (null), towns = /** @type {any[]|null} */ (null), told = () => {};
  const total = blocks?.count ?? 0;
  function step() {
    const till = performance.now() + 8;
    while (next < total && performance.now() < till) {
      const i = next++;
      try {
        if (blocks.getBlockType(i) !== BLOCK_TYPES.Rdb) continue;
        const rdb = (blocks.readClassicBlock ? blocks.readClassicBlock(i) : blocks.getBlock(i))?.rdbBlock;
        for (const g of rdb?.objectRootList ?? []) for (const o of g.rdbObjects ?? []) {
          if (o.type === RDB_RESOURCE_TYPES.Model) { const r = rdb.modelReferenceList[o.resources.modelResource.modelIndex]; if (!r || !(r.modelIdNum > 0) || r.modelIdNum === EXIT_MODEL) continue; const m = models.get(r.modelIdNum) ?? { m: r.modelIdNum, n: 0, d: '', u: null }; m.n++; if (DOORS.has(r.description)) m.d = r.description; if (o.resources.modelResource.actionResource?.flags) m.acts = true; models.set(r.modelIdNum, m); }
          else if (o.type === RDB_RESOURCE_TYPES.Flat) { const f = o.resources.flatResource; if (f.textureArchive === 199) continue; const k = `${f.textureArchive}.${f.textureRecord}`, had = flats.get(k) ?? { f: [f.textureArchive, f.textureRecord], n: 0 }; had.n++; flats.set(k, had); }
        }
      } catch { /* a block that cannot be read has nothing in it */ }
    }
    if (next < total) { later(step, 12); told(); } else finish();
  }
  function finish() {
    const all = [...models.values()].map((m) => ({ ...m, r: radius(m.m) ?? 1 })), name = (/** @type {any} */ x) => catalogue.nameOf?.(x) ?? '';
    const sort = (/** @type {any[]} */ l) => l.sort((a, b) => b.n - a.n || a.m - b.m), word = (/** @type {any[]} */ l, /** @type {string} */ w) => sort(l).map((m, i) => ({ m: m.m, ...(m.d ? { d: m.d } : {}), name: name(m) || `${w} ${i + 1}`, r: m.r }));
    const still = all.filter((m) => !m.d && !m.acts);
    groups = [
      { id: 'hall', name: t('dff.kit.halls', 'Large rooms'), items: word(still.filter((m) => m.r >= 11), t('dff.kit.hall1', 'Large room')) }, { id: 'room', name: t('dff.kit.rooms', 'Rooms'), items: word(still.filter((m) => m.r >= 6.5 && m.r < 11), t('dff.kit.room1', 'Room')) },
      { id: 'way', name: t('dff.kit.ways', 'Corridors and stairs'), items: word(still.filter((m) => m.r >= 3.2 && m.r < 6.5), t('dff.kit.way1', 'Passage')) }, { id: 'bit', name: t('dff.kit.bits', 'Small pieces and furniture'), items: word(still.filter((m) => m.r < 3.2), t('dff.kit.bit1', 'Piece')) },
      { id: 'door', name: t('dff.kit.doors', 'Doors'), items: word(all.filter((m) => m.d), t('dff.kit.door1', 'Door')) }, { id: 'move', name: t('dff.kit.moving', 'Levers, lifts and traps'), items: word(all.filter((m) => !m.d && m.acts), t('dff.kit.move1', 'Moving thing')) },
      { id: 'flat', name: t('dff.kit.pictures', 'Pictures: lights, plants, bones'), items: [...flats.values()].sort((a, b) => b.n - a.n).map((x) => ({ f: x.f, name: name(x) || `${t('dff.kit.picture1', 'Picture')} ${x.f.join('.')}` })) },
    ].filter((g) => g.items.length);
    told();
  }
  return {
    start(/** @type {() => void} */ fn) { told = fn; catalogue.read(fn); later(step, 30); },
    share: () => (total ? next / total : 1), parts: () => groups, people: () => catalogue.people?.() ?? [], rooms: () => roomList(blocks),
    /** Every place on the map: [{ name, region, p: [x, y], town }]. */
    places() {
      if (towns) return towns;
      towns = [];
      for (let r = 0; r < (maps?.regionCount ?? 0); r++) { // BAY-OWN: Creation Kit reads raw MAPS.BSA regions before worldPlaces boots
        let reg = null; try { reg = maps.getRegion(r); } catch { continue; }
        const rows = reg?.mapTable ?? [], names = reg?.mapNames ?? [];
        rows.forEach((/** @type {any} */ row, /** @type {number} */ i) => { const q = longitudeLatitudeToMapPixel(row.longitude, row.latitude); if (names[i] && q) /** @type {any[]} */ (towns).push({ name: names[i], region: reg.name ?? maps.getRegionName(r), p: [q.x, q.y], town: [0, 1, 2, 11].includes(row.locationType) ? 1 : 0 }); });
      }
      return towns.sort((a, b) => b.town - a.town || a.name.localeCompare(b.name));
    },
  };
}
