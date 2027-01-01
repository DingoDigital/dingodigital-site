// Where every Dingo Digital project stands, read live from GitHub and the web.
//   node tool/status.mjs          (docs/projects.json is the list)
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..'), projects = JSON.parse(fs.readFileSync(path.join(root, 'docs/projects.json'), 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'status-'));
const run = (cmd, args) => { try { return execFileSync(cmd, args, {stdio: ['ignore', 'pipe', 'ignore'], timeout: 90000}).toString().trim(); } catch { return null; } };
const ids = text => (text ?? '').match(/^- \*\*[^*]+\*\*/gm) ?? [];
const hub = ids(fs.readFileSync(path.join(root, 'docs/method/CHANGES.md'), 'utf8'));
try {
  for (const p of projects) {
    const dir = path.join(tmp, p.repo.replace('/', '-')), git = (...a) => run('git', ['-C', dir, ...a]);
    console.log(`\n${p.name}: ${p.what}`);
    if (run('git', ['clone', '-q', '--bare', '--filter=blob:none', 'https://github.com/' + p.repo, dir]) === null) console.log("  repo can't be read");
    else {
      const version = b => git('show', b + ':pubspec.yaml')?.match(/^version: *(\S+)/m)?.[1] ?? git('show', b + ':package.json')?.match(/"version": *"([^"]+)"/)?.[1] ?? '';
      const line = b => `${version(b)} ${git('log', '-1', '--format=%cs "%s"', b).slice(0, 110)}`.trim();
      const branches = git('for-each-ref', '--sort=-committerdate', '--format=%(refname:short)', 'refs/heads').split('\n');
      const main = branches.includes('main') ? 'main' : null;
      console.log(main ? `  main     ${line(main)}` : '  main     none yet');
      // The newest branch holding work that main doesn't have.
      const ahead = branches.find(b => b !== main && (!main || Number(git('rev-list', '--count', `${main}..${b}`)) > 0 && git('log', '-1', '--format=%ct', b) > git('log', '-1', '--format=%ct', main)));
      if (ahead) console.log(`  waiting  ${line(ahead)} (${main ? git('rev-list', '--count', `${main}..${ahead}`) + ' commits not on main, ' : ''}${ahead})`);
      const theirs = ids(git('show', `${main ?? ahead}:docs/method/CHANGES.md`));
      if (p.repo !== 'DingoDigital/dingodigital-site') console.log('  method   ' + (theirs.length ? `${hub.filter(i => !theirs.includes(i)).length} entries behind the hub, ${theirs.filter(i => !hub.includes(i)).length} the hub lacks` : 'no copy'));
      // What every session reads first has to stay small.
      const long = [['CLAUDE.md', 9000], ['docs/method/METHOD.md', 5000], ['docs/method/LESSONS.md', 2000], ...['testing', 'builds', 'flutter', 'web', 'online'].map(l => [`docs/method/lessons/${l}.md`, 9000]), ['docs/method/planner/README.md', 11000], ['docs/method/README.md', 5000]].map(([f, max]) => [f, git('show', `${main ?? ahead}:${f}`)?.length ?? 0, max]).filter(([, n, max]) => n > max);
      for (const [f, n, max] of long) console.log(`  long     ${f}: ${n} characters, aim for under ${max}`);
    }
    for (const s of p.sites) { const code = run('curl', ['-s', '-o', '/dev/null', '-m', '15', '-w', '%{http_code} %{redirect_url}', `https://${s}/`]); console.log(`  site     ${s}: ${code ?? "doesn't answer"}`); }
    console.log(`  session  ${p.session}`);
  }
  console.log('\nWays into the apps (public/go.js)\n  ' + (run('node', [path.join(root, 'tool/arrivals.mjs')]) ?? 'could not be checked').replaceAll('\n', '\n  '));
} finally { fs.rmSync(tmp, {recursive: true, force: true}); }
