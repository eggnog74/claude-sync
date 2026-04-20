import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import yaml from 'js-yaml';

const CATALOG_SCHEMA = 1;
const CLUSTER_SCHEMA = 1;
const VALID_MODES = ['master', 'collaborative'];
const VALID_DISPOSITIONS = ['baseline', 'pending-review', 'machine-local'];
const VALID_STATUSES = ['installed', 'absent'];

const catalogFile = (storeDir) => join(storeDir, 'catalog.yml');
const clusterFile = (storeDir) => join(storeDir, 'cluster.yml');

export function emptyCatalog() {
  return { schema_version: CATALOG_SCHEMA, skills: {}, commands: {} };
}

export function emptyCluster(mode, masterMachine, machines) {
  return {
    schema_version: CLUSTER_SCHEMA,
    mode,
    master_machine: mode === 'master' ? masterMachine : null,
    machines,
  };
}

export function loadCatalog(storeDir) {
  const p = catalogFile(storeDir);
  if (!existsSync(p)) throw new Error(`catalog.yml not found at ${p}`);
  const cat = yaml.load(readFileSync(p, 'utf8'));
  validateCatalog(cat);
  return cat;
}

export function writeCatalog(storeDir, cat) {
  validateCatalog(cat);
  writeFileSync(catalogFile(storeDir), yaml.dump(cat), 'utf8');
}

export function loadCluster(storeDir) {
  const p = clusterFile(storeDir);
  if (!existsSync(p)) throw new Error(`cluster.yml not found at ${p}`);
  const c = yaml.load(readFileSync(p, 'utf8'));
  validateCluster(c);
  return c;
}

export function writeCluster(storeDir, cluster) {
  validateCluster(cluster);
  writeFileSync(clusterFile(storeDir), yaml.dump(cluster), 'utf8');
}

export function validateCatalog(cat) {
  if (!cat || cat.schema_version !== CATALOG_SCHEMA) {
    throw new Error(`catalog schema_version must be ${CATALOG_SCHEMA}`);
  }
  for (const kind of ['skills', 'commands']) {
    if (!cat[kind] || typeof cat[kind] !== 'object') {
      throw new Error(`catalog.${kind} must be an object`);
    }
    for (const [name, row] of Object.entries(cat[kind])) {
      if (!VALID_DISPOSITIONS.includes(row.disposition)) {
        throw new Error(`catalog.${kind}.${name}.disposition invalid: ${row.disposition}`);
      }
      for (const [m, cell] of Object.entries(row.machines || {})) {
        if (!VALID_STATUSES.includes(cell.status)) {
          throw new Error(`catalog.${kind}.${name}.machines.${m}.status invalid: ${cell.status}`);
        }
      }
    }
  }
}

export function validateCluster(c) {
  if (!c || c.schema_version !== CLUSTER_SCHEMA) {
    throw new Error(`cluster schema_version must be ${CLUSTER_SCHEMA}`);
  }
  if (!VALID_MODES.includes(c.mode)) {
    throw new Error(`cluster.mode invalid: ${c.mode}`);
  }
  if (c.mode === 'master' && !c.master_machine) {
    throw new Error('master mode requires master_machine');
  }
  if (!Array.isArray(c.machines) || c.machines.length === 0) {
    throw new Error('cluster.machines must be non-empty array');
  }
}

export function upsertRow(cat, kind, name, machineName, cell) {
  if (!VALID_STATUSES.includes(cell.status)) {
    throw new Error(`cell.status invalid: ${cell.status}`);
  }
  if (!cat[kind][name]) {
    cat[kind][name] = {
      disposition: 'pending-review',
      canonical_version: null,
      canonical_hash: null,
      canonical_source: null,
      machines: {},
    };
  }
  cat[kind][name].machines[machineName] = {
    status: cell.status,
    version: cell.version ?? null,
    hash: cell.hash ?? null,
  };
  return cat;
}

export function findDrift(cat) {
  const out = [];
  for (const kind of ['skills', 'commands']) {
    for (const [name, row] of Object.entries(cat[kind])) {
      if (row.disposition !== 'baseline') continue;
      const installedHashes = Object.entries(row.machines)
        .filter(([, c]) => c.status === 'installed')
        .map(([m, c]) => ({ machine: m, hash: c.hash }));
      if (installedHashes.length < 2) continue;
      const firstHash = installedHashes[0].hash;
      if (installedHashes.some((ih) => ih.hash !== firstHash)) {
        out.push({ kind, name, machines: installedHashes });
      }
    }
  }
  return out;
}

export function findPendingReview(cat) {
  const out = [];
  for (const kind of ['skills', 'commands']) {
    for (const [name, row] of Object.entries(cat[kind])) {
      if (row.disposition === 'pending-review') out.push({ kind, name });
    }
  }
  return out;
}

export function findMissingLocal(cat, machineName) {
  const out = [];
  for (const kind of ['skills', 'commands']) {
    for (const [name, row] of Object.entries(cat[kind])) {
      if (row.disposition !== 'baseline') continue;
      const cell = row.machines[machineName];
      if (!cell || cell.status !== 'installed') out.push({ kind, name });
    }
  }
  return out;
}

export function findUntracked(cat, machineName, installedSkills, installedCommands) {
  const out = [];
  const skillNames = new Set(Object.keys(cat.skills));
  for (const s of installedSkills) {
    if (!skillNames.has(s.name)) out.push({ kind: 'skills', name: s.name });
  }
  const cmdNames = new Set(Object.keys(cat.commands));
  for (const c of installedCommands) {
    if (!cmdNames.has(c.name)) out.push({ kind: 'commands', name: c.name });
  }
  return out;
}
