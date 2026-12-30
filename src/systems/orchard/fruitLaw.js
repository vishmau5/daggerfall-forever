// @ts-check
// FRUIT TREES (Daggerfall Ultimate): some of the land's own trees bear fruit - which, by their climate - to pick, eat, and sell at a General Store.
// What a tree holds, when it bears again, the six fruits as items and food, and the book of the trees picked (saved with the character).
import { registerCustomTemplates, registerItemUseHandler, registerOwnItemImage, registerTemplateLore, setItemFields, mintCondition } from '../item/itemTemplates.js';
import { registerModSaveData } from '../modSaveData.js';
import { addVendorTextures, decodePng } from '../textureReplacement.js';
import { APP_ROOT } from '../appRoot.js';
import { eatFood } from '../survival/items.js';
import { registerFoods } from '../survival/food.js';
import { survivalOn, survivalRules } from '../survival/switch.js';
import { SURVIVAL_RULES } from '../survival/difficulty.js';
import { worldMinutes } from '../worldTick.js';

export const FRUIT_PREF = 'fruitTrees';
export const FRUIT_ARCHIVE = 38710;
/** `price` what one is worth: a store pays about that. @typedef {{ t: number, key: string, name: string, tree: string, price: number }} Fruit */
export const FRUITS = Object.freeze(/** @type {Fruit[]} */ ([
  { t: 5920, key: 'apple', name: 'Ripe Apple', tree: 'Apple Tree', price: 4 },
  { t: 5921, key: 'orange', name: 'Ripe Orange', tree: 'Orange Tree', price: 5 },
  { t: 5922, key: 'pear', name: 'Pear', tree: 'Pear Tree', price: 5 },
  { t: 5923, key: 'cherry', name: 'Cherries', tree: 'Cherry Tree', price: 4 },
  { t: 5924, key: 'dates', name: 'Dates', tree: 'Date Tree', price: 6 },
  { t: 5925, key: 'banana', name: 'Bananas', tree: 'Banana Tree', price: 6 },
]).map(Object.freeze));
const BY_T = new Map(FRUITS.map((f) => [f.t, f])), BY_KEY = new Map(FRUITS.map((f) => [f.key, f]));
export const fruitOf = (/** @type {any} */ item) => BY_T.get(item?.templateIndex) ?? null;

registerCustomTemplates(FRUITS.map((f, i) => ({ group: 'UselessItems2', index: f.t, name: f.name, baseWeight: 0.1, hitPoints: 90, basePrice: f.price, rarity: 1, stackable: true, worldTextureArchive: FRUIT_ARCHIVE, worldTextureRecord: i, playerTextureArchive: 0, playerTextureRecord: 0 })));
registerFoods(Object.fromEntries(FRUITS.map((f) => [f.t, { name: f.name, satiety: 60, keeps: 92, raw: false, thirst: 10, stale: 'Soft', stack: true }])));
function eat(/** @type {any} */ item, /** @type {any} */ list, /** @type {any} */ ctx = {}) {
  const now = Number.isFinite(ctx.nowMinute) ? ctx.nowMinute : worldMinutes();
  if (survivalOn()) return eatFood(item, list, { entity: ctx.entity ?? null, now, rolls: ctx.rolls ?? Math.random, currentDay: Math.trunc(now / 1440), rules: survivalRules() ?? SURVIVAL_RULES.casual }) ?? { kind: 'none' };
  if ((item.stackCount ?? 1) > 1) item.stackCount--; else { const i = Array.isArray(list) ? list.indexOf(item) : -1; if (i >= 0) list.splice(i, 1); }
  return { kind: 'ate', text: `You eat the ${fruitOf(item)?.name.toLowerCase()}.` };
}
FRUITS.forEach((f, record) => {
  registerOwnItemImage(f.t, (/** @type {any} */ _i, { forPaperDoll = false } = {}) => (forPaperDoll ? null : { archive: FRUIT_ARCHIVE, record }));
  registerTemplateLore(f.t, 'Fresh off the tree. Use it to eat, or sell it at a General Store before it spoils.');
  registerItemUseHandler(f.t, eat);
});
export function createFruit(/** @type {string} */ key, n = 1) {
  const f = BY_KEY.get(key);
  return f ? mintCondition(setItemFields({ group: 'UselessItems2', templateIndex: f.t, shortName: f.name, longName: f.name, value: f.price, stackCount: Math.max(1, n | 0) })) : null;
}
let _art = false;
export function installFruitArt() {
  if (_art) return;
  _art = true;
  const load = async (/** @type {string} */ key) => { const r = await fetch(new URL(`art/fruit/${key}.png`, APP_ROOT ?? globalThis.document?.baseURI ?? 'http://localhost/').href); if (!r.ok) throw new Error(`[fruit] ${key}: ${r.status}`); return decodePng(new Uint8Array(await r.arrayBuffer())); };
  addVendorTextures(FRUITS.map((f, record) => ({ archive: FRUIT_ARCHIVE, record, frame: 0, map: 'Albedo', standIn: true, readOnly: true, fileName: `fruit_${f.key}`, build: () => load(f.key) })));
}

