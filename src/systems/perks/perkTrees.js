// @ts-check
// PERK TREES (Daggerfall Ultimate), THE LAW: a tree of perks for every craft of Daggerfall's skills, a point or two at every level, and
// what each perk does written as data - perkPowers.js plays it and `says` words it, so no perk can promise what it does not do. Pure.
// What a character has taken is their own `unlockedPerks` (save.js keeps it already): 'pt.<tree>.<perk>', once for every rank.
import { t } from '../textManager.js';
import { BRANCHES, LATER } from './perkBranches.js';

export const PERK = 'pt.';
export const POINTS_A_LEVEL = 2, POINTS_FIRST = 1, RANK_STEP = 20;
/** By row of a tree, the skill a perk asks for; each further rank asks RANK_STEP more. */
export const ROW_SKILL = Object.freeze([15, 30, 45, 60, 80, 90, 100]);
/** The width of a tree: its first column and its last. */
export const COLS = Object.freeze([-1, 3]);

/**
 * An effect: [what, n, more]. `if` a state it waits for (WHEN), `w` the weapon's family, `s` seconds, `k` a skill, a school or an element.
 *   dmg  % more damage     twice  chance of double damage    bleed  % of the blow again, over `s`     hold  chance to stagger for `s`
 *   cleave % of the blow to others near    leech  % of the blow as health    thorns  % of a blow given back    pace  % quicker swings
 *   guard % less damage    dodge  chance a blow misses    skill, stat, resist  points of `k`    armor  points    carry, run, fall, tire  %
 *   health, magicka  points more    regen  % each round of `k`    kill  % of `k` for each kill    wind  % healed under a fifth, once in `s`
 *   last  once in `s` seconds a deadly blow leaves you alive    power  % spell damage    cost  % cheaper of school `k`    cast  % quicker
 *   mates  % more damage from who follows you    shelter  % less damage to them    wear  % of blows that wear your arms    mend  % of their condition back a round
 *   pierce  points off a foe's saving throw    refund  chance a landed spell costs nothing    drain  % of spell damage as `k`    buy, sell, gold  %
 * @typedef {[string, number, { if?: string, w?: string, s?: number, k?: any }?]} Effect
 * @typedef {{ id: string, tree: string, name: string, col: number, row: number, needs: string[], ranks: number, does: Effect[] }} Perk
 * @typedef {{ id: string, name: string, skills: number[], perks: Perk[] }} Tree
 */
const S = Object.freeze({ Medical: 0, Etiquette: 1, Streetwise: 2, Jumping: 3, Orcish: 4, Harpy: 5, Giantish: 6, Dragonish: 7, Nymph: 8, Daedric: 9, Spriggan: 10, Centaurian: 11, Impish: 12, Lockpicking: 13, Mercantile: 14, Pickpocket: 15, Stealth: 16, Swimming: 17, Climbing: 18, Backstabbing: 19, Dodging: 20, Running: 21,
  Destruction: 22, Restoration: 23, Illusion: 24, Alteration: 25, Thaumaturgy: 26, Mysticism: 27, ShortBlade: 28, LongBlade: 29, HandToHand: 30, Axe: 31, BluntWeapon: 32, Archery: 33, CriticalStrike: 34 });
const TONGUES = [S.Orcish, S.Harpy, S.Giantish, S.Dragonish, S.Nymph, S.Daedric, S.Spriggan, S.Centaurian, S.Impish];

