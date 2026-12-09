/* @family. — tools/checks/made-by-all.js ONE MADE BY AND ONE SHARED WITH FOR EVERY STORED KIND (owner, 9 Dec): run in the backend as it runs
   (tools/lib/backend-vm.js): any kind's row opens to its `made_by` and to those on its `shared_with`, whatever owner column the kind names or
   none (items.gs itemOwners_), and a lesson likewise (store-lessons.gs lessonSetHas_); nobody else. The made-by-owner job stamps only the
   owner's rows that have none. Each break is planted and must be caught. because: should.once+persons */
'use strict';
let B;
function faults(text, plant) {
  B = B || require('../lib/backend-vm.js').load();
  const P = plant || {}, out = [], owners = P.owners || B.$('itemOwners_'), has = P.has || B.$('lessonSetHas_');
  const spec = { sheet: { owner: [] } }, row = { made_by: 'PM', shared_with: 'PA,PB' };
  const got = owners(spec, row);
  ['PM', 'PA', 'PB'].forEach(p => { if (got.indexOf(p) < 0) out.push('a row of a kind with no owner column does not open to ' + p + ' (made_by / shared_with)'); });
  if (got.indexOf('PX') >= 0 || owners(spec, {}).length) out.push('a row opens to someone not its maker and not shared with');
  const ls = Object.defineProperty({ made_by: 'PM', shared_with: 'PA' }, '_set', { value: ['PT'] });
  if (!has(ls, 'PM') || !has(ls, 'PA') || !has(ls, 'PT')) out.push('a lesson does not open to its made_by and shared_with beside its set');
  if (has(ls, 'PX')) out.push('a lesson opens to someone outside it');
  const rows = B.$('madeByOwnerRows_')({ rows: [{ kind: 'booking', id: 'B1' }, { kind: 'booking', id: 'B2', fields: '{"made_by":"PQ"}' }, { kind: 'food', id: 'F1' }, { kind: 'lesson', id: '~moved' }] });
  if (rows.length !== 1 || rows[0].id !== 'B1') out.push('the made-by-owner job would stamp a row it should not (one with a maker, another kind, a marker)');
  return out;
}
module.exports = {
  fail: 'a row does not open to its made_by and shared_with, or opens to anyone else',
  pass: 'every stored kind\'s row, and a lesson, opens to its made_by and shared_with and nobody else; the owner job stamps only unmade rows',
  run: (text, tracked, plant) => faults(text, plant),
  breaks: [
    { what: 'made_by ignored', owners: (spec, d) => String(d.shared_with || '').split(',').filter(Boolean) },
    { what: 'a lesson ignores made_by', has: (ls, id) => ls._set.indexOf(id) >= 0 }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('made-by-all: ' + x));
  const caught = module.exports.breaks.every(b => faults(R, b).length); if (!caught) console.error('made-by-all: a planted break was not caught');
  console.log('made-by-all: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
