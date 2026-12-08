/* @family. — tools/checks/lesson-money.js LESSON + AGREEMENT -> ONE LESSON, PROVEN ON A BOOK() FIRST (owner-approved, 7 Dec): an in-memory
   Ledger with two lessons in the old form (a lesson row whose agreementId names its agreement row, the money and the payer and tutor there),
   a lesson with no money, and an agreement no lesson names; backend/access-job-lessonMoney7Dec.gs through migrate_: backup first; each lesson
   reads exactly as before (allLessons_: subject, time, money, paid, the agreement's set); the two agreement rows are cut, the orphan left; no
   lesson names an agreement; a lesson written after (lessonPut_) holds its money and makes no agreement row; a child viewer's lesson carries no
   price before or after; a re-run "nothing to do". Planted: the paid ticks dropped. because: should.safe+should.private */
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
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const lesson = (id, f) => [id, 'lesson', '"Maths"', 'lesson', '["PT","PL","PP"]', JSON.stringify({ start: '2026-12-12T10:00', minutes: 60, every: 21, end: '2027-03-27' }),
    JSON.stringify(Object.assign({ id, learnerId: 'PL', tutorId: 'PT', payerId: 'PP', placeId: '' }, f || {}))];
  const agree = (id, f, set) => [id, 'agreement', '', 'agreement', JSON.stringify(set), '', JSON.stringify(f)];
  mk('things', [require('../lib/backend-vm.js').HEAD.things,
    lesson('L-A', { agreementId: 'A-L-A' }), agree('A-L-A', { lessonId: 'L-A', perLessonPence: 3000, totalPence: 30000, tutorPayPence: 2400, paid: ['2026-12-12'] }, ['PP', 'PT']),
    lesson('L-B', { agreementId: 'A-L-B' }), agree('A-L-B', { lessonId: 'L-B', perLessonPence: 4500, seatPence: 500 }, ['PP', 'PT']),
    lesson('L-C', {}), agree('A-L-X', { lessonId: 'L-X', perLessonPence: 1 }, ['PP'])]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  if (plant && plant.code) $(plant.code);
  const lessons = () => $('clearCache(); return JSON.stringify(allLessons_().map(x => x.ls).sort((a, b) => a.id < b.id ? -1 : 1));');
  const before = lessons();
  if (!/"perLessonPence":3000/.test(before) || !/"paid":\["2026-12-12"\]/.test(before)) return ['the old form does not read (setup): ' + before.slice(0, 300)];
  const kid = () => $('return JSON.stringify(allLessons_().map(x => lessonForViewerPure_(x.ls, "student")));');
  const kidBefore = kid();
  const run = () => $('return migrate_(Object.assign({ id: "lesson-money-7dec", backup: "backup_lesson_money_7dec" }, lessonMoneyJob_()));');
  const said = run();
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  const sd = s => require('../lib/canon.js').canon(s);
  if (sd(lessons()) !== sd(before)) out.push('a lesson reads differently: ' + lessons().slice(0, 300) + ' / ' + before.slice(0, 300));
  const ag = bk.tabs.things.v.slice(1).filter(r => r[1] === 'agreement').map(r => r[0]);
  if (JSON.stringify(ag) !== '["A-L-X"]') out.push('the agreement rows after: ' + JSON.stringify(ag));
  if (bk.tabs.things.v.slice(1).some(r => r[1] === 'lesson' && /agreementId/.test(r[6]))) out.push('a lesson still names an agreement');
  if (sd(kid()) !== sd(kidBefore) || /Pence|paid/.test(kid())) out.push('a child\'s lesson changed or carries money: ' + kid().slice(0, 200));
  if (!bk.tabs.backup_lesson_money_7dec || bk.tabs.backup_lesson_money_7dec.v.length < 3) out.push('no backup of the rows');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofLessonMoney_();') !== '') out.push('the proof does not hold');
  $('const ls = lessonFind_("L-B"); ls.agreement.perLessonPence = 4600; withWriteLock_(() => lessonPut_(ls), { block: true });');
  if (bk.tabs.things.v.slice(1).filter(r => r[1] === 'agreement').length !== 1) out.push('a lesson written after made an agreement row');
  if ($('clearCache(); return String(lessonFind_("L-B").agreement.perLessonPence);') !== '4600') out.push('a lesson written after does not read its money back');
  return out;
}
module.exports = { fail: 'a lesson does not hold its own money, or reads differently', pass: 'each lesson holds its money on a book(), reading as before, agreement rows cut, a child sees no price, re-run nothing to do',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the paid ticks dropped', code: 'lessonMoneyPlan_ = (function (f) { return function (img) { const p = f(img); Object.keys(p.lessons).forEach(k => { const o = JSON.parse(p.lessons[k]); if (o.money) delete o.money.paid; p.lessons[k] = JSON.stringify(o); }); return p; }; })(lessonMoneyPlan_);' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('lesson-money: ' + x)); console.log('lesson-money: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