/** [id, name, col, row, needs, ranks, ...effects]; col 0..2, row 0 (the root) .. 4. */
const RAW = /** @type {[string, string, number[], any[][]][]} */ ([
  ['long', 'Long Blade', [S.LongBlade], [
    ['a', 'Swordhand', 1, 0, '', 3, ['dmg', 8, { w: 'long' }]],
    ['b', 'Measured Edge', 0, 1, 'a', 2, ['dmg', 10, { w: 'long', if: 'duel' }]],
    ['c', 'Reaping Arc', 2, 1, 'a', 2, ['cleave', 20, { w: 'long' }]],
    ['d', 'Answering Steel', 0, 2, 'b', 1, ['dmg', 30, { w: 'long', if: 'hurt' }]],
    ['e', 'Red Ribbon', 1, 2, 'b c', 2, ['bleed', 15, { w: 'long', s: 6 }]],
    ['f', 'Field of Wheat', 2, 2, 'c', 1, ['guard', 12, { w: 'long', if: 'crowd' }]],
    ['g', 'Rising Tempo', 0, 3, 'd', 1, ['pace', 15, { w: 'long', if: 'same' }]],
    ['h', 'Open Gate', 2, 3, 'e f', 1, ['twice', 10, { w: 'long' }]],
    ['i', 'Swordmaster of the Bay', 1, 4, 'g h', 1, ['dmg', 40, { w: 'long', if: 'killed' }], ['pace', 15, { w: 'long', if: 'killed' }]]]],
  ['short', 'Short Blade', [S.ShortBlade], [
    ['a', 'Quick Fingers', 1, 0, '', 3, ['dmg', 8, { w: 'short' }]],
    ['b', 'Needlework', 0, 1, 'a', 2, ['bleed', 20, { w: 'short', s: 5 }]],
    ['c', 'Light Wrist', 2, 1, 'a', 2, ['pace', 8, { w: 'short' }]],
    ['d', 'Worried Wound', 0, 2, 'b', 1, ['dmg', 25, { w: 'short', if: 'same' }]],
    ['e', 'Slip Away', 2, 2, 'c', 1, ['dodge', 10, { w: 'short' }]],
    ['f', 'Finishing Touch', 0, 3, 'd', 1, ['dmg', 50, { w: 'short', if: 'weak' }]],
    ['g', 'Borrowed Breath', 2, 3, 'e', 1, ['kill', 15, { w: 'short', k: 'fatigue' }]],
    ['h', 'A Thousand Cuts', 1, 4, 'f g', 1, ['twice', 20, { w: 'short' }]]]],
  ['axe', 'Axe', [S.Axe], [
    ['a', 'Woodland Swing', 1, 0, '', 3, ['dmg', 8, { w: 'axe' }]],
    ['b', 'Deep Bite', 0, 1, 'a', 2, ['bleed', 25, { w: 'axe', s: 8 }]],
    ['c', 'Clearing Stroke', 2, 1, 'a', 2, ['cleave', 25, { w: 'axe' }]],
    ['d', 'Blood Up', 0, 2, 'b', 1, ['dmg', 35, { w: 'axe', if: 'low' }]],
    ['e', 'Split Shields', 2, 2, 'c', 1, ['hold', 15, { w: 'axe', s: 1 }]],
    ['f', 'Red Harvest', 0, 3, 'd', 1, ['kill', 8, { w: 'axe', k: 'health' }]],
    ['g', 'Timber', 2, 3, 'e', 1, ['dmg', 30, { w: 'axe', if: 'fresh' }]],
    ['h', 'Reaver', 1, 4, 'f g', 1, ['pace', 25, { w: 'axe', if: 'killed' }], ['guard', 20, { w: 'axe', if: 'killed' }]]]],
  ['blunt', 'Blunt Weapon', [S.BluntWeapon], [
    ['a', 'Heavy Hand', 1, 0, '', 3, ['dmg', 8, { w: 'blunt' }]],
    ['b', 'Ringing Blow', 0, 1, 'a', 2, ['hold', 8, { w: 'blunt', s: 1.5 }]],
    ['c', 'Consecrated Iron', 2, 1, 'a', 2, ['dmg', 15, { w: 'blunt', if: 'undead' }]],
    ['d', 'Knock the Wind Out', 0, 2, 'b', 1, ['dmg', 30, { w: 'blunt', if: 'fresh' }]],
    ['e', 'Pilgrim\'s Staff', 2, 2, 'c', 1, ['regen', 2, { k: 'magicka', if: 'blunt' }]],
    ['f', 'Tremor', 0, 3, 'd', 1, ['cleave', 35, { w: 'blunt' }]],
    ['g', 'Unmoved', 2, 3, 'e', 1, ['guard', 15, { w: 'blunt', if: 'still' }]],
    ['h', 'Bell of Judgement', 1, 4, 'f g', 1, ['hold', 20, { w: 'blunt', s: 2.5 }], ['twice', 10, { w: 'blunt' }]]]],
  ['fist', 'Hand-to-Hand', [S.HandToHand], [
    ['a', 'Bare Knuckles', 1, 0, '', 3, ['dmg', 12, { w: 'fist' }]],
    ['b', 'Second Hand First', 0, 1, 'a', 2, ['pace', 10, { w: 'fist' }]],
    ['c', 'Weave', 2, 1, 'a', 2, ['dodge', 6, { w: 'fist' }]],
    ['d', 'Drumbeat', 0, 2, 'b', 1, ['dmg', 40, { w: 'fist', if: 'same' }]],
    ['e', 'Empty Coat', 2, 2, 'c', 1, ['guard', 20, { w: 'fist', if: 'bare' }]],
    ['f', 'Jaw Breaker', 0, 3, 'd', 1, ['hold', 20, { w: 'fist', s: 1.5 }]],
    ['g', 'Drink the Fight', 2, 3, 'e', 1, ['leech', 10, { w: 'fist' }]],
    ['h', 'Open Palm', 1, 4, 'f g', 1, ['twice', 25, { w: 'fist' }]]]],
  ['bow', 'Archery', [S.Archery], [
    ['a', 'Steady Draw', 1, 0, '', 3, ['dmg', 8, { w: 'bow' }]],
    ['b', 'Long Eye', 0, 1, 'a', 2, ['dmg', 15, { w: 'bow', if: 'far' }]],
    ['c', 'Barbed Heads', 2, 1, 'a', 2, ['bleed', 20, { w: 'bow', s: 6 }]],
    ['d', 'Held Breath', 0, 2, 'b', 1, ['dmg', 25, { w: 'bow', if: 'still' }]],
    ['e', 'Pinning Shot', 2, 2, 'c', 1, ['hold', 20, { w: 'bow', s: 2 }]],
    ['f', 'From the Reeds', 0, 3, 'd', 1, ['dmg', 60, { w: 'bow', if: 'unseen' }]],
    ['g', 'Parting Shot', 2, 3, 'e', 1, ['dmg', 35, { w: 'bow', if: 'near' }], ['run', 10, { w: 'bow' }]],
    ['h', 'One Arrow, One Name', 1, 4, 'f g', 1, ['twice', 20, { w: 'bow', if: 'fresh' }], ['kill', 10, { w: 'bow', k: 'fatigue' }]]]],
  ['crit', 'Critical Strike', [S.CriticalStrike], [
    ['a', 'Find the Gap', 1, 0, '', 3, ['skill', 5, { k: [S.CriticalStrike] }]],
    ['b', 'Lucky Cut', 0, 1, 'a', 2, ['twice', 4]],
    ['c', 'Patience', 2, 1, 'a', 2, ['dmg', 10, { if: 'fresh' }]],
    ['d', 'Smell of Blood', 0, 2, 'b', 1, ['dmg', 25, { if: 'weak' }]],
    ['e', 'Butcher\'s Lore', 2, 2, 'c', 1, ['dmg', 20, { if: 'beast' }]],
    ['f', 'Bane of Oblivion', 2, 3, 'e', 1, ['dmg', 25, { if: 'daedra' }]],
    ['g', 'No Second Chance', 0, 3, 'd', 1, ['twice', 10, { if: 'weak' }]],
    ['h', 'Fate\'s Thumb', 1, 4, 'f g', 1, ['twice', 12], ['stat', 10, { k: 'luck' }]]]],
  ['shadow', 'Shadow', [S.Stealth, S.Backstabbing], [
    ['a', 'Soft Boots', 1, 0, '', 3, ['skill', 5, { k: [S.Stealth, S.Backstabbing] }]],
    ['b', 'Unseen Hand', 0, 1, 'a', 2, ['dmg', 25, { if: 'unseen' }]],
    ['c', 'Night Walker', 2, 1, 'a', 2, ['run', 6, { if: 'night' }]],
    ['d', 'Throat First', 0, 2, 'b', 1, ['bleed', 40, { if: 'unseen', s: 6 }]],
    ['e', 'Friend of the Dark', 2, 2, 'c', 1, ['dodge', 10, { if: 'night' }]],
    ['f', 'Gone Again', 0, 3, 'd', 1, ['dodge', 25, { if: 'killed' }]],
    ['g', 'Moonless', 2, 3, 'e', 1, ['dmg', 15, { if: 'night' }]],
    ['h', 'The Last Thing They See', 1, 4, 'f g', 1, ['twice', 40, { if: 'unseen' }]]]],
  ['guard', 'Defence', [S.Dodging], [
    ['a', 'Read the Shoulder', 1, 0, '', 3, ['skill', 5, { k: [S.Dodging] }]],
    ['b', 'Thick Skin', 0, 1, 'a', 2, ['health', 10]],
    ['c', 'Sidestep', 2, 1, 'a', 2, ['dodge', 4]],
    ['d', 'Shield Wall', 0, 2, 'b', 1, ['guard', 15, { if: 'shield' }]],
    ['e', 'Nothing to Slow Me', 2, 2, 'c', 1, ['dodge', 12, { if: 'bare' }]],
    ['f', 'Spiked Rim', 0, 3, 'd', 1, ['thorns', 25]],
    ['g', 'Cool Head', 1, 3, 'd e', 1, ['guard', 15, { if: 'low' }]],
    ['h', 'Untouched', 2, 3, 'e', 1, ['dmg', 20, { if: 'full' }]],
    ['i', 'Not Today', 1, 4, 'g', 1, ['last', 1, { s: 600 }]]]],
  ['body', 'Athletics', [S.Running, S.Jumping, S.Climbing, S.Swimming], [
    ['a', 'Good Legs', 1, 0, '', 3, ['run', 4]],
    ['b', 'Mule\'s Back', 0, 1, 'a', 2, ['carry', 12]],
    ['c', 'Goat\'s Feet', 2, 1, 'a', 2, ['skill', 10, { k: [S.Jumping, S.Climbing] }]],
    ['d', 'Long Road', 0, 2, 'b', 1, ['tire', 25]],
    ['e', 'Roll With It', 2, 2, 'c', 1, ['fall', 40]],
    ['f', 'Second Wind', 0, 3, 'd', 1, ['wind', 25, { s: 180 }]],
    ['g', 'Never Stand Still', 2, 3, 'e', 1, ['dodge', 10, { if: 'moving' }]],
    ['h', 'Tireless', 1, 4, 'f g', 1, ['regen', 2, { k: 'fatigue' }], ['stat', 10, { k: 'endurance' }]]]],
  ['fire', 'Destruction', [S.Destruction], [
    ['a', 'Kindling', 1, 0, '', 3, ['power', 8]],
    ['b', 'Thrifty Flame', 0, 1, 'a', 2, ['cost', 8, { k: S.Destruction }]],
    ['c', 'Through the Ward', 2, 1, 'a', 2, ['pierce', 6]],
    ['d', 'Overflow', 0, 2, 'b', 1, ['power', 20, { if: 'manaHigh' }]],
    ['e', 'Kick Them Down', 2, 2, 'c', 1, ['power', 25, { if: 'weak' }]],
    ['f', 'Feed the Fire', 0, 3, 'd', 1, ['drain', 10, { k: 'magicka' }]],
    ['g', 'Spellsword', 2, 3, 'e', 1, ['dmg', 25, { if: 'cast' }]],
    ['h', 'Storm in the Blood', 1, 4, 'f g', 1, ['refund', 20], ['cast', 20]]]],
  ['heal', 'Restoration', [S.Restoration], [
    ['a', 'Kind Hands', 1, 0, '', 3, ['cost', 8, { k: S.Restoration }]],
    ['b', 'Slow Mending', 0, 1, 'a', 2, ['regen', 1, { k: 'health' }]],
    ['c', 'Clean Blood', 2, 1, 'a', 2, ['resist', 10, { k: ['poison', 'disease'] }]],
    ['d', 'Mercy\'s Shield', 0, 2, 'b', 1, ['guard', 15, { if: 'cast' }]],
    ['e', 'Turn the Dead', 2, 2, 'c', 1, ['dmg', 20, { if: 'undead' }], ['power', 20, { if: 'undead' }]],
    ['f', 'Hearth Within', 0, 3, 'd', 1, ['health', 25]],
    ['g', 'Grace Under Fire', 2, 3, 'e', 1, ['regen', 4, { k: 'health', if: 'low' }]],
    ['h', 'Held at the Door', 1, 4, 'f g', 1, ['last', 1, { s: 900 }], ['wind', 30, { s: 240 }]]]],
  ['mask', 'Illusion', [S.Illusion], [
    ['a', 'Trick of the Light', 1, 0, '', 3, ['cost', 8, { k: S.Illusion }]],
    ['b', 'Not Where I Stand', 0, 1, 'a', 2, ['dodge', 8, { if: 'cast' }]],
    ['c', 'Honeyed Voice', 2, 1, 'a', 2, ['stat', 5, { k: 'personality' }]],
    ['d', 'Smoke and Knife', 0, 2, 'b', 1, ['dmg', 30, { if: 'unseen' }]],
    ['e', 'Quiet Casting', 2, 2, 'c', 1, ['skill', 10, { k: [S.Stealth] }]],
    ['f', 'Vertigo', 0, 3, 'd', 1, ['hold', 10, { s: 1.5 }]],
    ['g', 'Night Theatre', 2, 3, 'e', 1, ['regen', 3, { k: 'magicka', if: 'night' }]],
    ['h', 'Everyone and No One', 1, 4, 'f g', 1, ['refund', 25], ['dodge', 10]]]],
  ['ward', 'Alteration', [S.Alteration], [
    ['a', 'Bend the Rules', 1, 0, '', 3, ['cost', 8, { k: S.Alteration }]],
    ['b', 'Stone Shirt', 0, 1, 'a', 2, ['armor', 4]],
    ['c', 'Featherfoot', 2, 1, 'a', 2, ['fall', 20], ['carry', 6]],
    ['d', 'Mage\'s Bulwark', 0, 2, 'b', 1, ['guard', 18, { if: 'bare' }]],
    ['e', 'Weathered', 2, 2, 'c', 1, ['resist', 12, { k: ['fire', 'frost', 'shock'] }]],
    ['f', 'Layered Wards', 0, 3, 'd', 1, ['guard', 15, { if: 'cast' }]],
    ['g', 'Sure Fingers', 2, 3, 'e', 1, ['cast', 25]],
    ['h', 'Shape of the World', 1, 4, 'f g', 1, ['armor', 8], ['magicka', 30]]]],
  ['soul', 'Mysticism', [S.Mysticism], [
    ['a', 'Deep Well', 1, 0, '', 3, ['magicka', 10]],
    ['b', 'Still Waters', 0, 1, 'a', 2, ['regen', 1, { k: 'magicka' }]],
    ['c', 'Open Sky', 2, 1, 'a', 2, ['cost', 10, { k: S.Mysticism }]],
    ['d', 'Taste of Souls', 0, 2, 'b', 1, ['kill', 10, { k: 'magicka' }]],
    ['e', 'Closed Mind', 2, 2, 'c', 1, ['resist', 15, { k: ['magic'] }]],
    ['f', 'Last Reserve', 0, 3, 'd', 1, ['regen', 5, { k: 'magicka', if: 'manaLow' }]],
    ['g', 'Turned Aside', 2, 3, 'e', 1, ['dodge', 15, { if: 'manaHigh' }]],
    ['h', 'Beyond the Veil', 1, 4, 'f g', 1, ['refund', 25], ['stat', 10, { k: 'willpower' }]]]],
  ['thaum', 'Thaumaturgy', [S.Thaumaturgy], [
    ['a', 'Practical Magic', 1, 0, '', 3, ['cost', 8, { k: S.Thaumaturgy }]],
    ['b', 'Scholar\'s Memory', 0, 1, 'a', 2, ['stat', 4, { k: 'intelligence' }]],
    ['c', 'Charmed Life', 2, 1, 'a', 2, ['resist', 6, { k: ['fire', 'frost', 'shock', 'magic'] }]],
    ['d', 'Bookish Blade', 0, 2, 'b', 1, ['dmg', 20, { if: 'manaHigh' }]],
    ['e', 'Light Step', 2, 2, 'c', 1, ['run', 10, { if: 'cast' }]],
    ['f', 'Every Trick', 0, 3, 'd', 1, ['cost', 8, { k: null }]],
    ['g', 'Rebuke', 2, 3, 'e', 1, ['thorns', 30, { if: 'cast' }]],
    ['h', 'Theory of Everything', 1, 4, 'f g', 1, ['power', 20], ['magicka', 30]]]],
  ['thief', 'Thievery', [S.Lockpicking, S.Pickpocket], [
    ['a', 'Nimble Hands', 1, 0, '', 3, ['skill', 5, { k: [S.Lockpicking, S.Pickpocket] }]],
    ['b', 'Hidden Pockets', 0, 1, 'a', 2, ['carry', 10]],
    ['c', 'Eye for Gold', 2, 1, 'a', 2, ['gold', 15]],
    ['d', 'Out the Window', 0, 2, 'b', 1, ['run', 12, { if: 'hurt' }]],
    ['e', 'Tumblers Talk', 2, 2, 'c', 1, ['skill', 15, { k: [S.Lockpicking] }]],
    ['f', 'Dirty Fighting', 0, 3, 'd', 1, ['hold', 12, { s: 1.5, if: 'near' }]],
    ['g', 'No Questions Asked', 2, 3, 'e', 1, ['sell', 15]],
    ['h', 'Guildmaster\'s Luck', 1, 4, 'f g', 1, ['stat', 15, { k: 'luck' }], ['gold', 30]]]],
  ['trade', 'Speech and Trade', [S.Mercantile, S.Etiquette, S.Streetwise], [
    ['a', 'Haggler', 1, 0, '', 3, ['buy', 4], ['sell', 4]],
    ['b', 'Court Manners', 0, 1, 'a', 2, ['skill', 8, { k: [S.Etiquette] }]],
    ['c', 'Word on the Street', 2, 1, 'a', 2, ['skill', 8, { k: [S.Streetwise] }]],
    ['d', 'Good First Impression', 0, 2, 'b', 1, ['stat', 10, { k: 'personality' }]],
    ['e', 'Tavern Brawler', 2, 2, 'c', 1, ['dmg', 15, { if: 'human' }]],
    ['f', 'Silver Tongue', 0, 3, 'd', 1, ['skill', 12, { k: TONGUES }]],
    ['g', 'Bulk Rates', 2, 3, 'e', 1, ['buy', 8]],
    ['h', 'Merchant Prince', 1, 4, 'f g', 1, ['buy', 8], ['sell', 20]]]],
  ['med', 'Medical', [S.Medical], [
    ['a', 'Field Dressing', 1, 0, '', 3, ['skill', 6, { k: [S.Medical] }]],
    ['b', 'Iron Stomach', 0, 1, 'a', 2, ['resist', 12, { k: ['poison', 'disease'] }]],
    ['c', 'Hardy', 2, 1, 'a', 2, ['health', 10]],
    ['d', 'Anatomy Lesson', 0, 2, 'b', 1, ['dmg', 15, { if: 'human' }]],
    ['e', 'Keep Walking', 2, 2, 'c', 1, ['regen', 2, { k: 'health', if: 'low' }]],
    ['f', 'Where It Hurts', 0, 3, 'd', 1, ['bleed', 20, { s: 6 }]],
    ['g', 'Quick Stitches', 2, 3, 'e', 1, ['wind', 20, { s: 150 }]],
    ['h', 'Surgeon-General', 1, 4, 'f g', 1, ['health', 30], ['kill', 6, { k: 'health' }]]]],
]);

