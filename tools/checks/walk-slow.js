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
  /* (a file from before the walk told slow from empty: its time-only failures offered; a file with its slow count: scheme-empty hides) */
  const byTime = p === 'old' ? (() => false) : M.exports.byTime;
  if (!byTime({ failed: {} }, ['scheme-empty']) || !byTime({ failed: {} }, ['no-cards', 'walk-error']) || byTime({ failed: {}, slow: 0 }, ['scheme-empty']) || byTime({ failed: {} }, ['scheme-empty', 'junk'])) out.push('an old walk\'s failures by time alone still hide its papers');
  if (!/slow!=null\?\{failed:f,slow\}/.test(R('.github/workflows/pages.yml'))) out.push('the deploy drops the walk\'s slow count, so a walk\'s real faults are read as slow');
  /* (an old walk's entry by time alone is not carried into a new file, where the slow count would make it hide again) */
  let L2 = lib; if (p === 'carry') L2 = L2.replace(" && !byTime(prev, p[pid].classes)) f[pid] = p[pid];", ') f[pid] = p[pid];').replace("if (!byTime(prev, e.classes)) f[pid] = e;", 'f[pid] = e;');
  const N = {}; new Function('module', 'require', L2)(N, require);
  const old = { failed: { 'P-T': { classes: ['scheme-empty'] }, 'P-J': { classes: ['junk'] } } };
  const c1 = N.exports.carried({ failed: {} }, old, []), j1 = N.exports.joined(old, [{ walked: [], failed: {}, slow: 0, passed: 1 }]);
  if (c1.failed['P-T'] || j1.failed['P-T'] || !c1.failed['P-J'] || !j1.failed['P-J']) out.push('an old walk\'s entry by time alone is carried into the next file');
  return out;
}
module.exports = { run, fail: 'a slow backend can hide papers', pass: 'a walk error hides no paper, and a part too slow to judge by is refused',
  breaks: [{ what: 'a timeout read as empty', p: 'empty' }, { what: 'a walk error hidden', p: 'hide' }, { what: 'a slow part taken', p: 'take' }, { what: 'an old file\'s time faults hidden', p: 'old' }, { what: 'an old time fault carried', p: 'carry' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('walk-slow: ' + x));
  console.log('walk-slow: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
