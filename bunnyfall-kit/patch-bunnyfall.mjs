#!/usr/bin/env node
// Copies Bunnyfall features into Daggerfall Forever (run from the repo root: node patch-bunnyfall.mjs).
// Safe to run again: every edit checks for its marker first and skips what is already done.
// Features from Killbow/bunnyfall (AGPL-3.0): keep this kit and the changed source if you share the app.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.cwd();
let changed = 0, skipped = 0, failed = 0;
const say = (m) => console.log(m);

function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }
function write(rel, s) { fs.writeFileSync(path.join(ROOT, rel), s); }

/** Insert or replace once: `marker` shows it was done; `anchor` must occur exactly once. */
function edit(rel, marker, anchor, replacement, label) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) { say(`  !! ${label}: ${rel} not found`); failed++; return; }
  let s = read(rel);
  if (Array.isArray(marker) ? marker.some((m) => s.includes(m)) : s.includes(marker)) { skipped++; return; }
  const n = s.split(anchor).length - 1;
  if (n !== 1) { say(`  !! ${label}: expected 1 match in ${rel}, found ${n}`); failed++; return; }
  write(rel, s.replace(anchor, () => replacement));
  changed++;
  say(`  ok ${label}`);
}

function copyTree(fromRel, toRel = fromRel) {
  const from = path.join(KIT, 'files', fromRel), to = path.join(ROOT, toRel);
  if (!fs.existsSync(from)) { say(`  !! missing in kit: ${fromRel}`); failed++; return; }
  fs.cpSync(from, to, { recursive: true });
  changed++;
  say(`  ok copied ${toRel}`);
}

const isDff = fs.existsSync(path.join(ROOT, 'src/systems/modSettings.js')) && fs.existsSync(path.join(ROOT, 'src/player/motor.js'));
const isBunnyfall = fs.existsSync(path.join(ROOT, 'src/mods/modSettings.js'));
if (!isDff || isBunnyfall) {
  console.error('Wrong folder: run this inside your Daggerfall Forever folder, for example:');
  console.error('  cd ~/daggerfall-forever && node bunnyfall-kit/patch-bunnyfall.mjs');
  console.error('Nothing was changed.');
  process.exit(1);
}

// ---------------------------------------------------------------- Dodge (double-tap a direction)
say('Dodge:');
copyTree('src/combat/weaponMovement.js');

edit('src/combat/weapon/weaponRig.js', 'registerMovementRig',
  "import { racialFpsWeapon } from '../../systems/lycanthropy.js';",
  "import { racialFpsWeapon } from '../../systems/lycanthropy.js';\nimport { registerMovementRig } from '../weaponMovement.js';   // BF-DODGE",
  'weapon rig import');
edit('src/combat/weapon/weaponRig.js', 'registerMovementRig(entity, playerWeapon)',
  "  playerWeapon.gunReady = () => !pelletsOwed();",
  "  registerMovementRig(entity, playerWeapon);   // BF-DODGE: the motor's dodge reads the drawn weapon's grip\n  playerWeapon.gunReady = () => !pelletsOwed();",
  'weapon rig registers its grip');

edit('src/scenes/shared.js', 'BF-DODGE import',
  "import { SOUND } from '../systems/soundClips.js';",
  "import { SOUND } from '../systems/soundClips.js';\nimport { movementGrip } from '../combat/weaponMovement.js';   // BF-DODGE import",
  'motor stats import');
edit('src/scenes/shared.js', 'dodgeTap: () =>',
  "    get swimSpeedMult() { return racialSwimSpeedMult(entity); },\n  };",
  "    get swimSpeedMult() { return racialSwimSpeedMult(entity); },\n" +
  "    // BF-DODGE (Bunnyfall): the drawn weapon's grip, the setting, and the whoosh\n" +
  "    weaponGrip: () => movementGrip(entity),\n" +
  "    dodgeTap: () => getPref('dodgeTap') !== false,\n" +
  "    dodged: () => { try { audio.playOneShot(SOUND.SwingLowPitch, 0.35); } catch { } },\n" +
  "  };",
  'motor stats dodge hooks');

edit('src/systems/uiPrefs.js', 'dodgeTap:',
  "  padCursorAssist: true,",
  "  padCursorAssist: true,\n  dodgeTap: true,   // BF-DODGE: double-tap a direction to dodge",
  'dodge setting default');

edit('src/ui/enhanced/enhancedMenu.js', "prefRow('dodgeTap'",
  "    'Eases the controller\\u2019s menu cursor onto buttons.'));\n  if (!isTouchDevice()) return out;",
  "    'Eases the controller\\u2019s menu cursor onto buttons.'));\n" +
  "  out.push(prefRow('dodgeTap', 'Double-tap to dodge',   // BF-DODGE\n" +
  "    'Tapping a direction twice quickly makes a short dodge. Off stops dodges.'));\n" +
  "  if (!isTouchDevice()) return out;",
  'dodge setting in Controls');

for (const scene of ['src/scenes/dungeon.js', 'src/scenes/exterior.js', 'src/scenes/worldModes.js', 'src/scenes/world.js']) {
  edit(scene, 'directions: mv,   // BF-DODGE',
    "crouch: crouchPress } : {",
    "crouch: crouchPress } : {\n        directions: mv,   // BF-DODGE: the held directions, for the motor's double tap",
    `${path.basename(scene)} passes directions`);
}

const MOTOR = 'src/player/motor.js';
edit(MOTOR, '_captureDodge(keys, yaw)',
  "  holdFrame() {\n    this.jumped = false;",
  "  // BF-DODGE (Bunnyfall, Killbow/bunnyfall src/player/motor.js): tap a direction twice within 250 ms for a short dash,\n" +
  "  // 0.16 s long; twice as far with a one-handed weapon drawn. Not while swimming, levitating, riding, climbing,\n" +
  "  // knocked down, paralyzed or in a parkour move.\n" +
  "  _captureDodge(keys, yaw) {\n" +
  "    const allowed = this.grounded && !this.swimming && !this.levitating && !this.riding && !this.paralyzed\n" +
  "      && !this.freezeMotor && !this.isDown() && !this._wall && !this._pkMove && !this.climb?.isClimbing\n" +
  "      && this.stats.dodgeTap?.() !== false;\n" +
  "    if (!keys || !allowed) { this._dodgeTap = null; this._dodgeHeld = keys; this._dodge = null; return; }\n" +
  "    const now = performance.now();\n" +
  "    for (const dir of ['forwards', 'backwards', 'left', 'right']) {\n" +
  "      if (!keys[dir] || this._dodgeHeld?.[dir]) continue;\n" +
  "      if (this._dodgeTap?.dir === dir && now - this._dodgeTap.time <= 250) {\n" +
  "        const angle = yaw + { forwards: 0, backwards: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 }[dir];\n" +
  "        const grip = this.stats.weaponGrip?.() ?? 0;\n" +
  "        const distance = (0.6 + Math.min(150, Math.max(0, this.stats.speed ?? 50)) * 0.012) * (grip === 1 ? 2 : 1);\n" +
  "        this._dodge = { x: Math.sin(angle) * distance, z: Math.cos(angle) * distance, left: 0.16 };\n" +
  "        this.stats.dodged?.();\n" +
  "        this._dodgeTap = null;\n" +
  "      } else this._dodgeTap = { dir, time: now };\n" +
  "    }\n" +
  "    this._dodgeHeld = keys;\n" +
  "  }\n\n" +
  "  _stepDodge(dt) {\n" +
  "    const dodge = this._dodge;\n" +
  "    if (!dodge) return;\n" +
  "    const step = Math.min(dt, dodge.left);\n" +
  "    this.collider.move(this.pos, dodge.x * step / 0.16, 0, dodge.z * step / 0.16, this.height, this.grounded);\n" +
  "    dodge.left -= step;\n" +
  "    if (dodge.left <= 0) this._dodge = null;\n" +
  "  }\n\n" +
  "  holdFrame() {\n    this._dodgeTap = null; this._dodgeHeld = null; this._dodge = null;   // BF-DODGE\n    this.jumped = false;",
  'motor dodge');
edit(MOTOR, 'this._captureDodge(input.directions, yaw);',
  "    this._captureInputActions(input);\n    this._heightAction(frameDt, input);",
  "    this._captureDodge(input.directions, yaw);   // BF-DODGE\n    this._captureInputActions(input);\n    this._heightAction(frameDt, input);",
  'motor reads double taps');
edit(MOTOR, 'this._stepDodge(step);',
  "      this._step(step, moveInput, yaw, pitch);\n      this._pushStep(step);",
  "      this._step(step, moveInput, yaw, pitch);\n      this._stepDodge(step);   // BF-DODGE\n      this._pushStep(step);",
  'motor moves the dodge');


// BF-DODGE2 (kit 42): a Dodge button can ask for a dodge, and touch screens get a longer double-tap window.
edit(MOTOR, 'export function requestDodge',
  "export class PlayerMotor {",
  "// BF-DODGE2: the Android app's Dodge button asks for a dodge in a direction (globalThis.__dffDodge).\n" +
  "let _dodgeAsk = null;\n" +
  "export function requestDodge(dir = 'backwards') { _dodgeAsk = ['forwards', 'backwards', 'left', 'right'].includes(dir) ? dir : 'backwards'; }\n" +
  "try { globalThis.__dffDodge = requestDodge; } catch { }\n\n" +
  "export class PlayerMotor {",
  'motor takes dodge requests');
edit(MOTOR, 'if (!allowed) _dodgeAsk = null;',
  "    if (!keys || !allowed) { this._dodgeTap = null;",
  "    if (!allowed) _dodgeAsk = null;   // BF-DODGE2\n    if (!keys || !allowed) { this._dodgeTap = null;",
  'motor drops a request it cannot do');
edit(MOTOR, 'const win = ',
  "    const now = performance.now();\n    for (const dir of ['forwards', 'backwards', 'left', 'right']) {\n      if (!keys[dir] || this._dodgeHeld?.[dir]) continue;\n      if (this._dodgeTap?.dir === dir && now - this._dodgeTap.time <= 250) {",
  "    const now = performance.now();\n" +
  "    const win = globalThis.matchMedia?.('(pointer: coarse)')?.matches ? 400 : 250;   // BF-DODGE2: a thumb on a stick is slower than a key\n" +
  "    if (_dodgeAsk) {   // BF-DODGE2: a requested dodge goes off at once, the way the double tap's does\n" +
  "      const d = _dodgeAsk; _dodgeAsk = null;\n" +
  "      const angle = yaw + { forwards: 0, backwards: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 }[d];\n" +
  "      const grip = this.stats.weaponGrip?.() ?? 0;\n" +
  "      const distance = (0.6 + Math.min(150, Math.max(0, this.stats.speed ?? 50)) * 0.012) * (grip === 1 ? 2 : 1);\n" +
  "      this._dodge = { x: Math.sin(angle) * distance, z: Math.cos(angle) * distance, left: 0.16 };\n" +
  "      this.stats.dodged?.();\n" +
  "      this._dodgeTap = null;\n" +
  "      this._dodgeHeld = keys;\n" +
  "      return;\n" +
  "    }\n" +
  "    for (const dir of ['forwards', 'backwards', 'left', 'right']) {\n      if (!keys[dir] || this._dodgeHeld?.[dir]) continue;\n      if (this._dodgeTap?.dir === dir && now - this._dodgeTap.time <= win) {",
  'motor: dodge button and touch window');

// ---------------------------------------------------------------- Forts of Daggerfall: places and blocks (phase A)
say('\nForts of Daggerfall (places, town blocks, dungeons):');
copyTree('vendor/fortsofdaggerfall');

edit('src/systems/modSettings.js', "fortsofdaggerfall: Object.freeze({",
  "  'roleplay-realism': Object.freeze({",
  "  // BF-FORTS (Bunnyfall kit): Forts of Daggerfall by ojgoat11 - its places and town blocks through the world-data\n" +
  "  // door (scenes/modWorldData.js reads vendor/fortsofdaggerfall/WorldData). Walls, people and quests not ported yet.\n" +
  "  fortsofdaggerfall: Object.freeze({\n" +
  "    title: 'Forts of Daggerfall',\n" +
  "    author: 'ojgoat11',\n" +
  "    keys: Object.freeze({\n" +
  "      Enabled: Object.freeze({\n" +
  "        default: true,\n" +
  "        get description() {\n" +
  "          return t('mods.fortsOfDaggerfall.Enabled.description', 'Adds 258 forts and fortified towns across High Rock and western Hammerfell: walled keeps, fort towns and their dungeons. (Their people and quests are not in this version yet.)');\n" +
  "        },\n" +
  "      }),\n" +
  "    }),\n" +
  "  }),\n" +
  "  'roleplay-realism': Object.freeze({",
  'forts mod switch');

edit('src/systems/features.js', "modFeature('fortsofdaggerfall'",
  "  modFeature('warm-ashes-ships',",
  "  modFeature('fortsofdaggerfall', () => t('features.effect.worldLoads', 'Takes effect when the world next loads.'), 'world'),   // BF-FORTS\n  modFeature('warm-ashes-ships',",
  'forts in the Mods menu');

edit('src/ui/credits.js', "title: 'Forts of Daggerfall'",
  "    // RAID1: Kamer's fourth, and the first he made for this port - no public",
  "    // BF-FORTS (Bunnyfall kit)\n" +
  "    Object.freeze({\n" +
  "      title: 'Forts of Daggerfall',\n" +
  "      version: '1.3.0',\n" +
  "      author: 'ojgoat11',\n" +
  "      get what() { return 'Forts and fortified towns across High Rock and western Hammerfell, with dungeons. Walls, towers, gates, keeps, fort towns and dungeons; people and quests not yet. Imported by the Bunnyfall project.'; },\n" +
  "      get terms() { return 'The mod ships no licence; check its Nexus page before sharing a build.'; },\n" +
  "      contact: 'Nexus Mods',\n" +
  "      vendor: Object.freeze(['fortsofdaggerfall']),\n" +
  "      link: 'https://www.nexusmods.com/daggerfallunity/',\n" +
  "    }),\n" +
  "    // RAID1: Kamer's fourth, and the first he made for this port - no public",
  'forts in the credits');

// ---------------------------------------------------------------- Forts of Daggerfall, part 2: walls, towers, gates (kit 43)
say('\nForts of Daggerfall (walls, towers, gates, keeps):');
copyTree('src/world/forts');
copyTree('src/mods/forts');
copyTree('src/systems/dungeonTraps');
copyTree('vendor/fortsofdaggerfall/Layouts');
copyTree('vendor/fortsofdaggerfall/sites.json');

const PB = 'src/scenes/pixelBuild.js';
edit(PB, 'BF-FORTS2 import',
  "import { onFloatingFrame } from '../player/collider.js';",
  "import { onFloatingFrame } from '../player/collider.js';\n" +
  "import { fortOf, raiseFort } from '../world/forts/fortPixel.js';   // BF-FORTS2 import (Bunnyfall kit): Forts of Daggerfall's walls\n" +
  "import { uploadFortPictures } from '../world/forts/fortPictures.js';\n" +
  "import { isFortPlace } from '../mods/forts/fortSites.js';\n" +
  "import { modSetting as bfModSetting } from '../systems/modSettings.js';\n" +
  "const bfFortsOn = () => { try { return bfModSetting('fortsofdaggerfall', 'Enabled') === true; } catch { return false; } };",
  'town builder imports the fort builder');
edit(PB, 'const bfFortHere = ',
  "      const fabric = await townFabricFor(dfLocation, loc.blocks,",
  "      const bfFortHere = !farView && isFortPlace(dfLocation) && bfFortsOn();   // BF-FORTS2: a fort town has no town fabric, yards or port\n" +
  "      const fabric = bfFortHere ? null : await townFabricFor(dfLocation, loc.blocks,",
  'fort towns skip the town fabric');
edit(PB, 'const yardTown = !bfFortHere',
  "const yardTown = !farView && isYardTown(dfLocation), portTown = !farView && isPortTown(dfLocation, portOnSea(dfLocation));",
  "const yardTown = !bfFortHere && !farView && isYardTown(dfLocation), portTown = !bfFortHere && !farView && isPortTown(dfLocation, portOnSea(dfLocation));",
  'fort towns skip merchant yards and ports');
edit(PB, 'if (bfFort?.hides(b)) continue;',
  "      for (const b of loc.blocks) {\n        // SOLITUDE-RELIEF",
  "      const bfFort = bfFortHere ? await fortOf(dfLocation, loc) : null;   // BF-FORTS2: the fort on its block (world/forts/fortPixel.js)\n" +
  "      for (const b of loc.blocks) {\n" +
  "        if (bfFort?.hides(b)) continue;   // BF-FORTS2: a dungeon keep replaces its template block\n" +
  "        // SOLITUDE-RELIEF",
  'town builder finds the fort');
edit(PB, 'await raiseFort(bfFort,',
  "      // URBANIZER U3 (world/urban/townFabricModel.js): the town's own fabric",
  "      // BF-FORTS2 (Bunnyfall kit): build the fort - curtain walls, towers, gates, keep, cellar door - on its block\n" +
  "      if (bfFort) {\n" +
  "        const bfOwn = [];\n" +
  "        const bfFloat = { translation: onFloatingFrame(host.state, ((o) => () => host.state.pixelTranslation(px, py, o))([0, 0, 0])) };\n" +
  "        try {\n" +
  "          const rec = await raiseFort(bfFort, {\n" +
  "            dfLocation, locLocal, groundAt: () => 0, climate: townClimateBase, unionBox, addFlat, getTexture,\n" +
  "            addStatic: (cpu, M, own) => { if (own) bfOwn.push(cpu); addStatic(cpu, M, own); },\n" +
  "            collide: (P, I, M) => late.add(key, P, I, M, bfFloat),\n" +
  "            loadModel: async (id) => (await getGpuMesh(id, () => breather.breathe()), cpuModels.get(id) ?? null),\n" +
  "            addDoor: (door) => { host.doorGeneration += 1; (key === pkey ? buildingDoors : (made.doors ??= [])).push({ door, pixelKey: key, dfBlock: bfFort.block.dfBlock, blockX: bfFort.block.x, blockY: bfFort.block.y, recordIndex: 0, climateBase: townClimateBase, season: INTERIOR_SEASON }); },\n" +
  "            addDungeonDoor: (d) => pixelDungeonDoors.push(d),\n" +
  "          });\n" +
  "          if (rec) {\n" +
  "            made.fort = rec;\n" +
  "            await uploadFortPictures(bfOwn, { getTexture, uploadRecord, has: (k) => renderer.textures.has(k) || renderer.textures.has(`${k}#opaque`) });\n" +
  "          }\n" +
  "        } catch (e) { console.error('[forts] fort build failed', e); }\n" +
  "      }\n\n" +
  "      // URBANIZER U3 (world/urban/townFabricModel.js): the town's own fabric",
  'town builder raises the fort');

edit('src/scenes/world.js', 'bfFortPlaces(maps)',
  "    _landformSites = landformSites(_classicRows.map(",
  "    // BF-FORTS2: cliffs and hills fade out round a fort as round a town\n    _landformSites = landformSites([..._classicRows, ...bfFortPlaces(maps)].map(",
  'landforms keep clear of forts');
edit('src/scenes/world.js', "import { fortPlaces as bfFortPlaces }",
  "import { createLandforms, landformSites, landformClimates } from '../world/landforms.js';",
  "import { createLandforms, landformSites, landformClimates } from '../world/landforms.js';\nimport { fortPlaces as bfFortPlaces } from '../world/forts/fortWorld.js';   // BF-FORTS2",
  'world imports fort places');

edit('src/systems/modSettings.js', 'walled keeps, fort towns',
  "many with a dungeon. (Their walls and quests are not in this version yet.)",
  "walled keeps, fort towns and their dungeons. (Their people and quests are not in this version yet.)",
  'forts switch text');
edit('src/ui/credits.js', 'Walls, towers, gates, keeps',
  "Places and town blocks only in this version, imported by the Bunnyfall project.",
  "Walls, towers, gates, keeps, fort towns and dungeons; people and quests not yet. Imported by the Bunnyfall project.",
  'forts credits text');

// ---------------------------------------------------------------- Forts of Daggerfall, part 3: the people (kit 44)
say('\nForts of Daggerfall (garrisons, archers, raiders, lords):');
copyTree('src/mods/forts/people');
copyTree('public/art/forts-of-daggerfall');
copyTree('vendor/dungeonsystems/Textures');
copyTree('vendor/fortsofdaggerfall/ItemTemplates.json');

edit('src/systems/modSettings.js', "People: Object.freeze({   // BF-FORTS3",
  "      }),\n    }),\n  }),\n  'roleplay-realism': Object.freeze({",
  "      }),\n" +
  "      People: Object.freeze({   // BF-FORTS3: the forts' garrisons (mods/forts/people/), their own switch\n" +
  "        default: true,\n" +
  "        get description() {\n" +
  "          return t('mods.fortsOfDaggerfall.People.description', 'Soldiers of the region hold the fort towns and keeps; raiders, bandits and orcs hold the rest, with archers on the walls, lords, hounds and prisoners. Takes effect when the game next loads.');\n" +
  "        },\n" +
  "      }),\n" +
  "    }),\n  }),\n  'roleplay-realism': Object.freeze({",
  'forts People switch');

edit('src/scenes/shared.js', "installFortPeopleIfOn } from",
  "import { movementGrip } from '../combat/weaponMovement.js';   // BF-DODGE import",
  "import { movementGrip } from '../combat/weaponMovement.js';   // BF-DODGE import\n" +
  "import { installFortPeopleIfOn } from '../mods/forts/people/fortInstall.js';   // BF-FORTS3",
  'boot imports the fort people');
edit('src/scenes/shared.js', "  installFortPeopleIfOn();",
  "  installEnemyExpansion();   // DEX1",
  "  installFortPeopleIfOn();   // BF-FORTS3: the forts' people, their sprites and the raiders' heads, before the enemy expansion\n" +
  "  installEnemyExpansion();   // DEX1",
  'boot installs the fort people');

edit('src/scenes/world.js', "createDffFortPeople as bfCreateFortPeople",
  "import { fortPlaces as bfFortPlaces } from '../world/forts/fortWorld.js';   // BF-FORTS2",
  "import { fortPlaces as bfFortPlaces } from '../world/forts/fortWorld.js';   // BF-FORTS2\n" +
  "import { createDffFortPeople as bfCreateFortPeople } from '../mods/forts/people/fortPeopleHost.js';   // BF-FORTS3\n" +
  "import { fortRecords as bfFortRecords } from '../world/forts/fortPixel.js';",
  'world imports the fort people');
edit('src/scenes/world.js', "exteriorFoes._bfFortPeople ??=",
  "      exteriorFoes.update(foeDt, _pf, cam.pos, _foeSenses());",
  "      exteriorFoes.update(foeDt, _pf, cam.pos, _foeSenses());\n" +
  "      // BF-FORTS3 (Bunnyfall kit): the forts' people - garrisons, archers, raiders, lords (mods/forts/people/)\n" +
  "      (exteriorFoes._bfFortPeople ??= bfCreateFortPeople({\n" +
  "        records: bfFortRecords,\n" +
  "        foes: { list: () => exteriorFoes.foes, remove: (f) => exteriorFoes.removeFoe(f), drop: (site) => exteriorFoes.dropSiteFoes(site), reclaim: (site) => exteriorFoes.reclaimSite(site),\n" +
  "          spawn: (type, feet, o) => exteriorFoes.spawnFoe(type, feet, { ...o, placed: !o.managed, feetGiven: true }) },\n" +
  "        ready: () => !params.has('nofoes') && walkMode && playerSpawned && _bootLoaded && !_loading && !_teleporting && !modes?.transitioning && !gamePaused(),\n" +
  "        feet: () => player.feetAt(),\n" +
  "        translation: (px, py) => state.pixelTranslation(px, py),\n" +
  "        ground: (x, z) => surfaceAt(x, z),\n" +
  "        collider: () => collider,\n" +
  "        encounter: () => effectiveLevel(playerEntity),\n" +
  "        day: () => Math.floor(worldMinutes() / 1440),\n" +
  "        say: (text) => setMidScreenText(text),\n" +
  "        saved: () => saveSoon.changed(),\n" +
  "        peerSites: () => _wodPeerSprung, peerHeldAgo: (s) => wodPeerHeldAgo(s), forgetPeer: (s) => wodForgetPeer(s), sprang: (s) => wodSprang(s), unsprang: (s) => wodUnsprang(s),\n" +
  "      })).exteriorSim(performance.now(), foeDt);",
  'world runs the fort people each frame');

// ---------------------------------------------------------------- Forts of Daggerfall, part 4: the quests (kit 45)
say('\nForts of Daggerfall (guild and noble quests):');
copyTree('src/mods/forts/quests');
copyTree('vendor/fortsofdaggerfall/Quests');
copyTree('vendor/fortsofdaggerfall/questFacts.json');

edit('src/systems/modSettings.js', "Quests: Object.freeze({   // BF-FORTS4",
  "      People: Object.freeze({   // BF-FORTS3",
  "      Quests: Object.freeze({   // BF-FORTS4: the fort quests the guilds and nobles give (mods/forts/quests/)\n" +
  "        default: true,\n" +
  "        get description() {\n" +
  "          return t('mods.fortsOfDaggerfall.Quests.description', 'Guilds, temples and nobles give quests at the forts: bounties on bandit lords and outlaws, captives to free, forts to cleanse, orders and supplies to deliver. Needs People on. Takes effect when the game next loads.');\n" +
  "        },\n" +
  "      }),\n" +
  "      People: Object.freeze({   // BF-FORTS3",
  'forts Quests switch');

edit('src/scenes/quest/questData.js', "vendor/fortsofdaggerfall/Quests",
  "  ...import.meta.glob('../../../vendor/foraging/Quests/*.txt', { query: '?raw', import: 'default' }),",
  "  ...import.meta.glob('../../../vendor/foraging/Quests/*.txt', { query: '?raw', import: 'default' }),\n" +
  "  // BF-FORTS4 (Bunnyfall kit): Forts of Daggerfall's guild and noble quests and their list\n" +
  "  ...import.meta.glob('../../../vendor/fortsofdaggerfall/Quests/*.txt', { query: '?raw', import: 'default' }),",
  'quest pack reads the fort quests');

edit('src/systems/quest/questLists.js', "setQuestPoolFilter",
  "export const registeredQuestLists = () => _questLists.filter((n) => _questListGates.get(n)?.() ?? true);",
  "export const registeredQuestLists = () => _questLists.filter((n) => _questListGates.get(n)?.() ?? true);\n" +
  "// BF-FORTS4 (Bunnyfall kit): a mod may thin a giver's pool before the draw (Forts of Daggerfall: one fort quest per kind nearby)\n" +
  "let _poolFilter = null;\n" +
  "export function setQuestPoolFilter(fn) { _poolFilter = typeof fn === 'function' ? fn : null; }\n" +
  "const thinned = (pool) => { if (!_poolFilter || !pool) return pool; try { return _poolFilter(pool); } catch { return pool; } };",
  'quest lists take a pool filter');
edit('src/systems/quest/questLists.js', "return this.selectQuest(thinned(pool), factionId);\n  }\n\n  /** GetGuildQuestPool",
  "    const pool = this.getGuildQuestPool(guildGroup, status, factionId, rep, rank);\n    return this.selectQuest(pool, factionId);\n  }\n\n  /** GetGuildQuestPool",
  "    const pool = this.getGuildQuestPool(guildGroup, status, factionId, rep, rank);\n    return this.selectQuest(thinned(pool), factionId);\n  }\n\n  /** GetGuildQuestPool",
  'guild pools thinned');
edit('src/systems/quest/questLists.js', "    return this.selectQuest(thinned(pool), factionId);\n  }\n\n  /** SelectQuest",
  "    return this.selectQuest(pool, factionId);\n  }\n\n  /** SelectQuest",
  "    return this.selectQuest(thinned(pool), factionId);\n  }\n\n  /** SelectQuest",
  'social pools thinned');

edit('src/systems/quest/table.js', "  setValue(columnName, key, value) {",
  "  /** int.TryParse fail -> -1 (Table.cs GetInt). */",
  "  /** BF-FORTS4 (Bunnyfall kit): Table.SetValue - a mod points a fixed place row elsewhere (Forts of Daggerfall's fort rows). */\n" +
  "  setValue(columnName, key, value) {\n" +
  "    if (!this.hasColumn(columnName)) throw new Error(`SetValue() columnName '${columnName}' does not exist.`);\n" +
  "    if (!this.hasValue(key)) throw new Error(`SetValue() key '${key}' does not exist.`);\n" +
  "    const valueIndex = this.columns[this.primaryColumnIndex].keyIndexDict.get(key);\n" +
  "    this.columns[this.columnIndexDict.get(columnName)].values[valueIndex] = String(value);\n" +
  "  }\n\n" +
  "  /** int.TryParse fail -> -1 (Table.cs GetInt). */",
  'quest tables can repoint a row');

edit('src/scenes/quest/questBridge.js', "bfFortQuestActionTemplates",
  "  for (const template of apotheosisActionTemplates()) machine.registerAction(template);",
  "  for (const template of apotheosisActionTemplates()) machine.registerAction(template);\n" +
  "  // BF-FORTS4 (Bunnyfall kit): Forts of Daggerfall's quest actions, its quest list and the list's pool thinning\n" +
  "  for (const template of bfFortQuestActionTemplates()) machine.registerAction(template);\n" +
  "  bfInstallFortQuests();",
  'quest machine learns the fort actions');
edit('src/scenes/quest/questBridge.js', "import { fortQuestActionTemplates as bfFortQuestActionTemplates }",
  "export function createQuestBridge(",
  "import { fortQuestActionTemplates as bfFortQuestActionTemplates } from '../../mods/forts/quests/fortQuestActions.js';   // BF-FORTS4\n" +
  "import { installFortQuests as bfInstallFortQuests } from '../../mods/forts/quests/fortQuestOffers.js';\n" +
  "export function createQuestBridge(",
  'quest bridge imports the fort quests');