export const TREES = /** @type {readonly Tree[]} */ (Object.freeze([...RAW, ...LATER].map(([id, name, skills, perks]) => Object.freeze({ id, name, skills: Object.freeze(skills), perks: Object.freeze([...perks, ...(BRANCHES[id] ?? [])].map(([p, pn, col, row, needs, ranks, ...does]) =>
  Object.freeze({ id: `${PERK}${id}.${p}`, tree: id, name: pn, col, row, needs: Object.freeze(needs.split(' ').filter(Boolean).map((/** @type {string} */ x) => `${PERK}${id}.${x}`)), ranks, does: Object.freeze(does) }))) }))));
const BY_ID = new Map(TREES.flatMap((x) => x.perks.map((p) => [p.id, p])));
export const perkById = (/** @type {string} */ id) => BY_ID.get(id) ?? null;
export const treeById = (/** @type {string} */ id) => TREES.find((x) => x.id === id) ?? null;
/** A perk's and a tree's name in the player's language. */
export const perkName = (/** @type {Perk} */ p) => t(`dff.perk.${p.id}`, p.name);
export const treeName = (/** @type {Tree} */ x) => t(`dff.perk.tree.${x.id}`, x.name);

// ---- what a character has
/** Ranks taken, by perk; one that is not in the trees (another version's, a mod's) is not counted. @returns {Record<string, number>} */
export function ranksOf(/** @type {any} */ entity) {
  const out = /** @type {Record<string, number>} */ ({});
  for (const id of Array.isArray(entity?.unlockedPerks) ? entity.unlockedPerks : []) { const p = BY_ID.get(id); if (p && (out[id] ?? 0) < p.ranks) out[id] = (out[id] ?? 0) + 1; }
  return out;
}
export const pointsAt = (/** @type {number} */ level) => POINTS_FIRST + Math.max(1, Math.floor(Number(level) || 1)) * POINTS_A_LEVEL;
export const spentOf = (/** @type {any} */ entity) => Object.values(ranksOf(entity)).reduce((a, b) => a + b, 0);
export const pointsLeft = (/** @type {any} */ entity) => Math.max(0, pointsAt(entity?.level) - spentOf(entity));
/** The skill a perk's next rank asks, of its tree's skills the best the character has (`skillOf` a skill's own value). */
export const asksFor = (/** @type {Perk} */ p, /** @type {number} */ rank) => Math.min(100, ROW_SKILL[p.row] + rank * RANK_STEP);
export const treeSkill = (/** @type {Tree} */ tree, /** @type {(id: number) => number} */ skillOf) => Math.max(...tree.skills.map(skillOf));
/** 'full', 'open', 'points' (no point left), 'skill', or 'path' (nothing under it taken). */
export function stateOf(/** @type {Perk} */ p, /** @type {Record<string, number>} */ ranks, /** @type {number} */ skill, /** @type {number} */ left) {
  const have = ranks[p.id] ?? 0;
  if (have >= p.ranks) return 'full';
  if (p.needs.length && !p.needs.some((x) => ranks[x])) return 'path';
  if (skill < asksFor(p, have)) return 'skill';
  return left > 0 ? 'open' : 'points';
}
/** Everything taken, as effects told by what they do: { dmg: [{ n, if, w, s, k }], ... }, the ranks counted in. */
export function effectsOf(/** @type {Record<string, number>} */ ranks) {
  const out = /** @type {Record<string, any[]>} */ ({});
  for (const [id, r] of Object.entries(ranks)) for (const [what, n, more] of /** @type {Perk} */ (BY_ID.get(id)).does) (out[what] ??= []).push({ ...more, n: n * (what === 'last' ? 1 : r), id });
  return out;
}

