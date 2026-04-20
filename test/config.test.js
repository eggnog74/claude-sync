import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeHome } from './helpers/fake-home.js';
import { readConfig, writeConfig, configExists } from '../lib/config.js';

test('writeConfig then readConfig round-trips', () => {
  const h = fakeHome();
  try {
    assert.equal(configExists(), false);
    const c = {
      schema_version: 1,
      machine_name: 'desktop',
      role: 'master',
      cluster_repo_url: 'git@github.com:eggnog74/claude-sync-test.git',
      store_path: '/tmp/store',
      session_start_hook_enabled: true,
    };
    writeConfig(c);
    assert.equal(configExists(), true);
    assert.deepEqual(readConfig(), c);
  } finally {
    h.restore();
  }
});

test('readConfig on missing file throws', () => {
  const h = fakeHome();
  try {
    assert.throws(() => readConfig(), /config not found/);
  } finally {
    h.restore();
  }
});

test('writeConfig rejects missing required fields', () => {
  const h = fakeHome();
  try {
    assert.throws(() => writeConfig({ machine_name: 'x' }), /schema_version/);
  } finally {
    h.restore();
  }
});
