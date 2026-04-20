---
name: sync-coms
description: Send, read, or read-and-execute coms entries.
---

Usage:

- Send: `/sync-coms send <to> <body...>`
- Read: `/sync-coms read`
- Read + execute: `/sync-coms read-and-execute`

```bash
node "$CLAUDE_SYNC_HOME/run.js" coms "$@"
```
