/* @family. — tools/checks/papers-asks.js A PAPERS RUN'S ASKS ARE NEVER LOST (22 Dec: a push run superseded a waiting dispatch of 680 worksheets):
   .github/workflows/papers.yml keeps its asks in its cache (.cache/papers/asks.json), takes up those an earlier run left, and clears them only
   when nothing waited. Planted: the asks not kept, not taken up, cleared always. because: owner (nothing waits on a person) */
'use strict';
const fs = require('fs'), path = require('path');
const W = /writeFileSync\("\.cache\/papers\/asks\.json"/, R = /readFileSync\("\.cache\/papers\/asks\.json"/, G = (re) => new RegExp(re.source, 'g');
function faults(plant) {
  let y = fs.readFileSync(path.join(__dirname, '..', '..', '.github', 'workflows', 'papers.yml'), 'utf8'); const out = [];
  if (plant === 'keep') y = y.replace(G(W), 'x('); if (plant === 'take') y = y.replace(G(R), 'x('); if (plant === 'clear') y = y.replace(/grep -q "budget spent"/g, 'true');
  if (!W.test(y)) out.push('a run\'s asks are not kept in its cache');
  if (!R.test(y)) out.push('a run does not take up the asks an earlier run left');
  if (!/grep -q "budget spent"[^\n]*rm -f \.cache\/papers\/asks\.json/.test(y)) out.push('the asks are cleared though the reader\'s budget ran out');
  if (/k\.papers/.test(y)) out.push('carried paper asks would narrow every later run to them, starving the past papers');
  if (!/more\.txt[\s\S]*papers\.yml\/dispatches/.test(y.slice(y.indexOf('The next run, when work is left') - 4000))) out.push('a run with work left does not ask for the next one');
  return out;
}
module.exports = { fail: 'a papers run can lose what it was asked to read', pass: 'a papers run\'s asks are kept until done',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'not kept', p: 'keep' }, { what: 'not taken up', p: 'take' }, { what: 'cleared always', p: 'clear' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('papers-asks: ' + x)); console.log('papers-asks: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
