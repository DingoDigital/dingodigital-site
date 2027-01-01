// What the projects wrote in their own notes lately: lessons nobody sent. For the hub's weekly round.
//   node tool/learned.mjs [days, 8 by default]
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const projects = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../docs/projects.json'), 'utf8')), days = Number(process.argv[2]) || 8;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'learned-')), run = (...a) => { try { return execFileSync('git', a, {stdio: ['ignore', 'pipe', 'ignore'], timeout: 90000, maxBuffer: 1 << 26}).toString().trim(); } catch { return null; } };
const notes = ['CLAUDE.md', 'docs/NOTES.md', 'docs/DEVELOPMENT.md', 'docs/dev', 'docs/PIPELINE.md'];
try {
  for (const p of projects) {
    if (p.repo === 'DingoDigital/dingodigital-site') continue;
    const dir = path.join(tmp, p.name), git = (...a) => run('-C', dir, ...a);
    console.log(`\n== ${p.name}`);
    if (run('clone', '-q', '--bare', '--filter=blob:none', 'https://github.com/' + p.repo, dir) === null) { console.log("can't be read"); continue; }
    const head = git('for-each-ref', '--sort=-committerdate', '--count=1', '--format=%(refname:short)', 'refs/heads'), old = git('rev-list', '-1', `--before=${days} days ago`, head);
    const lines = old && git('diff', '-U0', '-w', old, head, '--', ...notes)?.split('\n').filter(l => /^\+[^+]/.test(l) && l.length > 30 || l.startsWith('+++')).map(l => l.startsWith('+++') ? '  [' + l.slice(6) + ']' : l.slice(1));
    console.log(!old ? `younger than ${days} days: read its notes whole` : lines?.length ? lines.join('\n') : 'nothing new in its notes');
  }
} finally { fs.rmSync(tmp, {recursive: true, force: true}); }