edit('src/scenes/world.js', "        region: () => { const i = _questRegionIndex();",
  "        peerSites: () => _wodPeerSprung, peerHeldAgo: (s) => wodPeerHeldAgo(s), forgetPeer: (s) => wodForgetPeer(s), sprang: (s) => wodSprang(s), unsprang: (s) => wodUnsprang(s),\n      })).exteriorSim(performance.now(), foeDt);",
  "        peerSites: () => _wodPeerSprung, peerHeldAgo: (s) => wodPeerHeldAgo(s), forgetPeer: (s) => wodForgetPeer(s), sprang: (s) => wodSprang(s), unsprang: (s) => wodUnsprang(s),\n" +
  "        // BF-FORTS4: the fort quests' world\n" +
  "        region: () => { const i = _questRegionIndex(); return { name: maps.getRegionName(i) ?? '', index: i }; }, pixel: () => playerTravelPixel(), night: () => isNight(minuteNow()),\n" +
  "        questBridge: () => questBridge, entity: playerEntity, regionName: (i) => maps.getRegionName(i) ?? '',\n" +
  "        box: (text) => townTalk.showOverlay(new ActionTextBox(String(text).split('\\n'))),\n" +
  "        gold: { amount: () => goldAmount(playerEntity), take: (n) => deductGoldPieces(playerEntity, n) },\n" +
  "      })).exteriorSim(performance.now(), foeDt);",
  'world hands the fort quests what they ask');
edit('src/scenes/world.js', "exteriorFoes._bfFortPeople?.press(",
  "          else if (_enemyArm(RAY_DISTANCE, _rivalDist)) { /* the enemy was the nearest hit */ }",
  "          else if (exteriorFoes._bfFortPeople?.press(cam.pos, useFwd, _rivalDist, (t) => setMidScreenText(t))) { /* BF-FORTS4: a fort noble, a quest captive or a cage lever */ }\n" +
  "          else if (_enemyArm(RAY_DISTANCE, _rivalDist)) { /* the enemy was the nearest hit */ }",
  'the press reaches fort nobles and cage levers');

// ---------------------------------------------------------------- Bunnyfall combat feel (kit 46)
say('\nCombat feel (enemies fall, glancing blows, two-handed cleave):');
copyTree('src/combat/bunnyfall');

edit('src/systems/uiPrefs.js', 'bfDeathFall:',
  "  dodgeTap: true,   // BF-DODGE: double-tap a direction to dodge",
  "  dodgeTap: true,   // BF-DODGE: double-tap a direction to dodge\n" +
  "  bfDeathFall: true,   // BF-COMBAT1: a slain enemy tips over before its corpse shows (combat/bunnyfall/deathFall.js)\n" +
  "  bfGlance: true,   // BF-COMBAT1: Dodging and Agility turn some landed blows into glances (combat/bunnyfall/glance.js)\n" +
  "  bfCleave: true,   // BF-COMBAT1: a two-handed blow carries into the bodies beside (combat/bunnyfall/meleeCleave.js)",
  'combat feel settings');
edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfDeathFall'",
  "    'Tapping a direction twice quickly makes a short dodge. Off stops dodges.'));",
  "    'Tapping a direction twice quickly makes a short dodge. Off stops dodges.'));\n" +
  "  out.push(prefRow('bfDeathFall', 'Enemies fall when slain',   // BF-COMBAT1\n" +
  "    'A slain enemy tips over and lands before its body shows. Needs Combat feel on.'));\n" +
  "  out.push(prefRow('bfGlance', 'Glancing blows',\n" +
  "    'Dodging and Agility turn some blows that land on you into glances that do a quarter of the damage. Heavy armour stops it.'));\n" +
  "  out.push(prefRow('bfCleave', 'Two-handed cleave',\n" +
  "    'A two-handed weapon\\u2019s blow also hits up to two enemies beside your target for half the damage (claymore: three for 60%).'));",
  'combat feel rows in Controls');

// the glance, on every resolved blow at the player
edit('src/combat/formulas.js', "bfGlanceBlow",
  "import { MELEE_DISTANCE } from '../characters/enemy/enemyMotor.js';",
  "import { glanceBlow as bfGlanceBlow } from './bunnyfall/glance.js';   // BF-COMBAT1: Bunnyfall's glancing blows\n" +
  "import { MELEE_DISTANCE } from '../characters/enemy/enemyMotor.js';",
  'formulas import the glance');
edit('src/combat/formulas.js', "damage = bfGlanceBlow(",
  "  if (target?.isPlayer && !attacker.isPlayer) {",
  "  if (target?.isPlayer && !attacker.isPlayer && damage > 0) damage = bfGlanceBlow(attacker, target, damage, rolls, say);   // BF-COMBAT1: a foe's landed blow may glance\n" +
  "  if (target?.isPlayer && !attacker.isPlayer) {",
  'a foe\'s blow may glance');

// the death fall: the street's foes
edit('src/scenes/exteriorFoes.js', "bfStartDeathFall",
  "import { grantKindOf, grantElite } from '../net/grantLaw.js';",
  "import { startDeathFall as bfStartDeathFall, holdCorpse as bfHoldCorpse, deathFallBatches as bfDeathFallBatches } from '../combat/bunnyfall/deathFall.js';   // BF-COMBAT1\n" +
  "import { grantKindOf, grantElite } from '../net/grantLaw.js';",
  'street foes import the death fall');
edit('src/scenes/exteriorFoes.js', "f._fallUntil = bfStartDeathFall(",
  "      f._diedAt = _now();   // AUDIT WORLD6b-iii(c) C5",
  "      try { f._fallUntil = bfStartDeathFall(renderer, f.batch, striker?.ai?.feet ?? (fromPlayer ? playerFeet : null), { ground: (p) => (collider ? floorLanding(collider, [p[0], p[1] + 0.1, p[2]]) : null) }); } catch { f._fallUntil = 0; }   // BF-COMBAT1: the body falls before its corpse shows\n" +
  "      f._diedAt = _now();   // AUDIT WORLD6b-iii(c) C5",
  'a slain street foe falls');
edit('src/scenes/exteriorFoes.js', "bfHoldCorpse(c.batch",
  "    f.corpseMarker = c;   // the loot seam",
  "    bfHoldCorpse(c.batch, f._fallUntil);   // BF-COMBAT1: unseen until the body has landed\n" +
  "    f.corpseMarker = c;   // the loot seam",
  'street corpses wait for the fall');
edit('src/scenes/exteriorFoes.js', "...bfDeathFallBatches(renderer)",
  "    return [...out, ...corpseBatches.map((c) => c.batch), ...portals.batches()];",
  "    return [...out, ...corpseBatches.map((c) => c.batch), ...portals.batches(), ...bfDeathFallBatches(renderer)];   // BF-COMBAT1: the falling bodies",
  'street draws the falling bodies');

// the death fall and the cleave: the dungeon's foes
edit('src/scenes/dungeonContext.js', "bfStartDeathFall",
  "import { bowShotAim, bowShotExtra } from '../ui/bowBloomRing.js';",
  "import { startDeathFall as bfStartDeathFall, holdCorpse as bfHoldCorpse, deathFallBatches as bfDeathFallBatches } from '../combat/bunnyfall/deathFall.js';   // BF-COMBAT1\n" +
  "import { setCleaveDoor as bfSetCleaveDoor } from '../combat/bunnyfall/meleeCleave.js';\n" +
  "import { bowShotAim, bowShotExtra } from '../ui/bowBloomRing.js';",
  'dungeon imports the death fall and cleave');
edit('src/scenes/dungeonContext.js', "foe._fallUntil = bfStartDeathFall(",
  "      const _roomBody = roomLootOn() && roomCanonOfFoe(foe) != null;",
  "      try { foe._fallUntil = bfStartDeathFall(renderer, foe.batch, null, { ground: (p) => floorLanding(collider, [p[0], p[1] + 0.2, p[2]]) }); } catch { foe._fallUntil = 0; }   // BF-COMBAT1: the body falls before its corpse shows\n" +
  "      const _roomBody = roomLootOn() && roomCanonOfFoe(foe) != null;",
  'a slain dungeon foe falls');
edit('src/scenes/dungeonContext.js', "bfHoldCorpse(batch",
  "    f.corpseBatch = batch;   // SL2",
  "    bfHoldCorpse(batch, f._fallUntil); f._fallUntil = 0;   // BF-COMBAT1: unseen until the body has landed\n" +
  "    f.corpseBatch = batch;   // SL2",
  'dungeon corpses wait for the fall');
edit('src/scenes/dungeonContext.js', "_mobileBatches.push(...bfDeathFallBatches(renderer));",
  "    if (_mobileBatches.length || _dropBatches.length || _spellBatches.length) {",
  "    _mobileBatches.push(...bfDeathFallBatches(renderer));   // BF-COMBAT1: the falling bodies, with the foes\n" +
  "    if (_mobileBatches.length || _dropBatches.length || _spellBatches.length) {",
  'dungeon draws the falling bodies');
edit('src/scenes/dungeonContext.js', "_bfCleaveDoor",
  "  const foes = [];",
  "  const foes = [];\n" +
  "  const _bfCleaveDoor = { foes: () => foes, hurt: (f, n) => damageFoe(f, n, null, null, { kind: 'melee' }) };   // BF-COMBAT1: the cleave's door here",
  'dungeon cleave door');
edit('src/scenes/dungeonContext.js', "bfSetCleaveDoor(_bfCleaveDoor)",
  "    _mobileBatches.length = 0;",
  "    _mobileBatches.length = 0;\n    bfSetCleaveDoor(_bfCleaveDoor);   // BF-COMBAT1: the dungeon's foes take the cleave while it runs",
  'dungeon hands the cleave its foes');

// the cleave: the street's foes
edit('src/scenes/world.js', "bfSetCleaveDoor",
  "import { fortPlaces as bfFortPlaces } from '../world/forts/fortWorld.js';   // BF-FORTS2",
  "import { fortPlaces as bfFortPlaces } from '../world/forts/fortWorld.js';   // BF-FORTS2\n" +
  "import { setCleaveDoor as bfSetCleaveDoor } from '../combat/bunnyfall/meleeCleave.js';   // BF-COMBAT1",
  'world imports the cleave');
edit('src/scenes/world.js', "bfSetCleaveDoor(exteriorFoes._bfCleaveDoor",
  "      exteriorFoes.update(foeDt, _pf, cam.pos, _foeSenses());",
  "      exteriorFoes.update(foeDt, _pf, cam.pos, _foeSenses());\n" +
  "      bfSetCleaveDoor(exteriorFoes._bfCleaveDoor ??= { foes: () => exteriorFoes.foes, hurt: (f, n) => exteriorFoes.damageFoe(f, n, null, null, { kind: 'melee' }) });   // BF-COMBAT1: the street's foes take the cleave",
  'world hands the cleave its foes');

// ---------------------------------------------------------------- Bunnyfall weapon rework + Spell Shield gate (kit 47)
say('\nWeapon rework, armour pierce, shield block, Spell Shield gate:');
edit('src/systems/uiPrefs.js', 'bfMeleeRework:',
  "  bfCleave: true,   // BF-COMBAT1: a two-handed blow carries into the bodies beside (combat/bunnyfall/meleeCleave.js)",
  "  bfCleave: true,   // BF-COMBAT1: a two-handed blow carries into the bodies beside (combat/bunnyfall/meleeCleave.js)\n" +
  "  bfMeleeRework: true,   // BF-COMBAT2: each weapon's own blow and trait, shields and the staff block a share (combat/bunnyfall/meleeRework.js)\n" +
  "  bfShieldGate: true,   // BF-COMBAT2: a breaking last Spell Shield swallows the rest of the blow (combat/bunnyfall/shieldGate.js)",
  'weapon rework settings');
edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfMeleeRework'",
  "    'A two-handed weapon\\u2019s blow also hits up to two enemies beside your target for half the damage (claymore: three for 60%).'));",
  "    'A two-handed weapon\\u2019s blow also hits up to two enemies beside your target for half the damage (claymore: three for 60%).'));\n" +
  "  out.push(prefRow('bfMeleeRework', 'Bunnyfall weapon rework',   // BF-COMBAT2\n" +
  "    'Each weapon type hits its own way: daggers and bows harder, katanas cut deep on a fresh foe, sabers build up, axes finish, maces and flails break armour, shields and staffs block a share of each blow.'));\n" +
  "  out.push(prefRow('bfShieldGate', 'Spell Shield gate',\n" +
  "    'When your last Shield spell breaks, it swallows the rest of that blow (up to twice its strength). Then it rests for two rounds.'));",
  'weapon rework rows in Controls');

// the straight swords' steady roll needs the attacker at the weapon's own damage mods
edit('src/systems/entityMods.js', "export function weaponDamageMods(weapon, damage, attacker = ",
  "export function weaponDamageMods(weapon, damage) {\n  let d = damage;\n  for (const fn of _weaponMods.values()) d = fn(weapon, d);",
  "export function weaponDamageMods(weapon, damage, attacker = undefined) {   // BF-COMBAT2: the attacker too (Bunnyfall's steady roll asks) - untold it is undefined, the player's own (apotheosisLive.js), where null was nobody and lost the War portfolio its 15%\n  let d = damage;\n  for (const fn of _weaponMods.values()) d = fn(weapon, d, attacker);",
  'weapon damage mods know the attacker');
edit('src/combat/formulas.js', "weaponDamageMods(weapon, wMin + Math.floor(rolls() * (wMax + 1 - wMin)), attacker)",
  "  let damage = weaponDamageMods(weapon, wMin + Math.floor(rolls() * (wMax + 1 - wMin))) + damageMod;",
  "  let damage = weaponDamageMods(weapon, wMin + Math.floor(rolls() * (wMax + 1 - wMin)), attacker) + damageMod;",
  'classic formula hands the attacker over');
edit('src/combat/pcaao.js', "      attacker,   // BF-COMBAT2",
  "      range(weaponMinDamage(weapon.templateIndex), weaponMaxDamage(weapon.templateIndex), rolls),\n",
  "      range(weaponMinDamage(weapon.templateIndex), weaponMaxDamage(weapon.templateIndex), rolls),\n      attacker,   // BF-COMBAT2: the weapon damage mods know the attacker\n",
  'armour formula hands the attacker over');
edit('src/combat/pcaao.js', "bfArmorPierceShare",
  "import { modSetting, modSettingIfDeclared } from '../systems/modSettings.js';",
  "import { armorPierceShare as bfArmorPierceShare } from './bunnyfall/armorPierce.js';   // BF-COMBAT2\nimport { modSetting, modSettingIfDeclared } from '../systems/modSettings.js';",
  'armour formula imports the pierce');
edit('src/combat/pcaao.js', "bfArmorPierceShare(attacker, target, weapon)",
  "  const postArmor = damage;",
  "  if (weaponAttack && damage < preArmor) {   // BF-COMBAT2: maces and flails take part of what the armour kept back\n" +
  "    const p = bfArmorPierceShare(attacker, target, weapon);\n" +
  "    if (p > 0) damage = Math.round(damage + (preArmor - damage) * p);\n" +
  "  }\n" +
  "  const postArmor = damage;",
  'armour formula reads the pierce');

edit('src/characters/playerEntity.js', "bfShieldGateTakes",
  "import { pvpLevitateBarred } from '../systems/wild/pvpRules.js';",
  "import { shieldGateTakes as bfShieldGateTakes, shieldGateLeft as bfShieldGateLeft } from '../combat/bunnyfall/shieldGate.js';   // BF-COMBAT2\n" +
  "import { pvpLevitateBarred } from '../systems/wild/pvpRules.js';",
  'shield pool imports the gate');
edit('src/characters/playerEntity.js', "bfShieldGateTakes(entity, _left)",
  "      return k === 1 ? overflow : Math.round(overflow * k);   // only the excess gets through",
  "      const _left = k === 1 ? overflow : Math.round(overflow * k);   // only the excess gets through\n" +
  "      // BF-COMBAT2: Bunnyfall's Spell Shield gate - the LAST Spell Shield breaking swallows the rest, up to twice its start\n" +
  "      if (a.kind === 'shield' && _left > 0 && !(entity.activeEffects ?? []).some((b) => b !== a && b.kind === 'shield' && !b.ended && b.shieldRemaining > 0)) {\n" +
  "        const start = Number(a.startingShield) * k;\n" +
  "        if (start > 0 && bfShieldGateTakes(entity, _left)) return bfShieldGateLeft(_left, start);\n" +
  "      }\n" +
  "      return _left;",
  'a breaking last Spell Shield meets the gate');

edit('src/scenes/shared.js', "combat/bunnyfall/meleeRework.js",
  "import { installFortPeopleIfOn } from '../mods/forts/people/fortInstall.js';   // BF-FORTS3",
  "import { installFortPeopleIfOn } from '../mods/forts/people/fortInstall.js';   // BF-FORTS3\n" +
  "import '../combat/bunnyfall/meleeRework.js';   // BF-COMBAT2: Bunnyfall's weapon rework registers its blow mods as it loads\n" +
  "import '../combat/bunnyfall/meleeCleave.js';   // BF-COMBAT1: and the cleave its strike listener",
  'boot loads the weapon rework');
edit('src/scenes/world.js', "bfSetShieldGateClock",
  "import { setCleaveDoor as bfSetCleaveDoor } from '../combat/bunnyfall/meleeCleave.js';   // BF-COMBAT1",
  "import { setCleaveDoor as bfSetCleaveDoor } from '../combat/bunnyfall/meleeCleave.js';   // BF-COMBAT1\n" +
  "import { setShieldGateClock as bfSetShieldGateClock } from '../combat/bunnyfall/shieldGate.js';   // BF-COMBAT2",
  'world imports the gate clock');
edit('src/scenes/world.js', "bfSetShieldGateClock(() => worldMinutes())",
  "      bfSetCleaveDoor(exteriorFoes._bfCleaveDoor ??=",
  "      bfSetShieldGateClock(() => worldMinutes());   // BF-COMBAT2: the Spell Shield gate rests on the game clock\n" +
  "      bfSetCleaveDoor(exteriorFoes._bfCleaveDoor ??=",
  'world gives the gate its clock');

// ---------------------------------------------------------------- Dungeon Systems heavy gear: the Grappling Hook (kit 48)
say('\nGrappling Hook (Dungeon Systems heavy gear):');
copyTree('src/combat/bunnyfall/heavyGear');
copyTree('public/art/bunnyfall-grapple');
copyTree('public/art/bunnyfall-ballista');

edit('src/systems/uiPrefs.js', 'bfGrapple:',
  "  bfShieldGate: true,   // BF-COMBAT2: a breaking last Spell Shield swallows the rest of the blow (combat/bunnyfall/shieldGate.js)",
  "  bfShieldGate: true,   // BF-COMBAT2: a breaking last Spell Shield swallows the rest of the blow (combat/bunnyfall/shieldGate.js)\n" +
  "  bfGrapple: true,   // BF-GEAR1: the Grappling Hook's key throws it (combat/bunnyfall/heavyGear/grapple.js)",
  'grappling hook setting');
edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfGrapple'",
  "    'When your last Shield spell breaks, it swallows the rest of that blow (up to twice its strength). Then it rests for two rounds.'));",
  "    'When your last Shield spell breaks, it swallows the rest of that blow (up to twice its strength). Then it rests for two rounds.'));\n" +
  "  out.push(prefRow('bfGrapple', 'Grappling Hook',   // BF-GEAR1\n" +
  "    'With a Grappling Hook in your pack (general stores and pawn shops sell them), its key throws it at a wall, ledge or the ground within 32 m and pulls you there. Jump lets go.'));",
  'grappling hook row in Controls');

// Kit 114 (DFF 0.8.10): upstream appended Multi-Hotbar and Camera Orbit actions after 'TacticalPause', 'InspectTarget' in
// both action lists; they are moved in front of that line (order carries no meaning: bindings are kept by name), so the
// kit's key edits below keep their anchors on 0.8.9 and 0.8.10 alike.
{
  const IA = 'src/systems/inputActions.js';
  const was = read(IA);
  const now = was
    .replace("  'TacticalPause', 'InspectTarget',\n  // MULTI-HB: switch active hotbar, cycle pages, and optional held modifier for secondary bar\n  'HotbarFlip', 'HotbarPrev', 'HotbarNext', 'HotbarModifier',\n  // CAMERA-ORBIT: hold to orbit camera around 3D hero in third person\n  'CameraOrbit',\n",
      "  // MULTI-HB: switch active hotbar, cycle pages, and optional held modifier for secondary bar\n  'HotbarFlip', 'HotbarPrev', 'HotbarNext', 'HotbarModifier',\n  // CAMERA-ORBIT: hold to orbit camera around 3D hero in third person\n  'CameraOrbit',\n  'TacticalPause', 'InspectTarget',\n")
    .replace("  'TacticalPause', 'InspectTarget',\n  'HotbarFlip', 'HotbarPrev', 'HotbarNext', 'HotbarModifier', 'CameraOrbit']);",
      "  'HotbarFlip', 'HotbarPrev', 'HotbarNext', 'HotbarModifier', 'CameraOrbit',   // KIT114: 0.8.10's, in front\n  'TacticalPause', 'InspectTarget']);");
  if (now !== was) { write(IA, now); changed++; say('  ok 0.8.10 action lists put in the kit\'s order'); }
}

// the key
edit('src/systems/inputActions.js', "  'TacticalPause', 'InspectTarget',\n  'GrapplingHook',",
  "  'TacticalPause', 'InspectTarget',\n]);",
  "  'TacticalPause', 'InspectTarget',\n  'GrapplingHook',   // BF-GEAR1: Dungeon Systems' Grappling Hook (Bunnyfall kit)\n]);",
  'the hook has an action');
edit('src/systems/inputActions.js', "'InspectTarget', 'GrapplingHook'",
  "  'TacticalPause', 'InspectTarget']);",
  "  'TacticalPause', 'InspectTarget', 'GrapplingHook']);",
  'the hook\'s action is the port\'s own');
edit('src/systems/inputActions.js', "['GrapplingHook', 'Throw the grappling hook']",
  "    ['WeaponTechnique', 'Weapon technique (hold to aim)'],   // TECH1",
  "    ['WeaponTechnique', 'Weapon technique (hold to aim)'],   // TECH1\n    ['GrapplingHook', 'Throw the grappling hook'],   // BF-GEAR1",
  'the hook\'s key shows in Controls');
edit('src/ui/touch/touchButtons.js', "{ id: 'GrapplingHook'",
  "  { id: 'SignatureTechnique', label: 'Martial technique (hold to aim)', glyph: 'Path', kind: 'hold', w: 60 },",
  "  { id: 'SignatureTechnique', label: 'Martial technique (hold to aim)', glyph: 'Path', kind: 'hold', w: 60 },\n" +
  "  // BF-GEAR1 (Bunnyfall kit): Dungeon Systems' Grappling Hook - a tap throws it\n" +
  "  { id: 'GrapplingHook', label: 'Throw the grappling hook', glyph: 'Hook', kind: 'tap', w: 60 },",
  'the hook can be a touch button');

// the rig starts the throw, the motor flies and pulls
edit('src/combat/weapon/weaponRig.js', "bfStepGrappleRig",
  "import { PlayerWeapon, WEAPON_REACH, setWeaponPoseProbe, weaponPoseOf, USING_RIGHT_HAND_TEXT, handDesc } from '../playerWeapon.js';",
  "import { stepGrappleRig as bfStepGrappleRig, cancelGrapple as bfCancelGrapple } from '../bunnyfall/heavyGear/grapple.js';   // BF-GEAR1\n" +
  "import { PlayerWeapon, WEAPON_REACH, setWeaponPoseProbe, weaponPoseOf, USING_RIGHT_HAND_TEXT, handDesc } from '../playerWeapon.js';",
  'rig imports the hook');
edit('src/combat/weapon/weaponRig.js', "bfStepGrappleRig({",
  "      const armLoosing = armCannotDraw();\n",
  "      const armLoosing = armCannotDraw();\n" +
  "      // BF-GEAR1 (Bunnyfall kit): the Grappling Hook's key - a throw starts when the hands are free\n" +
  "      try { bfStepGrappleRig({ dt, entity, paralyzed, down: !!actionDown?.('GrapplingHook'), say,\n" +
  "        ready: !armLoosing && !fpsSpellCasting.isPlayingAnim && !climbing && !actTool() && playerWeapon.machine.state === 'Idle' && (entity?.equipCountdown ?? 0) <= 0 }); } catch (e) { console.warn('[grapple]', e); }\n",
  'rig steps the hook');
edit('src/combat/weapon/weaponRig.js', "_handheldWasOn = false; bfCancelGrapple();",
  "    dispose() { handheld.dispose(); _handheldWasOn = false; },",
  "    dispose() { handheld.dispose(); _handheldWasOn = false; bfCancelGrapple(); },",
  'a gone rig drops the hook');
edit('src/player/motor.js', "bfGrappleStep",
  "import { ClimbingState, climbingSpeed, CONTINUE_CLIMBING_SKILL_CHECK_FREQUENCY, START_CLIMB_HORIZONTAL_TOLERANCE } from './climbing.js';",
  "import { grappleStep as bfGrappleStep } from '../combat/bunnyfall/heavyGear/grapple.js';   // BF-GEAR1\n" +
  "import { ClimbingState, climbingSpeed, CONTINUE_CLIMBING_SKILL_CHECK_FREQUENCY, START_CLIMB_HORIZONTAL_TOLERANCE } from './climbing.js';",
  'motor imports the hook');
edit('src/player/motor.js', "if (bfGrappleStep(this, dt, input, yaw, pitch)) return;",
  "    if (this._parkourStep(dt, input, yaw)) return;\n",
  "    if (bfGrappleStep(this, dt, input, yaw, pitch)) return;   // BF-GEAR1: the hook's flight and pull own the body while they run\n" +
  "    if (this._parkourStep(dt, input, yaw)) return;\n",
  'motor runs the hook');

// the item: boot, shelves, not worn
edit('src/scenes/shared.js', "bfInstallHeavyGear",
  "import { installFortPeopleIfOn } from '../mods/forts/people/fortInstall.js';   // BF-FORTS3",
  "import { installFortPeopleIfOn } from '../mods/forts/people/fortInstall.js';   // BF-FORTS3\n" +
  "import { installHeavyGear as bfInstallHeavyGear } from '../combat/bunnyfall/heavyGear/heavyGear.js';   // BF-GEAR1",
  'boot imports the heavy gear');
edit('src/scenes/shared.js', "  bfInstallHeavyGear();",
  "  installFortPeopleIfOn();",
  "  bfInstallHeavyGear();   // BF-GEAR1: the Grappling Hook's template, icon, shelves and dungeon piles\n  installFortPeopleIfOn();",
  'boot installs the heavy gear');
edit('src/systems/shopStock.js', "bfHeavyGearShelfStock",
  "import { dice100 } from '../combat/formulas.js';",
  "import { heavyGearShelfStock as bfHeavyGearShelfStock } from '../combat/bunnyfall/heavyGear/heavyGear.js';   // BF-GEAR1\n" +
  "import { dice100 } from '../combat/formulas.js';",
  'shops import the heavy gear');
edit('src/systems/shopStock.js', "bfHeavyGearShelfStock(",
  "    ensureEndlessLockpicks(items);\n",
  "    ensureEndlessLockpicks(items);\n" +
  "  // BF-GEAR1 (Bunnyfall kit): a Grappling Hook on a general store's or pawn shop's counter (quality 5 and up)\n" +
  "  try { for (const it of bfHeavyGearShelfStock(buildingType === BUILDING_TYPES.WeaponSmith ? 'WeaponSmith' : buildingType === BUILDING_TYPES.GeneralStore ? 'GeneralStore' : buildingType === BUILDING_TYPES.PawnShop ? 'PawnShop' : null, shelfIndex, quality, rolls)) items.push(it); } catch { /* a shelf is not the hook's problem */ }\n",
  'shops stock the hook');
edit('src/characters/equipTable.js', "templateIndex === 5865",
  "  const getEquipSlot = (item) => {\n",
  "  const getEquipSlot = (item) => {\n    if (item?.templateIndex === 5865) return EQUIP_SLOTS.None;   // BF-GEAR1: the Grappling Hook is thrown from the pack, never held\n",
  'the hook is never worn');

// ---------------------------------------------------------------- Dungeon Systems heavy gear: the Royal Ballista (kit 49)
say('\nRoyal Ballista (Dungeon Systems heavy gear):');
copyTree('src/combat/bunnyfall/heavyGear');

edit('src/characters/weapons.js', "if (weapon === 5864) return 7;",
  "  if (weapon === THUNDERLOCK_TEMPLATE) return THUNDERLOCK_SPAN.min;",
  "  if (weapon === 5864) return 7;   // BF-GEAR2: the Royal Ballista, 5-19 x1.4 (Dungeon Systems)\n  if (weapon === THUNDERLOCK_TEMPLATE) return THUNDERLOCK_SPAN.min;",
  'ballista least damage');
edit('src/characters/weapons.js', "if (weapon === 5864) return 27;",
  "  if (weapon === THUNDERLOCK_TEMPLATE) return THUNDERLOCK_SPAN.max;",
  "  if (weapon === 5864) return 27;   // BF-GEAR2: the Royal Ballista\n  if (weapon === THUNDERLOCK_TEMPLATE) return THUNDERLOCK_SPAN.max;",
  'ballista most damage');
edit('src/characters/weapons.js', "if (templateIndex === 5864) return SKILLS.Archery;",
  "  if (templateIndex === THUNDERLOCK_TEMPLATE) return SKILLS.Archery;",
  "  if (templateIndex === 5864) return SKILLS.Archery;   // BF-GEAR2: the Royal Ballista is a bow\n  if (templateIndex === THUNDERLOCK_TEMPLATE) return SKILLS.Archery;",
  'ballista is scored on Archery');
edit('src/characters/equipTable.js', "item.templateIndex === 5864) return ITEM_HANDS.Both;",
  "  if (group === ITEM_GROUPS.Weapons && item.templateIndex === THUNDERLOCK_TEMPLATE) return ITEM_HANDS.Both;",
  "  if (group === ITEM_GROUPS.Weapons && item.templateIndex === 5864) return ITEM_HANDS.Both;   // BF-GEAR2: the Royal Ballista takes both hands\n" +
  "  if (group === ITEM_GROUPS.Weapons && item.templateIndex === THUNDERLOCK_TEMPLATE) return ITEM_HANDS.Both;",
  'ballista takes both hands');
edit('src/combat/fpsWeapon.js', "if (item.templateIndex === 5864) return T.Bow;",
  "  if (item.templateIndex === THUNDERLOCK_TEMPLATE) {",
  "  if (item.templateIndex === 5864) return T.Bow;   // BF-GEAR2: the Royal Ballista runs the bow's machine\n  if (item.templateIndex === THUNDERLOCK_TEMPLATE) {",
  'ballista is a bow to the sprite');
