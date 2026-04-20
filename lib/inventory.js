import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';
import yaml from 'js-yaml';
import { skillsDir, commandsDir } from './paths.js';

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

export function hashBundle(dirPath) {
  const files = walk(dirPath)
    .map((full) => ({ rel: relative(dirPath, full).split(sep).join('/'), full }))
    .sort((a, b) => a.rel.localeCompare(b.rel));
  const h = createHash('sha256');
  for (const { rel, full } of files) {
    h.update(rel);
    h.update(Buffer.from([0]));
    h.update(readFileSync(full));
  }
  return `sha256:${h.digest('hex')}`;
}

export function hashFile(filePath) {
  const h = createHash('sha256');
  h.update(readFileSync(filePath));
  return `sha256:${h.digest('hex')}`;
}

function readVersionFromSkillMd(skillMdPath) {
  if (!existsSync(skillMdPath)) return null;
  const body = readFileSync(skillMdPath, 'utf8');
  const m = body.match(/^---\s*\n([\s\S]*?)\n---/);
  if (!m) return null;
  try {
    const fm = yaml.load(m[1]);
    return fm && fm.version ? String(fm.version) : null;
  } catch { return null; }
}

export function scanSkills() {
  const root = skillsDir();
  if (!existsSync(root)) return [];
  const out = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillPath = join(root, entry.name);
    const version = readVersionFromSkillMd(join(skillPath, 'SKILL.md'));
    out.push({
      name: entry.name,
      path: skillPath,
      version,
      hash: hashBundle(skillPath),
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export function scanCommands() {
  const root = commandsDir();
  if (!existsSync(root)) return [];
  const out = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const name = entry.name.slice(0, -3);
    const full = join(root, entry.name);
    out.push({ name, path: full, hash: hashFile(full) });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
