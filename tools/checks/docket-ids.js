/* @family. — tools/checks/docket-ids.js EVERY DOCKET ITEM ITS OWN ID, PROVEN ON A BOOK() FIRST (refactor 3g, 7 Dec): two people's Dockets with
   items of no id, two of one title, a prayer with steps, the Food line with no id (its picks keyed "Food · Protein"), and ticks under the old
   keys; backend/access-job-docketIds7Dec.gs through migrate_: backup first; every item has an id, unique in its Docket; every card's key is its
   id; each tick now sits under the key of the card it was for (the same count on each card), the second of two same-titled tasks starting
   fresh; another person's ticks moved only for their own Docket; a re-run "nothing to do"; the proof holds. Planted: ticks left behind. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: Date.UTC(2026, 11, 7, 20, 0), google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const person = (id, pid, todo) => [id, 'person', '', '', '', '', JSON.stringify({ id, first_name: 'Made', person_id: pid, todo: JSON.stringify(todo) })];
  const own = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Food', rotate: 'food', of: '*', every: 1 }, { title: 'Walk', every: 1 }, { title: 'Walk', every: 3 },
    { title: 'Morning prayers', every: 3, steps: ['First prayer', 'Second prayer'] }, { id: 'x1', title: 'Book dentist' }, { title: 'Car: MOT\nbook it' }] }] };
  const other = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Walk', every: 1 }] }] };
  mk('things', [['id', 'kind', 'words', 'goal', 'set', 'time', 'fields'], person('A', 'POWN', own), person('B', 'POTHER', other),
    ...[['Eggs', 'Protein'], ['Rice', 'Carbs']].map(([n, g], i) => ['F' + i, 'food', n, '', '', '', JSON.stringify({ name: n, group: g, styles: 'any' })])]);
  mk('events_log', [['at', 'who', 'kind', 'what', 'item', 'data']]); mk('items', [['id', 'kind', 'data_1']]);
  mk('submissions', [['person_id', 'key', 'label', 'words', 'answer', 'verdict', 'submitted_at', 'event_id', 'pressed_at', 'photos', 'feedback']]);
  let n = 0; const tick = (pid, k) => $('return JSON.stringify(submissionsAppend_("' + pid + '", [{ id: "sdkid' + (++n) + 'abcdef", key: ' + JSON.stringify('habit:docket:' + k) + ', answer: "Done", verdict: "sent", at: Date.UTC(2026, 11, 7, 9, 0), label: "x" }], Date.now()));');
  tick('POWN', 'Walk@2026-12-06/1'); tick('POWN', 'Walk@2026-12-07/1'); tick('POWN', 'Food · Protein@2026-12-07/1'); tick('POWN', 'Second prayer@2026-12-07/1');
  tick('POWN', 'Car: MOT\nbook it@once'); tick('POWN', 'x1@once'); tick('POTHER', 'Walk@2026-12-07/1');
  if (plant && plant.rows) { const f = require('../lib/docket-rows.js').on($); if (f) return [f]; }
  if (plant && plant.code) $(plant.code);
  const run = () => $('return migrate_(Object.assign({ id: "docket-ids-7dec", backup: "backup_docket_ids_7dec" }, docketIdsJob_()));');
  const said = run();
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  const cellOf = pid => JSON.parse(JSON.parse($('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '"));')).todo);
  const g = cellOf('POWN'), ids = g.lists[0].items.map(x => x.id);
  if (ids.some(x => !x) || new Set(ids).size !== ids.length) out.push('the ids are ' + JSON.stringify(ids));
  if (JSON.stringify(ids) !== '["food","walk","walk-2","morning-prayers","x1","car-mot"]') out.push('the ids are ' + JSON.stringify(ids) + ', not the slugs');
  const keys = JSON.parse($('clearCache(); return JSON.stringify(readCols_(TAB.submissions, ["person_id", "key"]).rows.map(r => S(r.person_id) + " " + S(r.key)).sort());') || '[]');
  const want = ['POTHER habit:docket:walk@2026-12-07/1', 'POWN habit:docket:car-mot@once', 'POWN habit:docket:food-protein@2026-12-07/1', 'POWN habit:docket:morning-prayers-s2@2026-12-07/1',
    'POWN habit:docket:walk@2026-12-06/1', 'POWN habit:docket:walk@2026-12-07/1', 'POWN habit:docket:x1@once'];
  if (JSON.stringify(keys) !== JSON.stringify(want)) out.push('the ticks after the job: ' + JSON.stringify(keys));
  const cards = JSON.parse($('docketPoolsSet_(); const g = ' + JSON.stringify(g) + '; return JSON.stringify(docketIdsCards_(g.lists[0].items).map(x => x.id || x.title));'));
  keys.filter(k => k.indexOf('POWN') === 0).forEach(k => { const c = k.replace('POWN habit:docket:', '').split('@')[0]; if (cards.indexOf(c) < 0) out.push('a tick under ' + c + ', which is no card: ' + JSON.stringify(cards)); });
  if (!bk.tabs.backup_docket_ids_7dec || bk.tabs.backup_docket_ids_7dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofDocketIds_();') !== '') out.push('the proof does not hold: ' + $('return proofDocketIds_();'));
  const tidy = JSON.parse($('DOCKET_IDS_ON_ = true; return taskTidy_(' + JSON.stringify(JSON.stringify({ v: 1, lists: [{ name: 'Docket', items: [{ id: 'walk', title: 'Walk' }, { title: 'Walk' }, { title: 'New thing' }] }] })) + ');'));
  if (JSON.stringify(tidy.lists[0].items.map(x => x.id)) !== '["walk","walk-2","new-thing"]') out.push('a save does not give a new item its id: ' + JSON.stringify(tidy.lists[0].items));
  return out;
}
module.exports = { fail: 'a Docket item has no id of its own, or a tick was left under an old key', pass: 'every item its own id on a book(), each tick moved to its card\'s new key, backup first, re-run nothing to do',
  run: (t, tr, p) => faults(p).concat(faults(Object.assign({}, p, { rows: true })).map(x => 'on rows: ' + x)),
  breaks: [{ what: 'ticks left behind', code: 'docketIdsTickKey_ = k => "habit:docket:never-" + k + "@";' }] };
if (require.main === module) { const f = faults().concat(faults({ rows: true }).map(x => 'on rows: ' + x)); f.forEach(x => console.error('docket-ids: ' + x)); console.log('docket-ids: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
