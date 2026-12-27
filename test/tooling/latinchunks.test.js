// LATIN-CHUNKS (Daggerfall Ultimate): scripts/latinChunks.mjs - the same program, held at one byte a character.
import test from 'node:test';
import assert from 'node:assert/strict';
import { latin } from '../../scripts/latinChunks.mjs';

const pad = `/*${'x'.repeat(400)}*/`, run = (s) => new Function(`return ${s}`)();
test('LATIN-CHUNKS: strings, templates and patterns read the same; nothing past Latin-1 is left; an odd backslash is not doubled', () => {
  for (const s of ['"a \u2014 b"', "'\u2019\u201c'", '`x${1 + 1}\u2026 \ud83d\ude00`', '"\\\u2014"', '"\\\\\u2014"', '"\\\\\\\u2014"', '"caf\u00e9 \u2014"', '"a\u2028b"']) {
    const l = latin(s + pad); assert.ok(!/[^\x00-\xff]/.test(l)); assert.equal(run(l), run(s), s);
  }
  for (const [re, yes, no] of [['/[\u3002\uff01]$/', 'a\u3002', 'a.'], ['/^\ufeff/', '\ufeffx', 'x'], ['/^[\ud83d\ude00]$/u', '\ud83d\ude00', '\ud83d'], ['/[\u0300-\u036f]/g', '\u0301', 'e']]) { const r = run(latin(re + pad)); assert.ok(r.test(yes)); r.lastIndex = 0; assert.ok(!r.test(no)); }
});
test('LATIN-CHUNKS: a plain chunk is untouched, and one that is mostly another script is left as it is', () => {
  assert.equal(latin('let a = "caf\u00e9"'), 'let a = "caf\u00e9"');
  const ru = `"${'\u0434'.repeat(500)}"`; assert.equal(latin(ru), ru);
});