// ---- what a perk says
const SKILL_WORD = /** @type {Record<number, string>} */ (Object.fromEntries(Object.entries(S).map(([k, v]) => [v, k.replace(/([a-z])([A-Z])/g, '$1 $2')])));
const WHEN = (/** @type {string} */ x) => /** @type {any} */ ({ duel: t('dff.perk.wDuel', 'against a lone foe'), crowd: t('dff.perk.wCrowd', 'with three or more foes near'), same: t('dff.perk.wSame', 'striking the same foe again'), fresh: t('dff.perk.wFresh', 'against an unhurt foe'), weak: t('dff.perk.wWeak', 'against a foe under 30% health'), low: t('dff.perk.wLow', 'while under 35% health'), full: t('dff.perk.wFull', 'while over 90% health'),
  hurt: t('dff.perk.wHurt', 'for 4 seconds after you are hit'), killed: t('dff.perk.wKilled', 'for 6 seconds after a kill'), cast: t('dff.perk.wCast', 'for 6 seconds after a spell lands'), unseen: t('dff.perk.wUnseen', 'against a foe that has not noticed you'), night: t('dff.perk.wNight', 'at night'), still: t('dff.perk.wStill', 'while standing still'), moving: t('dff.perk.wMoving', 'while moving'),
  far: t('dff.perk.wFar', 'at more than 15 metres'), near: t('dff.perk.wNear', 'at less than 6 metres'), shield: t('dff.perk.wShield', 'with a shield'), bare: t('dff.perk.wBare', 'without body armour'), undead: t('dff.perk.wUndead', 'against the undead'), beast: t('dff.perk.wBeast', 'against animals'), daedra: t('dff.perk.wDaedra', 'against daedra'), human: t('dff.perk.wHuman', 'against people'),
  manaHigh: t('dff.perk.wManaHigh', 'while over 70% magicka'), manaLow: t('dff.perk.wManaLow', 'while under 25% magicka'), blunt: t('dff.perk.wBlunt', 'with a blunt weapon in hand'),
  parried: t('dff.perk.wParried', 'for 5 seconds after you parry'), dodged: t('dff.perk.wDodged', 'for 4 seconds after you avoid a blow'), held: t('dff.perk.wHeld', 'against a staggered foe'), bleeding: t('dff.perk.wBleeding', 'against a foe bleeding from your blows'), greater: t('dff.perk.wGreater', 'against a foe of a higher level'), crouched: t('dff.perk.wCrouched', 'while crouching'),
  rested: t('dff.perk.wRested', 'while over 80% fatigue'), twohand: t('dff.perk.wTwohand', 'with a weapon held in both hands'), plated: t('dff.perk.wPlated', 'in plate body armour'), leather: t('dff.perk.wLeather', 'in leather or chain body armour'), riding: t('dff.perk.wRiding', 'while riding'), charging: t('dff.perk.wCharging', 'while riding at speed'),
  led: t('dff.perk.wLed', 'with a follower within 15 metres'), cursed: t('dff.perk.wCursed', 'as a vampire or a werebeast') })[x] ?? '';
