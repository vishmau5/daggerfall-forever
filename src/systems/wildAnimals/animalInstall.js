// @ts-check
// WILD ANIMALS (Daggerfall Ultimate): their rows, names, careers and pictures in the engine's registries, as the Morrowind Bestiary's are
// (systems/mwBestiary/mwBestiaryInstall.js). Always registered, so a friend's animal draws here whatever this player's switch says.
// The pictures (public/art/wild-animals/) are the port's own: rendered from shapes in code, five views, a walk of six and a graze.
import { registerEnemyRows } from '../../characters/enemy/enemyBasics.js';
import { registerCustomCareerTemplate, registerCustomEnemyName } from '../../characters/enemy/customEnemies.js';
import { registerCustomEnemyNameText } from '../textManager.js';
import { registerEnemyGroup, ENEMY_GROUPS } from '../../combat/enemyGroups.js';
import { newCareer } from '../enemyExpansion/dexTables.js';
import { addVendorTextures, decodePng } from '../textureReplacement.js';
import { registerBillboardXml } from '../../world/billboardXml.js';
import { APP_ROOT } from '../appRoot.js';
import { ANIMALS, ANIMAL_ARCHIVE_BASE, animalName, animalOf } from './animalLaw.js';

/** The graze, drawn from five pictures: it stands, its head goes down, it eats, it looks up. */
const GRAZE = Object.freeze([0, 0, 1, 0, 2, 3, 4, 3, 3, 4, 3, 2]);
/** The picture a record's frame is: walk 0-4, blow 5-9 and hurt 10-14 (a walking frame: it never strikes), graze 15-19, its body 20. */
export function pictureOf(/** @type {number} */ record, /** @type {number} */ frame) {
  if (record === 20) return 'body';
  const view = record % 5;
  return record < 5 ? `m${view}-${frame}` : record < 15 ? `m${view}-2` : `i${view}-${GRAZE[frame]}`;
}
export const FRAMES = Object.freeze(Array.from({ length: 21 }, (_, r) => (r < 5 ? 6 : r >= 15 && r < 20 ? GRAZE.length : 1)));

const urlOf = (/** @type {string} */ name) => new URL(`art/wild-animals/${name}.png`, APP_ROOT ?? globalThis.document?.baseURI ?? 'http://localhost/').href;
const fetchPng = async (/** @type {string} */ url) => { const r = await fetch(url); if (!r.ok) throw new Error(`[animals] ${url}: ${r.status}`); return new Uint8Array(await r.arrayBuffer()); };

export function animalSprites({ fetchBytes = fetchPng, decode = decodePng } = {}) {
  const out = /** @type {any[]} */ ([]);
  ANIMALS.forEach((a, i) => FRAMES.forEach((n, record) => {
    for (let frame = 0; frame < n; frame++) out.push({ archive: ANIMAL_ARCHIVE_BASE + i, record, frame, map: 'Albedo', standIn: true, readOnly: true, fileName: `animal_${a.key}_${record}-${frame}`,
      build: async () => { const src = await decode(await fetchBytes(urlOf(`${a.key}_${pictureOf(record, frame)}`))); return src?.width ? src : null; } });
  }));
  return out;
}

let _installed = false;
export function installWildAnimals(art = {}) {
  if (_installed) return;
  _installed = true;
  const rows = /** @type {any[]} */ ([]), scales = /** @type {Record<number, any>} */ ({});
  ANIMALS.forEach((a, i) => {
    const archive = ANIMAL_ARCHIVE_BASE + i, k = 40 / a.ppm;   // a flat stands forty pixels a metre
    rows.push([a.id, {
      maleTexture: archive, femaleTexture: archive, behaviour: 'General', affinity: 'Animal', corpseTexture: { archive, record: 20 }, minMetalToHit: -1, minDamage: 0, maxDamage: 1, minHealth: a.hp[0], maxHealth: a.hp[1],
      level: a.level, armorValue: 6, weight: a.weight, mapChance: 0, soulPts: 0, hasIdle: true, primaryAttackAnimFrames: [0], team: 'Vermin', moveSound: -1, barkSound: a.voice, attackSound: a.voice,
    }]);
    scales[archive] = Object.fromEntries(FRAMES.map((_, r) => [String(r), [k, k]]));
    registerCustomCareerTemplate(a.id, { name: a.name, load: async () => { const c = newCareer(a.name); Object.assign(c, { hitPointsPerLevel: 4, strength: 30, intelligence: 10, willpower: 30, agility: 60, endurance: 50, personality: 50, speed: a.speed, luck: 50 }); return c; } });
  });
  registerEnemyRows(rows);
  registerCustomEnemyName((/** @type {number} */ id) => animalOf(id)?.name ?? null);
  registerCustomEnemyNameText((/** @type {number} */ id) => animalName(id));
  registerEnemyGroup((/** @type {number} */ id) => (animalOf(id) ? ENEMY_GROUPS.Animals : null));
  registerBillboardXml('dff-wild-animals', scales);
  addVendorTextures(animalSprites(art));
}
