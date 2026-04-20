import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeTmp } from './helpers/tmp.js';
import {
  loadCluster, writeCluster, loadCatalog, writeCatalog,
  validateCatalog, emptyCatalog, upsertRow,
  findDrift, findPendingReview, findMissingLocal, findUntracked,
} from '../lib/catalog.js';

test('round-trip empty catalog + cluster', () => {
  const { dir, cleanup } = makeTmp('cat-');
  try {
    const cluster = { schema_version: 1, mode: 'master', master_machine: 'a', machines: ['a'] };
    writeCluster(dir, cluster);
    assert.deepEqual(loadCluster(dir), cluster);

    const cat = emptyCatalog();
    writeCatalog(dir, cat);
    assert.deepEqual(loadCatalog(dir), cat);
  } finally { cleanup(); }
});

test('validateCatalog rejects missing schema_version', () => {
  assert.throws(() => validateCatalog({ skills: {}, commands: {} }), /schema_version/);
});

test('validateCatalog rejects bad disposition', () => {
  const cat = emptyCatalog();
  cat.skills.x = {
    disposition: 'bogus',
    canonical_version: null, canonical_hash: null, canonical_source: null,
    machines: {},
  };
  assert.throws(() => validateCatalog(cat), /disposition/);
});

test('upsertRow adds machine column and query helpers classify rows', () => {
  let cat = emptyCatalog();
  cat = upsertRow(cat, 'skills', 'alpha', 'desktop', {
    status: 'installed', version: '1.0.0', hash: 'sha256:aaa',
  });
  cat.skills.alpha.disposition = 'baseline';
  cat.skills.alpha.canonical_version = '1.0.0';
  cat.skills.alpha.canonical_hash = 'sha256:aaa';
  cat.skills.alpha.canonical_source = 'desktop';

  cat = upsertRow(cat, 'skills', 'alpha', 'laptop', {
    status: 'installed', version: '1.0.0', hash: 'sha256:BBB', // drift
  });
  assert.equal(cat.skills.alpha.disposition, 'baseline');
  assert.equal(cat.skills.alpha.canonical_hash, 'sha256:aaa');

  cat = upsertRow(cat, 'skills', 'beta', 'laptop', {
    status: 'installed', version: '0.1.0', hash: 'sha256:beta',
  });
  cat.skills.beta.disposition = 'pending-review';

  cat = upsertRow(cat, 'skills', 'gamma', 'desktop', {
    status: 'installed', version: '1.0.0', hash: 'sha256:gamma',
  });
  cat.skills.gamma.disposition = 'baseline';
  cat.skills.gamma.canonical_hash = 'sha256:gamma';
  cat.skills.gamma.machines.laptop = { status: 'absent', version: null, hash: null };

  const drift = findDrift(cat);
  assert.deepEqual(drift.map((d) => d.name), ['alpha']);

  const pending = findPendingReview(cat);
  assert.deepEqual(pending.map((p) => p.name), ['beta']);

  const missing = findMissingLocal(cat, 'laptop');
  assert.deepEqual(missing.map((m) => m.name), ['gamma']);

  const untracked = findUntracked(cat, 'desktop',
    [{ name: 'alpha' }, { name: 'delta' }], []);
  assert.deepEqual(untracked.map((u) => u.name), ['delta']);
});
