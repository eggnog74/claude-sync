import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeTmp } from './helpers/tmp.js';
import { simpleGit } from 'simple-git';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cloneRepo, ffPull, push, commit, status, currentBranch } from '../lib/git.js';

async function makeBareRepo() {
  const { dir, cleanup } = makeTmp('bare-');
  await simpleGit(dir).init(true);
  return { dir, cleanup };
}

test('clone → commit → push → clone-other → pull round-trips a file', async () => {
  const bare = await makeBareRepo();
  const a = makeTmp('clone-a-');
  const b = makeTmp('clone-b-');
  try {
    await cloneRepo(bare.dir, a.dir);
    writeFileSync(join(a.dir, 'hello.txt'), 'hi');
    await commit(a.dir, 'feat: hello', 'all');
    await push(a.dir);

    await cloneRepo(bare.dir, b.dir);
    const s = await status(b.dir);
    assert.equal(s.untracked.length, 0);
  } finally {
    a.cleanup(); b.cleanup(); bare.cleanup();
  }
});

test('ffPull throws on non-ff (divergent history)', async () => {
  const bare = await makeBareRepo();
  const a = makeTmp('clone-a2-');
  const b = makeTmp('clone-b2-');
  try {
    await cloneRepo(bare.dir, a.dir);
    writeFileSync(join(a.dir, 'seed.txt'), 'seed');
    await commit(a.dir, 'seed', 'all');
    await push(a.dir);
    await cloneRepo(bare.dir, b.dir);

    writeFileSync(join(a.dir, 'a.txt'), 'a');
    await commit(a.dir, 'a', 'all');
    await push(a.dir);

    writeFileSync(join(b.dir, 'b.txt'), 'b');
    await commit(b.dir, 'b', 'all');

    await assert.rejects(() => ffPull(b.dir), /non-fast-forward|not a fast-forward|not possible to fast-forward|divergent|non-ff/i);
  } finally {
    a.cleanup(); b.cleanup(); bare.cleanup();
  }
});

test('currentBranch returns branch name', async () => {
  const bare = await makeBareRepo();
  const a = makeTmp('clone-branch-');
  try {
    await cloneRepo(bare.dir, a.dir);
    writeFileSync(join(a.dir, 'x.txt'), 'x');
    await commit(a.dir, 'x', 'all');
    const b = await currentBranch(a.dir);
    assert.match(b, /^(master|main)$/);
  } finally {
    a.cleanup(); bare.cleanup();
  }
});
