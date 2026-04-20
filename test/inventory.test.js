import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeHome } from './helpers/fake-home.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { scanSkills, scanCommands, hashBundle, hashFile } from '../lib/inventory.js';

test('scanSkills returns installed skills with name/version/hash', () => {
  const h = fakeHome();
  try {
    const skillDir = join(h.dir, '.claude', 'skills', 'my-skill');
    mkdirSync(skillDir, { recursive: true });
    writeFileSync(join(skillDir, 'SKILL.md'), '---\nname: my-skill\nversion: 1.2.0\n---\nbody');
    writeFileSync(join(skillDir, 'helper.js'), 'console.log(1)');

    const skills = scanSkills();
    assert.equal(skills.length, 1);
    assert.equal(skills[0].name, 'my-skill');
    assert.equal(skills[0].version, '1.2.0');
    assert.match(skills[0].hash, /^sha256:[0-9a-f]{64}$/);
  } finally {
    h.restore();
  }
});

test('scanCommands returns installed command files', () => {
  const h = fakeHome();
  try {
    writeFileSync(join(h.dir, '.claude', 'commands', 'my-cmd.md'), '# do a thing');
    const cmds = scanCommands();
    assert.equal(cmds.length, 1);
    assert.equal(cmds[0].name, 'my-cmd');
    assert.match(cmds[0].hash, /^sha256:[0-9a-f]{64}$/);
  } finally {
    h.restore();
  }
});

test('hashBundle is deterministic for same contents', () => {
  const h = fakeHome();
  try {
    const a = join(h.dir, 'a'); mkdirSync(a);
    writeFileSync(join(a, 'x.txt'), 'hello');
    writeFileSync(join(a, 'y.txt'), 'world');
    const h1 = hashBundle(a);
    const h2 = hashBundle(a);
    assert.equal(h1, h2);
  } finally {
    h.restore();
  }
});
