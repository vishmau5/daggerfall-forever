// @ts-check
// CLASS ARTS (Daggerfall Ultimate), THE LAW: each of the eighteen classes and the three abilities that are its own. Data and arithmetic only;
// classArts.js plays them. `how` says what a press does:
//   tech     a weapon strike the technique runner performs (combat/techniques.js): `tech` its shape
//   act      done at once            hold     done as the key is let go, stronger the longer it was held
//   toggle   on till pressed again   cycle    each press takes the next of `modes`
//   passive  always awake, no press
// `cd` seconds between uses, `mp` Magicka, `ft` Fatigue (the sheet's points).
import { t } from '../../systems/textManager.js';

/** @typedef {{ id: string, name: string, how: 'tech'|'act'|'toggle'|'cycle'|'passive', cd: number, mp?: number, ft?: number, bow?: boolean, tech?: any, modes?: readonly string[], text: string }} Art */
const DEG = Math.PI / 180;
/** A strike in the runner's own shape. `beats` more than one: its shares of `base`, one swing after another. */
const strike = (/** @type {number} */ base, /** @type {any} */ o = {}) => ({ mech: 'swing', aim: null, base, toHit: 100, strike: 'StrikeDown', reach: 2.8, arc: 'view', single: true, fx: 'crush', ...o });
const shot = (/** @type {number} */ base, /** @type {any} */ o = {}) => ({ mech: 'pierce', aim: 'lane', base, toHit: 100, strike: 'StrikeDown', through: 1, length: 40, speed: 1.6, fx: 'pierce', ...o });
/** @returns {Art} */
const a = (/** @type {string} */ id, /** @type {string} */ name, /** @type {any} */ how, /** @type {number} */ cd, /** @type {string} */ text, /** @type {any} */ o = {}) => ({ id, name, how, cd, text, ...o });

