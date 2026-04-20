import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeHome } from './helpers/fake-home.js';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { logLine } from '../lib/logger.js';
import { logsDir } from '../lib/paths.js';

test('logLine writes a JSON line to today\'s log file', () => {
  const h = fakeHome();
  try {
    logLine({ event: 'pull', detail: 'ok' });
    const files = readdirSync(logsDir());
    assert.equal(files.length, 1);
    const content = readFileSync(join(logsDir(), files[0]), 'utf8').trim();
    const parsed = JSON.parse(content);
    assert.equal(parsed.event, 'pull');
    assert.equal(parsed.detail, 'ok');
    assert.ok(parsed.ts);
  } finally { h.restore(); }
});
