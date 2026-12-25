#!/usr/bin/env node
// Makes a project's planner ready to publish:  node docs/method/planner/make.mjs     (reads project.json, or --name "Night Garden")
// Writes build/planner/index.html and build/planner/steps.json; the calls to make are printed. README.md: what the data means.
import fs from 'node:fs';
import path from 'node:path';
const at = process.argv.indexOf('--name'), root = process.cwd(), file = path.join(root, 'project.json'), project = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
const name = at > 0 ? process.argv[at + 1] : project.name; if (!name) { console.error('No project.json here: give --name.'); process.exit(1); }
const out = path.join(root, 'build/planner'), now = new Date().toISOString(), text = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); fs.mkdirSync(out, {recursive: true});
const page = fs.readFileSync(path.join(import.meta.dirname, 'page.html'), 'utf8').replace(/<title>[^<]*<\/title>/, () => `<title>${text(name)} planner</title>`);
fs.writeFileSync(path.join(out, 'index.html'), (/^\s*<!doctype/i.test(page) ? '' : '<!DOCTYPE html>\n') + page);
const item = (title, summary, more) => ({title, summary, area: 'App', when: 'next', status: 'idea', who: 'claude', size: 'S', at: now, claudeAt: now, ...more});
const planner = [
  {op: 'set', path: 'meta/config', data: {name: name + ' planner', areas: ['App', 'Look', 'Site', 'Data'], devices: ['Pixel', 'iPhone', 'Computer'], versions: ['0.1.0'],
    groups: [{key: 'next', name: 'Next update', blurb: 'What comes after the first version.'}, {key: 'later', name: 'Later', blurb: 'Good ideas without a date.'}]}},
  {op: 'set', path: 'items/first-look', data: item('Try the first version', 'On your phone, from the Dingo Digital app.', {status: 'check', who: 'you', order: 1})},
];
const icon = path.join(root, 'icons/hub-96.png'), site = project.site;
const hub = project.id && {op: 'set', path: 'apps/' + project.id, data: {order: 50, name, what: project.about, short: '0.1.0', version: '0.1.0', released: 'Anyone with the address', links: site ? [{label: site, url: `https://${site}/`, ok: true}] : [], session: '<this session’s title>', planner: '<the planner’s link>', counts: {try: 1, questions: 0, bugs: 0, go: 0}, waits: [], checkedAt: '<now, UTC>',
  ...(fs.existsSync(icon) ? {icon: 'data:image/png;base64,' + fs.readFileSync(icon).toString('base64')} : {})}};
fs.writeFileSync(path.join(out, 'steps.json'), JSON.stringify({planner, hub}, null, 1));
console.log(`${name} planner, in build/planner/.
1. publish_files: index.html from build/planner/index.html, title "${name} planner", icon "checklist".
2. declare_capabilities: {"db":{},"user":{},"assets":{},"dictation":{}}
3. db_write on it: \`planner\` in steps.json, plus an items/ doc for each thing left out of the first version.
4. Its link goes in CLAUDE.md.${hub ? `
5. Once the site is live: db_write \`hub\` in steps.json to the hub page (slug 8c47e07f-abb0-4a0e-b792-8def0a10bcd8), blanks filled in. That gives it a tab there, planner included.` : ''}`);
