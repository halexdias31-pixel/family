/* @family. — tools/checks/guest-snap.js A GUEST'S FIRST SCREEN FROM THE DEPLOY NAMES NO ONE AND COUNTS NOTHING LIVE (live, 31 Dec: guest Place
   cards waited ~4.1 s on Apps Script): tools/kinds-guest.js snapOf, run on a made-up payload against the real schema, keeps word tables and
   place rows cut to what a venue may show, and never a person's row, a personal detail, a safeguarding contact, a stored id or a seat count;
   js/store.js load draws it as a kept copy for a guest with none, the live answer replacing it. Planted: a table of bare text kept; a
   personal detail kept; a list outside the person kind's kept; the snapshot never drawn. because: should.private+should.now */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let T = read('tools/kinds-guest.js'), St = read('js/store.js');
  if (p === 'text') T = T.replace('Object.values(o).every(x => words(x) || nums(x) || typeof x === \'number\')', 'Object.values(o).every(x => true)');
  if (p === 'personal') T = T.replace("const personal = new Set(", "const personal = new Set([]) || new Set(");
  if (p === 'lists') T = T.replace('else if (lists.indexOf(k) !== -1 && ', 'else if (');
  if (p === 'drawn') St = St.replace("typeof GUEST_SNAP === 'object' && GUEST_SNAP && Object.keys(GUEST_SNAP).length)", 'false)');
  const M = { exports: {} }; try { const body = T.slice(T.indexOf('\n') + 1, T.lastIndexOf('if (require.main')); vm.runInNewContext(body, { module: M, require: n => (n === 'fs' || n === 'path' ? require(n) : () => ''), __dirname: '/x', console }); } catch (e) { out.push('tools/kinds-guest.js does not load: ' + e.message); return out; }
  const S = JSON.parse(read('data/settings/settings.json')).oneSchema.value, lists = ((S.kinds.person || {}).with || {}).lists || [];
  const place = lists[lists.length - 1], people = lists.find(l => l !== place) || 'everybody';
  const d = { dropdowns: { days: ['Monday'], subjects: ['Maths'] }, multipliers: { baseRate: 12, days: {} }, features: ['item'],
    policy: { dsl: 'A Person', email: 'a@b.c', phone: '0700' }, constants: { vars: { folder_id: 'x1', rate: 3 } },
    [place]: [{ id: 'v1', title: 'A Hall', bestRate: 20, postcode: 'SW1', secret_note: 'k' }], [people]: [{ personId: 'p1', handle: 'h', title: 'Someone' }],
    jobs: [{ id: 'j1', title: 'Maths', spotsLeft: 2, isFull: false }], schemaBehind: false, version: 'v' };
  let snap; try { snap = M.exports.snapOf(d, S); } catch (e) { out.push('tools/kinds-guest.js snapOf throws: ' + e.message); return out; }
  const t = JSON.stringify(snap);
  ['A Person', 'a@b.c', '0700', 'x1', 'Someone', 'spotsLeft', 'isFull', 'secret_note', '"h"'].forEach(w => { if (t.indexOf(w) !== -1) out.push('tools/kinds-guest.js snapOf: the snapshot holds ' + w + ' (a person, a contact, a stored id or a live count)'); });
  if (snap.jobs) out.push('tools/kinds-guest.js snapOf: a list that is not the person kind\'s (jobs, with their seats) is in the snapshot');
  if (!snap.dropdowns || !snap.multipliers || !snap.features) out.push('tools/kinds-guest.js snapOf: a word table is left out (' + Object.keys(snap).join(', ') + ')');
  if (!Array.isArray(snap[place]) || !snap[place][0] || snap[place][0].bestRate !== 20 || snap[place][0].title !== 'A Hall') out.push('tools/kinds-guest.js snapOf: the places are left out or cut past what a venue shows (' + JSON.stringify(snap[place]) + ')');
  /* drawn: the load's own lines, on a guest's first visit, put the snapshot in DATA as a kept copy */
  const i = St.indexOf('function load() {'), j = St.indexOf("  const q = USER ? '?person='", i), src = i === -1 || j === -1 ? '' : St.slice(i, j) + '}';
  const C = { USER: null, LOADS: { asked: 0, whoIn: null }, DATA: {}, window: {}, GUEST_SNAP: { venues: [{ id: 'v1' }] }, outboxFlush_: () => {}, dataKept_: () => null, stuffDirty_: () => {}, paint: () => {}, kindAsks_: () => {} };
  try { vm.runInNewContext(src + '\nload();', C); } catch (e) { out.push('js/store.js load: ' + e.message); }
  if (!C.window.PAYLOAD_KEPT || !Array.isArray(C.DATA.venues)) out.push('js/store.js load: a guest\'s first visit does not draw the deploy\'s snapshot');
  return out;
}
module.exports = { run, fail: 'the guest snapshot leaks or is not drawn', pass: 'a guest\'s first screen comes from the deploy, naming no one and counting nothing live',
  breaks: [{ what: 'a table of bare text kept', p: 'text' }, { what: 'a personal detail kept', p: 'personal' }, { what: 'a list outside the person kind kept', p: 'lists' }, { what: 'the snapshot never drawn', p: 'drawn' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('guest-snap: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('guest-snap: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
