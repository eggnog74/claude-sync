import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { makeTmp } from './tmp.js';

export function fakeHome() {
  const { dir, cleanup } = makeTmp('claude-sync-home-');
  mkdirSync(join(dir, '.claude', 'skills'), { recursive: true });
  mkdirSync(join(dir, '.claude', 'commands'), { recursive: true });
  mkdirSync(join(dir, '.claude-sync'), { recursive: true });
  const origHome = process.env.HOME;
  const origUserProfile = process.env.USERPROFILE;
  process.env.HOME = dir;
  process.env.USERPROFILE = dir;
  return {
    dir,
    restore() {
      if (origHome === undefined) delete process.env.HOME; else process.env.HOME = origHome;
      if (origUserProfile === undefined) delete process.env.USERPROFILE; else process.env.USERPROFILE = origUserProfile;
      cleanup();
    },
  };
}
