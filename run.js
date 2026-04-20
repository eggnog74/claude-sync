#!/usr/bin/env node
import mri from 'mri';
import { setupCaseA, setupCaseB, setupCaseC } from './lib/setup.js';
import { configExists, readConfig } from './lib/config.js';
import { pull } from './lib/pull.js';
import { push } from './lib/push.js';
import { status } from './lib/status.js';
import { consolidate } from './lib/consolidate.js';
import { appendEntry, readEntries } from './lib/coms.js';
import { storeDir } from './lib/paths.js';

const argv = mri(process.argv.slice(2), {
  boolean: ['quiet', 'nag', 'dry-run', 'no-push'],
  alias: { q: 'quiet' },
});
const [sub, ...rest] = argv._;

async function main() {
  switch (sub) {
    case 'setup': return runSetup(argv);
    case 'pull':  return pull({ quiet: argv.quiet, nag: argv.nag });
    case 'push':  return push({ message: argv.message });
    case 'status': return status({ quiet: argv.quiet });
    case 'consolidate':
      return consolidate({ dryRun: argv['dry-run'], noPush: argv['no-push'] });
    case 'coms': return runComs(rest);
    default:
      console.error(`usage: claude-sync <setup|pull|push|status|consolidate|coms>`);
      process.exitCode = 2;
  }
}

async function runSetup(argv) {
  if (argv.case === 'C' || configExists()) return setupCaseC();
  if (argv.case === 'B') return setupCaseB({
    repoUrl: argv['repo-url'],
    machineName: argv['machine-name'],
    sessionHook: argv['session-hook'] !== false,
  });
  return setupCaseA({
    repoUrl: argv['repo-url'],
    machineName: argv['machine-name'],
    mode: argv.mode,
    masterMachine: argv['master-machine'],
    sessionHook: argv['session-hook'] !== false,
  });
}

function runComs(rest) {
  const [op, ...args] = rest;
  if (op === 'send') {
    const [to, ...bodyParts] = args;
    const cfg = readConfig();
    const id = appendEntry(storeDir(), cfg.machine_name, to, bodyParts.join(' '));
    console.log(`sent id=${id}`);
    return;
  }
  if (op === 'read' || op === 'read-and-execute') {
    const entries = readEntries(storeDir());
    for (const e of entries) {
      console.log(`--- ${e.ts} — from:${e.from} to:${e.to} — id:${e.id}\n${e.body}`);
    }
    if (op === 'read-and-execute') process.exitCode = 42;
    return;
  }
  console.error('usage: coms <send <to> <body...> | read | read-and-execute>');
  process.exitCode = 2;
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
