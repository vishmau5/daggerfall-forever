// Daggerfall Ultimate: phone screen fixes. Messages clear of the buttons, Attack draws a weapon that is put away, the grapple card out
// from under the Mystic button, no keyboard or mouse names. Run in the game folder:  node phone-fixes.mjs   (safe to run again)
import fs from 'node:fs';
const stop = (m) => { console.log(`NOTHING was changed: ${m}\nSend me a screenshot of this.`); process.exit(1); };
const files = new Map();
const EDITS = [
 [
  "android/web/android.js",
  "function drawFirst(",
  "    function swipeAttack(b, wanted, looks) {\n",
  "    // DRAW-FIRST: Attack with the weapon put away did nothing at all and said nothing. That press now draws it, through the game's own key.\n    function drawFirst(b, wanted) {\n      b.addEventListener('pointerdown', function (e) {\n        if (editing || !wanted()) return;\n        var st = null, code = keyFor('ReadyWeapon');\n        try { st = typeof globalThis.__dffBf33 === 'function' ? globalThis.__dffBf33() : null; } catch (err) { }\n        if (!code || !st || !st.sheathed || st.spell) return;   // a readied spell keeps the press: it is what casts it\n        e.preventDefault(); e.stopImmediatePropagation();\n        b.classList.add('hit');\n        setTimeout(function () { b.classList.remove('hit'); }, 150);\n        down(code); up(code);\n      }, true);\n    }\n    function swipeAttack(b, wanted, looks) {\n"
 ],
 [
  "android/web/android.js",
  "drawFirst(b, function () { return padTarget(",
  "      swipeAttack(b, function () { return padTarget(id) === 'SwingWeapon' && !(isTrig && padRtLtMode()); }, false);\n",
  "      drawFirst(b, function () { return padTarget(id) === 'SwingWeapon' && !(isTrig && padRtLtMode()); });\n      swipeAttack(b, function () { return padTarget(id) === 'SwingWeapon' && !(isTrig && padRtLtMode()); }, false);\n"
 ],
 [
  "android/web/android.js",
  "drawFirst(b, function () { return true; });",
  "      if (c.target === 'SwingWeapon' && !c.toggle) swipeAttack(",
  "      if (c.target === 'SwingWeapon' && !c.toggle) drawFirst(b, function () { return true; });\n      if (c.target === 'SwingWeapon' && !c.toggle) swipeAttack("
 ],
 [
  "android/web/android.js",
  ".notice-stack:not([data-hm-moved])",
  "    '#dff-mystic-hud{opacity:var(--dff-op,.5);",
  "    // MESSAGES CLEAR OF THE BUTTONS: the game slides them in at the right edge, which on a phone is the button cluster. They stand in\n    // the middle, over the crosshair; a place the player gave them (the game's own HUD layout) stays.\n    'html.dff-ingame:not([data-tview-block]) .notice-stack:not([data-hm-moved]){left:50%;right:auto;top:29vh;transform:translateX(-50%);align-items:center;gap:3px;max-width:min(420px,38vw);max-height:62vh}',\n    'html.dff-ingame:not([data-tview-block]) .notice-stack:not([data-hm-moved]) .notice.notice-toast{padding:3px 12px;transform:none}',\n    '#dff-mystic-hud{opacity:var(--dff-op,.5);"
 ],
 [
  "src/combat/weapon/weaponRig.js",
  "_bf33.sheathed =",
  "    _bf33.heavyOn = heavySwingsOn();\n",
  "    _bf33.sheathed = !!playerWeapon.sheathed;   // DRAW-FIRST: the phone's Attack draws a weapon put away\n    _bf33.spell = spellArmed();\n    _bf33.heavyOn = heavySwingsOn();\n"
 ],
 [
  "src/combat/weapon/weaponRig.js",
  "'phone.weapon.away'",
  "      rawToggleSheath();   // :268-269\n      return true;\n",
  "      rawToggleSheath();   // :268-269\n      if (/** @type {any} */ (globalThis).DffAndroid) say?.(playerWeapon.sheathed ? t('phone.weapon.away', 'Weapon put away.') : t('phone.weapon.ready', 'Weapon ready.'));   // bare fists hang at the screen's foot: told apart by the word\n      return true;\n"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "const onPhone =",
  "function keyLabelFor(action, fallback = '') {\n",
  "/** PHONE-HINTS: the Android app's buttons are the keys - a keyboard's or a mouse's name there says nothing. */\nconst onPhone = () => !!(/** @type {any} */ (globalThis).DffAndroid);\n\nfunction keyLabelFor(action, fallback = '') {\n  if (onPhone()) return '';\n"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "const wheelHint =",
  "// ── 1. Bottom-Right WWM",
  "const wheelHint = () => (onPhone()\n  ? t('mystic.wheel.hintTouch', 'Slide to an art and let go')\n  : t('mystic.wheel.hint', 'Arrows / Mouse: Select · Release or Click: Confirm · Esc: Cancel'));\n\n// ── 1. Bottom-Right WWM"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "  hint.textContent = wheelHint();",
  "  hint.textContent = t('mystic.wheel.hint', 'Arrows / Mouse: Select · Release or Click: Confirm · Esc: Cancel');\n",
  "  hint.textContent = wheelHint();\n"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "_wheelNodes.hint.textContent = wheelHint();",
  "    _wheelNodes.hint.textContent = t('mystic.wheel.hint', 'Arrows / Mouse: Select · Release or Click: Confirm · Esc: Cancel');\n",
  "    _wheelNodes.hint.textContent = wheelHint();\n"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "by = center2d[1] + 34 * dpr;",
  "      by = Math.max(20 * dpr, Math.min(H - cardH - 80 * dpr, by));\n",
  "      if (onPhone()) { bx = center2d[0] - cardW * 0.5; by = center2d[1] + 34 * dpr; }   // under the target: the Mystic button stands beside it\n      by = Math.max(20 * dpr, Math.min(H - cardH - 80 * dpr, by));\n"
 ],
 [
  "src/ui/mysticArtsUi.js",
  "mystic.aim.touchHint",
  "  const hintText = !isSeize\n",
  "  const hintText = onPhone()\n    ? t('mystic.aim.touchHint', '{art} · Let go to use', { art: isSeize ? art.name : `${art.name} (${acu.name})` })\n    : !isSeize\n"
 ],
 [
  "src/ui/throwOverlay.js",
  "throw.hud.touch",
  "  const hint = hasCarousel\n",
  "  const hint = /** @type {any} */ (globalThis).DffAndroid\n    ? t('throw.hud.touch', 'Let go to throw')\n    : hasCarousel\n"
 ],
 [
  "src/combat/techniques.js",
  "DffAndroid",
  "    chip.text = word || CHIP_UNBOUND;\n",
  "    chip.text = word && word.startsWith('MOUSE') && /** @type {any} */ (globalThis).DffAndroid ? 'READY' : word || CHIP_UNBOUND; // PHONE-HINTS: a phone has no MOUSE3 - the button is on the screen\n"
 ]
];
for (const [file, done, find, put] of EDITS) {
  if (!fs.existsSync(file)) stop(`${file} is not here. Run this inside the game folder: cd ~/daggerfall-forever`);
  const s = files.get(file) ?? fs.readFileSync(file, 'utf8');
  if (s.includes(done)) continue;
  const n = s.split(find).length - 1;
  if (n !== 1) stop(`${file} is not the version I expected (${n} matches for: ${find.slice(0, 60).trim()})`);
  files.set(file, s.replace(find, () => put));
}
for (const [f, s] of files) fs.writeFileSync(f, s);
console.log(files.size ? `Done: ${files.size} files updated. Now run: bash rebuild.sh` : 'Already up to date.');
