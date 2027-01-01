/* @family. — tools/checks/walk-refused.js A REFUSED ASK HIDES NO PAPER (live, 31 Dec: RS1786302107764-438 hidden for "empty words, no scheme"
   while its words and scheme were whole in the Ledger and on the site; the backend had answered "Too many simultaneous invocations"):
   tools/paper-cards.js watches every ask the page sends the backend, not only the scheme's; one answered with no json or a busy error marks the
   page refused, and that paper's faults are counted as the walk's error (walk-error), which hides nothing.
   Planted: only scheme asks watched; a busy answer read as an answer; a refused paper's faults kept. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [], R = read || (f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'));
  let pc = R('tools/paper-cards.js');
  if (p === 'scheme') pc = pc.replace('refused(tx); return r.fulfill', 'return r.fulfill');
  if (p === 'busy') pc = pc.replace(/const BUSY = [^\n]*/, 'const BUSY = /$^/;');
  if (p === 'kept') pc = pc.replace("C.length = 0; F.length = 0;", '');
  if (!/\{ try \{ const res = await r\.fetch\([^)]*\), tx = await res\.text\(\); refused\(tx\); return r\.fulfill/.test(pc)) out.push('an ask other than the scheme\'s is not watched, so a refused words ask reads as empty words');
  const m = pc.match(/const BUSY = (\/[^\n]*\/i);/); let BUSY = null; try { BUSY = m && new Function('return ' + m[1])(); } catch (e) { BUSY = null; }
  if (!BUSY || !BUSY.test('Too many simultaneous invocations: Spreadsheets') || !BUSY.test('There are too many scripts running simultaneously') || BUSY.test('no such question')) out.push('a busy backend\'s answer is read as an answer');
  const k = pc.match(/if \(r\.refusedBy && C\.some\(x => x\[0\] !== 'walk-error'\)\) \{[^\n]*\}/);
  if (!k) out.push('a refused paper is judged as if answered');
  else { const C = [['empty-words', 'P'], ['no-scheme', 'P']], F = ['P: 1 question(s) with no words', 'P: no Mark scheme'], c = (a, b, w) => C.push([a, b, w]);
    try { new Function('r', 'C', 'F', 'c', 'p', k[0])({ refusedBy: 'Too many simultaneous invocations' }, C, F, c, { id: 'P' }); } catch (e) { out.push('its refusal rule does not run: ' + e.message); }
    if (!C.length || C.some(x => x[0] !== 'walk-error')) out.push('a refused paper keeps its faults, so it is hidden: ' + JSON.stringify(C.map(x => x[0]))); }
  if (!/refusedBy = pg\.__refused; pg\.__asks = \[\]; pg\.__refused = null;/.test(pc)) out.push('a page\'s refusal is not carried to its paper, or leaks to the next');
  return out;
}
module.exports = { run, fail: 'a busy backend can hide a whole paper', pass: 'an ask the backend refused makes its paper the walk\'s error, never hidden',
  breaks: [{ what: 'only scheme asks watched', p: 'scheme' }, { what: 'a busy answer read', p: 'busy' }, { what: 'a refused paper\'s faults kept', p: 'kept' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('walk-refused: ' + x));
  console.log('walk-refused: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
