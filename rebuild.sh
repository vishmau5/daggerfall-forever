#!/data/data/com.termux/files/usr/bin/bash
# Rebuild everything after a source change: patches, web build, APK.
# Run from the repo root:  bash rebuild.sh
set -euo pipefail
[ -f patch-coop.sh ] && bash patch-coop.sh
[ -f patch-combat.sh ] && bash patch-combat.sh
[ -f bunnyfall-kit/patch-bunnyfall.mjs ] && node bunnyfall-kit/patch-bunnyfall.mjs
npm run build
rm -rf android/app/src/main/assets/www
cp -r dist android/app/src/main/assets/www
rm -rf android/app/src/main/assets/www/private
bash build-apk.sh
