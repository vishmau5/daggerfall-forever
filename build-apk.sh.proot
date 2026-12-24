#!/data/data/com.termux/files/usr/bin/bash
# Build the Daggerfall Forever APK inside Termux without Gradle.
# Run from the repo root (in Termux, not inside Debian):  bash build-apk.sh
#
# Native tools (aapt2, zip, zipalign) run in Termux.
# Java tools (javac, d8, apksigner, keytool) run inside proot-distro Debian,
# because Termux's own Java crashes on this phone ("ProtoLogNative").
set -euo pipefail

# BUILD-ALL (update 100): run on its own, build-apk.sh first does everything rebuild.sh does - the patches, the
# game kit, the web build and the copy into the app - then builds the APK. rebuild.sh sets DFF_FROM_REBUILD so the
# work is not done twice. To package the APK from the files already built:  bash build-apk.sh --apk-only
if [ -z "${DFF_FROM_REBUILD:-}" ] && [ "${1:-}" != "--apk-only" ]; then
  export DFF_FROM_REBUILD=1
  echo "== Building the game (patches, kit, web build) =="
  [ -f patch-coop.sh ] && bash patch-coop.sh
  [ -f patch-combat.sh ] && bash patch-combat.sh
  [ -f bunnyfall-kit/patch-bunnyfall.mjs ] && node bunnyfall-kit/patch-bunnyfall.mjs
  npm run build
  rm -rf android/app/src/main/assets/www
  cp -r dist android/app/src/main/assets/www
  rm -rf android/app/src/main/assets/www/private
fi

APP=android/app/src/main
OUT=build-apk
PKG=com.daggerfallforever.app
VERSION_NAME=0.8.5-android
VERSION_CODE=1
KEYSTORE=.dff-debug.keystore   # kept in the repo folder, reused every build

step() { echo; echo "== $* =="; }
die()  { echo "ERROR: $*"; exit 1; }

case "$PWD/" in
  "$HOME"/*) REL="${PWD#"$HOME"/}" ;;
  *) die "Run this from a folder inside your Termux home (e.g. ~/daggerfall-forever)" ;;
esac

# Run a command inside Debian, in this same folder.
# --termux-home mounts the Termux home as /root, so relative paths match.
JRUN() {
  proot-distro login debian --termux-home -- \
    bash -c 'cd "/root/$0" && exec "$@"' "$REL" "$@"
}

# ---- checks --------------------------------------------------------
for t in aapt2 zipalign zip proot-distro; do
  command -v "$t" >/dev/null || die "Missing tool: $t"
done
[ -f "$APP/assets/www/play/index.html" ] || \
  die "Game files missing: copy dist into $APP/assets/www first"

JAR=""
for p in 34 35 36 37 33; do
  for d in "$HOME/android-sdk/platforms/android-$p" "$HOME/android-sdk/platforms/android-$p.0"; do
    if [ -f "$d/android.jar" ]; then JAR="$d/android.jar"; break 2; fi
  done
done
[ -n "$JAR" ] || die "No android.jar under ~/android-sdk/platforms"

BT=""
for v in 34.0.0 36.0.0 37.0.0 35.0.0; do
  if [ -f "$HOME/android-sdk/build-tools/$v/lib/d8.jar" ] && \
     [ -f "$HOME/android-sdk/build-tools/$v/lib/apksigner.jar" ]; then
    BT="$HOME/android-sdk/build-tools/$v/lib"; break
  fi
done
[ -n "$BT" ] || die "No d8.jar + apksigner.jar under ~/android-sdk/build-tools/*/lib"

JRUN javac -version >/dev/null 2>&1 || \
  die "Java not working in Debian. Run: proot-distro login debian -- bash -c 'apt update && apt install -y default-jdk-headless'"

echo "android.jar: $JAR"
echo "build-tools: $BT"

rm -rf "$OUT"
mkdir -p "$OUT/tools" "$OUT/classes" "$OUT/dex"
# Copy the jars into the build folder so Debian sees them by relative path.
cp "$JAR" "$OUT/tools/android.jar"
cp "$BT/apksigner.jar" "$OUT/tools/"

# Collect every d8/r8 jar we can find. The build-tools 34 one (R8 8.2.2-dev)
# crashes on this app, so newer SDK versions and Termux's own d8 go first.
n=0
for j in "$HOME"/android-sdk/build-tools/37*/lib/d8.jar \
         "$HOME"/android-sdk/build-tools/36*/lib/d8.jar \
         "$HOME"/android-sdk/build-tools/35*/lib/d8.jar \
         $(grep -ao '/data/data/com.termux[^ "]*\.jar' "$(command -v d8 2>/dev/null || echo /dev/null)" 2>/dev/null) \
         $(find "$PREFIX/share" "$PREFIX/lib" -maxdepth 3 \( -name 'd8*.jar' -o -name 'r8*.jar' \) 2>/dev/null) \
         "$HOME"/android-sdk/build-tools/34*/lib/d8.jar; do
  [ -f "$j" ] || continue
  n=$((n+1)); cp "$j" "$OUT/tools/d8-$n.jar"; echo "d8 candidate $n: $j"
