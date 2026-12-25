// CO-OP BUS: a friend whose page reloads before they are missed is told everything again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { _resetCoopBusForTests, coopAttach, coopHear, coopOnJoin, coopPump } from '../../../src/systems/online/coopBus.js';

test('a reload inside the 14 seconds is a join; a hello repeated, or from an older version, is not', () => {
  _resetCoopBusForTests();
  const sent = [];
  coopAttach({ coopOk: true, status: 'open', sendCoop: (d) => { sent.push(d); return true; } }, { id: 'me', name: 'Me' });
  let joins = 0;
  coopOnJoin(() => joins++);
  const hi = (d) => ({ w: JSON.stringify({ k: 'hi', d }) });
  coopHear('bob', hi({ n: 'Bob', r: 'one' }), 1000);
  coopHear('bob', hi({ n: 'Bob', r: 'one' }), 5000);
  assert.equal(joins, 1);
  coopHear('bob', { w: '{"k":"pause","d":null}' }, 8900);   // the new page's first word need not be its hello
  coopHear('bob', hi({ n: 'Bob', r: 'two' }), 9000);
  assert.equal(joins, 2, 'come back with nothing heard');
  coopHear('old', hi({ n: 'Old' }), 9000);
  coopHear('old', hi({ n: 'Old' }), 13000);
  assert.equal(joins, 3, 'a version that names no page is met once');
  coopPump(20000);
  assert.match(JSON.parse(sent[0].w).d.r, /^[a-z0-9]{4,8}$/, 'and my own hello names my page');
  _resetCoopBusForTests();
});
