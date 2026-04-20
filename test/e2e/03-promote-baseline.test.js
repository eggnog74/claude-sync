import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { makeBare, withMachine } from './helpers/cluster.js';
import { setupCaseA, setupCaseB } from '../../lib/setup.js';
import { pull } from '../../lib/pull.js';
import { storeDir, skillsDir } from '../../lib/paths.js';
import { commit, push } from '../../lib/git.js';
import { loadCatalog, writeCatalog } from '../../lib/catalog.js';
import { hashBundle } from '../../lib/inventory.js';

test('E2E-03: follower auto-installs baseline skill on pull', async () => {
  const bare = await makeBare();
  try {
    // Master: setup + add baseline skill directly to catalog + store
    await withMachine(async () => {
      await setupCaseA({
        repoUrl: bare.dir, machineName: 'desktop',
        mode: 'master', masterMachine: 'desktop', sessionHook: false,
      });
      const dst = join(storeDir(), 'skills', 'e2e-alpha');
      mkdirSync(dst, { recursive: true });
      writeFileSync(join(dst, 'SKILL.md'), '---\nname: e2e-alpha\nversion: 1.0.0\n---\nhi');
      const cat = loadCatalog(storeDir());
      const h = hashBundle(dst);
      cat.skills['e2e-alpha'] = {
        disposition: 'baseline',
        canonical_version: '1.0.0',
        canonical_hash: h,
        canonical_source: 'desktop',
        machines: { desktop: { status: 'installed', version: '1.0.0', hash: h } },
      };
      writeCatalog(storeDir(), cat);
      await commit(storeDir(), 'add baseline e2e-alpha', 'all');
      await push(storeDir());
    });

    // Follower: join (Case B installs baseline items), then pull
    await withMachine(async () => {
      await setupCaseB({ repoUrl: bare.dir, machineName: 'laptop', sessionHook: false });
      await pull({ quiet: true });
      assert.ok(existsSync(join(skillsDir(), 'e2e-alpha', 'SKILL.md')));
    });
  } finally { bare.cleanup(); }
});
