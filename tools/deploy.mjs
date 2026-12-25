// Publish dist/ to the gh-pages branch, which GitHub Pages serves.
// Run `npm run deploy` (it builds first). The branch holds only the latest
// build, so it is replaced on every deploy, plus the scripts of the ones before
// for another hour: somebody may be loading them, or hold the old page, which
// GitHub Pages lets browsers keep for ten minutes. builds.json says which
// scripts are current (0) and when the others were replaced.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const git = (args, cwd = root) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();

if (!fs.existsSync(path.join(dist, 'index.html'))) throw Error('Run `npm run build` first.');
const remote = process.env.DEPLOY_REMOTE || git(['remote', 'get-url', 'origin']);
const commit = git(['rev-parse', '--short', 'HEAD']);
const name = process.env.GIT_AUTHOR_NAME || git(['config', 'user.name']);
const email = process.env.GIT_AUTHOR_EMAIL || git(['config', 'user.email']);

const KEEP = 60 * 60 * 1000, now = Date.now();
const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-')), assets = path.join(stage, 'assets');
// Brings the scripts of earlier builds that are still wanted.
function keepOld(builds) {
  try { git(['fetch', '-q', '--depth', '1', remote, 'gh-pages'], stage) } catch { return console.log('No earlier build to keep.') }
  const list = git(['ls-tree', '--name-only', 'FETCH_HEAD', 'assets/'], stage).split('\n').filter(Boolean).map(f => path.posix.basename(f));
  let was = {};
  try { was = JSON.parse(git(['show', 'FETCH_HEAD:builds.json'], stage)) } catch { /* the first time */ }
  const old = list.filter(f => !(f in builds) && now - (was[f] || now) < KEEP);
  for (const f of old) {
    fs.writeFileSync(path.join(assets, f), execFileSync('git', ['show', 'FETCH_HEAD:assets/' + f], { cwd: stage, maxBuffer: 2 ** 28 }));
    builds[f] = was[f] || now
  }
  console.log(`Kept ${old.length} files of earlier builds.`)
}
try {
  fs.cpSync(dist, stage, { recursive: true, filter: f => path.basename(f) !== '.git' });
  git(['init', '-q', '-b', 'gh-pages'], stage);
  const builds = Object.fromEntries(fs.readdirSync(assets).map(f => [f, 0]));
  keepOld(builds);
  fs.writeFileSync(path.join(stage, 'builds.json'), JSON.stringify(builds));
  git(['-c', 'core.autocrlf=false', 'add', '-A'], stage);
  git(['-c', `user.name=${name}`, '-c', `user.email=${email}`, 'commit', '-q', '-m', `Deploy ${commit}`], stage);
  git(['push', '-q', '--force', remote, 'gh-pages'], stage);
  console.log(`Deployed ${commit} to gh-pages.`);
} finally {
  fs.rmSync(stage, { recursive: true, force: true });
}
