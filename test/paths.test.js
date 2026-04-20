import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeHome } from './helpers/fake-home.js';
import { homeDir, claudeDir, syncDir, skillsDir, commandsDir, storeDir, configPath, settingsPath, logsDir } from '../lib/paths.js';
import { join } from 'node:path';

test('paths resolves standard locations relative to HOME', () => {
  const h = fakeHome();
  try {
    assert.equal(homeDir(), h.dir);
    assert.equal(claudeDir(), join(h.dir, '.claude'));
    assert.equal(syncDir(), join(h.dir, '.claude-sync'));
    assert.equal(skillsDir(), join(h.dir, '.claude', 'skills'));
    assert.equal(commandsDir(), join(h.dir, '.claude', 'commands'));
    assert.equal(storeDir(), join(h.dir, '.claude-sync', 'store'));
    assert.equal(configPath(), join(h.dir, '.claude-sync', 'config.yml'));
    assert.equal(settingsPath(), join(h.dir, '.claude', 'settings.json'));
    assert.equal(logsDir(), join(h.dir, '.claude-sync', 'logs'));
  } finally {
    h.restore();
  }
});
