import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { makeBare, withMachine } from './helpers/cluster.js';
import { setupCaseA, setupCaseB } from '../../lib/setup.js';
import { storeDir, skillsDir } from '../../lib/paths.js';
import { loadCatalog, writeCatalog } from '../../lib/catalog.js';
import { commit, push } from '../../lib/git.js';

test('E2E-07: machine-local skill not installed on other machine', async () => {
  const bare = await makeBare();
  try {
    await withMachine(async () => {
      await setupCaseA({
        repoUrl: bare.dir, machineName: 'desktop',
        mode: 'master', masterMachine: 'desktop', sessionHook: false,
      });
      // Inject a machine-local row into catalog (no store copy — it's local only)
      const cat = loadCatalog(storeDir());
      cat.skills['e2e-local-only'] = {
        disposition: 'machine-local',
        canonical_version: null,
        canonical_hash: null,
        canonical_source: null,
        machines: { desktop: { status: 'installed', version: null, hash: 'sha256:' + 'a'.repeat(64) } },
      };
      writeCatalog(storeDir(), cat);
      await commit(storeDir(), 'add machine-local row', 'all');
      await push(storeDir());
    });

    await withMachine(async () => {
      await setupCaseB({ repoUrl: bare.dir, machineName: 'laptop', sessionHook: false });
      // machine-local disposition must NOT be installed on laptop
      assert.equal(existsSync(join(skillsDir(), 'e2e-local-only')), false);
    });
  } finally { bare.cleanup(); }
});
