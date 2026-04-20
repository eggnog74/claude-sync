import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeBare, withMachine } from './helpers/cluster.js';
import { setupCaseA } from '../../lib/setup.js';
import { storeDir } from '../../lib/paths.js';
import { loadCatalog, writeCatalog, findDrift } from '../../lib/catalog.js';

test('E2E-08: drift detection reports mismatched hashes on baseline row', async () => {
  const bare = await makeBare();
  try {
    await withMachine(async () => {
      await setupCaseA({
        repoUrl: bare.dir, machineName: 'desktop',
        mode: 'master', masterMachine: 'desktop', sessionHook: false,
      });
      const cat = loadCatalog(storeDir());
      cat.skills['e2e-drift'] = {
        disposition: 'baseline',
        canonical_version: '1.0.0',
        canonical_hash: 'sha256:aaa',
        canonical_source: 'desktop',
        machines: {
          desktop: { status: 'installed', version: '1.0.0', hash: 'sha256:aaa' },
          laptop:  { status: 'installed', version: '1.0.0', hash: 'sha256:BBB' },
        },
      };
      writeCatalog(storeDir(), cat);
      const drift = findDrift(cat);
      assert.equal(drift.length, 1);
      assert.equal(drift[0].name, 'e2e-drift');
    });
  } finally { bare.cleanup(); }
});