done
[ "$n" -gt 0 ] || die "No d8 jar found"
LIB="$OUT/tools/android.jar"

# ---- Android additions: cooler defaults + F-key bar -----------------
step "0/7 Android additions"
WWW="$APP/assets/www"
if [ -f android/web/android.js ]; then
  cp android/web/android.js "$WWW/android.js"
  if ! grep -q 'src="../android.js"' "$WWW/play/index.html"; then
    # Classic script in <head>: runs before the game's module script.
    sed -i 's|<head>|<head>\n  <script src="../android.js"></script>|' "$WWW/play/index.html"
  fi
  grep -q 'src="../android.js"' "$WWW/play/index.html" \
    && echo "android.js added to play/index.html" \
    || die "Could not add android.js to play/index.html"
else
  echo "android/web/android.js not found, skipping"
fi

# ---- manifest with package name (Gradle normally injects it) -------
step "1/7 Manifest"
sed "s|<manifest xmlns:android=\"http://schemas.android.com/apk/res/android\">|<manifest xmlns:android=\"http://schemas.android.com/apk/res/android\" package=\"$PKG\">|" \
  "$APP/AndroidManifest.xml" > "$OUT/AndroidManifest.xml"

# ---- resources (Termux) --------------------------------------------
step "2/7 Resources"
aapt2 compile --dir "$APP/res" -o "$OUT/res.zip"
aapt2 link -o "$OUT/base.apk" -I "$LIB" \
  --manifest "$OUT/AndroidManifest.xml" \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" \
  "$OUT/res.zip"

# ---- Java -> dex (Debian) ------------------------------------------
step "3/7 Compile Java"
JRUN javac --release 8 -g -nowarn -Xlint:-options -cp "$LIB" -d "$OUT/classes" \
  $(find "$APP/java" -name '*.java')

step "4/7 Dex"
CLASSES=$(find "$OUT/classes" -name '*.class')
ok=""
for i in $(seq 1 "$n"); do
  echo "Trying d8 candidate $i..."
  rm -rf "$OUT/dex"; mkdir -p "$OUT/dex"
  if JRUN java -Xmx2g -cp "$OUT/tools/d8-$i.jar" com.android.tools.r8.D8 \
       --release --min-api 24 --output "$OUT/dex" $CLASSES > "$OUT/d8-$i.log" 2>&1 \
     && [ -f "$OUT/dex/classes.dex" ]; then
    ok=1; echo "d8 candidate $i worked"; break
  fi
  echo "  failed: $(grep -m1 -E 'Error|Exception' "$OUT/d8-$i.log" | cut -c1-120)"
done
[ -n "$ok" ] || die "Every d8 failed. Logs are in $OUT/d8-*.log"
(cd "$OUT/dex" && zip -q ../base.apk classes.dex)

# ---- game files (Termux) -------------------------------------------
step "5/7 Add game files (a few minutes)"
# Already-compressed media is stored as-is to save time.
(cd "$APP" && zip -q -r -n .png:.jpg:.jpeg:.webp:.mp3:.ogg:.gz:.zip \
  "$PWD/../../../../$OUT/base.apk" assets/www)

# ---- align (Termux) + sign (Debian) --------------------------------
step "6/7 Align"
zipalign -p -f 4 "$OUT/base.apk" "$OUT/aligned.apk"
rm -f "$OUT/base.apk"

step "7/7 Sign"
if [ ! -f "$KEYSTORE" ]; then
  JRUN keytool -genkeypair -keystore "$KEYSTORE" -storepass android -keypass android \
    -alias dff -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Daggerfall Forever Debug" >/dev/null 2>&1
fi
JRUN java -jar "$OUT/tools/apksigner.jar" sign \
  --ks "$KEYSTORE" --ks-pass pass:android --key-pass pass:android \
  --ks-key-alias dff --out "$OUT/DaggerfallUltimate.apk" "$OUT/aligned.apk"
rm -f "$OUT/aligned.apk"

if [ -d "$HOME/storage/downloads" ]; then
  cp "$OUT/DaggerfallUltimate.apk" "$HOME/storage/downloads/"
  WHERE="your phone's Downloads folder"
else
  WHERE="$OUT/"
fi
echo
echo "Done: DaggerfallUltimate.apk ($(du -h "$OUT/DaggerfallUltimate.apk" | cut -f1)) is in $WHERE"
