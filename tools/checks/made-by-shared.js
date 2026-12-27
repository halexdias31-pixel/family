/* @family. — tools/checks/made-by-shared.js A SHARED TASK SAYS WHO MADE IT (live walk, 26 Dec: the child's "Shared with me" task named no
   maker: the adult was in none of the child's lists). backend/items.gs sharedRowPure_, run as written, sends the maker's handle beside their id;
   js/access.js madeByName_, run as written with no row for the maker, says that handle. Planted: the handle not sent; the handle not read. because: persons */
'use strict';
const vm = require('vm');
function slice(src, head) { const a = src.indexOf(head); if (a < 0) return '';
  if (head.startsWith('function madeByName_')) { const e = src.indexOf('return { say: p ?', a); return e < 0 ? '' : src.slice(a, src.indexOf('}; }', e) + 4); }
  return src.slice(a, src.indexOf('\n}', a) + 2); }
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let be = read('backend/items.gs'), fe = read('js/access.js');
  if (p === 'send') be = be.replace('if (h && h !== S(data[by])) o.made_by_name = h;', '');
  if (p === 'read') fe = fe.replace("String(x.made_by_name || '')", "''");
  const f1 = slice(be, 'function sharedRowPure_('), f2 = slice(fe, 'function madeByName_(');
  if (!f1 || !f2) return ['sharedRowPure_ or madeByName_ not found'];
  const C = { S: x => (x == null ? '' : String(x)), colName_: k => (k === 'madeBy' ? 'made_by' : k), pidsOf_: d => [].concat(d.person_id || []), listOf_: v => (Array.isArray(v) ? v.map(String).filter(Boolean) : v == null || v === '' ? [] : [String(v)]), SHARED_FIELDS_: ['title'],
    makerId_: x => String(x.made_by || ''), sourceSay_: () => '', myIds_: u => [u.personId], text_: k => k, fmtName_: q => q.first_name, DATA: {} };
  try { vm.runInNewContext(f1 + '\n' + f2 + '\nthis.row = sharedRowPure_; this.say = madeByName_;', C); } catch (e) { return ['they do not run: ' + e.message]; }
  const r = C.row('M:m1', { made_by: 'M', person_id: ['M', 'C'], title: 'Bring the folder' }, id => '@h' + id.toLowerCase(), 'C');
  if (r.made_by_name !== '@hm') out.push('a shared task does not carry its maker\'s handle (' + JSON.stringify(r) + ')');
  const s = C.say(Object.assign({ made_by: 'M' }, r), { personId: 'C' });
  if (!s || s.say !== '@hm') out.push('Made by on a shared task says ' + JSON.stringify(s) + ' where the phone holds no row for the maker');
  return out;
}
module.exports = { run, fail: 'a shared task does not say who made it', pass: 'a shared task says who made it, by the handle the server sends',
  breaks: [{ what: 'the handle not sent', p: 'send' }, { what: 'the handle not read', p: 'read' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('made-by-shared: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('made-by-shared: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
