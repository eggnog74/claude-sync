import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { makeBare, withMachine } from './helpers/cluster.js';
import { setupCaseA } from '../../lib/setup.js';
import { syncDir, claudeDir } from '../../lib/paths.js';

test('E2E-13: claude-sync paths do not collide with claude-ops', async () => {
  const bare = await makeBare();
  try {
    await withMachine(async () => {
      await setupCaseA({
        repoUrl: bare.dir, machineName: 'desktop',
        mode: 'master', masterMachine: 'desktop', sessionHook: false,
      });
      // claude-sync writes to ~/.claude-sync and ~/.claude/{commands,skills}.
      // claude-ops lives at C:\claude-ops\ (outside HOME). No overlap.
      assert.ok(existsSync(syncDir()));
      assert.ok(existsSync(claudeDir()));
      assert.ok(!syncDir().includes('claude-ops'));
    });
  } finally { bare.cleanup(); }
});