edit('src/systems/equip.js', "item?.templateIndex === 5864) return 6000;",
  "export function equipDelayFor(item) {\n",
  "export function equipDelayFor(item) {\n  if (item?.templateIndex === 5864) return 6000;   // BF-GEAR2: the Royal Ballista takes six seconds to ready\n",
  'ballista is slow to ready');
edit('src/combat/playerWeapon.js', "* (this.weapon?.templateIndex === 5864 ? 3 : 1)",
  "        ? bowReloadSeconds(this.liveSpeed, this.animCtx?.() ?? null)",
  "        ? bowReloadSeconds(this.liveSpeed, this.animCtx?.() ?? null) * (this.weapon?.templateIndex === 5864 ? 3 : 1)   // BF-GEAR2: the Royal Ballista winds three times as long",
  'ballista winds slowly');

// the rig: the art, the feet
edit('src/combat/weapon/weaponRig.js', "bfLoadBallistaArt",
  "import { stepGrappleRig as bfStepGrappleRig, cancelGrapple as bfCancelGrapple } from '../bunnyfall/heavyGear/grapple.js';   // BF-GEAR1",
  "import { stepGrappleRig as bfStepGrappleRig, cancelGrapple as bfCancelGrapple } from '../bunnyfall/heavyGear/grapple.js';   // BF-GEAR1\n" +
  "import { loadBallistaArt as bfLoadBallistaArt, stepBallistaRig as bfStepBallistaRig } from '../bunnyfall/heavyGear/ballistaRig.js';   // BF-GEAR2",
  'rig imports the ballista');
edit('src/combat/weapon/weaponRig.js', "item?.templateIndex === 5864) {",
  "    const thunderlock = isGunType(type);   // PISTOLET: either gun\n",
  "    if (item?.templateIndex === 5864) {   // BF-GEAR2: the Royal Ballista's own strip\n" +
  "      if (!cache.has('bf-ballista')) {\n" +
  "        cache.set('bf-ballista', null);\n" +
  "        bfLoadBallistaArt(renderer).then((art) => cache.set('bf-ballista', art)).catch((e) => console.warn('[weaponRig] ballista art failed', e));\n" +
  "      }\n" +
  "      return cache.get('bf-ballista');\n" +
  "    }\n" +
  "    const thunderlock = isGunType(type);   // PISTOLET: either gun\n",
  'rig draws the ballista');
edit('src/combat/weapon/weaponRig.js', "bfStepBallistaRig({",
  "      try { bfStepGrappleRig({",
  "      try { bfStepBallistaRig({ weapon: playerWeapon.weapon, sheathed: playerWeapon.sheathed, paralyzed }); } catch { /* the feet are not the frame's problem */ }   // BF-GEAR2\n" +
  "      try { bfStepGrappleRig({",
  'rig steps the ballista');

edit('src/combat/weapon/weaponRig.js', "bfStepHeavyGearView",
  "import { loadBallistaArt as bfLoadBallistaArt, stepBallistaRig as bfStepBallistaRig } from '../bunnyfall/heavyGear/ballistaRig.js';   // BF-GEAR2",
  "import { loadBallistaArt as bfLoadBallistaArt, stepBallistaRig as bfStepBallistaRig } from '../bunnyfall/heavyGear/ballistaRig.js';   // BF-GEAR2\n" +
  "import { stepHeavyGearView as bfStepHeavyGearView, hideHeavyGearOverlay as bfHideHeavyGearOverlay } from '../bunnyfall/heavyGear/heavyGearOverlay.js';",
  'rig imports the heavy gear overlay');
edit('src/combat/weapon/weaponRig.js', "bfStepHeavyGearView({",
  "      try { bfStepGrappleRig({",
  "      try { bfStepHeavyGearView({ canvas, renderer, camera, collider, weapon: playerWeapon.weapon, aiming: canAttack && !playerWeapon.sheathed && !paralyzed }); } catch { /* a drawing is not the frame's problem */ }   // BF-GEAR2: the bolt's arc, the hook's rope\n" +
  "      try { bfStepGrappleRig({",
  'rig draws the arc and the rope');
edit('src/combat/weapon/weaponRig.js', "bfHideHeavyGearOverlay();",
  "    dispose() { handheld.dispose(); _handheldWasOn = false; bfCancelGrapple(); },",
  "    dispose() { handheld.dispose(); _handheldWasOn = false; bfCancelGrapple(); try { bfHideHeavyGearOverlay(); } catch { /* gone */ } },",
  'a gone rig hides the overlay');

// the bolt in the street's lane
edit('src/combat/arrowFlight.js', "bfBoltMeta",
  "import { MISSILE_SPEED, ARROW_FLIGHT_SPEED, MISSILE_COLLIDER_RADIUS, MISSILE_LIFESPAN_S, playerShotOrigin, missileHitsCapsule",
  "import { boltMeta as bfBoltMeta, bendBolt as bfBendBolt, ballistaBurst as bfBallistaBurst } from './bunnyfall/heavyGear/ballistaFlight.js';   // BF-GEAR2\n" +
  "import { MISSILE_SPEED, ARROW_FLIGHT_SPEED, MISSILE_COLLIDER_RADIUS, MISSILE_LIFESPAN_S, playerShotOrigin, missileHitsCapsule",
  'street lane imports the bolt');
edit('src/combat/arrowFlight.js', "...meta, ...(meta.technique?.linearRadius ? null : bfBoltMeta(",
  "orb, orbFlat: null, ...meta });",
  "orb, orbFlat: null, ...meta, ...(meta.technique?.linearRadius ? null : bfBoltMeta(meta.weapon, dir, !!meta.peerBolt)) });   // BF-GEAR2: a ballista's bolt arcs",
  'street lane arcs the bolt');
edit('src/combat/arrowFlight.js', "      bfBendBolt(m, dt);",
  "      if (m.age > MISSILE_LIFESPAN_S) { m.dead = true; continue; }\n",
  "      if (m.age > MISSILE_LIFESPAN_S) { m.dead = true; continue; }\n      bfBendBolt(m, dt);   // BF-GEAR2: a ballista's bolt falls as it flies\n",
  'street lane bends the bolt');
edit('src/combat/arrowFlight.js', "bfBallistaBurst(m, {",
  "    if (!live && this.arrows.length) {",
  "    // BF-GEAR2: a ballista's bolt bursts where it ended, striking up to three more bodies near it\n" +
  "    for (const m of this.arrows) if (m.dead && m.arc && !m.burst) { try { bfBallistaBurst(m, { targets: foeTargets ?? [], hit: onPlayerArrowHitFoe, effects: this._effects, collider: c }); } catch (e) { console.warn('[ballista]', e); } }\n" +
  "    if (!live && this.arrows.length) {",
  'street lane bursts the bolt');

// the bolt in the dungeon's lane
edit('src/scenes/dungeonContext.js', "bfDungeonBoltMeta",
  "import { createHitEffects, bloodCentre } from './hitEffects.js';",
  "import { boltMeta as bfDungeonBoltMeta, bendBolt as bfDungeonBendBolt, ballistaBurst as bfDungeonBallistaBurst } from '../combat/bunnyfall/heavyGear/ballistaFlight.js';   // BF-GEAR2\n" +
  "import { createHitEffects, bloodCentre } from './hitEffects.js';",
  'dungeon lane imports the bolt');
edit('src/scenes/dungeonContext.js', "...(fromPlayer && !extra?.technique?.linearRadius ? bfDungeonBoltMeta(",
  "draw: null, ...(extra ?? {}) });",
  "draw: null, ...(extra ?? {}), ...(fromPlayer && !extra?.technique?.linearRadius ? bfDungeonBoltMeta(weapon, dir) : null) });   // BF-GEAR2: a ballista's bolt arcs",
  'dungeon lane arcs the bolt');
edit('src/scenes/dungeonContext.js', "      bfDungeonBendBolt(m, dt);",
  "      if (m.age > MISSILE_LIFESPAN_S) { retireMissile(m); continue; }\n",
  "      if (m.age > MISSILE_LIFESPAN_S) { retireMissile(m); continue; }\n      bfDungeonBendBolt(m, dt);   // BF-GEAR2: a ballista's bolt falls as it flies\n",
  'dungeon lane bends the bolt');
edit('src/scenes/dungeonContext.js', "bfDungeonBallistaBurst(m, {",
  "  function retireMissile(m) {\n",
  "  function retireMissile(m) {\n" +
  "    // BF-GEAR2: a ballista's bolt bursts where it ended, striking up to three more of the dungeon's foes near it\n" +
  "    if (m.arc && !m.burst) {\n" +
  "      try {\n" +
  "        bfDungeonBallistaBurst(m, {\n" +
  "          targets: foes.filter((f) => f.companion == null),\n" +
  "          hit: (bolt, f) => playerArrowHitFoe(bolt, f, {\n" +
  "            playerEntity, playerWeapon, playerFeet: lastPlayerFeet, audio, hitEffects, say: (l) => hudText.add(l),\n" +
  "            dealDamage: (t, d) => damageFoe(t, d, lastPlayerFeet, bolt.dir, { kind: 'arrow', weapon: bolt.weapon ?? null }),\n" +
  "            onInflictPoison: (att, tgt, pt) => poisonFoe(f, pt),\n" +
  "            onAttackFromPlayer: (t, landed) => attackFromPlayer(t, lastPlayerFeet, 'arrow', landed),\n" +
  "          }),\n" +
  "          effects: hitEffects, collider,\n" +
  "        });\n" +
  "      } catch (e) { console.warn('[ballista]', e); }\n" +
  "    }\n",
  'dungeon lane bursts the bolt');

// ---------------------------------------------------------------- Bunnyfall weapon abilities, part 1 (kit 50)
say('\nBunnyfall weapon abilities (86, on the technique runner):');
copyTree('src/combat/bunnyfall/abilities');

edit('src/systems/uiPrefs.js', 'bfAbilities:',
  "  bfGrapple: true,   // BF-GEAR1: the Grappling Hook's key throws it (combat/bunnyfall/heavyGear/grapple.js)",
  "  bfGrapple: true,   // BF-GEAR1: the Grappling Hook's key throws it (combat/bunnyfall/heavyGear/grapple.js)\n" +
  "  bfAbilities: true,   // BF-ABIL1: Bunnyfall's weapon abilities on the Ability 1-4 keys (combat/bunnyfall/abilities/)",
  'abilities setting');
edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfAbilities'",
  "  out.push(prefRow('bfGrapple', 'Grappling Hook',   // BF-GEAR1\n",
  "  out.push(prefRow('bfAbilities', 'Bunnyfall weapon abilities',   // BF-ABIL1\n" +
  "    'Each weapon type has four abilities, learned at weapon skill 25, 50, 75 and 100. The Ability 1-4 keys (A1-A4 on Android) use them for the weapon in hand.'));\n" +
  "  out.push(prefRow('bfGrapple', 'Grappling Hook',   // BF-GEAR1\n",
  'abilities row in Controls');

// the four keys
edit('src/systems/inputActions.js', "  'Ability1', 'Ability2', 'Ability3', 'Ability4',   // BF-ABIL1",
  "  'GrapplingHook',   // BF-GEAR1: Dungeon Systems' Grappling Hook (Bunnyfall kit)\n]);",
  "  'GrapplingHook',   // BF-GEAR1: Dungeon Systems' Grappling Hook (Bunnyfall kit)\n  'Ability1', 'Ability2', 'Ability3', 'Ability4',   // BF-ABIL1: Bunnyfall's weapon abilities, by rank\n]);",
  'four ability actions');
edit('src/systems/inputActions.js', "'GrapplingHook', 'Ability1', 'Ability2', 'Ability3', 'Ability4'",
  "  'TacticalPause', 'InspectTarget', 'GrapplingHook']);",
  "  'TacticalPause', 'InspectTarget', 'GrapplingHook', 'Ability1', 'Ability2', 'Ability3', 'Ability4']);",
  'ability actions are the port\'s own');
edit('src/systems/inputActions.js', "['Ability1', 'Ability 1 (rank 25)']",
  "    ['GrapplingHook', 'Throw the grappling hook'],   // BF-GEAR1",
  "    ['GrapplingHook', 'Throw the grappling hook'],   // BF-GEAR1\n" +
  "    ['Ability1', 'Ability 1 (rank 25)'], ['Ability2', 'Ability 2 (rank 50)'], ['Ability3', 'Ability 3 (rank 75)'], ['Ability4', 'Ability 4 (rank 100)'],   // BF-ABIL1",
  'ability keys show in Controls');
edit('src/ui/touch/touchButtons.js', "{ id: 'Ability1'",
  "  { id: 'GrapplingHook', label: 'Throw the grappling hook', glyph: 'Hook', kind: 'tap', w: 60 },",
  "  { id: 'GrapplingHook', label: 'Throw the grappling hook', glyph: 'Hook', kind: 'tap', w: 60 },\n" +
  "  // BF-ABIL1: Bunnyfall's weapon abilities - held while an aiming one aims, as the technique key is\n" +
  "  { id: 'Ability1', label: 'Ability 1 (rank 25)', glyph: 'A1', kind: 'hold', w: 52 },\n" +
  "  { id: 'Ability2', label: 'Ability 2 (rank 50)', glyph: 'A2', kind: 'hold', w: 52 },\n" +
  "  { id: 'Ability3', label: 'Ability 3 (rank 75)', glyph: 'A3', kind: 'hold', w: 52 },\n" +
  "  { id: 'Ability4', label: 'Ability 4 (rank 100)', glyph: 'A4', kind: 'hold', w: 52 },",
  'ability touch buttons');

// the roster knows them; the runner takes four more keys
edit('src/combat/technique/techniqueRoster.js', "BF_ABILITY_TECHNIQUES",
  "import { weaponSkillUsed } from '../../characters/weapons.js';",
  "import { BF_ABILITY_TECHNIQUES } from '../bunnyfall/abilities/bfAbilityTechniques.js';   // BF-ABIL1: data only, a leaf\n" +
  "import { weaponSkillUsed } from '../../characters/weapons.js';",
  'roster imports the abilities');
edit('src/combat/technique/techniqueRoster.js', "Object.hasOwn(BF_ABILITY_TECHNIQUES, id)",
  "export const techniqueById = (id) => (typeof id === 'string' && Object.hasOwn(TECHNIQUES, id) ? TECHNIQUES[id] : null);",
  "export const techniqueById = (id) => (typeof id === 'string' && Object.hasOwn(TECHNIQUES, id) ? TECHNIQUES[id]\n" +
  "  : typeof id === 'string' && Object.hasOwn(BF_ABILITY_TECHNIQUES, id) ? BF_ABILITY_TECHNIQUES[id] : null);   // BF-ABIL1: and Bunnyfall's abilities (never rolled: TECHNIQUE_IDS is the roster's alone)",
  'roster finds the abilities');
edit('src/combat/techniques.js', "bfAbilityHand",
  "import { techniqueLineOf, lootRarityOn, rarityKnown } from '../systems/loot/lootRarity.js';",
  "import { techniqueLineOf, lootRarityOn, rarityKnown } from '../systems/loot/lootRarity.js';\n" +
  "import { BF_ABILITY_IDS } from './bunnyfall/abilities/bfAbilityTechniques.js';   // BF-ABIL1\n" +
  "import { bfAbilityHand, bfAbilityRefusalText } from './bunnyfall/abilities/bfAbilities.js';",
  'runner imports the abilities');
edit('src/combat/techniques.js', "...BF_ABILITY_IDS]);",
  "const TECH_IDS = Object.freeze([...Object.keys(TECHNIQUES), ...SIGNATURE_PATHS.map((p) => `sig:${p}`)]);",
  "const TECH_IDS = Object.freeze([...Object.keys(TECHNIQUES), ...SIGNATURE_PATHS.map((p) => `sig:${p}`), ...BF_ABILITY_IDS]);   // BF-ABIL1: each ability its own cooldown",
  'each ability has a cooldown slot');
edit('src/combat/techniques.js', "const _bfPrev = ",
  "let _s = fresh();\n",
  "let _s = fresh();\n/** BF-ABIL1: the four ability keys' last frame. */\nconst _bfPrev = [false, false, false, false];\nconst BF_NONE = Object.freeze([false, false, false, false]);\n",
  'runner remembers the ability keys');
edit('src/combat/techniques.js', "key >= 3 ? bfAbilityHand(key - 2, entity, pw)",
  "  key === 2 ? signatureInHand(entity, pw, techniqueItem(entity, pw)) : techniqueInHand(entity, pw);",
  "  key >= 3 ? bfAbilityHand(key - 2, entity, pw)   // BF-ABIL1: keys 3-6 are Ability 1-4\n" +
  "  : key === 2 ? signatureInHand(entity, pw, techniqueItem(entity, pw)) : techniqueInHand(entity, pw);",
  'keys 3-6 are the abilities');
edit('src/combat/techniques.js', "bfAbilityRefusalText(key - 2",
  "  if (!hand && key === 2) return noSignatureText();",
  "  if (!hand && key >= 3) return bfAbilityRefusalText(key - 2, ctx.entity, pw);   // BF-ABIL1: not learned, or none for this weapon\n" +
  "  if (!hand && key === 2) return noSignatureText();",
  'an ability key says why not');
edit('src/combat/techniques.js', "const bfHeld = ctx.bfHeld",
  "  _s.prev = held;\n  _s.prev2 = held2;\n",
  "  _s.prev = held;\n  _s.prev2 = held2;\n" +
  "  // BF-ABIL1: the four ability keys - the first newly pressed one is the press\n" +
  "  const bfHeld = ctx.bfHeld ?? BF_NONE;\n" +
  "  let bfPressed = 0;\n" +
  "  const bfReleased = [false, false, false, false];\n" +
  "  for (let i = 0; i < 4; i++) {\n" +
  "    const h = !!bfHeld[i];\n" +
  "    if (h && !_bfPrev[i] && !bfPressed) bfPressed = 3 + i;\n" +
  "    if (!h && _bfPrev[i]) bfReleased[i] = true;\n" +
  "    _bfPrev[i] = h;\n" +
  "  }\n",
  'runner reads the ability keys');
edit('src/combat/techniques.js', "a.key >= 3 ? bfReleased[a.key - 3]",
  "    if (!(a.key === 2 ? released2 : released)) return;",
  "    if (!(a.key >= 3 ? bfReleased[a.key - 3] : a.key === 2 ? released2 : released)) return;   // BF-ABIL1",
  'an aimed ability goes on its release');
edit('src/combat/techniques.js', "!pressed2 && !bfPressed",
  "  if (!pressed && !pressed2) return;\n  const key = pressed ? 1 : 2;",
  "  if (!pressed && !pressed2 && !bfPressed) return;\n  const key = pressed ? 1 : pressed2 ? 2 : bfPressed;   // BF-ABIL1",
  'an ability key presses');
edit('src/combat/weapon/weaponRig.js', "tc.bfHeld =",
  "      tc.held = !!actionDown?.(TECHNIQUE_ACTION);\n",
  "      tc.held = !!actionDown?.(TECHNIQUE_ACTION);\n" +
  "      tc.bfHeld = BF_ABILITY_ACTIONS.map((a) => !!actionDown?.(a) || touchHeld(a));   // BF-ABIL1: Ability 1-4\n" +
  "      bindBfAbilitySay(say);\n",
  'rig hands the runner the ability keys');
edit('src/combat/weapon/weaponRig.js', "BF_ABILITY_ACTIONS, bindBfAbilitySay",
  "import { stepGrappleRig as bfStepGrappleRig, cancelGrapple as bfCancelGrapple } from '../bunnyfall/heavyGear/grapple.js';   // BF-GEAR1",
  "import { stepGrappleRig as bfStepGrappleRig, cancelGrapple as bfCancelGrapple } from '../bunnyfall/heavyGear/grapple.js';   // BF-GEAR1\n" +
  "import { BF_ABILITY_ACTIONS, bindBfAbilitySay } from '../bunnyfall/abilities/bfAbilities.js';   // BF-ABIL1",
  'rig imports the ability keys');

// ---------------------------------------------------------------- Bunnyfall weapon abilities, part 2: combo beats (kit 51)
say('\nBunnyfall ability combos (each beat its own strike):');
copyTree('src/combat/bunnyfall/abilities');
edit('src/combat/techniques.js', "bfBeatBlow, bfNextBeat",
  "import { bfAbilityHand, bfAbilityRefusalText } from './bunnyfall/abilities/bfAbilities.js';",
  "import { bfAbilityHand, bfAbilityRefusalText } from './bunnyfall/abilities/bfAbilities.js';\n" +
  "import { bfBeatBlow, bfNextBeat } from './bunnyfall/abilities/bfAbilities.js';   // BF-ABIL2",
  'runner imports the combo beats');
edit('src/combat/techniques.js', "bfBeatBlow(hand, blow, 0);",
  "    const blow = swingBlow(hand.id, hand.value, ctx.cam, { use, backs: backsAt(ctx.cam?.feet) }); // TECH-BACKSTAB: read at the press\n",
  "    const blow = swingBlow(hand.id, hand.value, ctx.cam, { use, backs: backsAt(ctx.cam?.feet) }); // TECH-BACKSTAB: read at the press\n" +
  "    bfBeatBlow(hand, blow, 0);   // BF-ABIL2: a combo's first beat carries its own share\n",
  'a combo\'s first beat');
edit('src/combat/techniques.js', "_s.act = { kind: 'swing', hand, blow, pw, t: 0, use, beat: 0 };",
  "    _s.act = { kind: 'swing', hand, blow, pw, t: 0 };",
  "    _s.act = { kind: 'swing', hand, blow, pw, t: 0, use, beat: 0 };   // BF-ABIL2: the press's token and the beat, for the next",
  'a swing remembers its beat');
edit('src/combat/techniques.js', "bfBeatBlow(a.hand, blow, 0);",
  "      if (ctx.startSwing?.(a.hand.tech.strike)) _s.act = { kind: 'swing', hand: a.hand, blow, pw, t: 0, from: a.from };",
  "      bfBeatBlow(a.hand, blow, 0);   // BF-ABIL2: a flight's strike is a combo's first beat\n" +
  "      if (ctx.startSwing?.(a.hand.tech.strike)) _s.act = { kind: 'swing', hand: a.hand, blow, pw, t: 0, from: a.from, use: a.use, beat: 0 };",
  'a flight\'s strike is the first beat');
edit('src/combat/techniques.js', "const nx = a.t <= SWING_GIVE_UP_S",
  "    if ((a.t > 0 && pw.machine?.state === 'Idle') || a.t > SWING_GIVE_UP_S) endAct(pw);\n",
  "    if ((a.t > 0 && pw.machine?.state === 'Idle') || a.t > SWING_GIVE_UP_S) {\n" +
  "      // BF-ABIL2: a Bunnyfall combo strikes its next beat as the last one ends, while the same weapon is still ready\n" +
  "      const nx = a.t <= SWING_GIVE_UP_S && ctx.ready && (pw.restingWeapon ?? pw.weapon ?? null) === a.hand.item ? bfNextBeat(a.hand, a.beat ?? 0) : null;\n" +
  "      endAct(pw);\n" +
  "      if (nx) {\n" +
  "        const blow = bfBeatBlow(a.hand, swingBlow(a.hand.id, a.hand.value, ctx.cam, { use: a.use, backs: backsAt(ctx.cam?.feet) }), nx.beat);\n" +
  "        pw.techniqueBlow = blow;\n" +
  "        if (ctx.startSwing?.(nx.strike)) _s.act = { kind: 'swing', hand: a.hand, blow, pw, t: 0, use: a.use, beat: nx.beat };\n" +
  "        else pw.techniqueBlow = null;\n" +
  "      }\n" +
  "    }\n",
  'a combo strikes its next beat');
edit('src/combat/playerWeapon.js', "this.techniqueBlow?.tempo > 1",
  "    const evs = machineStep(this.machine, dt, this.liveSpeed, this.animCtx?.() ?? null);",
  "    const evs = machineStep(this.machine, dt * (this.techniqueBlow?.tempo > 1 ? this.techniqueBlow.tempo : 1), this.liveSpeed, this.animCtx?.() ?? null);   // BF-ABIL2: a combo's beats run at its tempo",
  'a combo\'s beats run fast');

// ---------------------------------------------------------------- Bunnyfall abilities, part 3: stages, volleys, effects (kit 52)
say('\nBunnyfall ability stages, volleys, sneak bonus, shove, finisher recovery:');
copyTree('src/combat/bunnyfall/abilities');
edit('src/combat/techniques.js', "bfStageHand",
  "import { bfBeatBlow, bfNextBeat } from './bunnyfall/abilities/bfAbilities.js';   // BF-ABIL2",
  "import { bfBeatBlow, bfNextBeat } from './bunnyfall/abilities/bfAbilities.js';   // BF-ABIL2\n" +
  "import { bfStageHand } from './bunnyfall/abilities/bfAbilities.js';   // BF-ABIL3",
  'runner imports the stages');
edit('src/combat/techniques.js', "a.hand.signature === 'bunnyfall'",
  "      if (!ctx.ready || techniqueInHand(ctx.entity, pw)?.item !== a.hand.item) {",
  "      if (!ctx.ready || (a.hand.signature === 'bunnyfall' ? (pw.restingWeapon ?? pw.weapon ?? null) : techniqueInHand(ctx.entity, pw)?.item) !== a.hand.item) {   // BF-ABIL3: an ability's weapon is the one in hand, not a found line's",
  'an ability\'s flight strikes when it lands');
edit('src/combat/techniques.js', "if (nx?.stage) {",
  "      if (nx) {\n        const blow = bfBeatBlow(a.hand,",
  "      if (nx?.stage) {   // BF-ABIL3: a later stage that moves - a second dash or hop - flies, then strikes\n" +
  "        const h2 = bfStageHand(a.hand, nx);\n" +
  "        const tg = aimFor(h2.tech, ctx.cam, ctx.collider);\n" +
  "        if (tg?.ok) { execute(h2, ctx, tg); return; }\n" +
  "      }\n" +
  "      if (nx) {\n        const blow = bfBeatBlow(a.hand,",
  'a combo\'s later dash flies');
edit('src/combat/techniques.js', "if (hand.bfFree) return;",
  "function pay(hand, ctx, use) {\n",
  "function pay(hand, ctx, use) {\n  if (hand.bfFree) return;   // BF-ABIL3: a combo's later stage - its price was paid with the first\n",
  'a later stage is already paid for');
edit('src/combat/techniques.js', "t.bf?.arrows",
  "    const reach = rayHit(ctx.cam.pos, look, t.length, ctx.collider);",
  "    // BF-ABIL3: a Bunnyfall volley (Ghost Volley 2, Broadhead Barrage 3) looses its other arrows in a tight fan\n" +
  "    for (let k = 1; k < (t.bf?.arrows ?? 1); k++) {\n" +
  "      const s2 = { summoned: false };\n" +
  "      if (!spendAmmoFor(items, weapon, s2)) break;\n" +
  "      const yaw = (ctx.cam.yaw ?? 0) + (t.bf.spread ?? 0.04) * (k % 2 ? 1 : -1) * Math.ceil(k / 2), pit = ctx.cam.pitch ?? 0;\n" +
  "      ctx.door?.fireArrow?.(ctx.cam.pos, [Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)], {\n" +
  "        sky: false, weapon, technique: { id: hand.id, mult, pierce: t.through, use: a.use }, speedScale: t.speed, summoned: s2.summoned,\n" +
  "      });\n" +
  "    }\n" +
  "    const reach = rayHit(ctx.cam.pos, look, t.length, ctx.collider);",
  'a volley looses all its arrows');
edit('src/combat/technique/techniqueBlow.js', "blow?.bfUnaware > 0",
  "  let m = Number.isFinite(blow?.mult) ? blow.mult : 1;\n",
  "  let m = Number.isFinite(blow?.mult) ? blow.mult : 1;\n" +
  "  if (blow?.bfUnaware > 0 && foe?.ai && foe.ai.detected === false) m *= 1 + blow.bfUnaware;   // BF-ABIL3: Bunnyfall's sneak bonus on a foe that has not noticed you\n",
  'a sneak bonus on an unaware foe');

// ---------------------------------------------------------------- Bunnyfall abilities, part 4: buffs, afterimages, list (kit 53)
say('\nBunnyfall ability buffs, afterimages, ability list:');
copyTree('src/combat/bunnyfall/abilities');
copyTree('src/combat/bunnyfall/glance.js');
edit('src/combat/techniques.js', "bindBfAbilityWait",
  "import { bfStageHand } from './bunnyfall/abilities/bfAbilities.js';   // BF-ABIL3",
  "import { bfStageHand } from './bunnyfall/abilities/bfAbilities.js';   // BF-ABIL3\n" +
  "import { bindBfAbilityWait } from './bunnyfall/abilities/bfAbilities.js';   // BF-ABIL4",
  'runner imports the ability list\'s clock');
edit('src/combat/techniques.js', "bindBfAbilityWait(techniqueWait);",
  "export const techniqueWait = (id) => Math.max(0, _s.wait[TECH_INDEX[id]] ?? 0);\n",
  "export const techniqueWait = (id) => Math.max(0, _s.wait[TECH_INDEX[id]] ?? 0);\n" +
  "bindBfAbilityWait(techniqueWait);   // BF-ABIL4: the ability list reads each ability's cooldown\n",
  'the ability list knows the cooldowns');
edit('src/combat/weapon/weaponRig.js', "bindBfAbilityView",
  "import { BF_ABILITY_ACTIONS, bindBfAbilitySay } from '../bunnyfall/abilities/bfAbilities.js';   // BF-ABIL1",
  "import { BF_ABILITY_ACTIONS, bindBfAbilitySay } from '../bunnyfall/abilities/bfAbilities.js';   // BF-ABIL1\n" +
  "import { bindBfAbilityView } from '../bunnyfall/abilities/bfAbilities.js';   // BF-ABIL4",
  'rig imports the ability list');
edit('src/combat/weapon/weaponRig.js', "bindBfAbilityView(entity, playerWeapon);",
  "      bindBfAbilitySay(say);\n",
  "      bindBfAbilitySay(say);\n      bindBfAbilityView(entity, playerWeapon);   // BF-ABIL4: the Android Abilities tab reads the weapon in hand\n",
  'rig shows the ability list its weapon');

