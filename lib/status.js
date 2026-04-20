import { readConfig } from './config.js';
import { storeDir } from './paths.js';
import {
  loadCatalog, loadCluster, findDrift, findPendingReview,
  findMissingLocal, findUntracked,
} from './catalog.js';
import { scanSkills, scanCommands } from './inventory.js';
import { readEntries } from './coms.js';

export async function status({ quiet = false } = {}) {
  const cfg = readConfig();
  const cluster = loadCluster(storeDir());
  const cat = loadCatalog(storeDir());
  const skills = scanSkills();
  const commands = scanCommands();

  const report = {
    mode: cluster.mode,
    machineName: cfg.machine_name,
    role: cfg.role,
    drift: findDrift(cat),
    pendingReview: findPendingReview(cat),
    missing: findMissingLocal(cat, cfg.machine_name),
    untracked: findUntracked(cat, cfg.machine_name, skills, commands),
    comsEntries: readEntries(storeDir()).length,
  };

  if (!quiet) {
    console.log(
      `claude-sync status — ${cfg.machine_name} (${cfg.role}, ${cluster.mode} mode)\n` +
      `  drift:           ${report.drift.length}\n` +
      `  pending-review:  ${report.pendingReview.length}\n` +
      `  missing-locally: ${report.missing.length}\n` +
      `  untracked:       ${report.untracked.length}\n` +
      `  coms entries:    ${report.comsEntries}`
    );
  }
  return report;
}
