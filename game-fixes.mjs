// Daggerfall Ultimate: the bugs found in the whole-game check. Takes the place of bug-fixes.mjs (which may be in already or not).
//   node game-fixes.mjs   (inside the game folder; safe to run again)
import fs from 'node:fs';
import path from 'node:path';
const stop = (why) => { console.log('NOTHING was changed: ' + why + '\nSend me a screenshot of this.'); process.exit(1); };
const EDITS = [
 [
  "src/scenes/world.js",
  [
   "  const riteHost = gateOmen && params.has('online') ? createRiteHost({   // BF-GATES1: the faithful's rite stays online   // SOLO-RITE: in single player too, its word answered here\n",
   "  const riteHost = gateOmen && params.has('online') ? createRiteHost({   // BF-GATES1: the faithful's rite stays online\n"
  ],
  "  const riteHost = gateOmen ? createRiteHost({   // SOLO-RITE: in single player too, its word answered here\n"
 ],
 [
  "src/scenes/invasionField.js",
  [
   "    const foe = fight.foes.get(num);\n    if (foe === 'pending') return;\n"
  ],
  "    let foe = fight.foes.get(num);\n    if (foe === 'pending') return;\n    const stood = deps.pool?.()?.foes;\n    if (foe && !dead && ((foe.dead && !foe._inv?.dying) || (!foe.dead && Array.isArray(stood) && !stood.includes(foe)))) { fight.foes.delete(num); foe = undefined; }   // the street was made anew (a save loaded): it is stood again\n"
 ],
 [
  "src/systems/cityEvents/cityEvents.js",
  [
   "      else { news('told'); if (cityEventBegun(ev, t)) news('go'); }\n"
  ],
  "      else news(cityEventBegun(ev, t) ? 'go' : 'told');\n"
 ],
 [
  "src/render/townSight.js",
  [
   "    if (!this.live) return;\n    this.frame++;\n"
  ],
  "    if (!this.live) { tell.cells = tell.drawn = tell.hidden = tell.folk = 0; return; }\n    this.frame++;\n"
 ],
 [
  "android/web/android.js",
  [
   "  var ASK_KEY = 'dff.android.backupAsk';\n  var backupTimer = null, backupNote = '';"
  ],
  "  var ASK_KEY = 'dff.android.backupAsk';\n  // BACKUP-KEEP: the chosen folder holds saves this phone does not have (a new install): nothing is written over them until\n  // they are restored, or given up by a tap.\n  var HOLD_KEY = 'dff.android.backupHold', giveUpAt = 0;\n  function backupHeld() { return recall(HOLD_KEY) === '1'; }\n  function holdBackup(on) { remember(HOLD_KEY, on ? '1' : '0'); }\n  function onlyInBackup(o) {\n    var here = localKeys();\n    return o && o.keys ? countSaves(Object.keys(o.keys).filter(function (k) { return here.indexOf(k) < 0; })) : 0;\n  }\n  var backupTimer = null, backupNote = '';"
 ],
 [
  "android/web/android.js",
  [
   "    if (!k || /^dagger\\.(account|online)/.test(k)) return false;   // sign-in secrets stay out\n    if (k === LAST_KEY || k === ASK_KEY) return false;\n    return /^dagger\\.|^dff\\./.test(k);"
  ],
  "    if (!k || /^dagger\\.(account|online)/.test(k)) return false;   // sign-in secrets stay out\n    if (k === LAST_KEY || k === ASK_KEY || k === HOLD_KEY) return false;\n    return /^dagger\\.|^dff\\./.test(k);"
 ],
 [
  "android/web/android.js",
  [
   "    if (!n) return 'No saves to back up yet.';\n    names.forEach(function (k) { try { keys[k] = localStorage.getItem(k); } catch (e) { } });"
  ],
  "    if (!n) return 'No saves to back up yet.';\n    if (backupHeld()) {\n      var gone = onlyInBackup(readBackup());\n      if (gone && !(Date.now() - giveUpAt < 10000)) {\n        giveUpAt = Date.now();\n        return 'That folder has ' + gone + (gone === 1 ? ' save' : ' saves') + ' this phone does not have. Restore first, or tap again to write over ' + (gone === 1 ? 'it.' : 'them.');\n      }\n      holdBackup(false);\n    }\n    names.forEach(function (k) { try { keys[k] = localStorage.getItem(k); } catch (e) { } });"
 ],
 [
  "android/web/android.js",
  [
   "  function scheduleBackup() {\n    if (!canBackup || !autoBackup()) return;\n    clearTimeout(backupTimer);"
  ],
  "  function scheduleBackup() {\n    if (!canBackup || !autoBackup() || backupHeld()) return;\n    clearTimeout(backupTimer);"
 ],
 [
  "android/web/android.js",
  [
   "    });\n    if (failed) return 'Restored, but ' + failed + ' entries did not fit in the game storage.';"
  ],
  "    });\n    if (!failed) holdBackup(false);\n    if (failed) return 'Restored, but ' + failed + ' entries did not fit in the game storage.';"
 ],
 [
  "android/web/android.js",
  [
   "    remember(ASK_KEY, 'done');\n    if (localSaveCount()) { say('Folder: ' + label + '. ' + backupNow()); return; }\n    var o = readBackup();\n    if (o && o.count) offerRestore(o, label);"
  ],
  "    remember(ASK_KEY, 'done');\n    var o = readBackup();\n    holdBackup(onlyInBackup(o) > 0);\n    if (backupHeld()) { offerRestore(o, label); return; }\n    if (localSaveCount()) { say('Folder: ' + label + '. ' + backupNow()); return; }\n    if (o && o.count) offerRestore(o, label);"
 ],
 [
  "android/web/android.js",
  [
   "      showBar('Found ' + o.count + (o.count === 1 ? ' save' : ' saves') + ' in ' + label + ' (backup from ' + backupAge(o) + '). Restore them?',\n        [['Restore', function () { showBar(restoreBackup(o), []); }, true], ['Not now', null]]);\n    };"
  ],
  "      showBar('Found ' + o.count + (o.count === 1 ? ' save' : ' saves') + ' in ' + label + ' (backup from ' + backupAge(o) + '). Restore them?',\n        [['Restore', function () { showBar(restoreBackup(o), []); }, true]].concat(localSaveCount()\n          ? [['Use this phone\\'s', function () { giveUpAt = Date.now(); say(backupNow()); }]] : [], [['Not now', null]]));\n    };"
 ],
 [
  "android/web/android.js",
  [
   "      var f = saveFolder(), n = localSaveCount(), ask = recall(ASK_KEY);\n      if (f && !n) {\n        var o = readBackup();\n        if (o && o.count) offerRestore(o, f);\n        return;"
  ],
  "      var f = saveFolder(), n = localSaveCount(), ask = recall(ASK_KEY);\n      if (f && (!n || backupHeld())) {\n        var o = readBackup();\n        holdBackup(onlyInBackup(o) > 0);\n        if (o && o.count && (!n || backupHeld())) offerRestore(o, f);\n        return;"
 ],
 [
  "src/combat/twoHands/spellHand.js",
  [
   " *  cast pressed now waits for the blow. */\nexport const spellHandBusy = () => (live.up || live.fits) && live.busy;\n/** AUDIT SPELL-HAND L4-1: a cast press is waiting for the weapon's blow - the rig starts no new blow while it does, so a"
  ],
  " *  cast pressed now waits for the blow. */\n// Every hand, not only the spell hand's: with DFU's two-handed cast (fists, a two-hander, a bow, a shield or a pair) a cast\n// that started mid-blow let the hidden blow still land, so a swing and a cast hit in the same moment.\nexport const spellHandBusy = () => live.busy;\n/** AUDIT SPELL-HAND L4-1: a cast press is waiting for the weapon's blow - the rig starts no new blow while it does, so a"
 ],
 [
  "src/combat/weapon/weaponRig.js",
  [
   "        fpArm.setOffWeaponGlow?.(offItem ? meshGlow(offItem) : null, offItem);\n        fpArm.setHandGlow?.(wrapsMeshGlow() ?? (armItem ? null : fistGlow()));   // HAND-WRAPS: the fists wear the wraps' glow (bible/05-Combat/Hand-Wraps.md); ARMORY-FISTS: bare, the kit's weapon piece\n        // MW-D32: THE BODY FOLLOWS THE EQUIP TABLE. The same per-frame"
  ],
  "        fpArm.setOffWeaponGlow?.(offItem ? meshGlow(offItem) : null, offItem);\n        // The werewolf's claws ARE its hands, so they wear the glow the classic claws sprite wears\n        fpArm.setHandGlow?.(armItem?.werecreatureClaws ? glowOf(armItem) : (wrapsMeshGlow() ?? (armItem ? null : fistGlow())));   // HAND-WRAPS: the fists wear the wraps' glow (bible/05-Combat/Hand-Wraps.md); ARMORY-FISTS: bare, the kit's weapon piece\n        // MW-D32: THE BODY FOLLOWS THE EQUIP TABLE. The same per-frame"
 ],
 [
  "src/player/climb/climbFeel.js",
  [
   "import { PARKOUR_GRIP_LOW, PARKOUR_HAND_SPAN } from '../parkour.js';\nimport { ClimbSounds } from './climbSounds.js'; // the ear's half, framed with the eye's"
  ],
  "import { PARKOUR_GRIP_LOW, PARKOUR_HAND_SPAN } from '../parkour.js';\nimport { LEAP_TURN_S } from './leapSteer.js';\nimport { ClimbSounds } from './climbSounds.js'; // the ear's half, framed with the eye's"
 ],
 [
  "src/player/climb/climbFeel.js",
  [
   "  TURN_TAU: 0.12, // the turn's time constant (s): most of it within three of them\n  EJECT_TURN_S: 0.3,\n});"
  ],
  "  TURN_TAU: 0.12, // the turn's time constant (s): most of it within three of them\n  EJECT_TURN_S: LEAP_TURN_S,\n});"
 ],
 [
  "src/player/motor.js",
  [
   "} from './parkour.js';\n// A6: PlayerMoveScanner is a component on the player object in DFU"
  ],
  "} from './parkour.js';\nimport { leapUnlessSteered } from './climb/leapSteer.js';\n// A6: PlayerMoveScanner is a component on the player object in DFU"
 ],
 [
  "src/player/motor.js",
  [
   "    if (this.grounded || this.swimming || this.sunk || this._wall) this._pkLeap = null;\n    const on = this._pkOn = !!pk.enabled?.();"
  ],
  "    if (this.grounded || this.swimming || this.sunk || this._wall) this._pkLeap = null;\n    else if (this._pkLeap && this.enhancedJumping?.()) this._pkLeap = leapUnlessSteered(this._pkLeap, input, yaw, dt);   // steered, it is the Jump spell's jump: its air control, and a catch that looks the player's way\n    const on = this._pkOn = !!pk.enabled?.();"
 ],
 [
  "src/player/motor.js",
  [
   "    this.jumping = true;\n    this.falling = false;\n    this.fallStart = this.pos[1];\n    this.parkoured = this.parkoured ? [].concat(this.parkoured, 'leap') : 'leap';   // AUDIT CLIMB-ARC L13"
  ],
  "    this.jumping = true;\n    this.falling = false;\n    this.isSneaking = this.isSneaking && this._sneakMode;   // the crouch that let the body down onto the wall is over: its crawl is no pace to steer the flight at\n    this.fallStart = this.pos[1];\n    this.parkoured = this.parkoured ? [].concat(this.parkoured, 'leap') : 'leap';   // AUDIT CLIMB-ARC L13"
 ],
 [
  "src/player/motor.js",
  [
   "      if (!this.paralyzed) this._headDipHandling(sin, cos);\n    } else if (this.enhancedJumping?.() && !this._pkLeap && !this.techFlight) {   // AUDIT CLIMB-ARC L3: a leap's flight keeps its launch; TECH1: and a technique's\n      // AUDIT 64 F2 - AcrobatMotor.CheckAirControl (:130-151), the"
  ],
  "      if (!this.paralyzed) this._headDipHandling(sin, cos);\n    } else if (this.enhancedJumping?.() && !this._pkLeap && !this.techFlight) {   // a leap's flight keeps its launch until steered (climb/leapSteer.js), a technique's to its end\n      // AUDIT 64 F2 - AcrobatMotor.CheckAirControl (:130-151), the"
 ],
 [
  "src/scenes/dungeonContext.js",
  [
   "import { HIT_KINDS } from '../net/gate/gateBrain.js';   // WB4b: a blow on the court's boss says its kind\nimport { bossReach } from '../world/gate/gateBoss.js';   // WB4b: a swing meets the court's boss at his skin\nimport { playerMeleeCanHit } from '../combat/playerWeapon.js';   // PVPDUNGEON"
  ],
  "import { HIT_KINDS } from '../net/gate/gateBrain.js';   // WB4b: a blow on the court's boss says its kind\nimport { bodySight } from '../world/gate/gateBoss.js';   // a swing meets a body the relay runs at its surface, or where the look aims at it\nimport { playerMeleeCanHit } from '../combat/playerWeapon.js';   // PVPDUNGEON"
 ],
 [
  "src/scenes/dungeonContext.js",
  [
   "  }\n  /** How the swing sees him: the distance to his body's SURFACE (his axis is `radius` in and his middle `height/2` up - a\n   *  point-centre law would ask a swing to reach 3 m into him), in view at the nearest point of him, the way to it\n   *  clear. */\n  function bossSight(eye, inViewFn, boss) {\n    const { point: p, dist } = bossReach(eye, boss.ai);   // world/gate/gateBoss.js: the nearest point of his surface, and the reach to it\n    const vx = p[0] - eye[0], vy = p[1] - eye[1], vz = p[2] - eye[2], ray = Math.hypot(vx, vy, vz), l = ray || 1;\n    const hit = collider.raycast(eye, [vx / l, vy / l, vz / l], ray);\n    return { dist, inView: inViewFn(p), losClear: !Number.isFinite(hit) || hit >= ray - 1e-3 };\n  }"
  ],
  "  }\n  /** How the swing sees a body the relay runs (world/gate/gateBoss.js bodySight). */\n  function bossSight(eye, inViewFn, boss, look) {\n    return bodySight(eye, look, boss.ai, inViewFn, (from, dir, length) => collider.raycast(from, dir, length));\n  }"
 ],
 [
  "src/scenes/dungeonContext.js",
  [
   "    const canSee = (f) => {\n      if (f === boss) return bossSight(eye, inViewFn, boss);\n      if (f.crystal != null) return bossSight(eye, inViewFn, f);   // WB9c: a crystal of Oblivion by its surface, as he is\n      if (f.host != null) return bossSight(eye, inViewFn, f);   // WB11c: one of his host by its surface\n      if (f.rival != null) return bossSight(eye, inViewFn, f);   // ARENA4: my opponent by their surface\n      const h = f.ai.height ?? CAPSULE_HEIGHT;"
  ],
  "    const canSee = (f) => {\n      if (f === boss) return bossSight(eye, inViewFn, boss, lookDir);\n      if (f.crystal != null) return bossSight(eye, inViewFn, f, lookDir);   // WB9c: a crystal of Oblivion by its surface, as he is\n      if (f.host != null) return bossSight(eye, inViewFn, f, lookDir);   // WB11c: one of his host by its surface\n      if (f.rival != null) return bossSight(eye, inViewFn, f, lookDir);   // ARENA4: my opponent by their surface\n      const h = f.ai.height ?? CAPSULE_HEIGHT;"
 ],
 [
  "src/scenes/ketch/ketchFight.js",
  [
   "import { wordShare } from '../../combat/healthShare.js';\nimport { setBatchHitFlash, setBatchGlint } from '../../systems/hitFlash.js';\nimport { GateTelegraphRenderer, telegraphPrograms, TELEGRAPH_STYLE, TELEGRAPH_EDGE_DAGON, TELEGRAPH_EDGE, TELEGRAPH_POOL } from '../../render/gate/gateTelegraph.js';"
  ],
  "import { wordShare } from '../../combat/healthShare.js';\nimport { setBatchHitFlash, setBatchGlint, hitFlashStrength } from '../../systems/hitFlash.js';\nimport { GateTelegraphRenderer, telegraphPrograms, TELEGRAPH_STYLE, TELEGRAPH_EDGE_DAGON, TELEGRAPH_EDGE, TELEGRAPH_POOL } from '../../render/gate/gateTelegraph.js';"
 ],
 [
  "src/scenes/ketch/ketchFight.js",
  [
   "const NONE = Object.freeze([]);\n"
  ],
  "const NONE = Object.freeze([]);\n/** A fork my blow meets flares in its own blue at its tines, this bright at the flash's peak, this far. */\nexport const KT_FORK_FLARE = Object.freeze({ color: Object.freeze([0.55, 0.9, 1.0]), gain: 3, range: 7 });\n"
 ],
 [
  "src/scenes/ketch/ketchFight.js",
  [
   "  let warden = null, wardenStandIn = null, forkStandIn = null, blowSeq = 0;\n  /** AUDIT SHIP 4: ONE SWING ONE SEQUENCE (gateCourt.js blowQ) - the bodies a blow meets in a frame share it; a body met again is a new one */"
  ],
  "  let warden = null, wardenStandIn = null, forkStandIn = null, blowSeq = 0;\n  /** Each fork my blow last met, by its place in the song: when, and its tines (the dungeon's frame) - for its flare. */\n  const forkStruck = new Map();\n  /** AUDIT SHIP 4: ONE SWING ONE SEQUENCE (gateCourt.js blowQ) - the bodies a blow meets in a frame share it; a body met again is a new one */"
 ],
 [
  "src/scenes/ketch/ketchFight.js",
  [
   "      }\n      void heard;"
  ],
  "      }\n      // a struck fork's flare runs its course even when that blow broke it and the song went with it\n      for (const [c, struck] of forkStruck) {\n        const strength = hitFlashStrength((t - struck.at) / 1000) * KT_FORK_FLARE.gain;\n        if (!(strength > 0)) { forkStruck.delete(c); continue; }\n        const [x, y, z] = struck.tines;\n        _lights.push({ x, y, z, range: KT_FORK_FLARE.range, color: KT_FORK_FLARE.color.map((v) => v * strength), carried: true });\n      }\n      void heard;"
 ],
 [
  "src/scenes/ketch/ketchFight.js",
  [
   "      if (!fk || !Number.isInteger(c) || !(fk.c[c]?.[2] > 0) || !(dmg >= 1) || !link.joined()) return false;\n      return !!sendHit({ o: KW_FORK_ID0 + c, d: dmg, r, q: blowQ(KW_FORK_ID0 + c) });"
  ],
  "      if (!fk || !Number.isInteger(c) || !(fk.c[c]?.[2] > 0) || !(dmg >= 1) || !link.joined()) return false;\n      const tines = deckToDungeon(fk.c[c][0], KT_BRIDGE.y + KW_FORK.h, fk.c[c][1]);\n      forkStruck.set(c, { at: now(), tines });\n      play(BOSS_CUES.crystalHit, tines);\n      return !!sendHit({ o: KW_FORK_ID0 + c, d: dmg, r, q: blowQ(KW_FORK_ID0 + c) });"
 ],
 [
  "src/scenes/ketch/ketchFight.js",
  [
   "      for (const b of bodies.values()) destroyBatch(b);\n      bodies.clear(); hazards.clear(); judged.clear(); heard.clear();\n      if (warden) destroyBatch(warden);"
  ],
  "      for (const b of bodies.values()) destroyBatch(b);\n      bodies.clear(); hazards.clear(); judged.clear(); heard.clear(); forkStruck.clear();\n      if (warden) destroyBatch(warden);"
 ],
 [
  "src/scenes/quest/questBridge.js",
  [
   "import { passQuestEnded } from '../../systems/pass/passClient.js';   // STOREFRONT: and a Battle Pass find\nimport { setEscortQuestAway, setEscortQuestGone } from '../../ui/hud/hudEscortFaces.js';   // QUEST-SHELF-FACES: a quest set aside shows no faces; RPT1026-MISC FACE-ORPHAN: nor one gone"
  ],
  "import { passQuestEnded } from '../../systems/pass/passClient.js';   // STOREFRONT: and a Battle Pass find\nimport { repairMainStory, mendedAnything } from '../../systems/quest/storyRepair.js';\nimport { setEscortQuestAway, setEscortQuestGone } from '../../ui/hud/hudEscortFaces.js';   // QUEST-SHELF-FACES: a quest set aside shows no faces; RPT1026-MISC FACE-ORPHAN: nor one gone"
 ],
 [
  "src/scenes/quest/questBridge.js",
  [
   "      machine.seedSpine(notebook.getFinishedQuests().map((e) => e[0]?.render));   // MAIN-SPINE: ...and an opener it files began in this game\n      // AUDIT JOURNAL-CLEAN F3: ...and at the load, before any new quest can take a uid a stale id names"
  ],
  "      machine.seedSpine(notebook.getFinishedQuests().map((e) => e[0]?.render));   // MAIN-SPINE: ...and an opener it files began in this game\n      // the main story a fault doubled or stalled, mended on the record just read (storyRepair.js)\n      const mended = repairMainStory(machine);\n      if (mendedAnything(mended)) console.warn(`[quest] main story mended at load: ${JSON.stringify(mended)}`);\n      // AUDIT JOURNAL-CLEAN F3: ...and at the load, before any new quest can take a uid a stale id names"
 ],
 [
  "src/scenes/startsHost.js",
  [
   "import { gameStartQuests } from './quest/questBridge.js'; // AUDIT STARTS W5: a story never begun, begun at its load\nimport { Symbol as QuestSymbol } from '../systems/quest/symbol.js'; // AUDIT STARTS Q1: a task by the name the machine files it under"
  ],
  "import { gameStartQuests } from './quest/questBridge.js'; // AUDIT STARTS W5: a story never begun, begun at its load\nimport { SPINE, SPINE_CURSE } from '../systems/quest/mainSpine.js';\nimport { Symbol as QuestSymbol } from '../systems/quest/symbol.js'; // AUDIT STARTS Q1: a task by the name the machine files it under"
 ],
 [
  "src/scenes/startsHost.js",
  [
   "  function restored() {\n    const m = machine?.();\n    const begun =\n      !m ||\n      m.storyLegacy ||\n      (m.storyStarted?.size ?? 0) > 0 ||\n      [...(m.quests?.values?.() ?? [])].some(\n        (q) => isStartQuestName(q?.questName) || String(q?.questName ?? '').toUpperCase() === MAIN_QUEST_OPENER,\n      );\n    if (!begun) for (const name of gameStartQuests(HAND_START_QUEST)) m.startQuestByName(name);\n    return true;"
  ],
  "  function restored() {\n    const questMachine = machine?.();\n    const storyQuests = [MAIN_QUEST_OPENER, SPINE, SPINE_CURSE];\n    const begun =\n      !questMachine ||\n      questMachine.storyLegacy ||\n      (questMachine.storyStarted?.size ?? 0) > 0 ||\n      questMachine.spine?.opened === true ||\n      questMachine.spine?.ran === true ||\n      [...(questMachine.quests?.values?.() ?? [])].some(\n        (quest) =>\n          isStartQuestName(quest?.questName) || storyQuests.includes(String(quest?.questName ?? '').toUpperCase()),\n      );\n    if (!begun) for (const name of gameStartQuests(HAND_START_QUEST)) questMachine.startQuestByName(name);\n    return true;"
 ],
 [
  "src/scenes/travelView.js",
  [
   "  attackAsk: (name) => [`Attack ${name || 'them'}?`, 'You will travel straight to them.'], // OW-ATTACK: the box on an enemy's double-click   // AUDIT OW5 P5: a halt said - the panel only closed, and nobody knew why\n  byRoad: (name) => `To ${name}, by the road`,"
  ],
  "  attackAsk: (name) => [`Attack ${name || 'them'}?`, 'You will travel straight to them.'], // OW-ATTACK: the box on an enemy's double-click   // AUDIT OW5 P5: a halt said - the panel only closed, and nobody knew why\n  get bandAvoided() {\n    return t('travelView.bandAvoided', 'You have avoided a travelling band of enemies.');\n  },\n  get ok() {\n    return t('travelView.ok', 'OK');\n  },\n  byRoad: (name) => `To ${name}, by the road`,"
 ],
 [
  "src/scenes/world.js",
  [
   "import { bandsNear, wanderAt, bandSight, bandChaseStep, bandMakeSeed, bandSizeOf, bandLevelOf, bandStandBearing, BAND_LIFE_MS, BAND_CONTACT_M, BAND_CHASE_MPS, BAND_STAND_M, BAND_STAND_MIN_M, BAND_STAND_RETRY_MS, BAND_STAND_TRIES } from '../systems/travel/travelBands.js';   // TV7: the roaming bands; OW6: their number and their level\nimport { bandWordOf, validBandWord, chaseYields, bandLifeOf, bandNearMe, bandPixelOf, BAND_WORD_MS, BANDS_WIRE_MAX } from '../systems/travel/travelBands.js';   // TV7b: the chase, shared"
  ],
  "import { bandsNear, wanderAt, bandSight, bandChaseStep, bandMakeSeed, bandSizeOf, bandLevelOf, bandStandBearing, BAND_LIFE_MS, BAND_CONTACT_M, BAND_CHASE_MPS, BAND_STAND_M, BAND_STAND_MIN_M, BAND_STAND_RETRY_MS, BAND_STAND_TRIES } from '../systems/travel/travelBands.js';   // TV7: the roaming bands; OW6: their number and their level\nimport { createBandTrailLost } from '../systems/travel/bandTrailLost.js';\nimport { bandWordOf, validBandWord, chaseYields, bandLifeOf, bandNearMe, bandPixelOf, BAND_WORD_MS, BANDS_WIRE_MAX } from '../systems/travel/travelBands.js';   // TV7b: the chase, shared"
 ],
 [
  "src/scenes/world.js",
  [
   "  const _bandSpentAt = [];        // TV7b: the bands spent HERE, newest first - said on my frames so the others spend them too\n  let tvPlates = { at: null, list: [] };   // TV2: the known places about the traveller, rebuilt on a pixel change - AUDIT DEEP T2-4: and emptied by a load (above its readers: BOOT-TDZ)"
  ],
  "  const _bandSpentAt = [];        // TV7b: the bands spent HERE, newest first - said on my frames so the others spend them too\n  const bandTrailLost = createBandTrailLost({ wanderPlaceOf: (band) => wanderAt(band, bandNowMs(), bandOk) });\n  let tvPlates = { at: null, list: [] };   // TV2: the known places about the traveller, rebuilt on a pixel change - AUDIT DEEP T2-4: and emptied by a load (above its readers: BOOT-TDZ)"
 ],
 [
  "src/scenes/world.js",
  [
   "   *  journey walks), 'ignored' (a won roll's grace), 'avoided' (a won roll: the journey goes on) or 'stopped'. */\n  function journeyMet() { return travelOptions?.encounter?.() ?? null; }\n  // CAMP1 - GROUP ENCOUNTERS: one anchor point placed exactly like a"
  ],
  "   *  journey walks), 'ignored' (a won roll's grace), 'avoided' (a won roll: the journey goes on) or 'stopped'. */\n  function journeyMet(options) { return travelOptions?.encounter?.(options) ?? null; }\n  // CAMP1 - GROUP ENCOUNTERS: one anchor point placed exactly like a"
 ],
 [
  "src/scenes/world.js",
  [
   "    tvFind = { at: null, dg: -1, n: -1, list: [] };   // AUDIT OW5 D1: nor the find's\n    tvBandSeen = { at: null, life: -1, list: [] }; _bandChase.clear(); _bandSpent.clear(); _bandMake.clear(); _bandPos.clear(); _bandPeer.clear(); _bandSpentAt.length = 0; wildBands.prune(() => false);   // TV7: nor the bands - AUDIT-F3: nor what they had noticed (a band that chased the abandoned run chased again on the first frame, from wherever it stood)\n    travelView?.exit('load', true);   // AUDIT DEEP X-3: a load under the travel view cuts it first - its release put the head back over the camera the save restores"
  ],
  "    tvFind = { at: null, dg: -1, n: -1, list: [] };   // AUDIT OW5 D1: nor the find's\n    tvBandSeen = { at: null, life: -1, list: [] }; _bandChase.clear(); _bandSpent.clear(); _bandMake.clear(); _bandPos.clear(); _bandPeer.clear(); _bandSpentAt.length = 0; bandTrailLost.clear(); wildBands.prune(() => false);   // TV7: nor the bands - AUDIT-F3: nor what they had noticed (a band that chased the abandoned run chased again on the first frame, from wherever it stood)\n    travelView?.exit('load', true);   // AUDIT DEEP X-3: a load under the travel view cuts it first - its release put the head back over the camera the save restores"
 ],
 [
  "src/scenes/world.js",
  [
   "  let _tvAttack = null;       // { kind: 'band' | 'camp', id } - the enemy attacked, exempt from the slowdown\n  const tvEnemyMarkKey = (key) => key.startsWith('band:') || key.startsWith('camp:') || (key.startsWith('peer:') && _wildStrangerIds.has(key.slice(5)));   // PVPNEAR: a stranger's marker is an enemy's too"
  ],
  "  let _tvAttack = null;       // { kind: 'band' | 'camp', id } - the enemy attacked, exempt from the slowdown\n  const bandAttacked = (id) => _tvAttack?.kind === 'band' && _tvAttack.id === id;\n  const tvEnemyMarkKey = (key) => key.startsWith('band:') || key.startsWith('camp:') || (key.startsWith('peer:') && _wildStrangerIds.has(key.slice(5)));   // PVPNEAR: a stranger's marker is an enemy's too"
 ],
 [
  "src/scenes/world.js",
  [
   "    for (const id of _bandSpent) if (bandLifeOf(id) < life - 1) _bandSpent.delete(id);\n    for (let i = _bandSpentAt.length - 1; i >= 0; i--) if (bandLifeOf(_bandSpentAt[i]) < life - 1) _bandSpentAt.splice(i, 1);   // AUDIT OW4 B7: said no more"
  ],
  "    for (const id of _bandSpent) if (bandLifeOf(id) < life - 1) _bandSpent.delete(id);\n    bandTrailLost.prune((id) => bandLifeOf(id) >= life - 1);\n    for (let i = _bandSpentAt.length - 1; i >= 0; i--) if (bandLifeOf(_bandSpentAt[i]) < life - 1) _bandSpentAt.splice(i, 1);   // AUDIT OW4 B7: said no more"
 ],
 [
  "src/scenes/world.js",
  [
   "    if (pc) return pc;\n    const k = _bandPos.get(b.id);"
  ],
  "    if (pc) return pc;\n    const walkingBack = bandTrailLost.placeOf(b.id);\n    if (walkingBack) return walkingBack;\n    const k = _bandPos.get(b.id);"
 ],
 [
  "src/scenes/world.js",
  [
   "  }\n  /** TV7b: a peer's band word, heard off their foes frame (past the room test): their chases shown where they are - one"
  ],
  "  }\n  function sayBandAvoided() {\n    const line = TRAVEL_VIEW_TEXT.bandAvoided;\n    if (travelView?.active && showTravelViewConfirm({ rows: [line], yes: TRAVEL_VIEW_TEXT.ok, no: null })) return;\n    messageBox([line]);\n  }\n  /** TV7b: a peer's band word, heard off their foes frame (past the room test): their chases shown where they are - one"
 ],
 [
  "src/scenes/world.js",
  [
   "    _bandClock += dt * 1000;\n    const listed = travelViewBands(), sight = bandSight(tvBandSeen.night);   // AUDIT OW4 B8: the sight of the night the bands were made in"
  ],
  "    _bandClock += dt * 1000;\n    bandTrailLost.step(dt, worldTimeScale());\n    const listed = travelViewBands(), sight = bandSight(tvBandSeen.night);   // AUDIT OW4 B8: the sight of the night the bands were made in"
 ],
 [
  "src/scenes/world.js",
  [
   "        const mk = bandMake(c.band);\n        const met = bandRoom(mk) ? journeyMet() : null;\n        if (met === 'avoided') { _bandChase.delete(id); bandSpend(id); continue; }\n        if (met === 'ignored') { c.retryAt = now + BAND_STAND_RETRY_MS; continue; }"
  ],
  "        const mk = bandMake(c.band);\n        const met = bandRoom(mk) ? journeyMet({ sought: bandAttacked(id), silentAvoid: true }) : null;\n        if (met === 'avoided') { _bandChase.delete(id); wildBands.forget(id); bandTrailLost.lose(c.band, c.pos); sayBandAvoided(); continue; }\n        if (met === 'ignored') { c.retryAt = now + BAND_STAND_RETRY_MS; continue; }"
 ],
 [
  "src/scenes/world.js",
  [
   "      const d = Math.hypot(p.x - feet.x, p.z - feet.z) / NATIVE_PER_M;\n      if (!wildBands.step(b.id, { distM: d, reachM: sight, stealth, scaledDt: sdt, now: now / 1000 }).alerted) continue;"
  ],
  "      const d = Math.hypot(p.x - feet.x, p.z - feet.z) / NATIVE_PER_M;\n      if (!bandAttacked(b.id) && !bandTrailLost.mayNotice(b.id, d, sight)) continue;\n      if (!wildBands.step(b.id, { distM: d, reachM: sight, stealth, scaledDt: sdt, now: now / 1000 }).alerted) continue;"
 ],
 [
  "src/scenes/worldModes.js",
  [
   "import { WORLD_CONTEXT } from '../systems/teleportAnchor.js';   // A10: SetAnchor's world context, one enum for the three hosts\nimport { stampLayout, layoutStampAt, layoutLocationKeyOfMapId, layoutsMatch } from '../systems/layoutPins.js';   // WD3: an interior's scene keeps its town's layout\n// S40: resting where the player has a claim - the rented-room finder"
  ],
  "import { WORLD_CONTEXT } from '../systems/teleportAnchor.js';   // A10: SetAnchor's world context, one enum for the three hosts\nimport { stampLayout, layoutStampOfVisit, layoutLocationKeyOfMapId, layoutsMatch } from '../systems/layoutPins.js';   // WD3: an interior's scene keeps its town's layout\n// S40: resting where the player has a claim - the rented-room finder"
 ],
 [
  "src/scenes/worldModes.js",
  [
   "   *  stamped with none, and its room is keyed as Daggerfall's). One answer for the scene, the room and its memory. */\n  const visitLayoutNow = () => { const k = layoutLocationKeyOfMapId(questSceneCtx?.()?.mapId ?? 0); return k != null ? layoutStampAt(k) : null; };\n  let _visitLayout = null;   // WD3 (AUDIT WD3 R4): the town's layout when this visit began - its scene is stamped with it"
  ],
  "   *  stamped with none, and its room is keyed as Daggerfall's). One answer for the scene, the room and its memory. */\n  const visitLayoutNow = () => layoutStampOfVisit(questSceneCtx?.()?.mapId ?? 0, host.currentLocation?.());\n  let _visitLayout = null;   // WD3 (AUDIT WD3 R4): the town's layout when this visit began - its scene is stamped with it"
 ],
 [
  "src/systems/enchantments.js",
  [
   "        if (param === 1 && !(ctx?.inHolyPlace?.() ?? false)) return;\n        ctx?.hurtSelf?.(1);\n      },"
  ],
  "        if (param === 1 && !(ctx?.inHolyPlace?.() ?? false)) return;\n        if (param === 0) (ctx?.burnInSun ?? ctx?.hurtSelf)?.(1);\n        else ctx?.hurtSelf?.(1);\n      },"
 ],
 [
  "src/systems/equip.js",
  [
   "\n/** THE TABLE'S FILL, one home: every slot emptied, then each item that"
  ],
  "\n/** The equip table's slots: every place EQUIP_SLOTS names but None. */\nconst TABLE_SLOTS = new Set(Object.values(EQUIP_SLOTS).filter((slot) => slot !== EQUIP_SLOTS.None));\n\n/**\n * Whether `slot` is a place in the equip table (0 to 26). A worn mark that names anything else, such as -1, wears the\n * piece nowhere: isEquipped still reads it as worn, so the pack hides it, and no doll panel shows it.\n * @param {unknown} slot\n * @returns {boolean}\n */\nexport const isEquipTableSlot = (slot) => TABLE_SLOTS.has(/** @type {number} */ (slot));\n\n/** THE TABLE'S FILL, one home: every slot emptied, then each item that"
 ],
 [
  "src/systems/equip.js",
  [
   " *  carries an `equipSlot` put in it - the first of two claiming one slot\n *  wins, and the loser's mark is dropped. rebuildEquipState is this plus\n *  the armor values and the listeners; MW-EARLY's save-side read of the\n *  worn set (weaponRig.js saveArmsEntity) is this alone, over a save's\n *  items, with no entity to fold armor into and no listener to tell. */\nexport function fillEquipTable(slots, items) {"
  ],
  " *  carries an `equipSlot` put in it - the first of two claiming one slot\n *  wins, and the loser's mark is dropped, as is a mark that names no slot\n *  (isEquipTableSlot), so the piece is back in the pack. rebuildEquipState\n *  is this plus the armor values and the listeners; MW-EARLY's save-side\n *  read of the worn set (weaponRig.js saveArmsEntity) is this alone, over\n *  a save's items, with no entity to fold armor into and no listener to tell. */\nexport function fillEquipTable(slots, items) {"
 ],
 [
  "src/systems/equip.js",
  [
   "    if (it.equipSlot == null) continue;\n    if (slots[it.equipSlot]) { delete it.equipSlot; continue; }   // two items claiming one slot: the first wins\n    slots[it.equipSlot] = it;"
  ],
  "    if (it.equipSlot == null) continue;\n    if (!isEquipTableSlot(it.equipSlot) || slots[it.equipSlot]) { delete it.equipSlot; continue; }   // a slot that does not exist, or a second claim on one: the first wins\n    slots[it.equipSlot] = it;"
 ],
 [
  "src/systems/layoutPins.js",
  [
   "  if (!Array.isArray(grid)) return true;\n  return grid.some(\n    (name) => typeof name === 'string' && worldDataVendorCarries(vendor, blockReplacementFilename(name)),\n  );"
  ],
  "  if (!Array.isArray(grid)) return true;\n  return carriesBlockOf(vendor, grid);\n}\n\n/**\n * Whether a mod carries a replacement for a block a town's grid names.\n * @param {string} vendor @param {unknown} grid the town's block names\n * @returns {boolean}\n */\nfunction carriesBlockOf(vendor, grid) {\n  return (\n    Array.isArray(grid) &&\n    grid.some((name) => typeof name === 'string' && worldDataVendorCarries(vendor, blockReplacementFilename(name)))\n  );"
 ],
 [
  "src/systems/layoutPins.js",
  [
   "  layoutStampAt(Number.isFinite(x) && Number.isFinite(y) ? _keyOfPixel(x, y) : null);\n/** Whether two stamps are one layout - the same layout mods, whatever versions they name. A missing stamp is the"
  ],
  "  layoutStampAt(Number.isFinite(x) && Number.isFinite(y) ? _keyOfPixel(x, y) : null);\n/**\n * The layout of the town the player is in, now, or null where no layout mod lays it out.\n * @param {number} mapId the town's map id\n * @param {{ exterior?: { exteriorData?: { blockNames?: unknown } } } | null} [location] the town as the page stands it\n * @returns {string | null} */\nexport function layoutStampOfVisit(mapId, location = null) {\n  const key = layoutLocationKeyOfMapId(mapId);\n  if (key != null) return layoutStampAt(key);\n  const grid = location?.exterior?.exteriorData?.blockNames;\n  const laying = LAYOUT_MODS.filter((v) => _vendorOn(v) && carriesBlockOf(v, grid));\n  return laying.length ? layoutStampOf(laying) : null;\n}\n/** Whether two stamps are one layout - the same layout mods, whatever versions they name. A missing stamp is the"
 ],
 [
  "src/systems/mysticism.js",
  [
   "import { recordBestiarySoulTrap } from './bestiary/bestiaryStore.js';\n"
  ],
  "import { recordBestiarySoulTrap } from './bestiary/bestiaryStore.js';\nimport { DEX_SOUL_BINDS } from './enemyExpansion/dexSouls.js'; // the classic soul each of Enemy Expansion's monsters binds as\n"
 ],
 [
  "src/systems/mysticism.js",
  [
   " *  Daedra Lord he had never trapped. */\nexport function enumerateFilledTraps("
  ],
  " *  Daedra Lord he had never trapped. */\n/** The classic soul (0-42) a trapped soul `soul` binds as: itself under 43, the one an Enemy Expansion monster binds\n *  as (dexSouls.js), else null. @param {number | null | undefined} soul @returns {number | null} */\nexport function soulBindsAs(soul) {\n  if (!Number.isInteger(soul)) return null;\n  const s = /** @type {number} */ (soul);\n  if (s >= 0 && s < SOUL_BOUND_MONSTER_ID_COUNT) return s;\n  return Object.hasOwn(DEX_SOUL_BINDS, s) ? /** @type {Record<number, number>} */ (DEX_SOUL_BINDS)[s] : null;\n}\n\nexport function enumerateFilledTraps("
 ],
 [
  "src/systems/mysticism.js",
  [
   "    if (soul === null) continue;\n    if (isSoulTrap(it) && soul < SOUL_BOUND_MONSTER_ID_COUNT) found.add(soul);\n    else if (isAzurasStar(it)) found.add(soul); // :121-125, unbounded\n  }"
  ],
  "    if (soul === null) continue;\n    const bound = soulBindsAs(soul);\n    if (isSoulTrap(it)) {\n      if (bound !== null) found.add(bound);\n    } else if (isAzurasStar(it)) found.add(bound ?? soul); // :121-125, unbounded\n  }"
 ],
 [
  "src/systems/mysticism.js",
  [
   "  if (!(monsterID >= 0) || monsterID >= SOUL_BOUND_MONSTER_ID_COUNT) return null;\n  for (const it of items) {\n    if (isSoulTrap(it) && it?.trappedSoulType === monsterID) {\n      items.splice(items.indexOf(it), 1);\n      return it;\n    }\n  }"
  ],
  "  if (!(monsterID >= 0) || monsterID >= SOUL_BOUND_MONSTER_ID_COUNT) return null;\n  const traps = items.filter((it) => isSoulTrap(it) && soulBindsAs(it?.trappedSoulType) === monsterID);\n  const trap = traps.find((it) => it.trappedSoulType !== monsterID) ?? traps[0];\n  if (trap) {\n    items.splice(items.indexOf(trap), 1);\n    return trap;\n  }"
 ],
 [
  "src/systems/mysticism.js",
  [
   "  for (const it of items) {\n    if (isAzurasStar(it) && it?.trappedSoulType === monsterID) {\n      it.trappedSoulType = null;"
  ],
  "  for (const it of items) {\n    if (isAzurasStar(it) && soulBindsAs(it?.trappedSoulType) === monsterID) {\n      it.trappedSoulType = null;"
 ],
 [
  "src/systems/naval/etherCrossing.js",
  [
   "export const CROSS_CHECK_S = 0.5;\n"
  ],
  "export const CROSS_CHECK_S = 0.5;\n/** A 'home' turned down (or taken back) is asked again after this many checks in the Veil - a minute. */\nexport const HOME_AGAIN_CHECKS = 120;\n"
 ],
 [
  "src/systems/naval/etherCrossing.js",
  [
   " *  SEA-ROWS: told the waters at every check (undefined, unmeasured: nothing); `journey` is Travel Options, null when off.\n *  Waters she comes into under way are the journey's, marked asked; when its `arrived` count moves there, she is asked. */\nexport function createCrossingGate() {"
  ],
  " *  SEA-ROWS: told the waters at every check (undefined, unmeasured: nothing); `journey` is Travel Options, null when off.\n *  Waters she comes into under way are the journey's, marked asked; when its `arrived` count moves there, she is asked.\n *  The Veil is the one way home, so 'home' is the journey's only while it is under way: stopped there by any hand she\n *  is asked. A 'home' turned down is asked again after HOME_AGAIN_CHECKS, as leaving the Veil to reset it is 13 km. */\nexport function createCrossingGate() {"
 ],
 [
  "src/systems/naval/etherCrossing.js",
  [
   "    said = null,\n    arrivals = null;\n  return {"
  ],
  "    said = null,\n    arrivals = null,\n    held = 0;\n  return {"
 ],
 [
  "src/systems/naval/etherCrossing.js",
  [
   "      if (way !== said) said = null;\n      if (way !== asked || (ours && n !== arrivals)) {\n        asked = null;"
  ],
  "      if (way !== said) said = null;\n      if (way !== asked || (ours && (n !== arrivals || (way === 'home' && !under)))) {\n        asked = null;"
 ],
 [
  "src/systems/naval/etherCrossing.js",
  [
   "        ours = false;\n      } // left them, or a journey arrived in them\n      arrivals = n;"
  ],
  "        ours = false;\n      } // left them, or a journey arrived in them, or stopped in the Veil\n      if (asked === 'home' && !ours && ++held >= HOME_AGAIN_CHECKS) asked = null; // turned down there a while ago\n      if (asked !== 'home' || ours) held = 0;\n      arrivals = n;"
 ],
 [
  "src/systems/naval/etherCrossing.js",
  [
   "      ours = false;\n    },"
  ],
  "      ours = false;\n      held = 0;\n    },"
 ],
 [
  "src/systems/passiveSpecials.js",
  [
   " */\nexport function passiveSpecialsMagicRound(entity, { nowMinutes = 0, clockMinutes = nowMinutes, sinks = null } = {}) {\n  if (!entity?.isPlayer) return;"
  ],
  " */\nexport function passiveSpecialsMagicRound(\n  entity,\n  { nowMinutes = 0, clockMinutes = nowMinutes, sinks = null, burnInSun = null } = {},\n) {\n  if (!entity?.isPlayer) return;"
 ],
 [
  "src/systems/passiveSpecials.js",
  [
   "  if (nowMinutes % SUN_DAMAGE_PER_ROUNDS === 0 && careerSunAverse(entity) && playerInSunlight(clockMinutes)) {\n    sinks?.hurt?.(SUN_DAMAGE_AMOUNT);\n  }"
  ],
  "  if (nowMinutes % SUN_DAMAGE_PER_ROUNDS === 0 && careerSunAverse(entity) && playerInSunlight(clockMinutes)) {\n    (burnInSun ?? sinks?.hurt)?.(SUN_DAMAGE_AMOUNT);\n  }"
 ],
 [
  "src/systems/quest/actions.js",
  [
   "\n/** ClickedNpc.cs: the click trigger. Once the owning task triggers it"
  ],
  "\n// A plain `clicked npc` leaves the click to a later, unset `toting X and <same npc> clicked` while X is carried.\n// DFU gives the click to the first task; S0000020 clears its bare Mynisera click task as she offers the quest, so that\n// task re-armed on the next click and took the letter's hand-in. A departure from DFU.\nfunction handInWaits(quest, caller, person) {\n  let after = false;\n  for (const task of quest?.tasks?.values?.() ?? []) {\n    if (task === caller) {\n      after = true;\n      continue;\n    }\n    if (!after || task.dropped || task.getTriggerValue()) continue;\n    for (const a of task.actions ?? []) {\n      if (a?.constructor?.typeName !== 'TotingItemAndClickedNpc' || quest.getPerson(a.npcSymbol) !== person) continue;\n      const item = quest.getItem(a.itemSymbol);\n      if (item && quest.hooks?.carriesQuestItem?.(item)) return true;\n    }\n  }\n  return false;\n}\n\n/** ClickedNpc.cs: the click trigger. Once the owning task triggers it"
 ],
 [
  "src/systems/quest/actions.js",
  [
   "    if (person.hasPlayerClicked) {\n      if (this.goldAmount > 0 && this.taskSymbol && this.taskSymbol.name) {"
  ],
  "    if (person.hasPlayerClicked) {\n      if (handInWaits(this.parentQuest, caller, person)) return false;\n      if (this.goldAmount > 0 && this.taskSymbol && this.taskSymbol.name) {"
 ],
 [
  "src/systems/quest/actions.js",
  [
   "  get saveShape() { return [['questIndex1'], ['questIndex2'], ['questName']]; }\n  constructor(parentQuest) { super(parentQuest); this.allowRearm = false; }\n  get pattern() { return /start quest (?<questIndex1>\\d+) (?<questIndex2>\\d+)|start quest (?<questName>\\w+)/; }"
  ],
  "  get saveShape() { return [['questIndex1'], ['questIndex2'], ['questName']]; }\n  constructor(parentQuest) {\n    super(parentQuest);\n    this.allowRearm = false;\n    // A held start holds the rest of its task this tick (task.js update): the backbone's `unset` after it would drop\n    // the royal's click for good, and the click is what asks again. Not saved: each update decides it afresh.\n    this.holdsTask = false;\n  }\n  get pattern() { return /start quest (?<questIndex1>\\d+) (?<questIndex2>\\d+)|start quest (?<questName>\\w+)/; }"
 ],
 [
  "src/systems/quest/actions.js",
  [
   "    }\n    this.parentQuest.hooks?.startQuest?.(this.questName);"
  ],
  "    }\n    // A rival step waits while its rival runs (rivalSteps.js): left unspent, the backbone asks again on the next click\n    this.holdsTask = this.parentQuest.hooks?.startHeld?.(this.questName) === true;\n    if (this.holdsTask) return;\n    this.parentQuest.hooks?.startQuest?.(this.questName);"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "import { globalVarsTable } from './tables.js'; // STORY-AGAIN (AUDIT QA3): a step's globals, by name\nimport { spineOwed, spineRecord, SPINE, SPINE_OPENER, SPINE_CHECK_TICKS } from './mainSpine.js'; // MAIN-SPINE: the main quest's backbone kept\nimport { defaultActionTemplates, heldPromptPlaces } from './actions.js'; // AUDIT QA3 A1: a box up here, asked in the envelope"
  ],
  "import { globalVarsTable } from './tables.js'; // STORY-AGAIN (AUDIT QA3): a step's globals, by name\nimport { spineOwed, spineRecord, SPINE, SPINE_OPENER, SPINE_CURSE, SPINE_CHECK_TICKS } from './mainSpine.js'; // MAIN-SPINE: the main quest's backbone kept\nimport { rivalStanding, heldWords, settleRivalSteps, HELD_WORDS_GAP_TICKS } from './rivalSteps.js'; // the Robe and Blackmail, one at a time\nimport { defaultActionTemplates, heldPromptPlaces } from './actions.js'; // AUDIT QA3 A1: a box up here, asked in the envelope"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "import { FACTION_TYPES } from '../../formats/factionFile.js';\nimport { SECONDS_PER_WEEK } from '../gameDate.js';\nimport { Quest, nextUid, isShelved } from './quest.js'; // QUEST-SHELF: a quest set aside"
  ],
  "import { FACTION_TYPES } from '../../formats/factionFile.js';\nimport { SECONDS_PER_WEEK, SECONDS_PER_MINUTE } from '../gameDate.js';\nimport { Quest, nextUid, isShelved } from './quest.js'; // QUEST-SHELF: a quest set aside"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "export const PROTECTED_QUESTS = Object.freeze(['S0000999', 'S0000977', '_BRISIEN', ...START_QUESTS, ...APOTHEOSIS_QUEST_NAMES]); // START1: a start holds the commission the main quest waits on; APOTHEO: endgame ascension quest\n/** IsProtectedQuest's name test, one home (AUDIT CURSE-SYNC, the review's reuse finding): `name` in `list`,"
  ],
  "export const PROTECTED_QUESTS = Object.freeze(['S0000999', 'S0000977', '_BRISIEN', ...START_QUESTS, ...APOTHEOSIS_QUEST_NAMES]); // START1: a start holds the commission the main quest waits on; APOTHEO: endgame ascension quest\n/** The most `start quest`s owed at once (oweStart): a story has a handful of steps in flight, never more. */\nexport const STARTS_OWED_MAX = 16;\n/** The longest an owed start waits between two tries, in quest ticks: five minutes. */\nexport const STARTS_WAIT_MAX_TICKS = 5 * 60 * TICKS_PER_SECOND;\n/** A save's owed starts, read as written: each a name and a faction, the first STARTS_OWED_MAX. */\nexport function owedStarts(v) {\n  const out = [];\n  for (const o of Array.isArray(v) ? v : []) {\n    if (out.length >= STARTS_OWED_MAX) break;\n    if (typeof o?.name !== 'string' || !/^[\\w$]{1,32}$/.test(o.name) || out.some((p) => p.name === o.name)) continue;\n    out.push({ name: o.name, factionId: Number.isSafeInteger(o.factionId) ? o.factionId : 0 });\n  }\n  return out;\n}\n/** The quests a game holds one of at a time (standingSingle): the backbone, the curse and the opener. */\nexport const SINGLE_QUESTS = Object.freeze([SPINE, SPINE_CURSE, SPINE_OPENER]);\n/** The most failed main-quest starts a save keeps (noteStartFailure): enough to see a pattern, small in the save. */\nexport const START_FAILURES_MAX = 8;\n/** The longest text a failed start keeps for each of its fields. */\nexport const START_FAILURE_TEXT_MAX = 240;\n/** The stack lines a failed start keeps: the throw's place and its caller. */\nconst START_FAILURE_STACK_LINES = 2;\n/**\n * A save's failed starts, read as written: plain records, the newest START_FAILURES_MAX, each text cut to its length.\n * @param {unknown} saved\n * @returns {{ name: string, stage: string, message: string, at: string, place: string, minute: number, count: number }[]}\n */\nexport function startFailuresOf(saved) {\n  const text = (value) => String(value ?? '').slice(0, START_FAILURE_TEXT_MAX);\n  return (Array.isArray(saved) ? saved : [])\n    .filter((failure) => failure && typeof failure.name === 'string')\n    .slice(-START_FAILURES_MAX)\n    .map((failure) => ({\n      name: text(failure.name),\n      stage: text(failure.stage),\n      message: text(failure.message),\n      at: text(failure.at),\n      place: text(failure.place),\n      minute: Number.isSafeInteger(failure.minute) ? failure.minute : 0,\n      count: Number.isSafeInteger(failure.count) && failure.count > 0 ? failure.count : 1,\n    }));\n}\n/** IsProtectedQuest's name test, one home (AUDIT CURSE-SYNC, the review's reuse finding): `name` in `list`,"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "    this.questsToInvoke = [];\n    // QUEST1: quest names currently kept in LIVE sync with a party -"
  ],
  "    this.questsToInvoke = [];\n    /** `start quest`s that could not parse where the player stood, owed until they can (oweStart/keepStarts). */\n    this.startsOwed = [];\n    /** Each owed start's failed tries and the beat its next is due at (keepStarts). */\n    this._startsTried = new Map();\n    /** The main quest's starts that failed, newest last, kept in the save (noteStartFailure). */\n    this.startFailures = [];\n    /** The beat each held rival step last had its royal say why (startHeld). */\n    this._heldSaidAt = new Map();\n    // QUEST1: quest names currently kept in LIVE sync with a party -"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "      // data seam (QuestListsManager.GetQuest -> ScheduleQuest).\n      startQuest: (questName) => this.scheduleQuestByName(questName),\n      globalVars: this.globalVars,"
  ],
  "      // data seam (QuestListsManager.GetQuest -> ScheduleQuest).\n      startQuest: (questName) => this.startQuestOwed(questName),\n      startHeld: (questName) => this.startHeld(questName),\n      globalVars: this.globalVars,"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "  startQuestByName(questName, factionId = 0, opts = {}) {\n    const lines = this.deps.getQuestSourceLines?.(questName);"
  ],
  "  startQuestByName(questName, factionId = 0, opts = {}) {\n    const single = this.standingSingle(questName);\n    if (single) return single;\n    const lines = this.deps.getQuestSourceLines?.(questName);"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "      console.warn(`[quest] Parsing quest ${questName} FAILED!\\r\\n${ex?.message ?? ex}`);\n      return null;"
  ],
  "      console.warn(`[quest] Parsing quest ${questName} FAILED!\\r\\n${ex?.message ?? ex}`);\n      this.noteStartFailure(questName, 'parse', ex);\n      return null;"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "\n  /** StartQuest(quest) (QuestMachine.cs:719-735) - the IMMEDIATE arm:"
  ],
  "\n  /**\n   * A `start quest` whose child cannot be made where the player stands: no such site in the town, no remote place\n   * in the region, the open sea. The port owes it: it is asked again on the spine's clock (keepStarts). A quest a game\n   * holds one of that already stands is not started again, nor owed.\n   */\n  startQuestOwed(questName) {\n    const single = this.standingSingle(questName);\n    if (single) return single;\n    const quest = this.scheduleQuestByName(questName);\n    if (!quest && this.deps.getQuestSourceLines?.(questName)) this.oweStart(questName);\n    return quest;\n  }\n\n  /** One start owed by name, once, to the bound. Answers whether it was added. */\n  oweStart(questName, factionId = 0) {\n    const name = String(questName ?? '');\n    if (!name || this.startsOwed.length >= STARTS_OWED_MAX || this.startsOwed.some((o) => o.name === name))\n      return false;\n    this.startsOwed.push({ name, factionId: Number.isSafeInteger(factionId) ? factionId : 0 });\n    return true;\n  }\n\n  /** The standing copy (running, or waiting to start) of a quest a game holds one of - the backbone, the curse, the\n   *  opener - or null. A second copy runs every court step twice, or doubles the curse's spawns. */\n  standingSingle(questName) {\n    const wanted = String(questName ?? '').toUpperCase();\n    if (!SINGLE_QUESTS.includes(wanted)) return null;\n    const named = (quest) => String(quest.questName ?? '').toUpperCase() === wanted;\n    const running = [...this.quests.values()].find((quest) => !quest.questTombstoned && named(quest));\n    return this.questsToInvoke.find(named) ?? running ?? null;\n  }\n\n  /** Whether a `start quest` waits for its rival step (rivalSteps.js): the royal says why, at most once a click. */\n  startHeld(questName) {\n    if (!rivalStanding(this, questName)) return false;\n    const name = String(questName).toUpperCase();\n    if (this.beat - (this._heldSaidAt.get(name) ?? -Infinity) >= HELD_WORDS_GAP_TICKS) {\n      this._heldSaidAt.set(name, this.beat);\n      this.deps.addHUDText?.(heldWords(name));\n    }\n    return true;\n  }\n\n  /**\n   * Keeps a main-quest start that failed in the save: the quest, the stage (`parse`, `retry` or `start`), the error,\n   * where the player stood and when. The newest START_FAILURES_MAX; the same failure again counts on the last.\n   */\n  noteStartFailure(questName, stage, error) {\n    const name = String(questName ?? '').toUpperCase();\n    if (!isMainStoryQuest(name) && !questNameIn(PROTECTED_QUESTS, name)) return;\n    const message = String(error?.message ?? error ?? '').slice(0, START_FAILURE_TEXT_MAX);\n    const stackLines = String(error?.stack ?? '')\n      .split('\\n')\n      .slice(1, 1 + START_FAILURE_STACK_LINES);\n    const at = stackLines.map((line) => line.trim()).join(' | ');\n    const failure = { name, stage, message, at: at.slice(0, START_FAILURE_TEXT_MAX), place: this._failurePlace() };\n    const minute = Math.floor((this.deps.nowSeconds?.() ?? 0) / SECONDS_PER_MINUTE);\n    const last = this.startFailures[this.startFailures.length - 1];\n    if (last && ['name', 'stage', 'message', 'place'].every((field) => last[field] === failure[field])) {\n      last.count++;\n      last.minute = minute;\n      return;\n    }\n    this.startFailures.push({ ...failure, minute, count: 1 });\n    if (this.startFailures.length > START_FAILURES_MAX)\n      this.startFailures.splice(0, this.startFailures.length - START_FAILURES_MAX);\n  }\n\n  /** Where the player stood, as the world says it: region / location, and the dungeon or building they are in. */\n  _failurePlace() {\n    try {\n      const world = this.deps.world;\n      const inside = world?.playerInside?.();\n      const within = inside?.dungeon\n        ? (inside.dungeon.name ?? '?')\n        : inside?.building\n          ? `#${inside.building.buildingType}`\n          : null;\n      const parts = [world?.currentRegionName?.() ?? '?', world?.currentLocation?.()?.name ?? '?', within];\n      return parts\n        .filter((part) => part != null)\n        .join(' / ')\n        .slice(0, START_FAILURE_TEXT_MAX);\n    } catch {\n      return '?';\n    }\n  }\n\n  /** Whether a quest of this name runs or waits to start. */\n  _runsNamed(name) {\n    const wanted = String(name).toUpperCase();\n    const named = (q) => String(q.questName ?? '').toUpperCase() === wanted;\n    return this.questsToInvoke.some(named) || [...this.quests.values()].some((q) => !q.questTombstoned && named(q));\n  }\n\n  /** The owed starts asked again: exponential backoff up to STARTS_WAIT_MAX_TICKS. */\n  keepStarts() {\n    if (!this.startsOwed.length) return 0;\n    const still = [];\n    let scheduled = 0;\n    for (const owed of this.startsOwed) {\n      if (this._runsNamed(owed.name)) continue;\n      const tried = this._startsTried.get(owed.name) ?? { n: 0, due: 0 };\n      if (this.beat < tried.due) {\n        still.push(owed);\n        continue;\n      }\n      const lines = this.deps.getQuestSourceLines?.(owed.name);\n      let quest = null;\n      if (lines)\n        try {\n          quest = this.scheduleQuest(lines, owed.factionId);\n        } catch (ex) {\n          this.noteStartFailure(owed.name, 'retry', ex);\n          quest = null;\n        }\n      const wait = Math.min(STARTS_WAIT_MAX_TICKS, SPINE_CHECK_TICKS * 2 ** Math.min(tried.n, 16));\n      this._startsTried.set(owed.name, { n: tried.n + 1, due: this.beat + wait });\n      if (!quest) {\n        still.push(owed);\n        continue;\n      }\n      scheduled++;\n      console.warn(`[quest] ${owed.name} was owed by a start quest - scheduled`);\n    }\n    this.startsOwed = still;\n    return scheduled;\n  }\n\n  /** StartQuest(quest) (QuestMachine.cs:719-735) - the IMMEDIATE arm:"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "    } // STORY-AGAIN\n    if (questNameIn([SPINE], quest.questName)) this.spine.ran = true;"
  ],
  "    } // STORY-AGAIN\n    for (const name of [quest.questName, String(quest.questName ?? '').toUpperCase()]) this._startsTried.delete(name); // an owed start that landed waits no more\n    if (questNameIn([SPINE], quest.questName)) this.spine.ran = true;"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "      siteLinks: this.siteLinks.map((l) => structuredClone(l)),\n      quests: [...this.quests.values()].map((q) => q.getSaveData()),"
  ],
  "      siteLinks: this.siteLinks.map((l) => structuredClone(l)),\n      ...(this.startsOwed.length\n        ? { startsOwed: this.startsOwed.map((o) => ({ name: o.name, factionId: o.factionId })) }\n        : {}),\n      ...(this.startFailures.length ? { startFailures: this.startFailures.map((failure) => ({ ...failure })) } : {}),\n      quests: [...this.quests.values()].map((q) => q.getSaveData()),"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "    this.questsToInvoke = [];\n    this.lastNPCClicked = null;"
  ],
  "    this.questsToInvoke = [];\n    this.startsOwed = [];\n    this._startsTried.clear();\n    this.startFailures = [];\n    this.lastNPCClicked = null;"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "    this.siteLinks = (data.siteLinks ?? []).map((l) => structuredClone(l));\n    // AUDIT 24: the globals ride the envelope now. A pre-AUDIT-24 save"
  ],
  "    this.siteLinks = (data.siteLinks ?? []).map((l) => structuredClone(l));\n    this.startsOwed = owedStarts(data.startsOwed);\n    this._startsTried.clear();\n    this.startFailures = startFailuresOf(data.startFailures);\n    // AUDIT 24: the globals ride the envelope now. A pre-AUDIT-24 save"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "    if (this.beat % SPINE_CHECK_TICKS === 0) this.keepSpine(); // MAIN-SPINE: before the invoke loop, so a start lands this tick\n    // Invoke scheduled quests (QuestMachine.cs StartQuest:719-725):"
  ],
  "    if (this.beat % SPINE_CHECK_TICKS === 0) this.keepSpine(); // MAIN-SPINE: before the invoke loop, so a start lands this tick\n    if (this.beat % SPINE_CHECK_TICKS === 0) this.keepStarts();\n    // Invoke scheduled quests (QuestMachine.cs StartQuest:719-725):"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "        console.warn(`[quest] QuestMachine failed to start quest ${quest.questName}: ${e?.message ?? e}`);\n      }"
  ],
  "        console.warn(`[quest] QuestMachine failed to start quest ${quest.questName}: ${e?.message ?? e}`);\n        this.noteStartFailure(quest.questName, 'start', e);\n        if (isMainStoryQuest(quest.questName))\n          this.oweStart(String(quest.questName).toUpperCase(), quest.factionId ?? 0);\n      }"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "    for (const quest of questsToRemove) this.removeQuest(quest);\n  }"
  ],
  "    for (const quest of questsToRemove) this.removeQuest(quest);\n    settleRivalSteps(this); // a Blackmail the robe overtook ends with its consolation (rivalSteps.js)\n  }"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "    if (!isMainStoryQuest(name)) return 'protected';\n    const live = (n) =>\n      [...this.quests.values()].some((q) => !q.questTombstoned && q.questName?.toUpperCase() === n) ||\n      this.questsToInvoke.some((q) => q.questName?.toUpperCase() === n);\n    if (live(name)) return 'running';\n    if (!this.storyEnded.has(name)) return 'gone';\n    const shapes = new Map();\n    const shapeOf = (n) => {\n      if (!shapes.has(n)) {\n        const l = this.deps.getQuestSourceLines?.(n);\n        shapes.set(n, l ? storyShape(l) : null);\n      }\n      return shapes.get(n);\n    };"
  ],
  "    if (!isMainStoryQuest(name)) return 'protected';\n    if (this.storyStepStands(name)) return 'running';\n    if (rivalStanding(this, name)) return 'rival'; // the rival step runs: one of the two at a time (rivalSteps.js)\n    if (!this.storyEnded.has(name)) return 'gone';\n    return this.storyMovedPast(name);\n  }\n\n  /** Whether a copy of story step `name` (upper case) runs, ends in its grace, or waits to start. */\n  storyStepStands(name) {\n    const named = (quest) => quest.questName?.toUpperCase() === name;\n    return (\n      [...this.quests.values()].some((quest) => !quest.questTombstoned && named(quest)) ||\n      this.questsToInvoke.some(named)\n    );\n  }\n\n  /**\n   * Whether the story went on past step `questName`, by the scripts' own word: null when it did not; 'carried' when a\n   * step it needs began or a global it sets is set; 'needless' when it starts no step the story needs and sets no\n   * global; 'unparsed' when there is no script to read.\n   */\n  storyMovedPast(questName) {\n    const name = String(questName ?? '').toUpperCase();\n    const shapes = new Map();\n    const shapeOf = (stepName) => {\n      if (!shapes.has(stepName)) {\n        const lines = this.deps.getQuestSourceLines?.(stepName);\n        shapes.set(stepName, lines ? storyShape(lines) : null);\n      }\n      return shapes.get(stepName);\n    };"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "    if (!own) return 'unparsed';\n    const needs = (n, seen = new Set()) => {\n      const sh = shapeOf(n);\n      if (!sh || seen.has(n)) return false;\n      seen.add(n);\n      return sh.sets.length > 0 || sh.next.some((x) => needs(x, seen));\n    };"
  ],
  "    if (!own) return 'unparsed';\n    const needs = (stepName, seen = new Set()) => {\n      const shape = shapeOf(stepName);\n      if (!shape || seen.has(stepName)) return false;\n      seen.add(stepName);\n      return shape.sets.length > 0 || shape.next.some((nextName) => needs(nextName, seen));\n    };"
 ],
 [
  "src/systems/quest/machine.js",
  [
   "    if (!needs(name)) return 'needless';\n    const began = (n, seen = new Set()) => {\n      if (seen.has(n)) return false;\n      seen.add(n);\n      return this.storyStarted.has(n) || live(n) || (shapeOf(n)?.next ?? []).some((x) => needs(x) && began(x, seen));\n    };\n    const next = own.next.filter((n) => n !== name && needs(n));\n    if (next.length ? next.some((n) => began(n)) : own.sets.some((id) => this.globalVars.get(id))) return 'carried';\n    if (own.replays.some((id) => this.globalVars.get(id))) return 'carried';"
  ],
  "    if (!needs(name)) return 'needless';\n    const began = (stepName, seen = new Set()) => {\n      if (seen.has(stepName)) return false;\n      seen.add(stepName);\n      if (this.storyStarted.has(stepName) || this.storyStepStands(stepName)) return true;\n      return (shapeOf(stepName)?.next ?? []).some((nextName) => needs(nextName) && began(nextName, seen));\n    };\n    const next = own.next.filter((stepName) => stepName !== name && needs(stepName));\n    const setsAGlobal = own.sets.some((id) => this.globalVars.get(id));\n    if (next.length ? next.some((stepName) => began(stepName)) : setsAGlobal) return 'carried';\n    if (own.replays.some((id) => this.globalVars.get(id))) return 'carried';"
 ],
 [
  "src/systems/quest/mainSpine.js",
  [
   "\n/** The backbone, and the quest that starts it. */"
  ],
  "\nimport { isStartQuestName } from '../starts/starts.js';\n\n/** The backbone, and the quest that starts it. */"
 ],
 [
  "src/systems/quest/mainSpine.js",
  [
   " * Whether this machine's game is owed its backbone: its opener begun (on the table, it has run its start), no backbone\n * begun (one on the table, running or ended, began: the record has it) or scheduled, and no story step begun.\n * @param {{ quests: Map<any, any>, questsToInvoke: any[], storyStarted: Set<string>, spine: { opened: boolean, ran: boolean } }} m"
  ],
  " * Whether this machine's game is owed its backbone: its opener begun (on the table, it has run its start), no backbone\n * begun (one on the table, running or ended, began: the record has it) or scheduled, and no story step begun. A start\n * quest on the table owes nothing: its commission starts the opener, and the opener starts the backbone.\n * @param {{ quests: Map<any, any>, questsToInvoke: any[], storyStarted: Set<string>, spine: { opened: boolean, ran: boolean } }} m"
 ],
 [
  "src/systems/quest/mainSpine.js",
  [
   "  for (const q of m.quests.values()) if (named(q, SPINE_OPENER)) return openerStartedSpine(q);\n  return m.spine.opened;"
  ],
  "  for (const q of m.quests.values()) if (named(q, SPINE_OPENER)) return openerStartedSpine(q);\n  // The curse starts beside a start quest, not beside the opener, so while a start stands it is no trace of the opener:\n  // read as one, the first load would start a backbone and the opener a second.\n  for (const q of m.quests.values()) if (isStartQuestName(q?.questName)) return false;\n  return m.spine.opened;"
 ],
 [
  "src/systems/quest/person.js",
  [
   "const FACE_COUNT = 10; // Person.cs:35\n"
  ],
  "const FACE_COUNT = 10; // Person.cs:35\n/** The Quests-Places kind a home falls back to (AssignHomeTown): any house. */\nconst HOUSE_PLACE = 'house';\n"
 ],
 [
  "src/systems/quest/person.js",
  [
   "  _assignHomeTown(world, scopeString) {\n    const HOUSE = 'house';\n    const symbolName = `_${this.symbol.name}_home_`;"
  ],
  "  _assignHomeTown(world, scopeString) {\n    const symbolName = `_${this.symbol.name}_home_`;"
 ],
 [
  "src/systems/quest/person.js",
  [
   "\n    if (!scopeString) {\n      const loc = world.currentLocation?.();"
  ],
  "\n    const isScopeRolled = !scopeString;\n    if (isScopeRolled) {\n      const loc = world.currentLocation?.();"
 ],
 [
  "src/systems/quest/person.js",
  [
   "\n    let buildingTypeString = HOUSE;\n    if (this.factionTableKey) {"
  ],
  "\n    let buildingTypeString = HOUSE_PLACE;\n    if (this.factionTableKey) {"
 ],
 [
  "src/systems/quest/person.js",
  [
   "    } catch {\n      homePlace = new Place(this.parentQuest, `Place ${symbolName} ${scopeString} ${HOUSE}`);\n    }"
  ],
  "    } catch {\n      homePlace = this._houseHome(symbolName, scopeString, isScopeRolled);\n    }"
 ],
 [
  "src/systems/quest/person.js",
  [
   "\n  // ---- the save envelope (Q4-iv; Person.cs:1108-1190) ----"
  ],
  "\n  /** Person.cs's fallback home: a house, in the scope the first ask was made in. A home the 50/50 roll put in this town\n   *  that finds no free house there is a house of the region instead, the roll's other half: DFU throws there, and the\n   *  quest never starts. A stated `local` still throws. Answers the home's Place. */\n  _houseHome(symbolName, scopeString, isScopeRolled) {\n    try {\n      return new Place(this.parentQuest, `Place ${symbolName} ${scopeString} ${HOUSE_PLACE}`);\n    } catch (error) {\n      if (!isScopeRolled || scopeString !== 'local') throw error;\n      return new Place(this.parentQuest, `Place ${symbolName} remote ${HOUSE_PLACE}`);\n    }\n  }\n\n  // ---- the save envelope (Q4-iv; Person.cs:1108-1190) ----"
 ],
 [
  "src/systems/quest/task.js",
  [
   "    let ranPrimaryAlwaysOnTrigger = false;\n    for (const action of this.actions) {\n      if (action.isComplete) continue;\n"
  ],
  "    let ranPrimaryAlwaysOnTrigger = false;\n    let isHeld = false;\n    for (const action of this.actions) {\n      if (action.isComplete || isHeld) continue;\n"
 ],
 [
  "src/systems/quest/task.js",
  [
   "        if (this.parentQuest.questBreak) return;\n      }"
  ],
  "        if (this.parentQuest.questBreak) return;\n        // a start held for its rival holds the actions after it (actions.js StartQuest `holdsTask`)\n        isHeld = action.holdsTask === true;\n      }"
 ],
 [
  "src/systems/questlines/sheets/mainQuest.json",
  [
   "    {\"quest\":\"S0000013\",\"objectives\":[{\"id\":\"summons\",\"text\":\"Answer Queen Aubk-i's letter at Castle Daggerfall\",\"open\":{\"task\":\"_S.04_\"},\"done\":{\"task\":\"_S.02_\"}},{\"id\":\"letters\",\"text\":\"Find the parcel of papers Mynisera has been hiding at ___myndung_\",\"open\":{\"step\":0},\"done\":{\"task\":\"_dummy_\"},\"fail\":{\"clockDone\":\"_2myndung_\"},\"mark\":\"_myndung_\"},{\"id\":\"return\",\"text\":\"Bring the letters to Queen Aubk-i\",\"open\":{\"task\":\"_dummy_\"},\"done\":{\"task\":\"_pcgetsgold_\"},\"fail\":{\"clockDone\":\"_2myndung_\"}}],\"success\":\"read\",\"outcomes\":[{\"id\":\"read\",\"text\":\"Queen Aubk-i read Mynisera's burnt letters. They held a sad old secret, not the treachery she feared, and she thanked you with a gift.\",\"on\":{\"task\":\"_pcgetsgold_\"},\"pay\":\"standard\"},{\"id\":\"refused\",\"text\":\"You would not swear to Queen Aubk-i's secret.\",\"on\":{\"task\":\"_no_\"},\"pay\":\"none\",\"failure\":true},{\"id\":\"failed\",\"text\":\"Mynisera's letters stayed hidden at ___myndung_.\",\"on\":{\"ended\":true},\"pay\":\"none\",\"failure\":true}]},\n    {\"quest\":\"S0000015\",\"objectives\":[{\"id\":\"woodborne\",\"text\":\"Bring down Lord Woodborne, Lysandus's murderer, by his death or his disgrace\",\"open\":{\"step\":2},\"done\":{\"task\":\"_S.08_\"},\"mark\":\"WoodbourneHall1\"},{\"id\":\"diary\",\"text\":\"Show Woodborne's diary to someone who will see him punished\",\"optional\":true,\"open\":{\"step\":3},\"done\":{\"any\":[{\"task\":\"_S.03_\"},{\"task\":\"_S.04_\"}]},\"fail\":{\"any\":[{\"task\":\"_S.05_\"},{\"task\":\"_S.06_\"},{\"task\":\"_S.07_\"}]}}],\"outcomes\":[{\"id\":\"slain\",\"text\":\"Lord Woodborne is dead by your hand, and Lysandus's ghost has its vengeance.\",\"on\":{\"task\":\"_S.00_\"},\"pay\":\"none\"},{\"id\":\"tried\",\"text\":\"Wayrest's crown has Woodborne's diary; he will die a traitor, and Lysandus's ghost has its vengeance.\",\"on\":{\"task\":\"_S.03_\"},\"pay\":\"own\"},{\"id\":\"claimed\",\"text\":\"Woodborne's diary reached those who loved Lysandus, and things from beyond the grave carried Woodborne off.\",\"on\":{\"task\":\"_S.04_\"},\"pay\":\"none\"},{\"id\":\"sold\",\"text\":\"You sold Woodborne's diary for gold; Lysandus's murderer went unpunished and his ghost still walks.\",\"on\":{\"task\":\"_S.07_\"},\"pay\":\"betrayal\"},{\"id\":\"accused\",\"text\":\"You showed Woodborne's diary to Daggerfall's crown, and Gothryd's guards turned on you.\",\"on\":{\"task\":\"_S.06_\"},\"pay\":\"none\",\"failure\":true},{\"id\":\"dismissed\",\"text\":\"Queen Akorithi called Woodborne's diary trash, and Lysandus's murderer went unpunished.\",\"on\":{\"task\":\"_S.05_\"},\"pay\":\"none\",\"failure\":true},{\"id\":\"failed\",\"text\":\"Lord Woodborne went unpunished.\",\"on\":{\"ended\":true},\"pay\":\"none\",\"failure\":true}]},\n    {\"quest\":\"S0000016\",\"objectives\":[{\"id\":\"mantella\",\"text\":\"Find the Mantella in the Mantellan Crux and touch it\",\"open\":{\"step\":0},\"done\":{\"task\":\"_S.01_\"},\"mark\":\"_L.00_\"}],\"outcomes\":[{\"id\":\"daggerfall\",\"text\":\"Numidium rose for the Totem in King Gothryd's hand, and Daggerfall's rule spread across the Bay.\",\"on\":{\"task\":\"_S.09_\"},\"pay\":\"none\"},{\"id\":\"emperor\",\"text\":\"Numidium rose for the Totem in the Emperor's hand, and the Iliac Bay came back under the Empire.\",\"on\":{\"task\":\"_S.10_\"},\"pay\":\"none\"},{\"id\":\"worms\",\"text\":\"The King of Worms took Numidium's power for himself and passed beyond mortal reach.\",\"on\":{\"task\":\"_S.11_\"},\"pay\":\"none\"},{\"id\":\"orsinium\",\"text\":\"Numidium rose for Gortwog's Totem, and Orsinium stood as a nation among nations.\",\"on\":{\"task\":\"_S.12_\"},\"pay\":\"none\"},{\"id\":\"sentinel\",\"text\":\"Numidium rose for the Totem in Queen Akorithi's hand, and Sentinel's rule spread across the Bay.\",\"on\":{\"task\":\"_S.13_\"},\"pay\":\"none\"},{\"id\":\"underking\",\"text\":\"The Underking reclaimed his heart, the Mantella, and passed at last into death.\",\"on\":{\"task\":\"_S.14_\"},\"pay\":\"none\"},{\"id\":\"wayrest\",\"text\":\"Numidium rose for the Totem in King Eadwyre's hand, and Wayrest's rule spread across the Bay.\",\"on\":{\"task\":\"_S.15_\"},\"pay\":\"none\"},{\"id\":\"usurped\",\"text\":\"You usurped the Mantella's divine spark for yourself, shattering time in a Dragon Break.\",\"on\":{\"success\":true},\"pay\":\"none\"},{\"id\":\"failed\",\"text\":\"The Mantella was never touched.\",\"on\":{\"ended\":true},\"pay\":\"none\",\"failure\":true}]},"
  ],
  "    {\"quest\":\"S0000013\",\"objectives\":[{\"id\":\"summons\",\"text\":\"Answer Queen Aubk-i's letter at Castle Daggerfall\",\"open\":{\"task\":\"_S.04_\"},\"done\":{\"task\":\"_S.02_\"}},{\"id\":\"letters\",\"text\":\"Find the parcel of papers Mynisera has been hiding at ___myndung_\",\"open\":{\"step\":0},\"done\":{\"task\":\"_dummy_\"},\"fail\":{\"clockDone\":\"_2myndung_\"},\"mark\":\"_myndung_\"},{\"id\":\"return\",\"text\":\"Bring the letters to Queen Aubk-i\",\"open\":{\"task\":\"_dummy_\"},\"done\":{\"task\":\"_pcgetsgold_\"},\"fail\":{\"clockDone\":\"_2myndung_\"}}],\"success\":\"read\",\"outcomes\":[{\"id\":\"read\",\"text\":\"Queen Aubk-i read Mynisera's burnt letters. They held a sad old secret, not the treachery she feared, and she thanked you with a gift.\",\"on\":{\"task\":\"_pcgetsgold_\"},\"pay\":\"standard\"},{\"id\":\"refused\",\"text\":\"You would not swear to Queen Aubk-i's secret.\",\"on\":{\"task\":\"_no_\"},\"pay\":\"none\",\"failure\":true},{\"id\":\"failed\",\"text\":\"Mynisera's letters stayed hidden at ___myndung_.\",\"on\":{\"ended\":true},\"pay\":\"none\",\"failure\":true}]},\n    {\"quest\":\"S0000015\",\"objectives\":[{\"id\":\"woodborne\",\"text\":\"Bring down Lord Woodborne, Lysandus's murderer, by his death or his disgrace\",\"open\":{\"step\":2},\"done\":{\"task\":\"_S.08_\"},\"mark\":\"WoodbourneHall1\"},{\"id\":\"diary\",\"text\":\"Show Woodborne's diary to someone who will see him punished\",\"optional\":true,\"open\":{\"step\":3},\"done\":{\"any\":[{\"task\":\"_S.03_\"},{\"task\":\"_S.04_\"}]},\"fail\":{\"any\":[{\"task\":\"_S.05_\"},{\"task\":\"_S.06_\"},{\"task\":\"_S.07_\"}]}},{\"id\":\"mynisera\",\"text\":\"Bring the Emperor's lost letter to Queen Mynisera. Cyndassa at Castle Daggerfall knows something of it.\",\"open\":{\"task\":\"_S.08_\"},\"done\":{\"all\":[{\"task\":\"_S.08_\"},{\"task\":\"_S.10_\"}]}},{\"id\":\"kingofworms\",\"text\":\"Win the favor of the King of Worms. Princess Morgiah at Castle Wayrest can send you to him.\",\"open\":{\"task\":\"_S.08_\"},\"done\":{\"all\":[{\"task\":\"_S.08_\"},{\"task\":\"_S.12_\"}]}}],\"outcomes\":[{\"id\":\"slain\",\"text\":\"Lord Woodborne is dead by your hand, and Lysandus's ghost has its vengeance.\",\"on\":{\"task\":\"_S.00_\"},\"pay\":\"none\"},{\"id\":\"tried\",\"text\":\"Wayrest's crown has Woodborne's diary; he will die a traitor, and Lysandus's ghost has its vengeance.\",\"on\":{\"task\":\"_S.03_\"},\"pay\":\"own\"},{\"id\":\"claimed\",\"text\":\"Woodborne's diary reached those who loved Lysandus, and things from beyond the grave carried Woodborne off.\",\"on\":{\"task\":\"_S.04_\"},\"pay\":\"none\"},{\"id\":\"sold\",\"text\":\"You sold Woodborne's diary for gold; Lysandus's murderer went unpunished and his ghost still walks.\",\"on\":{\"task\":\"_S.07_\"},\"pay\":\"betrayal\"},{\"id\":\"accused\",\"text\":\"You showed Woodborne's diary to Daggerfall's crown, and Gothryd's guards turned on you.\",\"on\":{\"task\":\"_S.06_\"},\"pay\":\"none\",\"failure\":true},{\"id\":\"dismissed\",\"text\":\"Queen Akorithi called Woodborne's diary trash, and Lysandus's murderer went unpunished.\",\"on\":{\"task\":\"_S.05_\"},\"pay\":\"none\",\"failure\":true},{\"id\":\"failed\",\"text\":\"Lord Woodborne went unpunished.\",\"on\":{\"ended\":true},\"pay\":\"none\",\"failure\":true}]},\n    {\"quest\":\"S0000016\",\"objectives\":[{\"id\":\"mantella\",\"text\":\"Find the Mantella in the Mantellan Crux and touch it\",\"open\":{\"step\":0},\"done\":{\"task\":\"_S.01_\"},\"mark\":\"_L.00_\"}],\"outcomes\":[{\"id\":\"daggerfall\",\"text\":\"Numidium rose for the Totem in King Gothryd's hand, and Daggerfall's rule spread across the Bay.\",\"on\":{\"task\":\"_S.09_\"},\"pay\":\"none\"},{\"id\":\"emperor\",\"text\":\"Numidium rose for the Totem in the Emperor's hand, and the Iliac Bay came back under the Empire.\",\"on\":{\"task\":\"_S.10_\"},\"pay\":\"none\"},{\"id\":\"worms\",\"text\":\"The King of Worms took Numidium's power for himself and passed beyond mortal reach.\",\"on\":{\"task\":\"_S.11_\"},\"pay\":\"none\"},{\"id\":\"orsinium\",\"text\":\"Numidium rose for Gortwog's Totem, and Orsinium stood as a nation among nations.\",\"on\":{\"task\":\"_S.12_\"},\"pay\":\"none\"},{\"id\":\"sentinel\",\"text\":\"Numidium rose for the Totem in Queen Akorithi's hand, and Sentinel's rule spread across the Bay.\",\"on\":{\"task\":\"_S.13_\"},\"pay\":\"none\"},{\"id\":\"underking\",\"text\":\"The Underking reclaimed his heart, the Mantella, and passed at last into death.\",\"on\":{\"task\":\"_S.14_\"},\"pay\":\"none\"},{\"id\":\"wayrest\",\"text\":\"Numidium rose for the Totem in King Eadwyre's hand, and Wayrest's rule spread across the Bay.\",\"on\":{\"task\":\"_S.15_\"},\"pay\":\"none\"},{\"id\":\"usurped\",\"text\":\"You usurped the Mantella's divine spark for yourself, shattering time in a Dragon Break.\",\"on\":{\"success\":true},\"pay\":\"none\"},{\"id\":\"failed\",\"text\":\"The Mantella was never touched.\",\"on\":{\"ended\":true},\"pay\":\"none\",\"failure\":true}]},"
 ],
 [
  "src/systems/quickslots.js",
  [
   "const keyedSpell = (sp) => !!sp && typeof sp === 'object' && Number.isFinite(sp.index);\n/** HB-LYCFREE (2026-09-30, Mac: \"Lycanthropy costs to cast from hotbar when it shouldnt\"): the books' own law - the"
  ],
  "const keyedSpell = (sp) => !!sp && typeof sp === 'object' && Number.isFinite(sp.index);\n/** A book entry's name as a slot keeps it: the stored name, never the shown one. @param {any} sp */\nconst storedName = (sp) => String(sp?.name ?? '');\n/** Whether every stock spell of the book has its record: until then a name can point at the wrong entry. */\nconst bookSettled = (entity) => !entity?.spellsPending?.length;\n\n/**\n * The book entry a spell slot names, or null for a spell the book no longer holds. Two entries can share an index (a\n * spell bought twice and one renamed), and the realm gives a made spell a new index when its own was another's. So\n * the entry at the slot's index with the slot's name comes first, then the one entry in the book with that name, then\n * the first at the index (a spell renamed since it was slotted).\n * @param {any[]} book @param {{ index: number, name: string }} slot @param {boolean} [settled] bookSettled's answer\n * @returns {any} the book entry, or null\n */\nfunction slotSpellOf(book, slot, settled = true) {\n  const atIndex = book.filter((sp) => keyedSpell(sp) && sp.index === slot.index);\n  const exact = atIndex.find((sp) => storedName(sp) === slot.name);\n  if (exact || !settled) return exact ?? atIndex[0] ?? null;\n  const named = book.filter((sp) => keyedSpell(sp) && storedName(sp) === slot.name);\n  return named.length === 1 ? named[0] : (atIndex[0] ?? null);\n}\n\n/**\n * Points `slot` at the index and name `spell` has now, so the save and the readied light follow a spell the book\n * moved or renamed. @param {{ index: number, name: string }} slot @param {any} spell\n * @returns {boolean} whether the slot changed\n */\nfunction refitSpellSlot(slot, spell) {\n  if (!spell || (slot.index === spell.index && slot.name === storedName(spell))) return false;\n  slot.index = spell.index;\n  slot.name = storedName(spell);\n  return true;\n}\n\n/**\n * Whether the cast engine holds slot `r`'s spell: that very entry, or one at its index when no other entry shares\n * the index (a load readies a spell by its index alone).\n * @param {any} magic @param {{ index: number, spell: any }} r @param {any[]} book\n * @returns {boolean}\n */\nfunction inHand(magic, r, book) {\n  const held = magic?.readied?.();\n  if (held && held === r.spell) return true;\n  return magic?.readiedIndex?.() === r.index && book.filter((sp) => sp?.index === r.index).length < 2;\n}\n/** HB-LYCFREE (2026-09-30, Mac: \"Lycanthropy costs to cast from hotbar when it shouldnt\"): the books' own law - the"
 ],
 [
  "src/systems/quickslots.js",
  [
   "  if (!spellState) return null;\n  const spell = bookOf(entity).find((sp) => sp?.index === spellState.index) ?? null;\n  return { index: spellState.index, name: shownSpellName(spell) || shownSpellName(spellState), spell }; // L10N3e: drawn, so as shown"
  ],
  "  if (!spellState) return null;\n  const spell = slotSpellOf(bookOf(entity), spellState, bookSettled(entity));\n  refitSpellSlot(spellState, spell);\n  return { index: spellState.index, name: shownSpellName(spell) || shownSpellName(spellState), spell }; // L10N3e: drawn, so as shown"
 ],
 [
  "src/systems/quickslots.js",
  [
   "  // law the click has. A CasterOnly spell has already cast at the ready.\n  if (hotbarCasting) {"
  ],
  "  // law the click has. A CasterOnly spell has already cast at the ready.\n  const book = bookOf(entity);\n  if (hotbarCasting) {"
 ],
 [
  "src/systems/quickslots.js",
  [
   "    // hotbar flashed it as a cast\n    const took = magic?.readiedIndex?.() === r.index ? true : magic?.readySpell?.(r.spell, freeReady(r.spell));\n    const armed = magic?.readiedIndex?.() === r.index;\n    const fired = armed && magic?.interceptAttack?.(true, CAST_PRESS) === true; // SPELL-HAND: the hotbar's press is a cast's own"
  ],
  "    // hotbar flashed it as a cast\n    const took = inHand(magic, r, book) ? true : magic?.readySpell?.(r.spell, freeReady(r.spell));\n    const armed = inHand(magic, r, book);\n    const fired = armed && magic?.interceptAttack?.(true, CAST_PRESS) === true; // SPELL-HAND: the hotbar's press is a cast's own"
 ],
 [
  "src/systems/quickslots.js",
  [
   "  }\n  if (magic?.readiedIndex?.() === r.index) {\n    const put = magic.abortReadySpell?.() === true;"
  ],
  "  }\n  if (inHand(magic, r, book)) {\n    const put = magic.abortReadySpell?.() === true;"
 ],
 [
  "src/systems/quickslots.js",
  [
   "  // those two happened is the engine's to say, and it has said it.\n  return { kind: 'pressed', name: r.name, readied: magic?.readiedIndex?.() === r.index };\n}"
  ],
  "  // those two happened is the engine's to say, and it has said it.\n  return { kind: 'pressed', name: r.name, readied: inHand(magic, r, book) };\n}"
 ],
 [
  "src/systems/quickslots.js",
  [
   "export const spellCandidates = (entity) => {\n  // HOTSLOT: ONE entry per spell index. A bought stock spell, a classic\n  // import and the vampire/lycanthrope gifts each push a record without\n  // asking whether the book holds it, and findIndex on a doubled book\n  // always lands on the first copy - the cycle stuck on one spell.\n  const seen = new Set();\n  return bookOf(entity).filter((sp) => keyedSpell(sp) && !seen.has(sp.index) && (seen.add(sp.index), true));\n};"
  ],
  "export const spellCandidates = (entity) => {\n  // HOTSLOT: ONE entry per spell, by index and name. Two spells of other names under one index are still two.\n  const seen = new Set();\n  return bookOf(entity).filter((sp) => {\n    const key = `${sp?.index}|${storedName(sp)}`;\n    return keyedSpell(sp) && !seen.has(key) && (seen.add(key), true);\n  });\n};"
 ],
 [
  "src/systems/quickslots.js",
  [
   "    if (!list.length) return null;\n    const at = spellState ? list.findIndex((sp) => sp.index === spellState.index) : -1;\n    const next = at < 0 ? (step > 0 ? 0 : list.length - 1) : (at + step + list.length) % list.length;"
  ],
  "    if (!list.length) return null;\n    const now = spellState ? slotSpellOf(bookOf(entity), spellState, bookSettled(entity)) : null;\n    const at = now ? list.findIndex((sp) => sp.index === now.index && storedName(sp) === storedName(now)) : -1;\n    const next = at < 0 ? (step > 0 ? 0 : list.length - 1) : (at + step + list.length) % list.length;"
 ],
 [
  "src/systems/quickslots.js",
  [
   "  (a.type === 'spell'\n    ? a.index === b.index\n    : a.type === 'kit'"
  ],
  "  (a.type === 'spell'\n    ? a.index === b.index && a.name === b.name // two spells of other names may share an index\n    : a.type === 'kit'"
 ],
 [
  "src/systems/quickslots.js",
  [
   "\nfunction resolveBarEntries(entries, { book, byKey, lit, readiedIndex, size }) {\n  return entries.slice(0, size).map((e, i) => {"
  ],
  "\nfunction resolveBarEntries(entries, { book, settled = true, byKey, lit, readiedIndex, size }) {\n  return entries.slice(0, size).map((e, i) => {"
 ],
 [
  "src/systems/quickslots.js",
  [
   "    if (e.type === 'spell') {\n      const spell = book.find((sp) => sp?.index === e.index) ?? null;\n      return {"
  ],
  "    if (e.type === 'spell') {\n      const spell = slotSpellOf(book, e, settled);\n      if (refitSpellSlot(e, spell)) hotbarRev++;\n      return {"
 ],
 [
  "src/systems/quickslots.js",
  [
   "  if (_oldBookKeys) rekeyOldBooks(entity);\n  const book = bookOf(entity);\n  const lit = entity?.lightSource ?? null;\n  const pageList = Array.isArray(pages) ? pages : [activeBarIndex];"
  ],
  "  if (_oldBookKeys) rekeyOldBooks(entity);\n  const book = bookOf(entity);\n  const settled = bookSettled(entity);\n  const lit = entity?.lightSource ?? null;\n  const pageList = Array.isArray(pages) ? pages : [activeBarIndex];"
 ],
 [
  "src/systems/quickslots.js",
  [
   "    const cap = Math.min(size, arrays[idx].length);\n    out.set(p, resolveBarEntries(arrays[idx], { book, byKey, lit, readiedIndex, size: cap }));\n  });"
  ],
  "    const cap = Math.min(size, arrays[idx].length);\n    out.set(p, resolveBarEntries(arrays[idx], { book, settled, byKey, lit, readiedIndex, size: cap }));\n  });"
 ],
 [
  "src/systems/quickslots.js",
  [
   "  if (_oldBookKeys) rekeyOldBooks(entity);\n  const book = bookOf(entity);\n  const lit = entity?.lightSource ?? null;\n  const byKey = scanPackForBars(entity, [hotbar]);\n  return resolveBarEntries(hotbar, { book, byKey, lit, readiedIndex, size: Math.min(size, hotbar.length) });\n}"
  ],
  "  if (_oldBookKeys) rekeyOldBooks(entity);\n  const book = bookOf(entity);\n  const settled = bookSettled(entity);\n  const lit = entity?.lightSource ?? null;\n  const byKey = scanPackForBars(entity, [hotbar]);\n  return resolveBarEntries(hotbar, { book, settled, byKey, lit, readiedIndex, size: Math.min(size, hotbar.length) });\n}"
 ],
 [
  "src/systems/revenant/revenant.js",
  [
   "export const REVENANT_MIN_RENOWN = 10;\n/** How many living revenants hunt a character. UNQUIET (section 46; the owner: \"rarer\"): three - and while three hunt the\n *  player none other rises (no foe is marked - systems/revenant/unquietMark.js - and a marked one is no candidate); it was\n *  five, a sixth replacing the weakest, oldest. A deserter or a betrayer past it still buries the weakest, oldest; a\n *  kinsman's killer handed to an heir joins them past it (AUDIT UNQUIET). The Dread hunts no one - it waits at home - and\n *  is not counted (`huntingRevenants`). */\nexport const REVENANT_MAX = 3;"
  ],
  "export const REVENANT_MIN_RENOWN = 10;\n/** How many revenants may hunt a character before another may rise: while this many hunt, no foe is marked\n *  (systems/revenant/unquietMark.js) and a marked one is no candidate. The cap stops a rising and nothing more. A sworn\n *  one that deserts or betrays, and a kinsman's killer handed to an heir, hunt past it, and no other revenant is\n *  forgotten to make room. The Dread hunts no one - it waits at home - and is not counted (`huntingRevenants`). */\nexport const REVENANT_MAX = 3;"
 ],
 [
  "src/systems/revenant/revenant.js",
  [
   "    // to before it: it comes back as the save had it. AUDIT FEUD: a betrayal splits it the same (RVN11c); and one\n    // forgotten since (the cap, the fallen's prune) comes back so too - its pack is no one's to lose. AUDIT FEUD 2: by\n    // any road (its history keeps twelve deeds - a leaving scrolls off), and at the save's OWN revision: a newer save's"
  ],
  "    // to before it: it comes back as the save had it. AUDIT FEUD: a betrayal splits it the same (RVN11c); and one\n    // forgotten since (the fallen's prune) comes back so too - its pack is no one's to lose. AUDIT FEUD 2: by\n    // any road (its history keeps twelve deeds - a leaving scrolls off), and at the save's OWN revision: a newer save's"
 ],
 [
  "src/systems/revenant/revenant.js",
  [
   "}\n/** Past the cap: the weakest, oldest living one is forgotten - a tombstone, so no older save raises it again - never\n *  `keep` (one just turned from the sworn - RVN11b), one standing in the world, one holding a piece of mine, or the\n *  Dread (UNQUIET: it hunts no one, and is not counted - `huntingRevenants`). A birth never needs it: none is born past\n *  the cap (revenantDeed). */\nfunction trimLiving(keep) {\n  const living = huntingRevenants();\n  if (living.length > REVENANT_MAX) {\n    const drop = living.filter((x) => x !== keep && !x.out && !x.took?.length).sort((x, y) => x.rank - y.rank || x.born - y.born)[0];   // RVN8: never one holding a piece of mine   // AUDIT (2026-10-02): never one standing in the world   // UNQUIET: never the Dread (AUDIT UNQUIET: not among those that hunt - `living` holds none)\n    if (drop) bury(drop);\n  }\n}\nconst deed = (r, d, at, extra = null) => { r.history.push({ deed: d, at, ...(extra ?? {}) }); if (r.history.length > HISTORY_MAX) r.history.splice(0, r.history.length - HISTORY_MAX); };   // RVN10: a felling names its companion"
  ],
  "}\nconst deed = (r, d, at, extra = null) => { r.history.push({ deed: d, at, ...(extra ?? {}) }); if (r.history.length > HISTORY_MAX) r.history.splice(0, r.history.length - HISTORY_MAX); };   // RVN10: a felling names its companion"
 ],
 [
  "src/systems/revenant/revenant.js",
  [
   "  deed(r, 'deserted', now);\n  trimLiving(r);   // a living one again: the cap holds\n  _desertWords.set(r.id, { kept: kept.map((it) => takenName(it)), back: back.length });"
  ],
  "  deed(r, 'deserted', now);\n  _desertWords.set(r.id, { kept: kept.map((it) => takenName(it)), back: back.length });"
 ],
 [
  "src/systems/revenant/revenant.js",
  [
   "  deed(r, 'betrayed', now);\n  trimLiving(r);\n  touch(r);"
  ],
  "  deed(r, 'betrayed', now);\n  touch(r);"
 ],
 [
  "src/systems/save/save.js",
  [
   "import { defineLiveMaxMagicka, defineLiveMaxHealth } from '../chargen.js';   // AUDIT 39: the live MaxMagicka accessor, on the LOAD arm too; DISC10-E L4: and MaxHealth's\nimport { rebuildEquipState, isEquipped, unequipSlot } from '../equip.js';   // AUDIT 17e C1   // AUDIT 63 F28: RemoveItem takes an EQUIPPED item off the doll on its way out\nimport { templateByIndex } from '../item/itemTemplates.js';   // AUDIT 63r F28: `shortName` is SetItem's template read, not an optional override"
  ],
  "import { defineLiveMaxMagicka, defineLiveMaxHealth } from '../chargen.js';   // AUDIT 39: the live MaxMagicka accessor, on the LOAD arm too; DISC10-E L4: and MaxHealth's\nimport { rebuildEquipState, isEquipped, unequipSlot, isEquipTableSlot } from '../equip.js';   // AUDIT 17e C1   // AUDIT 63 F28: RemoveItem takes an EQUIPPED item off the doll on its way out\nimport { templateByIndex } from '../item/itemTemplates.js';   // AUDIT 63r F28: `shortName` is SetItem's template read, not an optional override"
 ],
 [
  "src/systems/save/save.js",
  [
   "\n/** A plain-object snapshot of the player + scene extras. */"
  ],
  "\n/**\n * A pack piece as a save writes it: a copy, with a worn mark that names no slot left off (equip.js isEquipTableSlot).\n * @param {Record<string, unknown>} item\n * @returns {Record<string, unknown>}\n */\nexport function savedPackItem(item) {\n  const copy = { ...item };\n  if (copy.equipSlot != null && !isEquipTableSlot(copy.equipSlot)) delete copy.equipSlot;\n  return copy;\n}\n\n/** A plain-object snapshot of the player + scene extras. */"
 ],
 [
  "src/systems/save/save.js",
  [
   "  // Identify's lot, a sale's - at the pack's end; a save written under the window lost them for good\n  snap.items = [...(entity.items ?? []), ...heldOutOf(entity)].map(cloneAlchemyItem);\n  // E4: `data.playerEntity.goldPieces = entity.GoldPieces`"
  ],
  "  // Identify's lot, a sale's - at the pack's end; a save written under the window lost them for good\n  snap.items = [...(entity.items ?? []), ...heldOutOf(entity)].map((it) => savedPackItem(cloneAlchemyItem(it)));\n  // E4: `data.playerEntity.goldPieces = entity.GoldPieces`"
 ],
 [
  "src/systems/travel/travelOptions.js",
  [
   "   *  AUDIT OW5b E1: whether the roll was won (the journey goes on). */\n  function attemptAvoidEncounter(route = null) {\n    const e = deps.entity?.() ?? {};"
  ],
  "   *  AUDIT OW5b E1: whether the roll was won (the journey goes on). */\n  function attemptAvoidEncounter(route = null, silent = false) {\n    const e = deps.entity?.() ?? {};"
 ],
 [
  "src/systems/travel/travelOptions.js",
  [
   "      else followPath();\n      ui?.showMessage(T.MsgAvoidSuccess);\n      return true;"
  ],
  "      else followPath();\n      if (!silent) ui?.showMessage(T.MsgAvoidSuccess);\n      return true;"
 ],
 [
  "src/systems/travel/travelOptions.js",
  [
   "   *  journey goes on (a won roll). */\n  function enemiesStop() {\n    const route = st.route;   // AUDIT OW4 J2: held before the panel's Camp - a spot's route dies in interruptTravel"
  ],
  "   *  journey goes on (a won roll). */\n  function enemiesStop(silentAvoid = false) {\n    const route = st.route;   // AUDIT OW4 J2: held before the panel's Camp - a spot's route dies in interruptTravel"
 ],
 [
  "src/systems/travel/travelOptions.js",
  [
   "    ui?.closeWindow();\n    if (st.destinationCautious) return attemptAvoidEncounter(route);\n    interruptTravel();"
  ],
  "    ui?.closeWindow();\n    if (st.destinationCautious) return attemptAvoidEncounter(route, silentAvoid);\n    interruptTravel();"
 ],
 [
  "src/systems/travel/travelOptions.js",
  [
   "   *  says why. */\n  function encounter() {\n    if (!st.autopilot || !ui?.isShowing) return null;\n    if (ignoringEncounters()) return 'ignored';\n    return enemiesStop() ? 'avoided' : 'stopped';\n  }"
  ],
  "   *  says why. */\n  function encounter({ sought = false, silentAvoid = false } = {}) {\n    if (!st.autopilot || !ui?.isShowing) return null;\n    if (sought) {\n      ui.closeWindow();\n      return 'stopped';\n    }\n    if (ignoringEncounters()) return 'ignored';\n    return enemiesStop(silentAvoid) ? 'avoided' : 'stopped';\n  }"
 ],
 [
  "src/systems/worldTick.js",
  [
   "}\n\n/**\n * ONE SUBSCRIBER'S OnNewMagicRound HANDLER across a claimed window -"
  ],
  "}\n\n/**\n * The sun's one burn for one magic round: the first call hurts through `sinks`, and every later call that round does\n * nothing. The curse, the Damage from Sunlight pick and each worn User Takes Damage item all burn through it, so their\n * burns never stack.\n * @param {{ hurt?: (amount: number) => void } | null | undefined} sinks\n * @returns {(amount: number) => void}\n */\nfunction roundSunBurn(sinks) {\n  let hasBurned = false;\n  return (amount) => {\n    if (hasBurned) return;\n    hasBurned = true;\n    sinks?.hurt?.(amount);\n  };\n}\n\n/**\n * ONE SUBSCRIBER'S OnNewMagicRound HANDLER across a claimed window -"
 ],
 [
  "src/systems/worldTick.js",
  [
   "    // damage sink so death fires.\n    enchantmentMagicRound(entity, r + 1, {"
  ],
  "    // damage sink so death fires.\n    const burnInSun = roundSunBurn(sinks);\n    enchantmentMagicRound(entity, r + 1, {"
 ],
 [
  "src/systems/worldTick.js",
  [
   "      nowMinutes: r + 1,\n      ctx: { ...(enchantCtx ?? {}), hurtSelf: (n) => sinks?.hurt?.(n), say },\n    });"
  ],
  "      nowMinutes: r + 1,\n      ctx: { ...(enchantCtx ?? {}), hurtSelf: (n) => sinks?.hurt?.(n), burnInSun, say },\n    });"
 ],
 [
  "src/systems/worldTick.js",
  [
   "    // maxMagickaModifier the accessor reads. Player-gated inside.\n    passiveSpecialsMagicRound(entity, { nowMinutes: r + 1, clockMinutes: sky, sinks });   // DISC10-D V1: the cadence off the round, the sky off the clock (LIVED1: the world's)\n    for (const fn of _roundHooks.values()) fn(entity, { nowMinutes: r + 1, sinks, say });   // RR1: EntityEffectBroker.OnNewMagicRound's other subscribers (a mod's, by name)"
  ],
  "    // maxMagickaModifier the accessor reads. Player-gated inside.\n    passiveSpecialsMagicRound(entity, { nowMinutes: r + 1, clockMinutes: sky, sinks, burnInSun });   // DISC10-D V1: the cadence off the round, the sky off the clock (LIVED1: the world's)\n    for (const fn of _roundHooks.values()) fn(entity, { nowMinutes: r + 1, sinks, say });   // RR1: EntityEffectBroker.OnNewMagicRound's other subscribers (a mod's, by name)"
 ],
 [
  "src/systems/worldTick.js",
  [
   "  for (const kind of [].concat(activity.parkoured || [])) {\n    const exertion = FATIGUE_LOSS.Jumping;   // priced as the jump it takes the place of\n    sinks.drainFatigue?.(Math.trunc(exertion * fatigueMultiplier * effectiveDrainScale));\n    tallyMovementSkill(entity, kind === 'vault' || kind === 'leap' ? SKILLS.Jumping : SKILLS.Climbing);   // CLIMB3: a leap is the Jumping skill's"
  ],
  "  for (const kind of [].concat(activity.parkoured || [])) {\n    sinks.drainFatigue?.(fatigueMultiplier);   // priced as the jump it takes the place of (KIT112's one point)\n    tallyMovementSkill(entity, kind === 'vault' || kind === 'leap' ? SKILLS.Jumping : SKILLS.Climbing);   // CLIMB3: a leap is the Jumping skill's"
 ],
 [
  "src/ui/automap/automapDoor.js",
  [
   "import { noteFirstUse } from '../../systems/tutorials.js'; // TUT1: the first touch of a system pops its tutorial page\n"
  ],
  "import { noteFirstUse } from '../../systems/tutorials.js'; // TUT1: the first touch of a system pops its tutorial page\nimport { liveDungeonAutomapKey } from '../../systems/automap/automap.js';\n"
 ],
 [
  "src/ui/automap/automapDoor.js",
  [
   "  noteFirstUse('automap'); // TUT1\n  // `document` for the reason every fork before this one gives: node"
  ],
  "  noteFirstUse('automap'); // TUT1\n  // the dungeon the map keeps its view for; a building's map keeps none\n  deps = { ...deps, viewKey: deps.viewKey ?? (deps.insideBuilding ? null : liveDungeonAutomapKey()) };\n  // `document` for the reason every fork before this one gives: node"
 ],
 [
  "src/ui/automap/automapDoor.js",
  [
   "        title: deps.title ?? deps.dungeonName ?? '',\n        party: deps.party ?? null, // DISC23-A: the party members whose bodies stand in this level (the classic 3D arm ignores it)"
  ],
  "        title: deps.title ?? deps.dungeonName ?? '',\n        viewKey: deps.viewKey ?? null, // the dungeon whose view the sheet keeps\n        party: deps.party ?? null, // DISC23-A: the party members whose bodies stand in this level (the classic 3D arm ignores it)"
 ],
 [
  "src/ui/automap/automapSheet.js",
  [
   "import { INK_RGB as FLOOR_INK_RGB } from '../ink/inkMap.js';\nconst NAME_FACE_CSS = \"'Cormorant', Georgia, serif\";   // EM3-3D: the classic map's way, drawn"
  ],
  "import { INK_RGB as FLOOR_INK_RGB } from '../ink/inkMap.js';\nimport { readKeptView, writeKeptView } from './automapViewKeep.js';\nconst NAME_FACE_CSS = \"'Cormorant', Georgia, serif\";   // EM3-3D: the classic map's way, drawn"
 ],
 [
  "src/ui/automap/automapSheet.js",
  [
   "let _fullMapPref = false;\n"
  ],
  "let _fullMapPref = false;\nconst SHEET_VIEW_STORE = 'dfo.automapSheetViews';\n"
 ],
 [
  "src/ui/automap/automapSheet.js",
  [
   " *   insideBuilding?: boolean,\n *   title?: string,\n *   askText?: (initial: string, done: (text: string|null) => void) => void,"
  ],
  " *   insideBuilding?: boolean,\n *   title?: string, viewKey?: string|null,\n *   askText?: (initial: string, done: (text: string|null) => void) => void,"
 ],
 [
  "src/ui/automap/automapSheet.js",
  [
   "\n    /** ME-PAN fix: THE ME BUTTON. The player in the middle of the paper, at the rest zoom (or nearer, if the map is"
  ],
  "\n    /** The view this dungeon's map was closed on (floor, turn, centre, zoom), or null. A flat view is not a solid one. */\n    keptView(limits) {\n      const kept = readKeptView(SHEET_VIEW_STORE, deps.viewKey);\n      if (!kept || !!kept.solid !== solidOn || ![kept.cx, kept.cy, kept.scale].every(Number.isFinite) || kept.scale <= 0) return null;\n      const levelFrame = ensureFrame();\n      if (Number.isInteger(kept.index) && kept.index >= 0 && kept.index < levelFrame.sheets.length) { index = kept.index; cut = null; }\n      if (solidOn) {\n        if (Number.isFinite(kept.yaw)) orbit.yaw = orbit.goalYaw = kept.yaw;\n        if (Number.isFinite(kept.pitch)) orbit.pitch = orbit.goalPitch = Math.max(ORBIT.pitchMin, Math.min(ORBIT.pitchMax, kept.pitch));\n        viewFloor = Number.isInteger(kept.viewFloor) && levelFrame.floors[kept.viewFloor] ? kept.viewFloor : null;\n        framedAt = { yaw: orbit.yaw, pitch: orbit.pitch };\n        wantHome = false; wantMe = false; floorShift = 0;\n      }\n      return viewCentredOn(kept.cx, kept.cy, kept.scale, limits);\n    },\n    /** Keep the view the map was closed on, for this dungeon's next open. */\n    keepView(view, paper) {\n      if (!view || !paper || !(view.scale > 0) || ![view.ox, view.oy, paper.w, paper.h].every(Number.isFinite)) return;\n      writeKeptView(SHEET_VIEW_STORE, deps.viewKey, {\n        solid: solidOn, index, viewFloor,\n        yaw: orbit.goalYaw, pitch: orbit.goalPitch,\n        cx: view.ox + paper.w / (2 * view.scale), cy: view.oy + paper.h / (2 * view.scale), scale: view.scale,\n      });\n    },\n\n    /** ME-PAN fix: THE ME BUTTON. The player in the middle of the paper, at the rest zoom (or nearer, if the map is"
 ],
 [
  "src/ui/automap/automapWindow.js",
  [
   "import { audio } from '../../systems/audio.js';\nimport { SOUND } from '../../systems/soundClips.js';"
  ],
  "import { audio } from '../../systems/audio.js';\nimport { readKeptView, writeKeptView } from './automapViewKeep.js';\nimport { SOUND } from '../../systems/soundClips.js';"
 ],
 [
  "src/ui/automap/automapWindow.js",
  [
   "\n/** Probe surface: the live persistent camera, or null before any open. */"
  ],
  "\n// A dungeon's map opens the way it was closed, not re-centred on the\n// player. A host with no `deps.viewKey` (a building) keeps the re-centring.\nconst VIEW_STORE = 'dfo.automapViews';\nlet _camKey = null;\nconst validCam = (cam) => Array.isArray(cam?.pos) && cam.pos.length === 3 && cam.pos.every(Number.isFinite)\n  && (cam.viewMode === VIEW_2D || cam.viewMode === VIEW_3D);\n/** The view a dungeon's map was last closed on, or null. */\nexport function keptAutomapView(key) {\n  const kept = readKeptView(VIEW_STORE, key);\n  return validCam(kept?.cam) ? kept : null;\n}\n\n/** Probe surface: the live persistent camera, or null before any open. */"
 ],
 [
  "src/ui/automap/automapWindow.js",
  [
   "  _cam = null; _background = 'original'; _renderMode = 'Cutout'; _resetSignal = false;\n  _gridIcon = null;\n}"
  ],
  "  _cam = null; _background = 'original'; _renderMode = 'Cutout'; _resetSignal = false;\n  _gridIcon = null; _camKey = null;\n}"
 ],
 [
  "src/ui/automap/automapWindow.js",
  [
   "    const playerPos = p?.feet ?? mainPos;\n    if (!_cam) {"
  ],
  "    const playerPos = p?.feet ?? mainPos;\n    const viewKey = this.deps.viewKey ?? null;\n    const kept = viewKey && _camKey === viewKey && !_resetSignal && _cam\n      ? { cam: _cam, renderMode: _renderMode }\n      : keptAutomapView(viewKey);\n    _camKey = viewKey;\n    if (kept) {\n      _cam = { ...kept.cam };\n      if (RENDER_MODES.includes(kept.renderMode)) _renderMode = kept.renderMode;\n      if (!getBool('Map', 'AutomapRememberSliceLevel') || !Number.isFinite(_cam.slicingBiasY)) _cam.slicingBiasY = DEFAULT_SLICING_BIAS_Y;\n      _resetSignal = false;\n      return;\n    }\n    if (!_cam) {"
 ],
 [
  "src/ui/automap/automapWindow.js",
  [
   "    _cam = _cam.viewMode === VIEW_2D ? saveCameraTransformViewFromTop(_cam) : saveCameraTransformView3D(_cam);\n  }"
  ],
  "    _cam = _cam.viewMode === VIEW_2D ? saveCameraTransformViewFromTop(_cam) : saveCameraTransformView3D(_cam);\n    writeKeptView(VIEW_STORE, this.deps.viewKey ?? null, { cam: _cam, renderMode: _renderMode });\n  }"
 ],
 [
  "src/ui/card/cardTableHud.js",
  [
   "import { playGambitWord } from '../gambitTableWords.js'; // KG3: the third game's press, in the player's language\n"
  ],
  "import { playGambitWord } from '../gambitTableWords.js'; // KG3: the third game's press, in the player's language\nimport { swallowPresses } from '../ownPresses.js';\n"
 ],
 [
  "src/ui/card/cardTableHud.js",
  [
   "\n/** A press on the panel is the panel's - never a swing or a look (decorPanel.js's own law). */\nconst swallowPresses = (node) => {\n  const swallow = (e) => e.stopPropagation();\n  for (const t of ['pointerdown', 'mousedown', 'click', 'touchstart', 'wheel', 'contextmenu'])\n    node.addEventListener(t, swallow);\n};\n\n/**"
  ],
  "\n/**"
 ],
 [
  "src/ui/decorPanel.js",
  [
   "import { isTextEntryTarget } from './input.js';\nimport { registerOverlay } from './enhanced/enhancedOverlays.js';   // PX28b: Tab puts it away, as it puts away every enhanced window"
  ],
  "import { isTextEntryTarget } from './input.js';\nimport { swallowPresses } from './ownPresses.js';\nimport { registerOverlay } from './enhanced/enhancedOverlays.js';   // PX28b: Tab puts it away, as it puts away every enhanced window"
 ],
 [
  "src/ui/decorPanel.js",
  [
   "};\n/** A press on a surface is the surface's - never a swing or a look. */\nconst swallowPresses = (node) => {\n  const swallow = (e) => e.stopPropagation();\n  for (const t of ['pointerdown', 'mousedown', 'click', 'touchstart', 'wheel', 'contextmenu']) node.addEventListener(t, swallow);\n};\n"
  ],
  "};\n"
 ],
 [
  "src/ui/enhanced/enhancedInventory.js",
  [
   " * LOOT-BULK: Take all walks the remote rows on screen, top to bottom. Stash all walks the pack page on screen the\n * same way, into the remote. Each row is the single click's plan. A row with no room left stops the walk. A row the\n * law refuses for another reason is left, and the walk goes on. One sound, one repaint. The room hears the container\n * when the window closes.\n */"
  ],
  " * LOOT-BULK: Take all walks the remote rows on screen, top to bottom. Stash all walks the pack page on screen the\n * same way, into the remote, and leaves every locked row. Each row is the single click's plan. A row with no room left\n * stops the walk. A row the law refuses for another reason is left, and the walk goes on. One sound, one repaint.\n * The room hears the container when the window closes.\n */"
 ],
 [
  "src/ui/enhanced/enhancedInventory.js",
  [
   "      if (no) return { verdict: 'skip', refusal: no };\n      if (remote.kind === 'ground' && lockRefuses(item, 'drop')) return { verdict: 'skip', refusal: { text: lockedText(itemLongName(item, { getQuest: deps.getQuest ?? null })) } };\n      if (listAtCap(to, item, cap)) return { verdict: 'stop', refusal: { text: containerFull() } };"
  ],
  "      if (no) return { verdict: 'skip', refusal: no };\n      if (isLocked(item)) return { verdict: 'skip', refusal: { text: lockedText(itemLongName(item, { getQuest: deps.getQuest ?? null })) } };   // the player chose to keep it: a click still stows it, a sweep of the page does not\n      if (listAtCap(to, item, cap)) return { verdict: 'stop', refusal: { text: containerFull() } };"
 ],
 [
  "src/ui/gambitTableHud.js",
  [
   "import { PIXELIFY_FIVE_FACE } from './pixelifyFive.js';\nimport { noteFirstUse } from '../systems/tutorials.js';"
  ],
  "import { PIXELIFY_FIVE_FACE } from './pixelifyFive.js';\nimport { swallowPresses } from './ownPresses.js';\nimport { noteFirstUse } from '../systems/tutorials.js';"
 ],
 [
  "src/ui/gambitTableHud.js",
  [
   "\n/** A press on the panel is the panel's - never a swing, a look or a step off the seat (the other two panels' law). */\nconst swallowPresses = (/** @type {any} */ node) => {\n  const swallow = (/** @type {any} */ e) => e.stopPropagation();\n  for (const k of ['pointerdown', 'mousedown', 'click', 'touchstart', 'wheel', 'contextmenu'])\n    node.addEventListener(k, swallow);\n};\n\n/**"
  ],
  "\n/**"
 ],
 [
  "src/ui/heldMap.js",
  [
   "// the Bay's own fit, and past that fit the sheet is on the continent (ui/tamrielInk.js; bible/03-World/Tamriel.md)\nimport { tamrielInkFor, paintTamrielInk, paintPastBay, pastBayStamp, tamrielHoverAt, tamrielCityAt, tamrielCityBucket, onContinent, ARENA_KIND_GLYPHS, releasePastBayInk, viewLeavesBay, tamrielFindRows, tamrielFoundRows } from './tamrielInk.js';   // TESA2: the press's city beside the hover's; BAY-LEFT-MAPS C9: the find box's places past the Bay (FIND-FOUND: and the found)\nimport { foundMadePlaces, discoveryGeneration } from '../systems/discovery.js';   // FIND-FOUND: the places past the Bay found, and when that moves"
  ],
  "// the Bay's own fit, and past that fit the sheet is on the continent (ui/tamrielInk.js; bible/03-World/Tamriel.md)\nimport { tamrielInkFor, paintTamrielInk, paintPastBay, pastBayStamp, tamrielHoverAt, tamrielCityAt, tamrielCityBucket, onContinent, ARENA_KIND_GLYPHS, releasePastBayInk, viewLeavesBay, tamrielFindRows, tamrielFoundRows, tamrielQuestRows } from './tamrielInk.js';   // TESA2: the press's city beside the hover's; BAY-LEFT-MAPS C9: the find box's places past the Bay (FIND-FOUND: and the found)\nimport { foundMadePlaces, discoveryGeneration } from '../systems/discovery.js';   // FIND-FOUND: the places past the Bay found, and when that moves"
 ],
 [
  "src/ui/heldMap.js",
  [
   "    if (this._panelState) this._rememberPanel();\n    this.teleportationTravel = false;"
  ],
  "    if (this._panelState) this._rememberPanel();\n    for (const [id, sheet] of this._sheets ?? []) {\n      const view = this._slot?.live === id ? this._view : this._slot?.viewOf?.(id);\n      if (sheet?.keepView && view) sheet.keepView(view, this._paper);\n    }\n    this.teleportationTravel = false;"
 ],
 [
  "src/ui/heldMap.js",
  [
   "      const home = this._sheet?.homeView?.(limits) ?? { ox: 0, oy: 0, scale: scaleMinOf(limits) };\n      this._view = clampView(home, limits);\n      this._goal = { ...this._view };"
  ],
  "      const home = this._sheet?.homeView?.(limits) ?? { ox: 0, oy: 0, scale: scaleMinOf(limits) };\n      this._view = clampView(this._sheet?.keptView?.(limits) ?? home, limits);\n      this._goal = { ...this._view };"
 ],
 [
  "src/ui/heldMap.js",
  [
   "    const gen = ink ? discoveryGeneration() : 0;   // FIND-FOUND: a place found while the sheet stands is in the box at once\n    if (this._searchIndex && this._searchIndex.ink === ink && this._searchIndex.gen === gen) return this._searchIndex;\n    // AUDIT FIND-FOUND F2: the Bay's and the listed rows kept by the ink alone - a find reads the found rows again, not MAPS.BSA"
  ],
  "    const gen = ink ? discoveryGeneration() : 0;   // FIND-FOUND: a place found while the sheet stands is in the box at once\n    const questRows = ink ? tamrielQuestRows(this.deps.questSites?.() ?? []) : [];\n    const questKey = questRows.map((row) => `${row.name}@${row.x},${row.y}`).join(';');\n    if (this._searchIndex && this._searchIndex.ink === ink && this._searchIndex.gen === gen && this._searchIndex.questKey === questKey) return this._searchIndex;\n    // AUDIT FIND-FOUND F2: the Bay's and the listed rows kept by the ink alone - a find reads the found rows again, not MAPS.BSA"
 ],
 [
  "src/ui/heldMap.js",
  [
   "    }\n    const distance = getDaggerfallDistance();"
  ],
  "    }\n    for (const row of questRows) {\n      const list = byName.get(row.name) ?? [];\n      if (list.some((entry) => entry.pastBay && entry.pos?.x === row.x && entry.pos?.y === row.y)) continue;\n      byName.set(row.name, [...list, { name: row.name, regionName: row.regionName, pastBay: true, port: row.port, pos: { x: row.x, y: row.y } }]);\n    }\n    const distance = getDaggerfallDistance();"
 ],
 [
  "src/ui/heldMap.js",
  [
   "    distance.setDictionary([...byName.keys()]);\n    this._searchIndex = { byName, distance, ink, gen };\n    return this._searchIndex;"
  ],
  "    distance.setDictionary([...byName.keys()]);\n    this._searchIndex = { byName, distance, ink, gen, questKey };\n    return this._searchIndex;"
 ],
 [
  "src/ui/iliacTableHud.js",
  [
   "import { playGambitWord } from './gambitTableWords.js'; // KG3: the third game's press, in the player's language\n"
  ],
  "import { playGambitWord } from './gambitTableWords.js'; // KG3: the third game's press, in the player's language\nimport { swallowPresses } from './ownPresses.js';\n"
 ],
 [
  "src/ui/iliacTableHud.js",
  [
   "\n/** A press on the panel is the panel's - never a swing or a look (the Hold'em panel's own law). */\nconst swallowPresses = (node) => {\n  const swallow = (e) => e.stopPropagation();\n  for (const t of ['pointerdown', 'mousedown', 'click', 'touchstart', 'wheel', 'contextmenu'])\n    node.addEventListener(t, swallow);\n};\n\n/**"
  ],
  "\n/**"
 ],
 [
  "src/ui/pixelDial.js",
  [
   "import { eventMeans } from './input.js';\nimport { addDialExtras } from '../combat/bunnyfall/dialExtras.js';   // KIT117   // KB1: the key that opened it is the registry's QuickDial"
  ],
  "import { eventMeans } from './input.js';\nimport { swallowPresses } from './ownPresses.js';\nimport { addDialExtras } from '../combat/bunnyfall/dialExtras.js';   // KIT117   // KB1: the key that opened it is the registry's QuickDial"
 ],
 [
  "src/ui/pixelDial.js",
  [
   "  const root = el('div', 'px-dial');\n  const rose = el('div', 'px-rose');"
  ],
  "  const root = el('div', 'px-dial');\n  swallowPresses(root);   // the dial never pauses its host, so a press let through would activate, cast or swing\n  const rose = el('div', 'px-rose');"
 ],
 [
  "src/ui/tamrielInk.js",
  [
   "\nexport { ROAD_TILE };   // TESA13: the tile the layer is walked in - TESA15: world/arenaRoads.js's, which stamps it"
  ],
  "\n/** The find box's quest places past the Bay. A quest's remote site there may be a countryside place or lair the player\n *  has never found; the quest's own site carries its pixel so the journal name can be looked up.\n *  @param {Iterable<{ locationName?: string, regionName?: string, worldPixel?: { x: number, y: number } }>} sites */\nexport function tamrielQuestRows(sites) {\n  const out = [], seen = new Set();\n  for (const site of sites ?? []) {\n    const pixel = site?.worldPixel, name = site?.locationName;\n    if (!name || !pixel || !Number.isInteger(pixel.x) || !Number.isInteger(pixel.y) || inBay(pixel.x, pixel.y)) continue;\n    const key = `${name}\\n${pixel.x},${pixel.y}`;\n    if (seen.has(key)) continue;\n    seen.add(key);\n    out.push({ name, regionName: site.regionName ?? '', x: pixel.x, y: pixel.y, port: false });\n  }\n  return out;\n}\n\nexport { ROAD_TILE };   // TESA13: the tile the layer is walked in - TESA15: world/arenaRoads.js's, which stamps it"
 ],
 [
  "src/ui/travel/travelViewHud.js",
  [
   "  };\n  presses.append(press(yes, true, true), press(no, false, false));\n  box.append(words, presses);"
  ],
  "  };\n  presses.append(press(yes, true, true));\n  if (no) presses.append(press(no, false, false));\n  box.append(words, presses);"
 ],
 [
  "src/world/gate/gateBoss.js",
  [
   "\n/** The charge's run on the walk's frames, frames a second (the walk's own is MOVE_ANIM_SPEED). */"
  ],
  "\n/**\n * The point of a body's axis, from its feet to its crown, that a look passes nearest: where the player aims at it.\n * @param {number[]} eye the eye, in the dungeon's frame\n * @param {number[]} look the look's direction (any length)\n * @param {{feet: number[], height: number}} body\n * @returns {number[]|null} the axis point, or null when it is not in front of the eye\n */\nexport function bodyAimPoint(eye, look, body) {\n  const { feet, height } = body;\n  const lookLength = Math.hypot(look[0], look[1], look[2]) || 1;\n  const lx = look[0] / lookLength,\n    ly = look[1] / lookLength,\n    lz = look[2] / lookLength;\n  const eyeHeight = eye[1] - feet[1];\n  const along = lx * (eye[0] - feet[0]) + ly * eyeHeight + lz * (eye[2] - feet[2]);\n  const level = 1 - ly * ly;\n  const unclamped = level > 1e-6 ? (eyeHeight - ly * along) / level : ly > 0 ? height : 0;\n  const point = [feet[0], feet[1] + Math.min(Math.max(unclamped, 0), height), feet[2]];\n  const ahead = lx * (point[0] - eye[0]) + ly * (point[1] - eye[1]) + lz * (point[2] - eye[2]);\n  return ahead > 0 ? point : null;\n}\n\n/**\n * Whether a swing sees a body the relay runs: surface point first, then aimed axis point if up close or inside.\n * @param {number[]} eye @param {number[]|null} look @param {{feet: number[], height: number, radius: number}} body\n * @param {(point: number[]) => boolean} inView @param {(from: number[], dir: number[], length: number) => number} raycast\n * @returns {{dist: number, inView: boolean, losClear: boolean}}\n */\nexport function bodySight(eye, look, body, inView, raycast) {\n  const { point, dist } = bossReach(eye, body);\n  const clearTo = (target) => {\n    const vx = target[0] - eye[0],\n      vy = target[1] - eye[1],\n      vz = target[2] - eye[2];\n    const length = Math.hypot(vx, vy, vz),\n      unit = length || 1;\n    const wall = raycast(eye, [vx / unit, vy / unit, vz / unit], length);\n    return !Number.isFinite(wall) || wall >= length - 1e-3;\n  };\n  if (inView(point)) return { dist, inView: true, losClear: clearTo(point) };\n  const aim = look ? bodyAimPoint(eye, look, body) : null;\n  if (aim && inView(aim)) return { dist, inView: true, losClear: clearTo(aim) };\n  return { dist, inView: false, losClear: clearTo(point) };\n}\n\n/** The charge's run on the walk's frames, frames a second (the walk's own is MOVE_ANIM_SPEED). */"
 ],
 [
  "src/world/interior/interiorShared.js",
  [
   "import { createInteriorRoomLoot } from './interiorRoomLoot.js'; // OUTDOOR-LOOT: the cupboards' room law\n"
  ],
  "import { createInteriorRoomLoot } from './interiorRoomLoot.js'; // OUTDOOR-LOOT: the cupboards' room law\nimport { LAYOUT_TAG_UNIT } from './layoutRoomKey.js';\n"
 ],
 [
  "src/world/interior/interiorShared.js",
  [
   "    });\n  return buildingKey + tag * 0x1000000;\n}"
  ],
  "    });\n  return buildingKey + tag * LAYOUT_TAG_UNIT;\n}"
 ]
];
const FRESH = [["src/player/climb/leapSteer.js","// @ts-check\n// Steering a leap under the Jump spell. The spell lets the keys set the way of any flight (AcrobatMotor.CheckAirControl),\n// but a leap off a wall turns the camera round to face the way it flew: the Back that pushed off, still held, would fly\n// the body straight back into the wall. So a leap keeps its launch until the player asks for another way, and is the\n// spell's ordinary jump from there. Without the spell a leap is never steered.\n\n/** Seconds the camera takes to come round to a leap's way (climbFeel.js pays the turn out over it). */\nexport const LEAP_TURN_S = 0.3;\n\n/**\n * A leap's flight: `dir` is its level unit way, `seconds` its time under the spell so far, and `held` the movement keys\n * held since the launch, each -1, 0 or 1 (absent until the first step under the spell reads them).\n * @typedef {{ dir: number[], seconds?: number, held?: { forward: number, strafe: number } }} LeapFlight\n */\n\n/** Forward held since the launch steers once the look is this far off the leap's way: 15 degrees, past a hand's wander. */\nexport const LEAP_STEER_LOOK_DOT = Math.cos((15 * Math.PI) / 180);\n\n/** An axis counts as pressed past this throw: a stick pulled straight back always wanders a little sideways. */\nexport const LEAP_PRESS_THROW = 0.35;\n\n/** An axis as a key: -1, 0 or 1. */\nconst pressOf = (/** @type {number} */ axis) => (Math.abs(axis) < LEAP_PRESS_THROW ? 0 : Math.sign(axis));\n\n/**\n * The leap after one step under the Jump spell, or null once the player steers it. A key pressed since the launch steers\n * at once. Of the keys held since, only Forward does: once the camera has come round and the look leaves the leap's way.\n * @param {LeapFlight} flight\n * @param {{ forward?: number, strafe?: number }} input the step's movement axes, each -1..1\n * @param {number} yaw the way the player looks (forward is [sin, 0, cos])\n * @param {number} dt the step, in seconds\n */\nexport function leapUnlessSteered(flight, input, yaw, dt) {\n  const forward = pressOf(input.forward ?? 0);\n  const strafe = pressOf(input.strafe ?? 0);\n  const held = flight.held ?? { forward, strafe };\n  const isFreshlyPressed = (forward !== 0 && forward !== held.forward) || (strafe !== 0 && strafe !== held.strafe);\n  if (isFreshlyPressed) return null;\n  const seconds = (flight.seconds ?? 0) + dt;\n  const lookDot = Math.sin(yaw) * flight.dir[0] + Math.cos(yaw) * flight.dir[2];\n  if (forward > 0 && seconds > LEAP_TURN_S && lookDot < LEAP_STEER_LOOK_DOT) return null;\n  return { ...flight, seconds, held: { forward, strafe } };\n}\n"],["src/systems/enemyExpansion/dexSouls.js","// @ts-check\n// The classic soul each of the mod's monsters binds as at the Item Maker. Soul Bound's costs and its forced\n// enchantments are a table of the 43 classic monsters (SoulBound.cs enchantmentPointsGeneratedOrUsed,\n// MobileForcedEnchantmentSets), and the mod adds none for its own. DFU's EnumerateFilledTraps counts only a soul\n// under 43, so a gem the trap filled from one of the mod's monsters could never be bound. Departure: each binds as the\n// classic monster of its kind, the nearest in level, and the item records that classic soul.\nimport { MOBILE_TYPES } from '../../characters/mobile/mobileTypes.js';\n\nconst M = MOBILE_TYPES;\n\n/** Each of the mod's monsters (256-290) by its mobile id: the classic soul it binds as. Its people (384-398) are\n *  humanoids, whom no trap takes. */\nexport const DEX_SOUL_BINDS = Object.freeze({\n  256: M.Orc, // Goblin\n  257: M.Imp, // Homunculus\n  258: M.Orc, // Lizard Man\n  259: M.OrcSergeant, // Lizard Warrior\n  260: M.GiantBat, // Bat\n  261: M.Lamia, // Medusa\n  262: M.GrizzlyBear, // Wolf\n  263: M.GrizzlyBear, // Snow Wolf\n  264: M.Daedroth, // Hell Hound\n  265: M.Gargoyle, // Grotesque\n  266: M.SkeletalWarrior, // Skeletal Soldier\n  267: M.GrizzlyBear, // Dog\n  268: M.Nymph, // Nymph\n  269: M.Centaur, // Minotaur\n  270: M.IronAtronach, // Iron Golem\n  271: M.Spider, // Blood Spider\n  272: M.Giant, // Troll\n  273: M.Wraith, // Gloom Wraith\n  274: M.Ghost, // Faded Ghost\n  275: M.Ghost, // Vengeful King Lysandus\n  276: M.FireDaedra, // Fire Daemon\n  277: M.Zombie, // Ghoul\n  278: M.GrizzlyBear, // Boar\n  279: M.Dreugh, // Land Dreugh\n  280: M.SabertoothTiger, // Mountain Lion\n  281: M.Slaughterfish, // Mudcrab\n  282: M.Giant, // Ogre\n  283: M.Nymph, // Will-o'-wisp\n  284: M.IceAtronach, // Ice Golem\n  285: M.Daedroth, // Dremora Churl\n  286: M.IronAtronach, // Stone Golem\n  287: M.Mummy, // Dire Ghoul\n  288: M.Imp, // Scamp\n  289: M.IronAtronach, // Centurion Sphere\n  290: M.IronAtronach, // Steam Centurion\n});\n"],["src/systems/quest/rivalSteps.js","// @ts-check\n// THE RIVAL STEPS. Prince Helseth's Blackmail (S0000002) sends a letter to Lord Castellian, and Princess Elysana's Robe\n// (S0000006) kills him. DFU's backbone (S0000999 `_S.38_`, `_S.39_`) lets the two run together, so the robe can leave\n// Blackmail waiting on a dead man. Here the backbone offers one rival at a time: a rival's `start quest` waits, unspent,\n// while the other runs (actions.js StartQuest asks `startHeld`), holding the `unset` after it so the royal's click is\n// kept, and the royal says why. A Blackmail the robe has overtaken (an older save) ends at once with DFU's own\n// consolation, the courier's letter and 100 gold (its `_S.15_`), which DFU gives three to seven days after Elysana is\n// satisfied. A departure from DFU, the owner's choice.\nimport { t } from '../textManager.js';\nimport { isShelved } from './quest.js';\nimport { globalVarsTable } from './tables.js';\n\n/** Prince Helseth's Blackmail. */\nexport const BLACKMAIL = 'S0000002';\n/** Princess Elysana's Robe. */\nexport const ELYSANAS_ROBE = 'S0000006';\n/** Each rival step, and the step it waits for. */\nexport const RIVAL_OF = Object.freeze({ [BLACKMAIL]: ELYSANAS_ROBE, [ELYSANAS_ROBE]: BLACKMAIL });\n/** Blackmail's consolation task: the courier's pouch, the letter, 100 gold and the quest's end. */\nexport const BLACKMAIL_CONSOLATION_TASK = 'S.15';\n/** The Robe's delivery task: Castellian puts on the robe and is gone. */\nexport const ROBE_DELIVERED_TASK = 'S.03';\n/** The fewest machine ticks between two of a royal's words: one click says them once. */\nexport const HELD_WORDS_GAP_TICKS = 50;\n\n/** Whether the machine holds a copy of `name` that has not ended (one set aside counts: it can be taken back). */\nfunction standing(machine, name) {\n  for (const quest of machine.quests.values()) {\n    if (quest?.questName === name && !quest.questComplete && !quest.questTombstoned) return quest;\n  }\n  return null;\n}\n\n/**\n * The rival that `questName` waits for: its name while that rival stands, or null. A step no rival holds is null.\n * @param {{ quests: Map<any, any> }} machine\n * @param {string} questName\n */\nexport function rivalStanding(machine, questName) {\n  const rival = RIVAL_OF[String(questName ?? '').toUpperCase()];\n  return rival && standing(machine, rival) ? rival : null;\n}\n\n/** The royal's words when their step waits for its rival. @param {string} questName */\nexport function heldWords(questName) {\n  return questName === BLACKMAIL\n    ? t('quest.rival.helsethWaits', \"Prince Helseth has no work for you while you serve his sister. Finish Princess Elysana's errand first.\")\n    : t('quest.rival.elysanaWaits', \"Princess Elysana has no work for you while you serve her brother. Finish Prince Helseth's errand first.\");\n}\n\n/** ElysannaSatisfied's id, or -1 where the tables are not loaded. */\nfunction elysanaSatisfiedId() {\n  try {\n    return parseInt(globalVarsTable().getValue('id', 'ElysannaSatisfied'), 10);\n  } catch {\n    return -1;\n  }\n}\n\n/** Whether the robe has done its work: a Robe whose delivery task is set, or Elysana satisfied. */\nfunction robeDelivered(machine) {\n  for (const quest of machine.quests.values()) {\n    if (quest?.questName !== ELYSANAS_ROBE) continue;\n    if (quest.tasks?.get?.(ROBE_DELIVERED_TASK)?.getTriggerValue?.()) return true;\n  }\n  const id = elysanaSatisfiedId();\n  return id >= 0 && machine.globalVars?.get?.(id) === true;\n}\n\n/**\n * Ends a Blackmail the robe has overtaken with its own consolation task. Run once a machine tick; cheap where no\n * Blackmail runs. Answers whether it started the consolation.\n * @param {{ quests: Map<any, any>, globalVars?: Map<number, boolean> }} machine\n */\nexport function settleRivalSteps(machine) {\n  const blackmail = standing(machine, BLACKMAIL);\n  if (!blackmail || isShelved(blackmail)) return false;\n  const consolation = blackmail.tasks?.get?.(BLACKMAIL_CONSOLATION_TASK);\n  if (!consolation || consolation.getTriggerValue()) return false;\n  if (!robeDelivered(machine)) return false;\n  consolation.start();\n  return true;\n}\n"],["src/systems/quest/storyRepair.js","// @ts-check\n// A save that a main-quest fault left doubled or stalled is mended as it loads: one backbone, one curse and one opener;\n// one copy of each running story step; and a court step that never began is asked again on the royal's next click:\n// its start made unspent, and the royal's click that the backbone's `unset` dropped taken back. An extra copy is dropped\n// quietly - its journal files nothing and its home is told nothing - because the player never chose it. Not a DFU\n// member: DFU's saves never hold these.\nimport { SPINE, SPINE_CURSE } from './mainSpine.js';\nimport { SINGLE_QUESTS, isMainStoryQuest } from './machine.js';\nimport { isStartQuestName } from '../starts/starts.js';\n\n/** The court steps the backbone starts: S0000001 to S0000007 (its `start quest 1 1` to `start quest 7 7`). */\nexport const COURT_STEP_LAST_INDEX = 7;\n/** How far apart, in seconds of the quest clock, a curse and the start handed beside it began: the same moment. */\nconst BORN_TOGETHER_SECONDS = 1;\n\nconst upper = (name) => String(name ?? '').toUpperCase();\nconst byOldest = (first, second) => first.uid - second.uid;\n\n/** The copies of `name` that have not been tombstoned, oldest first. */\nfunction standingCopies(machine, name) {\n  return [...machine.quests.values()].filter((quest) => !quest.questTombstoned && upper(quest.questName) === name).sort(byOldest);\n}\n\n/** How far a copy has gone: the tasks it has set. */\nfunction tasksSet(quest) {\n  return [...quest.tasks.values()].filter((task) => task.getTriggerValue()).length;\n}\n\n/** Takes `quest` off the machine as if it had never run: no tombstone, no journal entry, no home told. */\nfunction dropCopy(machine, quest) {\n  for (const resource of quest.resources.values()) resource.dispose();\n  for (const task of quest.tasks.values()) task.disposeActions();\n  machine.siteLinks = machine.siteLinks.filter((link) => link.questUID !== quest.uid);\n  machine.quests.delete(quest.uid);\n  machine.deps.removeProgressRumors?.(quest.uid);\n}\n\n/** Marks spent on `kept` every once-only action `copy` has spent, task by task: a letter given or a step started by\n *  either copy is not given or started again by the one that stays. */\nfunction keepWhatCopySpent(kept, copy) {\n  for (const copyTask of copy.tasks.values()) {\n    const keptTask = kept.tasks.get(copyTask.symbol?.name);\n    if (!keptTask) continue;\n    copyTask.actions.forEach((copyAction, index) => {\n      const keptAction = keptTask.actions[index];\n      if (!copyAction.isComplete || copyAction.allowRearm !== false || keptAction?.isComplete) return;\n      if (keptAction?.constructor === copyAction.constructor) keptAction.setComplete();\n    });\n  }\n}\n\n/** One backbone, one curse, one opener: the oldest stays. Answers the curses dropped, for the starts born with them. */\nfunction keepOneOfEachSingle(machine, mended) {\n  const droppedCurses = [];\n  for (const name of SINGLE_QUESTS) {\n    const [kept, ...extra] = standingCopies(machine, name);\n    for (const copy of extra) {\n      if (name === SPINE) keepWhatCopySpent(kept, copy);\n      if (name === SPINE_CURSE) droppedCurses.push(copy);\n      dropCopy(machine, copy);\n      mended.singles++;\n    }\n    if (kept) machine.questsToInvoke = machine.questsToInvoke.filter((quest) => upper(quest.questName) !== name);\n  }\n  return droppedCurses;\n}\n\n/** A start quest handed out beside an extra curse to a game whose story had begun: its commission would start the\n *  opener again. One already used has ended, and is left to its tombstone. */\nfunction dropStartsBornWith(machine, droppedCurses, mended) {\n  for (const quest of [...machine.quests.values()]) {\n    if (quest.questTombstoned || !isStartQuestName(quest.questName)) continue;\n    const bornWithDroppedCurse = droppedCurses.some(\n      (curse) => Math.abs((curse.questStartTime ?? 0) - (quest.questStartTime ?? 0)) <= BORN_TOGETHER_SECONDS,\n    );\n    if (!bornWithDroppedCurse) continue;\n    dropCopy(machine, quest);\n    mended.starts++;\n  }\n}\n\n/** One copy of each running story step: the one that has gone furthest, the oldest of equals. */\nfunction keepOneOfEachStep(machine, mended) {\n  const names = new Set(\n    [...machine.quests.values()].filter((quest) => !quest.questTombstoned && isMainStoryQuest(quest.questName)).map((quest) => upper(quest.questName)),\n  );\n  for (const name of names) {\n    const copies = standingCopies(machine, name);\n    if (copies.length < 2) continue;\n    const kept = copies.reduce((best, quest) => (tasksSet(quest) > tasksSet(best) ? quest : best));\n    for (const copy of copies) {\n      if (copy === kept) continue;\n      dropCopy(machine, copy);\n      mended.steps++;\n    }\n  }\n}\n\n/** The tasks that `task`'s own `unset` lines name, as `quest` holds them: a court step's royal click and their words. */\nfunction tasksUnsetBy(quest, task) {\n  return task.actions\n    .filter((action) => action.constructor?.typeName === 'UnsetTask')\n    .flatMap((action) => action.taskSymbols)\n    .map((symbol) => quest.getTask(symbol))\n    .filter(Boolean);\n}\n\n/** Takes back a task an `unset` dropped, untriggered, so it is set again by its own condition. Answers whether it was\n *  dropped. DFU's `unset` is for ever; only a court step asked again needs its click back. */\nfunction takeBackDropped(task) {\n  if (!task.dropped) return false;\n  task.dropped = false;\n  task.clear();\n  return true;\n}\n\n/** A court step that never began, does not run or wait, and that the story did not go on past is asked again on the\n *  royal's next click: its spent start made unspent, and the royal's click the backbone's `unset` dropped taken back.\n *  The click is taken back where the start is already unspent too: an earlier repair left the click dropped. */\nfunction rearmLostCourtSteps(machine, mended) {\n  const [backbone] = standingCopies(machine, SPINE);\n  if (!backbone) return;\n  const owed = new Set(machine.startsOwed.map((start) => upper(start.name)));\n  for (const task of backbone.tasks.values()) {\n    for (const action of task.actions) {\n      if (action.constructor?.typeName !== 'StartQuest') continue;\n      const stepIndex = action.questIndex1;\n      if (!(stepIndex >= 1 && stepIndex <= COURT_STEP_LAST_INDEX)) continue;\n      const stepName = `S${String(stepIndex).padStart(7, '0')}`;\n      if (machine.storyStarted.has(stepName) || machine.storyStepStands(stepName) || owed.has(stepName)) continue;\n      if (machine.storyMovedPast(stepName) !== null) continue;\n      const wasSpent = action.isComplete;\n      action.isComplete = false;\n      const clicksTakenBack = tasksUnsetBy(backbone, task).filter(takeBackDropped).length;\n      if (wasSpent || clicksTakenBack > 0) mended.rearmed.push(stepName);\n    }\n  }\n}\n\n/**\n * Mends the loaded machine's main story in place. Answers what it mended: copies of the backbone, curse or opener\n * dropped (`singles`), start quests dropped (`starts`), duplicate story steps dropped (`steps`) and the court steps\n * asked again (`rearmed`).\n * @param {import('./machine.js').QuestMachine} machine\n * @returns {{ singles: number, starts: number, steps: number, rearmed: string[] }}\n */\nexport function repairMainStory(machine) {\n  const mended = { singles: 0, starts: 0, steps: 0, rearmed: [] };\n  const droppedCurses = keepOneOfEachSingle(machine, mended);\n  dropStartsBornWith(machine, droppedCurses, mended);\n  keepOneOfEachStep(machine, mended);\n  rearmLostCourtSteps(machine, mended);\n  return mended;\n}\n\n/** Whether a repair changed anything. @param {{ singles: number, starts: number, steps: number, rearmed: string[] }} mended */\nexport const mendedAnything = (mended) => mended.singles + mended.starts + mended.steps + mended.rearmed.length > 0;\n"],["src/systems/travel/bandTrailLost.js","// @ts-check\n// THE BANDS THAT LOST THE TRAIL. A cautious traveller who wins the avoid roll slips past a band that caught them. The band\n// stays in the world: it walks back to where its shared wander has it now, at its chase's pace, and so stands where\n// every other player sees it. It does not notice the same traveller again until they have been out of its sight.\n// TravelOptionsMod.AttemptAvoidEncounter leaves the foes it avoided standing too; only the band's walk home is ours.\n//\n// PURE: the host hands the frame's time, the journey's time scale and where a band's wander has it; nothing is drawn here.\nimport { bandChaseStep } from './travelBands.js';\n\n/**\n * @typedef {{ x: number, z: number }} NativePoint a place in native world units\n * @typedef {{ id: string }} Band a band as travelBands.js `bandOf` makes it (its id is all this module keys on)\n */\n\n/** Within this many metres of its wander's place a band walking back is on its wander again. */\nexport const BAND_REJOIN_M = 2;\n\n/**\n * The bands about the traveller that lost their trail: where each walks back from, and which may not notice the traveller\n * yet. One store a host; `prune` and `clear` follow the host's own band lives and loads.\n * @param {{ wanderPlaceOf: (band: Band) => NativePoint }} host where a band's own wander has it now\n */\nexport function createBandTrailLost({ wanderPlaceOf }) {\n  /** @type {Map<string, { band: Band, place: NativePoint }>} band id -> the band and where it walks now */\n  const walkingBack = new Map();\n  /** @type {Set<string>} band ids that may not notice the traveller till the traveller leaves their sight */\n  const waitingForSightLost = new Set();\n\n  return {\n    /**\n     * A band lost the trail at `place` (the chase's last place): it walks back from there, and waits for the traveller\n     * to leave its sight before it may notice them again.\n     * @param {Band} band\n     * @param {NativePoint} place\n     */\n    lose(band, place) {\n      walkingBack.set(band.id, { band, place: { x: place.x, z: place.z } });\n      waitingForSightLost.add(band.id);\n    },\n\n    /**\n     * Where a band walking back stands now, or null when it walks its own wander.\n     * @param {string} id\n     * @returns {NativePoint | null}\n     */\n    placeOf(id) {\n      return walkingBack.get(id)?.place ?? null;\n    },\n\n    /**\n     * One frame of the walk back: each band closes on its wander's place at the chase's pace, and is on its wander again\n     * within BAND_REJOIN_M.\n     * @param {number} dt real seconds since the last frame\n     * @param {number} scale the journey's time scale\n     */\n    step(dt, scale) {\n      for (const [id, walker] of walkingBack) {\n        const home = wanderPlaceOf(walker.band);\n        const walked = bandChaseStep({ pos: walker.place, feet: home, dt, scale, contact: BAND_REJOIN_M, gainAt: 0, now: 0, best: Infinity });\n        if (walked.what === 'contact') walkingBack.delete(id);\n        else walker.place = walked.pos;\n      }\n    },\n\n    /**\n     * Whether a band may roll to notice the traveller this frame. A band that lost the trail may not until the traveller\n     * has been farther than its sight; from then on it notices as any band does.\n     * @param {string} id\n     * @param {number} distanceMetres the traveller's distance from the band\n     * @param {number} sightMetres how far the band sees\n     */\n    mayNotice(id, distanceMetres, sightMetres) {\n      if (!waitingForSightLost.has(id)) return true;\n      if (distanceMetres > sightMetres) waitingForSightLost.delete(id);\n      return false;\n    },\n\n    /**\n     * Keep only the bands `keep` answers true for (the host's lives about the traveller).\n     * @param {(id: string) => boolean} keep\n     */\n    prune(keep) {\n      for (const id of [...walkingBack.keys()]) if (!keep(id)) walkingBack.delete(id);\n      for (const id of [...waitingForSightLost]) if (!keep(id)) waitingForSightLost.delete(id);\n    },\n\n    /** Forget every band (a load, or a run abandoned). */\n    clear() {\n      walkingBack.clear();\n      waitingForSightLost.clear();\n    },\n  };\n}\n"],["src/ui/automap/automapViewKeep.js","// Each dungeon map keeps the view it was closed on, per dungeon, in this\n// app's storage (browser or desktop). Without storage the view is not kept.\n\nimport { appStorage } from '../../systems/appStorage.js';\n\nconst VIEW_KEEP = 30;\n\nfunction readAll(store) {\n  try {\n    const all = JSON.parse(appStorage()?.getItem(store) ?? '{}');\n    return all && typeof all === 'object' && !Array.isArray(all) ? all : {};\n  } catch { return {}; }\n}\n\n/** The view `store` kept for dungeon `key`, or null. */\nexport function readKeptView(store, key) {\n  if (!key) return null;\n  const view = readAll(store)[key];\n  return view && typeof view === 'object' ? view : null;\n}\n\n/** Keep `value` as dungeon `key`'s view; the oldest past VIEW_KEEP go. */\nexport function writeKeptView(store, key, value) {\n  if (!key || !value) return;\n  try {\n    const all = readAll(store);\n    delete all[key];   // re-added last: insertion order is the age\n    all[key] = value;\n    const keys = Object.keys(all);\n    for (const oldest of keys.slice(0, Math.max(0, keys.length - VIEW_KEEP))) delete all[oldest];\n    appStorage()?.setItem(store, JSON.stringify(all));\n  } catch { /* storage full or refused: the view is not kept */ }\n}\n"],["src/ui/ownPresses.js","// @ts-check\n// A press on a panel of the page is the panel's own. Every host reads the mouse on the window: its swing, its held\n// buttons and the activation they fire. A press that bubbles out of a panel therefore also acts on the world behind it.\n\n/** The press events a panel keeps. A release is not among them: a button pressed on the world and let go over a panel\n *  must still reach the host, or the host holds that button down for good. */\nconst PRESS_EVENTS = Object.freeze(['pointerdown', 'mousedown', 'click', 'touchstart', 'wheel', 'contextmenu']);\n\n/**\n * Keeps every press on a panel from the host behind it: never a swing, a cast, a look or an activation in the world.\n * The panel's own listeners, on the node and on everything inside it, still hear them.\n * @param {EventTarget} node the panel's outermost element\n */\nexport function swallowPresses(node) {\n  for (const type of PRESS_EVENTS) node.addEventListener(type, (event) => event.stopPropagation());\n}\n"],["src/world/interior/layoutRoomKey.js","// @ts-check\n// A building's room number is its building key with the tag of the town packs that laid its town out above it\n// (interiorShared.js layoutRoomKey). The first building of a town's first block is keyed the tag's own unit, since\n// no building's key is 0 (talkTopics.js BUILDING_KEY_0), so its room number is a round multiple of the unit. A\n// reader that splits the number by division alone reads that building under the next tag's packs.\n\n/** The unit of a room number's layout tag: every building key is under it, but the first building's, which is it. */\nexport const LAYOUT_TAG_UNIT = 0x1000000;\n\n/** The bits of a building key that name its block's column and row in the town, and its record in that block. */\nconst KEY_BYTE = 0xff;\n\n/**\n * The building and the layout tag a building's room number carries, or null for a number no room has.\n * @param {number} roomNumber the number after the map id in a building's room key (`interior:m<map>.<number>`)\n * @returns {{ buildingKey: number, tag: number, x: number, y: number, record: number } | null} the building key, the\n *   tag of the packs that laid the town out, the block's column and row, and the building's record in that block\n */\nexport function layoutRoomKeyParts(roomNumber) {\n  if (!Number.isSafeInteger(roomNumber) || roomNumber < 1) return null;\n  const buildingKey = roomNumber % LAYOUT_TAG_UNIT || LAYOUT_TAG_UNIT;\n  return {\n    buildingKey,\n    tag: (roomNumber - buildingKey) / LAYOUT_TAG_UNIT,\n    x: (buildingKey >> 16) & KEY_BYTE,\n    y: (buildingKey >> 8) & KEY_BYTE,\n    record: buildingKey & KEY_BYTE,\n  };\n}\n"]];
const files = new Map();
for (const [f, was, now] of EDITS) {
  if (!files.has(f)) { if (!fs.existsSync(f)) stop(f + ' is not here. Run this inside the game folder (cd ~/daggerfall-forever), with update 8, world-events, city-events and smooth-town in.'); files.set(f, fs.readFileSync(f, 'utf8')); }
  const s = files.get(f), hit = was.find((w) => s.split(w).length === 2);
  if (s.split(now).length === 2 && (!hit || now.includes(hit))) continue;
  if (!hit && s.includes(now)) continue;
  if (!hit) stop(f + ' is not the version I expected (' + was[0].trim().slice(0, 70) + ')');
  files.set(f, s.replace(hit, () => now));
}
let n = 0;
for (const [f, s] of files) if (s !== fs.readFileSync(f, 'utf8')) { fs.writeFileSync(f, s); n++; }
for (const [f, text] of FRESH) if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== text) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); n++; }
console.log(n ? 'Done: ' + n + ' files updated. Now run: bash rebuild.sh' : 'Already up to date.');
