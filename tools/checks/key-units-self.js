/* @family. — tools/checks/key-units-self.js A KEY WITH A UNIT WORD OR A RANGE MARKS ITS OWN ANSWER (sweep, 1 Jan: 132 questions withheld as
   "key does not mark its own answer", among them "4 hours", "35 ounces", "12 to 13 hours": the answer's unit word read as its symbol, the key's
   not; a range only as its own words). The backend in its vm (js/mark-levels.js markAnswer_): made-up keys, each right on itself, on its number
   alone, and a range on a number inside it; a number outside wrong. Planted: the key's unit left a word; a range read only as typed. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(read, tracked, plant) {
  const p = plant && plant.p, rd = read || (f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  let M = rd('js/mark-levels.js');
  if (p === 'word') M = M.replace("const k = markUnitSym_(x[A.key]); if (k !== x[A.key])", "const k = x[A.key]; if (false)");
  if (p === 'range') M = M.replace('if (R && G && +R[1] < +R[2]', 'if (false && R');
  const B = require('../lib/backend-vm.js').load({ console: { log() {}, warn() {}, error() {} }, src: { '../js/mark-levels.js': M } });
  const ok = (key, g) => { try { return JSON.parse(B.$(`JSON.stringify(markOne_({ html: 'x', answer: ${JSON.stringify(key)}, marks: '1' }, ${JSON.stringify(g)}, 'sent', marksDefOf_('q:X')).ok)`)); } catch (e) { return 'error ' + e.message; } };
  const out = [];
  [['3 minutes', '3 minutes', true], ['3 minutes', '3', true], ['4 hours', '4 hours', true], ['7 years', '7 years', true],
    ['12 to 13 hours', '12 to 13 hours', true], ['12 to 13 hours', '12.5', true], ['12 to 13 hours', '12.5 hours', true], ['between 12 and 13', '12.5', true],
    ['12 to 13 hours', '14', false], ['3 minutes', '4', false]].forEach(([k, g, want]) => { const got = ok(k, g); if (got !== want) out.push('key "' + k + '": "' + g + '" marked ' + got + ', not ' + want); });
  return out;
}
module.exports = { run, fail: 'a key with a unit word or a range does not mark its own answer', pass: 'a key with a unit word or a range marks its own answer',
  breaks: [{ what: 'the key\'s unit left a word', p: 'word' }, { what: 'a range read only as typed', p: 'range' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('key-units-self: ' + x)); const miss = module.exports.breaks.filter(b => !run(null, null, b).length);
  miss.forEach(b => console.error('key-units-self: break not caught: ' + b.what)); console.log('key-units-self: ' + (o.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || miss.length ? 1 : 0); }
