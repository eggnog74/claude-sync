import { existsSync, mkdirSync, copyFileSync, cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { commit, push as gitPush } from './git.js';
import { readConfig } from './config.js';
import { storeDir, skillsDir, commandsDir } from './paths.js';
import { loadCatalog, loadCluster, writeCatalog, upsertRow } from './catalog.js';
import { scanSkills, scanCommands } from './inventory.js';
import { logLine } from './logger.js';

export async function push({ message } = {}) {
  const cfg = readConfig();
  const cluster = loadCluster(storeDir());
  let cat = loadCatalog(storeDir());
  const isMaster = cluster.mode === 'master' && cfg.machine_name === cluster.master_machine;

  for (const s of scanSkills()) {
    cat = upsertRow(cat, 'skills', s.name, cfg.machine_name, {
      status: 'installed', version: s.version, hash: s.hash,
    });
    const row = cat.skills[s.name];
    if (row.disposition === 'pending-review' && isMaster) {
      row.disposition = 'baseline';
      row.canonical_version = s.version;
      row.canonical_hash = s.hash;
      row.canonical_source = cfg.machine_name;
      const dst = join(storeDir(), 'skills', s.name);
      if (existsSync(dst)) rmSync(dst, { recursive: true, force: true });
      mkdirSync(dst, { recursive: true });
      cpSync(s.path, dst, { recursive: true });
    }
    if (row.disposition === 'baseline' && isMaster && row.canonical_hash !== s.hash) {
      row.canonical_version = s.version;
      row.canonical_hash = s.hash;
      row.canonical_source = cfg.machine_name;
      const dst = join(storeDir(), 'skills', s.name);
      if (existsSync(dst)) rmSync(dst, { recursive: true, force: true });
      mkdirSync(dst, { recursive: true });
      cpSync(s.path, dst, { recursive: true });
      logLine({ event: 'bump', kind: 'skills', name: s.name, version: s.version });
    }
  }

  for (const c of scanCommands()) {
    cat = upsertRow(cat, 'commands', c.name, cfg.machine_name, {
      status: 'installed', version: null, hash: c.hash,
    });
    const row = cat.commands[c.name];
    if (row.disposition === 'pending-review' && isMaster) {
      row.disposition = 'baseline';
      row.canonical_hash = c.hash;
      row.canonical_source = cfg.machine_name;
      mkdirSync(join(storeDir(), 'commands'), { recursive: true });
      copyFileSync(c.path, join(storeDir(), 'commands', `${c.name}.md`));
    }
    if (row.disposition === 'baseline' && isMaster && row.canonical_hash !== c.hash) {
      row.canonical_hash = c.hash;
      row.canonical_source = cfg.machine_name;
      copyFileSync(c.path, join(storeDir(), 'commands', `${c.name}.md`));
      logLine({ event: 'bump', kind: 'commands', name: c.name });
    }
  }

  writeCatalog(storeDir(), cat);

  const msg = message || `sync: push from ${cfg.machine_name}`;
  await commit(storeDir(), msg, 'all');
  try {
    await gitPush(storeDir());
  } catch (e) {
    throw new Error(`push non-ff — run /sync-pull, resolve, retry. Underlying: ${e.message}`);
  }
  logLine({ event: 'push', machine: cfg.machine_name });
}
