#!/data/data/com.termux/files/usr/bin/bash
# One-time source patch: let the Android app hand the game a co-op server address.
# Run from the repo root:  bash patch-coop.sh   (safe to run again)
set -euo pipefail
F=src/net/privateServer.js
[ -f "$F" ] || { echo "ERROR: $F not found. Run this from the repo root."; exit 1; }
if grep -q '__dffPrivateServer' "$F"; then
  echo "Already patched."
  exit 0
fi
OLD='relayUrl(shell?.privateServer?.url)'
NEW='relayUrl(shell?.privateServer?.url ?? /** @type {any} */ (globalThis).__dffPrivateServer)'
grep -qF "$OLD" "$F" || { echo "ERROR: did not find the line to patch in $F"; exit 1; }
sed -i "s|relayUrl(shell?.privateServer?.url)|$NEW|" "$F"
grep -q '__dffPrivateServer' "$F" && echo "Patched $F" || { echo "ERROR: patch failed"; exit 1; }