/** @type {Record<string, readonly Art[]>} */
export const CLASS_ARTS = Object.freeze({
  Warrior: [
    a('action-surge', 'Action Surge', 'act', 20, 'Once in a fight: your swing is ready again at once, you strike twice as fast for 4 seconds, and your other two abilities are ready.'),
    a('counterstance', 'Counterstance', 'act', 12, 'Brace for 3 seconds. A melee blow does you a fifth of its harm, and you answer it with a critical blow.', { ft: 4 }),
    a('sunder-armor', 'Sunder Armor', 'tech', 7, 'A heavy strike that breaks armor: the enemy takes 12% more from weapons for the rest of the fight, up to three times.', { ft: 5, tech: strike(1.35) }),
  ],
  Knight: [
    a('holy-sword', 'Holy Sword', 'act', 10, 'A wave of light 14 metres down a line. Nothing dodges it, and it may silence who it cuts.', { ft: 6, mp: 5 }),
    a('aura-protection', 'Aura of Protection', 'passive', 0, 'You resist magic and every element better, and so do the friends beside you.'),
    a('shield-wall', 'Taunt and Shield Wall', 'act', 22, 'Enemies within 12 metres turn on you. For 10 seconds blows do you half, and you move slower.', { ft: 6 }),
  ],
  Barbarian: [
    a('enraged-throw', 'Enraged Throw', 'act', 11, 'Hurl what is at hand - or a stunned enemy beside you - at whoever you look at. It knocks them down.', { ft: 6 }),
    a('undying-rage', 'Undying Rage', 'act', 90, 'For 10 seconds you cannot fall below 1 health and strike twice as fast. Then you are worn out for 6 seconds.'),
    a('earthshaker', 'Earthshaker', 'act', 14, 'Slam the ground: everyone within 6 metres is hurt and staggered. The frozen and the paralysed shatter.', { ft: 8 }),
  ],
  Ranger: [
    a('dread-ambusher', 'Dread Ambusher', 'passive', 0, 'Your first hit of a fight strikes a second time for free, and you run faster for 5 seconds.'),
    a('rapid-fire', 'Rapid Fire', 'tech', 14, 'Four quick arrows that never miss.', { ft: 6, bow: true, tech: shot(0.7, { bf: { arrows: 4, spread: 0.02 } }) }),
    a('pinning-shot', 'Pinning Shot', 'tech', 10, 'An arrow that roots an enemy where it stands for 5 seconds.', { ft: 4, bow: true, tech: shot(1) }),
  ],
  Archer: [
    a('ranged-flourish', 'Ranged Flourish', 'tech', 8, 'Two arrows in one draw, at one target or two side by side.', { ft: 4, bow: true, tech: shot(0.95, { bf: { arrows: 2, spread: 0.03 } }) }),
    a('shattering-shot', 'Shattering Shot', 'tech', 12, 'Breaks a shield, stops a spell, and leaves the enemy taking 30% more from weapons for 12 seconds.', { ft: 5, bow: true, tech: shot(1.1) }),
    a('focus-aim', 'Focus Aim', 'tech', 12, 'Hold for 1 to 3 seconds, then let go: the longer you aim the harder it hits, and it goes through everyone in line.', { ft: 6, bow: true, tech: shot(1.1, { through: 5 }) }),
  ],
  Monk: [
    a('flurry-topple', 'Flurry of Blows: Topple', 'tech', 8, 'Two quick strikes that most often knock the enemy down. Blows on a fallen enemy are critical.', { ft: 5, tech: strike(1.3, { reach: 3.8, fx: 'kick', strike: 'StrikeRight', bf: { shares: [0.5, 0.5], strikes: ['StrikeRight', 'StrikeLeft'], tempo: 1.7, beats: 2 } }) }),
    a('shirahadori', 'Shirahadori', 'passive', 0, 'You catch the blade: the higher your Agility and Speed, the more melee blows you stop.'),
    a('chakra', 'Chakra', 'act', 30, 'Mend yourself, your Fatigue, and any poison or paralysis. It costs no Magicka.'),
  ],
  Mage: [
    a('twinned-spell', 'Twinned Spell', 'act', 8, 'Your next spell at an enemy strikes a second one near it too, for its Magicka again.'),
    a('spell-shatter', 'Spell Shatter', 'act', 12, 'A blow of pure force. An enemy that is frozen, paralysed or petrified shatters outright; a boss is sorely hurt.', { mp: 12 }),
    a('dualcast', 'Dualcast', 'act', 20, 'Your next two spells within 10 seconds are cast back to back, and the second costs half.'),
  ],
  Sorcerer: [
    a('mana-clash', 'Mana Clash', 'act', 18, 'Tear the Magicka out of every enemy within 9 metres, and hurt each by as much, up to what your level can carry.'),
    a('destructive-wrath', 'Destructive Wrath', 'act', 15, 'Spend what your siphon drank: your next spell does up to two and a half times its harm.'),
    a('arcane-siphon', 'Arcane Siphon', 'act', 16, 'For 5 seconds every spell that would hurt you becomes your Magicka instead.'),
  ],
  Healer: [
    a('force-field', 'Force Field', 'act', 25, 'Close a friend or an enemy in a field for 6 seconds: it cannot act, and nothing can harm it.', { mp: 10 }),
    a('reraise', 'Reraise', 'act', 240, 'A blessing for 3 minutes: if you would die, you rise with half your health.', { mp: 20 }),
    a('vitality-warden', 'Warden of Vitality', 'act', 24, 'For 10 seconds a pulse mends you and the friends beside you every 2 seconds.', { mp: 12 }),
  ],
  Battlemage: [
    a('shimmering-shield', 'Shimmering Shield', 'toggle', 3, 'While it lasts all harm to you is almost halved. It drinks Magicka every second.'),
    a('war-magic', 'War Magic', 'passive', 0, 'For 3 seconds after a spell, your next swing is far faster and hits half as hard again.'),
    a('flare-strike', 'Flare Strike', 'tech', 9, 'A magic blow of no element that goes through most armor.', { ft: 4, mp: 8, tech: strike(1.1, { fx: 'execute' }) }),
  ],
  Spellsword: [
    a('spellblade', 'Spellblade Infusion', 'cycle', 0, 'Fill your blade with an element for the whole fight. Press again for the next: Fire burns, Frost slows, Shock drains Magicka, Drain heals you, Break splits armor.', { mp: 10, modes: ['fire', 'frost', 'shock', 'drain', 'break'] }),
    a('smite', 'Elemental Smite', 'act', 5, 'Within 3 seconds of a blow that landed, spend Magicka to set off its element in the wound.', { mp: 10 }),
    a('arcane-riposte', 'Arcane Riposte', 'passive', 0, 'When you parry, a shock goes out from your blade: enemies near you stagger and take its element.'),
  ],
  Nightblade: [
    a('shadow-step', 'Shadow Step', 'act', 12, 'Step through shadow to the back of the enemy you look at, up to 12 metres away. Your next blow is critical.', { ft: 4, mp: 4 }),
    a('silence-blade', 'Silence Blade', 'tech', 12, 'A blow that seals an enemy\'s spells for 10 seconds and draws its Magicka into you. Far stronger from the dark.', { ft: 4, tech: strike(1.2, { fx: 'shadowstep', strike: 'StrikeRight', bf: { unaware: 1 } }) }),
    a('mirror-image', 'Mirror Image', 'act', 32, 'Three images of you for 30 seconds. Each takes one blow meant for you.', { mp: 10 }),
  ],
  Thief: [
    a('fast-hands', 'Fast Hands', 'passive', 0, 'Potions and food take you half the time, you swing a little faster, and locks open to you more easily.'),
    a('mug', 'Mug', 'tech', 9, 'A quick strike that also takes gold or a potion from the enemy.', { ft: 3, tech: strike(1.1, { fx: 'haymaker', strike: 'StrikeRight' }) }),
    a('dirty-fighting', 'Dirty Fighting', 'tech', 6, 'A cheap shot that dazes for 2.5 seconds - time to go round. A blow in the back is then critical.', { ft: 3, tech: strike(0.6, { fx: 'kick', strike: 'StrikeLeft' }) }),
  ],
  Assassin: [
    a('assassinate', 'Assassinate', 'passive', 0, 'A blow on an enemy that has not noticed you is always critical, and gives Fatigue back.'),
    a('mark-of-death', 'Mark of Death', 'act', 24, 'Brand the enemy you look at for 15 seconds: everyone\'s attacks do it 30% more.', { mp: 4 }),
    a('vanish', 'Vanish', 'act', 30, 'Gone in smoke for 5 seconds. Every enemy loses you, and your next blow is critical.', { ft: 4 }),
  ],
  Acrobat: [
    a('dragoon-dive', 'Dragoon Dive', 'tech', 13, 'Leap high, out of reach of any blow, and come down hard on everyone where you land.', { ft: 7, tech: { mech: 'leap', aim: 'target', base: 1.9, toHit: 100, strike: 'StrikeDown', range: [1.5, 13], apex: 4.5, radius: 3, fx: 'leap' } }),
    a('uncanny-dodge', 'Uncanny Dodge', 'passive', 12, 'Every 12 seconds you halve a blow and tumble back from it.'),
    a('vaulting-strike', 'Vaulting Strike', 'tech', 10, 'Spring over an enemy to its back and daze it. You run faster for 4 seconds.', { ft: 5, tech: { mech: 'leap', aim: 'foe', base: 1.2, toHit: 100, strike: 'StrikeLeft', range: [0.5, 7], behind: 1.4, apex: 2.2, radius: 2.8, fx: 'kick' } }),
  ],
  Bard: [
    a('cutting-words', 'Cutting Words', 'act', 8, 'An insult for 10 seconds: the enemy hits a third weaker, resists spells worse, and loses the blow it was winding up.'),
    a('song-courage', 'Song of Courage', 'toggle', 3, 'While you sing, you and your friends hit harder and your Fatigue comes back.'),
    a('mighty-guard', 'Mighty Guard Ballad', 'act', 60, 'For 15 seconds you and your friends are faster, and blows and spells do a third less.', { mp: 15 }),
  ],
  Burglar: [
    a('instant-snare', 'Instant Snare', 'act', 10, 'Scatter caltrops at your feet. Who walks in is held, and bleeds.', { ft: 3 }),
    a('sabotage', 'Sabotage', 'act', 12, 'Unseen and close, undo an enemy\'s straps and spoil its weapon: for a minute it takes 40% more and hits 40% weaker.', { ft: 3 }),
    a('shadow-meld', 'Shadow Meld', 'toggle', 3, 'Stand still at night or under a roof and no one can see you. Moving or striking ends it.'),
  ],
  Rogue: [
    a('coup-de-grace', 'Coup de Grace', 'passive', 0, 'Every melee blow on a stunned, paralysed or fallen enemy is critical.'),
    a('duelists-flourish', 'Duelist\'s Flourish', 'tech', 9, 'A fencing strike that throws the enemy back. For 3 seconds you are far harder to hit.', { ft: 4, tech: strike(1.15, { fx: 'cleave', strike: 'StrikeRight' }) }),
    a('venom-coat', 'Venom Coat', 'cycle', 0, 'Coat your blade for a minute. Press again for the next: Numbing weakens its blows, Acid eats its armor, Leech drinks its Fatigue into you.', { ft: 3, modes: ['numbing', 'acid', 'leech'] }),
  ],
});
export const CLASS_NAMES_18 = Object.freeze(Object.keys(CLASS_ARTS));
export const TECH = 'ca.';
/** Every ability by its id, and the class whose it is. */
const BY_ID = new Map(CLASS_NAMES_18.flatMap((c) => CLASS_ARTS[c].map((x, i) => [x.id, { art: x, cls: c, slot: i + 1 }])));
export const artOf = (/** @type {string} */ id) => BY_ID.get(id) ?? null;
/** The runner's own record of each strike, by `ca.<id>` - its cooldown's place is the runner's too. */
export const CLASS_TECHNIQUES = /** @type {Record<string, any>} */ (Object.freeze(Object.fromEntries(CLASS_NAMES_18.flatMap((c) => CLASS_ARTS[c]).filter((x) => x.how === 'tech').map((x) => [TECH + x.id, Object.freeze({
  name: x.name, fatigue: x.ft ?? 0, cooldown: x.cd, ...x.tech, bf: Object.freeze({ id: TECH + x.id, rank: 0, skills: [], templates: [], beats: 1, description: x.text, ...(x.tech.bf ?? {}) }) })]))));
