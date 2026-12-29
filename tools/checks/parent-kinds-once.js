/* @family. — tools/checks/parent-kinds-once.js THE LIBRARY'S PARENT KINDS WORKED OUT ONCE A LIBRARY (audit walk, 29 Dec: js/shell.js PARENT_KINDS_
   built a new Set for each record it was asked of, ~17,000 a paint). Run on a made-up library: asked many times, the library is read once,
   and a new library is read again. Planted: built afresh every time. because: should.now */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let S = read('js/shell.js'); if (plant) S = S.replace('if (PARENT_KINDS_AT_ !== L) {', 'if (true) {');
  const m = /let PARENT_KINDS_AT_ = [^\n]*\nconst PARENT_KINDS_ = [^\n]*/.exec(S); if (!m) return ['js/shell.js: PARENT_KINDS_ not found'];
  let reads = 0; const b = { LIB: { question: {}, content: {} }, libOf_: k => { reads++; return { joined: { kind: k === 'question' ? 'document' : '' } }; } }; b.LIBS_ = () => b.LIB;
  vm.runInNewContext(m[0] + '\nthis.f = PARENT_KINDS_;', b);
  const out = []; const one = b.f(); for (let i = 0; i < 1000; i++) b.f();
  if (!one.has('document') || one.size !== 1) out.push('the parent kinds are not the library\'s joined kinds');
  if (reads > 2) out.push('the library was read ' + reads + ' times for 1,001 asks');
  b.LIB = { question: {} }; b.f(); if (reads === 2 && !plant) out.push('a new library was not read again');
  return out;
}
module.exports = { run, fail: 'the parent kinds are worked out for every record', pass: 'the parent kinds are worked out once a library', breaks: [{ what: 'built afresh every time' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('parent-kinds-once: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('parent-kinds-once: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
