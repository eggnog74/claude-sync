import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { makeBare, withMachine } from './helpers/cluster.js';
import { setupCaseA, setupCaseB } from '../../lib/setup.js';
import { push as doPush } from '../../lib/push.js';
import { storeDir, skillsDir } from '../../lib/paths.js';
import { loadCatalog } from '../../lib/catalog.js';

// NOTE: Full round-trip (follower adds → master consolidates/promotes → follower pulls as
// baseline) requires re-entering the master's fakeHome after the follower pushes, which is
// not supported. This test covers the first half: follower add → push lands as
// pending-review. The consolidate + propagate steps are deferred.
test('E2E-06: pending-review round-trip (add + push half)', async () => {
  const bare = await makeBare();
  try {
    // Master setup
    await withMachine(async () => {
      await setupCaseA({
        repoUrl: bare.dir, machineName: 'desktop',
        mode: 'master', masterMachine: 'desktop', sessionHook: false,
      });
    });

    // Follower joins + adds skill + pushes as pending-review
    await withMachine(async () => {
      await setupCaseB({ repoUrl: bare.dir, machineName: 'laptop', sessionHook: false });
      const sd = join(skillsDir(), 'e2e-delta');
      mkdirSync(sd, { recursive: true });
      writeFileSync(join(sd, 'SKILL.md'), '---\nname: e2e-delta\nversion: 0.1.0\n---\nby laptop');
      await doPush({ message: 'laptop adds e2e-delta' });
      const cat = loadCatalog(storeDir());
      assert.equal(cat.skills['e2e-delta'].disposition, 'pending-review');
      assert.equal(cat.skills['e2e-delta'].machines['laptop'].status, 'installed');
    });

    // Deferred: master promote step + follower pull to see baseline requires
    // re-entering a fakeHome — not supported. Tracked for future coverage.
    assert.ok(true, 'master-promote + propagate step deferred — re-entry not supported');
  } finally { bare.cleanup(); }
});
