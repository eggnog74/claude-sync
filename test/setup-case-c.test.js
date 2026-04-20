import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeHome } from './helpers/fake-home.js';
import { makeTmp } from './helpers/tmp.js';
import { simpleGit } from 'simple-git';
import { rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { setupCaseA, setupCaseC } from '../lib/setup.js';
import { storeDir, commandsDir } from '../lib/paths.js';

test('setupCaseC restores a deleted store and regenerates command files', async () => {
  const h = fakeHome();
  const bare = makeTmp('bare-c-');
  try {
    await simpleGit(bare.dir).init(true);
    await setupCaseA({
      repoUrl: bare.dir, machineName: 'desktop',
      mode: 'master', masterMachine: 'desktop', sessionHook: false,
    });
    rmSync(storeDir(), { recursive: true, force: true });

    await setupCaseC();
    assert.ok(existsSync(join(storeDir(), 'catalog.yml')));
    assert.ok(existsSync(join(commandsDir(), 'sync-pull.md')));
  } finally {
    h.restore(); bare.cleanup();
  }
});
