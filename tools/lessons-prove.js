/* @family. — tools/lessons-prove.js (--prove): LESSONS, PLACES AND AGREEMENTS ARE THINGS (owner, 4 Dec). Red unless: no backend code but the
   move job (access-job-*.gs) and the store's own until-the-switch branch (store-lessons.gs) reads a person's `lessons` cell; the booking post
   paths write only through the store (lessonPut_, placePut_), whose things branch is the one make-a-thing write (store-things.gs thingWrite_),
   so there is no separate booking write path; and a lesson, its agreement and a place read back from their things rows exactly.
   because: should.once (each fact in one place) */
'use strict';
const fs = require('fs'), path = require('path');
const be = path.join(__dirname, '..', 'backend'), bad = [];
const src = f => fs.readFileSync(path.join(be, f), 'utf8');
const CELL = /lessonsCellOf_|lessonsCellAll_|lessonSave_|\.lessons\)|\br\.lessons\b|\.lessons\b\s*\)/;
fs.readdirSync(be).filter(f => f.endsWith('.gs') && !/^access-job-/.test(f) && f !== 'store-lessons.gs' && f !== 'cards-gen.gs').forEach(f =>
  src(f).split('\n').forEach((l, i) => { if (!/^\s*(\/\/|\/\*)/.test(l) && CELL.test(l)) bad.push(f + ':' + (i + 1) + ' reads a lessons cell'); }));
/* the store reads a cell only while the move is unproven */
src('store-lessons.gs').split('\n').forEach((l, i) => { if (CELL.test(l) && !/lessonsInThings_\(\)/.test(l) && !/^\s*(return lessonSave_|const t = read\(TAB\.people\), row = t\.rows\.find\(r => lessonsCellOf_)/.test(l)) bad.push('store-lessons.gs:' + (i + 1) + ' reads a lessons cell outside the until-the-switch branch'); });
/* THE BOOKING PATHS WRITE ONLY THROUGH THE STORE */
fs.readdirSync(be).filter(f => /^post-booking.*\.gs$/.test(f)).forEach(f => src(f).split('\n').forEach((l, i) => {
  if (/itemPut_\(\s*'lessons'|['"]lessons['"]\s*[,:]|lessonSave_|setCells?\([^)]*lessons/.test(l)) bad.push(f + ':' + (i + 1) + ' writes a lesson other than through the store'); }));
if (!/lessonPut_\(got\.ls\)/.test(src('post-booking.gs'))) bad.push('a booking is not written by lessonPut_');
const st = src('store-lessons.gs');
if (!/function lessonPut_[\s\S]*?thingWrite_\(/.test(st) || !/function placePut_[\s\S]*?thingWrite_\(/.test(st)) bad.push('lessonPut_/placePut_ do not write through thingWrite_');
if (/\b(setCells?|addRow|appendRow|setValues)\(/.test(st)) bad.push('store-lessons.gs writes a sheet itself, not through thingWrite_');
if (!/function thingWrite_/.test(src('store-things.gs'))) bad.push('no thingWrite_ in store-things.gs');
/* EXACT READ-BACK (pure parts) */
const sh = fs.readFileSync(path.join(__dirname, '..', 'js', 'shared-things.js'), 'utf8');
const pure = st.slice(st.indexOf('/* ---------- PURE'), st.indexOf('/* ---------- WHERE THEY ARE READ'));
const P = new Function('S', sh + '\nconst jsonOr_ = (v, d) => { const x = thingJson_(v); return x === undefined ? d : x; };\nconst agreementIdOf_ = l => "A-" + S(l);\n' + pure + '; return { lessonThingsPure_, lessonJoinPure_, placeThingPure_, placeJoinPure_, sameDeepPure_ };')(v => (v === undefined || v === null ? '' : String(v)));
const ls = { id: 'L-x', start: '2026-12-09T18:00', minutes: 120, tutorId: 'T', learnerId: 'C', learners: ['C'], payerId: 'A', placeId: 'PL-x', subject: 'Maths', level: 'GCSE', meet: 'https://meet.google.com/abc-defg-hij', paid: {}, agreement: { set: ['A', 'T'], totalPence: 3000, perLessonPence: 3000, tutorPayPence: 1400 } };
const rows = P.lessonThingsPure_(ls, ['T', 'C', 'A', 'K']);
if (rows.length !== 2 || !P.sameDeepPure_(P.lessonJoinPure_(rows[0], rows[1]), ls)) bad.push('a lesson does not read back from its things rows');
if (/Pence|"paid"/.test(rows[0].fields)) bad.push("a lesson's own row holds money (it is its agreement's)");
if (JSON.parse(rows[1].set).indexOf('C') >= 0) bad.push("an agreement's set holds the child");
const pl = { id: 'PL-x', name: 'Online', meet: 'https://meet.google.com/abc-defg-hij' };
if (!P.sameDeepPure_(P.placeJoinPure_(P.placeThingPure_(pl, 'K')), pl)) bad.push('a place does not read back from its things row');
if (bad.length) { console.error('lessons-prove:\n' + bad.join('\n')); process.exit(1); }
console.log('lessons-prove: no lessons cell read after the switch; booking writes only through the one thing write; lessons, agreements and places read back exactly');
// @check
