import { existsSync, mkdirSync, copyFileSync, cpSync } from 'node:fs';
import { join } from 'node:path';
import { ffPull } from './git.js';
import { readConfig } from './config.js';
import { storeDir, skillsDir, commandsDir } from './paths.js';
import {
  loadCatalog, loadCluster, writeCatalog, upsertRow,
  findDrift, findPendingReview, findMissingLocal,
} from './catalog.js';
import { scanSkills, scanCommands, hashBundle, hashFile } from './inventory.js';
import { logLine } from './logger.js';

export async function pull({ quiet = false, nag = false } = {}) {
  const cfg = readConfig();
  await ffPull(storeDir());
  let cat = loadCatalog(storeDir());
  const cluster = loadCluster(storeDir());

  for (const s of scanSkills()) {
    cat = upsertRow(cat, 'skills', s.name, cfg.machine_name, {
      status: 'installed', version: s.version, hash: s.hash,
    });
  }
  for (const c of scanCommands()) {
    cat = upsertRow(cat, 'commands', c.name, cfg.machine_name, {
      status: 'installed', version: null, hash: c.hash,
    });
  }

  const installed = [];

  for (const [name, row] of Object.entries(cat.skills)) {
    if (row.disposition !== 'baseline') continue;
    const cell = row.machines[cfg.machine_name];
    const needs = !cell || cell.status !== 'installed' || cell.hash !== row.canonical_hash;
    if (!needs) continue;
    if (cluster.mode !== 'master') continue;
    const src = join(storeDir(), 'skills', name);
    const dst = join(skillsDir(), name);
    if (!existsSync(src)) continue;
    mkdirSync(dst, { recursive: true });
    cpSync(src, dst, { recursive: true, force: true });
    row.machines[cfg.machine_name] = {
      status: 'installed',
      version: row.canonical_version,
      hash: hashBundle(dst),
    };
    installed.push({ kind: 'skills', name });
    logLine({ event: 'install', kind: 'skills', name, source: 'baseline' });
  }

  for (const [name, row] of Object.entries(cat.commands)) {
    if (row.disposition !== 'baseline') continue;
    const cell = row.machines[cfg.machine_name];
    const needs = !cell || cell.status !== 'installed' || cell.hash !== row.canonical_hash;
    if (!needs) continue;
    if (cluster.mode !== 'master') continue;
    const src = join(storeDir(), 'commands', `${name}.md`);
    const dst = join(commandsDir(), `${name}.md`);
    if (!existsSync(src)) continue;
    mkdirSync(commandsDir(), { recursive: true });
    copyFileSync(src, dst);
    row.machines[cfg.machine_name] = {
      status: 'installed', version: null, hash: hashFile(dst),
    };
    installed.push({ kind: 'commands', name });
    logLine({ event: 'install', kind: 'commands', name, source: 'baseline' });
  }

  writeCatalog(storeDir(), cat);

  const drift = findDrift(cat);
  const pendingReview = findPendingReview(cat);
  const missing = findMissingLocal(cat, cfg.machine_name);

  const report = { installed, drift, pendingReview, missing };
  if (!quiet) printSummary(report);
  if (nag) printNag(report);
  return report;
}

function printSummary({ installed, drift, pendingReview, missing }) {
  console.log(
    `claude-sync pull: installed=${installed.length}, drift=${drift.length}, ` +
    `pending-review=${pendingReview.length}, missing-locally=${missing.length}`,
  );
}

function printNag({ pendingReview, drift }) {
  if (pendingReview.length) {
    console.log('Pending review:');
    for (const p of pendingReview) console.log(`  - ${p.kind}/${p.name}`);
  }
  if (drift.length) {
    console.log('Drift detected:');
    for (const d of drift) console.log(`  - ${d.kind}/${d.name}`);
  }
}
