// Daggerfall Ultimate: no hit rolls. A blow that reaches lands; the old chance to hit is how hard it lands.
// Offline and in your own co-op games; public servers keep their own rules. Goes over ultimate-update-8.
//   node no-dice.mjs          put it in (safe to run again)
//   node no-dice.mjs --undo   take it out
import fs from 'node:fs';
const stop = (m) => { console.log(`NOTHING was changed: ${m}\nSend me a screenshot of this.`); process.exit(1); };
const undo = process.argv.includes('--undo');
const files = new Map();
const EDITS = [
 [
  "src/combat/formulas.js",
  "\nimport { glanceBlow as bfGlanceBlow } from './bunnyfall/glance.js';   // BF-COMBAT1: Bunnyfall's glancing blows",
  "\nimport { sureHits, sureDamage } from './sureHits.js';   // SURE-HITS\nimport { glanceBlow as bfGlanceBlow } from './bunnyfall/glance.js';   // BF-COMBAT1: Bunnyfall's glancing blows"
 ],
 [
  "src/combat/formulas.js",
  "  const hitRoll01 = rolls();\n  const hit = dice100(chance, hitRoll01);\n  if (notes && typeof notes === 'object') {",
  "  const hitRoll01 = rolls();\n  const hit = !!notes?.sure || dice100(chance, hitRoll01);   // SURE-HITS: the chance is the blow's share instead\n  if (notes?.sure) notes.share = chance / 100;\n  if (notes && typeof notes === 'object') {"
 ],
 [
  "src/combat/formulas.js",
  "      hitRoll: Math.floor(hitRoll01 * 100),\n      isHit: hit,",
  "      hitRoll: Math.floor(hitRoll01 * 100),\n      sure: !!notes.sure,\n      isHit: hit,"
 ],
 [
  "src/combat/formulas.js",
  "    ineffective: false,\n    diag: {",
  "    ineffective: false,\n    sure: sureHits(),   // SURE-HITS (sureHits.js): this blow lands without a roll\n    share: 1,           // ... for this share of its damage, the old chance to hit\n    diag: {"
 ],
 [
  "src/combat/formulas.js",
  "  let struckPart = -1;\n  const report = (damage) => {",
  "  let struckPart = -1;\n  if (notes.sure) {   // laid through the blow's share, so either core's wear, and everything after, reads what landed\n    const own = blowShare;\n    blowShare = (d) => sureDamage(own ? own(d) : d, notes.share);\n  }\n  const report = (damage) => {"
 ],
 [
  "src/combat/formulas.js",
  "      let anySpanRoll = false;\n      for (const [min, max] of spans) {",
  "      let anySpanRoll = false;\n      let whole = 0, part = 0;   // SURE-HITS: every claw lands; the reflexes' gate is in its share\n      for (const [min, max] of spans) {"
 ],
 [
  "src/combat/formulas.js",
  "        let hitDamage = 0;\n        if (dfRand() % 100 < reflexesChance && min > 0) {\n          anySpanRoll = true;",
  "        let hitDamage = 0;\n        if ((dfRand() % 100 < reflexesChance || notes.sure) && min > 0) {\n          anySpanRoll = true;"
 ],
 [
  "src/combat/formulas.js",
  "            hitDamage = min + Math.floor(rolls() * (max + 1 - min));   // Range(min, max+1)\n            if (hitDamage > 0 && onMonsterHit) onMonsterHit(attacker, target, hitDamage);\n            damage += hitDamage;",
  "            hitDamage = min + Math.floor(rolls() * (max + 1 - min));   // Range(min, max+1)\n            const k = notes.sure ? notes.share * reflexesChance / 100 : 1;\n            whole += hitDamage; part += hitDamage * k;\n            if (hitDamage > 0 && onMonsterHit && (k >= 1 || rolls() < k)) onMonsterHit(attacker, target, hitDamage);\n            damage += hitDamage;"
 ],
 [
  "src/combat/formulas.js",
  "      }\n      if (winningToHit && notes.diag) notes.diag.toHit = winningToHit;",
  "      }\n      if (notes.sure && whole > 0) notes.share = part / whole;\n      if (notes.sure && winningToHit) winningToHit.finalChance = Math.round(notes.share * 100);\n      if (winningToHit && notes.diag) notes.diag.toHit = winningToHit;"
 ],
 [
  "src/combat/formulas.js",
  "  const atkProfile = attacker?.profile ?? attacker?.entity?.profile;\n  if (atkProfile && damage > 0 && target) {\n    if (atkProfile.diseaseOnHit && rolls() < 0.25) {",
  "  const atkProfile = attacker?.profile ?? attacker?.entity?.profile;\n  if (atkProfile && damage > 0 && target && (!notes.sure || rolls() < notes.share)) {\n    if (atkProfile.diseaseOnHit && rolls() < 0.25) {"
 ],
 [
  "src/combat/formulas.js",
  "  // spell, Potent Vs' five) nor a power's per-blow charge (the strike listeners' `blow`). Every other blow is whole.\n  const whole = !(blowWeight < 1) || rolls() < blowWeight;",
  "  // spell, Potent Vs' five) nor a power's per-blow charge (the strike listeners' `blow`). Every other blow is whole.\n  if (notes.sure) blowWeight *= notes.share;   // SURE-HITS: as often as the blows used to land\n  const whole = !(blowWeight < 1) || rolls() < blowWeight;"
 ],
 [
  "src/combat/pcaao.js",
  "  const hitRoll01 = rolls();\n  const hit = dice100(finalChance, hitRoll01);\n  if (notes && typeof notes === 'object') {",
  "  const hitRoll01 = rolls();\n  const hit = !!notes?.sure || dice100(finalChance, hitRoll01); // SURE-HITS (sureHits.js): the chance is the blow's share instead\n  if (notes?.sure) notes.share = finalChance / 100;\n  if (notes && typeof notes === 'object') {"
 ],
 [
  "src/combat/pcaao.js",
  "      hitRoll: Math.floor(hitRoll01 * 100),\n      isHit: hit,",
  "      hitRoll: Math.floor(hitRoll01 * 100),\n      sure: !!notes.sure,\n      isHit: hit,"
 ],
 [
  "src/combat/pcaao.js",
  "      let anySpanRoll = false;\n      for (const [min, max] of spans) {\n        if (dfRand() % 100 < reflexesChance && min > 0) {\n          anySpanRoll = true;",
  "      let anySpanRoll = false;\n      let whole = 0,\n        part = 0; // SURE-HITS: every claw lands; the reflexes' gate is in its share\n      for (const [min, max] of spans) {\n        if ((dfRand() % 100 < reflexesChance || notes?.sure) && min > 0) {\n          anySpanRoll = true;"
 ],
 [
  "src/combat/pcaao.js",
  "            const hit = range(min, max, rolls);\n            if (hit > 0 && onMonsterHit) onMonsterHit(attacker, target, hit);\n            damage += hit;",
  "            const hit = range(min, max, rolls);\n            const k = notes?.sure ? (notes.share * reflexesChance) / 100 : 1;\n            whole += hit;\n            part += hit * k;\n            if (hit > 0 && onMonsterHit && (k >= 1 || rolls() < k)) onMonsterHit(attacker, target, hit);\n            damage += hit;"
 ],
 [
  "src/combat/pcaao.js",
  "      }\n      if (winningToHit && notes?.diag) notes.diag.toHit = winningToHit;",
  "      }\n      if (notes?.sure && whole > 0) notes.share = part / whole;\n      if (notes?.sure && winningToHit) winningToHit.finalChance = Math.round(notes.share * 100);\n      if (winningToHit && notes?.diag) notes.diag.toHit = winningToHit;"
 ],
 [
  "src/scenes/world.js",
  "import '../systems/livingWorld/villageCrowd.js';   // VILLAGE-CROWD\nimport '../combat/swingRate.js';   // SWING-RATE: the player's swings a quarter faster in a world of their own",
  "import '../systems/livingWorld/villageCrowd.js';   // VILLAGE-CROWD\nimport '../combat/sureHitsHost.js';   // SURE-HITS: no hit rolls in a world of their own\nimport '../combat/swingRate.js';   // SWING-RATE: the player's swings a quarter faster in a world of their own"
 ],
 [
  "src/systems/gameLog.js",
  "          hitRoll: toHit.hitRoll ?? 0,\n          isHit: Boolean(toHit.isHit),",
  "          hitRoll: toHit.hitRoll ?? 0,\n          sure: Boolean(toHit.sure),\n          isHit: Boolean(toHit.isHit),"
 ],
 [
  "src/ui/gameLogPane.js",
  "      const th = d.diag.toHit;\n      inlineRoll = `[d100: ${th.hitRoll}/${th.finalChance}%${(d.diag?.damage?.mitigated ?? 0) > 0 ? ` · -${d.diag.damage.mitigated}` : ''}]`;\n    }",
  "      const th = d.diag.toHit;\n      inlineRoll = `[${th.sure ? `power ${th.finalChance}` : `d100: ${th.hitRoll}/${th.finalChance}`}%${(d.diag?.damage?.mitigated ?? 0) > 0 ? ` · -${d.diag.damage.mitigated}` : ''}]`;\n    }"
 ],
 [
  "src/ui/gameLogPane.js",
  "    const row = el('div', 'glog-det-row');\n    row.append(el('span', 'glog-det-lbl', t('log.det.toHit', 'To Hit')));\n    const bar = el('div', 'glog-prob-bar');",
  "    const row = el('div', 'glog-det-row');\n    row.append(el('span', 'glog-det-lbl', th.sure ? t('log.det.power', 'Power') : t('log.det.toHit', 'To Hit')));\n    const bar = el('div', 'glog-prob-bar');"
 ],
 [
  "src/ui/gameLogPane.js",
  "    mark.style.left = `${Math.max(0, Math.min(99, th.hitRoll))}%`;\n    bar.append(fill, mark);\n    row.append(bar);",
  "    mark.style.left = `${Math.max(0, Math.min(99, th.hitRoll))}%`;\n    bar.append(fill);\n    if (!th.sure) bar.append(mark);\n    row.append(bar);"
 ],
 [
  "src/ui/gameLogPane.js",
  "    chips.append(el('span', 'glog-dchip', `${coreLabel}`));\n    chips.append(el('span', 'glog-dchip', `d100: ${th.hitRoll} / ${th.finalChance}%`));\n    const m = th.modifiers || {};",
  "    chips.append(el('span', 'glog-dchip', `${coreLabel}`));\n    chips.append(el('span', 'glog-dchip', th.sure ? `${th.finalChance}%` : `d100: ${th.hitRoll} / ${th.finalChance}%`));\n    const m = th.modifiers || {};"
 ],
 [
  "src/ui/statsCard.js",
  "import { computeCombatStats, signed } from '../combat/combatStats.js';\nimport { dollArmour, overallArmour, tenth, PART_NAMES } from './armourCard.js';",
  "import { computeCombatStats, signed } from '../combat/combatStats.js';\nimport { sureHits } from '../combat/sureHits.js';   // SURE-HITS\nimport { dollArmour, overallArmour, tenth, PART_NAMES } from './armourCard.js';"
 ],
 [
  "src/ui/statsCard.js",
  "    tile(\n      t('stats.hitChance', 'Hit chance'),\n      pct(head.hit),",
  "    tile(\n      sureHits() ? t('stats.power', 'Power') : t('stats.hitChance', 'Hit chance'),\n      pct(head.hit),"
 ],
 [
  "src/ui/statsCard.js",
  "      t('stats.hitChance.vs', 'vs {foe}', { foe: foe.label.toLowerCase() }),\n      t('stats.hitChance.tip', 'The chance a swing lands, averaged over where it hits and your chance of a critical.'),\n      3,",
  "      t('stats.hitChance.vs', 'vs {foe}', { foe: foe.label.toLowerCase() }),\n      sureHits()\n        ? t('stats.power.tip', 'Every swing that reaches lands. This is the share of its damage it deals: skill, stats and the foe\\u2019s defence.')\n        : t('stats.hitChance.tip', 'The chance a swing lands, averaged over where it hits and your chance of a critical.'),\n      3,"
 ],
 [
  "src/ui/statsCard.js",
  "  const th = el('div', 'sf-tr sf-th');\n  ['', t('stats.damage', 'Damage'), t('stats.swings.hit', 'Hit'), t('stats.perSwing', 'Per swing')].forEach((w) =>\n    th.append(el('span', null, w)),",
  "  const th = el('div', 'sf-tr sf-th');\n  ['', t('stats.damage', 'Damage'), sureHits() ? t('stats.power', 'Power') : t('stats.swings.hit', 'Hit'), t('stats.perSwing', 'Per swing')].forEach((w) =>\n    th.append(el('span', null, w)),"
 ],
 [
  "src/ui/statsCard.js",
  "    row(\n      t('stats.breakdown.total', '= Hit chance'),\n      pct(head.hit),",
  "    row(\n      sureHits() ? t('stats.breakdown.power', '= Power') : t('stats.breakdown.total', '= Hit chance'),\n      pct(head.hit),"
 ]
];
const FRESH = [["src/combat/sureHits.js","// SURE-HITS (Daggerfall Ultimate): no hit rolls. A blow that reaches lands, whoever strikes, in a world of the player's own - offline or a\n// private co-op game. The public servers keep the game's own roll: everyone there fights by one law.\n//\n// What used to decide WHETHER a blow landed - skill, Agility, Luck, dodging, armour, the swing - now decides HOW HARD: the old chance to hit is\n// the share of the damage dealt. 60% to hit for 10 was 6 a swing over a fight, and is 6 every swing now, so no fight is longer or shorter for it\n// and no skill is worth less. What a blow sets off beside its damage (a disease, a weapon's spell) keeps its old rate by the same share.\n/** @type {(() => boolean) | null} */\nlet _sure = null;\n/** The host's word whether blows land without a roll; none (the tests, the formulas alone) is the game's own law. @param {(() => boolean) | null} fn */\nexport const setSureHits = (fn) => {\n  _sure = typeof fn === 'function' ? fn : null;\n};\nexport const sureHits = () => !!_sure?.();\n\n/** A blow's damage at its share: whole points, and a blow that landed is never nothing. @param {number} d @param {number} share */\nexport const sureDamage = (d, share) => (d > 0 && share < 1 ? Math.max(1, Math.round(d * share)) : d);\n"],["src/combat/sureHitsHost.js","// SURE-HITS: whose world it is for - the player's own (sureHits.js has the law).\nimport { setSureHits } from './sureHits.js';\nimport { ownWorld } from '../systems/online/ownWorld.js';\n\nsetSureHits(ownWorld);\n"]];
for (const [file, was, now] of undo ? [...EDITS].reverse() : EDITS) {
  if (!fs.existsSync(file)) stop(`${file} is not here. Run this inside the game folder: cd ~/daggerfall-forever`);
  const s = files.get(file) ?? fs.readFileSync(file, 'utf8');
  const [from, to] = undo ? [now, was] : [was, now];
  if (s.split(now).length === 2) { if (!undo) continue; } else if (undo) continue;
  const n = s.split(from).length - 1;
  if (n !== 1) stop(`${file} is not the version I expected (${n} matches for: ${from.slice(0, 60).trim()}). Is ultimate-update-8 in?`);
  files.set(file, s.replace(from, () => to));
}
let n = files.size;
for (const [f, s] of files) fs.writeFileSync(f, s);
for (const [f, text] of FRESH) {
  if (undo) { if (fs.existsSync(f)) { fs.unlinkSync(f); n++; } } else if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== text) { fs.writeFileSync(f, text); n++; }
}
console.log(n ? `Done: ${n} files updated. Now run: bash rebuild.sh` : undo ? 'It was not in.' : 'Already up to date.');
