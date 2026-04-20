import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { logsDir } from './paths.js';

export function logLine(event) {
  mkdirSync(logsDir(), { recursive: true });
  const date = new Date().toISOString().slice(0, 10);
  const p = join(logsDir(), `${date}.log`);
  const line = JSON.stringify({ ts: new Date().toISOString(), ...event }) + '\n';
  appendFileSync(p, line, 'utf8');
}
