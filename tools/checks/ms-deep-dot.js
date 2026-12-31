/* @family. — tools/checks/ms-deep-dot.js A SCHEME THAT SETS ITS NUMBERS DEEP, WITH A FULL STOP, IS READ BY THEM (STA KS2 2008 Reading:
   "           9.   Citronella said:", no part read at all, 9 and 27b left empty): tools/gen/paper-pdfs.js brings "9.   Citronella" and
   "27." (alone) to the margin, tries "3." numbers on any paper, and reads a first line of under three words with the next when it tests
   that a part restates its question. Planted: each taken away. because: should.true */
'use strict';
function run(read, tracked, P0) {
  const p = P0 && P0.p, s = read('tools/gen/paper-pdfs.js'), out = [];
  const R = ".replace(/^[ \\t]{9,16}(?=\\d\\d?\\.(?:[ \\t]{2,}[A-Z‘'“]|[ \\t]*$))/gm, '')";
  if (!s.includes(R)) return ['tools/gen/paper-pdfs.js no longer brings a deep "9." number to the margin'];
  let t; try { t = new Function('t', 'return t' + (p === 'deep' ? '' : R) + ';')('           9.   Citronella said:\n            27.\n                   1.    use a range of strategies\n'); } catch (e) { return ['the rule does not run: ' + e.message]; }
  if (!/^9\. {3}Citronella/m.test(t) || !/^27\.$/m.test(t) || /^1\./m.test(t)) out.push('a deep numbered scheme line is not brought to the margin (or a guidance list is): ' + JSON.stringify(t));
  const tries = p === 'dots' ? s.replace('[false, true] /*', '[false].concat([]) /*') : s;
  if (!/\[false, true\] \/\* \("3\." numbers tried on any paper/.test(tries)) out.push('"3." numbers are tried only on a paper with no lettered parts');
  const two = p === 'short' ? s.replace("f = norm(L0.slice(0, long(L0[0]) < 3 ? 2 : 1).join(' '))", "f = norm(L0[0])") : s;
  if (!two.includes("f = norm(L0.slice(0, long(L0[0]) < 3 ? 2 : 1).join(' '))")) out.push('a first line of under three words ("Citronella said:") is tested alone, so its run is refused');
  return out;
}
module.exports = { run, breaks: [{ what: 'the deep number kept', p: 'deep' }, { what: 'dots only on whole papers', p: 'dots' }, { what: 'a short first line tested alone', p: 'short' }], fail: 'a scheme numbered deep with full stops reads no part', pass: 'a scheme numbered deep with full stops is read by its numbers' };
if (require.main === module) { const fs = require('fs'), path = require('path'), read = x => fs.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read), caught = module.exports.breaks.every(b => run(read, null, b).length); o.forEach(x => console.error('ms-deep-dot: ' + x)); console.log('ms-deep-dot: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
