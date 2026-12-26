/* @family. — tools/checks/find-nobody.js A GUEST'S ASK READS NO PEOPLE (live 26 Dec: every Mark scheme a guest opened read the whole people
   tab through findPerson('', ''), 1.2 s of a 2 s backend answer, and the scheme tool took 4-24 s): run as Apps Script runs it
   (tools/lib/backend-vm.js), findPerson with no name and no id answers null without reading the person tab, and still finds a person by id.
   Planted: the early answer removed. because: should.now */
'use strict';
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 11, 26, 10, 0) }), out = [];
  if (plant === 'read') B.$("findPerson = eval('(' + String(findPerson).replace(/if \\(!key\\(nameOrId\\)[^\\n]*\\n/, '') + ')')");
  B.$("globalThis.__reads = 0; { const was = readKind_; readKind_ = k => { if (k === 'person') __reads++; return k === 'person' ? { rows: [{ person_id: 'P-1', handle: 'ann' }] } : was(k); }; }");
  if (B.$("findPerson('', '')") !== null || B.$('__reads')) out.push('findPerson with no name and no id read the person tab (' + B.$('__reads') + ' reads)');
  B.$('__reads = 0'); const p = B.$("(findPerson('', 'P-1') || {}).person_id");
  if (p !== 'P-1') out.push('findPerson by id no longer finds the person');
  return out;
}
module.exports = {
  fail: 'a guest\'s ask reads the people tab to find nobody', pass: 'findPerson with no name and no id answers nobody without reading the person tab',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the early answer removed', p: 'read' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('find-nobody: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b.p).length); miss.forEach(b => console.error('find-nobody: planted break not caught: ' + b.what));
  console.log('find-nobody: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
