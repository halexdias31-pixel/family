/* @family. — tools/checks/walk-slow.js A SLOW BACKEND HIDES NO PAPER (31 Dec, paper walk 53021129643: eight parts at once, schemes answered
   late, 318 papers read as "opened to nothing" and written to the hidden file): tools/paper-cards.js counts a scheme still asked (or never
   opened) at its time as the walk's error (walk-error), never "scheme-empty"; a paper failing only by walk-error is neither hidden nor shown
   again (left as the last walk left it); and tools/lib/paper-hidden.js joined refuses a part whose walk errors outnumber its passes.
   Planted: a timeout read as empty; a walk error hidden; a slow part taken. because: owner */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [], R = read || (f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'));
  let pc = R('tools/paper-cards.js'), lib = R('tools/lib/paper-hidden.js');
  if (p === 'empty') pc = pc.replace("if (!words.schemeOpens && last !== 'answered') words.schemeSlow = last;", '');
  if (p === 'hide') pc = pc.replace("res[p.id].C.every(x => x[0] === 'walk-error')", 'false');
  if (p === 'take') lib = lib.replace('const bad = p && (p.slow || 0) > (p.passed || 0);', 'const bad = false;');
  if (!/if \(!words\.schemeOpens && last !== 'answered'\) words\.schemeSlow = last;/.test(pc) || !/W\.schemeOpens === false && r\.words\.schemeSlow\) \{[^\n]*c\('walk-error'/.test(pc)) out.push('a scheme not answered in time is read as a scheme that opened to nothing');
  if (!/const timed = p => res\[p\.id\]\.C\.length && res\[p\.id\]\.C\.every\(x => x\[0\] === 'walk-error'\)/.test(pc) || !/seen = list\.filter\(p => res\[p\.id\] && !timed\(p\)\)/.test(pc)) out.push('a paper failing only by the walk\'s error is written to the hidden file');
  const M = {}; try { new Function('module', 'require', lib)(M, require); } catch (e) { return out.concat(['tools/lib/paper-hidden.js does not run: ' + e.message]); }
  const prev = { failed: { 'P-OLD': { classes: ['junk'], sum: 'x' } } };
  const j = M.exports.joined(prev, [{ walked: ['P-A', 'P-OLD'], failed: { 'P-A': { classes: ['scheme-empty'] } }, slow: 300, passed: 20 }, { walked: ['P-B'], failed: { 'P-B': { classes: ['junk'] } }, slow: 1, passed: 400 }]);
  if (j.failed['P-A'] || !j.failed['P-OLD'] || !j.failed['P-B']) out.push('a part whose walk errors outnumber its passes was taken: ' + JSON.stringify(Object.keys(j.failed)));
  return out;
}
module.exports = { run, fail: 'a slow backend can hide papers', pass: 'a walk error hides no paper, and a part too slow to judge by is refused',
  breaks: [{ what: 'a timeout read as empty', p: 'empty' }, { what: 'a walk error hidden', p: 'hide' }, { what: 'a slow part taken', p: 'take' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('walk-slow: ' + x));
  console.log('walk-slow: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
