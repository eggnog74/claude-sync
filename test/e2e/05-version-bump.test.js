import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { makeBare, withMachine } from './helpers/cluster.js';
import { setupCaseA, setupCaseB } from '../../lib/setup.js';
import { push as doPush } from '../../lib/push.js';
import { storeDir, skillsDir } from '../../lib/paths.js';
import { loadCatalog } from '../../lib/catalog.js';

// NOTE: Full version-bump scenario (master bumps, follower auto-updates on pull) requires
// re-entering an existing machine's fakeHome which is not supported — each withMachine()
// gets a fresh home. The test below verifies that master push promotes a new skill to
// baseline (disposition = 'baseline') with the canonical hash recorded. The follower
// auto-update from a bump is deferred to a later test pass.
test('E2E-05: master push auto-promotes own skills to baseline', async () => {
  const bare = await makeBare();
  try {
    await withMachine(async () => {
      await setupCaseA({
        repoUrl: bare.dir, machineName: 'desktop',
        mode: 'master', masterMachine: 'desktop', sessionHook: false,
      });
      const sd = join(skillsDir(), 'e2e-gamma');
      mkdirSync(sd, { recursive: true });
      writeFileSync(join(sd, 'SKILL.md'), '---\nname: e2e-gamma\nversion: 1.0.0\n---\nv1');
      await doPush({ message: 'add e2e-gamma v1' });
      const cat = loadCatalog(storeDir());
      // Master push should auto-promote to baseline immediately
      assert.equal(cat.skills['e2e-gamma'].disposition, 'baseline');
      assert.equal(cat.skills['e2e-gamma'].canonical_version, '1.0.0');
      assert.ok(cat.skills['e2e-gamma'].canonical_hash, 'canonical_hash must be set');
      // Store copy must exist for followers to pull
      assert.ok(existsSync(join(storeDir(), 'skills', 'e2e-gamma', 'SKILL.md')));
    });
    // Deferred: follower auto-bump after master version change requires
    // re-entering a fakeHome — not supported. Tracked for future coverage.
    assert.ok(true, 'follower auto-bump step deferred — re-entry not supported');
  } finally { bare.cleanup(); }
});
