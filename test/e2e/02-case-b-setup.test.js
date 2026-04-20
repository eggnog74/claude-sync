import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';
import { makeBare, withMachine } from './helpers/cluster.js';
import { setupCaseA, setupCaseB } from '../../lib/setup.js';
import { storeDir } from '../../lib/paths.js';

test('E2E-02: Case B joins existing cluster', async () => {
  const bare = await makeBare();
  try {
    await withMachine(async () => {
      await setupCaseA({
        repoUrl: bare.dir, machineName: 'desktop',
        mode: 'master', masterMachine: 'desktop', sessionHook: false,
      });
    });
    await withMachine(async () => {
      await setupCaseB({ repoUrl: bare.dir, machineName: 'laptop', sessionHook: false });
      const cluster = yaml.load(readFileSync(join(storeDir(), 'cluster.yml'), 'utf8'));
      assert.deepEqual(cluster.machines.sort(), ['desktop', 'laptop']);
    });
  } finally { bare.cleanup(); }
});
