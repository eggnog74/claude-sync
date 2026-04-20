import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { settingsPath } from './paths.js';

function runJsPath() {
  return resolve(fileURLToPath(import.meta.url), '..', '..', 'run.js');
}

function hookCommand() {
  return `node "${runJsPath()}" pull --quiet --nag`;
}

function readSettings() {
  if (!existsSync(settingsPath())) return {};
  try { return JSON.parse(readFileSync(settingsPath(), 'utf8')); }
  catch { return {}; }
}

function writeSettings(s) {
  mkdirSync(dirname(settingsPath()), { recursive: true });
  writeFileSync(settingsPath(), JSON.stringify(s, null, 2), 'utf8');
}

export function installHook() {
  const s = readSettings();
  s.hooks = s.hooks || {};
  s.hooks.SessionStart = s.hooks.SessionStart || [];
  const cmd = hookCommand();
  const present = s.hooks.SessionStart.some((e) =>
    Array.isArray(e.hooks) && e.hooks.some((h) => h.command === cmd),
  );
  if (!present) {
    s.hooks.SessionStart.push({
      matcher: '*',
      hooks: [{ type: 'command', command: cmd }],
    });
  }
  writeSettings(s);
}

export function removeHook() {
  const s = readSettings();
  if (!s.hooks || !Array.isArray(s.hooks.SessionStart)) return;
  s.hooks.SessionStart = s.hooks.SessionStart.filter((e) =>
    !(Array.isArray(e.hooks) && e.hooks.some((h) => /claude-sync/.test(h.command) && /\bpull\b/.test(h.command))),
  );
  writeSettings(s);
}
