// @ts-check
// THE CREATOR'S CATALOGUE (Daggerfall Ultimate): everything Daggerfall itself stands - its houses, shops, taverns, temples and
// palaces by what they are, its street pieces, furniture, plants and people - read out of the player's own BLOCKS.BSA a few
// blocks at a time (the home decorator's own reading, systems/decor/decorCatalogue.js), and the interior kit's walls and floors.
import { collectDecor, decorCatalogue, addDecorNature, DECOR_KINDS } from '../decor/decorCatalogue.js';
import { GEAR_PIECES, GEAR_STYLES } from '../gear/placeGear.js';
import { BUILDING_TYPES as B } from '../../world/buildingNames.js';
import { BLOCK_TYPES } from '../../formats/blocksFile.js';
import { t } from '../textManager.js';

/** The kinds of building, by DFLocation.BuildingTypes. */
const KINDS = /** @type {[string, () => string, () => string, number[]][]} */ ([
  ['house', () => t('dff.make.houses', 'Houses'), () => t('dff.make.house', 'House'), [B.House1, B.House2, B.House3, B.House4, B.House5, B.House6, B.HouseForSale]],
  ['shop', () => t('dff.make.shops', 'Shops'), () => t('dff.make.shop', 'Shop'), [B.Alchemist, B.Armorer, B.Bookseller, B.ClothingStore, B.FurnitureStore, B.GemStore, B.GeneralStore, B.PawnShop, B.WeaponSmith]],
  ['tavern', () => t('dff.make.taverns', 'Taverns'), () => t('dff.make.tavern', 'Tavern'), [B.Tavern]],
  ['temple', () => t('dff.make.temples', 'Temples'), () => t('dff.make.temple', 'Temple'), [B.Temple]],
  ['hall', () => t('dff.make.halls', 'Palaces, guilds and banks'), () => t('dff.make.hall', 'Hall'), [B.Palace, B.GuildHall, B.Bank, B.Library]],
  ['other', () => t('dff.make.others', 'Other buildings'), () => t('dff.make.other', 'Building'), []],
]);
const kindOfType = (/** @type {number} */ type) => KINDS.find((k) => k[3].includes(type))?.[0] ?? 'other';
const SKIP = new Set(['people', 'door', 'mods']);
export const kitName = (/** @type {any} */ g, /** @type {number} */ style) => `${g.name}, ${GEAR_STYLES[style]}`;

/** The buildings of a town block: each one's greatest model, counted by what the block says it is. */
export function collectBuildings(/** @type {any} */ b, /** @type {(id: number) => number|null} */ radius, /** @type {Map<number, any>} */ into) {
  const rmb = b?.rmbBlock, list = rmb?.fldHeader?.buildingDataList ?? [];
  (rmb?.subRecords ?? []).forEach((/** @type {any} */ sub, /** @type {number} */ i) => {
    let best = 0, r = 0;
    for (const m of sub?.exterior?.block3dObjectRecords ?? []) { const id = m?.modelIdNum, x = Number.isSafeInteger(id) && id > 0 ? radius(id) ?? 0 : 0; if (x > r) { r = x; best = id; } }
    if (!best) return;
    const had = into.get(best) ?? { model: best, r, n: 0, kinds: /** @type {any} */ ({}) }, k = kindOfType(list[i]?.buildingType);
    had.n++; had.kinds[k] = (had.kinds[k] ?? 0) + 1;
    into.set(best, had);
  });
  return into;
}

/** `{ blocks, radius(id), caption(a, r) }` the host's; `done()` told once. @param {any} o */
export function createCatalogue({ blocks, radius, caption, later = setTimeout }) {
  let started = false, next = 0;
  const total = Math.max(0, blocks?.count ?? 0), found = new Map(), built = new Map();
  let groups = /** @type {any[]|null} */ (null), people = /** @type {any[]} */ ([]);
  const names = new Map(), calls = /** @type {(() => void)[]} */ ([]);
  const kit = GEAR_PIECES.filter((g) => g.kind === 'build').flatMap((/** @type {any} */ g) => GEAR_STYLES.map((_, s) => ({ m: g.kit + 100 * s, name: kitName(g, s), part: g.part })));
  function finish() {
    const out = [{ id: 'kit', name: t('dff.make.kit', 'Walls, floors and stairs'), items: kit }];
    for (const [id, name, one] of KINDS) {
      const all = [...built.values()].filter((x) => Object.keys(x.kinds).sort((a, b) => x.kinds[b] - x.kinds[a])[0] === id).sort((a, b) => b.n - a.n || a.model - b.model);
      if (all.length) out.push({ id, name: name(), items: all.map((x, i) => ({ m: x.model, name: `${one()} ${i + 1}` })) });
    }
    const rest = decorCatalogue(addDecorNature(found)).filter((e) => !e.nude);
    for (const [kind, label] of Object.entries(DECOR_KINDS)) {
      if (SKIP.has(kind)) continue;
      const items = rest.filter((e) => e.kind === kind && !(e.model != null && built.has(e.model))).map((e) => (e.model != null ? { m: e.model, name: e.name } : { f: [...e.flat], name: e.name, ...(e.light ? { light: true } : {}) }));
      if (items.length) out.push({ id: `d_${kind}`, name: label, items });
    }
    people = rest.filter((e) => e.kind === 'people' && e.flat).map((e) => ({ f: [...e.flat], name: caption?.(e.flat[0], e.flat[1]) || t('dff.make.person', 'Person') }));
    groups = out;
    for (const g of groups) for (const x of g.items) names.set(x.m != null ? `m${x.m}` : `f${x.f.join('.')}`, x.name);
    for (const fn of calls.splice(0)) fn();
  }
  function step() {
    const till = performance.now() + 7;
    while (next < total && performance.now() < till) {
      try {
        const type = blocks.getBlockType(next);
        if (type === BLOCK_TYPES.Rmb || type === BLOCK_TYPES.Rdb) { const b = blocks.readClassicBlock ? blocks.readClassicBlock(next) : blocks.getBlock(next); if (b) { collectDecor([b], found); if (type === BLOCK_TYPES.Rmb) collectBuildings(b, radius, built); } }
      } catch { /* a block that cannot be read has nothing in it */ }
      next++;
    }
    for (const fn of calls) fn();
    if (next < total) later(step, 16); else finish();
  }
  return {
    /** Read, telling `fn` as it goes. */
    read(/** @type {() => void} */ fn) { if (groups) return true; if (fn && !calls.includes(fn)) calls.push(fn); if (!started) { started = true; later(step, 0); } return false; },
    ready: () => groups != null,
    share: () => (total ? next / total : 1),
    groups: () => groups ?? [],
    people: () => people,
    nameOf: (/** @type {any} */ p) => names.get(p.m != null ? `m${p.m}` : `f${(p.f ?? []).join('.')}`) ?? null,
  };
}
