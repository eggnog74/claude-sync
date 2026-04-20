import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeBare, withMachine } from './helpers/cluster.js';
import { setupCaseA } from '../../lib/setup.js';
import { settingsPath } from '../../lib/paths.js';

test('E2E-12: SessionStart hook installed when sessionHook: true', async () => {
  const bare = await makeBare();
  try {
    await withMachine(async () => {
      await setupCaseA({
        repoUrl: bare.dir, machineName: 'desktop',
        mode: 'master', masterMachine: 'desktop', sessionHook: true,
      });
      const s = JSON.parse(readFileSync(settingsPath(), 'utf8'));
      assert.ok(Array.isArray(s.hooks?.SessionStart));
      assert.equal(s.hooks.SessionStart.length, 1);
      const cmd = s.hooks.SessionStart[0].hooks[0].command;
      assert.match(cmd, /run\.js/);
      assert.match(cmd, /pull/);
    });
  } finally { bare.cleanup(); }
});
