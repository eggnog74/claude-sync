import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeHome } from './helpers/fake-home.js';
import { makeTmp } from './helpers/tmp.js';
import { simpleGit } from 'simple-git';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { setupCaseA } from '../lib/setup.js';
import { push as doPush } from '../lib/push.js';
import { storeDir, skillsDir } from '../lib/paths.js';
import { loadCatalog } from '../lib/catalog.js';

test('master push of a new local skill adds baseline row + uploads bundle', async () => {
  const h = fakeHome();
  const bare = makeTmp('bare-push-');
  try {
    await simpleGit(bare.dir).init(true);
    await setupCaseA({
      repoUrl: bare.dir, machineName: 'desktop',
      mode: 'master', masterMachine: 'desktop', sessionHook: false,
    });
    mkdirSync(join(skillsDir(), 'push-skill'), { recursive: true });
    writeFileSync(join(skillsDir(), 'push-skill', 'SKILL.md'),
      '---\nname: push-skill\nversion: 0.1.0\n---\nhi');
    await doPush({ message: 'add push-skill' });
    const cat = loadCatalog(storeDir());
    assert.equal(cat.skills['push-skill'].disposition, 'baseline');
    assert.ok(existsSync(join(storeDir(), 'skills', 'push-skill', 'SKILL.md')));
  } finally {
    h.restore(); bare.cleanup();
  }
});
