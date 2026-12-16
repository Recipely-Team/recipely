/**
 * Merged branches go, everything else stays.
 *
 * Runs the real script against throwaway git repositories on disk: the cost of a
 * mistake here is someone's unmerged work, or main and dev themselves.
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const SCRIPT = path.join(__dirname, '..', 'delete-merged-branches.sh');
const ENV = {
  PATH: process.env.PATH,
  HOME: os.tmpdir(),
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@example.com',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@example.com',
};

describe('delete-merged-branches.sh', () => {
  let root;
  let work;

  const git = (...args) => execFileSync('git', args, { cwd: work, env: ENV, encoding: 'utf8', stdio: 'pipe' }).trim();
  const commit = (message) => git('commit', '-q', '--allow-empty', '-m', message);
  const run = (...args) => execFileSync('bash', [SCRIPT, ...args], { cwd: work, env: ENV, encoding: 'utf8', stdio: 'pipe' });
  const remoteBranches = () =>
    git('ls-remote', '--heads', 'origin')
      .split('\n')
      .map((line) => line.split('refs/heads/')[1])
      .sort();
  /** A branch off dev with one commit of its own, on the remote too. */
  const branch = (name) => {
    git('checkout', '-q', '-b', name, 'dev');
    commit(name);
    git('push', '-q', 'origin', name);
    return git('rev-parse', 'HEAD');
  };

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'branch-cleanup-'));
    work = path.join(root, 'work');
    fs.mkdirSync(work);
    execFileSync('git', ['init', '-q', '--bare', path.join(root, 'remote.git')], { env: ENV });
    git('init', '-q');
    git('checkout', '-q', '-b', 'main');
    commit('first');
    git('branch', 'dev');
    git('remote', 'add', 'origin', path.join(root, 'remote.git'));
    git('push', '-q', 'origin', 'main', 'dev');
  });

  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  it('deletes the branch of a merged pull request and nothing else', () => {
    const head = branch('feat/done');
    branch('feat/open');
    run('pr', 'feat/done', head);
    expect(remoteBranches()).toEqual(['dev', 'feat/open', 'main']);
  });

  it('keeps a branch that got new commits after its merge', () => {
    const head = branch('feat/done');
    commit('later work');
    git('push', '-q', 'origin', 'feat/done');
    run('pr', 'feat/done', head);
    expect(remoteBranches()).toContain('feat/done');
  });

  it('is fine with a branch that is already gone', () => {
    expect(run('pr', 'feat/gone', git('rev-parse', 'dev'))).toContain('No merged branch to delete');
  });

  it.each(['main', 'dev'])('never deletes %s, as on a release pull request', (name) => {
    run('pr', name, git('rev-parse', name));
    expect(remoteBranches()).toEqual(['dev', 'main']);
  });

  it('after a push to dev, deletes what was merged by hand and keeps open and empty branches', () => {
    const before = git('rev-parse', 'dev');
    branch('feat/one');
    branch('feat/two');
    branch('feat/open');
    git('checkout', '-q', 'dev');
    git('merge', '-q', '--no-ff', '-m', 'merge one', 'feat/one');
    git('merge', '-q', '--no-ff', '-m', 'merge two', 'feat/two');
    commit('straight on dev');
    git('push', '-q', 'origin', 'dev', 'dev:refs/heads/feat/empty', 'dev~1:refs/heads/feat/empty-older');
    run('push', before, git('rev-parse', 'dev'));
    expect(remoteBranches()).toEqual(['dev', 'feat/empty', 'feat/empty-older', 'feat/open', 'main']);
  });

  it('does nothing when the push has no readable range', () => {
    branch('feat/open');
    run('push', '0'.repeat(40), git('rev-parse', 'dev'));
    expect(remoteBranches()).toEqual(['dev', 'feat/open', 'main']);
  });
});
