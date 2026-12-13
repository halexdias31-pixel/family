/* @family. — tools/checks/lesson-tasks.js A LESSON IS A TASK, PROVEN ON A BOOK() FIRST (owner, 13 Dec: "a lesson is just a task with people
   and money involved"): backend/access-job-lessonTasks13Dec.gs run through migrate_ on an in-memory Ledger of made-up lessons (one-off,
   weekly by hours, daily, an rrule with BYDAY and UNTIL, listed dates, removed, moved, swapped and added dates, an end, one or several learners,
   a payer, a place, a venue with no place, a link, money with paid ticks). Each becomes a task row in the same place, and its dates (by the
   one lesson expander, to several last days), its people (tutor, learners, anyone swapped in, payer, its set), its place, its link and its
   price come out the same; a task row is not touched; backup first; a re-run "nothing to do"; the proof holds. Planted: an EXDATE dropped.
   because: should.safe+should.once */
'use strict';
const V = () => require('../lib/backend-vm.js');
const LESSONS = [
  { id: 'L-1', words: '"Maths"', set: ['PT', 'PL', 'PP', 'PO'], time: { when: '2026-09-07T16:00', minutes: 60, hours: 168, end: '2027-07-20' },
    fields: { title: 'Lesson Maths', level: 'Maths GCSE Edexcel 1MA1', tutorId: 'PT', learnerId: 'PL', payerId: 'PP', placeId: 'PLACE-1', link: 'https://meet.example/abc', exdate: '2026-10-26T16:00,2026-12-21T16:00',
      moved: ['2026-11-02T16:00=2026-11-03T17:00'], rdate: ['2026-12-23T10:00'], through: '@family', term: 'autumn',
      money: { set: ['PP', 'PT'], totalPence: 120000, perLessonPence: 4000, tutorPayPence: 2500, paid: ['07/09/2026 – 20/12/2026'] }, made_by: 'PO' } },
  { id: 'L-2', words: '"English"', set: ['PT', 'PL', 'PM'], time: { when: '2026-09-08T10:30', minutes: 90, hours: 24 },
    fields: { tutorId: 'PT', learners: ['PL', 'PM'], venue: 'Some hall', room: '2', moved: ['2026-09-10T10:30=2026-09-10T10:30=PM>PN'], made_by: 'PO' } },
  { id: 'L-3', words: '"Science"', set: [], time: { when: '2026-09-09T09:00', minutes: 45 },
    fields: { tutorId: 'PT', learnerId: 'PL', rrule: 'FREQ=WEEKLY;BYDAY=MO,TH;UNTIL=20261220', placeId: 'PLACE-2', made_by: 'PO' } },
  { id: 'L-5', words: '', set: ['PT', 'PL'], time: { when: '2026-09-11T18:30', minutes: 60 }, fields: { title: 'Lesson', tutorId: 'PT', learners: ['PL', 'PM'], made_by: 'PO' } },
  { id: 'L-4', words: '"Chemistry"', set: ['PT', 'PL'], time: { when: { start: '2026-09-10T15:00', dates: ['2026-09-10T15:00', '2026-09-17T15:00'] }, minutes: 60 },
    fields: { tutorId: 'PT', learnerId: 'PL', money: { totalPence: 9000 }, made_by: 'PO' } },
];
const row = l => [l.id, 'lesson', l.words, '', JSON.stringify(l.set), JSON.stringify(l.time), JSON.stringify(l.fields)];
const TASK = ['T-9', 'task', '"Made-up task"', 'again', JSON.stringify([['PA']]), '', JSON.stringify({ price: 5 })];
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  mk('things', [V().HEAD.things].concat(LESSONS.map(row), [TASK]));
  mk('events_log', [V().HEAD.events_log]); mk('items', [V().HEAD.items]);
  if (plant && plant.code) $(plant.code);
  /* BEFORE: each lesson as the lesson reader saw it, its dates to several last days, its people, place, link and price. */
  const UNTIL = ['2026-12-31', '2027-07-31', '2026-09-30', ''];
  const seen = $('const T = ' + JSON.stringify(LESSONS.map(row)) + ', U = ' + JSON.stringify(UNTIL) + ';'
    + ' return JSON.stringify(T.map(c => { const r = { id: c[0], kind: c[1], words: c[2], goal: c[3], set: c[4], time: c[5], fields: c[6] }, ls = lessonJoinPure_(r), set = JSON.parse(c[4]);'
    + ' const m = ls.agreement || {}; return { dates: U.map(u => lessonOccurPure_(ls, u)), people: [ls.tutorId, ls.payerId, ls.made_by].concat(lessonAllWhoPure_(ls), set).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).sort(),'
    + ' place: ls.placeId || "", link: ls.link || "", price: m.perLessonPence != null ? m.perLessonPence / 100 : m.totalPence != null ? m.totalPence / 100 : null }; }));');
  const before = JSON.parse(seen);
  const said = $('return migrate_(Object.assign({ id: "lesson-tasks-13dec", backup: "backup_lesson_tasks_13dec" }, lessonTasksJob_()));');
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const rowOf = id => bk.tabs.things.v.slice(1).find(r => String(r[0]) === id) || [];
  const after = JSON.parse($('const T = ' + JSON.stringify(LESSONS.map(l => rowOf(l.id))) + ', U = ' + JSON.stringify(UNTIL) + ';'
    + ' return JSON.stringify(T.map(c => { const r = { id: c[0], kind: c[1], words: c[2], goal: c[3], set: c[4], time: c[5], fields: c[6] }, t = itemFields_(storeItemShape_("task"), r);'
    + ' return { kind: c[1], task: t, dates: U.map(u => lessonOccurPure_(t, u)), people: [t.made_by].concat(t.person_id || [], (t.moved || []).map(x => (/>(.+)$/.exec(S(S(x).split("=")[2])) || [])[1])).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).sort(),'
    + ' place: t.place || "", link: t.link || "", price: t.price != null ? t.price : null }; }));'));
  const LESSON_ONLY = ['tutorId', 'learnerId', 'learners', 'payerId', 'through', 'placeId', 'venue', 'room', 'term', 'from', 'money', 'agreementId'];
  LESSONS.forEach((l, i) => { const a = after[i], b = before[i];
    if (a.kind !== 'task') out.push(l.id + ' is still of kind ' + a.kind);
    ['dates', 'people', 'place', 'link', 'price'].forEach(k => { if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) out.push(l.id + '\'s ' + k + ' changed: ' + JSON.stringify(b[k]) + ' -> ' + JSON.stringify(a[k])); });
    LESSON_ONLY.forEach(k => { if (a.task[k] !== undefined) out.push(l.id + ' still holds ' + k); });
    if (/^Lesson /.test(String(a.task.title || '')) || !a.task.title) out.push(l.id + '\'s title: ' + JSON.stringify(a.task.title)); });
  { const t = after[0].task; if (t.title !== 'Maths' || t.level !== 'GCSE' || t.board !== 'Edexcel' || t.spec !== '1MA1') out.push('L-1\'s level not one fact a tag: ' + JSON.stringify([t.title, t.subject, t.level, t.board, t.spec])); }
  { const t = after[3].task; if (t.title !== 'Lesson' || t.subject !== undefined || t.place !== undefined) out.push('a lesson with no subject was given one: ' + JSON.stringify(t)); }
  if (JSON.stringify(rowOf('T-9')) !== JSON.stringify(TASK)) out.push('a task row changed: ' + JSON.stringify(rowOf('T-9')));
  if (!bk.tabs.backup_lesson_tasks_13dec || bk.tabs.backup_lesson_tasks_13dec.v.length < 2) out.push('no backup written');
  if ($('return migrate_(Object.assign({ id: "lesson-tasks-13dec", backup: "backup_lesson_tasks_13dec" }, lessonTasksJob_()));') !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  { const pr = $('clearCache(); return proofLessonTasks_();'); if (pr !== '') out.push('the proof does not hold after the job: ' + pr); }
  return out;
}
module.exports = { fail: 'a lesson does not come out the same as a task (lesson-tasks-13dec)', pass: 'every made-up lesson written as a task on a book(): its dates, people, place, link and price the same, no lesson-only field left, backup first, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant), breaks: [{ what: 'an EXDATE dropped', code: 'const __p = lessonTaskPure_; lessonTaskPure_ = (r, m) => { const o = __p(r, m); delete o.exdate; return o; };' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('lesson-tasks: ' + x));
  console.log('lesson-tasks: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