// ---------------------------------------------------------------- Bunnyfall combinations (kit 54)
say('\nBunnyfall combinations (Ability 5 and 6):');
copyTree('src/combat/bunnyfall/abilities');
edit('src/systems/inputActions.js', "// BF-ABIL5: Bunnyfall's combinations, rank 75 and 100",
  "  'Ability1', 'Ability2', 'Ability3', 'Ability4',   // BF-ABIL1: Bunnyfall's weapon abilities, by rank\n",
  "  'Ability1', 'Ability2', 'Ability3', 'Ability4',   // BF-ABIL1: Bunnyfall's weapon abilities, by rank\n" +
  "  'Ability5', 'Ability6',   // BF-ABIL5: Bunnyfall's combinations, rank 75 and 100\n",
  'Ability 5 and 6 actions');
edit('src/systems/inputActions.js', "// BF-ABIL5: the port's own rows yield",
  "  'TacticalPause', 'InspectTarget', 'GrapplingHook'",
  "  'Ability5', 'Ability6',   // BF-ABIL5: the port's own rows yield\n  'TacticalPause', 'InspectTarget', 'GrapplingHook'",
  'Ability 5 and 6 yield their keys');
edit('src/systems/inputActions.js', "['Ability5', 'Combination (rank 75)']",
  "['Ability4', 'Ability 4 (rank 100)'],   // BF-ABIL1\n",
  "['Ability4', 'Ability 4 (rank 100)'],   // BF-ABIL1\n" +
  "    ['Ability5', 'Combination (rank 75)'], ['Ability6', 'Combination (rank 100)'],   // BF-ABIL5\n",
  'Ability 5 and 6 labels');
edit('src/ui/touch/touchButtons.js', "{ id: 'Ability5'",
  "  { id: 'Ability4', label: 'Ability 4 (rank 100)', glyph: 'A4', kind: 'hold', w: 52 },\n",
  "  { id: 'Ability4', label: 'Ability 4 (rank 100)', glyph: 'A4', kind: 'hold', w: 52 },\n" +
  "  { id: 'Ability5', label: 'Combination (rank 75)', glyph: 'C1', kind: 'hold', w: 52 },   // BF-ABIL5\n" +
  "  { id: 'Ability6', label: 'Combination (rank 100)', glyph: 'C2', kind: 'hold', w: 52 },\n",
  'touch buttons C1 and C2');
edit('src/combat/techniques.js', "// BF-ABIL5: keys 7 and 8",
  "    _bfPrev[i] = h;\n  }\n",
  "    _bfPrev[i] = h;\n  }\n" +
  "  for (let i = 4; i < 6; i++) {   // BF-ABIL5: keys 7 and 8 are Ability 5 and 6 (the combinations)\n" +
  "    const h = !!bfHeld[i];\n" +
  "    if (h && !_bfPrev[i] && !bfPressed) bfPressed = 3 + i;\n" +
  "    if (!h && _bfPrev[i]) bfReleased[i] = true;\n" +
  "    _bfPrev[i] = h;\n  }\n",
  'runner reads Ability 5 and 6');
edit('src/combat/techniques.js', "tech.bfFoes",
  "  const res = aimAt(tech, cam, collider, foes);\n",
  "  if (foes === undefined && typeof tech?.bfFoes === 'function') foes = tech.bfFoes();   // BF-ABIL5: a marked enemy is the one aimed at\n" +
  "  const res = aimAt(tech, cam, collider, foes);\n",
  'a combination aims at its mark');

// ---------------------------------------------------------------- Bunnyfall racial abilities and traits (kit 55)
say('\nBunnyfall racial abilities and traits (Ability 7):');
copyTree('src/combat/bunnyfall/abilities');
edit('src/systems/inputActions.js', "// BF-RACE1: the racial ability",
  "  'Ability5', 'Ability6',   // BF-ABIL5: Bunnyfall's combinations, rank 75 and 100\n",
  "  'Ability5', 'Ability6',   // BF-ABIL5: Bunnyfall's combinations, rank 75 and 100\n" +
  "  'Ability7',   // BF-RACE1: the racial ability\n",
  'Ability 7 action');
edit('src/systems/inputActions.js', "// BF-RACE1: yields",
  "  'Ability5', 'Ability6',   // BF-ABIL5: the port's own rows yield\n",
  "  'Ability7',   // BF-RACE1: yields\n  'Ability5', 'Ability6',   // BF-ABIL5: the port's own rows yield\n",
  'Ability 7 yields its key');
edit('src/systems/inputActions.js', "['Ability7', 'Racial ability']",
  "    ['Ability5', 'Combination (rank 75)'], ['Ability6', 'Combination (rank 100)'],   // BF-ABIL5\n",
  "    ['Ability5', 'Combination (rank 75)'], ['Ability6', 'Combination (rank 100)'],   // BF-ABIL5\n" +
  "    ['Ability7', 'Racial ability'],   // BF-RACE1\n",
  'Ability 7 label');
edit('src/ui/touch/touchButtons.js', "{ id: 'Ability7'",
  "  { id: 'Ability6', label: 'Combination (rank 100)', glyph: 'C2', kind: 'hold', w: 52 },\n",
  "  { id: 'Ability6', label: 'Combination (rank 100)', glyph: 'C2', kind: 'hold', w: 52 },\n" +
  "  { id: 'Ability7', label: 'Racial ability', glyph: 'R', kind: 'hold', w: 52 },   // BF-RACE1\n",
  'touch button R');
edit('src/combat/techniques.js', "BF-RACE1: and key 9",
  "  for (let i = 4; i < 6; i++) {",
  "  for (let i = 4; i < 7; i++) {   /* BF-RACE1: and key 9, the racial ability */",
  'runner reads Ability 7');
edit('src/combat/techniques.js', "t.mech === 'self'",
  "  if (t.mech === 'swing') {\n    const blow = swingBlow(",
  "  if (t.mech === 'self') {   // BF-RACE1: a stance - no strike; its price paid, its buffs taken by the used listeners\n" +
  "    pay(hand, ctx, use);\n    return;\n  }\n" +
  "  if (t.mech === 'swing') {\n    const blow = swingBlow(",
  'runner performs a stance');
edit('src/systems/uiPrefs.js', 'bfRacialTraits:',
  "  bfAbilities: true,   // BF-ABIL1: Bunnyfall's weapon abilities on the Ability 1-4 keys (combat/bunnyfall/abilities/)\n",
  "  bfAbilities: true,   // BF-ABIL1: Bunnyfall's weapon abilities on the Ability 1-4 keys (combat/bunnyfall/abilities/)\n" +
  "  bfRacialTraits: true,   // BF-RACE1: Bunnyfall's racial guard and pace (combat/bunnyfall/abilities/bfRacial.js)\n",
  'racial traits setting');
edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfRacialTraits'",
  "  out.push(prefRow('bfGrapple', 'Grappling Hook',   // BF-GEAR1\n",
  "  out.push(prefRow('bfRacialTraits', 'Bunnyfall racial traits',   // BF-RACE1\n" +
  "    'Your race takes 15% less damage from some enemy blows, and walks or runs 15% faster, while its condition holds (Android: Tool > Abilities says which).'));\n" +
  "  out.push(prefRow('bfGrapple', 'Grappling Hook',   // BF-GEAR1\n",
  'racial traits row in Controls');
edit('src/combat/weapon/weaponRig.js', "import { bindBfRaceView }",
  "import { bindBfAbilityView } from '../bunnyfall/abilities/bfAbilities.js';   // BF-ABIL4\n",
  "import { bindBfAbilityView } from '../bunnyfall/abilities/bfAbilities.js';   // BF-ABIL4\n" +
  "import { bindBfRaceView } from '../bunnyfall/abilities/bfRacial.js';   // BF-RACE1\n",
  'rig imports the racial view');
edit('src/combat/weapon/weaponRig.js', "bindBfRaceView(entity, playerWeapon,",
  "      bindBfAbilityView(entity, playerWeapon);   // BF-ABIL4: the Android Abilities tab reads the weapon in hand\n",
  "      bindBfAbilityView(entity, playerWeapon);   // BF-ABIL4: the Android Abilities tab reads the weapon in hand\n" +
  "      bindBfRaceView(entity, playerWeapon, () => technique?.motor?.() ?? null, () => readiedSpell?.() ?? null);   // BF-RACE1: the racial conditions\n",
  'rig tells the racial conditions');
for (const f of ['src/scenes/world.js', 'src/scenes/exterior.js']) {
  if (!fs.existsSync(path.join(ROOT, f))) continue;
  edit(f, "bindBfOutdoors(",
    "  registerExteriorAutomapConsoleCommands({ isPlayerInside: () => (modes?.mode ?? 'exterior') !== 'exterior' });\n",
    "  registerExteriorAutomapConsoleCommands({ isPlayerInside: () => (modes?.mode ?? 'exterior') !== 'exterior' });\n" +
    "  bindBfOutdoors(() => (modes?.mode ?? 'exterior') === 'exterior');   // BF-RACE1: the Wood Elf's run outdoors\n",
    'racial traits know outdoors (' + f.split('/').pop() + ')');
  edit(f, "import { bindBfOutdoors }",
    "import { coverDistance } from '../ai/cover.js';\n",
    "import { coverDistance } from '../ai/cover.js';\n" +
    "import { bindBfOutdoors } from '../combat/bunnyfall/abilities/bfRacial.js';   // BF-RACE1\n",
    'outdoors import (' + f.split('/').pop() + ')');
}

// ---------------------------------------------------------------- Bunnyfall utility abilities (kit 56)
say('\nBunnyfall utility abilities (Ability 8):');
copyTree('src/combat/bunnyfall/abilities');
edit('src/systems/inputActions.js', "// BF-UTIL1: the utility ability",
  "  'Ability7',   // BF-RACE1: the racial ability\n",
  "  'Ability7',   // BF-RACE1: the racial ability\n" +
  "  'Ability8',   // BF-UTIL1: the utility ability\n",
  'Ability 8 action');
edit('src/systems/inputActions.js', "// BF-UTIL1: yields",
  "  'Ability7',   // BF-RACE1: yields\n",
  "  'Ability8',   // BF-UTIL1: yields\n  'Ability7',   // BF-RACE1: yields\n",
  'Ability 8 yields its key');
edit('src/systems/inputActions.js', "['Ability8', 'Utility ability']",
  "    ['Ability7', 'Racial ability'],   // BF-RACE1\n",
  "    ['Ability7', 'Racial ability'],   // BF-RACE1\n" +
  "    ['Ability8', 'Utility ability'],   // BF-UTIL1\n",
  'Ability 8 label');
edit('src/ui/touch/touchButtons.js', "{ id: 'Ability8'",
  "  { id: 'Ability7', label: 'Racial ability', glyph: 'R', kind: 'hold', w: 52 },   // BF-RACE1\n",
  "  { id: 'Ability7', label: 'Racial ability', glyph: 'R', kind: 'hold', w: 52 },   // BF-RACE1\n" +
  "  { id: 'Ability8', label: 'Utility ability', glyph: 'U', kind: 'hold', w: 52 },   // BF-UTIL1\n",
  'touch button U');
edit('src/combat/weapon/weaponRig.js', "import { stepBfUtility }",
  "import { bindBfRaceView } from '../bunnyfall/abilities/bfRacial.js';   // BF-RACE1\n",
  "import { bindBfRaceView } from '../bunnyfall/abilities/bfRacial.js';   // BF-RACE1\n" +
  "import { stepBfUtility } from '../bunnyfall/abilities/bfUtility.js';   // BF-UTIL1\n",
  'rig imports the utilities');
edit('src/combat/weapon/weaponRig.js', "stepBfUtility(entity,",
  "      bindBfRaceView(entity, playerWeapon, () => technique?.motor?.() ?? null, () => readiedSpell?.() ?? null);   // BF-RACE1: the racial conditions\n",
  "      bindBfRaceView(entity, playerWeapon, () => technique?.motor?.() ?? null, () => readiedSpell?.() ?? null);   // BF-RACE1: the racial conditions\n" +
  "      stepBfUtility(entity, !!tc.bfHeld?.[7], say);   // BF-UTIL1: the Utility key, and Trailblazer's end near an enemy\n",
  'rig steps the utilities');
for (const f of ['src/scenes/world.js', 'src/scenes/exterior.js']) {
  if (!fs.existsSync(path.join(ROOT, f))) continue;
  edit(f, "globalThis.__dffBfRecall",
    "  let _recalling = false;\n",
    "  globalThis.__dffBfRecall = { mark: () => setRecallAnchor(), recall: () => recallToAnchor() };   // BF-UTIL1: Wayfarer's Anchor\n" +
    "  let _recalling = false;\n",
    "Wayfarer's Anchor uses Mark / Recall (" + f.split('/').pop() + ')');
}

// ---------------------------------------------------------------- Bunnyfall weapon kits and short-blade seals (kit 57)
say('\nBunnyfall weapon kits and short-blade seals:');
copyTree('src/combat/bunnyfall');
edit('src/combat/technique/techniqueBlow.js', "import { kitBlowPower }",
  "import { healthShare } from '../healthShare.js';",
  "import { kitBlowPower } from '../bunnyfall/kits/kitHooks.js';   // BF-KIT1: Edge and Seals strengthen an ability's blows\n" +
  "import { healthShare } from '../healthShare.js';",
  'technique blows read the kit power (import)');
edit('src/combat/technique/techniqueBlow.js', "m *= kitBlowPower(blow);",
  "  if (blow?.bfUnaware > 0 && foe?.ai && foe.ai.detected === false) m *= 1 + blow.bfUnaware;",
  "  m *= kitBlowPower(blow);   // BF-KIT1: the resource the ability spent (1 with none)\n" +
  "  if (blow?.bfUnaware > 0 && foe?.ai && foe.ai.detected === false) m *= 1 + blow.bfUnaware;",
  'technique blows read the kit power');
edit('src/combat/techniques.js', "setKitWaitCutter(",
  "bindBfAbilityWait(techniqueWait);   // BF-ABIL4: the ability list reads each ability's cooldown\n",
  "bindBfAbilityWait(techniqueWait);   // BF-ABIL4: the ability list reads each ability's cooldown\n" +
  "setKitWaitCutter((ids, s) => { for (const id of ids) { const i = TECH_INDEX[id]; if (i != null && _s.wait[i] > 0) _s.wait[i] = Math.max(0, _s.wait[i] - s); } });   // BF-KIT1: Bloodrush\n",
  'Bloodrush shortens axe cooldowns');
edit('src/combat/techniques.js', "import { setKitWaitCutter }",
  "import { bindBfAbilityWait } from './bunnyfall/abilities/bfAbilities.js';   // BF-ABIL4\n",
  "import { bindBfAbilityWait } from './bunnyfall/abilities/bfAbilities.js';   // BF-ABIL4\n" +
  "import { setKitWaitCutter } from './bunnyfall/kits/kitHooks.js';   // BF-KIT1\n",
  'runner imports the kit door');
edit('src/combat/weapon/weaponRig.js', "import { stepBfKits }",
  "import { stepBfUtility } from '../bunnyfall/abilities/bfUtility.js';   // BF-UTIL1\n",
  "import { stepBfUtility } from '../bunnyfall/abilities/bfUtility.js';   // BF-UTIL1\n" +
  "import { stepBfKits } from '../bunnyfall/kits/bfKits.js';   // BF-KIT1\n",
  'rig imports the kits');
edit('src/combat/weapon/weaponRig.js', "stepBfKits(entity,",
  "      stepBfUtility(entity, !!tc.bfHeld?.[7], say);   // BF-UTIL1: the Utility key, and Trailblazer's end near an enemy\n",
  "      stepBfUtility(entity, !!tc.bfHeld?.[7], say);   // BF-UTIL1: the Utility key, and Trailblazer's end near an enemy\n" +
  "      stepBfKits(entity, playerWeapon, dt, tc.cam?.feet ?? null, tc.cam?.yaw ?? 0, () => technique?.motor?.() ?? null);   // BF-KIT1: kit timers, bleeds, Focus, Momentum\n",
  'rig steps the kits');
edit('src/characters/enemy/enemyMotor.js', "bfVanishedFrom(this)",
  "    if (senses?.playerUnseen && this.targetIsLocalPlayer) {",
  "    if ((senses?.playerUnseen || (senses && bfVanishedFrom(this))) && this.targetIsLocalPlayer) {   /* BF-KIT1: a short blade's Vanish */",
  'foes lose a vanished player');
edit('src/characters/enemy/enemyMotor.js', "import { vanishedFrom as bfVanishedFrom }",
  "import { tacticsStep, tacticsNow, breakWindup } from '../../ai/tactics.js';",
  "import { vanishedFrom as bfVanishedFrom } from '../../combat/bunnyfall/kits/vanish.js';   // BF-KIT1\n" +
  "import { tacticsStep, tacticsNow, breakWindup } from '../../ai/tactics.js';",
  'enemy motor imports vanish');
edit('src/systems/uiPrefs.js', 'bfKits:',
  "  bfRacialTraits: true,   // BF-RACE1: Bunnyfall's racial guard and pace (combat/bunnyfall/abilities/bfRacial.js)\n",
  "  bfRacialTraits: true,   // BF-RACE1: Bunnyfall's racial guard and pace (combat/bunnyfall/abilities/bfRacial.js)\n" +
  "  bfKits: true,   // BF-KIT1: Bunnyfall's weapon kits and short-blade seals (combat/bunnyfall/kits/)\n",
  'weapon kits setting');
edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfKits'",
  "  out.push(prefRow('bfRacialTraits', 'Bunnyfall racial traits',   // BF-RACE1\n",
  "  out.push(prefRow('bfKits', 'Bunnyfall weapon kits',   // BF-KIT1\n" +
  "    'Each weapon family builds its own meter: Edge (long blades), Fury, Rend and Bloodrush (axes), Daze (blunt), Focus (bows), Momentum (bare hands), Seals (short blades). Abilities spend it.'));\n" +
  "  out.push(prefRow('bfRacialTraits', 'Bunnyfall racial traits',   // BF-RACE1\n",
  'weapon kits row in Controls');

// ---------------------------------------------------------------- Android: the Attack button turns the camera (kit 60)
say('\nAndroid: the Attack button turns the camera:');
edit('src/ui/touch/touch.js', "globalThis.__dffTouchLook",
  "  canvas.addEventListener('touchcancel', endTouch, { passive: false });\n",
  "  canvas.addEventListener('touchcancel', endTouch, { passive: false });\n" +
  "  // DFF-ANDROID: the Android layer's X Attack button turns the camera with the finger that holds it - the same look,\n" +
  "  // gain and sensitivity a drag on the screen has (android.js)\n" +
  "  globalThis.__dffTouchLook = (dx, dy) => { if (!hooks.paused?.()) hooks.look?.(dx * TOUCH_LOOK_GAIN * lookNorm(), dy * TOUCH_LOOK_GAIN * lookNorm()); };\n",
  'touch look door for the Attack button');

// ---------------------------------------------------------------- Android: mods from a folder on the phone (kit 61)
say('\nAndroid: mods from a phone folder:');
edit('src/systems/mods/modRegistry.js', "__dffAndroidMods",
  "import { appStorage } from '../appStorage.js';\n",
  "import { appStorage } from '../appStorage.js';\n" +
  "// DFF-ANDROID: the desktop app's mods bridge, or the Android app's stand-in (android.js: a folder picked on the phone)\n" +
  "const shellMods = () => (typeof window !== 'undefined' ? (window.daggerShell?.mods ?? globalThis.__dffAndroidMods ?? null) : null);\n",
  'mods bridge falls back to the Android folder');
edit('src/systems/mods/modRegistry.js', "if (shellMods()?.readFile) {",
  "  if (typeof window !== 'undefined' && window.daggerShell?.mods?.readFile) {",
  "  if (shellMods()?.readFile) {",
  'mod files read from the Android folder');
edit('src/systems/mods/modRegistry.js', "return shellMods().readFile(mod.folder, relPath);",
  "      return window.daggerShell.mods.readFile(mod.folder, relPath);",
  "      return shellMods().readFile(mod.folder, relPath);",
  'mod files read through the bridge');
edit('src/systems/mods/modRegistry.js', "if (shellMods()?.list) {",
  "  if (typeof window !== 'undefined' && window.daggerShell?.mods?.list) {",
  "  if (shellMods()?.list) {",
  'mods listed from the Android folder');
edit('src/systems/mods/modRegistry.js', "const scanned = shellMods().list();",
  "      const scanned = window.daggerShell.mods.list();",
  "      const scanned = shellMods().list();",
  'mods listed through the bridge');
edit('src/ui/enhanced/enhancedModsPane.js', "__dffAndroidMods?.openFolder",
  "    if (typeof window !== 'undefined' && window.daggerShell?.mods?.openFolder) {\n      window.daggerShell.mods.openFolder();",
  "    const shell = typeof window !== 'undefined' ? (window.daggerShell?.mods ?? globalThis.__dffAndroidMods ?? null) : null;   // DFF-ANDROID: __dffAndroidMods?.openFolder picks the phone folder\n" +
  "    if (shell?.openFolder) {\n      shell.openFolder();",
  'Open Mods Folder picks the phone folder');

// ---------------------------------------------------------------- Bunnyfall 0.2.239 (kit 62)
say('\nBunnyfall 0.2.239 - shield guard, spell wind-ups, full draw, telegraphs for every creature:');
copyTree('src/combat/bunnyfall');
// E1: every creature telegraphs (ai/blowShapes.js, foeBlows.js, tells.js)
edit('src/ai/blowShapes.js', "BF-REN1: the monsters that had no family",
  "    [42, BLADE],\n  ]),\n);",
  "    [42, BLADE],\n" +
  "    // BF-REN1: the monsters that had no family (Bunnyfall 0.2.239, E1): classic beasts, blades and brutes - the Horse (39)\n" +
  "    // never fights - and Enemy Expansion's 256-290 (systems/enemyExpansion/dexNames.js), by body\n" +
  "    [0, BEAST], [1, BEAST], [3, BEAST], [11, BEAST], [13, BEAST], [10, BLADE], [18, BLADE], [21, BLADE], [23, BLADE],\n" +
  "    [2, BRUTE], [17, BRUTE], [32, BRUTE], [33, BRUTE], [35, BRUTE], [38, BRUTE],\n" +
  "    [257, BEAST], [260, BEAST], [262, BEAST], [263, BEAST], [264, BEAST], [267, BEAST], [271, BEAST], [277, BEAST],\n" +
  "    [278, BEAST], [280, BEAST], [281, BEAST], [283, BEAST], [287, BEAST], [288, BEAST],\n" +
  "    [256, BLADE], [258, BLADE], [259, BLADE], [261, BLADE], [266, BLADE], [268, BLADE], [273, BLADE], [274, BLADE],\n" +
  "    [275, BLADE], [285, BLADE],\n" +
  "    [265, BRUTE], [269, BRUTE], [270, BRUTE], [272, BRUTE], [276, BRUTE], [279, BRUTE], [282, BRUTE], [284, BRUTE],\n" +
  "    [286, BRUTE], [289, BRUTE], [290, BRUTE],\n" +
  "  ]),\n);",
  'every creature has a blow family');
edit('src/ai/blowShapes.js', "270, 272, 282, 284, 286]));   // BF-REN1",
  "const RING_KINDS = Object.freeze(new Set([16, 36, 37, 31]));",
  "const RING_KINDS = Object.freeze(new Set([16, 36, 37, 31, 270, 272, 282, 284, 286]));   // BF-REN1",
  'Enemy Expansion ring brutes');
edit('src/ai/blowShapes.js', "8, 24, 269, 278]));   // BF-REN1",
  "const CHARGERS = Object.freeze(new Set([4, 5, 14, 8, 24]));",
  "const CHARGERS = Object.freeze(new Set([4, 5, 14, 8, 24, 269, 278]));   // BF-REN1",
  'Enemy Expansion chargers');
edit('src/ai/blowShapes.js', "28, 262, 263, 264, 280]));   // BF-REN1",
  "const LEAPERS = Object.freeze(new Set([6, 9, 5, 28]));",
  "const LEAPERS = Object.freeze(new Set([6, 9, 5, 28, 262, 263, 264, 280]));   // BF-REN1",
  'Enemy Expansion leapers');
edit('src/ai/foeBlows.js', "BF_BLOW_TIER_BY_FAMILY",
  "  return (entity.level ?? 0) >= blowTierLevel() || isElite(entity) || !!entity.champion || !!entity.revenant;",
  "  // BF-REN1 (Bunnyfall 0.2.239, E1): with tactical stagger on, beasts and brutes throw blows from level 1, blades from 5\n" +
  "  const fam = getPref('bfFoeTells') !== false && isTacticalStaggerOn() ? BF_BLOW_TIER_BY_FAMILY[bfBlowFamily(entity.mobileType) ?? ''] : null;\n" +
  "  return (entity.level ?? 0) >= (fam ?? blowTierLevel()) || isElite(entity) || !!entity.champion || !!entity.revenant;",
  'blows from level 1 or 5 by family');
edit('src/ai/foeBlows.js', "const BF_BLOW_TIER_BY_FAMILY",
  "import { getPref } from '../systems/uiPrefs.js';\n",
  "import { getPref } from '../systems/uiPrefs.js';\n" +
  "import { blowFamily as bfBlowFamily } from './blowShapes.js';   // BF-REN1\n" +
  "/** @type {Record<string, number>} BF-REN1: the level from which an ordinary foe throws blows, by family */\n" +
  "const BF_BLOW_TIER_BY_FAMILY = Object.freeze({ beast: 1, brute: 1, blade: 5 });\n",
  'family tiers (import)');
edit('src/ai/tells.js', "bfGetPref('bfFoeTells')",
  "  if (isElite(ent)) w *= TELL.WINDUP_ELITE;\n",
  "  if (isElite(ent)) w *= TELL.WINDUP_ELITE;\n" +
  "  else if (Number.isFinite(ent?.level) && ent.level < 5 && bfGetPref('bfFoeTells') !== false) w *= 1.2;   // BF-REN1: a young foe's wind-ups, 1.2x longer below level 5\n",
  'young foes wind up slower');
edit('src/ai/tells.js', "import { getPref as bfGetPref }",
  "import { SKILLS } from '../systems/skills.js';\n",
  "import { SKILLS } from '../systems/skills.js';\n" +
  "import { getPref as bfGetPref } from '../systems/uiPrefs.js';   // BF-REN1\n",
  'tells reads the switch');
// E2: enemy spells wind up
edit('src/ai/tactics.js', "if (b0.bfCast) {",
  "  if (b0.kind === 'leap' && now >= b0.jumpAt && now < b0.land) return leapStep(ai, b0); // The jump",
  "  if (b0.bfCast) {   // BF-REN1: a spell's wind-up (combat/bunnyfall/renaissance/castTell.js) - its lane follows the target; its landing casts\n" +
  "    if (tf) {\n" +
  "      const y = Math.atan2(tf[0] - b0.origin[0], tf[2] - b0.origin[2]);\n" +
  "      b0.ahead = Math.hypot(tf[0] - b0.origin[0], tf[2] - b0.origin[2]);\n" +
  "      if (Math.abs(y - b0.yaw) > 0.02) { b0.yaw = ai.yaw = y; fitBlowToGround(b0, ai.collider); }\n" +
  "    }\n" +
  "    ai._tacStrike = false; ai._tacShoot = false; ai.moving = false;\n" +
  "    if (now < b0.land) return true;\n" +
  "    ai._blowLandedAt = now; s.landed = { blow: b0, at: now }; b0.castAt = now;\n" +
  "    s.blowReady = cooled; s.state = 'engage'; s.blow = null;\n" +
  "    return false;\n" +
  "  }\n" +
  "  if (b0.kind === 'leap' && now >= b0.jumpAt && now < b0.land) return leapStep(ai, b0); // The jump",
  'a spell wind-up lands and casts');
edit('src/characters/enemy/enemyCasting.js', "bfDecide(dt, ai, attack, playerFeet, playerEntity) {",
  "  update(dt, ai, attack, playerFeet, playerEntity) {\n    const ent = this.entity;",
  "  update(dt, ai, attack, playerFeet, playerEntity) {   // BF-REN1: a held decision is cast when its wind-up lands\n" +
  "    const held = this._bfHeld;\n" +
  "    if (held) {\n" +
  "      const fate = bfCastTellState(ai, held, MELEE_DISTANCE);\n" +
  "      if (fate === 'hold') return null;\n" +
  "      this._bfHeld = null;\n" +
  "      if (fate === 'cast') return { spell: held.spell, touch: held.touch };\n" +
  "      return null;   // a broken wind-up casts nothing this frame\n" +
  "    }\n" +
  "    const dec = this.bfDecide(dt, ai, attack, playerFeet, playerEntity);\n" +
  "    const blow = dec ? bfStartCastTell(ai, dec, playerFeet) : null;\n" +
  "    if (!blow) return dec;\n" +
  "    this._bfHeld = { spell: dec.spell, touch: dec.touch, blow };\n" +
  "    return null;\n" +
  "  }\n\n" +
  "  bfDecide(dt, ai, attack, playerFeet, playerEntity) {\n    const ent = this.entity;",
  'enemy casters wind up');
edit('src/characters/enemy/enemyCasting.js', "import { startCastTell as bfStartCastTell",
  "import { MELEE_DISTANCE, withinYaw } from './enemyMotor.js';\n",
  "import { MELEE_DISTANCE, withinYaw } from './enemyMotor.js';\n" +
  "import { startCastTell as bfStartCastTell, castTellState as bfCastTellState } from '../../combat/bunnyfall/renaissance/castTell.js';   // BF-REN1\n",
  'enemy casting imports the wind-up');
// F4: full draw cue, shield recoil on by default; F3: the guard - both stepped by the rig
edit('src/combat/weapon/weaponRig.js', "import { stepGuard as bfStepGuard }",
  "import { stepBfKits } from '../bunnyfall/kits/bfKits.js';   // BF-KIT1\n",
  "import { stepBfKits } from '../bunnyfall/kits/bfKits.js';   // BF-KIT1\n" +
  "import { stepGuard as bfStepGuard } from '../bunnyfall/renaissance/shieldGuard.js';   // BF-REN1\n" +
  "import { stepFullDraw as bfStepFullDraw } from '../bunnyfall/renaissance/fullDraw.js';   // BF-REN1\n",
  'rig imports the guard and the full-draw cue');
