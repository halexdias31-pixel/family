/* @family. — tools/checks/person-lessons.js THE LESSON ROW IS THE ONLY TRUTH (owner, 9 Dec). Two halves:
   1. backend/access-job-personLessons9Dec.gs through migrate_ on an in-memory Ledger: a learner whose old `lessons` copy lists a weekly
      lesson's dates past the lesson row's own end (a lesson that stopped), a tutor, and a person with no copy. The copy is cut and kept whole
      in the backup, every other field kept, each person's lesson list as the site draws it the same, the dates past the end gone with the
      copy (said in the job's words); a re-run "nothing to do"; the proof holds; the job is in MIGRATIONS. A copy naming a lesson that is no
      lesson row, or holding a date the row does not before its end, is refused with nothing changed.
   2. No code reads or writes a person's `lessons` field again: backend/*.gs (the job's own file aside), js/ and kinds.json (no `lessons`
      cell, no `lessons` column on the people tab). Planted: the job that keeps the copy; one that does not back up; a reader put back.
   because: should.once+should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const V = () => require('../lib/backend-vm.js');
const ROOT = path.join(__dirname, '../..');
const JOB = 'backend/access-job-personLessons9Dec.gs';
function run(plant, copyOf) {
  const bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const th = (id, kind, f) => [id, kind, '', '', '', '', JSON.stringify(f)];
  /* the lesson as the site uses it: weekly on Wednesdays from 4 Nov, ended 2 Dec; its row made by the store's own pure step. */
  const ls = { id: 'L1', subject: 'Maths', learnerId: 'P1', payerId: 'P1', tutorId: 'P2', start: '2026-11-04T16:00', minutes: 60, rrule: 'FREQ=WEEKLY', end: '2026-12-02' };
  const lr = Object.assign({}, ls, { when: ls.start }); delete lr.start; /* the row in the one `when`; the copy in its old `start` and `dates` */
  const row = JSON.parse($('return JSON.stringify(lessonItemsPure_(' + JSON.stringify(lr) + ', ["P1", "P2"])[0]);'));
  const dates = ['2026-11-04', '2026-11-11', '2026-11-18', '2026-11-25', '2026-12-02', '2026-12-09', '2026-12-16', '2027-01-06'].map(d => d + 'T16:00');
  const copy = copyOf ? copyOf(ls, dates) : { v: 1, lessons: [Object.assign({}, ls, { dates })] };
  const P1 = { id: 'A1', person_id: 'P1', first_name: 'Made', lessons: JSON.stringify(copy), favourite_colour: 'blue' };
  mk('things', [V().HEAD.things, th('A1', 'person', P1), th('A2', 'person', { id: 'A2', person_id: 'P2', first_name: 'Tutor', role: 'tutor' }),
    th('A3', 'person', { id: 'A3', person_id: 'P3', first_name: 'Other' }), [row.id, row.kind, row.words, row.goal, row.set, row.time, row.fields]]);
  mk('events_log', [V().HEAD.events_log]);
  if (plant && plant.code) $(plant.code);
  return { bk, $, go: () => $('return migrate_(Object.assign({ id: "person-lessons-gone-9dec", backup: "backup_person_lessons_9dec" }, personLessonsJob_()));') };
}
function faults(plant) {
  const out = [], R = run(plant), site = () => R.$('return JSON.stringify(personLessonsSite_());');
  const before = site(), said = R.go();
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  if (!/dates past their lesson's end gone with the copy: 3 in 1 lesson/.test(said)) out.push('the job does not say the 3 dates past the end went: ' + said);
  if (site() !== before) out.push('a lesson list on the site changed');
  const p = JSON.parse(R.$('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "P1") || {});'));
  if (p.lessons !== undefined && String(p.lessons) !== '') out.push('the copy was kept');
  if (p.favourite_colour !== 'blue' || p.first_name !== 'Made') out.push('another person field changed');
  const bkp = R.bk.tabs.backup_person_lessons_9dec, lines = bkp ? bkp.v.slice(1) : [];
  if (!lines.some(l => l[2] === 'lessons' && /2027-01-06/.test(String(l[3])))) out.push('the backup does not hold the old copy');
  if (R.go() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  const pr = R.$('return proofPersonLessons_();'); if (pr !== '') out.push('the proof does not hold: ' + pr);
  /* refused, nothing changed: a lesson only the copy has; a date before the end the row does not have. */
  [['a lesson that is no row', (ls, d) => ({ v: 1, lessons: [Object.assign({}, ls, { dates: d }), Object.assign({}, ls, { id: 'L9', dates: d })] })],
    ['a date before the end the row lacks', (ls, d) => ({ v: 1, lessons: [Object.assign({}, ls, { dates: d.concat(['2026-11-05T16:00']) })] })]].forEach(([what, f]) => {
    const Q = run(null, f), got = Q.go();
    if (!/threw: a copy is not the lesson rows/.test(String(got))) out.push(what + ' was not refused: ' + got);
    if (Q.bk.tabs.backup_person_lessons_9dec) out.push(what + ': something was written before the refusal'); });
  if (!/'person-lessons-gone-9dec'/.test(fs.readFileSync(path.join(ROOT, 'backend/access-jobs.gs'), 'utf8'))) out.push('person-lessons-gone-9dec is not in MIGRATIONS');
  return out;
}
/* NO CODE READS OR WRITES A PERSON'S `lessons` FIELD: r.lessons, row.lessons, p.lessons, me.lessons, person.lessons (and ['lessons'] on
   them), the old cell's helpers, itemPut_('lessons', ...); and kinds.json declares no `lessons` cell and no people column. */
const SRC_RE = /\b(?:r|row|p|me|person|holder|who|viewer|x\.row)(?:\.lessons\b|\[['"`]lessons['"`]\])|\blessonsCell(?:Of|All)_\b|\blessonSave_\b|\bitemPut_\(\s*['"`]lessons['"`]|\bLESSONS_CELL_MAX\b|ITEM_CELL_KINDS\.lessons\b/;
function named(read, plant) {
  const out = [], strip = t => t.replace(require('../lib/gen.js').COMMENT_RE, ' ');
  const files = fs.readdirSync(path.join(ROOT, 'backend')).filter(f => f.endsWith('.gs') && 'backend/' + f !== JOB && f !== 'constants.gs' && f !== 'cards-gen.gs').map(f => 'backend/' + f)
    .concat(fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && f !== 'core.js' && f !== 'kinds.js').map(f => 'js/' + f));
  files.forEach(f => { let t = read(f); if (plant && plant.file === f) t = t.replace(plant.find, plant.put); const m = strip(t).match(SRC_RE); if (m) out.push(f + ' reads or writes a person\'s lessons field: ' + m[0]); });
  let K = read('data/settings/kinds.json'); if (plant && plant.file === 'data/settings/kinds.json') K = K.replace(plant.find, plant.put);
  const k = JSON.parse(K);
  if ((k.cells || {}).lessons) out.push('kinds.json still declares a `lessons` cell on a person');
  if ((((k.ledger || {}).columns || {}).people || []).indexOf('lessons') >= 0) out.push('kinds.json still lists `lessons` among the people columns');
  return out;
}
module.exports = { fail: 'a person\'s old lessons copy is kept, or code reads or writes it again', pass: 'the old lessons copy cut on a book() (backed up, each site lesson list the same, only dates past the end gone); no code reads or writes it',
  run: (t, tr, p) => (p && p.file ? named(t, p) : faults(p).concat(named(t, null))),
  breaks: [{ what: 'the copy kept', code: 'personLessonsJob_ = (f => () => { const j = f(); j.parts[0].to = () => ({}); return j; })(personLessonsJob_);' },
    { what: 'the job without a backup', code: 'tabPut_ = function () {};' },
    { what: 'a reader put back', file: 'backend/store-lessons.gs', find: 'function lessonFind_(id) {', put: 'function lessonFind_(id, r) { if (r && r.lessons) return null;' },
    { what: 'the cell declared again', file: 'data/settings/kinds.json', find: '"cells": {', put: '"cells": {"lessons": {"store": {"in": "person"}}, ' }] };
if (require.main === module) { const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = faults().concat(named(rd, null)); f.forEach(x => console.error('person-lessons: ' + x)); console.log('person-lessons: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
