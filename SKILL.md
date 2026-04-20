---
name: claude-sync
description: N-machine sync for Claude Code — keep skills, slash commands, and coms in lockstep across machines via a single git repo. Install once per machine, then every machine runs `/sync-pull`, `/sync-push`, `/sync-status`, `/sync-consolidate`, `/sync-coms`.
version: 0.1.0
---

# claude-sync

**Trigger when:** the user wants to sync Claude Code skills, slash commands, or coms across multiple machines; mentions "sync my skills", "send a message to my other machine", "cluster", "catalog", "drift", or asks to set up machine-to-machine coordination.

## What it does

- Tracks which skills + slash commands each machine has installed, at which version, with content hashes.
- Supports two modes: **master** (one machine gates baseline changes) and **collaborative** (any machine promotes).
- Detects drift when the same baseline item has different content on different machines.
- Replaces ad-hoc OneDrive or dropbox-based coms with a git-backed `coms/chat.md`.

## Setup

On the first machine: `/sync-setup --repo-url <url> --machine-name <name> --mode master|collaborative --master-machine <name>`

On subsequent machines: `/sync-setup --repo-url <url> --machine-name <name>`

## Daily usage

- `/sync-pull` at session start (also runs as a SessionStart hook by default).
- `/sync-push` after adding or editing a skill/command you want shared.
- `/sync-status` any time — read-only report.
- `/sync-consolidate` when pending-review or drift needs resolving.
- `/sync-coms send <machine> <body>` — message another machine.

## See also

Full spec: `2026-04-20-claude-sync-design.md`. API reference: `API_REFERENCE.md`.
