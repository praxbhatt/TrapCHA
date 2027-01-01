import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stamp } from '../../tools/stamp.js';

test('the version stamp is current (if not: npm run stamp)', () => {
  assert.deepEqual(stamp({ write: false }).stale, []);
});