edit('src/combat/weapon/weaponRig.js', "bfStepGuard(entity, {",
  "      stepBfKits(entity, playerWeapon, dt, tc.cam?.feet ?? null, tc.cam?.yaw ?? 0, () => technique?.motor?.() ?? null);   // BF-KIT1: kit timers, bleeds, Focus, Momentum\n",
  "      stepBfKits(entity, playerWeapon, dt, tc.cam?.feet ?? null, tc.cam?.yaw ?? 0, () => technique?.motor?.() ?? null);   // BF-KIT1: kit timers, bleeds, Focus, Momentum\n" +
  "      bfStepGuard(entity, { want: !!actionDown?.('Guard') || touchHeld('Guard'), able: !paralyzed && !climbing && !playerWeapon.sheathed && playerWeapon.machine.state === 'Idle' && !fpsSpellCasting.isPlayingAnim && (entity?.equipCountdown ?? 0) <= 0, dt });   // BF-REN1: the shield guard\n" +
  "      bfStepFullDraw(playerWeapon, audio);   // BF-REN1: a bow's full draw creaks and flashes the crosshair\n",
  'rig steps the guard and the full-draw cue');
edit('src/systems/modSettings.js', "BF-REN1: on by default",
  "      'Modules.Recoil': Object.freeze({\n        default: false,\n        get description() {\n          return t(\n            'mods.shieldWidget.Modules.Recoil.description',",
  "      'Modules.Recoil': Object.freeze({\n        default: true,   // BF-REN1: on by default, so the shield's share of a blow is seen and heard (Bunnyfall 0.2.239)\n        get description() {\n          return t(\n            'mods.shieldWidget.Modules.Recoil.description',",
  'shield recoil on by default');
edit('src/systems/modSettings.js', "default: 3,   // BF-REN1",
  "      'Recoil.Condition': Object.freeze({\n        default: 2,",
  "      'Recoil.Condition': Object.freeze({\n        default: 3,   // BF-REN1: Any Hit",
  'shield recoils on any hit');
// the crosshair: flash and guard bars (classic HUD)
edit('src/ui/hud/hudCrosshair.js', "bfCrosshairFlashing()",
  "      const arm = CROSSHAIR_ARM * scale, th = CROSSHAIR_THICK * scale;\n      const quad = (x, y, w, h) => renderer.drawScreenQuad(null, { x, y, w, h }, undefined, CROSSHAIR_COLOR);\n      quad(cx - arm, cy - th / 2, arm * 2, th);\n      quad(cx - th / 2, cy - arm, th, arm * 2);\n",
  "      const bfFlash = bfCrosshairFlashing();   // BF-REN1: a bow's full draw\n" +
  "      const arm = (CROSSHAIR_ARM + (bfFlash ? 1 : 0)) * scale, th = CROSSHAIR_THICK * scale;\n" +
  "      const quad = (x, y, w, h) => renderer.drawScreenQuad(null, { x, y, w, h }, undefined, bfFlash ? BF_FLASH_COLOR : CROSSHAIR_COLOR);\n" +
  "      quad(cx - arm, cy - th / 2, arm * 2, th);\n      quad(cx - th / 2, cy - arm, th, arm * 2);\n" +
  "      const bfGuard = bfCrosshairGuard();   // BF-REN1: the raised shield guard's two bars\n" +
  "      if (bfGuard.up) {\n" +
  "        const gap = (CROSSHAIR_ARM + 3) * scale, len = (CROSSHAIR_ARM + 2) * scale;\n" +
  "        for (const side of [-1, 1]) renderer.drawScreenQuad(null, { x: cx + side * gap - th / 2, y: cy - len, w: th, h: len * 2 }, undefined, bfGuard.parry ? BF_FLASH_COLOR : BF_GUARD_COLOR);\n" +
  "      }\n",
  'crosshair flash and guard bars');
edit('src/ui/hud/hudCrosshair.js', "import { crosshairFlashing as bfCrosshairFlashing",
  "import { drawText, measureText } from '../text.js';\n",
  "import { drawText, measureText } from '../text.js';\n" +
  "import { crosshairFlashing as bfCrosshairFlashing, crosshairGuard as bfCrosshairGuard, CROSSHAIR_FLASH_COLOR as BF_FLASH_COLOR, CROSSHAIR_GUARD_COLOR as BF_GUARD_COLOR } from '../../combat/bunnyfall/renaissance/bfReticle.js';   // BF-REN1\n",
  'crosshair imports the marks');
// the Guard action, its touch button and the switches
edit('src/systems/inputActions.js', "// BF-REN1: raise the shield",
  "  'Ability8',   // BF-UTIL1: the utility ability\n",
  "  'Ability8',   // BF-UTIL1: the utility ability\n" +
  "  'Guard',   // BF-REN1: raise the shield (hold; raise it just before a blow to parry)\n",
  'Guard action');
edit('src/systems/inputActions.js', "'Guard',   // BF-REN1: yields",
  "  'Ability8',   // BF-UTIL1: yields\n",
  "  'Guard',   // BF-REN1: yields\n  'Ability8',   // BF-UTIL1: yields\n",
  'Guard yields its key');
edit('src/systems/inputActions.js', "['Guard', 'Raise shield",
  "    ['Ability8', 'Utility ability'],   // BF-UTIL1\n",
  "    ['Ability8', 'Utility ability'],   // BF-UTIL1\n" +
  "    ['Guard', 'Raise shield (hold; just before a blow to parry)'],   // BF-REN1\n",
  'Guard label');
edit('src/ui/touch/touchButtons.js', "{ id: 'Guard'",
  "  { id: 'Ability8', label: 'Utility ability', glyph: 'U', kind: 'hold', w: 52 },   // BF-UTIL1\n",
  "  { id: 'Ability8', label: 'Utility ability', glyph: 'U', kind: 'hold', w: 52 },   // BF-UTIL1\n" +
  "  { id: 'Guard', label: 'Raise shield', glyph: 'G', kind: 'hold', w: 52 },   // BF-REN1\n",
  'touch button G');
edit('src/systems/uiPrefs.js', 'bfShieldGuard:',
  "  bfKits: true,   // BF-KIT1: Bunnyfall's weapon kits and short-blade seals (combat/bunnyfall/kits/)\n",
  "  bfKits: true,   // BF-KIT1: Bunnyfall's weapon kits and short-blade seals (combat/bunnyfall/kits/)\n" +
  "  bfShieldGuard: true,   // BF-REN1: Bunnyfall's shield guard and parry (the Guard key)\n" +
  "  bfSpellTells: true,   // BF-REN1: enemy spells wind up first (with Enhanced AI)\n" +
  "  bfFoeTells: true,   // BF-REN1: every creature telegraphs; beasts and brutes from level 1, blades from 5\n" +
  "  bfFullDrawCue: true,   // BF-REN1: a bow's full draw creaks and flashes the crosshair\n",
  'Bunnyfall 0.2.239 settings');
edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfShieldGuard'",
  "  out.push(prefRow('bfKits', 'Bunnyfall weapon kits',   // BF-KIT1\n",
  "  out.push(prefRow('bfShieldGuard', 'Bunnyfall shield guard',   // BF-REN1\n" +
  "    'Hold the Guard key (G on Android) with a shield and your weapon drawn: the shield takes most of a blow. Raise it just before a blow lands to parry (not the red hatched ones).'));\n" +
  "  out.push(prefRow('bfSpellTells', 'Bunnyfall spell wind-ups',   // BF-REN1\n" +
  "    'With Enhanced AI, an enemy spell is shown as a line on the ground before it is cast. Hit or knock the caster back to cancel it; step out of a touch spell.'));\n" +
  "  out.push(prefRow('bfFoeTells', 'Bunnyfall telegraphs for every creature',   // BF-REN1\n" +
  "    'Every monster shows its heavy attacks before they land: beasts and brutes from level 1, armed foes from level 5, a little slower below level 5.'));\n" +
  "  out.push(prefRow('bfFullDrawCue', 'Bow full-draw cue',   // BF-REN1\n" +
  "    'A drawn bow creaks and the crosshair flashes when the draw reaches full power.'));\n" +
  "  out.push(prefRow('bfKits', 'Bunnyfall weapon kits',   // BF-KIT1\n",
  'Bunnyfall 0.2.239 rows in Controls');

// ---------------------------------------------------------------- one Block button (kit 64)
say('\nOne Block button: with a shield it is the Bunnyfall guard, without one the game\'s block:');
copyTree('src/combat/bunnyfall/renaissance');
edit('src/combat/weapon/weaponRig.js', "import { bfBlockIsGuard }",
  "import { stepGuard as bfStepGuard } from '../bunnyfall/renaissance/shieldGuard.js';   // BF-REN1\n",
  "import { stepGuard as bfStepGuard } from '../bunnyfall/renaissance/shieldGuard.js';   // BF-REN1\n" +
  "import { bfBlockIsGuard } from '../bunnyfall/renaissance/shieldGuard.js';   // BF-REN2\n",
  'rig imports the one-button rule');
edit('src/combat/weapon/weaponRig.js', "bfBlockIsGuard(entity) && (blockHeld",
  "want: !!actionDown?.('Guard') || touchHeld('Guard'), able:",
  "want: !!actionDown?.('Guard') || touchHeld('Guard') || (bfBlockIsGuard(entity) && (blockHeld ? !!blockHeld() : !!actionDown?.('BlockParry'))), able:",
  'the Block key raises the shield guard');
if (read('src/combat/weapon/weaponRig.js').includes("        inputHeld: blkInputHeld,\n"))   // KIT112: 0.8.9 reads the Block key once, as blkInputHeld (Tactical Spellcasting)
  edit('src/combat/weapon/weaponRig.js', "bfBlockIsGuard(entity) ? false",
    "        inputHeld: blkInputHeld,\n",
    "        inputHeld: bfBlockIsGuard(entity) ? false : blkInputHeld,   // BF-REN2: with a shield the Block key is the Bunnyfall guard\n",
    "the game's block stands down while the shield guards");
else
edit('src/combat/weapon/weaponRig.js', "bfBlockIsGuard(entity) ? false",
  "        inputHeld: blockHeld ? !!blockHeld() : !!actionDown?.('BlockParry'),\n",
  "        inputHeld: bfBlockIsGuard(entity) ? false : (blockHeld ? !!blockHeld() : !!actionDown?.('BlockParry')),   // BF-REN2: with a shield the Block key is the Bunnyfall guard\n",
  "the game's block stands down while the shield guards");

// ---------------------------------------------------------------- the guard on the stamina pips (kit 65)
say('\nThe shield guard shows on the game\'s stamina pips:');
copyTree('src/combat/bunnyfall/renaissance');
edit('src/combat/activeBlock.js', "export function setBlockPipSource(",
  "export const activeBlockOn = () => getPref('activeBlock') !== false;\n",
  "export const activeBlockOn = () => getPref('activeBlock') !== false;\n" +
  "// BF-REN3: another guard may show on these pips (combat/bunnyfall/renaissance/shieldGuard.js guardPips): a function of\n" +
  "// the player giving { pips, fill 0..1, alpha, parry, broken } while it is in play, else null\n" +
  "let _bfPipSource = null;\n" +
  "export function setBlockPipSource(fn) { _bfPipSource = typeof fn === 'function' ? fn : null; }\n",
  'the pips take another guard');
edit('src/combat/activeBlock.js', "bfPips = _bfPipSource ? _bfPipSource(entity) : null;",
  "  if (!activeBlockOn() || cursorActive) return;\n  if (!_state.active && _state.hudFade <= 0 && !isRiposteReady()) return;\n",
  "  let bfPips = null;\n  try { bfPips = _bfPipSource ? _bfPipSource(entity) : null; } catch { bfPips = null; }   // BF-REN3: the shield guard's pips\n" +
  "  if ((!activeBlockOn() && !bfPips) || cursorActive) return;\n  if (!bfPips && !_state.active && _state.hudFade <= 0 && !isRiposteReady()) return;\n",
  'the pips draw for the guard');
edit('src/combat/activeBlock.js', "bfPips?.pips ??",
  "  const pips = _state.profile?.pips ?? 3;\n",
  "  const pips = bfPips?.pips ?? _state.profile?.pips ?? 3;\n",
  'the guard sets the pip count');
edit('src/combat/activeBlock.js', "bfPips ? bfPips.fill :",
  "  const fatRatio = entity ? Math.max(0, Math.min(1, (Number(entity.fatigue) || 0) / maxF)) : 1;\n",
  "  const fatRatio = bfPips ? bfPips.fill : entity ? Math.max(0, Math.min(1, (Number(entity.fatigue) || 0) / maxF)) : 1;\n",
  'the guard fills the pips');
edit('src/combat/activeBlock.js', "bfPips ? bfPips.alpha :",
  "  const alpha = _state.active ? 1 : Math.max(0, Math.min(1, _state.hudFade / HUD_FADE_S));\n",
  "  const alpha = bfPips ? bfPips.alpha : _state.active ? 1 : Math.max(0, Math.min(1, _state.hudFade / HUD_FADE_S));\n",
  'the guard fades the pips');
edit('src/combat/activeBlock.js', "bfPips ? !!bfPips.parry :",
  "  const parryHot = (_state.active && _state.parryRemaining > 0) || _state.flashTimer > 0 || isRiposteReady();\n  const brokenHot = _state.flashTimer < 0;\n",
  "  const parryHot = bfPips ? !!bfPips.parry : (_state.active && _state.parryRemaining > 0) || _state.flashTimer > 0 || isRiposteReady();\n" +
  "  const brokenHot = bfPips ? !!bfPips.broken : _state.flashTimer < 0;\n",
  'the guard colours the pips');
edit('src/combat/weapon/weaponRig.js', "import { guardPips as bfGuardPips",
  "import { bfBlockIsGuard } from '../bunnyfall/renaissance/shieldGuard.js';   // BF-REN2\n",
  "import { bfBlockIsGuard } from '../bunnyfall/renaissance/shieldGuard.js';   // BF-REN2\n" +
  "import { guardPips as bfGuardPips, bfGuardUp } from '../bunnyfall/renaissance/shieldGuard.js';   // BF-REN3\n" +
  "import { setBlockPipSource as bfSetBlockPipSource } from '../activeBlock.js';   // BF-REN3\n" +
  "try { bfSetBlockPipSource(bfGuardPips); } catch { queueMicrotask(() => bfSetBlockPipSource(bfGuardPips)); }   // BF-REN3: the shield guard shows on the stamina pips\n",
  'rig hands the pips to the guard');
edit('src/combat/weapon/weaponRig.js', "blk.blocking || bfGuardUp()",
  "      if (shieldOn()) shield.setManualBlock?.(blk.blocking, bv.recoil, bv.shove);\n",
  "      if (shieldOn()) shield.setManualBlock?.(blk.blocking || bfGuardUp(), bv.recoil, bv.shove);   // BF-REN3: the shield rises for the guard too\n",
  'the shield rises for the guard');

// ---------------------------------------------------------------- Active Block rules for the one Block button (kit 66)
say('\nActive Block (gloomWOLF) rules for the one Block button:');
copyTree('src/combat/bunnyfall');
edit('src/combat/activeBlock.js', "import * as bfAB from",
  "import { isLocalPlayerTarget } from '../characters/enemy/enemyTargets.js';\n",
  "import { isLocalPlayerTarget } from '../characters/enemy/enemyTargets.js';\n" +
  "import * as bfAB from './bunnyfall/activeBlockRules.js';   // BF-AB1: gloomWOLF's Active Block rules\n",
  'block imports the Active Block rules');
edit('src/combat/activeBlock.js', "bfAB.abGuardKind(entity, weapon, shield",
  "  if (shield?.isShield) {\n",
  "  if (bfAB.abRulesOn()) {   // BF-AB1: who can block, and the 0.40 s parry, by Active Block's rules\n" +
  "    bfAB.bindAbPlayer(entity);\n" +
  "    const kind = bfAB.abGuardKind(entity, weapon, shield, !!weapon && isTwoHandedMelee(weapon));\n" +
  "    return kind ? bfAB.abProfile(kind, shield, BLOCK_PROFILES) : null;\n" +
  "  }\n" +
  "  if (shield?.isShield) {\n",
  'who can block, by the rules');
edit('src/combat/activeBlock.js', "bfAB.bindAbBlocking(",
  "export const isPlayerBlocking = () => activeBlockOn() && _state.active;\n",
  "export const isPlayerBlocking = () => activeBlockOn() && _state.active;\n" +
  "bfAB.bindAbBlocking(isPlayerBlocking);   // BF-AB1: the slower step while the guard is up\n",
  'the slow step reads the block');
edit('src/combat/activeBlock.js', "bfAB.abDeflectOn() && activeBlockOn()",
  "  if (!activeBlockOn() || !_state.active || !(damage > 0) || !playerEntity) {\n",
  "  if (bfAB.abDeflectOn() && activeBlockOn() && _state.active && playerEntity && !(damage > 0)   // BF-AB1: a frontal miss on the raised guard\n" +
  "      && !isRearAttack(attackerPos, playerPos, playerYaw) && !(bfAB.abArcOn() && bfAB.abOutsideArc(attackerPos, playerPos, playerYaw))) {\n" +
  "    showWord('Deflected!', 'word');\n" +
  "    _state.hudFade = HUD_FADE_S;\n" +
  "  }\n" +
  "  if (!activeBlockOn() || !_state.active || !(damage > 0) || !playerEntity) {\n",
  'Deflected! on a frontal miss');
edit('src/combat/activeBlock.js', "bfAB.abOutsideArc(attackerPos, playerPos, playerYaw)) return",
  "  const rear = isRearAttack(attackerPos, playerPos, playerYaw);\n",
  "  const rear = isRearAttack(attackerPos, playerPos, playerYaw);\n" +
  "  if (bfAB.abArcOn() && bfAB.abOutsideArc(attackerPos, playerPos, playerYaw)) return { handled: false, damage, outcome: 'none', staggered: false, guardBroken: false };   // BF-AB1: the 160-degree front\n",
  'flank and rear blows pass the guard');
edit('src/combat/activeBlock.js', "bfAB.abRulesOn() ? bfAB.abReduction(",
  "  const effReduction = rear ? profile.reduction * 0.5 : profile.reduction;\n",
  "  const effReduction = bfAB.abRulesOn() ? bfAB.abReduction(playerEntity, profile.abKind ?? 'shield', weapon, shield) * (rear ? 0.5 : 1)   // BF-AB1: gear + body, capped 55%\n" +
  "    : rear ? profile.reduction * 0.5 : profile.reduction;\n",
  'the guard keeps off gear + body');
edit('src/combat/activeBlock.js', "bfAB.abFatigueMult(playerEntity)",
  "  const fatigueCost = Math.max(1, Math.round(maxF * profile.fatigueScale * (0.65 + dmgRatio) * (rear ? 2 : 1)));\n",
  "  const fatigueCost = Math.max(bfAB.abRulesOn() ? 0 : 1, Math.round(maxF * profile.fatigueScale * (0.65 + dmgRatio) * (rear ? 2 : 1)\n" +
  "    * (bfAB.abRulesOn() ? bfAB.abFatigueMult(playerEntity) : 1)));   // BF-AB1: Endurance cuts it, 1% a point\n",
  'Endurance cuts the fatigue');
edit('src/combat/activeBlock.js', "!(bfAB.abArcOn() && bfAB.abOutsideArc(attackerPos, playerPos, playerYaw));\n}",
  "  return !isRearAttack(attackerPos, playerPos, playerYaw);\n}",
  "  return !isRearAttack(attackerPos, playerPos, playerYaw) && !(bfAB.abArcOn() && bfAB.abOutsideArc(attackerPos, playerPos, playerYaw));\n}",
  'no parry outside the front');
edit('src/systems/uiPrefs.js', 'bfActiveBlockRules:',
  "  bfShieldGuard: true,   // BF-REN1: Bunnyfall's shield guard and parry (the Guard key)\n",
  "  bfShieldGuard: true,   // BF-REN1: Bunnyfall's shield guard and parry (the Guard key)\n" +
  "  bfActiveBlockRules: true,   // BF-AB1: gloomWOLF's Active Block rules for the one Block button (stands the Bunnyfall guard down)\n" +
  "  bfBlockArc: true,   // BF-AB1: the guard covers a 160-degree front\n" +
  "  bfBlockSlow: true,   // BF-AB1: 50% slower while blocking (Running skill offsets)\n" +
  "  bfBlockDeflect: true,   // BF-AB1: Deflected! on a frontal miss\n",
  'Active Block settings');
edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfActiveBlockRules'",
  "  out.push(prefRow('bfShieldGuard', 'Bunnyfall shield guard',   // BF-REN1\n",
  "  out.push(prefRow('bfActiveBlockRules', 'Active Block rules (one Block button)',   // BF-AB1\n" +
  "    'gloomWOLF\\'s Active Block: block with a shield, a two-hander, two weapons or bare fists; parry 0.4 s before the blow; the guard keeps off gear + Strength + Dodging (up to 55%); Endurance cuts the fatigue. Off: the game\\'s block, and the Bunnyfall shield guard with a shield.'));\n" +
  "  out.push(prefRow('bfBlockArc', 'Block: 160-degree front', 'Blows from the side or behind pass your guard.'));   // BF-AB1\n" +
  "  out.push(prefRow('bfBlockSlow', 'Block: slower while blocking', 'Move 50% slower with the guard up; Running skill takes it back.'));   // BF-AB1\n" +
  "  out.push(prefRow('bfBlockDeflect', 'Block: Deflected!', 'A frontal blow that misses your raised guard says Deflected!'));   // BF-AB1\n" +
  "  out.push(prefRow('bfShieldGuard', 'Bunnyfall shield guard',   // BF-REN1\n",
  'Active Block rows in Controls');

// Kit 68: OFFLINE OBLIVION GATES - in a single-player game the gate rises on the game's own clock (omen 17:00, risen
// 19:00, open 20:00-22:00, the Wrath at midnight), and its Burning Court's fight runs on this device
// (src/systems/gate/solo/soloGateRoom.js - the relay's gate room, the same boss brain). Pref bfSoloGates (default on).
copyTree('src/systems/gate/solo');
{
  const W = 'src/scenes/world.js';
  edit(W, "import { createSoloGateRoom, soloSub } from '../systems/gate/solo/soloGateRoom.js';",
    "import { createGateCourt, courtSaySeconds } from './gate/gateCourt.js';",
    "import { createSoloGateRoom, soloSub } from '../systems/gate/solo/soloGateRoom.js';   // BF-GATES1: offline Oblivion Gates\n" +
    "import { createGateCourt, courtSaySeconds } from './gate/gateCourt.js';",
    'gates: import the solo room');
  edit(W, "const _soloGates = ",
    "  let _sharedOffsetMs = 0;   // the relay's clock minus this machine's",
    "  // BF-GATES1: OFFLINE GATES - a single-player game's gate on the game's own clock (the gate law is game minutes, so the\n" +
    "  // game's clock read as the relay-clock instant the online world would read it at); the court's fight on this device\n" +
    "  const _soloGates = !params.has('online') && getPref('bfSoloGates') !== false;\n" +
    "  const gateNowMs = () => (_soloGates ? Math.floor(wallMsForClassicMinutes(worldMinutes())) : Date.now() + _sharedOffsetMs);\n" +
    "  let _sharedOffsetMs = 0;   // the relay's clock minus this machine's",
    'gates: the game clock');
  edit(W, "(params.has('online') || _soloGates) ? createGateLink(",
    "  const gateLink = params.has('online') ? createGateLink({\n    now: () => Date.now() + _sharedOffsetMs,",
    "  const gateLink = (params.has('online') || _soloGates) ? createGateLink({\n    now: () => gateNowMs(),   // BF-GATES1",
    'gates: the court link offline');
  edit(W, "const soloGateRoom = ",
    "  let _gateInFor = -1;",
    "  let _gateInFor = -1;\n" +
    "  // BF-GATES1: the relay's gate room, on this device - the court's blows answered by the same boss brain\n" +
    "  const soloGateRoom = _soloGates && gateLink ? createSoloGateRoom({\n" +
    "    now: gateNowMs, word: (g) => gateLink.word(g),\n" +
    "    pos: () => (playerSpawned && modes?.gateArenaDay?.() != null ? player.pos : null),\n" +
    "    dead: () => !(playerEntity.health > 0), level: () => playerEntity.level ?? 1, name: () => String(playerEntity.name ?? 'You'),\n" +
    "    sub: () => soloSub(characterIdOf(playerEntity)),\n" +
    "    store: (() => { try { return globalThis.localStorage ?? null; } catch { return null; } })(),\n" +
    "  }) : null;\n" +
    "  const gateSend = (fr) => (soloGateRoom ? soloGateRoom.send(fr) : !!online?.sendGate?.(fr));   // BF-GATES1\n",
    'gates: the solo room');
  edit(W, "now: () => gateNowMs(), door: () => online?.busyAt",
    "    now: () => Date.now() + _sharedOffsetMs, door: () => online?.busyAt ?? null,",
    "    now: () => gateNowMs(), door: () => online?.busyAt ?? null,   // BF-GATES1",
    'gates: the court clock');
  edit(W, "send: (hit) => gateSend({ k: 'hit'",
    "    send: (hit) => !!online?.sendGate?.({ k: 'hit', ...hit }),",
    "    send: (hit) => gateSend({ k: 'hit', ...hit }),   // BF-GATES1",
    'gates: blows to the room');
  edit(W, "sendCrystal: (hit) => gateSend(",
    "    sendCrystal: (hit) => !!online?.sendGate?.({ k: 'xhit', ...hit }),",
    "    sendCrystal: (hit) => gateSend({ k: 'xhit', ...hit }),   // BF-GATES1",
    'gates: crystal blows to the room');
  edit(W, "sendHost: (hit) => gateSend(",
    "    sendHost: (hit) => !!online?.sendGate?.({ k: 'ahit', ...hit }),",
    "    sendHost: (hit) => gateSend({ k: 'ahit', ...hit }),   // BF-GATES1",
    'gates: host blows to the room');
  edit(W, "me: () => online?.name ?? (soloGateRoom ?",
    "    me: () => online?.name ?? null,   // GATE-UX",
    "    me: () => online?.name ?? (soloGateRoom ? String(playerEntity.name ?? 'You').slice(0, 24) : null),   // BF-GATES1; GATE-UX",
    'gates: my row of the chart');
  edit(W, "arsenalSeams(player, () => online ?? soloGateRoom?.peer",
    "    ...arsenalSeams(player, () => online, BLOW_PUSH_DECAY),",
    "    ...arsenalSeams(player, () => online ?? soloGateRoom?.peer ?? null, BLOW_PUSH_DECAY),   // BF-GATES1: my peer id in a solo court",
    'gates: my peer id');
  edit(W, "(params.has('online') || _soloGates) ? createGateLanes(",
    "  const gateOmen = params.has('online') ? createGateLanes({\n    omen: {\n      now: () => Date.now() + _sharedOffsetMs,",
    "  const gateOmen = (params.has('online') || _soloGates) ? createGateLanes({\n    omen: {\n      now: () => gateNowMs(),   // BF-GATES1",
    'gates: the omen offline');
  edit(W, "ready: () => { if (_soloGates) { warmGateScan();",
    "      ready: () => { if (!online?.clockRead) { _omenClockAt = null; return false; }",
    "      ready: () => { if (_soloGates) { warmGateScan(); return !!_gateScan; } if (!online?.clockRead) { _omenClockAt = null; return false; }",
    'gates: the omen ready offline once the site scan is done');
  edit(W, "gateAt(gateNowMs()).day",
    "    const day = gateAt(Date.now() + _sharedOffsetMs).day;",
    "    const day = gateAt(gateNowMs()).day;   // BF-GATES1",
    'gates: the clearing');
  edit(W, "courtDay != null && gateNowMs() >= gateTimes(courtDay)",
    "    if (courtDay != null && Date.now() + _sharedOffsetMs >= gateTimes(courtDay).wrathAt + GATE_COLLAPSE_MS) {",
    "    if (courtDay != null && gateNowMs() >= gateTimes(courtDay).wrathAt + GATE_COLLAPSE_MS) {   // BF-GATES1",
    'gates: the collapse');
  edit(W, "soloGateRoom?.tick(courtDay)",
    "    try { gateCourt?.frame(); } catch (e) { console.warn('[gate] court', e?.message ?? e); }   // WB4: the fight on this screen",
    "    try { soloGateRoom?.tick(courtDay); } catch (e) { console.warn('[solo gate] tick', e?.message ?? e); }   // BF-GATES1: the room's beat\n" +
    "    try { gateCourt?.frame(); } catch (e) { console.warn('[gate] court', e?.message ?? e); }   // WB4: the fight on this screen",
    'gates: the solo room ticks');
  edit(W, "_courtScore.want(gateLink?.state?.() ?? null, gateNowMs())",
    "_courtScore.want(gateLink?.state?.() ?? null, Date.now() + _sharedOffsetMs)",
    "_courtScore.want(gateLink?.state?.() ?? null, gateNowMs())",
    'gates: the court music');
  edit(W, "    now: () => gateNowMs(),   // BF-GATES1: the pool",
    "    now: () => Date.now() + _sharedOffsetMs,\n    feet: () => (walkMode && playerSpawned ? player.feetAt() : null),",
    "    now: () => gateNowMs(),   // BF-GATES1: the pool\n    feet: () => (walkMode && playerSpawned ? player.feetAt() : null),",
    'gates: the gate in the world');
  edit(W, "ready: () => _soloGates || !!online?.gateOk",
    "    ready: () => !!online?.gateOk,   // WB3b",
    "    ready: () => _soloGates || !!online?.gateOk,   // BF-GATES1; WB3b",
    'gates: the gate stands offline');
  edit(W, "// SOLO-RITE: in single player too, its word answered here",
    "  const riteHost = gateOmen ? createRiteHost({",
    "  const riteHost = gateOmen ? createRiteHost({   // SOLO-RITE: in single player too, its word answered here",
    'gates: the rite in single player too');
  edit(W, "const sigilBroker = gateOmen && params.has('online') ?",
    "  const sigilBroker = gateOmen ? createSigilBroker({",
    "  const sigilBroker = gateOmen && params.has('online') ? createSigilBroker({   // BF-GATES1: the Broker stays online",
    'gates: no broker offline');
  edit(W, "_gateFloor.none, gateNowMs(),",
    "courtArenaAt(_courtArena, gateLink?.state()?.xa ?? _gateFloor.none, Date.now() + _sharedOffsetMs,",
    "courtArenaAt(_courtArena, gateLink?.state()?.xa ?? _gateFloor.none, gateNowMs(),",
    'gates: the arena floor');
  edit(W, "_gateFloor.now = gateNowMs();",
    "_gateFloor.now = Date.now() + _sharedOffsetMs; return _gateFloor;",
    "_gateFloor.now = gateNowMs(); return _gateFloor;",
    'gates: the walkways');
  edit(W, "gateRefusal: (g) => (!_soloGates && (",
    "    gateRefusal: (g) => (!online?.gateOk || online?.terminal || (!!gatePortentsOf(g.day) && !online?.portentsOk) ? GATE_TEXT.notYet",
    "    gateRefusal: (g) => (!_soloGates && (!online?.gateOk || online?.terminal || (!!gatePortentsOf(g.day) && !online?.portentsOk)) ? GATE_TEXT.notYet   // BF-GATES1",
    'gates: the door offline');
  edit(W, "!gateAdmits(g.day, gateNowMs())",
    "        : !gateAdmits(g.day, Date.now() + _sharedOffsetMs) ? GATE_TEXT.sealed : null),",
    "        : !gateAdmits(g.day, gateNowMs()) ? GATE_TEXT.sealed : null),",
    'gates: sealed by the game clock');
  edit(W, "gateStorm.tick({ sharedMs: gateNowMs(),",
    "gateStorm.tick({ sharedMs: Date.now() + _sharedOffsetMs,",
    "gateStorm.tick({ sharedMs: gateNowMs(),",
    'gates: the storm');
  edit(W, "localTime: _soloGates ?",
    "      localTime: eventLocalTime,",
    "      localTime: _soloGates ? (m) => `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}` : eventLocalTime,   // BF-GATES1: game time offline",
    'gates: the omen speaks in game time');
  edit(W, "globalThis.__dffSoloGates = _soloGates;",
    "  const gateNowMs = () => (_soloGates ?",
    "  globalThis.__dffSoloGates = _soloGates;   // BF-GATES1: the omen's lines say game time, not \"your time\"\n  const gateNowMs = () => (_soloGates ?",
    'gates: the flag for the omen');
  for (const [n, line] of [['omen', "Dagon's faithful open a breach at ${at} your time.`;"], ['open', "The Covenant seals it at ${at} your time.`;"], ['seal', "It collapses at ${at} your time.`;"]]) {
    const solo = line.replace(' your time.`', "${globalThis.__dffSoloGates ? '' : ' your time'}.`");
    edit('src/systems/gate/gateOmen.js', solo, line, solo, `gates: ${n} line in game time`);
  }
  edit('src/systems/uiPrefs.js', 'bfSoloGates:',
    "  bfBlockDeflect: true,   // BF-AB1: Deflected! on a frontal miss\n",
    "  bfBlockDeflect: true,   // BF-AB1: Deflected! on a frontal miss\n" +
    "  bfSoloGates: true,   // BF-GATES1: Oblivion Gates in single player, on the game's clock\n",
    'gates: the setting');
  edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfSoloGates'",
    "  out.push(prefRow('bfBlockDeflect', 'Block: Deflected!', 'A frontal blow that misses your raised guard says Deflected!'));   // BF-AB1\n",
    "  out.push(prefRow('bfBlockDeflect', 'Block: Deflected!', 'A frontal blow that misses your raised guard says Deflected!'));   // BF-AB1\n" +
    "  out.push(prefRow('bfSoloGates', 'Oblivion Gates in single player', 'A gate rises every game day at 19:00, opens 20:00-22:00, and closes at midnight. Takes effect when you next load the game.'));   // BF-GATES1\n",
    'gates: the setting row');
}

