/* @family. — tools/checks/owner-reading.js THE OWNER'S READING PLACES, PROVEN ON A BOOK() FIRST (owner, 7 Dec): backend/access-job-ownerReading7Dec.gs
   run through migrate_ on an in-memory Ledger with a made-up todo cell shaped like his (three plans of hand-typed parts, one reading task
   with nine tracks): backup first, only the owner's cell changed, each plan's first day set so that on 2026-12-07 it reads Genesis 3, Job 2
   and Didache 10 (its day's chapter, tickPassage_), the reading task's 00:00 part ticked once, the same on docket rows,
   a re-run "nothing to do" with no second tick. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
const TR = ['00:00', '08:00', '16:00'].map(h => ['bible-year', 'wisdom', 'fathers'].map(p => '9@' + h + '=' + p)).flat();
const CELL = () => ({ v: 1, plans: [
  { id: 'bible-year', name: 'Bible', from: '2026-12-05', parts: [['texts/bible/web/01-genesis', 1, 50], ['texts/bible/web/02-exodus', 1, 40]] },
  { id: 'wisdom', name: 'Wisdom', from: '2026-12-05', parts: [['texts/bible/web/18-job', 1, 42], ['texts/bible/web/19-psalms', 1, 150]] },
  { id: 'fathers', name: 'Fathers', from: '2026-12-05', parts: [['texts/fathers-en/clement', 1, 0], ['texts/fathers-en/didache', 1, 16]] }],
  lists: [{ name: 'Docket', items: [{ title: 'Read 5 minutes', every: 1, minutes: 5, tracks: TR }, { title: 'Walk', every: 1 }] }] });
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: Date.UTC(2026, 11, 7, 9, 0), google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const person = (id, pid, todo) => [id, 'person', '', '', '', '', JSON.stringify({ id, first_name: 'Made', person_id: pid, todo: JSON.stringify(todo) })];
  const other = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Walk' }] }] };
  mk('things', [['id', 'kind', 'words', 'goal', 'set', 'time', 'fields'], person('A', 'POWN', CELL()), person('B', 'POTHER', other)]);
  mk('events_log', [['at', 'who', 'kind', 'what', 'item', 'data']]); mk('items', [['id', 'kind', 'data_1']]);
  mk('submissions', [['person_id', 'key', 'label', 'words', 'answer', 'verdict', 'submitted_at', 'event_id', 'pressed_at', 'photos', 'feedback']]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $('isOwner_ = r => String(r && r.person_id) === "POWN";');
  if (plant && plant.rows) { const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; } }
  if (plant && plant.pure) $('ownerReadingPure_ = ' + plant.pure + ';');
  if (plant && plant.ticks) $('ownerReadingTicks_ = ' + plant.ticks + ';');
  const cellOf = pid => { const r = $('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '") || {});'); try { return JSON.parse(JSON.parse(r).todo || 'null'); } catch (e) { return null; } };
  const run = () => $('return migrate_(Object.assign({ id: "owner-reading-7dec", backup: "backup_owner_reading_7dec" }, ownerReadingJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const g = cellOf('POWN') || {};
  /* read back as the site reads a plan on the day: its passage on 2026-12-07 */
  const at = JSON.parse($('const g = ' + JSON.stringify(g) + '; return JSON.stringify(g.plans.map(p => tickPassage_(p, Math.floor((Date.UTC(2026, 11, 7) - Date.parse(p.from)) / 864e5)).at[0]));') || '[]');
  const want = [['texts/bible/web/01-genesis', 3], ['texts/bible/web/18-job', 2], ['texts/fathers-en/didache', 10]];
  if (JSON.stringify(at) !== JSON.stringify(want)) out.push('today\'s chapters after the job: ' + JSON.stringify(at));
  const strip = c => require('../lib/canon.js').canon(Object.assign({}, c, { plans: (c.plans || []).map(p => Object.assign({}, p, { from: '' })) }));
  if (strip(g) !== strip(CELL())) out.push('more than the plans\' first days changed: ' + JSON.stringify(g).slice(0, 300));
  const ticks = () => JSON.parse($('clearCache(); return JSON.stringify(readCols_(TAB.submissions, ["person_id", "key", "event_id"]).rows.map(r => [S(r.person_id), S(r.key)]));') || '[]');
  const subs = ticks();
  if (subs.length !== 1 || subs[0][0] !== 'POWN' || subs[0][1] !== 'habit:docket:Read 5 minutes@2026-12-07/1') out.push('the morning tick: ' + JSON.stringify(subs));
  if (JSON.stringify(cellOf('POTHER')) !== JSON.stringify(other)) out.push('another person\'s cell changed');
  if (!bk.tabs.backup_owner_reading_7dec || bk.tabs.backup_owner_reading_7dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if (ticks().length !== 1) out.push('a re-run ticked again');
  if ($('return proofOwnerReading_();') !== '') out.push('the proof does not hold after the job');
  /* THEN BY TICKS (owner-reading-ticks-7dec): each plan's chapters read written once, the site reading the same chapters with no tick. */
  if (plant && plant.tpure) $('ownerReadingTicksPure_ = ' + plant.tpure + ';');
  const said2 = $('return migrate_(Object.assign({ id: "owner-reading-ticks-7dec", backup: "backup_owner_reading_ticks_7dec" }, ownerReadingTicksJob_()));');
  if (/threw/.test(String(said2))) out.push('the ticks job stopped: ' + said2);
  const g2 = cellOf('POWN') || {};
  const at2 = JSON.parse($('const g = ' + JSON.stringify(g2) + '; return JSON.stringify(g.plans.map(p => tickPassage_(p, tickPlanN_(p, {}, "2026-12-08 09:00", p.id, 0)).at[0]));') || '[]');
  if (JSON.stringify(at2) !== JSON.stringify(want)) out.push('with no tick, the chapters after the ticks job: ' + JSON.stringify(at2));
  if (!bk.tabs.backup_owner_reading_ticks_7dec || bk.tabs.backup_owner_reading_ticks_7dec.v.length < 2) out.push('the ticks job wrote no backup');
  if ($('return migrate_(Object.assign({ id: "owner-reading-ticks-7dec", backup: "backup_owner_reading_ticks_7dec" }, ownerReadingTicksJob_()));') !== 'nothing to do') out.push('a re-run of the ticks job was not "nothing to do"');
  if ($('return proofOwnerReadingTicks_();') !== '') out.push('the ticks job\'s proof does not hold');
  return out;
}
module.exports = { fail: 'the owner\'s reading plans are not at today\'s chapters', pass: 'Genesis 3, Job 2 and Didache 10 today on a book(), the morning ticked once, backup first, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)),
  breaks: [{ what: 'nothing changed', pure: 'got => null' }, { what: 'the morning not ticked', ticks: 'got => []' }, { what: 'no chapters read written', tpure: 'got => null' }] };
if (require.main === module) {
  const f = faults().concat(faults({ rows: true }).map(x => 'on rows: ' + x)); f.forEach(x => console.error('owner-reading: ' + x));
  console.log('owner-reading: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
