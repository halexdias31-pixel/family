/* @family. — tools/checks/term-end.js LESSONS END AT THE END OF THE TERM, PROVEN ON A BOOK() FIRST (owner, 5 Dec): js/shared-terms.js
   tdTermEnd_ gives England's last day of the autumn term as 2026-12-18 (the day before the 2026-12-19 holiday), a booking with no end takes
   it (post-booking.gs lessonEnd_), and backend/access-job-termEnd5Dec.gs run through migrate_ on an in-memory Ledger: backup first, an
   open lesson and one ending in March cut to 2026-12-18 (booked dates past it dropped, the price kept), one ending before it and a one-off
   left alone, its report naming each id with its old and new last session and its count, a re-run "nothing to do". because: should.safe+word:time */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: Date.UTC(2026, 11, 5, 10, 0, 0), google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const lesson = (id, time, f) => [id, 'lesson', '"Maths"', 'lesson', '["PT","PL"]', JSON.stringify(time), JSON.stringify(Object.assign({ id, learnerId: 'PL', tutorId: 'PT', perLessonPence: 4000 }, f || {}))];
  const wk = ['2026-12-12', '2026-12-19', '2027-01-09'].map(d => d + 'T16:00');
  mk('things', [require('../lib/backend-vm.js').HEAD.things,
    lesson('L-OPEN', { start: '2026-11-07T10:00', minutes: 60, every: 21 }, {}),
    lesson('L-MAR', { start: '2026-12-02T16:00', minutes: 60, every: 21, end: '2027-03-27' }, { rrule: 'FREQ=WEEKLY;BYDAY=SA', dates: wk }),
    lesson('L-SHORT', { start: '2026-11-04T16:00', minutes: 60, every: 21, end: '2026-12-09' }, {}),
    lesson('L-ONCE', { start: '2027-01-09T09:00', minutes: 60, end: '2027-01-09' }, {})]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  if (plant && plant.rows) { const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; } }
  $('SHARED_SETTINGS.ownerDay = { bounds: [0, 480, 960] };');
  if (plant && plant.pure) $('termEndPure_ = ' + plant.pure + ';');
  const te = $('return tdTermEnd_("2026-12-05") + " " + tdTermEnd_("2026-12-18") + " " + tdTermEnd_("2026-12-19");');
  if (!plant && te !== '2026-12-18 2026-12-18 2027-03-25') out.push('tdTermEnd_ (2026-12-05, 12-18, 12-19): ' + te);
  if ($('return lessonEnd_({}, { start: "2026-12-07T16:00", rrule: "FREQ=WEEKLY" });') !== '2026-12-18') out.push('a booking with no end does not end with the term');
  if ($('return lessonEnd_({ end: "2026-12-10" }, { start: "2026-12-07T16:00", rrule: "FREQ=WEEKLY" });') !== '2026-12-10') out.push('an end asked is not kept');
  const run = () => $('return migrate_(Object.assign({ id: "term-end-5dec", backup: "backup_term_end_5dec" }, termEndJob_()));');
  const said = String(run());
  if (/threw/.test(said)) { out.push('the job stopped: ' + said); return out; }
  const L = JSON.parse($('clearCache(); return JSON.stringify(allLessons_().map(x => x.ls));') || '[]'), by = id => L.find(x => x.id === id) || {};
  if (by('L-OPEN').end !== '2026-12-18' || by('L-MAR').end !== '2026-12-18') out.push('ends after the job: ' + L.map(x => x.id + '=' + x.end).join(' '));
  if (by('L-SHORT').end !== '2026-12-09' || by('L-ONCE').end !== '2027-01-09') out.push('a lesson inside its term changed: ' + L.map(x => x.id + '=' + x.end).join(' '));
  if (JSON.stringify(by('L-MAR').dates) !== JSON.stringify([wk[0]])) out.push('the booked dates past the end not dropped: ' + JSON.stringify(by('L-MAR').dates));
  if (by('L-MAR').perLessonPence !== 4000 || by('L-OPEN').perLessonPence !== 4000) out.push('a price changed');
  ['L-OPEN: last no end -> 2026-12-12, 6 session(s)', 'L-MAR: last 2027-03-24 -> 2026-12-16, 3 session(s)'].forEach(x => { if (said.indexOf(x) < 0) out.push('the report lacks "' + x + '": ' + said); });
  if (!bk.tabs.backup_term_end_5dec || bk.tabs.backup_term_end_5dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofTermEnd_();') !== '') out.push('the proof does not hold after the job');
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)), breaks: [{ what: 'nothing ended', pure: '() => null' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('term-end: ' + x));
  console.log('term-end: ' + (f.length ? 'FAIL' : 'the autumn term ends 2026-12-18; lessons past it ended on a book(), backup first, report per id'));
  process.exit(f.length ? 1 : 0);
}