// Kit 70: "Ported by Vishesh" under the game's name on the title, the main menu and the menu's home mark.
edit('src/ui/brandMark.js', 'brand-byline',
  "    text.textContent = brandLogoAlt();\n    return text;",
  "    text.textContent = brandLogoAlt();\n" +
  "    const by = doc.createElement('span');   // KIT70: the port's byline, under the name\n" +
  "    by.className = 'brand-byline';\n" +
  "    by.textContent = 'Ported by Vishesh';\n" +
  "    by.style.cssText = 'display:block;font-size:0.3em;line-height:1.3;margin-top:0.25em;letter-spacing:0.08em;opacity:0.85;font-family:Georgia,serif;font-style:italic;text-shadow:inherit';\n" +
  "    text.append(by);\n" +
  "    return text;",
  'byline under the game name');

// Kit 71: in the Android app the gameplay HUD starts at 80% (Settings > Interface > Gameplay HUD scale still sets it).
edit('src/systems/uiPrefs.js', 'KIT71',
  "  hudScale: 1,\n",
  "  hudScale: globalThis.DffAndroid ? 0.8 : 1,   // KIT71: a phone's HUD starts smaller\n",
  'Android HUD 80%');

// Kit 73: PLACE ANYWHERE (inspired by The Long Road's placement mode) - camp pieces used from the pack are set down
// outdoors where the player aims them (src/systems/gear/placeGear.js), as storage piles wearing the piece's picture.
copyTree('src/systems/gear');
{
  const C = 'src/scenes/camps.js';
  edit(C, "from '../systems/gear/placeGear.js'",
    "import { hasBag } from '../net/bagLaw.js';",
    "import { hasBag } from '../net/bagLaw.js';\nimport { isGearItem, beginGearPlacement, tickGear, gearLights } from '../systems/gear/placeGear.js';   // KIT73: place anywhere",
    'place anywhere: import');
  edit(C, "  gearHost = null,   // KIT73",
    "  deck = null,\n} = {}) {",
    "  deck = null,\n  gearHost = null,   // KIT73: the world host's door for placed pieces (none underground)\n} = {}) {",
    'place anywhere: the host door');
  edit(C, "if (isGearItem(item)) return beginGearPlacement(",
    "  function placeItem(item, list) {\n    // REST6: the Bedroll and Firewood are uses, not camps",
    "  function placeItem(item, list) {\n" +
    "    if (isGearItem(item)) return beginGearPlacement(item, list, { host: gearHost, camera, probe: groundProbe(collider?.()), place, say });   // KIT73\n" +
    "    // REST6: the Bedroll and Firewood are uses, not camps",
    'place anywhere: the use begins the placing');
  edit(C, "tickGear(gearHost, camera);",
    "  function tick(dt) {\n    const t = now();\n    tendWhileResting(t);",
    "  function tick(dt) {\n    const t = now();\n    tendWhileResting(t);\n    try { tickGear(gearHost, camera); } catch (e) { console.warn('[gear] tick', e?.message ?? e); }   // KIT73",
    'place anywhere: each frame');
  edit(C, "gearLights(gearHost, feet)",
    "    return near.slice(0, CAMP_LIGHTS_MAX).map((c) => adoptLight({ x: c.rec.pos[0], y: c.rec.pos[1] + FIRE_LIGHT_UP, z: c.rec.pos[2], range: FIRE_LIGHT_RANGE }, c.rec));",
    "    const fires = near.slice(0, CAMP_LIGHTS_MAX).map((c) => adoptLight({ x: c.rec.pos[0], y: c.rec.pos[1] + FIRE_LIGHT_UP, z: c.rec.pos[2], range: FIRE_LIGHT_RANGE }, c.rec));\n" +
    "    const gl = gearHost ? gearLights(gearHost, feet) : [];   // KIT73: the placed lanterns, candles and torches\n" +
    "    return gl.length ? fires.concat(gl.map((l) => adoptLight({ x: l.x, y: l.y, z: l.z, range: l.range }, l.key))) : fires;",
    'place anywhere: lights');
  const D = 'src/scenes/droppedLoot.js';
  edit(D, "p.items.length && !p.unsaved && !p.placed)",
    "return piles.filter((p) => p.items.length && !p.unsaved).map((p) => {",
    "return piles.filter((p) => p.items.length && !p.unsaved && !p.placed).map((p) => {   // KIT73: a placed piece is its registry's (systems/gear/placeGear.js)\n      ",
    'place anywhere: not in the world snapshot');
  edit(D, "&& !p.unsaved && !p.placed).map((p) => ({",
    "return piles.filter((p) => (p.items.length || p.container) && p.owner !== 'wild' && !p.unsaved).map((p) => ({",
    "return piles.filter((p) => (p.items.length || p.container) && p.owner !== 'wild' && !p.unsaved && !p.placed).map((p) => ({",
    'place anywhere: not in the scene cache');
  edit(D, "|| p.ghost) return;",
    "      if (!alive(p) || presented(p)) return;",
    "      if (!alive(p) || presented(p) || p.ghost) return;   // KIT73: the placement's ghost is no container",
    'place anywhere: the ghost is not opened');
  edit('src/scenes/world.js', "gearHost: { pool: () => droppedLoot",
    "  const camps = createCamps({\n    renderer, getTexture, uploadRecordFrame, meshes: { getGpuMesh, cpuModels }, entity: playerEntity,\n    hearths: hearthsNear,   // HEARTH1",
    "  const camps = createCamps({\n    renderer, getTexture, uploadRecordFrame, meshes: { getGpuMesh, cpuModels }, entity: playerEntity,\n" +
    "    gearHost: { pool: () => droppedLoot, toNatives: (p) => campToNatives(p), fromNatives: (n) => campFromNatives(n) },   // KIT73: place anywhere, outdoors\n" +
    "    hearths: hearthsNear,   // HEARTH1",
    'place anywhere: the world host');
}

// Kit 74: BUILD AND TRAP - Daggerfall's interior kit pieces (walls, windows, doorways, floors, ceilings, posts, stairs)
// snapped to a grid and solid, player-set traps (bear trap, spikes, caltrops, alarm bell) and a Builder's Hammer, in
// src/systems/gear/placeGear.js (copied above); the world host lends its collider and its models.
{
  const C = 'src/scenes/camps.js';
  edit(C, ["tickGear, gearLights, drawGear }", "tickGear, gearLights, drawGear,"],
    "import { isGearItem, beginGearPlacement, tickGear, gearLights } from '../systems/gear/placeGear.js';   // KIT73: place anywhere",
    "import { isGearItem, beginGearPlacement, tickGear, gearLights, drawGear } from '../systems/gear/placeGear.js';   // KIT73: place anywhere; KIT74: and build",
    'build: import');
  edit(C, "place, say, entity });   // KIT73",
    "    if (isGearItem(item)) return beginGearPlacement(item, list, { host: gearHost, camera, probe: groundProbe(collider?.()), place, say });   // KIT73",
    "    if (isGearItem(item)) return beginGearPlacement(item, list, { host: gearHost, camera, probe: groundProbe(collider?.()), place, say, entity });   // KIT73",
    'build: the hammer packs into the pack');
  edit(C, "drawGear(gearHost, r, camera?.()?.feet)",
    "  function draw(r = renderer, texRemap = null, cull = null) {\n    if (!_tent?.gpu || !r?.drawMesh) return 0;",
    "  function draw(r = renderer, texRemap = null, cull = null) {\n" +
    "    if (gearHost) { try { drawGear(gearHost, r, camera?.()?.feet); } catch (e) { console.warn('[gear] draw', e?.message ?? e); } }   // KIT74: the building pieces\n" +
    "    if (!_tent?.gpu || !r?.drawMesh) return 0;",
    'build: drawn in the world pass');
  edit('src/scenes/world.js', ["meshes: { getGpuMesh, cpuModels } },   // KIT74", "// KIT74: the world host lends its collider and models"],
    "    gearHost: { pool: () => droppedLoot, toNatives: (p) => campToNatives(p), fromNatives: (n) => campFromNatives(n) },   // KIT73: place anywhere, outdoors",
    "    gearHost: { pool: () => droppedLoot, toNatives: (p) => campToNatives(p), fromNatives: (n) => campFromNatives(n), collider: () => collider, meshes: { getGpuMesh, cpuModels } },   // KIT74; KIT73: place anywhere, outdoors",
    'build: the world host lends its collider and models');
}

// Kit 77: UNDO KIT 76 (followers) - the user asked to go back to update 75. Kit 76's three world.js edits are put back
// as they were and its files removed; a tree that never had them is left alone.
{
  const UNDO76 = [["src/scenes/world.js", "import { createCrewAshore } from './crewAshore.js';", "import { createCrewAshore } from './crewAshore.js';\nimport { followerParty, followerStood, followerKnocked, setFollowerHost } from '../systems/followers/followers.js';   // KIT76: followers"], ["src/scenes/world.js", "  const championAshore = createCrewAshore({", "  // KIT76: FOLLOWERS - hired sellswords, walked by the same layer as the sworn\n  const followerAshore = createCrewAshore({\n    party: () => (playerSpawned ? followerParty : null),\n    place: () => companionPlace({ crew: false }),\n    leader: () => (playerSpawned ? { feet: [player.pos[0], player.pos[1], player.pos[2]], yaw: cam.yaw, grounded: !!player.grounded && !player.levitating && !player.swimming } : null),\n    now: () => Math.floor(playerTicker.ownMinutes),\n    onKnocked: (c) => followerKnocked(c),\n    onStood: (c, rec) => followerStood(c, rec, playerEntity),\n  });\n  setFollowerHost({ say: (l) => townTalk.say(l), showOverlay: (w) => townTalk.showOverlay(w), Picker: ListPickerWindow, player: () => playerEntity,\n    inTown: () => _mode() === 'interior' || _isPlayerInTownStrict(), townKey: () => { const p = playerTravelPixel(); return `${p.x},${p.y}`; }, minutes: () => worldMinutes() });\n  const championAshore = createCrewAshore({"], ["src/scenes/world.js", "    try { conjurationAshore.frame(); } catch (e) { console.warn('[conjuration] summons', e?.message ?? e); }", "    try { conjurationAshore.frame(); } catch (e) { console.warn('[conjuration] summons', e?.message ?? e); }\n    try { followerAshore.frame(); } catch (e) { console.warn('[followers]', e?.message ?? e); }   // KIT76"]];
  const changed = new Map();
  for (const [file, before, after] of UNDO76) {
    let s = changed.get(file) ?? read(file);
    if (s.includes(after)) { s = s.replace(after, before); changed.set(file, s); console.log('  undo kit 76:', file); }
  }
  for (const [file, s] of changed) write(file, s);
  const dir = path.join(ROOT, 'src/systems/followers');
  if (fs.existsSync(dir)) { fs.rmSync(dir, { recursive: true, force: true }); console.log('  undo kit 76: removed src/systems/followers'); }
}

// Kit 78: ARROWFALL - the player's missed shafts ricochet off walls and tumble down, or shatter
// (src/combat/bunnyfall/arrowfall.js), on top of the game's own stuck arrows (combat/arrowFlight.js STUCK-ARROWS).
{
  const A = 'src/combat/arrowFlight.js';
  edit(A, "from '../combat/bunnyfall/arrowfall.js'",
    "import { monsterVolume } from '../systems/monsterVolume.js';",
    "import { monsterVolume } from '../systems/monsterVolume.js';\nimport { afImpact, afTumble, afFlat, AF } from '../combat/bunnyfall/arrowfall.js';   // KIT78: Arrowfall",
    'arrowfall: import');
  edit(A, "const af = afImpact(m, c, unit, cs.stop);",
    "      if (cs && Number.isFinite(cs.stop)) { this._stick(m, [m.pos[0] + unit[0] * cs.stop, m.pos[1] + unit[1] * cs.stop, m.pos[2] + unit[2] * cs.stop], unit); m.dead = true; continue; }",
    "      if (cs && Number.isFinite(cs.stop)) { const af = afImpact(m, c, unit, cs.stop); if (af === 'bounce') continue; if (af !== 'break') this._stick(m, [m.pos[0] + unit[0] * cs.stop, m.pos[1] + unit[1] * cs.stop, m.pos[2] + unit[2] * cs.stop], m.tumble ? afFlat(unit) : unit); m.dead = true; continue; }   // KIT78: Arrowfall - a skip, a shatter, or the stick",
    'arrowfall: the wall');
  edit(A, "afTumble(m, dt);",
    "      bfBendBolt(m, dt);",
    "      bfBendBolt(m, dt);\n" +
    "      afTumble(m, dt);   // KIT78: a skipped shaft falls\n" +
    "      if (m.tumble && m.tumbleAge > AF.tumbleS) { this._stick(m, [m.pos[0], m.pos[1], m.pos[2]], afFlat(m.dir)); m.dead = true; continue; }",
    'arrowfall: the tumble');
  edit(A, "if (foeImpact && foeTargets && !m.tumble) {",
    "      if (foeImpact && foeTargets) {",
    "      if (foeImpact && foeTargets && !m.tumble) {   // KIT78: a tumbling shaft is spent",
    'arrowfall: a tumbling shaft hurts nothing');
  edit(A, "groundEntry(from, m.pos, c), m.tumble ? afFlat(m.dir) : m.dir)",
    "{ if (from) this._stick(m, groundEntry(from, m.pos, c), m.dir); m.dead = true; }",
    "{ if (from) this._stick(m, groundEntry(from, m.pos, c), m.tumble ? afFlat(m.dir) : m.dir); m.dead = true; }",
    'arrowfall: lying on the ground');
  edit('src/systems/uiPrefs.js', 'bfArrowfall:',
    "  bfSoloGates: true,",
    "  bfArrowfall: true,   // KIT78: missed arrows ricochet and shatter\n  bfSoloGates: true,",
    'arrowfall: the setting');
  edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfArrowfall'",
    "  out.push(prefRow('bfSoloGates',",
    "  out.push(prefRow('bfArrowfall', 'Arrowfall: ricochet and shatter', 'Your missed arrows skip off walls they graze and tumble to the floor, and now and then break on a straight hit.'));   // KIT78\n  out.push(prefRow('bfSoloGates',",
    'arrowfall: the setting row');
}

// Kit 79: the dodge costs a tenth of the stamina and waits three seconds (src/combat/bunnyfall/dodgeCost.js).
{
  const S = 'src/scenes/shared.js';
  edit(S, "dodgeReady: () => { bindDodgeEntity(entity); return dodgeReady(entity); }",
    "    dodged: () => { try { audio.playOneShot(SOUND.SwingLowPitch, 0.35); } catch { } },\n  };\n}",
    "    dodged: () => { dodgeSpent(entity); try { audio.playOneShot(SOUND.SwingLowPitch, 0.35); } catch { } },   // KIT79: paid in stamina\n    dodgeReady: () => { bindDodgeEntity(entity); return dodgeReady(entity); },   // KIT79: three seconds apart, and the stamina to pay\n  };\n}",
    'dodge: the price');
  edit(S, "from '../combat/bunnyfall/dodgeCost.js'",
    "export function motorStats(entity) {",
    "import { dodgeReady, dodgeSpent, bindDodgeEntity } from '../combat/bunnyfall/dodgeCost.js';   // KIT79\nexport function motorStats(entity) {",
    'dodge: import');
  const P = 'src/player/motor.js';
  edit(P, "if (this.stats.dodgeReady?.() === false) { this._dodgeTap = null;",
    "      const d = _dodgeAsk; _dodgeAsk = null;\n",
    "      const d = _dodgeAsk; _dodgeAsk = null;\n      if (this.stats.dodgeReady?.() === false) { this._dodgeTap = null; this._dodgeHeld = keys; return; }   // KIT79: on its cooldown, or too tired\n",
    'dodge: the button waits');
  edit(P, "now - this._dodgeTap.time <= win && this.stats.dodgeReady?.() !== false",
    "      if (this._dodgeTap?.dir === dir && now - this._dodgeTap.time <= win) {",
    "      if (this._dodgeTap?.dir === dir && now - this._dodgeTap.time <= win && this.stats.dodgeReady?.() !== false) {   // KIT79",
    'dodge: the double tap waits');
  // Kit 81: the stamina refill (dodgeCost.js staminaTick), ticked by the motor; the dodge's cost is now 10 points.
  edit(S, "staminaTick: (dt) => {",
    "    dodgeReady: () => { bindDodgeEntity(entity); return dodgeReady(entity); },",
    "    dodgeReady: () => { bindDodgeEntity(entity); return dodgeReady(entity); },\n    staminaTick: (dt) => { bindDodgeEntity(entity); if (getPref('bfStaminaRefill') !== false) staminaTick(entity, dt); },   // KIT81: the stamina refill",
    'stamina: the refill');
  edit(S, "bindDodgeEntity, staminaTick",
    "import { dodgeReady, dodgeSpent, bindDodgeEntity } from '../combat/bunnyfall/dodgeCost.js';",
    "import { dodgeReady, dodgeSpent, bindDodgeEntity, staminaTick } from '../combat/bunnyfall/dodgeCost.js';",
    'stamina: import');
  edit(P, "this.stats.staminaTick?.(Math.min(dt, MAX_FRAME_DT));",
    "    this._captureDodge(input.directions, yaw);   // BF-DODGE\n",
    "    this._captureDodge(input.directions, yaw);   // BF-DODGE\n    this.stats.staminaTick?.(Math.min(dt, MAX_FRAME_DT));   // KIT81: the stamina refill, real time, only on frames the motor runs\n",
    'stamina: tick');
  edit('src/systems/uiPrefs.js', 'bfStaminaRefill:',
    "  bfSoloGates: true,",
    "  bfStaminaRefill: true,   // KIT81: stamina refills on its own\n  bfSoloGates: true,",
    'stamina: the setting');
  edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfStaminaRefill'",
    "  out.push(prefRow('bfSoloGates',",
    "  out.push(prefRow('bfStaminaRefill', 'Stamina refill', 'Stamina climbs back on its own, 2 seconds after you last spent it: empty to full in 180 seconds.'));   // KIT81\n  out.push(prefRow('bfSoloGates',",
    'stamina: the setting row');
  // Update 82: the refill's slower (60 s), and the row says so on a tree that has update 81's wording
  { // the row's wording from update 81 (30 s), 82 (60 s) or 83 (120 s) becomes 180 s
    const M = 'src/ui/enhanced/enhancedMenu.js';
    const was = read(M);
    const now = was.replace(/empty to full in (30|60|120) seconds\./, 'empty to full in 180 seconds.');
    if (now !== was) write(M, now);
  }
}

// Kit 84: STRIKE ANYONE (the user: "allow attack npc citywatch etc"). Under pref bfStrikeAnyone (on by default) the
// player's blows no longer pass the town by: the watch fighting beside the player (a defender), a raid's guards, and
// the street's townsfolk while a fight or a raid is on all take the swing, the arrow and the spell - with the crime
// that comes of it. Off, the game's sparing rules stand (Protect Bystanders, RAID-GUARDS, DISC19-F).
{
  const G = 'src/scenes/cityGuards.js';
  edit(G, "KIT84: strike anyone - a defender",
    "    return !!g?.defender && (getBool('MeleeAttacks', 'MeleeAttackFriendlyProtection') || !!raidHere());",
    "    if (getPref('bfStrikeAnyone') !== false) return false;   // KIT84: strike anyone - a defender takes the swing\n    return !!g?.defender && (getBool('MeleeAttacks', 'MeleeAttackFriendlyProtection') || !!raidHere());",
    'strike anyone: the watch');
  edit(G, "KIT84: strike anyone - a townsperson",
    "    return !!person && (!!raidHere() || (getBool('MeleeAttacks', 'MeleeAttackFriendlyProtection') && !!fightHere()));",
    "    if (getPref('bfStrikeAnyone') !== false) return false;   // KIT84: strike anyone - a townsperson takes the swing\n    return !!person && (!!raidHere() || (getBool('MeleeAttacks', 'MeleeAttackFriendlyProtection') && !!fightHere()));",
    'strike anyone: the townsfolk');
  edit(G, "g.defender && raidHere() && getPref('bfStrikeAnyone') === false) return;",
    "    if (fromPlayer && !peer && g.defender && raidHere()) return;",
    "    if (fromPlayer && !peer && g.defender && raidHere() && getPref('bfStrikeAnyone') === false) return;   // KIT84",
    'strike anyone: the raid door');
  const F = 'src/combat/friendlyFire.js';
  edit(F, "(t.defender === true && getPref('bfStrikeAnyone') === false)",
    "export const sparedByPlayer = (t) => !!t && (t.defender === true || sparedBySwing(t));",
    "export const sparedByPlayer = (t) => !!t && ((t.defender === true && getPref('bfStrikeAnyone') === false) || sparedBySwing(t));   // KIT84: arrows and spells too",
    'strike anyone: shafts and spells');
  edit('src/systems/uiPrefs.js', 'bfStrikeAnyone:',
    "  bfSoloGates: true,",
    "  bfStrikeAnyone: true,   // KIT84: the watch and the townsfolk take the player's blows, fight or raid\n  bfSoloGates: true,",
    'strike anyone: the setting');
  edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfStrikeAnyone'",
    "  out.push(prefRow('bfSoloGates',",
    "  out.push(prefRow('bfStrikeAnyone', 'Strike anyone', 'Your blows, arrows and spells hit the city watch and townsfolk even during a fight or a raid (crimes still count). Off: they pass them by.'));   // KIT84\n  out.push(prefRow('bfSoloGates',",
    'strike anyone: the setting row');
}

// Kit 85: every swing costs stamina points (src/combat/bunnyfall/swingStamina.js), pref bfSwingStamina.
{
  const H = 'src/scenes/hostCombat.js';
  edit(H, "KIT85: whole stamina points",
    "  const mult = weapon?.material !== undefined ? getMaterialFatigueCostMultiplier(weapon.material) : 1.0;\n  return Math.max(1, Math.round(SWING_FATIGUE_COST * mult * racialSwingFatigueMult(entity)));",
    "  const mult = weapon?.material !== undefined ? getMaterialFatigueCostMultiplier(weapon.material) : 1.0;\n  if (kit85Pref('bfSwingStamina') !== false) return swingStaminaCost(weapon, entity, mult * racialSwingFatigueMult(entity));   // KIT85: whole stamina points a swing\n  return Math.max(1, Math.round(SWING_FATIGUE_COST * mult * racialSwingFatigueMult(entity)));",
    'swing stamina: the cost');
  edit(H, "from '../combat/bunnyfall/swingStamina.js'",
    "import { racialSwingFatigueMult } from '../systems/racialOverhaulData.js';",
    "import { racialSwingFatigueMult } from '../systems/racialOverhaulData.js';\nimport { swingStaminaCost } from '../combat/bunnyfall/swingStamina.js';   // KIT85\nimport { getPref as kit85Pref } from '../systems/uiPrefs.js';   // KIT85",
    'swing stamina: import');
  edit('src/systems/uiPrefs.js', 'bfSwingStamina:',
    "  bfSoloGates: true,",
    "  bfSwingStamina: true,   // KIT85: every swing costs 1-3 stamina points\n  bfSoloGates: true,",
    'swing stamina: the setting');
  edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfSwingStamina'",
    "  out.push(prefRow('bfSoloGates',",
    "  out.push(prefRow('bfSwingStamina', 'Swings cost stamina', 'Each swing or shot costs stamina: daggers and fists 1 point, most weapons 2, two-handed weapons 3. A swing never takes your last point.'));   // KIT85\n  out.push(prefRow('bfSoloGates',",
    'swing stamina: the setting row');
}

// Kit 86: A FINGER ON THE SCREEN NEVER SWINGS (the user: "Onscreen touch only use action key not atk"). The game's
// touch layer turns a hold-then-drag - and ANY drag while a target is locked - into a swing (bow draw, spell aim).
// Under pref bfSwipeAttack (off by default) that stays; off, such a drag is a look like any other, a tap is still the
// action (activate), and attacking is the Attack / Atk buttons' alone. A helm's guns (aimHold) keep their held aim.
{
  edit('src/ui/touch/touch.js', "KIT86: a drag on the screen is a look",
    "      } else if (ev.type === 'swipe') {",
    "      } else if (ev.type === 'swipe' && getPref('bfSwipeAttack') !== true && !hooks.aimHold?.()) {   // KIT86: a drag on the screen is a look, never a swing\n        if (swiping) { swiping = false; hooks.attack?.(0, 0, false); }\n        if (ev.held && !paused) hooks.look?.(ev.dx * TOUCH_LOOK_GAIN * lookNorm(), ev.dy * TOUCH_LOOK_GAIN * lookNorm());\n      } else if (ev.type === 'swipe') {",
    'touch: no swipe swing');
  edit('src/systems/uiPrefs.js', 'bfSwipeAttack:',
    "  bfSoloGates: true,",
    "  bfSwipeAttack: false,   // KIT86: a hold-and-drag on the screen swings (off: the screen only looks and activates)\n  bfSoloGates: true,",
    'touch: the setting');
  edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfSwipeAttack'",
    "  out.push(prefRow('bfSoloGates',",
    "  out.push(prefRow('bfSwipeAttack', 'Swipe to attack (touch)', 'Hold and drag on the screen to swing, draw a bow or aim a spell. Off: touching the screen only looks around and taps activate; attack with the buttons.'));   // KIT86\n  out.push(prefRow('bfSoloGates',",
    'touch: the setting row');
}

