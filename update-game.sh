#!/data/data/com.termux/files/usr/bin/bash
# Pull the newest Daggerfall Forever code from Chuz13's repo into this folder,
# then re-apply the Android port's patches and your game name, and rebuild.
# Run from the repo root:  bash update-game.sh
# Your Android files (android/, the .sh scripts, your signing key) are kept.
# A backup branch is made first, so nothing is lost if something goes wrong.
set -euo pipefail
[ -d .git ] || { echo "ERROR: run this from the repo root (the git clone)"; exit 1; }
UPSTREAM_URL=${UPSTREAM_URL:-https://github.com/Chuz13/daggerfall-forever.git}
BRANCH=${BRANCH:-main}
G() { git -c user.name="Android port" -c user.email="port@localhost" "$@"; }

step() { echo; echo "== $* =="; }

step "1/6 Get the newest code from Chuz13"
git remote get-url chuz >/dev/null 2>&1 || git remote add chuz "$UPSTREAM_URL"
git fetch chuz "$BRANCH" --tags
echo "Newest: $(git log -1 --format='%h %s' "chuz/$BRANCH")"

step "2/6 Save your current state"
# Large or private local files must never be committed.
touch .gitignore
for p in /android/app/src/main/assets/www/ /build-apk/ /coop-server/ /dist/ \
         /.dff-debug.keystore /node_modules/ '*.apk'; do
  grep -qxF "$p" .gitignore || echo "$p" >> .gitignore
done
G add -A
G commit -q -m "Android port: local state before update" || echo "(nothing new to save)"
BACKUP="backup-$(date +%Y%m%d-%H%M%S)"
git branch "$BACKUP"
echo "Backup branch: $BACKUP"

step "3/6 Merge the update"
# Where Chuz13's new code and the port's small patches touch the same lines,
# take Chuz13's version; the patches are applied again right after.
if ! G merge -X theirs --no-edit "chuz/$BRANCH"; then
  echo
  echo "The merge stopped. Your work is safe in branch $BACKUP."
  echo "To undo:  git merge --abort"
  exit 1
fi
# The merge may have replaced .gitignore; put the port's entries back.
for p in /android/app/src/main/assets/www/ /build-apk/ /coop-server/ /dist/ \
         /.dff-debug.keystore /node_modules/ '*.apk'; do
  grep -qxF "$p" .gitignore || echo "$p" >> .gitignore
done

step "4/6 Re-apply the port's patches and your game name"
[ -f patch-coop.sh ] && bash patch-coop.sh
[ -f patch-combat.sh ] && bash patch-combat.sh
[ -f bunnyfall-kit/patch-bunnyfall.mjs ] && node bunnyfall-kit/patch-bunnyfall.mjs
if [ -f .dff-brand ] && [ -f rebrand.sh ]; then
  NAME="$(cat .dff-brand)"
  # New code from Chuz13 says "Daggerfall Forever" again in some places.
  rm -f .dff-brand
  bash rebrand.sh "$NAME" || echo "(no new places needed renaming)"
  printf '%s' "$NAME" > .dff-brand
fi
G add -A
G commit -q -m "Android port: re-apply patches after update" || true

if [ "${SKIP_BUILD:-0}" = 1 ]; then echo "SKIP_BUILD=1: stopping before the build"; exit 0; fi

step "5/6 Install any new packages"
npm install
npm approve-scripts esbuild >/dev/null 2>&1 || true
npm rebuild esbuild >/dev/null 2>&1 || true

step "6/6 Build the game and the APK"
bash rebuild.sh

echo
echo "Updated to: $(git log -1 --format='%h %s' "chuz/$BRANCH")"
echo "If anything is wrong, go back with:  git reset --hard $BACKUP"
