// Daggerfall Forever co-op server for a phone (runs inside proot Debian).
// Started by coop-host.sh; it uses the game's own private-server host
// (app/private/host.mjs) and relay (dist/private/relay.mjs), the same ones
// the desktop app uses, on port 7777.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const host = await import(path.join(here, 'host.mjs'));
const mf = await import('miniflare');

// The newest date this Miniflare's runtime supports (the desktop app passes the same).
let compatibilityDate = mf.supportedCompatibilityDate;
if (!compatibilityDate) {
  try { compatibilityDate = (await import('workerd')).compatibilityDate; } catch { }
}
if (!compatibilityDate) compatibilityDate = '2025-01-01';

const name = process.argv[2] || 'Phone co-op';
const dir = path.join(here, 'world');
fs.mkdirSync(dir, { recursive: true });

console.log('Starting the co-op server (first start can take a minute)...');
const h = await host.startHost({
  dir,
  relayScript: path.join(here, 'relay.mjs'),
  Miniflare: mf.Miniflare,
  compatibilityDate,
  name,
});

const ips = [];
try {
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal) ips.push(a.address);
  }
} catch { /* Android may hide this from proot; coop-host.sh prints it instead */ }

console.log('');
console.log(`Co-op server "${name}" is running on port ${h.port} (up to ${h.max} players).`);
if (ips.length) console.log('Friends join with: ' + ips.map((ip) => `${ip}:${h.port}`).join('  or  '));
console.log('On this phone, pick Tool > Co-op > Host in the game.');
console.log('Leave this running while you play. Press Ctrl+C to stop.');

let stopping = false;
const stop = async () => {
  if (stopping) return;
  stopping = true;
  console.log('\nStopping...');
  try { await h.stop(); } catch { }
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
setInterval(() => {
  try { process.stdout.write(`\rPlayers online: ${h.players()}   `); } catch { }
}, 5000);
