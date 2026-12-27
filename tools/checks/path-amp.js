/* @family. — tools/checks/path-amp.js A VALUE HOLDING "&" MEANS THE SAME IN THE PATH AS IN THE ADDRESS (sweep, 26 Dec, seed 949533: topic
   "Atomic Structure & the Periodic Table" was in the address but its tag left the path). js/shell.js meaning_, run: the value's tag markup
   ("&amp;") and the value as the address holds it ("&") mean one thing, "&" and "and" one meaning (as spellKey_ keys a value); and pathOnce_
   keeps a "&" topic beside a different later step. Planted: the escaped "&" dropped, as it was. because: word:word */
'use strict';
function run(read, tracked, b) {
  const p = b && b.p, out = []; let s = read('js/shell.js');
  if (p === 'drop') s = s.replace(".replace(/&amp;/g, '&')", '');
  const src = ['meaning_', 'pathOnce_'].map(n => (new RegExp('^const ' + n + ' = .*$', 'm').exec(s) || [''])[0]).join('\n');
  let M, once; try { [M, once] = new Function(src + '\nreturn [meaning_, pathOnce_];')(); } catch (e) { return ['meaning_ could not be read: ' + e.message]; }
  const v = 'Atomic Structure & the Periodic Table', tag = '<button>Atomic Structure &amp; the Periodic Table</button>';
  if (M(tag) !== M(v)) out.push('a "&" value means ' + JSON.stringify(M(tag)) + ' as its tag and ' + JSON.stringify(M(v)) + ' in the address');
  if (M('Atomic Structure and the Periodic Table') !== M(v)) out.push('"&" and "and" are two meanings on the path, one value to the Finder (spellKey_)');
  const kept = [tag, '<button>Chemistry</button>'].filter(once());
  if (kept.length !== 2) out.push('the path drops a "&" topic beside a different step');
  return out;
}
module.exports = { run, fail: 'a value holding "&" means one thing in the path and another in the address', pass: 'a value holding "&" means the same in the path and the address',
  breaks: [{ what: 'the escaped "&" dropped', p: 'drop' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('path-amp: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('path-amp: planted break not caught: ' + missed.join(', '));
  console.log('path-amp: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
