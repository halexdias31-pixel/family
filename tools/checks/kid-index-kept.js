/* @family. — tools/checks/kid-index-kept.js THE NAMES NET KEPT BUILT (1 Jan, live: every guest get rebuilt it, 0.1-1 s). Run as Apps Script runs
   it (tools/lib/backend-vm.js): a second guest request under the same generation takes the net as built, never reading or walking the people
   rows, and says exactly what the first said (a child's whole name to the first name); a new generation builds it again; a request that wrote
   the people tab builds its own. Planted: the kept net never used; the kept net used after a write. because: should.now */
'use strict';
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2027, 0, 1, 10, 0) }), out = [];
  if (plant === 'never') B.$("kidNamesIndex_ = eval('(' + String(kidNamesIndex_).replace('const kept = cacheGet_(KID_IDX_KEY_());', \"const kept = '';\") + ')')");
  if (plant === 'write') B.$("kidMemoDrop_ = eval('(' + String(kidMemoDrop_).replace(\"delete _cache['~kidIdx'];\", '') + ')'); kidIdxKeptOk_ = () => true;");
  B.$(`(() => { globalThis.__rows = 0; globalThis.__gen = 'g1'; globalThis.__kept = {};
    minorName_ = r => !!r.kid;
    kidRows_ = () => { __rows++; return [{ person_id: 'P-1', first_name: 'Ann', last_name: 'Bee', kid: 1 }, { person_id: 'P-2', first_name: 'Cy', last_name: 'Dee' }]; };
    payloadGen_ = () => __gen; cacheGet_ = k => __kept[k] || ''; cachePut_ = (k, b) => { __kept[k] = b; }; })()`);
  const T = 'Well done Ann Bee, and Ann  Bee again; Cy Dee marked it.';
  const req = () => B.$("clearCache(); KID_MEMO_ = null; KID_ROWS_WROTE_ = false; kidNamesOff_(" + JSON.stringify(T) + ")");
  const a = req(), r1 = B.$('__rows'), b = req(), r2 = B.$('__rows') - r1;
  if (!/Well done Ann, and Ann again/.test(a)) out.push('the net did not say the child by first name (' + a + ')');
  if (r1 < 1) out.push('the first request did not build the net from the people rows');
  if (r2 !== 0) out.push('a second guest request under the same generation built the net again (' + r2 + ' reads of the people rows)');
  if (b !== a) out.push('the kept net said "' + b + '", not what the built one said, "' + a + '"');
  B.$("__gen = 'g2'"); const g = B.$('__rows'); req(); if (B.$('__rows') - g < 1) out.push('a new generation did not build the net again');
  B.$("clearCache(); KID_MEMO_ = null; KID_ROWS_WROTE_ = false; kidNamesOff_('x y');");
  const w = B.$('__rows'); B.$("kidMemoDrop_({ headers: [colName_('firstName'), colName_('lastName')] }); kidNamesOff_('Ann Bee z');");
  if (B.$('__rows') - w < 1) out.push('a request that wrote the people tab used the kept net, not its own');
  return out;
}
module.exports = {
  fail: 'the names net is rebuilt on every request', pass: 'the names net is kept built per generation, the same words, and built afresh after a write',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the kept net never used', p: 'never' }, { what: 'the kept net used after a write', p: 'write' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('kid-index-kept: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b.p).length); miss.forEach(b => console.error('kid-index-kept: planted break not caught: ' + b.what));
  console.log('kid-index-kept: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
