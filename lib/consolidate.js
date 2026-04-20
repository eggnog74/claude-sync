import { existsSync, mkdirSync, copyFileSync, cpSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { readConfig } from './config.js';
import { storeDir, skillsDir, commandsDir } from './paths.js';
import {
  loadCatalog, loadCluster, writeCatalog,
  findDrift, findPendingReview, findMissingLocal, findUntracked,
} from './catalog.js';
import { scanSkills, scanCommands, hashBundle, hashFile } from './inventory.js';
import { commit, push as gitPush } from './git.js';
import { logLine } from './logger.js';

export async function consolidate({ dryRun = false, noPush = false, answers = {} } = {}) {
  const cfg = readConfig();
  const cluster = loadCluster(storeDir());
  let cat = loadCatalog(storeDir());
  const isMaster = cluster.mode === 'master' && cfg.machine_name === cluster.master_machine;

  const decisions = [];

  // Pending-review
  for (const p of findPendingReview(cat)) {
    const ans = answers.pendingReview?.[p.name] ?? 'skip';
    if (ans === 'promote' && isMaster) {
      const row = cat[p.kind][p.name];
      if (p.kind === 'skills') {
        const srcLocal = join(skillsDir(), p.name);
        const dst = join(storeDir(), 'skills', p.name);
        if (existsSync(srcLocal)) {
          if (existsSync(dst)) rmSync(dst, { recursive: true, force: true });
          mkdirSync(dst, { recursive: true });
          cpSync(srcLocal, dst, { recursive: true });
          row.canonical_hash = hashBundle(dst);
        }
      } else {
        const srcLocal = join(commandsDir(), `${p.name}.md`);
        const dst = join(storeDir(), 'commands', `${p.name}.md`);
        if (existsSync(srcLocal)) {
          mkdirSync(join(storeDir(), 'commands'), { recursive: true });
          copyFileSync(srcLocal, dst);
          row.canonical_hash = hashFile(dst);
        }
      }
      row.disposition = 'baseline';
      row.canonical_source = cfg.machine_name;
      decisions.push({ section: 'pending-review', name: p.name, action: 'promoted' });
    }
  }

  // Drift winner-pick
  for (const d of findDrift(cat)) {
    const winner = answers.drift?.[d.name];
    if (!winner) continue;
    const row = cat[d.kind][d.name];
    const winningHash = row.machines[winner]?.hash;
    if (!winningHash) continue;
    row.canonical_hash = winningHash;
    row.canonical_source = winner;
    decisions.push({ section: 'drift', name: d.name, action: 'winner-picked', winner });
  }

  // Untracked — add to catalog
  const untracked = findUntracked(cat, cfg.machine_name, scanSkills(), scanCommands());
  for (const u of untracked) {
    const ans = answers.untracked?.[u.name] ?? 'skip';
    if (ans !== 'add') continue;
    const isSkill = u.kind === 'skills';
    const hash = isSkill
      ? hashBundle(join(skillsDir(), u.name))
      : hashFile(join(commandsDir(), `${u.name}.md`));
    cat[u.kind][u.name] = {
      disposition: isMaster ? 'baseline' : 'pending-review',
      canonical_version: null,
      canonical_hash: isMaster ? hash : null,
      canonical_source: isMaster ? cfg.machine_name : null,
      machines: { [cfg.machine_name]: { status: 'installed', version: null, hash } },
    };
    decisions.push({ section: 'untracked', name: u.name, action: 'added' });
  }

  // Missing-locally — install from store
  for (const m of findMissingLocal(cat, cfg.machine_name)) {
    const ans = answers.missing?.[m.name] ?? 'skip';
    if (ans !== 'install') continue;
    if (m.kind === 'skills') {
      const src = join(storeDir(), 'skills', m.name);
      const dst = join(skillsDir(), m.name);
      if (existsSync(src)) {
        mkdirSync(dst, { recursive: true });
        cpSync(src, dst, { recursive: true, force: true });
      }
    } else {
      const src = join(storeDir(), 'commands', `${m.name}.md`);
      const dst = join(commandsDir(), `${m.name}.md`);
      if (existsSync(src)) copyFileSync(src, dst);
    }
    decisions.push({ section: 'missing', name: m.name, action: 'installed' });
  }

  if (dryRun) {
    console.log('consolidate (dry-run):');
    for (const d of decisions) console.log(`  - ${JSON.stringify(d)}`);
    return decisions;
  }

  writeCatalog(storeDir(), cat);
  if (decisions.length > 0) {
    await commit(storeDir(), `sync: consolidate (${decisions.length} changes)`, 'all');
    if (!noPush) await gitPush(storeDir());
    logLine({ event: 'consolidate', decisions });
  }
  return decisions;
}
