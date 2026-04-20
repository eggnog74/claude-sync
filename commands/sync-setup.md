---
name: sync-setup
description: Set up claude-sync on this machine. First machine = Case A. Joining cluster = Case B.
---

Run claude-sync setup. Provide arguments via flags:

- `--repo-url <url>` (required)
- `--machine-name <name>` (required)
- `--mode master|collaborative` (Case A only)
- `--master-machine <name>` (Case A, master mode)
- `--case A|B|C` (usually auto-detected)

```bash
node "$CLAUDE_SYNC_HOME/run.js" setup "$@"
```
