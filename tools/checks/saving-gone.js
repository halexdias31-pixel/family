/* @family. — tools/checks/saving-gone.js THE SAVING FEATURE GONE, PROVEN ON A BOOK() FIRST (7 Dec): backend/access-job-savingGone7Dec.gs
   through migrate_ on an in-memory Ledger whose items and things tabs hold a row of each of the nine kinds (one in both, as the move jobs left
   them) beside a person, a task and a setting: every row of the nine is cut from both tabs and kept whole in the backup, every other row as it
   was; a re-run "nothing to do"; the proof holds; no move job and no songs seed is left in MIGRATIONS. Planted: one kind kept. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
const NINE = ['favourite', 'fav_link', 'spotlight', 'archive', 'work_file', 'media', 'film', 'song', 'reel'];
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const th = (id, kind, f) => [id, kind, '', '', '', '', JSON.stringify(f)];
  const keep = [th('A', 'person', { id: 'A', first_name: 'Made', person_id: 'P1' }), th('T1', 'task', { title: 'Walk' }), th('travel_fee', 'setting', { key: 'travel_fee', value: '5', what_it_does: 'y' })];
  mk('things', [require('../lib/backend-vm.js').HEAD.things, ...keep.slice(0, 2), ...NINE.map((k, i) => th('S' + i, k, { title: 'made ' + k })), keep[2]]);
  mk('items', [require('../lib/backend-vm.js').HEAD.items, ['S0', 'favourite', JSON.stringify({ title: 'made favourite' })], ['Q1', 'question', JSON.stringify({ q: 'x' })], ['S7', 'song', JSON.stringify({ title: 'made song' })]]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]);
  if (plant && plant.code) $(plant.code);
  const run = () => $('return migrate_(Object.assign({ id: "saving-gone-7dec", backup: "backup_saving_gone_7dec" }, savingGoneJob_()));');
  const said = run();
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  const thingsKinds = bk.tabs.things.v.slice(1).map(r => r[1]), itemsKinds = bk.tabs.items.v.slice(1).map(r => r[1]);
  const left = thingsKinds.concat(itemsKinds).filter(k => NINE.indexOf(k) >= 0);
  if (left.length) out.push('rows of the saving feature left: ' + left.join(', '));
  if (JSON.stringify(thingsKinds) !== '["person","task","setting"]' || JSON.stringify(itemsKinds) !== '["question"]') out.push('other rows changed: things ' + thingsKinds + ' / items ' + itemsKinds);
  const bkp = bk.tabs.backup_saving_gone_7dec; if (!bkp || bkp.v.length - 1 < NINE.length + 2) out.push('the backup holds ' + (bkp ? bkp.v.length - 1 : 0) + ' rows, not ' + (NINE.length + 2));
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofSavingGone_();') !== '') out.push('the proof does not hold: ' + $('return proofSavingGone_();'));
  const ids = JSON.parse($('return JSON.stringify(MIGRATIONS.map(m => m.id));'));
  const stale = ids.filter(id => NINE.some(k => id === 'things-' + k) || id === 'songs-seed-30nov'); if (stale.length) out.push('jobs of the saving feature left: ' + stale.join(', '));
  return out;
}
module.exports = { fail: 'the saving feature\'s rows or jobs are not gone, or other rows changed', pass: 'the nine kinds cut from items and things on a book(), each backed up, others kept, re-run nothing to do',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'songs kept', code: 'SAVING_KINDS_.splice(SAVING_KINDS_.indexOf("song"), 1);' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('saving-gone: ' + x)); console.log('saving-gone: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
