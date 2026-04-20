import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeHome } from './helpers/fake-home.js';
import { makeTmp } from './helpers/tmp.js';
import { simpleGit } from 'simple-git';
import { setupCaseA } from '../lib/setup.js';
import { status } from '../lib/status.js';

test('status returns zero-counts on a freshly set-up master', async () => {
  const h = fakeHome();
  const bare = makeTmp('bare-st-');
  try {
    await simpleGit(bare.dir).init(true);
    await setupCaseA({
      repoUrl: bare.dir, machineName: 'desktop',
      mode: 'master', masterMachine: 'desktop', sessionHook: false,
    });
    const r = await status({ quiet: true });
    assert.equal(r.pendingReview.length, 0);
    assert.equal(r.drift.length, 0);
    assert.equal(r.missing.length, 0);
    assert.equal(r.mode, 'master');
    assert.equal(r.machineName, 'desktop');
  } finally {
    h.restore(); bare.cleanup();
  }
});
