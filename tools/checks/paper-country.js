/* @family. — tools/checks/paper-country.js A PAST PAPER'S COUNTRY IS ITS MAKER'S (feature audit, 26 Dec: Edexcel 1MA1 was carded Brazil, a
   Brazilian skill pointing at its nodes, its maker given no country). Every past paper's maker (exam_board on its card) whose papers a country's
   own chain lists (data/settings/curriculum/<country>/chain.json) is that country's in SHARED_SETTINGS.curricula.boards (tools/cards-gen.js), so
   js/shell.js curriculumOf_ gives the paper that one country whatever skills point at its nodes; no maker is two countries'. Planted: the
   makers taken only from the sources that name a country (as before). because: should.true */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
function faults(plant) {
  const out = [], sf = path.join(ROOT, 'js/settings.js'); if (!fs.existsSync(sf)) return ['js/settings.js not built (node tools/build.js --fast)'];
  const SS = new Function(fs.readFileSync(sf, 'utf8') + '\nreturn SHARED_SETTINGS;')(), EC = (SS.examCountries || {}).countries || require('../lib/one-settings.js').values().examCountries.countries;
  let boards = Object.assign({}, (SS.curricula || {}).boards);
  if (plant === 'sources') { boards = {}; require('../lib/sources.js').load().list.filter(s => s.kind === 'paper' && s.country && (EC[s.country] || {}).iso).forEach(s => { boards[(s.card || {}).exam_board || s.id] = EC[s.country].iso; }); }
  const rows = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8')), spec = id => String(id).split('-').slice(0, -2).join('-'), seen = {};
  Object.keys(EC).forEach(c => { const f = path.join(ROOT, 'data/settings/curriculum', c, 'chain.json'); if (!fs.existsSync(f)) return;
    if (!EC[c].iso) out.push('the country ' + c + ' has a chain but no code (examCountries iso): its papers can be no country\'s');
    const specs = new Set((JSON.parse(fs.readFileSync(f, 'utf8')).papers || []).map(x => spec(x.paper_id)));
    rows.forEach(r => { if (!r || r.kind !== 'document' || !r.exam_board || !specs.has(spec(r.paper_id))) return;
      if (seen[r.exam_board] && seen[r.exam_board] !== c) out.push(r.exam_board + ' is the maker of two countries\' papers');
      seen[r.exam_board] = c; if (boards[r.exam_board] !== EC[c].iso && out.length < 20) out.push(r.paper_id + ' (' + r.exam_board + ') is not carded its maker\'s country, ' + c + ' (curricula.boards says ' + boards[r.exam_board] + ')'); }); });
  return [...new Set(out)];
}
module.exports = { fail: 'a past paper is carded a country other than its maker\'s', pass: 'every past paper is its maker\'s country, from that country\'s own chain',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'makers only from sources naming a country', p: 'sources' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('paper-country: ' + x)); console.log('paper-country: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