export const CLASS_TECH_IDS = Object.freeze(Object.keys(CLASS_TECHNIQUES));

/** What each class is known for (skill ids, systems/skills.js), for a class of the player's own making: the nearest of the eighteen. */
const KNOWN = /** @type {Record<string, number[]>} */ (Object.freeze({
  Mage: [22, 25, 26, 27, 24, 23], Spellsword: [29, 22, 25, 23, 26], Battlemage: [22, 25, 32, 31, 24], Sorcerer: [26, 22, 24, 25, 27, 32], Healer: [23, 0, 25, 26, 27], Nightblade: [28, 16, 24, 25, 15],
  Bard: [2, 1, 14, 28, 20, 29], Burglar: [13, 16, 18, 28, 20], Rogue: [28, 19, 2, 20, 16], Acrobat: [3, 18, 20, 21, 17], Thief: [15, 16, 13, 19, 28], Assassin: [28, 19, 34, 16, 33],
  Monk: [30, 20, 0, 34, 21], Archer: [33, 34, 28, 20, 21], Ranger: [33, 29, 31, 0, 18, 21], Barbarian: [31, 18, 30, 21, 17, 0], Warrior: [29, 31, 32, 33, 34], Knight: [29, 1, 34, 32, 0] }));
/** Which of the eighteen this career is: its own name's, the one chosen for it, else the nearest by its skills. */
export function classOf(/** @type {any} */ career, /** @type {string|null} */ picked = null) {
  const name = String(career?.name ?? '').trim().toLowerCase();
  const own = CLASS_NAMES_18.find((c) => c.toLowerCase() === name);
  if (own) return own;
  if (picked && CLASS_ARTS[picked]) return picked;
  const ids = (/** @type {any} */ l) => (Array.isArray(l) ? l.map(Number) : []);
  const p = ids(career?.primarySkills), m = ids(career?.majorSkills), n = ids(career?.minorSkills);
  if (!p.length && !m.length) return career ? 'Warrior' : null;
  let best = 'Warrior', most = -1;
  for (const c of CLASS_NAMES_18) {
    const k = KNOWN[c], score = k.reduce((s, id, i) => s + (p.includes(id) ? 3 : m.includes(id) ? 2 : n.includes(id) ? 1 : 0) * (1 - i * 0.08), 0) / Math.sqrt(k.length);
    if (score > most) { most = score; best = c; }
  }
  return best;
}
export const isOwnClass = (/** @type {any} */ career) => !!career && !CLASS_NAMES_18.some((c) => c.toLowerCase() === String(career.name ?? '').trim().toLowerCase());

