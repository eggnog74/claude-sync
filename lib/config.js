import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import yaml from 'js-yaml';
import { configPath } from './paths.js';

const REQUIRED = [
  'schema_version',
  'machine_name',
  'role',
  'cluster_repo_url',
  'store_path',
  'session_start_hook_enabled',
];

export function configExists() {
  return existsSync(configPath());
}

export function readConfig() {
  if (!configExists()) throw new Error(`config not found at ${configPath()}`);
  return yaml.load(readFileSync(configPath(), 'utf8'));
}

export function writeConfig(cfg) {
  for (const field of REQUIRED) {
    if (cfg[field] === undefined) throw new Error(`missing required config field: ${field}`);
  }
  if (!['master', 'follower', 'peer'].includes(cfg.role)) {
    throw new Error(`invalid role: ${cfg.role}`);
  }
  mkdirSync(dirname(configPath()), { recursive: true });
  writeFileSync(configPath(), yaml.dump(cfg), 'utf8');
}
