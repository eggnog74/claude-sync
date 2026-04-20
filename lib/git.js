import { simpleGit } from 'simple-git';

const DEFAULT_AUTHOR = { name: 'claude-sync', email: 'claude-sync@local' };

function g(dir) {
  return simpleGit(dir).env({
    GIT_AUTHOR_NAME: DEFAULT_AUTHOR.name,
    GIT_AUTHOR_EMAIL: DEFAULT_AUTHOR.email,
    GIT_COMMITTER_NAME: DEFAULT_AUTHOR.name,
    GIT_COMMITTER_EMAIL: DEFAULT_AUTHOR.email,
  });
}

export async function cloneRepo(url, dest) {
  await simpleGit().clone(url, dest);
  await g(dest).addConfig('user.name', DEFAULT_AUTHOR.name);
  await g(dest).addConfig('user.email', DEFAULT_AUTHOR.email);
}

export async function ffPull(repoDir) {
  const res = await g(repoDir).pull(['--ff-only']);
  return res;
}

export async function push(repoDir) {
  try {
    const res = await g(repoDir).push();
    return res;
  } catch (e) {
    throw new Error(`push failed (likely non-ff, pull and retry): ${e.message}`);
  }
}

export async function commit(repoDir, message, files = 'all') {
  const gg = g(repoDir);
  if (files === 'all') {
    await gg.add(['-A']);
  } else {
    await gg.add(files);
  }
  const res = await gg.commit(message);
  return res;
}

export async function status(repoDir) {
  const s = await g(repoDir).status();
  return {
    ahead: s.ahead,
    behind: s.behind,
    staged: s.staged,
    unstaged: [...s.modified, ...s.deleted, ...s.not_added].filter(
      (p) => !s.staged.includes(p),
    ),
    untracked: s.not_added,
    current: s.current,
  };
}

export async function currentBranch(repoDir) {
  return (await g(repoDir).status()).current;
}
