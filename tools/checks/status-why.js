/* @family. — tools/checks/status-why.js EACH WITHHELD QUESTION NAMES ITS CAUSE (30 Dec: 54,701 live questions `broken`, no cause kept, the
   reader's faults countable only by paper): every place that sets a question broken does it by tools/lib/status-why.js, which keeps the first
   cause in data/question-status.json's `why`; a question set twice keeps one cause; planted. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const SITES = { 'tools/split-library.js': 1, 'tools/machine-cards.js': 6, 'tools/question-render.js': 1, 'tools/question-health.js': 1 };
const PLANTS = ['bare', 'twice', 'legacy'];
function faults(plant) {
  const out = [];
  Object.entries(SITES).forEach(([f, n]) => { let s = R(f);
    if (plant === 'bare' && f === 'tools/question-render.js') s = s.replace(/require\('\.\/lib\/status-why\.js'\)\.broken\(st, id, [^;]*\)\) n\+\+;/, "st.status[id] !== 'broken') { st.status[id] = 'broken'; n++; }");
    const bare = (s.match(/st\.status\[[^\]]+\] = 'broken'/g) || []).length, named = (s.match(/\.broken\(st, /g) || []).length;
    if (bare) out.push(f + ' sets ' + bare + ' question(s) broken without naming why');
    if (named < n) out.push(f + ' names why at ' + named + ' of its ' + n + ' places'); });
  /* NO VERDICT WITHOUT A LIVING CAUSE (31 Dec: 474 questions committed broken by the retired tools/validate-questions.js, no cause, never judged
     again, kept 98 of Edexcel Greek's 99 rows from students, 38 through their paper): the committed status names a cause for each it withholds */
  const cs = JSON.parse(R('data/question-status.json')); if (plant === 'legacy') cs.status['Q-MADE-UP-1'] = 'broken';
  const named = new Set(Object.values(cs.why || {}).flat()), bare = Object.keys(cs.status || {}).filter(id => cs.status[id] === 'broken' && !named.has(id));
  if (bare.length) out.push('data/question-status.json withholds ' + bare.length + ' question(s) with no cause (e.g. ' + bare[0] + '): a retired rule\'s verdict, never judged again');
  let lib = R('tools/lib/status-why.js');
  if (plant === 'twice') lib = lib.replace('if (!had.has(id)) {', 'if (true) {');
  const m = { exports: {} }; new Function('module', 'exports', 'require', lib)(m, m.exports, require);
  const st = { status: { a: 'broken' } }, B = m.exports.broken;
  const n1 = B(st, 'b', 'one'), n2 = B(st, 'b', 'two'); B(st, 'a', 'one');
  if (!n1 || n2) out.push('broken() does not say whether the question was newly set');
  if (JSON.stringify(st.why) !== JSON.stringify({ one: ['b', 'a'] })) out.push('a question set broken twice keeps ' + JSON.stringify(st.why) + ', not its first cause once');
  return out;
}
module.exports = { fail: 'a question is withheld with no cause kept', pass: 'every withheld question names its first cause',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: p + ' planted', p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  if (f.length) { console.error(f.join('\n')); process.exit(1); } console.log('status-why: ok'); }
