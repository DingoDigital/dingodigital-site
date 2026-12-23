// Counts for the hub page from saved planner lists (db_list with as_file: items, then asks if there are any).
//   node tool/planner-counts.mjs items.txt [asks.txt]      reads both the planners' and Duel's roadmap's format
import fs from 'node:fs';
const read = f => f ? fs.readFileSync(f, 'utf8').split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l)).filter(r => r.data).map(r => r.data) : [];
const items = read(process.argv[2]), asks = read(process.argv[3]), over = ['done', 'dropped', 'trash', 'parked'];
console.log(JSON.stringify({
  try: items.filter(i => ['check', 'test'].includes(i.status)).length,
  questions: asks.filter(a => !a.answer && !a.said && !a.gone).length + items.filter(i => i.question && !i.answer && !over.includes(i.status)).length,
  bugs: items.filter(i => i.kind === 'bug' && ![...over, 'check', 'test'].includes(i.status)).length,
  go: items.filter(i => i.status === 'go').length,
}));
