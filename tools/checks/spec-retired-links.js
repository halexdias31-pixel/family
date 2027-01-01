/* @family. — tools/checks/spec-retired-links.js A SPEC POINT LINKS NO RETIRED SET (owner, 30 Dec: "we're not doing physics and maths tutor or
   first class maths or access tuition"; 1 Jan: 85 links from Edexcel 1MA1's points to retired First Class Maths questions, 48 from AQA's
   sciences to Access Tuition's): no `q:` link in data/spec/*.json names a row whose paper a retired source made (tools/lib/sources.js retired,
   tools/machine-cards.js retiredIds), a card never offered. Planted: a retired row's link kept. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  const root = path.join(__dirname, '../..'), out = [], MC = require('../machine-cards.js'), ret = require('../lib/sources.js').load().retired();
  const q = JSON.parse(fs.readFileSync(path.join(root, 'data/questions.json'), 'utf8')), R = Array.isArray(q) ? q : q.rows, P = new Map(R.map(r => [r.row_id, r.paper_id]));
  const bad = []; const gone = id => P.has(id) && MC.retiredIds([{ paper_id: P.get(id) }], ret) > 0;
  const files = fs.readdirSync(path.join(root, 'data/spec')).filter(f => f.endsWith('.json')).map(f => [f, JSON.parse(fs.readFileSync(path.join(root, 'data/spec', f), 'utf8'))]);
  if (plant) { const r = R.find(x => x.paper_id && MC.retiredIds([{ paper_id: x.paper_id }], ret)); if (r) files.push(['plant.json', { points: [{ links: ['q:' + r.row_id] }] }]); }
  files.forEach(([f, s]) => (s.points || []).forEach(pt => (pt.links || []).forEach(l => { const m = /^q:(.+)/.exec(l); if (m && gone(m[1])) bad.push(f + ' ' + m[1]); })));
  if (bad.length) out.push(bad.length + ' spec link(s) to a retired source\'s row, e.g. ' + bad.slice(0, 3).join(', '));
  return out;
}
module.exports = { run, fail: 'a spec point links a retired set', pass: 'no spec point links a retired source\'s row', breaks: [{ what: 'a retired row\'s link kept', p: 'kept' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('spec-retired-links: ' + x));
  console.log('spec-retired-links: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
