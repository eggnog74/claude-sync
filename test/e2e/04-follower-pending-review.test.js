import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeBare, withMachine } from './helpers/cluster.js';
import { setupCaseA, setupCaseB } from '../../lib/setup.js';
import { push as doPush } from '../../lib/push.js';
import { storeDir, skillsDir } from '../../lib/paths.js';
import { loadCatalog } from '../../lib/catalog.js';

test('E2E-04: follower add → push → pending-review', async () => {
  const bare = await makeBare();
  try {
    await withMachine(async () => {
      await setupCaseA({
        repoUrl: bare.dir, machineName: 'desktop',
        mode: 'master', masterMachine: 'desktop', sessionHook: false,
      });
    });
    await withMachine(async () => {
      await setupCaseB({ repoUrl: bare.dir, machineName: 'laptop', sessionHook: false });
      const sd = join(skillsDir(), 'e2e-beta');
      mkdirSync(sd, { recursive: true });
      writeFileSync(join(sd, 'SKILL.md'), '---\nname: e2e-beta\nversion: 0.1.0\n---\nfollower-added');
      await doPush({ message: 'follower adds e2e-beta' });
      const cat = loadCatalog(storeDir());
      assert.equal(cat.skills['e2e-beta'].disposition, 'pending-review');
    });
  } finally { bare.cleanup(); }
});
