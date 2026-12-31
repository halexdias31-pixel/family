/* @family. — tools/checks/detail-part.js A DETAIL BEING CHANGED IS PART OF ITS RECORD, NOT A RECORD (signed walk, 31 Dec: "Made by me › card #2:
   no ↗ Send": the Add a detail card under one's own card, whose only control is change). js/view.js draws each detail row and the Add a detail
   card marked data-part="detail", and the walk's rule ↗ Send on every card (tools/lib/card-tap.js cardControls) leaves those parts out, as it
   does the blank New task and Sign in cards. Planted: the Add a detail card unmarked; the walk reading parts as records. A rule of tools/ci.js. */
'use strict';
function run(read, tracked, plant) {
  let v = read('js/view.js'), ct = read('tools/lib/card-tap.js'); const out = [];
  if (plant && plant.p === 'unmarked') v = v.replace("return taskCardOf_({ data: { part: 'detail' } /", 'return taskCardOf_({ /');
  if (plant && plant.p === 'walk') ct = ct.replace(" && !(c.dataset && c.dataset.part)", '');
  const fn = name => { const a = v.indexOf('const ' + name + ' = '); return a < 0 ? '' : v.slice(a, v.indexOf('\nconst ', a + 1)); };
  [['changePills_', 'each detail row'], ['addDetail_', 'the Add a detail card']].forEach(([n, what]) => { const t = fn(n);
    if (!t) out.push('js/view.js has no ' + n + ': follow it here'); else if ((t.match(/taskCardOf_\(\{/g) || []).length !== (t.match(/taskCardOf_\(\{ data: \{ part: 'detail' \}/g) || []).length) out.push(what + ' (' + n + ') is not marked data-part="detail": the walk reads it as a record with no ↗ Send'); });
  if (!/!\(c\.dataset && c\.dataset\.part\)/.test(ct)) out.push('tools/lib/card-tap.js cardControls reads a detail part as a record: leave [data-part] cards out');
  return out;
}
module.exports = { run, breaks: [{ what: 'the Add a detail card unmarked', p: 'unmarked' }, { what: 'the walk reading parts as records', p: 'walk' }],
  fail: 'a detail being changed is read as a record with no ↗ Send', pass: 'detail rows and Add a detail are parts of their record, left out of the Send rule' };
