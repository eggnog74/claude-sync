# claude-sync

N-machine sync for Claude Code. Keep skills, slash commands, and machine-to-machine coms in lockstep across multiple machines via a single git repository.

## What is it?

`claude-sync` tracks which skills and slash commands each machine has installed (with versions and content hashes), detects drift when the same skill has different versions or content on different machines, and provides workflows to resolve conflicts. It also replaces ad-hoc message passing with git-backed `coms/chat.md`.

## Install

```bash
npm install -g @eggnog74/claude-sync
```

Then run setup on your first machine:

```bash
/sync-setup --repo-url <url> --machine-name desktop --mode master --master-machine desktop
```

On subsequent machines, join the cluster:

```bash
/sync-setup --repo-url <url> --machine-name mini
```

## Quickstart

### First machine (master mode)

Initialize the sync repo, set yourself as the canonical source for changes, and enable the session-start hook:

```bash
/sync-setup --repo-url https://github.com/you/claude-sync-cluster \
  --machine-name desktop \
  --mode master \
  --master-machine desktop
```

### Subsequent machines (follower mode)

Join the existing cluster. The setup reads `cluster.yml` from the repo and adopts the configured master:

```bash
/sync-setup --repo-url https://github.com/you/claude-sync-cluster \
  --machine-name mini
```

### Daily workflow

At session start (automatic via hook or manual):

```bash
/sync-pull
```

After adding or editing a skill you want shared:

```bash
/sync-push --message "add skill: foo"
```

Check drift or pending changes:

```bash
/sync-status
```

Resolve conflicts and promote changes:

```bash
/sync-consolidate
```

Send a message to another machine:

```bash
/sync-coms send mini "Update the credentials file on your end"
```

## Troubleshooting

### Non-fast-forward push

If `/sync-push` fails with "non-ff", another machine has pushed meanwhile. Pull first:

```bash
/sync-pull
/sync-push --message "..."
```

### Coms conflict

If two machines try to append to `coms/chat.md` simultaneously, `git pull` will flag a conflict. Resolve by editing `coms/chat.md`, then commit and push.

### Corrupted catalog

If `catalog.yml` becomes unparseable, restore from git history:

```bash
cd ~/.claude-sync/store && git log --oneline catalog.yml | head -5
```

Then reset to a known-good commit if needed.

### Missing bundle

If a skill is marked installed in the catalog but the file is missing from the local bundle, run:

```bash
/sync-pull --nag
```

This will alert you to missing or stale bundles.

## Relationship to claude-ops

`claude-sync` supersedes the prior ad-hoc `claude-ops` repo pattern. Where `claude-ops` required manual git push/pull and merging of skill directories, `claude-sync` automates conflict detection, versioning, and coms via structured schemas. Both are Git-backed; `claude-sync` is the publishable, version-controlled approach.

## Known limitations

- Phase 7.2 will expand this section with conflict resolution edge cases, multi-master reconciliation, and network partition behavior.
- Coms are stored in plaintext; encryption will be added in a later release.
- The catalog assumes skills are versioned; unversioned skills will be treated as machine-local.

## See also

- Full spec: [`2026-04-20-claude-sync-design.md`](2026-04-20-claude-sync-design.md)
- API reference: [`API_REFERENCE.md`](API_REFERENCE.md)
- CLI commands: Run `/sync-help` for full command-line reference
