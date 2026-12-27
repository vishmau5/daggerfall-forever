#!/data/data/com.termux/files/usr/bin/bash
# Rebuild everything after a source change: patches, web build, APK.
# Run from the repo root:  bash rebuild.sh   (or, since update 100, just:  bash build-apk.sh)
set -euo pipefail
export NODE_OPTIONS=--max-old-space-size=2560

# Update 100: teach build-apk.sh to build everything when it is run on its own (once; it is left alone after that).
if [ -f build-apk.sh ] && ! grep -q 'BUILD-ALL (update 100)' build-apk.sh; then
  awk 'NR==1,/^set -euo pipefail/ { print; if ($0 ~ /^set -euo pipefail/) {
print ""
print "# BUILD-ALL (update 100): run on its own, build-apk.sh first does everything rebuild.sh does - the patches, the"
print "# game kit, the web build and the copy into the app - then builds the APK. rebuild.sh sets DFF_FROM_REBUILD so the"
print "# work is not done twice. To package the APK from the files already built:  bash build-apk.sh --apk-only"
print "if [ -z \"${DFF_FROM_REBUILD:-}\" ] && [ \"${1:-}\" != \"--apk-only\" ]; then"
print "  export DFF_FROM_REBUILD=1"
print "  echo \"== Building the game (patches, kit, web build) ==\""
print "  [ -f patch-coop.sh ] && bash patch-coop.sh"
print "  [ -f patch-combat.sh ] && bash patch-combat.sh"
print "  [ -f bunnyfall-kit/patch-bunnyfall.mjs ] && node bunnyfall-kit/patch-bunnyfall.mjs"
print "  npm run build"
print "  rm -rf android/app/src/main/assets/www"
print "  cp -r dist android/app/src/main/assets/www"
print "  rm -rf android/app/src/main/assets/www/private"
print "fi"
} next } { print }' build-apk.sh > build-apk.sh.new && mv build-apk.sh.new build-apk.sh
  echo "build-apk.sh now builds everything on its own (update 100)"
fi

export DFF_FROM_REBUILD=1
[ -f patch-coop.sh ] && bash patch-coop.sh
[ -f patch-combat.sh ] && bash patch-combat.sh
[ -f bunnyfall-kit/patch-bunnyfall.mjs ] && node bunnyfall-kit/patch-bunnyfall.mjs
npm run build
rm -rf android/app/src/main/assets/www
cp -r dist android/app/src/main/assets/www
rm -rf android/app/src/main/assets/www/private
bash build-apk.sh
# Update 100: a copy of the APK beside the update zips too (~/downloads), where the other commands look for it.
APK=$(ls -t build-apk/*.apk 2>/dev/null | head -1 || true)
if [ -n "$APK" ] && [ -d "$HOME/downloads" ]; then cp "$APK" "$HOME/downloads/" && echo "Also copied to ~/downloads/$(basename "$APK")"; fi