/** Who bears in a climate (its summer nature archive), and one tree in how many. */
const LAND = Object.freeze(/** @type {Record<number, { one: number, kinds: string[] }>} */ ({
  500: { one: 8, kinds: ['banana', 'orange'] }, 501: { one: 6, kinds: ['orange', 'dates', 'pear'] }, 502: { one: 9, kinds: ['orange', 'banana'] }, 503: { one: 4, kinds: ['dates'] },
  504: { one: 8, kinds: ['apple', 'pear', 'cherry'] }, 506: { one: 8, kinds: ['apple', 'cherry', 'pear'] }, 508: { one: 14, kinds: ['apple'] }, 510: { one: 14, kinds: ['pear', 'apple'] },
}));
const hash = (/** @type {number[]} */ ...n) => { let h = 2166136261; for (const x of n) { h = Math.imul(h ^ (Math.round(x * 8) | 0), 16777619); h ^= h >>> 13; } h = Math.imul(h ^ (h >>> 16), 2246822507); return (h ^ (h >>> 13)) >>> 0; };
/** The fruit the tree at (x, z) of a map pixel bears, or null: the same tree, the same fruit, always. Under `snow` every other one is bare. */
export function fruitOfTree(/** @type {number} */ base, /** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ x, /** @type {number} */ z, snow = false) {
  const land = LAND[base], h = hash(px, py, x, z);
  return land && h % land.one === 0 && !(snow && Math.floor(h / 97) % 2) ? land.kinds[Math.floor(h / land.one) % land.kinds.length] : null;
}
export const treeKey = (/** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ x, /** @type {number} */ z) => `${px},${py},${Math.round(x * 2)},${Math.round(z * 2)}`;
/** Days until a picked tree bears again. */
export const REGROW_DAYS = 3;
/** How many a picking gives: more from a quick hand, and at harvest time (the sixth month to the ninth). */
export function yieldOf(/** @type {number} */ day, /** @type {number} */ agility = 50, rnd = Math.random) { const month = Math.floor((((day % 360) + 360) % 360) / 30); return 2 + Math.floor(rnd() * 3) + (rnd() * 100 < agility - 20 ? 1 : 0) + (month >= 6 && month <= 9 ? 1 : 0); }

let picked = /** @type {Record<string, number>} */ ({});
export const trees = {
  get state() { return picked; },
  stamp: 0,
  bears: (/** @type {string} */ k, /** @type {number} */ day) => !(k in picked) || day - picked[k] >= REGROW_DAYS || day < picked[k],
  pick(/** @type {string} */ k, /** @type {number} */ day) { for (const x of Object.keys(picked)) if (trees.bears(x, day)) delete picked[x]; picked[k] = day; trees.stamp++; },
  load(/** @type {any} */ r) { picked = {}; if (r && typeof r === 'object' && !Array.isArray(r)) for (const [k, d] of Object.entries(r).slice(-600)) if (Number.isFinite(d)) picked[k] = Number(d); trees.stamp++; },
};
registerModSaveData('dff-fruit-trees', { newSaveData: () => ({}), getSaveData: () => ({ ...picked }), restoreSaveData: (/** @type {any} */ r) => trees.load(r), newGame: () => trees.load(null) });
