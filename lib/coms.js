import { readFileSync, writeFileSync, existsSync, appendFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { randomUUID } from 'node:crypto';

const comsFile = (storeDir) => join(storeDir, 'coms', 'chat.md');

const DELIM = '\n---\n';

export function appendEntry(storeDir, fromMachine, toMachine, body) {
  const p = comsFile(storeDir);
  mkdirSync(dirname(p), { recursive: true });
  const ts = new Date().toISOString();
  const id = randomUUID();
  const header = `## ${ts} — from:${fromMachine} to:${toMachine} — id:${id}\n`;
  const chunk = `${header}${body}${DELIM}`;
  if (!existsSync(p)) writeFileSync(p, chunk, 'utf8');
  else appendFileSync(p, chunk, 'utf8');
  return id;
}

export function readEntries(storeDir) {
  const p = comsFile(storeDir);
  if (!existsSync(p)) return [];
  const raw = readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  const chunks = raw.split(DELIM).map((c) => c.trim()).filter(Boolean);
  return chunks.map(parseChunk).filter(Boolean);
}

function parseChunk(chunk) {
  const lines = chunk.split('\n');
  const h = lines[0];
  const m = h.match(/^## (\S+) — from:(\S+) to:(\S+) — id:(\S+)$/);
  if (!m) return null;
  return {
    ts: m[1],
    from: m[2],
    to: m[3],
    id: m[4],
    body: lines.slice(1).join('\n'),
  };
}
