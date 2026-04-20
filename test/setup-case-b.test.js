import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeHome } from './helpers/fake-home.js';
import { makeTmp } from './helpers/tmp.js';
import { simpleGit } from 'simple-git';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';
import { setupCaseA, setupCaseB } from '../lib/setup.js';
import { storeDir, skillsDir, configPath } from '../lib/paths.js';
import { loadCatalog, writeCatalog } from '../lib/catalog.js';

async function asMachineA(bareDir, machineName) {
  await setupCaseA({
    repoUrl: bareDir,
    machineName,
    mode: 'master',
    masterMachine: machineName,
    sessionHook: false,
  });
  // seed a baseline skill in the remote
  mkdirSync(join(storeDir(), 'skills', 'shared-skill'), { recursive: true });
  writeFileSync(
    join(storeDir(), 'skills', 'shared-skill', 'SKILL.md'),
    '---\nname: shared-skill\nversion: 1.0.0\n---\nhi',
  );
  const cat = loadCatalog(storeDir());
  cat.skills['shared-skill'] = {
    disposition: 'baseline',
    canonical_version: '1.0.0',
    canonical_hash: 'sha256:placeholder',
    canonical_source: machineName,
    machines: { [machineName]: { status: 'installed', version: '1.0.0', hash: 'sha256:placeholder' } },
  };
  writeCatalog(storeDir(), cat);
  const { commit, push } = await import('../lib/git.js');
  await commit(storeDir(), 'seed baseline skill', 'all');
  await push(storeDir());
}

test('setupCaseB registers machine, inventories, and installs baseline', async () => {
  const bare = makeTmp('bare-b-');
  await simpleGit(bare.dir).init(true);

  const ha = fakeHome();
  try { await asMachineA(bare.dir, 'desktop'); } finally { ha.restore(); }

  const hb = fakeHome();
  try {
    await setupCaseB({ repoUrl: bare.dir, machineName: 'laptop', sessionHook: false });
    assert.ok(existsSync(configPath()));
    assert.ok(existsSync(join(skillsDir(), 'shared-skill', 'SKILL.md')));
    const cat = loadCatalog(storeDir());
    assert.equal(cat.skills['shared-skill'].machines.laptop.status, 'installed');
    const cluster = yaml.load(readFileSync(join(storeDir(), 'cluster.yml'), 'utf8'));
    assert.deepEqual(cluster.machines.sort(), ['desktop', 'laptop']);
  } finally {
    hb.restore();
    bare.cleanup();
  }
});
