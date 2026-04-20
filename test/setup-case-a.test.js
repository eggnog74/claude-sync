import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeHome } from './helpers/fake-home.js';
import { makeTmp } from './helpers/tmp.js';
import { simpleGit } from 'simple-git';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';
import { setupCaseA } from '../lib/setup.js';
import { storeDir, configPath } from '../lib/paths.js';

test('setupCaseA initializes catalog, cluster, coms, and config', async () => {
  const h = fakeHome();
  const bare = makeTmp('bare-');
  try {
    await simpleGit(bare.dir).init(true);
    await setupCaseA({
      repoUrl: bare.dir,
      machineName: 'desktop',
      mode: 'master',
      masterMachine: 'desktop',
      sessionHook: false,
    });
    assert.ok(existsSync(configPath()));
    const cfg = yaml.load(readFileSync(configPath(), 'utf8'));
    assert.equal(cfg.machine_name, 'desktop');
    assert.equal(cfg.role, 'master');
    assert.ok(existsSync(join(storeDir(), 'catalog.yml')));
    const cluster = yaml.load(readFileSync(join(storeDir(), 'cluster.yml'), 'utf8'));
    assert.equal(cluster.mode, 'master');
    assert.deepEqual(cluster.machines, ['desktop']);
    assert.ok(existsSync(join(storeDir(), 'coms', 'chat.md')));
  } finally {
    h.restore(); bare.cleanup();
  }
});
