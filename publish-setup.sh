#!/data/data/com.termux/files/usr/bin/bash
# One-time: put this repo (with your changes) in YOUR GitHub account, so the
# "Publish web game" workflow can build and host it on GitHub Pages.
# Run from the repo root:  bash publish-setup.sh
set -euo pipefail
[ -d .git ] || { echo "ERROR: run this from the repo root (the git clone)"; exit 1; }
command -v gh >/dev/null || pkg install -y gh

# Big or local-only things never go to GitHub.
touch .gitignore
for p in /android/app/src/main/assets/www/ /build-apk/ /coop-server/ /dist/ \
         /.dff-debug.keystore /node_modules/ '*.apk'; do
  grep -qxF "$p" .gitignore || echo "$p" >> .gitignore
done

if ! gh auth status >/dev/null 2>&1; then
  echo "Sign in to GitHub (choose GitHub.com, HTTPS, and 'Login with a web browser'):"
  gh auth login
fi
gh auth setup-git

ME=$(gh api user --jq .login)
NAME=$(basename "$(pwd)")
if git remote get-url origin 2>/dev/null | grep -qi "github.com[:/]$ME/"; then
  echo "origin is already your repo."
else
  echo "Making your own copy of this repo on GitHub ($ME/$NAME)..."
  gh repo fork --remote --remote-name origin --fork-name "$NAME" \
    || gh repo create "$ME/$NAME" --public --source . --remote origin
fi

git add -A
git -c user.name="$ME" -c user.email="$ME@users.noreply.github.com" \
  commit -m "Android port, co-op and web publishing" || echo "(nothing new to commit)"
BR=$(git rev-parse --abbrev-ref HEAD)
git push -u origin "$BR"

echo
echo "Done. Next, in a browser:"
echo "  1. https://github.com/$ME/$NAME/settings/pages"
echo "     Source: GitHub Actions"
echo "  2. https://github.com/$ME/$NAME/actions"
echo "     'Publish web game' > Run workflow"
echo "Your game will be at: https://$ME.github.io/$NAME/"
