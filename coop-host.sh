#!/data/data/com.termux/files/usr/bin/bash
# Run the Daggerfall Forever co-op server on this phone.
# From the repo root, in Termux:   bash coop-host.sh ["Server name"]
# Needs: proot-distro Debian with nodejs + npm (apt install -y nodejs npm),
#        and a web build (npm run build) so dist/private/relay.mjs exists.
set -euo pipefail
die() { echo "ERROR: $*"; exit 1; }

case "$PWD/" in
  "$HOME"/*) REL="${PWD#"$HOME"/}" ;;
  *) die "Run this from inside your Termux home (e.g. ~/daggerfall-forever)" ;;
esac
[ -f app/private/host.mjs ] || die "app/private/host.mjs not found. Run this from the repo root."
[ -f dist/private/relay.mjs ] || die "dist/private/relay.mjs not found. Run: npm run build"
[ -f android/coop/coop-host.mjs ] || die "android/coop/coop-host.mjs not found. Unzip the co-op update first."

HOSTDIR=coop-server
mkdir -p "$HOSTDIR"
cp android/coop/coop-host.mjs app/private/host.mjs dist/private/relay.mjs "$HOSTDIR/"

MF_VERSION=$(grep -o '"miniflare": *"[^"]*"' app/package.json | grep -o '[0-9][0-9.]*' | head -1)
[ -n "$MF_VERSION" ] || MF_VERSION=4

DEB() {
  proot-distro login debian --termux-home -- \
    bash -c 'cd "/root/$0" && export PATH=/usr/local/bin:/usr/bin:/bin && exec "$@"' "$REL/$HOSTDIR" "$@"
}

DEB test -x /usr/bin/node || die "No Node in Debian. Run: proot-distro login debian -- bash -c 'apt install -y nodejs npm'"

if [ ! -f "$HOSTDIR/node_modules/miniflare/package.json" ]; then
  echo "Installing Miniflare $MF_VERSION in Debian (first time only, a few minutes)..."
  [ -f "$HOSTDIR/package.json" ] || echo '{"name":"dff-coop-server","private":true,"type":"module"}' > "$HOSTDIR/package.json"
  DEB /usr/bin/npm install --no-audit --no-fund "miniflare@$MF_VERSION"
fi

echo
echo "This phone's addresses (give your friends the Wi-Fi or hotspot one, with :7777):"
if command -v ifconfig >/dev/null 2>&1; then
  ifconfig 2>/dev/null | grep -o 'inet [0-9.]*' | grep -v '127.0.0.1' | sed 's/inet /  /;s/$/:7777/' || true
else
  echo "  (install net-tools for this list: pkg install net-tools)"
  echo "  or look in Settings > Wi-Fi > your network > IP address."
  echo "  On your own hotspot it is usually 192.168.43.1 or similar."
fi
echo

DEB /usr/bin/node coop-host.mjs "${1:-Phone co-op}"
