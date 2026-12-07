/* @family. — tools/checks/type-rules.js ONE WOOD CHIPPER: A QUESTION'S TYPE GIVES ITS RULE (owner, 7 Dec; docs/derive.md "One marker"): each
   row of kind `type` in data/settings/marking.json names a rule set the marker holds (a `levels` row of that name) and matches questions on the
   public cards (data/questions.json), so a paper with no mark scheme is marked by its type; every AQA 8700 Q2-Q5 has one. Where the private
   words are held (never in CI), a scheme's own levels rule that names another type is a disagreement to look into: the scheme wins on the
   card, and it is listed here. Planted: a type naming a rule set nobody holds; a type matching nothing; Q4 left without a type. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function faults(read, plant) {
  let rows = JSON.parse(read('data/settings/marking.json')); const out = [];
  if (plant === 'unheld') rows = rows.map(r => r.kind === 'type' && r.rule === 'levels p1q4' ? Object.assign({}, r, { rule: 'levels p1q9' }) : r);
  if (plant === 'nothing') rows = rows.map(r => r.kind === 'type' && r.rule === 'levels p1q4' ? Object.assign({}, r, { row: '^Q-NONE$' }) : r);
  if (plant === 'gone') rows = rows.filter(r => !(r.kind === 'type' && r.rule === 'levels p1q4'));
  const types = rows.filter(r => r.kind === 'type'), held = new Set(rows.filter(r => r.kind === 'levels').map(r => 'levels ' + r.name));
  const cards = JSON.parse(read('data/questions.json')).filter(c => c.kind === 'question'), typeOf = id => types.find(t => new RegExp(t.row).test(id));
  types.forEach(t => { if (!held.has(t.rule)) out.push('type ' + t.row + ' names ' + t.rule + ', a rule set marking.json does not hold');
    if (!cards.some(c => new RegExp(t.row).test(c.row_id))) out.push('type ' + t.row + ' matches no question'); });
  cards.filter(c => /^aqa-8700:P[12]Q[2-5]$/.test(c.spec_ref || '')).forEach(c => { if (!typeOf(c.row_id)) out.push(c.row_id + ' (' + c.spec_ref + ') has no type'); });
  let words = null; try { words = plant ? null : JSON.parse(fs.readFileSync(path.join(process.env.LIB_ROOT || ROOT, 'data-private/questions.json'), 'utf8')); } catch (e) { /* not held */ }
  if (words) Object.keys(words).forEach(id => { const t = typeOf(id), m = /rule:\s*(levels\s+\w+)/i.exec(words[id].accept || '');
    if (t && m && m[1].toLowerCase() !== t.rule) out.push(id + ': its scheme says ' + m[1] + ', its type ' + t.rule + ' (the scheme wins; look into it)'); });
  return out;
}
module.exports = { fail: 'a question type gives no rule', pass: 'every question type names a held rule set and matches its questions',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a type naming a rule set nobody holds', p: 'unheld' }, { what: 'a type matching nothing', p: 'nothing' }, { what: 'Q4 left without a type', p: 'gone' }] };
if (require.main === module) { const f = faults(p => fs.readFileSync(path.join(ROOT, p), 'utf8')); f.forEach(x => console.error('type-rules: ' + x)); console.log('type-rules: ' + (f.length ? f.length + ' fault(s)' : module.exports.pass)); }
