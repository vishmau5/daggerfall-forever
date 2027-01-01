// @ts-check
// THE CREATION KIT, THE MAKING (Daggerfall Ultimate): a mod's item, spell or creature turned into the game's own. Each made thing carries
// `kit: '<mod>:<id>'`, so a quest knows its own sword from any other; the numbers stay the game's numbers.
import { createWeapon, WEAPONS_ENUM, ARMOR_ENUM } from '../../combat/enemyEquipment.js';
import { mintCondition, templateByIndex, setItemFields } from '../item/itemTemplates.js';
import { GROUP_TEMPLATE_INDICES } from '../item/itemTemplatesData.js';
import { EFFECT_COST_TABLE } from '../spellcost.js';
import { enchantmentTypes, enchantmentParamValues, enchantmentParamName } from '../enchantmentCatalogue.js';
import { ENCHANTMENT_TYPES } from '../../formats/magicDef.js';

export const kitKey = (/** @type {any} */ mod, /** @type {string} */ id) => `${mod.id}:${id}`;
const spaced = (/** @type {string} */ s) => s.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');

/** What an item may be made from, by its sort: [{ t, g, name }]. */
export function itemBases(/** @type {string} */ sort) {
  const of = (/** @type {any} */ e, /** @type {string} */ g) => Object.values(e).filter((t) => Number.isInteger(t) && templateByIndex(t)).map((t) => ({ t, g, name: templateByIndex(t).name }));
  if (sort === 'weapon') return of(WEAPONS_ENUM, 'Weapons').filter((x) => !/arrow/i.test(x.name));
  if (sort === 'armor') return of(ARMOR_ENUM, 'Armor');
  const out = [], seen = new Set();
  for (const [g, all] of Object.entries(GROUP_TEMPLATE_INDICES)) {
    if (/Weapon|Armor|Artifact|Furniture|Clothing|Transport|Deed|Unused|Books|Currency|Questitems/i.test(g)) continue;
    for (const t of all) { const tpl = templateByIndex(t); if (tpl?.name && !seen.has(t)) { seen.add(t); out.push({ t, g, name: tpl.name }); } }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
export const WEAPON_METALS = Object.freeze(['Iron', 'Steel', 'Silver', 'Elven', 'Dwarven', 'Mithril', 'Adamantium', 'Ebony', 'Orcish', 'Daedric'].map((name, n) => ({ n, name })));
export const ARMOR_METALS = Object.freeze([{ n: 0, name: 'Leather' }, { n: 0x100, name: 'Chain' }, ...WEAPON_METALS.map((m) => ({ n: 0x200 + m.n, name: m.name }))]);

const TYPE_NO = /** @type {Record<string, number>} */ (ENCHANTMENT_TYPES), TYPE_KEY = Object.fromEntries(Object.entries(TYPE_NO).map(([k, v]) => [v, k]));
const NO_POWER = new Set(['SoulBound', 'None']);
/** The powers an item may hold: [{ t, name, ps: [{ p, name }] }]. */
export const powerList = () => enchantmentTypes().filter((k) => TYPE_NO[k] != null && !NO_POWER.has(k) && enchantmentParamValues(k).every((p) => typeof p === 'number'))
  .map((k) => ({ t: TYPE_NO[k], name: spaced(k).replace('Spellpts', 'Magicka').replace('Spell Pts', 'Magicka'), ps: enchantmentParamValues(k).filter((/** @type {number} */ p) => p >= -1).map((/** @type {number} */ p) => ({ p, name: enchantmentParamName(k, p) })) }));
export const powerName = (/** @type {number[]} */ [t, p]) => { const k = TYPE_KEY[t]; return k ? [spaced(k).replace('Spell Pts', 'Magicka'), enchantmentParamName(k, p)].filter(Boolean).join(': ') : ''; };

/** The game's own item of a mod's, or null where its base is gone. */
export function makeItem(/** @type {any} */ mod, /** @type {any} */ it) {
  const tpl = templateByIndex(it.t);
  if (!tpl) return null;
  const base = it.sort === 'weapon' ? createWeapon(it.t, Math.min(9, it.mat)) : mintCondition(setItemFields(it.sort === 'armor' ? { group: 'Armor', templateIndex: it.t, material: it.mat, flags: 0 } : { group: it.g || 'MiscItems', templateIndex: it.t, dye: 0, variant: 0, flags: 0 }));
  if (!base) return null;
  const pow = it.pow.filter((/** @type {number[]} */ p) => TYPE_KEY[p[0]]);
  Object.assign(base, { name: it.name || tpl.name, kit: kitKey(mod, it.id), value: it.value, weightInKg: it.kg, isIdentified: true });
  if (it.about) base.kitNote = it.about;
  if (pow.length) { base.magic = true; base.enchantments = pow.map((/** @type {number[]} */ [type, param]) => ({ type, param })); }
  if (it.sort === 'weapon' && it.hi > 0) { base.minDamage = Math.min(it.lo || 1, it.hi); base.maxDamage = it.hi; }
  return base;
}

// ---- SPELLS
/** The effects a spell may have: [{ t, s, name, du, ch, mg }]. */
const STAT = ['Strength', 'Intelligence', 'Willpower', 'Agility', 'Endurance', 'Personality', 'Speed', 'Luck'];
const EFFECTS = /** @type {Record<string, string>} */ ({
  '4,0': 'Damage health', '4,1': 'Damage fatigue', '4,2': 'Damage magicka', '1,0': 'Damage health over time', '1,1': 'Damage fatigue over time', '1,2': 'Damage magicka over time', '5,255': 'Disintegrate', '0,255': 'Paralyze', '19,255': 'Silence', '34,255': 'Charm',
  '10,8': 'Heal health', '10,9': 'Heal fatigue', '18,255': 'Regenerate', '3,0': 'Cure disease', '3,1': 'Cure poison', '3,2': 'Cure paralysis', '35,255': 'Shield', '26,255': 'Free action',
  '20,255': 'Spell absorption', '21,255': 'Spell reflection', '22,255': 'Spell resistance', '8,0': 'Resist fire', '8,1': 'Resist frost', '8,2': 'Resist poison', '8,3': 'Resist shock', '8,4': 'Resist magic',
  '13,0': 'Invisibility', '23,0': 'Chameleon', '24,0': 'Shadow', '15,255': 'Light', '14,255': 'Levitate', '31,255': 'Water walking', '30,255': 'Water breathing', '25,255': 'Slow fall', '27,255': 'Jumping', '28,255': 'Climbing',
  '12,255': 'Soul trap', '17,255': 'Open', '16,255': 'Lock', '6,0': 'Dispel magic', '6,1': 'Dispel undead', '6,2': 'Dispel Daedra', '33,0': 'Calm animals', '33,1': 'Calm undead', '33,2': 'Calm people', '33,3': 'Calm Daedra', '39,1': 'Detect enemies', '39,2': 'Detect treasure',
});
export const effectList = () => {
  const out = [];
  const add = (/** @type {string} */ k, /** @type {string} */ name) => { const c = /** @type {any} */ (EFFECT_COST_TABLE)[k]; if (!c) return; const [t, s] = k.split(',').map(Number); out.push({ t, s: s === 255 ? -1 : s, name, du: !!c.duration, ch: !!c.chance, mg: !!c.magnitude }); };
  for (const [k, name] of Object.entries(EFFECTS)) add(k, name);
  STAT.forEach((n, i) => { add(`9,${i}`, `Fortify ${n.toLowerCase()}`); add(`7,${i}`, `Drain ${n.toLowerCase()}`); add(`10,${i}`, `Restore ${n.toLowerCase()}`); });
  return out;
};
let _fx = /** @type {any[]|null} */ (null);
export const effectOf = (/** @type {any} */ f) => (_fx ??= effectList()).find((e) => e.t === f.t && e.s === f.s) ?? null;
let _hash = (/** @type {string} */ s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h >>> 0; };
/** A spell's own number: fixed by its name in the mod, well under every number the game uses. */
export const spellIndex = (/** @type {string} */ key) => -(2_000_000 + (_hash(key) % 50_000_000));
export function makeSpell(/** @type {any} */ mod, /** @type {any} */ sp) {
  const effects = sp.fx.filter(effectOf).map((/** @type {any} */ f) => ({ type: f.t, subType: f.s, durationBase: f.du || 1, durationMod: 0, durationPerLevel: 1, chanceBase: f.ch || 100, chanceMod: 0, chancePerLevel: 1,
    magnitudeBaseLow: Math.min(f.lo, f.hi), magnitudeBaseHigh: Math.max(f.lo, f.hi), magnitudeLevelBase: f.up, magnitudeLevelHigh: f.up, magnitudePerLevel: 1 }));
  return effects.length ? { name: sp.name || 'Spell', element: sp.el, rangeType: sp.range, icon: sp.icon, cost: sp.cost || 0, index: spellIndex(kitKey(mod, sp.id)), custom: true, kit: kitKey(mod, sp.id), effects } : null;
}

let _sale = /** @type {() => any[]} */ (() => []);
/** The mods' spells a guild sells beside its own (ui/spellbookWindow.js). */
export const setKitSpells = (/** @type {() => any[]} */ fn) => { _sale = fn; };
export const kitSpells = () => _sale();

// ---- CREATURES
/** A foe just stood made into the mod's creature: its name, strength, size and colour. */
export function shapeFoe(/** @type {any} */ mod, /** @type {any} */ c, /** @type {any} */ rec) {
  const e = rec?.entity;
  if (!e || e.kitFoe) return rec;
  Object.assign(e, { kitFoe: kitKey(mod, c.id), name: c.name || e.name, kitSize: c.size, ...(c.name ? { properName: c.name } : {}) });
  e.maxHealth = Math.max(1, Math.round(e.maxHealth * c.hp)); e.health = e.maxHealth; e.healthMult = (e.healthMult ?? 1) * c.hp;
  e.damageScale = (e.damageScale ?? 1) * c.dmg;
  if (c.tint) rec.kitTint = c.tint;
  for (const l of c.loot) if (Math.random() * 100 < l.ch) { const it = mod.items.find((/** @type {any} */ x) => x.id === l.item), made = it && makeItem(mod, it); if (made) (e.items ??= []).push(made); }
  if (c.gold > 0) e.kitGold = c.gold;
  return rec;
}
