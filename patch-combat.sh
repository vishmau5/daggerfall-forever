#!/data/data/com.termux/files/usr/bin/bash
# One-time source patch: let the Android layer see whether the weapon is drawn,
# so the Technique / Attack / Block buttons appear only then.
# Every 3D scene (world, exterior, dungeon...) hands the input system its check:
#   registerWeaponSheathedReader(<check>)
# This changes each call into
#   registerWeaponSheathedReader(globalThis.__dffSheathed = <check>)
# so the latest scene's check is also readable by android.js.
# Run from the repo root:  bash patch-combat.sh   (safe to run again)
set -euo pipefail
[ -d src ] || { echo "ERROR: run this from the repo root"; exit 1; }
FILES=$(grep -rl 'registerWeaponSheathedReader(' src --include=*.js || true)
[ -n "$FILES" ] || { echo "ERROR: registerWeaponSheathedReader not found in src"; exit 1; }
n=0
for f in $FILES; do
  calls=$(grep 'registerWeaponSheathedReader(' "$f" \
    | grep -v '__dffSheathed' \
    | grep -v 'function registerWeaponSheathedReader' \
    | grep -vc 'registerWeaponSheathedReader *=' || true)
  [ "$calls" -gt 0 ] || continue
  sed -i '/__dffSheathed/b; /function registerWeaponSheathedReader/b; /registerWeaponSheathedReader *=/b; s/registerWeaponSheathedReader(/registerWeaponSheathedReader(globalThis.__dffSheathed = /' "$f"
  echo "patched $calls call(s): $f"
  n=$((n+calls))
done
total=$(grep -rh 'registerWeaponSheathedReader(globalThis.__dffSheathed' src --include=*.js | wc -l)
echo "Scenes sharing the weapon check: $total"
[ "$total" -gt 0 ] || { echo "ERROR: nothing patched"; exit 1; }
echo "Done. Now rebuild: npm run build (or bash rebuild.sh)"
