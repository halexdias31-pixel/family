/* @family. — tools/checks/lesson-end.js A LESSON'S END IS ITS LAST DAY, PROVEN ON A BOOK() FIRST (owner, 7 Dec): backend/access-job-lessonEnd7Dec.gs
   run through migrate_ on an in-memory Ledger (placeholder ids only): backup first, a weekday lesson ended 2026-12-04 that lists dates into
   2027 trimmed to its end (its end, start and price kept), a running one and one with no dates past its end left alone, a re-run "nothing to do",
   the proof holding after. because: should.safe+word:time */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: Date.UTC(2026, 11, 7, 10, 0, 0), google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const lesson = (id, time, f) => [id, 'lesson', '"Maths"', 'lesson', '["PT","PL"]', JSON.stringify(time), JSON.stringify(Object.assign({ id, learnerId: 'PL', tutorId: 'PT', perLessonPence: 4000 }, f || {}))];
  const days = (from, n) => Array.from({ length: n }, (_, k) => new Date(Date.UTC(2026, 11, from + k, 9, 30)).toISOString().slice(0, 16));
  mk('things', [require('../lib/backend-vm.js').HEAD.things,
    lesson('L-ENDED', { start: '2026-11-30T09:30', minutes: 180, end: '2026-12-04' }, { rrule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', dates: days(1, 40) }),
    lesson('L-RUNS', { start: '2026-11-30T13:15', minutes: 180, end: '2026-12-18' }, { rrule: 'FREQ=WEEKLY;BYDAY=MO,WE,TH,FR', dates: days(2, 17) }),
    lesson('L-PLAIN', { start: '2026-11-30T18:30', minutes: 120, end: '2026-12-18', every: 21 }, {})]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $('SHARED_SETTINGS.ownerDay = { bounds: [0, 480, 960] };');
  if (plant && plant.pure) $('lessonEndPure_ = ' + plant.pure + ';');
  const run = () => $('return migrate_(Object.assign({ id: "lesson-end-7dec", backup: "backup_lesson_end_7dec" }, lessonEndJob_()));');
  const said = String(run());
  if (/threw/.test(said)) { out.push('the job stopped: ' + said); return out; }
  const L = JSON.parse($('clearCache(); return JSON.stringify(allLessons_().map(x => x.ls));') || '[]'), by = id => L.find(x => x.id === id) || {};
  if (JSON.stringify(by('L-ENDED').dates) !== JSON.stringify(days(1, 4))) out.push('the ended lesson keeps dates past its end: ' + (by('L-ENDED').dates || []).length + ' date(s)');
  if (by('L-ENDED').end !== '2026-12-04' || JSON.parse($('clearCache(); const r = lessonRowsOf_(lessonImg_(), "lesson").find(x => x.id === "L-ENDED"); return r ? r.time : "{}";')).start !== '2026-11-30T09:30' || by('L-ENDED').perLessonPence !== 4000) out.push('the ended lesson changed beyond its dates');
  if (JSON.stringify(by('L-RUNS').dates) !== JSON.stringify(days(2, 17))) out.push('a lesson inside its end changed');
  if (said.indexOf('L-ENDED: 36 date(s) past its end dropped') < 0) out.push('the report lacks the trimmed lesson: ' + said);
  if (!bk.tabs.backup_lesson_end_7dec || bk.tabs.backup_lesson_end_7dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofLessonEnd_();') !== '') out.push('the proof does not hold after the job');
  return out;
}
module.exports = { fail: 'a lesson keeps booked dates past its end', pass: 'lessons trimmed to their end on a book(), backup first, a re-run nothing to do',
  run: (text, tracked, plant) => faults(plant), breaks: [{ what: 'nothing trimmed', pure: '() => null' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('lesson-end: ' + x)); console.log('lesson-end: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
