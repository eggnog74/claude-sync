import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeHome } from './helpers/fake-home.js';
import { makeTmp } from './helpers/tmp.js';
import { simpleGit } from 'simple-git';
import { fork } from 'node:child_process';
import { resolve } from 'node:path';

test('run.js status exits 0 after setup', async () => {
  const h = fakeHome();
  const bare = makeTmp('bare-run-');
  try {
    await simpleGit(bare.dir).init(true);
    const runPath = resolve('run.js');
    const { setupCaseA } = await import('../lib/setup.js');
    await setupCaseA({
      repoUrl: bare.dir, machineName: 'desktop',
      mode: 'master', masterMachine: 'desktop', sessionHook: false,
    });

    const exit = await new Promise((res) => {
      const child = fork(runPath, ['status', '--quiet'], {
        env: { ...process.env, HOME: h.dir, USERPROFILE: h.dir },
        stdio: 'pipe',
      });
      child.on('close', res);
    });
    assert.equal(exit, 0);
  } finally {
    h.restore(); bare.cleanup();
  }
});
