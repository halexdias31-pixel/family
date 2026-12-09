/* @family. — tools/checks/owner-picks.js THE OWNER'S PICKS BECOME HIS LISTS' CONSTRAINTS, PROVEN ON A BOOK() FIRST (owner, 7 Dec):
   backend/access-job-ownerPicks7Dec.gs run through migrate_ on an in-memory Ledger with a made-up copy of his shape: food and exercise rows
   (one with a group of its own, one with nothing), his Food and Exercise lines holding `picks`, one pick with no row. Backup first; each row
   named gets the constraints it lacked (its own values kept); the pick with no row gets one; `picks` gone from both lines and every other
   item as it was; on rows a one-off past the header's ~n kept once; then the pools carry the constraints, so breakfast (cycle 1) never
   names Beef mince; a re-run "nothing to do"; the proof holds. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const start = [{ title: 'Food', rotate: 'food', of: '*', every: 1, start: '2026-12-01T00:00', picks: ['Chicken', 'Beef mince', 'Greek yoghurt'] },
    { title: 'Exercise', rotate: 'exercise', of: '*', every: 1, start: '2026-12-01T00:00', picks: ['Push-ups', 'Plank'] }, { title: 'Book dentist' }];
  const thing = (id, kind, words, f) => [id, kind, words, '', '', '', JSON.stringify(f)];
  mk('things', [require('../lib/backend-vm.js').HEAD.things,
    thing('A', 'person', '', { id: 'A', first_name: 'Made', person_id: 'POWN', todo: JSON.stringify({ v: 1, lists: [{ name: 'Docket', items: start }] }) }),
    thing('F1', 'food', 'Chicken', { name: 'Chicken', group: 'Meat', styles: 'any', place: 'home' }), thing('F2', 'food', 'Greek yoghurt', { name: 'Greek yoghurt', styles: 'breakfast,any' }),
    thing('F3', 'food', 'Eggs', { name: 'Eggs', group: 'Protein', styles: 'breakfast,any' }),
    thing('E1', 'exercise', 'Push-ups', { name: 'Push-ups', group: 'Push' }), thing('E2', 'exercise', 'Plank', { name: 'Plank', group: 'Core' })]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  $('isOwner_ = r => String(r && r.person_id) === "POWN";');
  let extra = [];
  { /* ONE STORE (9 Dec): the Docket is rows, always */ const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; }
    const r = $('itemsAppend_([Object.assign({ id: DOCKET_ROW_ + "POWN-overflow1", kind: "task" }, itemCells_(storeItemShape_("task"), { title: "One-off today", date: "2026-12-07", list: DOCKET_LIST, person_id: "POWN", order: 4 }))]); clearCache(); return "";');
    if (r) { out.push('the overflow row was not added: ' + r); return out; }
    extra = [{ title: 'One-off today', date: '2026-12-07' }]; }
  if (plant && plant.pure) $('ownerPicksPure_ = ' + plant.pure + ';');
  if (plant && plant.fill) $('ownerPicksFill_ = ' + plant.fill + ';');
  const run = () => $('return migrate_(Object.assign({ id: "owner-picks-7dec", backup: "backup_owner_picks_7dec" }, ownerPicksJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const cell = JSON.parse(JSON.parse($('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "POWN") || {});')).todo || 'null');
  const items = ((cell || {}).lists || [{}])[0].items || [];
  const want = start.map(x => { const y = Object.assign({}, x); delete y.picks; return y; }).concat(extra);
  const norm = a => JSON.stringify(a.map(x => Object.keys(x).sort().reduce((o, k) => (o[k] = x[k], o), {})));
  if (norm(items) !== norm(want)) out.push('the tasks after the job: ' + norm(items).slice(0, 300));
  const rows = {}; bk.tabs.things.v.slice(1).filter(r => r[1] === 'food' || r[1] === 'exercise').forEach(r => { rows[r[2]] = JSON.parse(r[6] || '{}'); });
  if (!rows.Chicken || rows.Chicken.group !== 'Meat' || rows.Chicken.cycles !== '2,3' || rows.Chicken.buy !== 'perishable') out.push('Chicken: ' + JSON.stringify(rows.Chicken));
  if (!rows['Greek yoghurt'] || rows['Greek yoghurt'].group !== 'Dairy' || rows['Greek yoghurt'].styles !== 'breakfast,any') out.push('Greek yoghurt: ' + JSON.stringify(rows['Greek yoghurt']));
  if (!rows['Beef mince'] || rows['Beef mince'].cycles !== '2,3' || rows['Beef mince'].group !== 'Protein') out.push('no Beef mince row made from its pick: ' + JSON.stringify(rows['Beef mince']));
  if (JSON.stringify(rows.Eggs) !== JSON.stringify({ name: 'Eggs', group: 'Protein', styles: 'breakfast,any' })) out.push('a row no pick names changed: ' + JSON.stringify(rows.Eggs));
  if (!rows.Plank || rows.Plank.muscles !== 'abs,obliques') out.push('Plank: ' + JSON.stringify(rows.Plank));
  if (plant && plant.rows) {
    const n = bk.tabs.things.v.slice(1).filter(r => r[1] === 'task' && JSON.stringify(r).indexOf('One-off today') >= 0).length;
    if (n !== 1) out.push('the one-off past ~n was dropped or doubled (' + n + ')');
  }
  const pools = JSON.parse($('clearCache(); return JSON.stringify(docketPools_());') || '{}');
  const beef = ((pools.food || {}).rows || []).find(r => r.name === 'Beef mince');
  if (!beef || beef.cycles !== '2,3') out.push('the pools do not carry the constraints: ' + JSON.stringify(beef));
  if (!bk.tabs.backup_owner_picks_7dec || bk.tabs.backup_owner_picks_7dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofOwnerPicks_();') !== '') out.push('the proof does not hold after the job: ' + $('return proofOwnerPicks_();'));
  return out;
}
module.exports = { fail: 'the owner\'s picks are not yet his lists\' constraints', pass: 'his rows given their constraints from his picks on a book(), backup first, a row made for a lone pick, `picks` gone, ~n kept, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)),
  breaks: [{ what: '`picks` kept', pure: 'got => null' }, { what: 'no constraints filled', fill: '() => null' }] };
if (require.main === module) {
  const f = faults().concat(faults({ rows: true }).map(x => 'on rows: ' + x)); f.forEach(x => console.error('owner-picks: ' + x));
  console.log('owner-picks: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
