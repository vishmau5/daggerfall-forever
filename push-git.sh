#!/usr/bin/env bash
# Send Daggerfall Ultimate to your own GitHub. Run in the game folder:  bash push-git.sh ["what changed"]
# Never sent: the signing key, the APK, the original game's files, music you added, the built copy of the game, installer files.
# It never overwrites newer work on GitHub (no force push).
set -uo pipefail
die() { echo; echo "STOPPED: $*"; echo "Send me a screenshot of this."; exit 1; }
WWW=android/app/src/main/assets/www
[ -d .git ] && [ -f src/main.js ] && [ -f android/web/android.js ] || die "run this inside the game folder (cd ~/daggerfall-forever)"
# the message names the updates that are in this folder and not saved yet
HAVE=
new() { [ -f "$1" ] && ! git cat-file -e "HEAD:$1" 2>/dev/null && HAVE="$HAVE, $2"; return 0; }
new src/combat/sureHits.js "no hit rolls"
new src/combat/mysticForms.js "new Akaviri arts with shout-style recharge"
new src/systems/festival/ownFestival.js "world events in single player and co-op"
new src/systems/cityEvents/cityEvents.js "Invasion and Dragon Attack"
new src/render/townSight.js "hidden town skipped, smaller textures"
[ -n "$HAVE" ] && echo "New here: ${HAVE#, }" || echo "None of the latest five files is new in this folder."
MSG=${1:-"Daggerfall Ultimate: ${HAVE:+${HAVE#, }}"}; [ -n "${1:-}${HAVE}" ] || MSG="Daggerfall Ultimate: latest changes"
[ ! -e .git/MERGE_HEAD ] || die "a merge is still open in this folder"
BR=$(git symbolic-ref --short -q HEAD) || die "the folder is not on a branch"

echo "== 1/4 GitHub sign-in =="
command -v gh >/dev/null || pkg install -y gh || die "could not install gh"
if ! gh auth status >/dev/null 2>&1; then
  echo "Choose GitHub.com, HTTPS, then 'Login with a web browser'."
  gh auth login || die "the sign-in did not finish"
fi
gh auth setup-git || die "git could not use the sign-in"
ME=$(gh api user --jq .login) && [ -n "$ME" ] || die "could not read your GitHub name (check the internet)"
REMOTE=
for r in $(git remote); do git config --get "remote.$r.url" | grep -qi "github.com[:/]$ME/" && { REMOTE=$r; break; }; done
[ -n "$REMOTE" ] || die "no repo of $ME is linked to this folder. Run: bash publish-setup.sh"
echo "Sending to: $(git config --get "remote.$REMOTE.url" | sed 's#//[^/@]*@#//#')  (branch $BR)"

echo; echo "== 2/4 Save the changes =="
touch .gitignore
for p in "/$WWW/" /build-apk/ /coop-server/ /dist/ /.dff-debug.keystore '*.keystore' '*.jks' /node_modules/ '*.apk'; do
  grep -qxF "$p" .gitignore || { [ -z "$(tail -c1 .gitignore)" ] || echo >> .gitignore; echo "$p" >> .gitignore; }
done
# what is never sent, by name
SECRET='(^|/)[^/]*\.(keystore|jks|p12|pem)$|(^|/)\.env(\.[^/]*)?$|(^|/)(arena2|ARENA2)/|\.(bsa|BSA|snd|SND)$|(^|/)DaggerfallGameFiles'
MEDIA='\.(mp3|ogg|wav|flac|m4a|mid|mp4|zip|7z|apk)$'
LOCAL='^[^/]+\.(mjs|png|jpg|jpeg|patch|diff|log|txt)$|^(merge-0\.9\.0|fix-tests|push-git|setup-termux|termux-look|termux-nice|update-game)\.sh$'
if [ -n "$(git ls-files -- "$WWW" | head -1)" ]; then
  echo "Taking the built copy of the game off the list (it stays on the phone)..."
  git rm -r -q --cached -- "$WWW" || die "could not take the built copy off the list"
fi
git add -u || die "could not save the changed files"
git ls-files -o --exclude-standard > .git/dff-new.txt
grep -vE "$SECRET|$MEDIA|$LOCAL" .git/dff-new.txt > .git/dff-add.txt
grep -E "$SECRET|$MEDIA|$LOCAL" .git/dff-new.txt | sed 's/^/  not sent: /' | head -40
[ ! -s .git/dff-add.txt ] || git --literal-pathspecs add --pathspec-from-file=.git/dff-add.txt || die "could not add the new files"
if git diff --cached --quiet; then echo "Nothing new to save."; else
  git -c user.name="$ME" -c user.email="$ME@users.noreply.github.com" commit -q -m "$MSG" || die "could not save the changes"
  echo "Saved: $(git log -1 --format='%h %s')"
fi

echo; echo "== 3/4 Check against GitHub =="
git fetch -q "$REMOTE" || die "could not reach GitHub"
UP="refs/remotes/$REMOTE/$BR"
RANGE=("$BR" --not --remotes)
if git rev-parse -q --verify "$UP" >/dev/null && ! git merge-base --is-ancestor "$UP" HEAD; then
  echo "GitHub has newer changes; joining them..."
  git -c user.name="$ME" -c user.email="$ME@users.noreply.github.com" merge --no-edit -q "$UP" || { git merge --abort; die "the changes on GitHub clash with the ones here. Nothing was sent"; }
fi
# everything about to be sent, older saves included: a file deleted later would still be public
# (what Daggerfall Forever itself has published - v0.9.1, joined in here - is public already: its sounds are not yours to hide)
PUBLIC=(); for c in f761cb7e873b1ec8890f30edb11e48449c12edfb; do git cat-file -e "$c^{commit}" 2>/dev/null && PUBLIC+=("$c"); done
git log --no-renames --diff-filter=AM --name-only --format= "${RANGE[@]}" "${PUBLIC[@]}" | sort -u | grep -v "^$WWW/" | grep -E "$SECRET|$MEDIA" > .git/dff-bad.txt
if [ -s .git/dff-bad.txt ]; then sed 's/^/  /' .git/dff-bad.txt | head -20; die "an earlier save holds the files above, which should not be public. Nothing was sent"; fi
echo "$(git rev-list --count "${RANGE[@]}") new commits, no private files in them."

echo; echo "== 4/4 Send =="
git push -u "$REMOTE" "$BR" || die "GitHub refused the push"
echo; echo "Done. See it at: https://github.com/$ME/$(basename -s .git "$(git config --get "remote.$REMOTE.url")")"
