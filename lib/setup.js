import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cloneRepo, commit, push } from './git.js';
import { writeConfig, configExists } from './config.js';
import {
  emptyCatalog, emptyCluster, writeCatalog, writeCluster,
} from './catalog.js';
import { storeDir, syncDir } from './paths.js';
import { logLine } from './logger.js';

function roleFromMode(mode, masterMachine, machineName) {
  if (mode === 'collaborative') return 'peer';
  return machineName === masterMachine ? 'master' : 'follower';
}

function generateReadme(cluster) {
  return [
    '# claude-sync cluster',
    '',
    `Mode: ${cluster.mode}`,
    cluster.mode === 'master' ? `Master: ${cluster.master_machine}` : '',
    `Machines: ${cluster.machines.join(', ')}`,
    '',
    'Managed by the claude-sync skill. Do not hand-edit catalog.yml or cluster.yml.',
    '',
  ].filter((x) => x !== '').join('\n');
}

export async function setupCaseA({ repoUrl, machineName, mode, masterMachine, sessionHook }) {
  if (configExists()) {
    throw new Error('config already exists — use setupCaseC to re-setup');
  }
  mkdirSync(syncDir(), { recursive: true });
  await cloneRepo(repoUrl, storeDir());

  const cluster = emptyCluster(mode, masterMachine ?? null, [machineName]);
  writeCluster(storeDir(), cluster);
  writeCatalog(storeDir(), emptyCatalog());
  mkdirSync(join(storeDir(), 'coms'), { recursive: true });
  writeFileSync(join(storeDir(), 'coms', 'chat.md'), '', 'utf8');
  writeFileSync(join(storeDir(), 'README.md'), generateReadme(cluster), 'utf8');

  await commit(storeDir(), 'feat: initialize claude-sync cluster', 'all');
  await push(storeDir());

  writeConfig({
    schema_version: 1,
    machine_name: machineName,
    role: roleFromMode(mode, masterMachine, machineName),
    cluster_repo_url: repoUrl,
    store_path: storeDir(),
    session_start_hook_enabled: !!sessionHook,
  });
  logLine({ event: 'setup', case: 'A', machine: machineName, repo: repoUrl });
}
