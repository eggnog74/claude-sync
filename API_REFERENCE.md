# claude-sync — API Reference

## CLI

### `claude-sync setup`
Flags: `--repo-url`, `--machine-name`, `--mode master|collaborative`, `--master-machine`, `--case A|B|C`, `--session-hook true|false`.
Exit: 0 ok, 1 error, 2 bad usage.

### `claude-sync pull`
Flags: `--quiet`, `--nag`.
Exit: 0 ok; 1 error.

### `claude-sync push`
Flags: `--message <msg>`.
Exit: 0 ok; 1 error; non-ff causes exit 1 with instruction to pull.

### `claude-sync status`
Flags: `--quiet`.
Exit: 0 always.

### `claude-sync consolidate`
Flags: `--dry-run`, `--no-push`.
Interactive prompts read from stdin.

### `claude-sync coms <send|read|read-and-execute> [args]`
- `send <to> <body...>` — appends entry, pushes
- `read` — prints entries
- `read-and-execute` — prints + exit 42 so caller knows to act

## Schemas

### `~/.claude-sync/config.yml`
```yaml
schema_version: 1
machine_name: desktop
role: master | follower | peer
cluster_repo_url: <url>
store_path: <absolute path>
session_start_hook_enabled: true | false
```

### Sync repo `cluster.yml`
```yaml
schema_version: 1
mode: master | collaborative
master_machine: <name> | null
machines: [<name>, ...]
```

### Sync repo `catalog.yml`
```yaml
schema_version: 1
skills:
  <name>:
    disposition: baseline | pending-review | machine-local
    canonical_version: <str> | null
    canonical_hash: sha256:<hex> | null
    canonical_source: <machine> | null
    machines:
      <machine>:
        status: installed | absent
        version: <str> | null
        hash: sha256:<hex> | null
commands:
  <name>:
    # same shape, version usually null
```

### Coms entry format (`coms/chat.md`)
```
## <ISO8601 ts> — from:<machine> to:<machine> — id:<uuid>
<body>
---
```

### Log format (`~/.claude-sync/logs/<date>.log`)
JSON lines, `{ ts, event, ...extra }`.
