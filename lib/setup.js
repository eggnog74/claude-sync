import { mkdirSync, writeFileSync, existsSync, copyFileSync, cpSync } from 'node:fs';
import { join } from 'node:path';
import { cloneRepo, commit, push } from './git.js';
import { writeConfig, configExists, readConfig } from './config.js';
import {
  emptyCatalog, emptyCluster, writeCatalog, writeCluster,
  loadCluster, loadCatalog, upsertRow,
} from './catalog.js';
import { storeDir, syncDir, skillsDir, commandsDir } from './paths.js';
import { logLine } from './logger.js';
import { scanSkills, scanCommands, hashBundle, hashFile } from './inventory.js';
import { installHook } from './session-hook.js';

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
  writeCommandStubs();
  if (sessionHook) installHook();
  logLine({ event: 'setup', case: 'A', machine: machineName, repo: repoUrl });
}

export async function setupCaseB({ repoUrl, machineName, sessionHook }) {
  if (configExists()) {
    throw new Error('config already exists — use setupCaseC to re-setup');
  }
  mkdirSync(syncDir(), { recursive: true });
  await cloneRepo(repoUrl, storeDir());

  const cluster = loadCluster(storeDir());
  if (cluster.machines.includes(machineName)) {
    throw new Error(`machine name "${machineName}" already registered in cluster`);
  }
  cluster.machines = [...cluster.machines, machineName];
  writeCluster(storeDir(), cluster);

  let cat = loadCatalog(storeDir());
  const skills = scanSkills();
  const commands = scanCommands();
  for (const s of skills) {
    cat = upsertRow(cat, 'skills', s.name, machineName, {
      status: 'installed', version: s.version, hash: s.hash,
    });
  }
  for (const c of commands) {
    cat = upsertRow(cat, 'commands', c.name, machineName, {
      status: 'installed', version: null, hash: c.hash,
    });
  }
  for (const kind of ['skills', 'commands']) {
    for (const row of Object.values(cat[kind])) {
      if (row.machines[machineName]) continue;
      row.machines[machineName] = { status: 'absent', version: null, hash: null };
    }
  }
  writeCatalog(storeDir(), cat);

  await commit(storeDir(), `feat: join cluster as ${machineName}`, 'all');
  await push(storeDir());

  const role = roleFromMode(cluster.mode, cluster.master_machine, machineName);

  writeConfig({
    schema_version: 1,
    machine_name: machineName,
    role,
    cluster_repo_url: repoUrl,
    store_path: storeDir(),
    session_start_hook_enabled: !!sessionHook,
  });
  writeCommandStubs();
  if (sessionHook) installHook();

  installBaselineItems(cat, machineName);
  logLine({ event: 'setup', case: 'B', machine: machineName });
}

export function installBaselineItems(cat, machineName) {
  for (const [name, row] of Object.entries(cat.skills)) {
    if (row.disposition !== 'baseline') continue;
    const src = join(storeDir(), 'skills', name);
    const dst = join(skillsDir(), name);
    if (existsSync(src)) {
      mkdirSync(dst, { recursive: true });
      cpSync(src, dst, { recursive: true, force: true });
      row.machines[machineName] = {
        status: 'installed',
        version: row.canonical_version,
        hash: hashBundle(dst),
      };
    }
  }
  for (const [name, row] of Object.entries(cat.commands)) {
    if (row.disposition !== 'baseline') continue;
    const src = join(storeDir(), 'commands', `${name}.md`);
    const dst = join(commandsDir(), `${name}.md`);
    if (existsSync(src)) {
      mkdirSync(commandsDir(), { recursive: true });
      copyFileSync(src, dst);
      row.machines[machineName] = {
        status: 'installed',
        version: null,
        hash: hashFile(dst),
      };
    }
  }
  writeCatalog(storeDir(), cat);
}

export function writeCommandStubs() {
  const dir = commandsDir();
  mkdirSync(dir, { recursive: true });
  const stubs = {
    'sync-setup.md':       '---\nname: sync-setup\n---\n\nRun claude-sync setup.\n\n```bash\nnode "$(npm root -g)/claude-sync/run.js" setup\n```\n',
    'sync-pull.md':        '---\nname: sync-pull\n---\n\nRun claude-sync pull.\n\n```bash\nnode "$(npm root -g)/claude-sync/run.js" pull\n```\n',
    'sync-push.md':        '---\nname: sync-push\n---\n\nRun claude-sync push.\n\n```bash\nnode "$(npm root -g)/claude-sync/run.js" push\n```\n',
    'sync-status.md':      '---\nname: sync-status\n---\n\nRun claude-sync status.\n\n```bash\nnode "$(npm root -g)/claude-sync/run.js" status\n```\n',
    'sync-consolidate.md': '---\nname: sync-consolidate\n---\n\nRun claude-sync consolidate.\n\n```bash\nnode "$(npm root -g)/claude-sync/run.js" consolidate\n```\n',
    'sync-coms.md':        '---\nname: sync-coms\n---\n\nSend/read coms.\n\n```bash\nnode "$(npm root -g)/claude-sync/run.js" coms "$@"\n```\n',
  };
  for (const [name, body] of Object.entries(stubs)) {
    writeFileSync(join(dir, name), body, 'utf8');
  }
}

export async function setupCaseC() {
  if (!configExists()) {
    throw new Error('no config — run setupCaseA or setupCaseB first');
  }
  const cfg = readConfig();
  if (!existsSync(storeDir())) {
    await cloneRepo(cfg.cluster_repo_url, storeDir());
  }
  writeCommandStubs();
  if (cfg.session_start_hook_enabled) installHook();
  logLine({ event: 'setup', case: 'C', machine: cfg.machine_name });
}
