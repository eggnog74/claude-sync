import { simpleGit } from 'simple-git';
import { makeTmp } from '../../helpers/tmp.js';
import { fakeHome } from '../../helpers/fake-home.js';
import { setupCaseA, setupCaseB } from '../../../lib/setup.js';

export async function makeBare() {
  const { dir, cleanup } = makeTmp('bare-e2e-');
  await simpleGit(dir).init(true);
  return { dir, cleanup };
}

export async function withMachine(fn) {
  const h = fakeHome();
  try { await fn(h); } finally { h.restore(); }
}

export async function seedMaster(bareDir, name = 'desktop') {
  let result;
  await withMachine(async (h) => {
    await setupCaseA({
      repoUrl: bareDir, machineName: name,
      mode: 'master', masterMachine: name, sessionHook: false,
    });
    result = h.dir;
  });
  return result;
}

export async function joinFollower(bareDir, name = 'laptop') {
  let dir;
  await withMachine(async (h) => {
    await setupCaseB({ repoUrl: bareDir, machineName: name, sessionHook: false });
    dir = h.dir;
  });
  return dir;
}
