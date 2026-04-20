import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeHome } from './helpers/fake-home.js';
import { readFileSync } from 'node:fs';
import { settingsPath } from '../lib/paths.js';
import { installHook, removeHook } from '../lib/session-hook.js';

test('installHook adds SessionStart entry, idempotent on repeat', () => {
  const h = fakeHome();
  try {
    installHook();
    const s1 = JSON.parse(readFileSync(settingsPath(), 'utf8'));
    assert.equal(s1.hooks.SessionStart.length, 1);
    installHook();
    const s2 = JSON.parse(readFileSync(settingsPath(), 'utf8'));
    assert.equal(s2.hooks.SessionStart.length, 1);
  } finally { h.restore(); }
});

test('removeHook removes previously installed entry', () => {
  const h = fakeHome();
  try {
    installHook();
    removeHook();
    const s = JSON.parse(readFileSync(settingsPath(), 'utf8'));
    const entries = (s.hooks?.SessionStart) || [];
    assert.equal(entries.length, 0);
  } finally { h.restore(); }
});