// Kit 87: WORLD OF DAGGERFALL PROJECT 0.4.0, part 1a (the user's own dfmod, Nexus 249): the Location Loader's new places
// that stand from classic models, flats, DET ids and markers - farms-less, rocks still 2.0's (phase 1b: the custom meshes;
// 1c: the RMB farms and docks). The region packs are rebuilt (pack v2: + rotY, scale, sink, ll) and replace 2.0's; the
// 223 prefabs ride beside 2.0's as LL_*. src/world/worldOfDaggerfall/wodLL.js carries the Location Loader's own law.
{
  copyTree('src/world/worldOfDaggerfall/wodLL.js');
  copyTree('vendor/world-of-daggerfall/Locations');
  copyTree('vendor/world-of-daggerfall/LocationPrefab');
  const PK = 'src/world/worldOfDaggerfall/wodLocationPack.js';
  edit(PK, "KIT87: version 2",
    "  if (version !== WOD_PACK_VERSION) throw new Error(`WOD pack: version ${version}`);",
    "  if (version !== WOD_PACK_VERSION && version !== 2) throw new Error(`WOD pack: version ${version}`);   // KIT87: version 2 - the Location Loader's columns\n  const COLS = version === 2 ? WOD_PACK_COLUMNS_V2 : WOD_PACK_COLUMNS;",
    'wod04: pack v2');
  edit(PK, "for (let i = 0; i < COLS.length; i++) widths.push(bytes[o++]);",
    "  for (let i = 0; i < WOD_PACK_COLUMNS.length; i++) widths.push(bytes[o++]);",
    "  for (let i = 0; i < COLS.length; i++) widths.push(bytes[o++]);",
    'wod04: pack v2 widths');
  edit(PK, "  COLS.forEach((c, ci) => {",
    "  WOD_PACK_COLUMNS.forEach((c, ci) => {",
    "  COLS.forEach((c, ci) => {",
    'wod04: pack v2 columns');
  edit(PK, "import { WOD_PACK_COLUMNS_V2 } from './wodLL.js';",
    "export const WOD_PACK_MAGIC = 'WODL';",
    "import { WOD_PACK_COLUMNS_V2 } from './wodLL.js';   // KIT87\nexport const WOD_PACK_MAGIC = 'WODL';",
    'wod04: pack import');
  const LD = 'src/world/worldOfDaggerfall/wodLocationLoader.js';
  edit(LD, "this.rotY = new Int32Array(0);",
    "    this.locationID = new Int32Array(0);",
    "    this.locationID = new Int32Array(0);\n    this.rotY = new Int32Array(0); this.scale = new Int32Array(0); this.sink = new Int32Array(0); this.ll = new Int32Array(0);   // KIT87",
    'wod04: session columns');
  edit(LD, "'type', 'locationID', 'rotY', 'scale', 'sink', 'll']",
    "    for (const k of ['worldX', 'worldY', 'terrainX', 'terrainY', 'type', 'locationID']) {",
    "    for (const k of ['worldX', 'worldY', 'terrainX', 'terrainY', 'type', 'locationID', 'rotY', 'scale', 'sink', 'll']) {   // KIT87",
    'wod04: session grow');
  edit(LD, "this.scale[o + i] = cols.scale ? cols.scale[i] : 1000;",
    "      this.locationID[o + i] = cols.locationID[i];",
    "      this.locationID[o + i] = cols.locationID[i];\n      this.rotY[o + i] = cols.rotY ? cols.rotY[i] : 0; this.scale[o + i] = cols.scale ? cols.scale[i] : 1000; this.sink[o + i] = cols.sink ? cols.sink[i] : 0; this.ll[o + i] = cols.ll ? cols.ll[i] : 0;   // KIT87",
    'wod04: session append');
  edit(LD, "KIT87: a Location Loader instance",
    "  const prefab = st.getPrefab(session.prefab[i]);\n  if (prefab == null) return;\n",
    "  const prefab = st.getPrefab(session.prefab[i]);\n  if (prefab == null) return;\n  if (session.ll && session.ll[i]) {   // KIT87: a Location Loader instance - centred, turned and scaled (wodLL.js)\n    const rot = session.rotY[i] / 100, scale = session.scale[i] / 1000;\n    const rect = llRect(tx, ty, prefab, rot, scale);\n    if (!rect) return;\n    if (st.siteClear && !st.siteClear(session.prefab[i], prefab, rect)) return;\n    const flatten = t === 0;\n    if (flatten) {\n      if (st.hasLocation && !st.llOnly) return;\n      for (const q of st.out) if (q.flatten && rect.x < q.rect.x + q.rect.width && q.rect.x < rect.x + rect.width && rect.y < q.rect.y + q.rect.height && q.rect.y < rect.y + rect.height) return;\n      if (!st.hasLocation) st.llOnly = true;\n      st.hasLocation = true;\n    }\n    st.out.push({ index: i, prefab, flatten, rect, ll: { cx: tx, cy: ty, rot, scale, sink: session.sink[i] / 1000 } });\n    return;\n  }\n",
    'wod04: the pick');
  // KIT87: Location Loader lays several sites on one map pixel, each clear of the others (its overlap test) - the 2.0
  // walk ended the pixel at its first flattened site, so a pixel's second camp never stood.
  edit(LD, "&& !st.llOnly && type0Between(idx.type0, prev, i)) return st.out;",
    "    if ((st.hasLocation || st.ocean) && type0Between(idx.type0, prev, i)) return st.out;\n    prev = i;\n    const t = type[i];\n    if (st.hasLocation) {\n      if (t === 0) return st.out;",
    "    if ((st.hasLocation || st.ocean) && !st.llOnly && type0Between(idx.type0, prev, i)) return st.out;   // KIT87\n    prev = i;\n    const t = type[i];\n    if (st.hasLocation) {\n      if (t === 0 && !(st.llOnly && session.ll && session.ll[i])) return st.out;   // KIT87",
    'wod04: several sites a pixel');
  edit(LD, "if (pick.ll) return llPlaceObjects(pick, averageHeight, validate);",
    "  for (const obj of pick.prefab.obj) {",
    "  if (pick.ll) return llPlaceObjects(pick, averageHeight, validate);   // KIT87\n  for (const obj of pick.prefab.obj) {",
    'wod04: the objects');
  edit(LD, "from './wodLL.js';   // KIT87",
    "/** LocationLoader.cs:14 - the tile's heightmap span in samples. */",
    "import { llRect, llPlaceObjects } from './wodLL.js';   // KIT87\n/** LocationLoader.cs:14 - the tile's heightmap span in samples. */",
    'wod04: loader import');
  const DA = 'src/world/worldOfDaggerfall/wodLocationData.js';
  edit(DA, "KIT87: an editor marker",
    "    return arg.length === 2 && parseInt32OrNull(arg[0]) !== null && parseInt32OrNull(arg[1]) !== null;\n  }\n  return false;",
    "    return arg.length === 2 && parseInt32OrNull(arg[0]) !== null && parseInt32OrNull(arg[1]) !== null;\n  }\n  if (type === 2) return llValidMarker(name);   // KIT87: an editor marker (Location Loader)\n  return false;",
    'wod04: markers valid');
  edit(DA, "from './wodLL.js';   // KIT87",
    "/** LocationData.cs:9-13 - a fresh LocationPrefab (8x8, no objects). */",
    "import { llValidMarker } from './wodLL.js';   // KIT87\n/** LocationData.cs:9-13 - a fresh LocationPrefab (8x8, no objects). */",
    'wod04: data import');
  const W = 'src/world/worldOfDaggerfall/worldOfDaggerfall.js';
  edit(W, "pick.ll ? llClassify(obj, classifyObject, WOD_SPAWN_TYPE)",
    "        const c = classifyObject(obj);",
    "        const c = pick.ll ? llClassify(obj, classifyObject, WOD_SPAWN_TYPE) : classifyObject(obj);   // KIT87",
    'wod04: classify');
  edit(W, "import { llClassify } from './wodLL.js';",
    "import { classifyObject, objectMatrix, objectNormalMatrix } from './wodLocationObjects.js';",
    "import { classifyObject, objectMatrix, objectNormalMatrix, WOD_SPAWN_TYPE } from './wodLocationObjects.js';\nimport { llClassify } from './wodLL.js';   // KIT87\nimport { installDetStandIns } from '../detStandIns.js';   // KIT87: the border towers' banners",
    'wod04: imports');
  edit(W, "installDetStandIns(() => wodOn());",
    "export function openWodWorld({ online = false, sources = browserWodSources, mountains = wodMountainsOn() } = {}) {",
    "export function openWodWorld({ online = false, sources = browserWodSources, mountains = wodMountainsOn() } = {}) {\n  try { installDetStandIns(() => wodOn()); } catch (e) { console.warn('[wod] DET stand-ins', e); }   // KIT87",
    'wod04: DET');
  const SP = 'src/world/worldOfDaggerfall/wodSpawner.js';
  edit(SP, "KIT87: a marker's own enemy",
    "        if (this.enemyID === WOD_ENEMY_ID.Bandits) return this._thieves(rolls, true);",
    "        if (this.enemyID >= 1000) { this.spawnFinished = true; this.active = false; return this._foe(this.enemyID - 1000, true, rolls); }   // KIT87: a marker's own enemy (Location Loader)\n        if (this.enemyID === WOD_ENEMY_ID.Bandits) return this._thieves(rolls, true);",
    'wod04: explicit enemy');
}

// Kit 88: WORLD OF DAGGERFALL PROJECT 0.4.0, part 1b - the mod's own rocks, mountains and bridges (wodModels.js, the
// 118 Unity prefabs baked to custom models 990000 up), and with them its 171,000 rock fields, 18,000 mountains, 12,000
// foothills and the orc camps built on them; the packs are rebuilt again (2.0's rocks gone, 0.4.0's in). A type 1
// spills past its tile's edge as Location Loader lets it, and stands on the ground under it, sunk by its `sink`.
{
  copyTree('src/world/worldOfDaggerfall/wodModels.js');
  copyTree('vendor/wod-models');
  const LD = 'src/world/worldOfDaggerfall/wodLocationLoader.js';
  edit(LD, "const rect = llRect(tx, ty, prefab, rot, scale, t !== 0);",
    "    const rect = llRect(tx, ty, prefab, rot, scale);",
    "    const rect = llRect(tx, ty, prefab, rot, scale, t !== 0);   // KIT88: a rock field spills over the edge",
    'wod04b: overflow');
  edit(LD, "p.ll && !p.flatten ? llGroundAverage(samples, p.rect, p.ll.sink) : average",
    "    averages.push(average);",
    "    averages.push(p.ll && !p.flatten ? llGroundAverage(samples, p.rect, p.ll.sink) : average);   // KIT88: a type 1 on its own ground",
    'wod04b: ground');
  edit(LD, "import { llRect, llPlaceObjects, llGroundAverage } from './wodLL.js';",
    "import { llRect, llPlaceObjects } from './wodLL.js';",
    "import { llRect, llPlaceObjects, llGroundAverage } from './wodLL.js';",
    'wod04b: loader import');
  edit('src/world/worldOfDaggerfall/wodLocationObjects.js', "'Foothills', 'Desert Mountain'",
    "export const WOD_ROCK_SITES = Object.freeze(['Rocks', 'Mountains']);",
    "export const WOD_ROCK_SITES = Object.freeze(['Rocks', 'Mountains', 'Mountain', 'Foothills', 'Desert Mountain']);   // KIT88: 0.4.0's names",
    'wod04b: rock sites');
  const PB = 'src/scenes/pixelBuild.js';
  edit(PB, "isWodModel(m.modelId) ? cpuModels.get(m.modelId) : wodRockUvs(",
    "        const cpu = wodRockUvs(cpuModels.get(m.modelId), m.matrix, m.modelId);",
    "        const cpu = isWodModel(m.modelId) ? cpuModels.get(m.modelId) : wodRockUvs(cpuModels.get(m.modelId), m.matrix, m.modelId);   // KIT88: the mod's own models keep their own UVs",
    'wod04b: own uvs');
  edit(PB, "import { isWodModel } from '../world/worldOfDaggerfall/wodModels.js';",
    "import { wodRockUvs } from '../world/worldOfDaggerfall/wodRockUv.js';",
    "import { wodRockUvs } from '../world/worldOfDaggerfall/wodRockUv.js';\nimport { isWodModel } from '../world/worldOfDaggerfall/wodModels.js';   // KIT88",
    'wod04b: pixelBuild import');
  const W = 'src/world/worldOfDaggerfall/worldOfDaggerfall.js';
  edit(W, "await loadWodModels(() => wodOn());",
    "      const texts = await this.sources.prefabs();",
    "      await loadWodModels(() => wodOn());   // KIT88: the mod's own models, before any pixel asks for one\n      const texts = await this.sources.prefabs();",
    'wod04b: load models');
  edit(W, "import { loadWodModels } from './wodModels.js';",
    "import { llClassify } from './wodLL.js';   // KIT87",
    "import { llClassify } from './wodLL.js';   // KIT87\nimport { loadWodModels } from './wodModels.js';   // KIT88",
    'wod04b: import');
}

// Kit 89: WORLD OF DAGGERFALL PROJECT 0.4.0, part 1c - the RMB-block places (32,000 farms, dungeon entrances, the docks'
// alchemists and banks) and the docks and bridges at sea level. A prefab's RMB object stands the block's exterior models
// and flats (llExpandRmb); the mod's own 22 blocks are port blocks WODB_<name> (vendor/wod-rmb).
{
  copyTree('vendor/wod-rmb');
  const DA = 'src/world/worldOfDaggerfall/wodLocationData.js';
  edit(DA, "if (type === 5) return llValidRmb(name);",
    "  if (type === 2) return llValidMarker(name);",
    "  if (type === 2) return llValidMarker(name);\n  if (type === 5) return llValidRmb(name);   // KIT89: an RMB block",
    'wod04c: rmb valid');
  edit(DA, "import { llValidMarker, llValidRmb }",
    "import { llValidMarker } from './wodLL.js';",
    "import { llValidMarker, llValidRmb } from './wodLL.js';",
    'wod04c: data import');
  const LD = 'src/world/worldOfDaggerfall/wodLocationLoader.js';
  edit(LD, "sink: session.sink[i] / 1000, sea: t === 2 || t === 3 }",
    "sink: session.sink[i] / 1000 } });",
    "sink: session.sink[i] / 1000, sea: t === 2 || t === 3 } });   // KIT89: docks and bridges stand at sea level",
    'wod04c: sea pick');
  edit(LD, "averages.push(p.ll && p.ll.sea ? SEA_SAMPLE : p.ll && !p.flatten",
    "    averages.push(p.ll && !p.flatten ? llGroundAverage(",
    "    averages.push(p.ll && p.ll.sea ? SEA_SAMPLE : p.ll && !p.flatten ? llGroundAverage(",
    'wod04c: sea height');
  const W = 'src/world/worldOfDaggerfall/worldOfDaggerfall.js';
  edit(W, "placements(picks, averages, ctx = {}) {",
    "  placements(picks, averages) {",
    "  placements(picks, averages, ctx = {}) {   // KIT89: ctx.natureArchive for an RMB block's scenery",
    'wod04c: placements ctx');
  edit(W, [
      "if (obj.type === 5) { if (pick.ll) llExpandRmb(",
      "if (pick.ll) llExpandRmb(ctx.rmbBlock?.(obj.name),",
    ],
    "      for (const { obj, pos } of placeObjects(pick, averages[i], validateValue)) {\n",
    "      for (const { obj, pos } of placeObjects(pick, averages[i], validateValue)) {\n        if (obj.type === 5) { if (pick.ll) llExpandRmb(this.rmbBlock?.(obj.name), obj, pos, i, out, ctx.natureArchive ?? 504, { layoutRmbBlock, collectBlockFlats, objectMatrix, multiply: mat4Multiply }); continue; }   // KIT89\n",
    'wod04c: expand rmb');
  edit(W, "import { llExpandRmb } from './wodLL.js';",
    "import { loadWodModels } from './wodModels.js';   // KIT88",
    "import { loadWodModels } from './wodModels.js';   // KIT88\nimport { llExpandRmb } from './wodLL.js';   // KIT89\nimport { layoutRmbBlock } from '../rmbLayout.js';\nimport { collectBlockFlats } from '../rmbFlats.js';\nimport { multiply as mat4Multiply } from '../mat4.js';",
    'wod04c: imports');
  edit('src/scenes/world.js', "wod.rmbBlock = (n) =>",
    "  const wod = wodOn() ? openWodWorld({ online: params.has('online') }) : null;",
    "  const wod = wodOn() ? openWodWorld({ online: params.has('online') }) : null;\n  if (wod) wod.rmbBlock = (n) => { try { return blocks.getBlockByName(n); } catch { return null; } };   // KIT89: World of Daggerfall's RMB objects",
    'wod04c: blocks');
  edit('src/scenes/pixelBuild.js', [
      "wodAverages.filter((_, i) => !wodHeld[i]), { natureArchive })",
      "wod.placements(stood, stoodAverages, { natureArchive })",
    ],
    "      const place = wod.placements(stood, wodAverages.filter((_, i) => !wodHeld[i]));",
    "      const place = wod.placements(stood, wodAverages.filter((_, i) => !wodHeld[i]), { natureArchive });   // KIT89",
    'wod04c: nature');
}

// Kit 90: WORLD OF DAGGERFALL - BIOMES, part 2 - the terrain's ground set by climate (wodBiomes.js, a hook in
// climateSwaps.getTerrainGroundArchive) and the mod's four tile sets as a shipped loose pack (on by default, like Sands
// of the Alik'r). Kit 88's mountain pictures re-cut the right way up.
{
  copyTree('src/world/worldOfDaggerfall/wodBiomes.js');
  copyTree('vendor/wod-biomes');
  copyTree('public/art/wod-biomes');
  copyTree('vendor/wod-models');
  const CS = 'src/world/climateSwaps.js';
  edit(CS, "export function setTerrainGroundHook(",
    "export function getTerrainGroundArchive(climateSettings, season) {\n",
    "let _terrainGroundHook = null;   // KIT90: a mod's ground set for a climate (World of Daggerfall - Biomes)\nexport function setTerrainGroundHook(fn) { _terrainGroundHook = typeof fn === 'function' ? fn : null; }\nexport function getTerrainGroundArchive(climateSettings, season) {\n  const hooked = _terrainGroundHook?.(climateSettings, season);   // KIT90\n  if (hooked != null) return hooked;\n",
    'biomes: the hook');
  const VE = 'src/systems/vanillaEnhanced/vanillaEnhancedPack.js';
  edit(VE, "[sandsPack, snowfallPack, wodBiomesPack]",
    "  [sandsPack, snowfallPack].flatMap(",
    "  [sandsPack, snowfallPack, wodBiomesPack].flatMap(",
    'biomes: the pack');
  edit(VE, "import wodBiomesPack from",
    "import snowfallPack from '../../../vendor/snowfall/snowfall.index.json' with { type: 'json' };",
    "import snowfallPack from '../../../vendor/snowfall/snowfall.index.json' with { type: 'json' };\nimport wodBiomesPack from '../../../vendor/wod-biomes/wod-biomes.index.json' with { type: 'json' };   // KIT90",
    'biomes: pack import');
  const W = 'src/world/worldOfDaggerfall/worldOfDaggerfall.js';
  edit(W, "setWodRegion(region);",
    "  noteRegion(region) {\n",
    "  noteRegion(region) {\n    setWodRegion(region);   // KIT90: the Biomes' Hammerfell mountains\n",
    'biomes: region');
  edit(W, "import { setWodRegion } from './wodBiomes.js';",
    "import { llExpandRmb } from './wodLL.js';   // KIT89",
    "import { llExpandRmb } from './wodLL.js';   // KIT89\nimport { setWodRegion } from './wodBiomes.js';   // KIT90",
    'biomes: import');
}

// Kit 91: WORLD OF DAGGERFALL - TERRAIN, the lite map (part 3): the mod's hand-made heightmap laid over WOODS.WLD as the
// world mounts (wodTerrain.js), behind a new `Terrain` key of the World of Daggerfall mod settings (on).
{
  copyTree('src/world/worldOfDaggerfall/wodTerrain.js');
  copyTree('vendor/wod-terrain');
  edit('src/systems/modSettings.js', "KIT91: the lite map",
    "        description: 'Adds the mod’s mountains: giant, sharp rock spires. Off, the land has rounded mountains instead.',\n      }),\n",
    "        description: 'Adds the mod’s mountains: giant, sharp rock spires. Off, the land has rounded mountains instead.',\n      }),\n      Terrain: Object.freeze({   // KIT91: the lite map\n        default: true,\n        description: 'The World of Daggerfall Project’s hand-made land: its coastlines, rivers, valleys and heights. Takes effect when a world loads.',\n      }),\n",
    'wod terrain: the setting');
  const WS = 'src/scenes/world.js';
  edit(WS, "await applyWodTerrain(woods);",
    "  if (!woods.load(woodsBytes)) throw new Error('WOODS.WLD failed to load');\n",
    "  if (!woods.load(woodsBytes)) throw new Error('WOODS.WLD failed to load');\n  await applyWodTerrain(woods);   // KIT91: World of Daggerfall's hand-made land, before the smoothing and the worker's copy\n",
    'wod terrain: laid');
  edit(WS, "import { applyWodTerrain } from",
    "import { BlocksFile } from '../formats/blocksFile.js';",
    "import { BlocksFile } from '../formats/blocksFile.js';\nimport { applyWodTerrain } from '../world/worldOfDaggerfall/wodTerrain.js';   // KIT91",
    'wod terrain: import');
}

// Kit 92: the user's three - the World of Daggerfall land gentler (vendor/wod-terrain re-cut: heights to 55% and
// blurred), no fall damage for 15 s after a long jump of the player's place (fast travel, a teleport - the land the
// arrival was reckoned on is not always the land that streams in), and running draining stamina as it goes.
{
  copyTree('vendor/wod-terrain');
  edit('src/player/motor.js', "this.stats.staminaRun?.(",
    "    this.stats.staminaTick?.(Math.min(dt, MAX_FRAME_DT));",
    "    this.stats.staminaRun?.(this.isRunning && !this.standing && this.grounded, Math.min(dt, MAX_FRAME_DT));   // KIT92: a run drains as it goes\n    this.stats.staminaTick?.(Math.min(dt, MAX_FRAME_DT));",
    'run stamina: the motor');
  const S = 'src/scenes/shared.js';
  edit(S, "staminaRun: (r, dt) =>",
    "    staminaTick: (dt) => {",
    "    staminaRun: (r, dt) => { if (getPref('bfRunStamina') !== false) staminaRun(entity, r, dt); else staminaRun(null, false, 0); },   // KIT92\n    staminaTick: (dt) => {",
    'run stamina: the stats');
  edit(S, "bindDodgeEntity, staminaTick, staminaRun }",
    "import { dodgeReady, dodgeSpent, bindDodgeEntity, staminaTick } from '../combat/bunnyfall/dodgeCost.js';",
    "import { dodgeReady, dodgeSpent, bindDodgeEntity, staminaTick, staminaRun } from '../combat/bunnyfall/dodgeCost.js';",
    'run stamina: import');
  edit('src/systems/uiPrefs.js', 'bfRunStamina:',
    "  bfSoloGates: true,",
    "  bfRunStamina: true,   // KIT92: running drains stamina as it goes\n  bfSoloGates: true,",
    'run stamina: the setting');
  edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfRunStamina'",
    "  out.push(prefRow('bfSoloGates',",
    "  out.push(prefRow('bfRunStamina', 'Running costs stamina', 'Running drains stamina as you go (about 1 point every 2 seconds, never the last one), and stamina does not refill while you run.'));   // KIT92\n  out.push(prefRow('bfSoloGates',",
    'run stamina: the setting row');
  const WS = 'src/scenes/world.js';
  edit(WS, "_kit92Grace",
    "        if (!_seasonHeld) applyFallLanding(playerEntity, player.landedFallDistance, {",
    "        {   // KIT92: a jump of the player's place this big (fast travel, a teleport) buys 15 s without fall damage\n          const _wc = state.worldCoords(player.pos), _pv = globalThis.__kit92Prev;\n          globalThis.__kit92Prev = _wc;\n          if (_pv && Math.hypot(_wc.x - _pv.x, _wc.z - _pv.z) > 16384) globalThis.__kit92Grace = performance.now() + 15000;\n        }\n        if (!_seasonHeld && !(performance.now() < (globalThis.__kit92Grace ?? 0))) applyFallLanding(playerEntity, player.landedFallDistance, {   // _kit92Grace",
    'travel fall: grace');
}

// Kit 93: THE PHONE AT 48 C. World of Daggerfall's rock fields are 171,000 places of up to two hundred pieces each, every
// one a mesh, a collider and a draw: on a phone (DffAndroid) only every third rock field and foothill stands, under pref
// bfWodPhoneRocks (on). Mountains, camps, farms and the rest are kept whole.
{
  const W = 'src/world/worldOfDaggerfall/worldOfDaggerfall.js';
  edit(W, "kit93Pref('bfWodPhoneRocks') !== false",
    "    })); // FOREST1: and its prefab's name - a site or a rock field",
    "    })).filter((p) => !(globalThis.DffAndroid && (p.name === 'Rocks' || p.name === 'Foothills') && kit93Pref('bfWodPhoneRocks') !== false && ((p.locationID >>> 0) % 3) !== 0)); // KIT93: a phone stands every third rock field   // FOREST1: and its prefab's name - a site or a rock field",
    'phone: thin rocks');
  edit(W, "import { getPref as kit93Pref }",
    "import { setWodRegion } from './wodBiomes.js';   // KIT90",
    "import { setWodRegion } from './wodBiomes.js';   // KIT90\nimport { getPref as kit93Pref } from '../../systems/uiPrefs.js';   // KIT93",
    'phone: import');
  edit('src/systems/uiPrefs.js', 'bfWodPhoneRocks:',
    "  bfSoloGates: true,",
    "  bfWodPhoneRocks: true,   // KIT93: a phone stands every third World of Daggerfall rock field\n  bfSoloGates: true,",
    'phone: the setting');
  edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfWodPhoneRocks'",
    "  out.push(prefRow('bfSoloGates',",
    "  out.push(prefRow('bfWodPhoneRocks', 'Fewer rocks on phone', 'On a phone, only every third World of Daggerfall rock field and foothill is built - far less heat. Off: all of them.'));   // KIT93\n  out.push(prefRow('bfSoloGates',",
    'phone: the setting row');
}

// Kit 94: the user - "less rock" and "sprint and walk reduce less fatigue". Every fifth World of Daggerfall rock field
// and foothill stands now, on every device; the run's own drain is 0.2 points a second (was 0.6); the game's per-minute
// walk/run/climb/jump charges are 40% of DFU's (FATIGUE_DRAIN_SCALE 0.75 -> 0.4).
{
  const W = 'src/world/worldOfDaggerfall/worldOfDaggerfall.js';
  { const was = read(W);
    const now = was.replace("!(globalThis.DffAndroid && (p.name === 'Rocks' || p.name === 'Foothills')", "!((p.name === 'Rocks' || p.name === 'Foothills')").replace("((p.locationID >>> 0) % 3) !== 0)); // KIT93", "((p.locationID >>> 0) % 5) !== 0)); // KIT93");
    if (now !== was) { write(W, now); changed++; say('  ok rocks: every fifth, every device'); } }
  edit('src/systems/statMods.js', "FATIGUE_DRAIN_SCALE = 0.4;",
    "export const FATIGUE_DRAIN_SCALE = 0.75;",
    "export const FATIGUE_DRAIN_SCALE = 0.4;   // KIT94: walking and running cost less (was 0.75)",
    'fatigue: walk and run');
  const M = 'src/ui/enhanced/enhancedMenu.js';
  { const was = read(M);
    const now = was.replace("Running drains stamina as you go (about 1 point every 2 seconds, never the last one)", "Running drains stamina as you go (about 1 point every 5 seconds, never the last one)").replace("'Fewer rocks on phone', 'On a phone, only every third World of Daggerfall rock field and foothill is built - far less heat. Off: all of them.'", "'Fewer rocks', 'Only every fifth World of Daggerfall rock field and foothill is built - far less heat. Off: all of them.'");
    if (now !== was) { write(M, now); changed++; say('  ok the menu rows'); } }
}

// Kit 95: the phone still too hot. On a phone (DffAndroid), with "Fewer rocks" on: no World of Daggerfall rock fields or
// foothills at all, and every second farm (each a whole RMB block of models); elsewhere every fifth rock field as before.
{
  const W = 'src/world/worldOfDaggerfall/worldOfDaggerfall.js';
  const was = read(W);
  const now = was.replace(
    ".filter((p) => !((p.name === 'Rocks' || p.name === 'Foothills') && kit93Pref('bfWodPhoneRocks') !== false && ((p.locationID >>> 0) % 5) !== 0)); // KIT93",
    ".filter((p) => !((p.name === 'Rocks' || p.name === 'Foothills') && kit93Pref('bfWodPhoneRocks') !== false && (globalThis.DffAndroid || ((p.locationID >>> 0) % 5) !== 0)) && !(globalThis.DffAndroid && /^WOD_Farm/.test(p.name ?? '') && kit93Pref('bfWodPhoneRocks') !== false && ((p.locationID >>> 0) % 2) !== 0)); // KIT93 KIT95");
  if (now !== was) { write(W, now); changed++; say('  ok phone: no rocks, half the farms'); }
  const M = 'src/ui/enhanced/enhancedMenu.js';
  const m0 = read(M);
  const m1 = m0.replace("'Fewer rocks', 'Only every fifth World of Daggerfall rock field and foothill is built - far less heat. Off: all of them.'", "'Fewer rocks', 'World of Daggerfall rock fields and foothills: none on a phone (and half the farms), every fifth on a computer - far less heat. Off: all of them.'");
  if (m1 !== m0) { write(M, m1); changed++; say('  ok the menu row'); }
}

// Kit 103: THE PERF REPORT (12:40, Cool, 15 fps): 800-975 draws and 1.06-1.19 million triangles a frame. Land view 2 builds
// 5 x 5 map squares and the far-ring LOD started at 3, so all 25 squares drew their full 128 x 128 terrain - ~820k
// triangles of ground alone. On a phone the far ring now starts at 2: the 3 x 3 around the player full, the 16 beyond
// at stride 4 (a sixteenth of the triangles each, skirts hiding the seams, as the game's own far ring always has).
{
  edit('src/scenes/world.js', "KIT105: a phone's too, full ground detail again",
    "  const LOD_NEAR = 3;   // chebyshev distance where the far ring starts",
    "  const LOD_NEAR = 3;   // chebyshev distance where the far ring starts - KIT105: a phone's too, full ground detail again",
    'phone: terrain LOD');
}

// Kit 104: the user - "a bit more detail ground", "fewer rocks" back. A phone's far ring (beyond the 3 x 3) is drawn at
// stride 2 (a quarter of the triangles, was a sixteenth at stride 4); and every eighth World of Daggerfall rock field
// and foothill stands on a phone again (none since kit 95), every fifth on a computer as before.
{
  edit('src/scenes/world.js', "KIT104: a phone's far ring at stride 2",
    "  const LOD_STRIDE = 4;",
    "  const LOD_STRIDE = globalThis.DffAndroid ? 2 : 4;   // KIT104: a phone's far ring at stride 2",
    'phone: ground detail');
  const W = 'src/world/worldOfDaggerfall/worldOfDaggerfall.js';
  const was = read(W);
  const now = was.replace("(globalThis.DffAndroid || ((p.locationID >>> 0) % 5) !== 0))", "(((p.locationID >>> 0) % (globalThis.DffAndroid ? 6 : 5)) !== 0))");
  if (now !== was) { write(W, now); changed++; say('  ok phone: every eighth rock field'); }
  const M = 'src/ui/enhanced/enhancedMenu.js';
  const m0 = read(M);
  const m1 = m0.replace("World of Daggerfall rock fields and foothills: none on a phone (and half the farms), every fifth on a computer - far less heat. Off: all of them.", "World of Daggerfall rock fields and foothills: every eighth on a phone (and half the farms), every fifth on a computer - far less heat. Off: all of them.");
  if (m1 !== m0) { write(M, m1); changed++; say('  ok the menu row'); }
}

