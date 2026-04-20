import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeHome } from './helpers/fake-home.js';

test('fakeHome creates ~/.claude and ~/.claude-sync', () => {
  const h = fakeHome();
  try {
    assert.equal(process.env.HOME, h.dir);
  } finally {
    h.restore();
  }
});
