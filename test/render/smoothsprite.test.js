// SMOOTH-CHARACTERS (Daggerfall Ultimate): a character's own picture at twice the texels.
import test from 'node:test';
import assert from 'node:assert/strict';
import { smoothTwice, characterPicture, isCharacterArchive } from '../../src/render/smoothSprite.js';
import { setPref } from '../../src/systems/uiPrefs.js';

const pic = (rows, ink = [200, 100, 50]) => { const h = rows.length, w = rows[0].length, c = new Uint8ClampedArray(w * h * 4); rows.forEach((r, y) => [...r].forEach((q, x) => { if (q === '#') c.set([...ink, 255], (y * w + x) * 4); })); return { width: w, height: h, colors: c }; };

test('a flat figure keeps its colour everywhere, and the clear beside it carries it', () => {
  const p = pic(['......', '.####.', '.####.', '.####.', '......']), o = smoothTwice(p.colors, 6, 5);
  for (let i = 0; i < o.length; i += 4) if (o[i + 3]) assert.deepEqual([...o.slice(i, i + 3)], [200, 100, 50]);
  const at = (x, y) => [...o.slice((y * 12 + x) * 4, (y * 12 + x) * 4 + 4)];
  assert.deepEqual(at(1, 4), [200, 100, 50, 0]);
  assert.equal(at(5, 5)[3], 255);
});

test('a staircase is cut to its line; a straight side is left', () => {
  const p = pic(['#.....', '##....', '###...', '####..', '#####.', '######']), o = smoothTwice(p.colors, 6, 6), a = (x, y) => o[(y * 12 + x) * 4 + 3];
  assert.ok(a(5, 4) < 255 && a(5, 4) > 0 || a(6, 5) > 0, 'the step is half taken');
  for (let y = 2; y < 10; y++) assert.equal(a(0, y), 255);
});

test('people and creatures only, never a picture seen through or already fine, and off when switched off', () => {
  assert.ok(isCharacterArchive(385) && isCharacterArchive(255) && isCharacterArchive(357) && !isCharacterArchive(210) && !isCharacterArchive('ui'));
  const p = pic(['.##.', '.##.']);
  assert.equal(characterPicture(385, p).pic, p, 'off until it is asked for: the original\'s own picture');
  setPref('smoothCharacters', true);
  assert.equal(characterPicture(385, p).pic.width, 8);
  assert.equal(characterPicture(210, p).pic, p);
  const ghost = pic(['.##.', '.##.']); ghost.colors[7] = 180;
  assert.equal(characterPicture(385, ghost).pic, ghost);
  assert.equal(characterPicture(385, pic(['#'.repeat(300), '#'.repeat(300)])).smooth, false);
  setPref('smoothCharacters', false);
  assert.equal(characterPicture(385, p).pic, p);
});
