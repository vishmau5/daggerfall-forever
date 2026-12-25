// The Android app's own Java, run as it is built: a world list no stray packet can spoil, a backup no broken one replaces.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = fileURLToPath(new URL('../../android/app/src/main/java/com/daggerfallforever/app/', import.meta.url));
const noJava = spawnSync('javac', ['-version']).status === 0 ? false : 'no javac here';
const PROBE = `package com.daggerfallforever.app;
public class Probe {
  public static void main(String[] a) {
    LanServer.Finder f = new LanServer.Finder();   // never started: nothing goes out on the network
    f.hear("10.0.0.2", "DFULAN1 {\\"name\\":\\"Bob's \\\\\\"world\\\\\\"\\",\\"port\\":7777,\\"state\\":{\\"players\\":1,\\"max\\":10}}");
    f.hear("10.0.0.7", "DFULAN1 junk}");
    f.hear("10.0.0.8", "DFULAN1 {\\"name\\":\\"x\\",\\"max\\":, junk}");
    f.hear("10.0.0.9", "hello");
    System.out.println(f.list());
    for (String s : a) System.out.println(SaveFile.whole(s));
  }
}`;

test('the app: a stray packet spoils no world list, and a backup cut short is known for one', { skip: noJava }, () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'dff-java-'));
  try {
    writeFileSync(path.join(dir, 'Probe.java'), PROBE);
    const built = spawnSync('javac', ['-nowarn', '-d', dir, `${APP}LanServer.java`, `${APP}SaveFile.java`, path.join(dir, 'Probe.java')], { encoding: 'utf8' });
    assert.equal(built.status, 0, built.stderr);
    const whole = JSON.stringify({ app: 'x', keys: { 'dagger.save.0': '{"a":{"b":"}}\\"["}}' } });
    const cuts = [];
    for (let i = 1; i < whole.length; i++) cuts.push(whole.slice(0, i));
    const run = spawnSync('java', ['-cp', dir, 'com.daggerfallforever.app.Probe', whole, `${whole}\n`, '', `${whole}}`, ...cuts], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    const [list, ...said] = run.stdout.trim().split('\n');
    const worlds = JSON.parse(list);
    assert.deepEqual(worlds.find((w) => w.host === '10.0.0.2').card, { name: 'Bob\'s "world"', port: 7777, state: { players: 1, max: 10 } });
    assert.deepEqual(worlds.map((w) => w.host).sort(), ['10.0.0.2', '10.0.0.8'], 'no world where no card came');
    assert.deepEqual(said, ['true', 'true', 'false', 'false', ...cuts.map(() => 'false')], 'whole, or cut anywhere');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the app: only a whole backup is kept as the previous one, and it is read where the newest is broken', () => {
  const m = readFileSync(`${APP}MainActivity.java`, 'utf8');
  assert.match(m, /if \(SaveFile\.whole\(prev\)\) writeDoc\(t, SAVE_PREV, prev\);/);
  assert.match(m, /if \(SaveFile\.whole\(s\)\) return s;[\s\S]{0,200}SAVE_PREV[\s\S]{0,120}return SaveFile\.whole\(prev\) \? prev : s;/);
});
