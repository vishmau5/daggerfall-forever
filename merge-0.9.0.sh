#!/usr/bin/env bash
# Merge Daggerfall Forever v0.9.0 (and the bug fixes Chuz13 added right after it) into Daggerfall Ultimate.
# Run in the game folder:  bash merge-0.9.0.sh
# A backup branch is made first. If anything does not fit, everything is put back as it was.
set -uo pipefail
WANT=59b26079c903994bb825bddac1b365e9d8a676fc
URL=${UPSTREAM_URL:-https://github.com/Chuz13/daggerfall-forever.git}
G() { git -c user.name="Android port" -c user.email="port@localhost" -c core.editor=true "$@"; }
die() { echo; echo "STOPPED: $*"; echo "Send me a screenshot of this."; exit 1; }
[ -d .git ] && [ -f src/main.js ] && [ -f android/web/android.js ] || die "run this inside the game folder (cd ~/daggerfall-forever)"
[ ! -e .git/MERGE_HEAD ] || die "an earlier merge is still open. Run:  git merge --abort   then try again"
grep -q 'NET_BTN' android/web/android.js || die "install coop-update9.mjs first (node coop-update9.mjs), then run this again"

echo "== 1/5 Save your game as it is now =="
touch .gitignore
for p in /android/app/src/main/assets/www/ /build-apk/ /coop-server/ /dist/ /.dff-debug.keystore /node_modules/ '*.apk'; do
  grep -qxF "$p" .gitignore || { [ -z "$(tail -c1 .gitignore)" ] || echo >> .gitignore; echo "$p" >> .gitignore; }
done
G add -A || die "could not save the current files"
G diff --cached --quiet || G commit -q -m "Daggerfall Ultimate: before v0.9.0" || die "could not save the current files"
if git merge-base --is-ancestor "$WANT" HEAD 2>/dev/null; then echo "v0.9.0 is already merged. Now run: bash rebuild.sh"; exit 0; fi
BACKUP="backup-before-0.9.0-$(date +%Y%m%d-%H%M%S)"
git branch "$BACKUP" || die "could not make the backup"
echo "Backup: $BACKUP"

echo; echo "== 2/5 Download v0.9.0 =="
git remote get-url chuz >/dev/null 2>&1 || git remote add chuz "$URL"
git fetch chuz main || die "the download failed. Check the internet and run this again"
git cat-file -e "$WANT^{commit}" 2>/dev/null || die "v0.9.0 was not in the download"
if ! git merge-base HEAD "$WANT" >/dev/null 2>&1; then
  [ -f .git/shallow ] && { echo "(getting older history too)"; git fetch --unshallow origin; git fetch --unshallow chuz main; }
  git merge-base HEAD "$WANT" >/dev/null 2>&1 || die "this folder has no history in common with v0.9.0"
fi

echo; echo "== 3/5 Merge =="
# Both games added lines at the end of the same text files: keep both.
mkdir -p .git/info; ATTR=.git/info/attributes; [ -f $ATTR ] && cp $ATTR $ATTR.dff || rm -f $ATTR.dff
printf '\nlocales/*/Port_Strings.csv merge=union\nDFF_Changes.md merge=union\n.agents/** merge=union\n' >> $ATTR
G merge --no-commit --no-ff "$WANT" > .git/dff-merge.log 2>&1
if [ -f $ATTR.dff ]; then mv $ATTR.dff $ATTR; else rm -f $ATTR; fi
undo() { git merge --abort 2>/dev/null || git reset -q --hard "$BACKUP"; echo; echo "$1"; die "nothing was changed; your game is as it was"; }
[ -e .git/MERGE_HEAD ] || { tail -5 .git/dff-merge.log; die "the merge did not start; nothing was changed"; }
if git diff --name-only --diff-filter=U | grep -qx app/package.json; then
  git checkout --ours -- app/package.json && sed -i 's/"version": "[0-9.]*"/"version": "0.9.0"/' app/package.json && git add app/package.json
fi
LEFT=$(git diff --name-only --diff-filter=U)
[ -z "$LEFT" ] || undo "These files clash:
$LEFT"

echo; echo "== 4/5 Check that nothing was lost =="
node - <<'JS' || undo "The new code and your changes did not fit."
const fs = require('fs'), has = (f, w) => { if (!fs.existsSync(f) || !fs.readFileSync(f, 'utf8').includes(w)) { console.log('missing in ' + f + ': ' + w); process.exitCode = 1; } };
has('src/systems/offlineChapters.js', 'isOfflineChaptersActive'); has('package.json', '"version": "0.9.0"');           // the new version
has('src/ui/enhanced/enhancedMenu.js', 'drawLanPane'); has('android/web/android.js', 'NET_BTN'); has('src/scenes/world.js', 'coopPlay');   // yours
has('src/systems/revenant/revenant.js', 'nemesisMayRise'); has('src/net/privateServer.js', '__dffPrivateServer');
for (const l of fs.readdirSync('locales')) { const f = 'locales/' + l + '/Port_Strings.csv'; if (fs.existsSync(f)) { has(f, 'mystic.art.meridian.name'); has(f, 'notice.board.title'); if (/^(<{7}|>{7}) /m.test(fs.readFileSync(f, 'utf8'))) { console.log('clash left in ' + f); process.exitCode = 1; } } }
JS
G add -A && G commit -q -m "Merge Daggerfall Forever v0.9.0" || undo "Could not save the merge."
echo "Merged."

if [ "${SKIP_BUILD:-0}" = 1 ]; then exit 0; fi
echo; echo "== 5/5 Build =="
npm install || die "npm install failed. The merge itself is done; run this again later:  npm install && bash rebuild.sh"
npm approve-scripts esbuild >/dev/null 2>&1 || true
npm rebuild esbuild >/dev/null 2>&1 || true
bash rebuild.sh || die "the build failed. To go back:  git reset --hard $BACKUP"
echo; echo "Done: Daggerfall Ultimate now has v0.9.0."
echo "To go back:  git reset --hard $BACKUP && bash rebuild.sh"