const WITH = (/** @type {string} */ x) => /** @type {any} */ ({ long: t('dff.perk.fLong', 'with long blades'), short: t('dff.perk.fShort', 'with short blades'), axe: t('dff.perk.fAxe', 'with axes'), blunt: t('dff.perk.fBlunt', 'with blunt weapons'), fist: t('dff.perk.fFist', 'with bare hands'), bow: t('dff.perk.fBow', 'with bows') })[x] ?? '';
const POOL = (/** @type {string} */ x) => /** @type {any} */ ({ health: t('dff.perk.pHealth', 'health'), fatigue: t('dff.perk.pFatigue', 'fatigue'), magicka: t('dff.perk.pMagicka', 'magicka') })[x];
const many = (/** @type {string[]} */ x) => (x.length < 2 ? x.join('') : `${x.slice(0, -1).join(', ')} ${t('dff.perk.and', 'and')} ${x[x.length - 1]}`);
/** One effect in words, at `r` ranks. */
export function saysEffect(/** @type {Effect} */ [what, each, x = {}], r = 1) {
  const n = Math.round(each * Math.max(1, r) * 10) / 10, s = x.s ?? 0, mins = Math.round(s / 60);
  const ks = Array.isArray(x.k) ? (what === 'skill' && x.k.length > 4 ? t('dff.perk.tongues', 'every language') : many(x.k.map((/** @type {any} */ k) => (what === 'skill' ? SKILL_WORD[k] : t(`dff.perk.el.${k}`, k))))) : '';
  const line = /** @type {any} */ ({
    dmg: () => t('dff.perk.eDmg', '+{n}% damage', { n }), twice: () => t('dff.perk.eTwice', '{n}% chance of double damage', { n }), bleed: () => t('dff.perk.eBleed', 'Wounds bleed for {n}% of the blow over {s} seconds', { n, s }), hold: () => t('dff.perk.eHold', '{n}% chance to stagger for {s} seconds', { n, s }),
    cleave: () => t('dff.perk.eCleave', 'Blows also hit other foes within 3 metres for {n}%', { n }), leech: () => t('dff.perk.eLeech', 'Heals you for {n}% of the damage you do', { n }), thorns: () => t('dff.perk.eThorns', 'Attackers take back {n}% of the damage they do', { n }), pace: () => t('dff.perk.ePace', '+{n}% attack speed', { n }),
    guard: () => t('dff.perk.eGuard', '-{n}% damage taken', { n }), dodge: () => t('dff.perk.eDodge', '{n}% chance to avoid a blow', { n }), skill: () => t('dff.perk.eSkill', '+{n} {what}', { n, what: ks }), stat: () => t('dff.perk.eStat', '+{n} {what}', { n, what: t(`dff.perk.st.${x.k}`, String(x.k).charAt(0).toUpperCase() + String(x.k).slice(1)) }), resist: () => t('dff.perk.eResist', '+{n}% resistance to {what}', { n, what: ks }),
    armor: () => t('dff.perk.eArmor', '+{n} armour everywhere', { n }), carry: () => t('dff.perk.eCarry', '+{n}% carrying weight', { n }), run: () => t('dff.perk.eRun', '+{n}% running speed', { n }), fall: () => t('dff.perk.eFall', '-{n}% damage from falling', { n }), tire: () => t('dff.perk.eTire', '-{n}% fatigue from moving', { n }),
    health: () => t('dff.perk.eHealth', '+{n} health', { n }), magicka: () => t('dff.perk.eMagicka', '+{n} magicka', { n }), regen: () => t('dff.perk.eRegen', 'Get back {n}% {what} every round', { n, what: POOL(x.k) }), kill: () => t('dff.perk.eKill', 'Each kill gives back {n}% {what}', { n, what: POOL(x.k) }),
    wind: () => t('dff.perk.eWind', 'Falling under 20% health heals {n}%, once in {m} minutes', { n, m: s / 60 }), last: () => t('dff.perk.eLast', 'A deadly blow leaves you alive, once in {m} minutes', { m: mins }), power: () => t('dff.perk.ePower', '+{n}% spell damage', { n }), cost: () => (x.k == null ? t('dff.perk.eCostAll', 'All spells cost {n}% less', { n }) : t('dff.perk.eCost', '{what} spells cost {n}% less', { n, what: SKILL_WORD[x.k] })),
    cast: () => t('dff.perk.eCast', '+{n}% casting speed', { n }), pierce: () => t('dff.perk.ePierce', 'Foes resist your spells {n}% less', { n }), refund: () => t('dff.perk.eRefund', '{n}% chance that a spell that lands gives its magicka back', { n }), drain: () => t('dff.perk.eDrain', '{n}% of spell damage comes back as {what}', { n, what: POOL(x.k) }),
    buy: () => t('dff.perk.eBuy', 'Shops ask {n}% less', { n }), sell: () => t('dff.perk.eSell', 'Shops pay {n}% more', { n }), gold: () => t('dff.perk.eGold', '+{n}% gold found', { n }),
    mates: () => t('dff.perk.eMates', 'Your followers and soldiers do {n}% more damage', { n }), shelter: () => t('dff.perk.eShelter', 'Your followers and soldiers take {n}% less damage', { n }), wear: () => t('dff.perk.eWear', '{n}% of blows do not wear your weapon and armour', { n }), mend: () => t('dff.perk.eMend', 'What you wear and wield mends {n}% every hour', { n }),
    brew: () => t('dff.perk.eBrew', 'Everything you brew is {n}% stronger', { n }), venom: () => t('dff.perk.eVenom', 'Poisons you brew do {n}% more', { n }), flask: () => t('dff.perk.eFlask', 'Flasks you brew do {n}% more damage', { n }), bomb: () => t('dff.perk.eBomb', 'Bombs you make do {n}% more damage', { n }),
    blast: () => t('dff.perk.eBlast', 'Flasks and bombs reach {n}% farther', { n }), linger: () => t('dff.perk.eLinger', 'What a flask leaves on the ground stays {n}% longer', { n }), toxin: () => t('dff.perk.eToxin', 'Poison stays on your blade {n}% longer', { n }), potent: () => t('dff.perk.ePotent', '+{n}% chance of a potent brew', { n }),
    spare: () => t('dff.perk.eSpare', '+{n}% chance to keep a reagent', { n }), extra: () => t('dff.perk.eExtra', 'Every brew makes {n} more', { n }), taste: () => t('dff.perk.eTaste', 'Tasting a reagent can teach {n} more of its properties', { n }), tools: () => t('dff.perk.eTools', 'Your apparatus gives {n}% more', { n }),
    unhurt: () => t('dff.perk.eUnhurt', 'Your own flasks and bombs hurt you {n}% less', { n }) })[what]();
  return [line, x.w ? WITH(x.w) : '', x.if ? WHEN(x.if) : ''].filter(Boolean).join(' ') + '.';
}
export const says = (/** @type {Perk} */ p, r = 1) => p.does.map((e) => saysEffect(e, r));
/** The states and the doings the trees use, for the engine's own test. */
export const usedStates = () => [...new Set(TREES.flatMap((x) => x.perks.flatMap((p) => p.does.map((e) => e[2]?.if).filter(Boolean))))];
export const usedDoings = () => [...new Set(TREES.flatMap((x) => x.perks.flatMap((p) => p.does.map((e) => e[0]))))];
/** What stands on the character waits for one of these alone: they change when something is put on or taken off, and the folds are read then. */
export const WORN_STATES = Object.freeze(['plated', 'leather', 'bare', 'shield', 'twohand', 'cursed']);
export const FOLDED = Object.freeze(['stat', 'skill', 'resist', 'armor', 'carry', 'fall', 'tire', 'magicka', 'health']);
export const _wordOfState = WHEN;
