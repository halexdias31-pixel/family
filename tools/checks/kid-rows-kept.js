/* @family. — tools/checks/kid-rows-kept.js THE NAMES NET READS THE PEOPLE TAB ONCE PER LEDGER GENERATION (live 26 Dec: every guest's Mark
   scheme ask read the whole people tab for the net, 0.9-1.5 s of its answer, and the walk's scheme tool timed out): run as Apps Script runs it
   (tools/lib/backend-vm.js), a second request under the same generation builds the net without reading the tab, a new generation reads it
   again, and a request that wrote the people tab uses its own read. Planted: the kept copy never used. because: should.now */
'use strict';
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 11, 26, 10, 0) }), out = [];
  if (plant === 'never') B.$("kidRows_ = eval('(' + String(kidRows_).replace(\"kept = cacheGet_(k)\", \"kept = ''\") + ')')");
  B.$(`(() => { globalThis.__reads = 0; globalThis.__gen = 'g1'; globalThis.__kept = {};
    const was = readKind_; readKind_ = k => { if (k === 'person') { __reads++; return { rows: [{ person_id: 'P-1', first_name: 'Ann', last_name: 'Bee' }] }; } return was(k); };
    payloadGen_ = () => __gen; cacheGet_ = k => __kept[k] || ''; cachePut_ = (k, b) => { __kept[k] = b; }; })()`);
  const req = () => { B.$("clearCache(); KID_MEMO_ = null; KID_ROWS_WROTE_ = false; kidMemo_(); kidMemo_();"); };
  req(); const first = B.$('__reads'); req(); const second = B.$('__reads') - first;
  if (first !== 1) out.push('the first request read the people tab ' + first + ' times, not once');
  if (second !== 0) out.push('a second request under the same Ledger generation read the people tab again');
  B.$("__gen = 'g2'"); const before = B.$('__reads'); req();
  if (B.$('__reads') - before !== 1) out.push('a new Ledger generation did not read the people tab again');
  const w = B.$('__reads'); B.$("clearCache(); KID_MEMO_ = null; KID_ROWS_WROTE_ = false; kidMemoDrop_({ headers: [colName_('firstName'), colName_('lastName')] }); kidMemo_();");
  if (B.$('__reads') - w !== 1) out.push('a request that wrote the people tab took the kept copy, not its own read');
  return out;
}
module.exports = {
  fail: 'the names net reads the people tab on every request', pass: 'the names net reads the people tab once per Ledger generation, and afresh after a write',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the kept copy never used', p: 'never' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('kid-rows-kept: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b.p).length); miss.forEach(b => console.error('kid-rows-kept: planted break not caught: ' + b.what));
  console.log('kid-rows-kept: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
