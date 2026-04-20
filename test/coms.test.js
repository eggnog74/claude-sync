import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeTmp } from './helpers/tmp.js';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { appendEntry, readEntries } from '../lib/coms.js';

test('appendEntry + readEntries round-trip', () => {
  const { dir, cleanup } = makeTmp('coms-');
  try {
    mkdirSync(join(dir, 'coms'), { recursive: true });
    const id1 = appendEntry(dir, 'desktop', 'laptop', 'hello laptop');
    const id2 = appendEntry(dir, 'laptop', 'desktop', 'hi back\nmulti line');
    assert.ok(id1 && id2);
    const entries = readEntries(dir);
    assert.equal(entries.length, 2);
    assert.equal(entries[0].from, 'desktop');
    assert.equal(entries[0].to, 'laptop');
    assert.equal(entries[0].body, 'hello laptop');
    assert.equal(entries[1].body, 'hi back\nmulti line');
  } finally { cleanup(); }
});
