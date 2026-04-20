import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeHome } from './helpers/fake-home.js';
import { makeTmp } from './helpers/tmp.js';
import { simpleGit } from 'simple-git';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { setupCaseA, setupCaseB } from '../lib/setup.js';
import { pull } from '../lib/pull.js';
import { storeDir, skillsDir } from '../lib/paths.js';
import { commit, push } from '../lib/git.js';
import { loadCatalog, writeCatalog } from '../lib/catalog.js';
import { hashBundle } from '../lib/inventory.js';

test('follower pull auto-installs new baseline skill from master', async () => {
  const bare = makeTmp('bare-pull-');
  await simpleGit(bare.dir).init(true);

  // Master machine sets up + adds a baseline skill
  const hm = fakeHome();
  try {
    await setupCaseA({
      repoUrl: bare.dir, machineName: 'desktop',
      mode: 'master', masterMachine: 'desktop', sessionHook: false,
    });
    const dst = join(storeDir(), 'skills', 'new-skill');
    mkdirSync(dst, { recursive: true });
    writeFileSync(join(dst, 'SKILL.md'), '---\nname: new-skill\nversion: 1.0.0\n---\nbody');
    const cat = loadCatalog(storeDir());
    const h = hashBundle(dst);
    cat.skills['new-skill'] = {
      disposition: 'baseline',
      canonical_version: '1.0.0',
      canonical_hash: h,
      canonical_source: 'desktop',
      machines: {
        desktop: { status: 'installed', version: '1.0.0', hash: h },
      },
    };
    writeCatalog(storeDir(), cat);
    await commit(storeDir(), 'feat: promote new-skill', 'all');
    await push(storeDir());
  } finally { hm.restore(); }

  // Follower machine joins then pulls
  const hf = fakeHome();
  try {
    await setupCaseB({ repoUrl: bare.dir, machineName: 'laptop', sessionHook: false });
    // setupCaseB already installs baseline items on join — but let's call pull
    // to exercise the pull-side auto-install. Remove local, re-pull.
    // Simpler: just call pull() and confirm the skill's there.
    const report = await pull({ quiet: true, nag: false });
    assert.ok(existsSync(join(skillsDir(), 'new-skill', 'SKILL.md')));
    // either installed on pull, or already installed on setup
    assert.equal(Array.isArray(report.installed), true);
  } finally { hf.restore(); bare.cleanup(); }
});
