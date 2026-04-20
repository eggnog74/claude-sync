import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { makeBare, withMachine } from './helpers/cluster.js';
import { setupCaseA } from '../../lib/setup.js';
import { storeDir, configPath } from '../../lib/paths.js';

test('E2E-01: Case A creates repo + catalog + cluster', async () => {
  const bare = await makeBare();
  try {
    await withMachine(async () => {
      await setupCaseA({
        repoUrl: bare.dir, machineName: 'desktop',
        mode: 'master', masterMachine: 'desktop', sessionHook: false,
      });
      assert.ok(existsSync(configPath()));
      assert.ok(existsSync(join(storeDir(), 'catalog.yml')));
      assert.ok(existsSync(join(storeDir(), 'cluster.yml')));
      assert.ok(existsSync(join(storeDir(), 'coms', 'chat.md')));
    });
  } finally { bare.cleanup(); }
});
