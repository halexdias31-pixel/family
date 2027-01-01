/* @family. — tools/checks/match-table.js A MATCHING TABLE'S KEY MARKS BY ITS BANDS (1 Jan: OCR H020 June 2019 Q22a, "C / B / G / F / D" with
   "Five correct answers 3 marks … Three or two correct answers 1 mark", said to judge nothing). The backend in its vm (js/mark-levels.js
   markMatchTable_, called by js/shared-mark-one.js markOne_): the letters typed in the items' order score at the band their count reaches, lower
   case and commas too; a nonsense answer is wrong, so the question is markable; a key whose letters are not its opening lines is no table.
   Planted: the bands' count words not read; markOne_ not calling it; stray letters taken for the table. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(read, tracked, plant) {
  const p = plant && plant.p, rd = read || (f => fs.readFileSync(path.join(ROOT, f), 'utf8')), out = [];
  let L = rd('js/mark-levels.js'), O = rd('js/shared-mark-one.js');
  if (p === 'words') L = L.replace('const v = markWordNum_([w.toLowerCase()], NU.words[l]); if (v != null) return v;', '');
  if (p === 'call') O = O.replace("typeof markMatchTable_ === 'function'", 'false');
  if (p === 'stray') L = L.replace('if (!m) break; letters.push(m[1]);', 'if (m) letters.push(m[1]);');
  const B = require('../lib/backend-vm.js').load({ console: { log() {}, warn() {}, error() {} }, src: { '../js/mark-levels.js': L, '../js/shared-mark-one.js': O } });
  const key = '<p>C          3     Five correct answers 3 marks</p><p>B          Four correct answers 2 marks</p><p>G          Three or two correct answers 1 mark</p><p>F</p><p>D</p>';
  const want = { 'C B G F D': [true, 3], 'c, b, g, f, d': [true, 3], 'C B G F A': [false, 2], 'C B A A A': [false, 1], 'C A A A A': [false, 0], 'zzqx 987': [false, 0] };
  Object.entries(want).forEach(([g, [ok, got]]) => { let r; try { r = JSON.parse(B.$(`JSON.stringify(markOne_({ html: 'Using Table 22, write the letter', answer: ${JSON.stringify(key)}, marks: '3', answer_type: 'short' }, ${JSON.stringify(g)}, 'sent', marksDefOf_('q:X')))`)); } catch (e) { r = { error: e.message }; }
    if (r.ok !== ok || r.got !== got) out.push('"' + g + '" on a matching table\'s key marked ' + JSON.stringify(r) + ', not ok ' + ok + ' ' + got + '/3'); });
  const page = '6.3.1.1\nOxygen   ✓\n2 correct answers scores 1 mark.\nE\nA';
  const stray = B.$(`JSON.stringify(markMatchTable_(${JSON.stringify(page)}, 'E A', 1))`); if (stray !== 'null') out.push('a key whose letters are not its opening lines read as a matching table: ' + stray);
  return out;
}
module.exports = { run, fail: 'a matching table\'s key judges nothing', pass: 'a matching table\'s key marks the letters by its bands',
  breaks: [{ what: 'the bands\' count words not read', p: 'words' }, { what: 'markOne_ not calling it', p: 'call' }, { what: 'stray letters taken for the table', p: 'stray' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('match-table: ' + x)); const miss = module.exports.breaks.filter(b => !run(null, null, b).length);
  miss.forEach(b => console.error('match-table: break not caught: ' + b.what)); console.log('match-table: ' + (o.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || miss.length ? 1 : 0); }
