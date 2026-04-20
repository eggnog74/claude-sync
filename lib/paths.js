import { homedir } from 'node:os';
import { join } from 'node:path';

export function homeDir() {
  return process.env.HOME || process.env.USERPROFILE || homedir();
}

export function claudeDir() { return join(homeDir(), '.claude'); }
export function syncDir() { return join(homeDir(), '.claude-sync'); }
export function skillsDir() { return join(claudeDir(), 'skills'); }
export function commandsDir() { return join(claudeDir(), 'commands'); }
export function storeDir() { return join(syncDir(), 'store'); }
export function configPath() { return join(syncDir(), 'config.yml'); }
export function settingsPath() { return join(claudeDir(), 'settings.json'); }
export function logsDir() { return join(syncDir(), 'logs'); }
