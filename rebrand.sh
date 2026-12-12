#!/data/data/com.termux/files/usr/bin/bash
# Rename the game in its menus, title screen and app icon.
# Run from the repo root:   bash rebrand.sh "Dreaded Quest"
# Then rebuild:             bash rebuild.sh
# Changes only what the player sees as the game's name. Credits that name
# Daggerfall Forever and its authors (where this game comes from) are kept.
# Running it again with another name renames again.
set -euo pipefail
NEW="${1:-}"
[ -n "$NEW" ] || { echo 'Usage: bash rebrand.sh "New Name"'; exit 1; }
if ! printf '%s' "$NEW" | grep -Eq '^[A-Za-z0-9 .,:!&()-]{1,40}$'; then
  echo "ERROR: use letters, numbers, spaces and . , : ! & ( ) - only (max 40)"; exit 1
fi
[ -d src ] || { echo "ERROR: run this from the repo root"; exit 1; }
OLD="Daggerfall Forever"
[ -f .dff-brand ] && OLD="$(cat .dff-brand)"
[ "$OLD" != "$NEW" ] || { echo "Already called $NEW"; exit 0; }
export OLD NEW

total=0
change() { # change <label> <perl s///g expression> <files...>
  local label="$1" expr="$2"; shift 2
  local n=0 f c
  for f in "$@"; do
    [ -f "$f" ] || continue
    c=$(perl -CSD -0pi -e 'BEGIN { $o = quotemeta($ENV{OLD}); $w = $ENV{NEW}; $n = 0 }
      $n += ('"$expr"') || 0;
      END { print STDERR $n }' "$f" 2>&1 >/dev/null)
    case "$c" in ''|*[!0-9]*) echo "  (perl problem in $f: $c)"; c=0 ;; esac
    n=$((n+c))
  done
  printf '  %-34s %s\n' "$label" "$n"
  total=$((total+n))
}

SRC=$(grep -rl --include=*.js -F "$OLD" src || true)
BRAND=$(grep -rl --include=*.js "menu.brand.alt" src || true)
INTRO=$(grep -rl --include=*.js "menu.intro.aria" src || true)

echo "Renaming \"$OLD\" to \"$NEW\":"
# Menu and intro title (the brand text mark) and its fallbacks
change "menu title"            's/([`'"'"'"])$o([`'"'"'"])/$1$w$2/g'                     $BRAND
change "intro screen"          's/$o( introduction|([`'"'"'"]))/$w$1/g'                  $INTRO
# Pause screen version line, chargen subtitle, About card, home button, tab title
change "pause screen version"  's/([`'"'"'"])$o \$\{/$1$w \${/g'                         $SRC
change "new character subtitle" 's/([`'"'"'"]sub[`'"'"'"]\s*,\s*[`'"'"'"])$o([`'"'"'"])/$1$w$2/g' $SRC
change "about card title"      's/([`'"'"'"]h3[`'"'"'"]\s*,\s*null\s*,\s*[`'"'"'"])$o([`'"'"'"])/$1$w$2/g' $SRC
change "main menu button"      's/$o( \x{2014} main menu| - main menu)/$w$1/g'           $SRC
change "browser/app title"     's/(document\.title\s*=\s*[`'"'"'"])$o/$1$w/g'           $SRC
# Page titles, install name, Android app name
HTML=$(ls *.html play/index.html 2>/dev/null || true)
change "page <title>"          's/<title>$o/<title>$w/g'                                 $HTML
MAN=$(ls manifest.webmanifest public/manifest.webmanifest 2>/dev/null || true)
change "web app name"          's/("name"\s*:\s*")$o"/$1$w"/g'                           $MAN
change "android app name"      's/(android:label=")$o"/$1$w"/g'                          android/app/src/main/AndroidManifest.xml

echo "Changed $total place(s)."
[ "$total" -gt 0 ] || { echo "Nothing matched; the name was not found in the expected places."; exit 1; }
printf '%s' "$NEW" > .dff-brand
echo "Now rebuild:  bash rebuild.sh"
