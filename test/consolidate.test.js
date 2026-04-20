import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeHome } from './helpers/fake-home.js';
import { makeTmp } from './helpers/tmp.js';
import { simpleGit } from 'simple-git';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setupCaseA } from '../lib/setup.js';
import { consolidate } from '../lib/consolidate.js';
import { storeDir, skillsDir } from '../lib/paths.js';
import { loadCatalog, writeCatalog } from '../lib/catalog.js';

test('consolidate promotes pending-review to baseline on master when answer=promote', async () => {
  const h = fakeHome();
  const bare = makeTmp('bare-cons-');
  try {
    await simpleGit(bare.dir).init(true);
    await setupCaseA({
      repoUrl: bare.dir, machineName: 'desktop',
      mode: 'master', masterMachine: 'desktop', sessionHook: false,
    });
    const skillDir = join(skillsDir(), 'pending-skill');
    mkdirSync(skillDir, { recursive: true });
    writeFileSync(join(skillDir, 'SKILL.md'), '---\nname: pending-skill\nversion: 0.1.0\n---\nhi');

    let cat = loadCatalog(storeDir());
    cat.skills['pending-skill'] = {
      disposition: 'pending-review',
      canonical_version: null, canonical_hash: null, canonical_source: null,
      machines: { desktop: { status: 'installed', version: '0.1.0', hash: 'sha256:xxx' } },
    };
    writeCatalog(storeDir(), cat);

    await consolidate({
      dryRun: false, noPush: true,
      answers: { pendingReview: { 'pending-skill': 'promote' } },
    });

    cat = loadCatalog(storeDir());
    assert.equal(cat.skills['pending-skill'].disposition, 'baseline');
  } finally {
    h.restore(); bare.cleanup();
  }
});
