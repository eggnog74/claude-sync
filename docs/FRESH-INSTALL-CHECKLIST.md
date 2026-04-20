# Fresh-Install Checklist

What a new machine should need to do to join a claude-sync cluster.

## Prerequisites
- [ ] Node.js 20+ installed (`node --version`)
- [ ] git installed and configured (`git config --global user.email`)
- [ ] `gh` CLI installed + authed IF creating a new cluster repo (`gh auth status`)
- [ ] Claude Code installed

## First machine (Case A)

1. Clone this repo: `git clone <claude-sync-repo-url> && cd claude-sync`
2. `npm install`
3. Open Claude Code in this directory.
4. Run: `/sync-setup --repo-url <new-cluster-repo-url> --machine-name <name> --mode master --master-machine <name>`
5. Verify: `/sync-status` shows 0 drift / 0 pending / 0 missing.
6. Verify: `~/.claude-sync/config.yml` exists and has `role: master`.

## Joining machine (Case B)

1. Clone this repo, `npm install`, open Claude Code in the directory.
2. Run: `/sync-setup --repo-url <cluster-repo-url> --machine-name <name>`
3. Verify: skills and commands promoted to baseline are now present locally.
4. Verify: `/sync-status` is clean.

## Troubleshooting

- `config already exists` — use Case C (`/sync-setup --case C`).
- `push failed (likely non-ff)` — run `/sync-pull`, resolve any drift, retry push.
- Coms file shows git conflict markers — resolve manually, then `/sync-push`.

## Smoke test

On any machine: `/sync-coms send <other-machine> hello`. Switch machines, `/sync-coms read`, confirm message.