/** Numbers that grow with the character, all in one place. */
export const CRIT = 1.8;
export const level = (/** @type {any} */ e) => Math.max(1, Math.min(40, Math.floor(Number(e?.level) || 1)));
/** The harm of an ability that is no weapon's blow. */
export const might = (/** @type {any} */ e, mult = 1) => Math.round((7 + 1.7 * level(e)) * mult);
export const siphonBoost = (/** @type {number} */ drunk, /** @type {any} */ e) => Math.min(150, 40 + 110 * drunk / (15 + 4 * level(e)));
export const catchChance = (/** @type {number} */ agility, /** @type {number} */ speed) => Math.max(10, Math.min(38, Math.round((Number(agility) + Number(speed)) * 0.2)));
export const aimMult = (/** @type {number} */ held) => 1 + 1.5 * Math.max(0, Math.min(1, (held - 0.4) / 2.6));
export const shieldDrain = (/** @type {any} */ e) => 1.5 + 0.12 * level(e);

export const artName = (/** @type {Art} */ x) => t(`dff.ca.${x.id}`, x.name);
export const artText = (/** @type {Art} */ x) => t(`dff.ca.${x.id}.text`, x.text);
export const className = (/** @type {string} */ c) => t(`dff.ca.class.${c}`, c);
export const modeName = (/** @type {string|null} */ m) => (m ? t(`dff.ca.mode.${m}`, m[0].toUpperCase() + m.slice(1)) : '');
export const CONE = 60 * DEG;
