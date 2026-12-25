// Daggerfall Ultimate: Akaviri Art recharges as a shout does - one recharge for all of them, shown on the art widget.
// Brings Tai Chi, Serene Breeze and Blinding Mist with it, whether or not new-arts.mjs is in. Goes over ultimate-update-8.
//   node shout-arts.mjs          put it in (safe to run again)
//   node shout-arts.mjs --undo   take it all out, the three arts too
import fs from 'node:fs';
const stop = (m) => { console.log(`NOTHING was changed: ${m}\nSend me a screenshot of this.`); process.exit(1); };
const undo = process.argv.includes('--undo');
const ARTS = [
 [
  "src/combat/mysticArts.js",
  "import { t } from '../systems/textManager.js';\n",
  "import { t } from '../systems/textManager.js';\nimport { MYSTIC_FORMS, isMysticForm, formProfile, executeForm, staggerFoe } from './mysticForms.js';   // MYSTIC-FORMS\n"
 ],
 [
  "src/combat/mysticArts.js",
  "    get desc() { return t('mystic.acu.grapple.desc', 'Throw a grappling hook at any wall, ledge, or ground within 32m to pull yourself there.'); },\n  }),\n]);\n",
  "    get desc() { return t('mystic.acu.grapple.desc', 'Throw a grappling hook at any wall, ledge, or ground within 32m to pull yourself there.'); },\n  }),\n  ...MYSTIC_FORMS,\n]);\n"
 ],
 [
  "src/combat/mysticArts.js",
  "  const boss = isMysticBossOrSpecial(foe);\n  const magickaCost = Math.max(2, Math.round(MERIDIAN_BASE_MAGICKA * (1 - Math.min(0.45, myst * 0.003 + int * 0.0015))));",
  "  const boss = isMysticBossOrSpecial(foe);\n  if (acu.form) return formProfile(entity, acu, foe, boss);\n  const magickaCost = Math.max(2, Math.round(MERIDIAN_BASE_MAGICKA * (1 - Math.min(0.45, myst * 0.003 + int * 0.0015))));"
 ],
 [
  "src/combat/mysticArts.js",
  "}\n\n/**\n * Execute Akaviri Art on a locked foe target.",
  "}\n\n/** MYSTIC-FORMS: the foes an art that spreads may touch - the hostile ones, and the one aimed at. */\nexport const mysticCrowd = (foes, aimed = null) => (foes ?? []).filter((f) => isValidMysticFoe(f, { shared: true }) && (f === aimed || isFoeHostile(f)));\n\n/**\n * Execute Akaviri Art on a locked foe target."
 ],
 [
  "src/combat/mysticArts.js",
  "  drainFatigue = null,\n  roll = Math.random,\n}) {\n  if (!entity || !target?.foe || !isValidMysticFoe(target.foe, { shared: true })) {",
  "  drainFatigue = null,\n  roll = Math.random,\n  foes = [],\n}) {\n  if (isMysticForm(acupointId)) {   // MYSTIC-FORMS: Serene Breeze needs no one, Blinding Mist takes whoever stands in it\n    const foe = target?.foe ?? null;\n    if (!entity || (acupointId !== 'serene-breeze' && !isValidMysticFoe(foe, { shared: true }))) return { ok: false, message: t('mystic.msg.noTarget', 'No valid target in sight.') };\n    const profile = computeMeridianProfile(entity, acupointId, foe);\n    const afford = canPayMysticCost(entity, profile);\n    if (!afford.ok) return { ok: false, message: afford.reason };\n    payMysticCost(entity, profile, drainFatigue);\n    return executeForm({ entity, target, profile, door, playerFeet, boss: isMysticBossOrSpecial, foes: mysticCrowd(foes, foe) });\n  }\n  if (!entity || !target?.foe || !isValidMysticFoe(target.foe, { shared: true })) {"
 ],
 [
  "src/combat/mysticArts.js",
  "      hurt(profile.damage);\n      if (typeof foe.ai?.stagger === 'function') {\n        try { foe.ai.stagger(Math.min(0.9, profile.staggerS * 0.6)); } catch { /* ignore */ }\n      }\n      return {",
  "      hurt(profile.damage);\n      staggerFoe(foe, Math.min(0.9, profile.staggerS * 0.6));   // the game's own stagger: `ai.stagger` is no member of a foe, so none ever took\n      return {"
 ],
 [
  "src/combat/mysticArts.js",
  "    } catch { /* fallback below */ }\n    if (typeof foe.ai?.stagger === 'function') {\n      try { foe.ai.stagger(profile.staggerS); } catch { /* ignore */ }\n    }\n    hurt(profile.damage);",
  "    } catch { /* fallback below */ }\n    staggerFoe(foe, profile.staggerS);\n    hurt(profile.damage);"
 ],
 [
  "src/combat/mysticArts.js",
  "    }\n    if (typeof foe.ai?.stagger === 'function') {\n      try { foe.ai.stagger(crit ? profile.staggerS : profile.staggerS * 0.5); } catch { /* ignore */ }\n    }\n    return {",
  "    }\n    staggerFoe(foe, crit ? profile.staggerS : profile.staggerS * 0.5);\n    return {"
 ],
 [
  "src/combat/mysticArts.js",
  "      hurt(profile.damage);\n      if (typeof foe.ai?.stagger === 'function') {\n        try { foe.ai.stagger(1.1); } catch { /* ignore */ }\n      }\n      return {",
  "      hurt(profile.damage);\n      staggerFoe(foe, 1.1);\n      return {"
 ],
 [
  "src/combat/mysticArts.js",
  "    hurt(yankDmg);\n    if (typeof foe.ai?.stagger === 'function') {\n      try { foe.ai.stagger(0.65); } catch { /* ignore */ }\n    }\n    return {",
  "    hurt(yankDmg);\n    staggerFoe(foe, 0.65);\n    return {"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "  executeCelestialSeize,\n} from './mysticArts.js';\nimport {",
  "  executeCelestialSeize,\n  mysticCrowd,\n  isMysticBossOrSpecial,\n} from './mysticArts.js';\nimport { isMysticForm, stepWhirl, MIST } from './mysticForms.js';   // MYSTIC-FORMS\nimport {"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "  triggerMysticCastFx,\n  resetMysticArtsUi,",
  "  triggerMysticCastFx,\n  triggerMysticMist,\n  resetMysticArtsUi,"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "  acupointIndex: 0,\n  cooldowns: { 'meridian-touch': 0, 'celestial-seize': 0 },\n  aiming: false,",
  "  acupointIndex: 0,\n  /** An art's wait: the touches share one, the seize and each form (mysticForms.js) has its own. */\n  cooldowns: { 'meridian-touch': 0, 'celestial-seize': 0, 'tai-chi': 0, 'serene-breeze': 0, 'blinding-mist': 0 },\n  /** @type {any} Tai Chi's foe, on its way in or out */\n  whirl: null,\n  aiming: false,"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "\n/** Reset all Mystic Arts runtime state cleanly (on dispose, scene unload, or save/QuickLoad). */",
  "\n/** The wait the art in hand answers to. */\nconst waitKey = (art, acu) => (art === 'meridian-touch' && isMysticForm(acu) ? acu : art);\nconst clearWaits = () => { for (const k of Object.keys(S.cooldowns)) S.cooldowns[k] = 0; S.whirl = null; };\n\n/** Reset all Mystic Arts runtime state cleanly (on dispose, scene unload, or save/QuickLoad). */"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "export function resetMysticArtsRig() {\n  S.cooldowns['meridian-touch'] = 0;\n  S.cooldowns['celestial-seize'] = 0;\n  S.aiming = false;",
  "export function resetMysticArtsRig() {\n  clearWaits();\n  S.aiming = false;"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "    S.lastRestoreGen = gen;\n    S.cooldowns['meridian-touch'] = 0;\n    S.cooldowns['celestial-seize'] = 0;\n    if (S.aiming) {",
  "    S.lastRestoreGen = gen;\n    clearWaits();\n    if (S.aiming) {"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "  if (!paused && dt > 0) {\n    if (S.cooldowns['meridian-touch'] > 0) S.cooldowns['meridian-touch'] = Math.max(0, S.cooldowns['meridian-touch'] - dt);\n    if (S.cooldowns['celestial-seize'] > 0) S.cooldowns['celestial-seize'] = Math.max(0, S.cooldowns['celestial-seize'] - dt);\n  }",
  "  if (!paused && dt > 0) {\n    for (const k of Object.keys(S.cooldowns)) if (S.cooldowns[k] > 0) S.cooldowns[k] = Math.max(0, S.cooldowns[k] - dt);\n    if (S.whirl) {   // MYSTIC-FORMS: Tai Chi's pull and throw\n      const door = playerDoor();\n      const on = stepWhirl(S.whirl, dt, { me: door?.feet?.() ?? null, foes: mysticCrowd(collectFoes(o.torches), S.whirl.foe), boss: isMysticBossOrSpecial,\n        hurt: (f, n) => { if (door?.hurtFoe) door.hurtFoe(f, n); },\n        struck: (f, n) => showFollowUp(n, acupointById('tai-chi').name, f.entity) });\n      if (!on) S.whirl = null;\n    }\n  }"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "\n  const hardBlocked = !!(o.blocked || o.paralyzed || o.climbing);\n\n  const curAcuId = MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize';\n  const isGrappleSelected = S.activeArt === 'meridian-touch' && curAcuId === 'grapple';",
  "\n  const curAcuId = MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize';\n  const breezeHeld = S.activeArt === 'meridian-touch' && curAcuId === 'serene-breeze';   // MYSTIC-FORMS: the one art a held body can still do\n  const hardBlocked = !!(o.blocked || (o.paralyzed && !breezeHeld) || o.climbing);\n\n  const isGrappleSelected = S.activeArt === 'meridian-touch' && curAcuId === 'grapple';"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "      cooldowns: {\n        'meridian-touch': isGrappleSelected ? grappleCooldownLeft() : S.cooldowns['meridian-touch'],\n        'celestial-seize': S.cooldowns['celestial-seize'],",
  "      cooldowns: {\n        'meridian-touch': isGrappleSelected ? grappleCooldownLeft() : S.cooldowns[waitKey('meridian-touch', curAcuId)],\n        'celestial-seize': S.cooldowns['celestial-seize'],"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "\n  if (castJustPressed) {",
  "\n  /** Serene Breeze aims at no one: its card stands ahead of the player. */\n  const selfTarget = () => {\n    if (!cam?.pos) return null;\n    const yaw = Number.isFinite(cam.yaw) ? cam.yaw : 0;\n    const p = Number.isFinite(cam.pitch) ? cam.pitch : 0;\n    return { kind: 'self', name: t('mystic.target.self', 'You'), foe: null, distance: 0,\n      pos: [cam.pos[0] + Math.sin(yaw) * Math.cos(p) * 3, cam.pos[1] + Math.sin(p) * 3, cam.pos[2] + Math.cos(yaw) * Math.cos(p) * 3] };\n  };\n\n  if (castJustPressed) {"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "    const grappleMode = S.activeArt === 'meridian-touch' && activeAcuId === 'grapple';\n    const cd = grappleMode ? grappleCooldownLeft() : (S.cooldowns[S.activeArt] ?? 0);\n    if (cd > 0.05) {\n      const label = grappleMode ? acupointById('grapple').name : mysticArtById(S.activeArt).name;\n      o.say?.(t('mystic.msg.cooldown', '{art} is not ready ({s}s).', { art: label, s: Math.ceil(cd) }));",
  "    const grappleMode = S.activeArt === 'meridian-touch' && activeAcuId === 'grapple';\n    const cd = grappleMode ? grappleCooldownLeft() : (S.cooldowns[waitKey(S.activeArt, activeAcuId)] ?? 0);\n    if (cd > 0.05) {\n      const label = grappleMode || waitKey(S.activeArt, activeAcuId) !== S.activeArt ? acupointById(activeAcuId).name : mysticArtById(S.activeArt).name;\n      o.say?.(t('mystic.msg.cooldown', '{art} is not ready ({s}s).', { art: label, s: Math.ceil(cd) }));"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "      ? previewGrappleTarget()\n      : pickMysticTarget({ artId: S.activeArt, camera: cam, foes, lootPiles: piles, collider: col });",
  "      ? previewGrappleTarget()\n      : S.activeArt === 'meridian-touch' && acuId === 'serene-breeze'\n      ? selfTarget()\n      : pickMysticTarget({ artId: S.activeArt, camera: cam, foes, lootPiles: piles, collider: col });"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "    const piles = lootPool?.activePiles?.() ?? [];\n    const target = pickMysticTarget({ artId: S.activeArt, camera: cam, foes, lootPiles: piles, collider: col });\n    const door = playerDoor();",
  "    const piles = lootPool?.activePiles?.() ?? [];\n    const target = S.activeArt === 'meridian-touch' && acuId === 'serene-breeze' ? selfTarget()\n      : pickMysticTarget({ artId: S.activeArt, camera: cam, foes, lootPiles: piles, collider: col });\n    const door = playerDoor();"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "        drainFatigue: o.drainFatigue ?? null,\n      })",
  "        drainFatigue: o.drainFatigue ?? null,\n        foes,\n      })"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "      if (Number.isFinite(res.cooldown) && res.cooldown > 0) {\n        S.cooldowns[S.activeArt] = res.cooldown;\n      }",
  "      if (Number.isFinite(res.cooldown) && res.cooldown > 0) {\n        S.cooldowns[waitKey(S.activeArt, acuId)] = res.cooldown;\n      }\n      if (res.whirl) S.whirl = res.whirl;\n      if (res.outcome === 'mist') triggerMysticMist(target.feet, MIST.radius, MIST.seconds);\n      if (S.activeArt === 'meridian-touch' && acuId === 'tai-chi') {\n        audio.playOneShot(SOUND.SwingLowPitch, 0.7);\n      }"
 ],
 [
  "src/systems/features.js",
  "    get title() { return t('features.dffMysticArts.title', 'Mystic Arts (Akaviri Art & Celestial Seize)'); },\n    get note() { return t('features.dffMysticArts.note', 'Adds Akaviri Art (acupoint immobilize, stance break, and Qi seal) and Celestial Seize (telekinetic loot pull, combat disarm, and covert ranged pickpocket) with a bottom-right skill cluster, radial wheel, and 3D targeting overlay.'); },\n    get effect() { return t('features.effect.atOnce', 'Takes effect at once.'); },",
  "    get title() { return t('features.dffMysticArts.title', 'Mystic Arts (Akaviri Art & Celestial Seize)'); },\n    get note() { return t('features.dffMysticArts.note', 'Adds Akaviri Art (acupoint immobilize, stance break, and Qi seal, with Tai Chi, Serene Breeze and Blinding Mist) and Celestial Seize (telekinetic loot pull, combat disarm, and covert ranged pickpocket) with a bottom-right skill cluster, radial wheel, and 3D targeting overlay.'); },\n    get effect() { return t('features.effect.atOnce', 'Takes effect at once.'); },"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "#${WHEEL_ID} .mw-node.grapple .mw-tag { color: #9ad8f5; }\n#${WHEEL_ID} .mw-n-nw { left: 15%; top: 38%; }\n#${WHEEL_ID} .mw-n-n { left: 50%; top: 13%; }\n#${WHEEL_ID} .mw-n-ne { left: 85%; top: 38%; }\n#${WHEEL_ID} .mw-n-sw { left: 27%; top: 82%; }\n#${WHEEL_ID} .mw-n-se { left: 73%; top: 82%; }\n#${WHEEL_ID} .mw-core {",
  "#${WHEEL_ID} .mw-node.grapple .mw-tag { color: #9ad8f5; }\n#${WHEEL_ID} .mw-n-n { left: 50%; top: 9%; }\n#${WHEEL_ID} .mw-n-ne { left: 87%; top: 21%; }\n#${WHEEL_ID} .mw-n-e { left: 97%; top: 50%; }\n#${WHEEL_ID} .mw-n-se { left: 87%; top: 79%; }\n#${WHEEL_ID} .mw-n-s { left: 50%; top: 91%; }\n#${WHEEL_ID} .mw-n-sw { left: 13%; top: 79%; }\n#${WHEEL_ID} .mw-n-w { left: 3%; top: 50%; }\n#${WHEEL_ID} .mw-n-nw { left: 13%; top: 21%; }\n#${WHEEL_ID} .mw-core {"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "\n  syncSlot(_hudNodes.meridian, 'meridian-touch', cdM, 8);\n  syncSlot(_hudNodes.seize, 'celestial-seize', cdS, 6);",
  "\n  syncSlot(_hudNodes.meridian, 'meridian-touch', cdM, { 'serene-breeze': 25, 'blinding-mist': 30, 'tai-chi': 16, grapple: 6 }[acu.id] ?? 14);\n  syncSlot(_hudNodes.seize, 'celestial-seize', cdS, 6);"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "const WHEEL_ITEMS = Object.freeze([\n  { id: 'immobilize', artId: 'meridian-touch', acuId: 'immobilize', pos: 'mw-n-nw', cls: 'meridian' },\n  { id: 'vital-break', artId: 'meridian-touch', acuId: 'vital-break', pos: 'mw-n-n', cls: 'meridian' },\n  { id: 'celestial-seize', artId: 'celestial-seize', acuId: null, pos: 'mw-n-ne', cls: 'seize' },\n  { id: 'calm-seal', artId: 'meridian-touch', acuId: 'calm-seal', pos: 'mw-n-sw', cls: 'meridian' },\n  { id: 'grapple', artId: 'meridian-touch', acuId: 'grapple', pos: 'mw-n-se', cls: 'grapple' },\n]);",
  "const WHEEL_ITEMS = Object.freeze([\n  // round the wheel from the top, clockwise: the touches, the forms, the hook and the seize\n  { id: 'immobilize', artId: 'meridian-touch', acuId: 'immobilize', pos: 'mw-n-n', cls: 'meridian' },\n  { id: 'vital-break', artId: 'meridian-touch', acuId: 'vital-break', pos: 'mw-n-ne', cls: 'meridian' },\n  { id: 'calm-seal', artId: 'meridian-touch', acuId: 'calm-seal', pos: 'mw-n-e', cls: 'meridian' },\n  { id: 'tai-chi', artId: 'meridian-touch', acuId: 'tai-chi', pos: 'mw-n-se', cls: 'grapple' },\n  { id: 'serene-breeze', artId: 'meridian-touch', acuId: 'serene-breeze', pos: 'mw-n-s', cls: 'grapple' },\n  { id: 'blinding-mist', artId: 'meridian-touch', acuId: 'blinding-mist', pos: 'mw-n-sw', cls: 'grapple' },\n  { id: 'grapple', artId: 'meridian-touch', acuId: 'grapple', pos: 'mw-n-w', cls: 'seize' },\n  { id: 'celestial-seize', artId: 'celestial-seize', acuId: null, pos: 'mw-n-nw', cls: 'seize' },\n]);"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "        closeMysticWheel(false);\n      } else if (e.code === 'ArrowLeft') {\n        e.preventDefault();",
  "        closeMysticWheel(false);\n      } else if (/^Arrow(Left|Right|Up|Down)$/.test(e.code)) {   // eight arts: the arrows step round the wheel\n        e.preventDefault();"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "        e.stopPropagation();\n        _wheelSel = 'immobilize';\n        renderWheelSelection();\n      } else if (e.code === 'ArrowUp') {\n        e.preventDefault();\n        e.stopPropagation();\n        _wheelSel = 'vital-break';\n        renderWheelSelection();\n      } else if (e.code === 'ArrowDown') {\n        e.preventDefault();\n        e.stopPropagation();\n        _wheelSel = 'calm-seal';\n        renderWheelSelection();\n      } else if (e.code === 'ArrowRight') {\n        e.preventDefault();\n        e.stopPropagation();\n        _wheelSel = 'celestial-seize';\n        renderWheelSelection();",
  "        e.stopPropagation();\n        const by = e.code === 'ArrowRight' || e.code === 'ArrowDown' ? 1 : -1;\n        const i = WHEEL_ITEMS.findIndex((x) => x.id === _wheelSel);\n        _wheelSel = WHEEL_ITEMS[(Math.max(0, i) + by + WHEEL_ITEMS.length) % WHEEL_ITEMS.length].id;\n        renderWheelSelection();"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "}\n\n/**\n * Draw the WWM-style 3D-projected Acupoint / Celestial Seize targeting reticle & callout card.",
  "}\n\n// MYSTIC-FORMS: Blinding Mist's cloud - soft puffs drifting where it was thrown, one small picture drawn a dozen times\nlet _mist = null; // { startedMs, durationMs, puffs: [x, y, z, r, drift][] }\nlet _puff = null;\nexport function triggerMysticMist(at3d, radius, seconds) {\n  if (!at3d || !Number.isFinite(at3d[0]) || !(seconds > 0)) return;\n  const puffs = [];\n  for (let i = 0; i < 14; i++) {\n    const a = i * 2.399, r = radius * 0.85 * Math.sqrt((i + 0.5) / 14);   // evenly over the disc\n    puffs.push([at3d[0] + Math.cos(a) * r, at3d[1] + 0.5 + (i % 4) * 0.42, at3d[2] + Math.sin(a) * r, 1.3 + (i % 3) * 0.35, i * 1.7]);\n  }\n  _mist = { startedMs: performance.now(), durationMs: seconds * 1000, puffs };\n}\nfunction puffPicture() {\n  if (_puff) return _puff;\n  const c = globalThis.document?.createElement('canvas');\n  const g = c?.getContext?.('2d');\n  if (!g) return null;\n  c.width = c.height = 64;\n  const s = g.createRadialGradient(32, 32, 2, 32, 32, 32);\n  s.addColorStop(0, 'rgba(196, 214, 196, 0.85)');\n  s.addColorStop(0.55, 'rgba(160, 186, 164, 0.4)');\n  s.addColorStop(1, 'rgba(140, 170, 150, 0)');\n  g.fillStyle = s;\n  g.fillRect(0, 0, 64, 64);\n  return (_puff = c);\n}\nfunction drawMist(g, renderer, W, H, now) {\n  const age = now - _mist.startedMs, pic = puffPicture();\n  if (!pic) return;\n  const k = Math.min(1, age / 350) * Math.min(1, (_mist.durationMs - age) / 1200);\n  const far = renderer?._proj?.[5] ?? 1.5;\n  g.save();\n  for (const [x, y, z, r, d] of _mist.puffs) {\n    const sway = age * 0.0006 + d;\n    const p = projectPoint(renderer, W, H, [x + Math.sin(sway) * 0.35, y, z + Math.cos(sway * 0.8) * 0.35]);\n    if (!p) continue;\n    const px = Math.min(H * 1.2, (r * (0.75 + 0.25 * Math.min(1, age / 900)) * far * H * 0.5) / p[2]);\n    g.globalAlpha = 0.42 * k * Math.min(1, p[2] / 1.5);   // thinner on the eye: the player sees out of it\n    g.drawImage(pic, p[0] - px, p[1] - px, px * 2, px * 2);\n  }\n  g.restore();\n}\n\n/**\n * Draw the WWM-style 3D-projected Acupoint / Celestial Seize targeting reticle & callout card."
 ],
 [
  "src/ui/mysticArtsUi.js",
  "\n  if (!canvas || (!aiming && !fxActive)) {\n    hideMysticOverlay();",
  "\n  if (_mist && now - _mist.startedMs >= _mist.durationMs) _mist = null;\n  if (!canvas || (!aiming && !fxActive && !_mist)) {\n    hideMysticOverlay();"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "\n  // 1. Cast-release Qi burst / tether flash",
  "\n  if (_mist) drawMist(g, renderer, W, H, now);\n\n  // 1. Cast-release Qi burst / tether flash"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "      g.fill();\n    } else if (!isSeize && !isGrapple && target.feet) {\n      // MERIDIAN TOUCH: Project 3 anatomical acupoint nodes & connecting meridian lines onto the foe!",
  "      g.fill();\n    } else if (!isSeize && !isGrapple && target.feet && !profile?.acupoint?.form) {\n      // MERIDIAN TOUCH: Project 3 anatomical acupoint nodes & connecting meridian lines onto the foe!"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "        const acu = MERIDIAN_ACUPOINTS[i];\n        if (acu.id === 'grapple') continue;\n        const worldPt = [",
  "        const acu = MERIDIAN_ACUPOINTS[i];\n        if (acu.id === 'grapple' || acu.form) continue;\n        const worldPt = ["
 ],
 [
  "src/ui/mysticArtsUi.js",
  "      if (onPhone()) { bx = center2d[0] - cardW * 0.5; by = center2d[1] + 34 * dpr; }   // under the target: the Mystic button stands beside it\n      by = Math.max(20 * dpr, Math.min(H - cardH - 80 * dpr, by));",
  "      if (onPhone()) { bx = center2d[0] - cardW * 0.5; by = center2d[1] + 34 * dpr; }   // under the target: the Mystic button stands beside it\n      if (onPhone()) by = center2d[1] - cardH - 38 * dpr;   // over it, clear of the hint\n      by = Math.max(20 * dpr, Math.min(H - cardH - 80 * dpr, by));"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "      g.fillStyle = '#bfb7a4';\n      g.fillText(`${target.distance.toFixed(1)}m`, bx + cardW - pad, by + 8 * dpr);\n",
  "      g.fillStyle = '#bfb7a4';\n      if (target.kind !== 'self') g.fillText(`${target.distance.toFixed(1)}m`, bx + cardW - pad, by + 8 * dpr);\n"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "      } else {\n        if (Number.isFinite(profile.successChance)) statParts.push(`${profile.successChance}%`);\n        if (profile.damage > 0) statParts.push(`${profile.damage} DMG`);\n        if (profile.weaponName) statParts.push(profile.weaponName.slice(0, 14));",
  "      } else {\n        if (Number.isFinite(profile.successChance) && !profile.acupoint?.form) statParts.push(`${profile.successChance}%`);\n        if (profile.damage > 0) statParts.push(`${profile.damage} DMG`);\n        if (profile.blindS > 0 && !profile.boss) statParts.push(t('mystic.card.blind', 'BLIND {s}s', { s: Math.round(profile.blindS) }));\n        if (profile.weaponName) statParts.push(profile.weaponName.slice(0, 14));"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "export function resetMysticArtsUi() {\n  closeMysticWheel(false);",
  "export function resetMysticArtsUi() {\n  _mist = null;\n  closeMysticWheel(false);"
 ]
];
const SHOUT = [
 [
  "src/combat/mysticArtsRig.js",
  "} from './mysticArts.js';\nimport { isMysticForm, stepWhirl, MIST } from './mysticForms.js';   // MYSTIC-FORMS\nimport {",
  "} from './mysticArts.js';\nimport { stepWhirl, MIST } from './mysticForms.js';   // MYSTIC-FORMS\nimport {"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "import { t } from '../systems/textManager.js';\nimport { castHook, pullPlan, grappleCooldownLeft, triggerMysticGrapple } from './bunnyfall/heavyGear/grapple.js';\nimport { GRAPPLE_RANGE } from './bunnyfall/heavyGear/heavyGearIds.js';",
  "import { t } from '../systems/textManager.js';\nimport { castHook, pullPlan, grappleCooldownTotal, grappleCooldownLeft, triggerMysticGrapple } from './bunnyfall/heavyGear/grapple.js';\nimport { GRAPPLE_RANGE } from './bunnyfall/heavyGear/heavyGearIds.js';"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "  acupointIndex: 0,\n  /** An art's wait: the touches share one, the seize and each form (mysticForms.js) has its own. */\n  cooldowns: { 'meridian-touch': 0, 'celestial-seize': 0, 'tai-chi': 0, 'serene-breeze': 0, 'blinding-mist': 0 },\n  /** @type {any} Tai Chi's foe, on its way in or out */",
  "  acupointIndex: 0,\n  /** SHOUT-RECHARGE: as a shout's - every Akaviri Art waits on one recharge, as long as the art last used asks; the seize has its own. */\n  cooldowns: { 'meridian-touch': 0, 'celestial-seize': 0 },\n  /** @type {any} Tai Chi's foe, on its way in or out */"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "  whirl: null,\n  aiming: false,",
  "  whirl: null,\n  /** SHOUT-RECHARGE: how long the wait running now was in whole, for the widget's fill. */\n  totals: { 'meridian-touch': 14, 'celestial-seize': 6 },\n  aiming: false,"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "\n/** The wait the art in hand answers to. */\nconst waitKey = (art, acu) => (art === 'meridian-touch' && isMysticForm(acu) ? acu : art);\nconst clearWaits = () => { for (const k of Object.keys(S.cooldowns)) S.cooldowns[k] = 0; S.whirl = null; };",
  "\nconst clearWaits = () => { for (const k of Object.keys(S.cooldowns)) S.cooldowns[k] = 0; S.whirl = null; };"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "      cooldowns: {\n        'meridian-touch': isGrappleSelected ? grappleCooldownLeft() : S.cooldowns[waitKey('meridian-touch', curAcuId)],\n        'celestial-seize': S.cooldowns['celestial-seize'],",
  "      cooldowns: {\n        'meridian-touch': isGrappleSelected ? grappleCooldownLeft() : S.cooldowns['meridian-touch'],\n        'celestial-seize': S.cooldowns['celestial-seize'],"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "      },\n      aiming: S.aiming,",
  "      },\n      totals: { 'meridian-touch': isGrappleSelected ? grappleCooldownTotal() : S.totals['meridian-touch'], 'celestial-seize': S.totals['celestial-seize'] },\n      aiming: S.aiming,"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "      onWheelClick: () => { S.pendingClickWheel = true; },\n    },",
  "      onWheelClick: () => { S.pendingClickWheel = true; },\n      onReady: () => audio.playOneShot(SOUND.MakeItem, 0.3),\n    },"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "    const grappleMode = S.activeArt === 'meridian-touch' && activeAcuId === 'grapple';\n    const cd = grappleMode ? grappleCooldownLeft() : (S.cooldowns[waitKey(S.activeArt, activeAcuId)] ?? 0);\n    if (cd > 0.05) {\n      const label = grappleMode || waitKey(S.activeArt, activeAcuId) !== S.activeArt ? acupointById(activeAcuId).name : mysticArtById(S.activeArt).name;\n      o.say?.(t('mystic.msg.cooldown', '{art} is not ready ({s}s).', { art: label, s: Math.ceil(cd) }));",
  "    const grappleMode = S.activeArt === 'meridian-touch' && activeAcuId === 'grapple';\n    const cd = grappleMode ? grappleCooldownLeft() : (S.cooldowns[S.activeArt] ?? 0);\n    if (cd > 0.05) {\n      const label = grappleMode ? acupointById(activeAcuId).name : mysticArtById(S.activeArt).name;\n      o.say?.(t('mystic.msg.cooldown', '{art} is not ready ({s}s).', { art: label, s: Math.ceil(cd) }));"
 ],
 [
  "src/combat/mysticArtsRig.js",
  "      if (Number.isFinite(res.cooldown) && res.cooldown > 0) {\n        S.cooldowns[waitKey(S.activeArt, acuId)] = res.cooldown;\n      }",
  "      if (Number.isFinite(res.cooldown) && res.cooldown > 0) {\n        S.cooldowns[S.activeArt] = res.cooldown;\n        S.totals[S.activeArt] = res.cooldown;\n      }"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "#${HUD_ID} .ma-slot.cooling .ma-cd { display: flex; }\n#${HUD_ID} .ma-key {",
  "#${HUD_ID} .ma-slot.cooling .ma-cd { display: flex; }\n/* SHOUT-RECHARGE: an art used empties its ring and the bar under the arts; both fill again, and flash when it is ready */\n#${HUD_ID} .ma-slot.cooling { opacity: 1; border-color: transparent; box-shadow: none; }\n#${HUD_ID} .ma-slot.cooling > svg { opacity: 0.4; }\n#${HUD_ID} .ma-slot.cooling .ma-cd { display: none; }\n#${HUD_ID} .ma-sweep {\n  inset: -3px;\n  background: conic-gradient(#8fd8ff var(--fill, 0deg), rgba(24, 34, 48, 0.85) 0deg);\n  -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4px));\n  mask: radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4px));\n}\n#${HUD_ID} .ma-shout {\n  position: relative;\n  align-self: stretch;\n  height: 6px;\n  margin: 1px 9px;\n  background: rgba(10, 14, 20, 0.82);\n  border: 1px solid rgba(190, 206, 220, 0.6);\n  opacity: 0;\n  transition: opacity 500ms ease;\n}\n#${HUD_ID} .ma-shout.on { opacity: 1; transition-duration: 80ms; }\n#${HUD_ID} .ma-shout > i {\n  position: absolute;\n  inset: 0 auto 0 50%;\n  width: 100%;\n  transform: translateX(-50%) scaleX(var(--k, 1));\n  transition: transform 110ms linear;\n  background: linear-gradient(180deg, #d9f3ff, #63b8ec 55%, #3a86bd);\n  box-shadow: 0 0 7px rgba(110, 200, 255, 0.55);\n}\n#${HUD_ID} .ma-shout::before, #${HUD_ID} .ma-shout::after {\n  content: '';\n  position: absolute;\n  top: 50%;\n  width: 7px;\n  height: 7px;\n  background: #cfd9e2;\n  border: 1px solid #10151c;\n}\n#${HUD_ID} .ma-shout::before { left: -5px; transform: translateY(-50%) rotate(45deg); }\n#${HUD_ID} .ma-shout::after { right: -5px; transform: translateY(-50%) rotate(45deg); }\n@keyframes ma-ready { 0% { filter: brightness(1); } 25% { filter: brightness(2.2) drop-shadow(0 0 9px #9adcff); } 100% { filter: brightness(1); } }\n#${HUD_ID} .ma-slot.ready, #${HUD_ID} .ma-shout.ready > i { animation: ma-ready 700ms ease-out; }\n@media (prefers-reduced-motion: reduce) { #${HUD_ID} .ma-slot.ready, #${HUD_ID} .ma-shout.ready > i { animation: none; } }\n#${HUD_ID}.recharging { opacity: max(var(--dff-op, 1), 0.85) !important; }\n#${HUD_ID} .ma-key {"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "\n  root.append(cluster, sub);\n  doc.body.append(root);",
  "\n  const shout = doc.createElement('div');\n  shout.className = 'ma-shout';\n  shout.append(doc.createElement('i'));\n\n  root.append(cluster, shout, sub);\n  doc.body.append(root);"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "  _hudRoot = root;\n  _hudNodes = { meridian, seize, wheelBtn, wheelKey, sub };\n  _lastHudSig = '';",
  "  _hudRoot = root;\n  _hudNodes = { shout, meridian, seize, wheelBtn, wheelKey, sub };\n  _lastHudSig = '';"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "\n  const syncSlot = (slot, id, cd, maxCd) => {",
  "\n  /** SHOUT-RECHARGE: how full a wait is, 0 just used .. 1 ready. */\n  const fullOf = (cd, total) => 1 - Math.min(1, cd / Math.max(0.1, Number(total) || cd || 1));\n  const flash = (el) => { el.classList.remove('ready'); void el.offsetWidth; el.classList.add('ready'); };\n  const syncSlot = (slot, id, cd, maxCd) => {"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "    const isAct = activeArt === id;\n    slot.btn.classList.toggle('active', isAct);",
  "    const isAct = activeArt === id;\n    const same = slot.for === undefined || slot.for === (id === 'meridian-touch' ? acu.id === 'grapple' : false);   // the hook's wait is its own: turning to it is no wait ended\n    slot.for = id === 'meridian-touch' ? acu.id === 'grapple' : false;\n    if (slot.btn.classList.contains('cooling') && !(cd > 0.05) && same) {\n      flash(slot.btn);\n      if (isAct) flash(_hudNodes.shout);\n      _hudHooks.onReady?.();\n    }\n    slot.btn.classList.toggle('active', isAct);"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "    if (cd > 0.05) {\n      const deg = Math.round(Math.min(1, cd / Math.max(1, maxCd)) * 360);\n      slot.sweep.style.setProperty('--cd-deg', `${deg}deg`);\n      slot.cd.textContent = String(Math.ceil(cd));\n    }",
  "    if (cd > 0.05) {\n      slot.sweep.style.setProperty('--fill', `${Math.round(fullOf(cd, maxCd) * 360)}deg`);\n    }"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "\n  syncSlot(_hudNodes.meridian, 'meridian-touch', cdM, { 'serene-breeze': 25, 'blinding-mist': 30, 'tai-chi': 16, grapple: 6 }[acu.id] ?? 14);\n  syncSlot(_hudNodes.seize, 'celestial-seize', cdS, 6);\n  _hudNodes.wheelKey.textContent = wheelKeyText || '•••';",
  "\n  const totM = state.totals?.['meridian-touch'] ?? 14, totS = state.totals?.['celestial-seize'] ?? 6;\n  syncSlot(_hudNodes.meridian, 'meridian-touch', cdM, totM);\n  syncSlot(_hudNodes.seize, 'celestial-seize', cdS, totS);\n  // the bar is the art in hand's\n  const cdA = activeArt === 'celestial-seize' ? cdS : cdM;\n  _hudNodes.shout.classList.toggle('on', cdA > 0.05);\n  _hudNodes.shout.firstChild.style.setProperty('--k', fullOf(cdA, activeArt === 'celestial-seize' ? totS : totM).toFixed(3));\n  _hudRoot.classList.toggle('recharging', cdA > 0.05);\n  _hudNodes.wheelKey.textContent = wheelKeyText || '•••';"
 ]
];
const FRESH = [["src/combat/mysticForms.js","// @ts-check\n// MYSTIC-FORMS (Daggerfall Ultimate): three more Akaviri Arts, after Where Winds Meet - Tai Chi (pull a foe in and throw it), Serene Breeze\n// (shake off what holds you) and Blinding Mist (a cloud no one sees you through). They need no luck: they work on any foe, and a boss takes the\n// blow alone. Each has its own wait. What a stagger, a throw and a blinding are is the game's own (ai/tactics.js, bunnyfall/kits).\nimport { t } from '../systems/textManager.js';\nimport { SKILLS, skillValue, tallySkill } from '../systems/skills.js';\nimport { liveStat, FATIGUE_MULTIPLIER } from '../systems/statMods.js';\nimport { cureAllOfKind } from '../systems/effects.js';\nimport { computeEntityMods } from '../systems/entityMods.js';\nimport { EQUIP_SLOTS, equipTableOf, unequipItem } from '../systems/equip.js';\nimport { isShieldTemplate } from '../systems/armorMaterials.js';\nimport { clearPlayerStagger } from '../systems/blowEffects.js';\nimport { forceStaggerFoe } from '../ai/tactics.js';\nimport { vanishAround } from './bunnyfall/kits/vanish.js';\nimport { throwFoe, groundDir, fx } from './bunnyfall/kits/kitCore.js';\nimport { isSparProtected } from '../systems/living/sparSurrender.js';\n\nexport const TAI_CHI = Object.freeze({ cooldown: 16, magicka: 8, fatigue: 10, pullS: 0.9, reach: 2.2, throwS: 0.25, speed: 6.35 * 3.95, crash: 3, stagger: 1.6 });\nexport const BREEZE = Object.freeze({ cooldown: 25, magicka: 10, fatigue: 0, radius: 5, stagger: 0.7 });\nexport const MIST = Object.freeze({ cooldown: 30, magicka: 12, fatigue: 6, radius: 5, seconds: 5, stagger: 0.9 });\nconst RULES = Object.freeze({ 'tai-chi': TAI_CHI, 'serene-breeze': BREEZE, 'blinding-mist': MIST });\n\n/** The arts as rows of the acupoints' list; `form` - no point on a body to press. */\nexport const MYSTIC_FORMS = Object.freeze([\n  Object.freeze({\n    id: 'tai-chi', form: true, bodyY: 0.55, offsetX: 0,\n    get name() { return t('mystic.form.taichi.name', 'Tai Chi'); },\n    get tag() { return t('mystic.form.taichi.tag', 'PULL · THROW'); },\n    get desc() { return t('mystic.form.taichi.desc', 'Draw a foe in, strip its shield, and throw it into the others.'); },\n  }),\n  Object.freeze({\n    id: 'serene-breeze', form: true, bodyY: 0.55, offsetX: 0,\n    get name() { return t('mystic.form.breeze.name', 'Serene Breeze'); },\n    get tag() { return t('mystic.form.breeze.tag', 'CLEANSE'); },\n    get desc() { return t('mystic.form.breeze.desc', 'Shake off paralysis, silence and curses, even while held.'); },\n  }),\n  Object.freeze({\n    id: 'blinding-mist', form: true, bodyY: 0.55, offsetX: 0,\n    get name() { return t('mystic.form.mist.name', 'Blinding Mist'); },\n    get tag() { return t('mystic.form.mist.tag', 'BLIND · AREA'); },\n    get desc() { return t('mystic.form.mist.desc', 'A stinging cloud: foes in it lose sight of you.'); },\n  }),\n]);\nexport const isMysticForm = (id) => Object.hasOwn(RULES, id);\n\nconst clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));\nconst read = (fn, or) => { try { const v = fn(); return Number.isFinite(v) ? v : or; } catch { return or; } };\nconst levelOf = (e) => clamp(Number(e?.level) || 1, 1, 60);\n\n/** An art's numbers, in the acupoints' own shape. @param {any} entity @param {any} acupoint its row @param {any} foe @param {boolean} boss */\nexport function formProfile(entity, acupoint, foe, boss) {\n  const rule = RULES[acupoint.id], level = levelOf(entity);\n  const str = read(() => liveStat(entity, 'strength'), 50), int = read(() => liveStat(entity, 'intelligence'), 50);\n  const myst = clamp(read(() => skillValue(entity, SKILLS.Mysticism), 0), 0, 200), h2h = clamp(read(() => skillValue(entity, SKILLS.HandToHand), 0), 0, 200);\n  const base = (1 + level * 0.4) * (0.5 + (str + int) / 200);   // the touches' own damage (mysticArts.js computeMeridianProfile)\n  const share = acupoint.id === 'tai-chi' ? 1.3 : acupoint.id === 'blinding-mist' ? 0.5 : 0;\n  const foeLevel = Number(foe?.entity?.level);\n  const gap = clamp(level - (foeLevel > 0 ? foeLevel : level), -10, 10);\n  return {\n    acupoint, boss, successChance: 100, durationRounds: 0, fatigueDrain: 0, cooldown: rule.cooldown, staggerS: rule.stagger,\n    damage: share ? Math.max(1, Math.round(base * share)) : 0,\n    blindS: acupoint.id === 'blinding-mist' ? clamp(MIST.seconds + gap * 0.2, 3, 7) : 0,\n    magickaCost: Math.max(2, Math.round(rule.magicka * (1 - Math.min(0.45, myst * 0.003 + int * 0.0015)))),\n    fatigueCost: rule.fatigue ? Math.max(2, Math.round(rule.fatigue * (1 - Math.min(0.35, h2h * 0.0025 + str * 0.001)))) : 0,\n  };\n}\n\n/** What holds or hampers a body and passes by itself - never a disease or a poison (a cure's work), nor a drained attribute (a healer's). */\nexport const HOLDS = Object.freeze(['paralyze', 'chronoStasis', 'chronoSlow', 'silenced', 'dffWeakness', 'dffMarkedForDeath', 'dffTurned', 'dffDemoralized',\n  'continuousDamage', 'continuousDamageFatigue', 'continuousDamageSpellPoints']);\n\nconst flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);\nconst arr = (p) => [p[0], p[1], p[2]];\nconst anger = (foe, entity, feet) => { if (!isSparProtected(foe)) foe.ai?.makeEnemyHostileToAttacker?.(entity, feet); };\nconst tally = (entity) => { for (const s of [SKILLS.Mysticism, SKILLS.HandToHand]) try { tallySkill(entity, s, 1); } catch { /* a bare entity */ } };\n\n/** A stagger in the game's own hand: a foe's `ai.stagger` where a host gives one, else the forced stagger every motor obeys. */\nexport function staggerFoe(foe, seconds) {\n  if (!foe?.ai || foe.puppet || !(seconds > 0)) return;\n  if (typeof foe.ai.stagger === 'function') { try { foe.ai.stagger(seconds); } catch { /* the foe's own */ } return; }\n  forceStaggerFoe(foe.ai, foe.entity, seconds);\n}\n\n/** Tai Chi's shield: off the arm and into the foe's pack, where its body keeps it. */\nfunction stripShield(ent) {\n  const s = equipTableOf(ent)?.[EQUIP_SLOTS.LeftHand];\n  if (!s || s.questItem || !isShieldTemplate(s.templateIndex)) return false;\n  try { unequipItem(ent, s); } catch { /* the slot below */ }\n  const slots = equipTableOf(ent);\n  if (slots[EQUIP_SLOTS.LeftHand] === s) slots[EQUIP_SLOTS.LeftHand] = null;\n  delete s.equipSlot;\n  try { computeEntityMods(ent); } catch { /* a bare entity */ }\n  return true;\n}\n\n/**\n * An art done. `profile` its numbers (paid for by the caller), `foes` the foes it may touch (the caller's own test), `boss(foe)` who only takes\n * the blow. Answers as the touches do; Tai Chi's `whirl` is the pull stepWhirl carries.\n */\nexport function executeForm({ entity, target, profile, foes = [], boss = () => false, door = null, playerFeet = null }) {\n  const id = profile.acupoint.id, cooldown = profile.cooldown, foe = target?.foe ?? null;\n  const me = playerFeet ?? door?.feet?.() ?? null;\n  const hurt = (f, n) => { if (!(n > 0)) return; if (door?.hurtFoe) door.hurtFoe(f, n); else f.entity.health = Math.max(0, (f.entity.health ?? 0) - n); };\n  tally(entity);\n\n  if (id === 'serene-breeze') {\n    const before = entity.activeEffects?.length ?? 0;\n    for (const k of HOLDS) cureAllOfKind(entity, k);\n    const n = before - (entity.activeEffects?.length ?? 0);\n    try { clearPlayerStagger(entity); computeEntityMods(entity); } catch { /* a bare entity */ }\n    let near = 0;\n    if (me) {\n      for (const f of foes) {\n        if (f.puppet || boss(f) || flat(f.ai.feet, me) > BREEZE.radius) continue;\n        throwFoe(f, groundDir(me, f.ai.feet), TAI_CHI.speed * 0.6);\n        staggerFoe(f, profile.staggerS);\n        if (Number.isFinite(f.entity.fatigue)) f.entity.fatigue = Math.max(0, f.entity.fatigue - (6 + levelOf(entity) * 0.6) * FATIGUE_MULTIPLIER);\n        near++;\n      }\n      fx('shock', arr(me), { r: BREEZE.radius });\n    }\n    return { ok: true, outcome: 'breeze', damage: 0, cooldown, cleansed: n, pushed: near,\n      message: n ? t('mystic.msg.breeze', 'Serene Breeze: what held you lets go.') : t('mystic.msg.breezeNone', 'Serene Breeze settles you.') };\n  }\n\n  if (id === 'blinding-mist') {\n    const at = arr(target?.feet ?? foe.ai.feet);\n    const hit = foes.filter((f) => f === foe || flat(f.ai.feet, at) <= MIST.radius);\n    let blind = 0;\n    for (const f of hit) {\n      anger(f, entity, playerFeet);\n      if (!f.puppet && !boss(f)) {\n        staggerFoe(f, profile.staggerS);\n        if (vanishAround([{ ai: f.ai }], arr(f.ai.feet), 1, profile.blindS)) blind++;\n      }\n      hurt(f, profile.damage);\n    }\n    fx('smoke', at, { r: MIST.radius * 0.6, material: 'shadow' });\n    return { ok: true, outcome: 'mist', damage: profile.damage, cooldown, blinded: blind, struck: hit.length,\n      message: blind ? t('mystic.msg.mist', 'Blinding Mist: {n} lose sight of you!', { n: blind }) : t('mystic.msg.mistBoss', 'Blinding Mist stings, but they still see you.') };\n  }\n\n  // Tai Chi\n  anger(foe, entity, playerFeet);\n  if (foe.puppet || boss(foe)) {\n    hurt(foe, profile.damage);\n    if (!foe.puppet) staggerFoe(foe, profile.staggerS * 0.4);\n    return { ok: true, outcome: 'taichi-held', damage: profile.damage, cooldown,\n      message: t('mystic.msg.taichiHeld', 'Tai Chi strikes {target} for {dmg} damage, but it stands its ground.', { target: target.name, dmg: profile.damage }) };\n  }\n  const shield = stripShield(foe.entity);\n  staggerFoe(foe, profile.staggerS);\n  return { ok: true, outcome: 'taichi', damage: 0, cooldown, whirl: { foe, damage: profile.damage, left: TAI_CHI.pullS, thrown: 0 },\n    message: shield ? t('mystic.msg.taichiShield', 'Tai Chi pulls {target} in and tears its shield away!', { target: target.name }) : t('mystic.msg.taichi', 'Tai Chi pulls {target} in!', { target: target.name }) };\n}\n\n/**\n * Tai Chi's pull and throw, a frame of it: in to arm's reach (or till the pull is spent), then away, into whoever stands where it lands.\n * Answers false once it is over. `struck(foe, damage)` says each blow.\n */\nexport function stepWhirl(w, dt, { me, foes = [], boss = () => false, hurt, struck = null }) {\n  const f = w.foe;\n  if (!me || !f?.ai?.feet || f.dead || (f.entity?.health ?? 0) <= 0) return false;\n  if (!w.thrown) {\n    w.left -= dt;\n    if (w.left > 0 && flat(f.ai.feet, me) > TAI_CHI.reach) { throwFoe(f, groundDir(f.ai.feet, me), TAI_CHI.speed); return true; }\n    w.dir = groundDir(me, f.ai.feet);\n    w.thrown = TAI_CHI.throwS;\n    staggerFoe(f, TAI_CHI.stagger);\n    const near = foes.filter((o) => o !== f && !o.dead && flat(o.ai.feet, f.ai.feet) <= TAI_CHI.crash);\n    fx('shock', arr(f.ai.feet), { r: TAI_CHI.crash });\n    f.ai.knockbackSpeed = 0;   // the pull's own speed goes\n    throwFoe(f, w.dir, TAI_CHI.speed * 1.6);\n    hurt(f, w.damage); struck?.(f, w.damage);\n    const half = Math.max(1, Math.round(w.damage * 0.5));\n    for (const o of near) {\n      if (!o.puppet && !boss(o)) { throwFoe(o, groundDir(f.ai.feet, o.ai.feet), TAI_CHI.speed * 0.6); staggerFoe(o, TAI_CHI.stagger * 0.5); }\n      hurt(o, half); struck?.(o, half);\n    }\n    return true;\n  }\n  w.thrown -= dt;\n  if (w.thrown <= 0) return false;\n  throwFoe(f, w.dir, TAI_CHI.speed * 1.6);\n  return true;\n}\n"]];
const files = new Map();
const read = (f) => {
  if (!files.has(f)) { if (!fs.existsSync(f)) stop(`${f} is not here. Run this inside the game folder: cd ~/daggerfall-forever`); files.set(f, fs.readFileSync(f, 'utf8')); }
  return files.get(f);
};
const has = (e) => read(e[0]).includes(e[2]) && (e[2].includes(e[1]) || !read(e[0]).includes(e[1]));
const swap = (list, from, to) => { for (const e of list) {
  const at = (k) => read(e[0]).split(e[k]).length - 1;
  const n = at(from);
  if (at(to) === 1 && (n !== 1 || e[to].includes(e[from]))) continue;   // done already
  if (n !== 1) stop(`${e[0]} is not the version I expected (${n} matches for: ${e[from].slice(0, 60).trim()}). Is ultimate-update-8 in?`);
  files.set(e[0], read(e[0]).replace(e[from], () => e[to]));
} };
const shout = SHOUT.every(has);
if (undo) {
  if (shout) swap([...SHOUT].reverse(), 2, 1);
  if (fs.existsSync(FRESH[0][0])) swap([...ARTS].reverse(), 2, 1);
} else if (!shout) { swap(ARTS, 1, 2); swap(SHOUT, 1, 2); }
let n = 0;
for (const [f, s] of files) if (fs.readFileSync(f, 'utf8') !== s) { fs.writeFileSync(f, s); n++; }
for (const [f, text] of FRESH) {
  if (undo) { if (fs.existsSync(f)) { fs.unlinkSync(f); n++; } } else if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== text) { fs.writeFileSync(f, text); n++; }
}
console.log(n ? `Done: ${n} files updated. Now run: bash rebuild.sh` : undo ? 'It was not in.' : 'Already up to date.');
