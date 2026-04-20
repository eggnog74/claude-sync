import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeBare, withMachine } from './helpers/cluster.js';
import { setupCaseA } from '../../lib/setup.js';
import { storeDir } from '../../lib/paths.js';
import { loadCatalog } from '../../lib/catalog.js';

test('E2E-14: corrupt catalog.yml causes loadCatalog to throw', async () => {
  const bare = await makeBare();
  try {
    await withMachine(async () => {
      await setupCaseA({
        repoUrl: bare.dir, machineName: 'desktop',
        mode: 'master', masterMachine: 'desktop', sessionHook: false,
      });
      writeFileSync(join(storeDir(), 'catalog.yml'), 'schema_version: 999\nskills: {}\ncommands: {}\n', 'utf8');
      assert.throws(() => loadCatalog(storeDir()), /schema_version/);
    });
  } finally { bare.cleanup(); }
});