// Kit 105: the user - "more triangles" (the phone's ground back to full detail at land view 2), swinging and sprinting
// cost less, running half of sprinting and walking half of running, blocking half. swingStamina.js / dodgeCost.js /
// shieldGuard.js carry their halves; here the motor hands its move tier and the game's own block costs are halved.
{
  const WS = 'src/scenes/world.js';
  { const was = read(WS); const now = was.replace("const LOD_NEAR = globalThis.DffAndroid ? 2 : 3;", "const LOD_NEAR = globalThis.DffAndroid ? 3 : 3;   /* KIT105: full ground detail again */");
    if (now !== was) { write(WS, now); changed++; say('  ok phone: full ground detail'); } }
  const MO = 'src/player/motor.js';
  { const was = read(MO); const now = was.replace("this.stats.staminaRun?.(this.isRunning && !this.standing && this.grounded, ", "this.stats.staminaRun?.(!this.grounded || this.standing ? 0 : this.isRunning ? 3 : (Math.hypot(input.forward || 0, input.strafe || 0) >= 0.6 ? 2 : 1), ");
    if (now !== was) { write(MO, now); changed++; say('  ok stamina: the move tier'); } }
  const AB = 'src/combat/activeBlock.js';
  edit(AB, "KIT105: raising the guard costs half",
    "          const raiseCost = Math.max(1, Math.round(entityMaxFatigue(entity) * 0.02));",
    "          const raiseCost = Math.max(1, Math.round(entityMaxFatigue(entity) * 0.01));   // KIT105: raising the guard costs half",
    'block: raise');
  edit(AB, "KIT105: a shove costs half",
    "          const cost = Math.max(1, Math.round(maxF * profile.shoveShare));",
    "          const cost = Math.max(1, Math.round(maxF * profile.shoveShare * 0.5));   // KIT105: a shove costs half",
    'block: shove');
  edit(AB, "Math.round(0.5 * maxF * profile.fatigueScale",
    "  const fatigueCost = Math.max(bfAB.abRulesOn() ? 0 : 1, Math.round(maxF * profile.fatigueScale",
    "  const fatigueCost = Math.max(bfAB.abRulesOn() ? 0 : 1, Math.round(0.5 * maxF * profile.fatigueScale",
    'block: a blocked blow');
  const M = 'src/ui/enhanced/enhancedMenu.js';
  { const was = read(M); const now = was
      .replace("'Each swing or shot costs stamina: daggers and fists 1 point, most weapons 2, two-handed weapons 3. A swing never takes your last point.'", "'Each swing or shot costs stamina: daggers and fists half a point, most weapons 1, two-handed weapons 1.5. A swing never takes your last point.'")
      .replace("Running drains stamina as you go (about 1 point every 5 seconds, never the last one), and stamina does not refill while you run.", "Moving drains stamina as you go - sprinting about 1 point every 8 seconds, running half that, walking half again (never the last point); no refill while running or sprinting.");
    if (now !== was) { write(M, now); changed++; say('  ok the menu rows'); } }
}

// Kit 106: the user - walking refills stamina instead of draining it; swings, dodges and running cost a tenth of what
// they did (dodgeCost.js, swingStamina.js carry theirs). The game's own per-minute charges: nothing for walking, a
// tenth for running.
{
  const WT = 'src/systems/worldTick.js';
  edit(WT, "KIT106: walking charges nothing",
    "    let loss = activity.standing && !activity.swimming ? 0 : FATIGUE_LOSS.Default;",
    "    let loss = activity.swimming ? FATIGUE_LOSS.Default : 0;   // KIT106: walking charges nothing (the stamina refill brings it back)",
    'stamina: walking free');
  edit(WT, "KIT106: running a tenth",
    "    else if (activity.running) loss = FATIGUE_LOSS.Running;",
    "    else if (activity.running) loss = Math.round(FATIGUE_LOSS.Running * 0.1);   // KIT106: running a tenth",
    'stamina: running a tenth');
  const M = 'src/ui/enhanced/enhancedMenu.js';
  { const was = read(M); const now = was
      .replace("'Each swing or shot costs stamina: daggers and fists half a point, most weapons 1, two-handed weapons 1.5. A swing never takes your last point.'", "'Each swing or shot costs a little stamina: a twentieth of a point with a dagger, a tenth with most weapons, 0.15 two-handed. A swing never takes your last point.'")
      .replace("Moving drains stamina as you go - sprinting about 1 point every 8 seconds, running half that, walking half again (never the last point); no refill while running or sprinting.", "Running drains a little stamina as you go (sprinting about 1 point every 80 seconds, running half that); walking drains nothing and lets stamina refill; no refill while running or sprinting.");
    if (now !== was) { write(M, now); changed++; say('  ok the menu rows'); } }
}

// Kit 107: the user - blocking half again (a quarter of the game's own), a dodge 1% of the stamina bar and a second
// apart, a sprint 1 point a second (dodgeCost.js, shieldGuard.js carry theirs).
{
  const AB = 'src/combat/activeBlock.js';
  edit(AB, "entityMaxFatigue(entity) * 0.005))",
    "entityMaxFatigue(entity) * 0.01));",
    "entityMaxFatigue(entity) * 0.005));",
    'block: raise, half again');
  edit(AB, "profile.shoveShare * 0.25))",
    "profile.shoveShare * 0.5));",
    "profile.shoveShare * 0.25));",
    'block: shove, half again');
  edit(AB, "profile.fatigueScale * 0.5 * (0.65",
    "Math.round(0.5 * maxF * profile.fatigueScale * (0.65",
    "Math.round(0.5 * maxF * profile.fatigueScale * 0.5 * (0.65",
    'block: a blocked blow, half again');
  const M = 'src/ui/enhanced/enhancedMenu.js';
  { const was = read(M); const now = was.replace("Running drains a little stamina as you go (sprinting about 1 point every 80 seconds, running half that); walking drains nothing and lets stamina refill; no refill while running or sprinting.", "Sprinting drains 1 stamina point a second, running very little; walking drains nothing and lets stamina refill; no refill while running or sprinting.");
    if (now !== was) { write(M, now); changed++; say('  ok the menu row'); } }
}

// Kit 108: the user - walking (any push short of a sprint) never costs stamina and lets it refill; the refill waits 3 s
// after the last spend and runs twice as fast (dodgeCost.js). The game's own per-minute run charge goes too: only the
// sprint's own drain (1 point a second) is left for moving.
{
  const WT = 'src/systems/worldTick.js';
  edit(WT, "KIT108: and running nothing",
    "    else if (activity.running) loss = Math.round(FATIGUE_LOSS.Running * 0.1);   // KIT106: running a tenth",
    "    else if (activity.running) loss = 0;   // KIT106: running a tenth - KIT108: and running nothing (the sprint's own drain is the cost)",
    'stamina: running per-minute nothing');
  const M = 'src/ui/enhanced/enhancedMenu.js';
  { const was = read(M); const now = was
      .replace("Sprinting drains 1 stamina point a second, running very little; walking drains nothing and lets stamina refill; no refill while running or sprinting.", "Sprinting (the stick pushed all the way) drains 1 stamina point a second; walking and running drain nothing and let stamina refill.")
      .replace("Stamina climbs back on its own, 2 seconds after you last spent it: empty to full in 180 seconds.", "Stamina climbs back on its own, 3 seconds after you last spent it: empty to full in 90 seconds.");
    if (now !== was) { write(M, now); changed++; say('  ok the menu rows'); } }
}

// Kit 109: the user - "When block mode on hold reduce fatigue 0.5/sec". The game's block (no shield) now drains 0.5
// stamina points a second while held (on top of raising it); the shield guard's hold is set to the same 0.5 a second
// (shieldGuard.js; it was 4).
{
  edit('src/combat/activeBlock.js', "KIT109: held, 0.5 points a second",
    "        _state.blockElapsed += stepDt;\n",
    "        _state.blockElapsed += stepDt;\n        if (entity && typeof entity.fatigue === 'number' && stepDt > 0) {   // KIT109: held, 0.5 points a second\n          _state.holdOwed = (_state.holdOwed || 0) + 0.5 * 64 * stepDt;\n          const take = Math.floor(_state.holdOwed);\n          if (take > 0) { _state.holdOwed -= take; entity.fatigue = Math.max(0, entity.fatigue - take); }\n        }\n",
    'block: hold drain');
}

// Kit 110: the user's weapon costs - short weapons 0.5 a swing, axes 0.76, other weapons 1, a bow 5 a shot and 1 a second
// while drawn; a sprint 0.25 a second (swingStamina.js, dodgeCost.js, fullDraw.js carry them).
{
  const M = 'src/ui/enhanced/enhancedMenu.js';
  const was = read(M);
  const now = was
    .replace("'Each swing or shot costs a little stamina: a twentieth of a point with a dagger, a tenth with most weapons, 0.15 two-handed. A swing never takes your last point.'", "'Each swing costs stamina: short weapons (dagger, tanto, shortsword, wakazashi) and fists half a point, axes 0.76, other weapons 1; a bow 5 a shot and 1 a second while drawn. Never your last point.'")
    .replace("Sprinting (the stick pushed all the way) drains 1 stamina point a second; walking and running drain nothing and let stamina refill.", "Sprinting (the stick pushed all the way) drains a quarter of a stamina point a second; walking and running drain nothing and let stamina refill.");
  if (now !== was) { write(M, now); changed++; say('  ok the menu rows'); }
}

// Kit 111: SOLID TREES AND ROCKS (the user: "Make object like tree rock etc behave like obstacle, can climb, impermeable,
// block magic and arrow and better collision") - src/combat/bunnyfall/solidProps.js: a flat's body is stood on,
// climbed, kept out of on a climb, keeps every foe out, and stops arrows and spells; prefs bfSolidProps, bfClimbProps.
{
  edit('src/player/motor.js', "solidProps.js';   // KIT111",
    "import { keepOffBodies } from './bodyClamp.js';",
    "import { keepOffBodies, bodyClimbProbe } from '../combat/bunnyfall/solidProps.js';   // KIT111",
    'solid props: motor import');
  edit('src/player/motor.js', 'bodyClimbProbe(this, dir, CAPSULE_RADIUS)',
    "    if (!this.climb.isClimbing) this._climbWallDir = null;   // the not-climbing cleanup (:483-486)",
    "    const kit111 = bodyClimbProbe(this, dir, CAPSULE_RADIUS);   // KIT111: a tree, a boulder - climbed as a wall\n    if (kit111) { this._climbWallDir = kit111; return { touching: true, wallDir: kit111 }; }\n    if (!this.climb.isClimbing) this._climbWallDir = null;   // the not-climbing cleanup (:483-486)",
    'solid props: climb a body');
  edit('src/characters/foeSpacing.js', "solidOn as kit111Solid",
    "import { FALL_CHECK_DROP } from './enemy/enemyMotor.js';",
    "import { FALL_CHECK_DROP } from './enemy/enemyMotor.js';\nimport { solidOn as kit111Solid } from '../combat/bunnyfall/solidProps.js';   // KIT111",
    'solid props: foes import');
  edit('src/characters/foeSpacing.js', "(!it.nature && !kit111Solid())",
    "if (!it.nature || cy >= feet[1] + tall",
    "if ((!it.nature && !kit111Solid()) || cy >= feet[1] + tall",
    'solid props: every body keeps foes out');
  edit('src/combat/arrowFlight.js', "from './bunnyfall/solidProps.js'",
    "import { coverDistance, coverStep } from '../ai/cover.js';",
    "import { coverStep } from '../ai/cover.js';\nimport { solidCoverDistance, solidOn } from './bunnyfall/solidProps.js';   // KIT111",
    'solid props: arrows import');
  edit('src/combat/arrowFlight.js', "coverStep(solidCoverDistance(c, m.pos",
    "coverStep(coverDistance(c, m.pos",
    "coverStep(solidCoverDistance(c, m.pos",
    'solid props: arrows stop on trees and rocks');
  edit('src/scenes/hostMagic.js', "from '../combat/bunnyfall/solidProps.js'",
    "import { coverDistance, coverStep } from '../ai/cover.js';",
    "import { coverStep } from '../ai/cover.js';\nimport { solidCoverDistance, solidOn } from '../combat/bunnyfall/solidProps.js';   // KIT111",
    'solid props: spells import');
  edit('src/scenes/hostMagic.js', "coverStep(solidCoverDistance(collider, pos, unit",
    "coverStep(coverDistance(collider, pos, unit",
    "coverStep(solidCoverDistance(collider, pos, unit",
    'solid props: spells stop on trees and rocks');
  edit('src/systems/uiPrefs.js', 'bfSolidProps:',
    "  bfSoloGates: true,",
    "  bfSolidProps: true,   // KIT111: trees and rocks are solid - stood on, arrows and spells stopped, foes kept out\n  bfClimbProps: true,   // KIT111: trees and boulders climbed\n  bfSoloGates: true,",
    'solid props: the settings');
  edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfSolidProps'",
    "  out.push(prefRow('bfSoloGates',",
    "  out.push(prefRow('bfSolidProps', 'Solid trees and rocks', 'Trees, rocks, stumps, crates and statues are real obstacles: you can stand on them, foes cannot walk through them, and arrows and spells stop on them.'));   // KIT111\n  out.push(prefRow('bfClimbProps', 'Climb trees and rocks', 'Push into a tree or a boulder taller than a metre to climb it (Climbing skill), then stand on top. Needs Solid trees and rocks.'));   // KIT111\n  out.push(prefRow('bfSoloGates',",
    'solid props: the setting rows');
}

// Kit 112: the user's "Stamina regen 0.5 x current / Sprint cost 2x current / Jump cost 1 stamina" - the refill 180 s
// empty to full and the sprint half a point a second (dodgeCost.js); a jump costs exactly 1 stamina point (worldTick).
{
  edit('src/systems/worldTick.js', 'KIT112: a jump costs one stamina point',
    "    sinks.drainFatigue?.(Math.trunc(FATIGUE_LOSS.Jumping * fatigueMultiplier * effectiveDrainScale));   // BALANCE1: exertion's scale",
    "    sinks.drainFatigue?.(fatigueMultiplier);   // KIT112: a jump costs one stamina point (was FATIGUE_LOSS.Jumping x the multiplier x exertion's scale)",
    'stamina: jump 1 point');
  const M = 'src/ui/enhanced/enhancedMenu.js';
  const was = read(M);
  const now = was
    .replace("Sprinting (the stick pushed all the way) drains a quarter of a stamina point a second; walking and running drain nothing and let stamina refill.", "Sprinting (the stick pushed all the way) drains half a stamina point a second, a jump 1 point; walking and running drain nothing and let stamina refill.")
    .replace("Stamina climbs back on its own, 3 seconds after you last spent it: empty to full in 90 seconds.", "Stamina climbs back on its own, 3 seconds after you last spent it: empty to full in 180 seconds.");
  if (now !== was) { write(M, now); changed++; say('  ok the menu rows (kit 112)'); }
}

// Kit 113: BUNNYFALL app-v0.1.14679 (the "gameplay and roleplay renaissance, all lanes" release) - the parts that fit
// DFF: E6 fight profiles (renaissance/fightProfiles.js into ai/tactics.js and tells.js blowCooldown), D-18 the massive
// foe's blow-weight cap, F1 the melee press buffer and F2 the bow press through recovery (combat/playerWeapon.js), and a
// ranged foe on an Enhanced AI route facing its target (ai/enhancedMotor.js).
{
  const T = 'src/ai/tactics.js';
  edit(T, "renaissance/fightProfiles.js';   // KIT113",
    "import { noteFeud } from '../systems/feudLedger.js';",
    "import { noteFeud } from '../systems/feudLedger.js';\nimport { profileTokens, profileCoward, backsOffHurt, kiteBand, feintsAlways, afterBlow, holdsBlow, offFacing, profileHold, profileBreaks, profileWindup, BREAK_SECONDS } from '../combat/bunnyfall/renaissance/fightProfiles.js';   // KIT113",
    'profiles: tactics import');
  edit(T, "afterBlow(s, ai.vitals?.(), now, TACT);   // KIT113",
    "    s.backUntil = now + TACT.RECOVER_HOP;\n    handOn(ai, s, now);",
    "    s.backUntil = now + TACT.RECOVER_HOP;\n    afterBlow(s, ai.vitals?.(), now, TACT);   // KIT113: a brute stands, a stalker slips out\n    handOn(ai, s, now);",
    'profiles: after an overreach');
  edit(T, "(dist >= kiteBand(ai.vitals?.(), TACT.KITE_IN, TACT.KITE_OUT)[0] || s.kiting",
    "(dist >= TACT.KITE_IN || s.kiting",
    "(dist >= kiteBand(ai.vitals?.(), TACT.KITE_IN, TACT.KITE_OUT)[0] || s.kiting",
    'profiles: a caster shoots from further');
  edit(T, "const kit113Broke =",
    "    if (!v.fearless && !v.shadowBoss && !s.fled && share < TACT.FLEE_SHARE && isCoward(v.mobileType) && ai.predictedTargetPos) {",
    "    const kit113Broke = !v.fearless && !v.shadowBoss && !s.fled && profileBreaks(ai, b, v, now);   // KIT113: a broken pack, a swarm's last\n    if (ai.predictedTargetPos && (kit113Broke || (!v.fearless && !v.shadowBoss && !s.fled && share < TACT.FLEE_SHARE && profileCoward(v, isCoward(v.mobileType))))) {",
    'profiles: a pack breaks');
  edit(T, "kit113Broke ? BREAK_SECONDS",
    "      ai.flee(from, TACT.FLEE_SECONDS);",
    "      ai.flee(from, kit113Broke ? BREAK_SECONDS : TACT.FLEE_SECONDS);",
    'profiles: a broken pack runs longer');
  edit(T, "backsOffHurt(v) &&",
    "      !v.shadowBoss &&\n      s.hp.length > 1 &&",
    "      !v.shadowBoss &&\n      backsOffHurt(v) &&\n      s.hp.length > 1 &&",
    'profiles: a brute never backs off hurt');
  edit(T, "afterBlow(s, v, now, TACT);   // KIT113",
    "    s.backUntil = now + TACT.RECOVER_HOP; // FEEDBACK: a hop out, not a retreat\n",
    "    s.backUntil = now + TACT.RECOVER_HOP; // FEEDBACK: a hop out, not a retreat\n    afterBlow(s, v, now, TACT);   // KIT113\n",
    'profiles: after a swing');
  edit(T, "kiteBand(v, TACT.KITE_IN, TACT.KITE_OUT)[1]",
    "    if (s.kiting ? dist < TACT.KITE_OUT : dist < TACT.KITE_IN) {",
    "    if (s.kiting ? dist < kiteBand(v, TACT.KITE_IN, TACT.KITE_OUT)[1] : dist < kiteBand(v, TACT.KITE_IN, TACT.KITE_OUT)[0]) {   // KIT113: a caster's band",
    'profiles: the kite band');
  edit(T, "TACT.MELEE_TOKENS) + profileTokens(v)",
    "  const maxMelee = v?.apotheosisAvatar ? 8 : TACT.MELEE_TOKENS;",
    "  const maxMelee = (v?.apotheosisAvatar ? 8 : TACT.MELEE_TOKENS) + profileTokens(v);   // KIT113: a swarm, one more",
    'profiles: tokens');
  edit(T, "const kit113Stalk =",
    "  if (s.state === 'engage' && b.melee.has(ai) && tf && ai.canAct !== false && now >= (s.blowReady ?? 0)) {",
    "  const kit113Stalk = s.state === 'engage' && holdsBlow(s, v, now, key === LOCAL && _me ? offFacing(ai.feet, _me.feet, [_me.fx, 0, _me.fz]) : null, b.melee.size + b.waiting.size + b.ranged.size > 1);   // KIT113: a stalker waits for a back, a pack hunter for a side\n  if (s.state === 'engage' && !kit113Stalk && b.melee.has(ai) && tf && ai.canAct !== false && now >= (s.blowReady ?? 0)) {",
    'profiles: holding the blow');
  edit(T, "if (s.state === 'engage' && !kit113Stalk) {",
    "  if (s.state === 'engage') {\n    ai._tacStrike = true;\n    return false;\n  } // the classic walk in and swing",
    "  if (s.state === 'engage' && !kit113Stalk) {\n    ai._tacStrike = true;\n    return false;\n  } // the classic walk in and swing",
    'profiles: no walk-in while stalking');
  edit(T, "profileHold(ai, v, targetFeet(ai, key)",
    "  return holdRing(ai, s, b, ux, uz, dist, hold, now, face);\n}",
    "  return ((s.state === 'wait' || s.state === 'engage') && profileHold(ai, v, targetFeet(ai, key), key === LOCAL && _me ? [_me.fx, 0, _me.fz] : null, walkAway)) || holdRing(ai, s, b, ux, uz, dist, hold, now, face);   // KIT113: flanks, stalks\n}",
    'profiles: stances');
  edit(T, "* (sig ? 1 : profileWindup(ent))",
    "      : windupSeconds(BLOW[shape].windup, ent, { guard, reflexes: liveReflexes() });",
    "      : windupSeconds(BLOW[shape].windup, ent, { guard, reflexes: liveReflexes() }) * (sig ? 1 : profileWindup(ent));   // KIT113",
    'profiles: wind-ups');
  edit(T, "|| feintsAlways(ent,",
    "    feints(blowFamily(ent.mobileType), ent, n - (s.lastFeint ?? -Infinity)) &&",
    "    (feints(blowFamily(ent.mobileType), ent, n - (s.lastFeint ?? -Infinity)) || feintsAlways(ent, n - (s.lastFeint ?? -Infinity), TELL.FEINT_GAP)) &&   // KIT113: a duelist feints at any level",
    'profiles: feints');
  edit(T, "s.blow = b;\n  s.stalkFrom = null;",
    "  s.blow = b;\n  setLiveBlow(ai, b);\n  s.state = 'windup';\n  const swings",
    "  s.blow = b;\n  s.stalkFrom = null;\n  setLiveBlow(ai, b);\n  s.state = 'windup';\n  const swings",
    'profiles: a wind-up ends the stalk');
  edit(T, "if (afterBlow(s, ai.vitals?.(), now, TACT))",
    "  } // AUDIT TELL O5: a peer's perfect dodge is the peer's to see\n  s.state = 'engage';",
    "  } // AUDIT TELL O5: a peer's perfect dodge is the peer's to see\n  if (afterBlow(s, ai.vitals?.(), now, TACT)) { handOn(ai, s, now); ai._tacStrike = false; ai._tacShoot = false; ai.moving = false; return true; }   // KIT113\n  s.state = 'engage';",
    'profiles: after a landed blow');
  edit('src/ai/tells.js', "profileCadence as kit113Cadence",
    "import { getItemHands, ITEM_HANDS } from '../characters/equipTable.js';",
    "import { getItemHands, ITEM_HANDS } from '../characters/equipTable.js';\nimport { profileCadence as kit113Cadence } from '../combat/bunnyfall/renaissance/fightProfiles.js';   // KIT113",
    'profiles: tells import');
  edit('src/ai/tells.js', "reflexesCooldownMult(reflexes) *\n    kit113Cadence(ent)",
    "    reflexesCooldownMult(reflexes)\n  );",
    "    reflexesCooldownMult(reflexes) *\n    kit113Cadence(ent)   // KIT113: an archetype's cadence\n  );",
    'profiles: cooldown cadence');
  edit('src/ui/enhanced/enhancedMenu.js', "prefRow('bfFightProfiles'",
    "  out.push(prefRow('bfSoloGates',",
    "  out.push(prefRow('bfFightProfiles', 'Enemy fight styles', 'With Enhanced AI, each creature fights as a brute, duelist, pack hunter, caster, swarm or stalker: packs flank and break at half, stalkers go for your back, brutes stand still after a blow.'));   // KIT113\n  out.push(prefRow('bfSoloGates',",
    'profiles: the setting row');
  edit('src/systems/uiPrefs.js', 'bfFightProfiles:',
    "  bfSoloGates: true,",
    "  bfFightProfiles: true,   // KIT113: Bunnyfall's six fight archetypes\n  bfSoloGates: true,",
    'profiles: the setting');
  // D-18: a massive foe caps a blow's weight stack
  edit('src/scenes/hostCombat.js', "weightClass as kit113WeightClass",
    "import { blowK, blowWeight, behind, TELL } from '../ai/tells.js';",
    "import { blowK, blowWeight, behind, TELL, weightClass as kit113WeightClass } from '../ai/tells.js';",
    'massive cap: import');
  edit('src/scenes/hostCombat.js', "kit113WeightClass(w) === 'massive'",
    "  const v = blowWeight(damage, k, { back: back && !watchful, weak });\n  const w = typeof weight === 'function' ? weight() : weight;",
    "  const w = typeof weight === 'function' ? weight() : weight;\n  const v = blowWeight(damage, kit113WeightClass(w) === 'massive' ? Math.min(k, 0.95) : k, { back: back && !watchful, weak });   // KIT113 (Bunnyfall D-18): no single front blow breaks a massive foe's poise floor",
    'massive cap: the blow');
  // F2: a bow press during recovery draws on the first legal frame while held; F1: a refused melee press waits 0.2 s
  const W = 'src/combat/playerWeapon.js';
  edit(W, "this._bowPressPending = false;   // KIT113",
    "        if (rise && m.state !== 'StrikeUp' && machineAttack(m, 'StrikeUp')) return 'StrikeUp';",
    "        if (!held) this._bowPressPending = false;   // KIT113 (Bunnyfall F2): a press the recovering bow refuses is kept while held\n        if ((rise || this._bowPressPending) && m.state !== 'StrikeUp') {\n          if (machineAttack(m, 'StrikeUp')) { this._bowPressPending = false; return 'StrikeUp'; }\n          if (rise) this._bowPressPending = true;\n        }",
    'press buffer: bow');
  edit(W, "KIT113 (Bunnyfall F1)",
    "    this._bowHeld = false;\n    // AUDIT 28 W11",
    "    this._bowHeld = false;\n    // KIT113 (Bunnyfall F1): a melee press the busy weapon refused waits MELEE_PRESS_BUFFER_S for the first free frame, one deep\n    if (this._kitBuf) {\n      if (!(this.machine.now - this._kitBuf.at <= 0.2)) this._kitBuf = null;\n      else if (this._attack(this._kitBuf.strike)) { const s = this._kitBuf.strike; this._kitBuf = null; this._clickHeld = held; this._gestureClear(); return s; }\n    }\n    // AUDIT 28 W11",
    'press buffer: the retry');
  edit(W, [
    "if (rise) this._kitBuf = { strike, at: this.machine.now };",
    "if (wantPress) this._kitBuf = { strike, at: this.machine.now, chosen: true, heavy: null };",
  ],
    "      const strike = this._rollClickStrike(rolls);\n      return this._attack(strike) ? strike : null; // TWO-HANDS: the law picks the hand\n    }\n    this._clickHeld = false;",
    "      const strike = this._rollClickStrike(rolls);\n      if (this._attack(strike)) return strike; // TWO-HANDS: the law picks the hand\n      if (rise) this._kitBuf = { strike, at: this.machine.now };   // KIT113: kept 0.2 s\n      return null;\n    }\n    this._clickHeld = false;",
    'press buffer: a click');
  edit(W, [
    "if (strike) this._kitBuf = { strike, at: this.machine.now };",
    "if (strike) this._kitBuf = { strike, at: this.machine.now, chosen: true, heavy: null };",
  ],
    "    if (strike && this._attack(strike)) return strike; // TWO-HANDS: the law picks the hand\n    return null;\n  }",
    "    if (strike && this._attack(strike)) return strike; // TWO-HANDS: the law picks the hand\n    if (strike) this._kitBuf = { strike, at: this.machine.now };   // KIT113: kept 0.2 s\n    return null;\n  }",
    'press buffer: a drag');
  // a ranged foe on an Enhanced AI route faces its target, so it shoots and casts
  edit('src/ai/enhancedMotor.js', "this.hasBowAttack || this.hasMagickaToCast?.()",
    "    if (!last && p && this.inSight && this._dist <= this.stopDistance) {",
    "    if (!last && p && this.inSight && (this._dist <= this.stopDistance || this.hasBowAttack || this.hasMagickaToCast?.())) {   // KIT113 (Bunnyfall): a ranged foe in sight takes its target, not the route's corner",
    'ranged foes face their target');
}

// Kit 117: the compass rose's REST (lower-right corner) and TACTICAL (right margin) doors - src/ui/dialExtras.js.
{
  edit('src/ui/pixelDial.js', "from '../combat/bunnyfall/dialExtras.js';   // KIT117",
    "import { eventMeans } from './input.js';",
    "import { eventMeans } from './input.js';\nimport { addDialExtras } from '../combat/bunnyfall/dialExtras.js';   // KIT117",
    'dial: extras import');
  edit('src/ui/pixelDial.js', "addDialExtras(root, rose, (h) => close(h));",
    "  root.append(rose);\n",
    "  root.append(rose);\n  addDialExtras(root, rose, (h) => close(h));   // KIT117: Rest at the lower-right corner, Tactical on the right\n",
    'dial: rest and tactical doors');
}

// Kit 54 repair: before update 54 the kit added the dungeon's falling-bodies line again on every rebuild. Keep one.
(function dedupeDeathFall() {
  const rel = 'src/scenes/dungeonContext.js';
  if (!fs.existsSync(path.join(ROOT, rel))) return;
  const line = "    _mobileBatches.push(...bfDeathFallBatches(renderer));   // BF-COMBAT1: the falling bodies, with the foes\n";
  const s = read(rel), n = s.split(line).length - 1;
  if (n <= 1) return;
  const i = s.indexOf(line) + line.length;
  write(rel, s.slice(0, i) + s.slice(i).split(line).join(''));
  changed++;
  say(`  ok removed ${n - 1} repeated falling-bodies line${n > 2 ? 's' : ''}`);
})();

// ---------------------------------------------------------------- done
say(`\nDone: ${changed} changed, ${skipped} already there, ${failed} failed.`);
if (failed) { say('Some edits failed (the game source differs from what this kit expects). Send a screenshot.'); process.exit(2); }
say('Now rebuild: bash rebuild.sh');
