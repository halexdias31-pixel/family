/* @family. — tools/checks/when-one.js ONE WHEN, PROVEN ON A BOOK() (owner, 9 Dec: a task's due date and a lesson's time are the same field):
   three people's Dockets (the owner's with every old time name: an event's start and rule, a dated one-off with its time of day, an overdue
   `due`, a bare-day start, a rotation's start, a repeat's day, a repeat's unread `due`; one with a date; one cell not a Docket) and three lessons (a rule and
   its booked dates; a rule alone; one still tied to an agreement row) through the registered job when-one-9dec: its backup first, every old
   value in it; no time lost (each old value in the new `when`, or the item left on its old names); the left ones exactly as they were; the
   Docket says, sorts, orders, counts, keys and occurs the same at several times; each lesson reads the same and draws the same dates; the
   other cells as they were; as cell and as rows; a re-run "nothing to do"; the proof holds. Also whenWrite_ and whenRead_ round-trip each form.
   Planted: the job run without a backup; the job losing a time. because: should.once+should.safe */
'use strict';
const L = () => require('../lib/docket-rows.js'), { canon } = require('../lib/canon.js');
const NOWS = ['2026-12-07 07:30', '2026-12-09 10:45', '2026-12-11 23:30', '2026-12-25 12:00'];
const OWN = { v: 1, lists: [{ name: 'Docket', items: [
  { id: 'bills', title: 'Pay bills', start: '2026-12-25T00:00', rrule: 'FREQ=MONTHLY;BYMONTHDAY=25' },
  { id: 'dentist', title: 'Dentist', date: '2026-12-10', at: '09:30', minutes: 30 },
  { id: 'report', title: 'Report', due: '2026-12-06' },
  { id: 'allday', title: 'Fair', start: '2026-12-11' },
  { id: 'laundry', title: 'Laundry', every: 6, start: '2026-12-01T08:00', minutes: 10 },
  { id: 'stretch', title: 'Stretch', every: 3, date: '2026-12-01', at: '07:00', minutes: 10 },
  { id: 'weekly', title: 'Weekly', every: 21, due: '2026-12-01' },
  { id: 'plain', title: 'Plain', minutes: 5 }] }] };
const B = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Walk', date: '2026-12-12' }] }] };
const lesson = (id, time, f) => [id, 'lesson', '"Maths"', 'lesson', '["PT","PL"]', JSON.stringify(Object.assign({ minutes: 60, end: '2027-03-27' }, time)),
  JSON.stringify(Object.assign({ id, learnerId: 'PL', tutorId: 'PT', payerId: 'PP', placeId: '', learners: ['PL'] }, f || {}))];
function faults(plant) {
  const out = [], x = L().book(OWN), $ = x.$, OLD = JSON.parse($('return JSON.stringify(WHEN_OLD_);')); /* the old names, from the reader */
  x.bk.tabs.things.v.push(x.person('B', 'PB', B).slice(), x.person('C', 'PC', 'not json').slice(),
    lesson('L-A', { start: '2026-12-12T10:00', every: 21 }, { dates: ['2026-12-12T10:00', '2026-12-20T11:00', '2027-01-09T10:00'] }),
    lesson('L-B', { start: '2026-12-08T16:30', every: 21 }),
    lesson('L-C', { start: '2026-12-09T17:00' }, { agreementId: 'A-L-C' }));
  { const f = L().on($); if (f) return [f]; } /* ONE STORE (9 Dec): the Docket is rows, always */
  if (plant && plant.code) $(plant.code);
  const cell = pid => $('clearCache(); return read(TAB.people).rows.find(r => r.person_id === "' + pid + '").todo;');
  const look = g => $('const g = ' + JSON.stringify(g) + '; tickCycleSet_(g); const it = g.lists[0].items; return JSON.stringify(' + JSON.stringify(NOWS) + '.map(now => { const t = tickMin_(now), T = now.replace(" ", "T");'
    + ' return [tickSay_(tickNowNextOf_(it, now, [])), tickSort_(it, now).open, tickOrder_(it, it.map((x, i) => i), now), it.map(x => [tickEv_(x), tickCount_(x, now), tickKey_(x, "docket", x.id || x.title, T, [], true), tickOccur_(x, t - 30 * 1440, t + 90 * 1440), whenRead_(x)])]; }));');
  const lessons = () => $('clearCache(); return JSON.stringify(allLessons_().map(x => x.ls).sort((a, b) => a.id < b.id ? -1 : 1).map(ls => [ls.id, whenRead_(ls), lessonOccurPure_(ls, "2027-06-30"), whenStrip_(ls)]));');
  /* BEFORE, read the old way: the old names as the reader read them until step 3 (whenOld_). */
  $('globalThis.WHEN_NEW_ = whenRead_; whenRead_ = whenOld_;');
  const before = look(OWN), bB = cell('PB'), bC = cell('PC');
  $('whenRead_ = WHEN_NEW_;');
  const run = () => $('return MIGRATIONS.find(m => m.id === "when-one-9dec").run();');
  const s = run();
  if (/threw/.test(String(s)) || s === 'nothing to do') return ['the job: ' + s];
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  /* THE BACKUP FIRST: the registered job names its backup, and every old value is in it. */
  const bk = x.bk.tabs.backup_when_one_9dec, held = bk ? JSON.stringify(bk.v) : '';
  if (!bk) out.push('no backup tab backup_when_one_9dec');
  else ['2026-12-25T00:00', '2026-12-10', '2026-12-06', '2026-12-11', '2026-12-01T08:00', '2026-12-20T11:00', '2026-12-08T16:30', '2026-12-12'].forEach(v => { if (held.indexOf(v) < 0) out.push('the backup lacks ' + v); });
  /* NO TIME LOST: each item's old values are in its `when`, or it kept its old names untouched. */
  const g = JSON.parse(cell('POWN')), it = g.lists[0].items;
  OWN.lists[0].items.forEach(o => { const n = it.find(y => y.id === o.id); if (!n) { out.push('the item ' + o.id + ' is gone'); return; }
    const vals = [].concat(...OLD.map(f => [].concat(o[f] == null ? [] : o[f]))), kept = OLD.every(f => JSON.stringify(n[f]) === JSON.stringify(o[f])), w = JSON.stringify(n.when == null ? '' : n.when);
    if (!kept && vals.some(v => w.indexOf(v) < 0)) out.push('a time was lost: ' + JSON.stringify(o) + ' -> ' + JSON.stringify(n));
    if (!kept && OLD.some(f => f in n)) out.push('an old name is left beside when: ' + JSON.stringify(n)); });
  const moved = it.filter(y => y.when != null).map(y => y.id).sort().join(',');
  if (moved !== 'allday,bills,dentist,laundry,report,stretch') out.push('the items moved: ' + moved + ' (not allday, bills, dentist, laundry, report, stretch)');
  if (canon(JSON.stringify(it.find(y => y.id === 'weekly'))) !== canon(JSON.stringify(OWN.lists[0].items[6]))) out.push('a repeat\'s unread due was changed: ' + JSON.stringify(it.find(y => y.id === 'weekly')));
  if (look(g) !== before) out.push('the Docket reads differently after');
  const gB = JSON.parse(cell('PB')).lists[0].items[0];
  if (gB.when !== '2026-12-12' || 'date' in gB) out.push('B\'s item: ' + JSON.stringify(gB));
  if (cell('PC') !== bC) out.push('a cell that is not a Docket changed');
  /* EACH LESSON AS IT WAS WRITTEN: its rule's start and its booked dates (the old reader read them so), drawn the same. */
  const LW = JSON.parse(lessons()), lw = id => (LW.find(l => l[0] === id) || [])[1] || {};
  if (JSON.stringify(lw('L-A')) !== JSON.stringify({ start: '2026-12-12T10:00', dates: ['2026-12-12T10:00', '2026-12-20T11:00', '2027-01-09T10:00'], day: null })) out.push('L-A reads ' + JSON.stringify(lw('L-A')));
  if (JSON.stringify(lw('L-B')) !== JSON.stringify({ start: '2026-12-08T16:30', dates: [], day: null })) out.push('L-B reads ' + JSON.stringify(lw('L-B')));
  ['L-A', 'L-B'].forEach(id => { if (((LW.find(l => l[0] === id) || [])[2] || [])[0] !== lw(id).start) out.push(id + ' does not draw its rule from its start'); });
  const rows = x.bk.tabs.things.v.filter(r => r[1] === 'lesson');
  rows.forEach(r => { const t = JSON.parse(r[5]), f = JSON.parse(r[6]);
    if (r[0] === 'L-C') { if (!('start' in t)) out.push('the lesson tied to an agreement was moved'); return; }
    if (OLD.some(k => k in t || k in f) || !t.when) out.push('lesson ' + r[0] + ' still on the old names: ' + r[5] + ' ' + r[6]); });
  if ($('return proofWhenOne_();') !== '') out.push('the proof does not hold: ' + $('return proofWhenOne_();'));
  if (canon(cell('PB')) === canon(bB)) out.push('B\'s Docket did not move');
  return out;
}
/* EACH FORM ROUND-TRIPS: whenWrite_ writes the shortest form, whenRead_ reads it back the same. */
function forms() {
  const x = L().book(OWN), $ = x.$;
  const r = $('return JSON.stringify(' + JSON.stringify([
    [{}, { start: '2026-12-10T09:00' }, '"2026-12-10T09:00"'], [{}, { day: '2026-12-10' }, '"2026-12-10"'], [{}, { start: '2026-12-10' }, '{"start":"2026-12-10"}'],
    [{ rrule: 'FREQ=YEARLY' }, { start: '2000-05-01' }, '"2000-05-01"'], [{ every: 3 }, { start: '2026-12-01' }, '{"start":"2026-12-01"}'],
    [{ learners: ['P1'] }, { dates: ['2026-12-12T10:00'] }, '["2026-12-12T10:00"]'], [{ learners: ['P1'], rrule: 'FREQ=WEEKLY' }, { start: '2026-12-12T10:00', dates: ['2026-12-12T10:00'] }, '{"start":"2026-12-12T10:00","dates":["2026-12-12T10:00"]}']])
    + '.map(([x, w, want]) => { const y = whenWrite_(Object.assign({}, x), Object.assign({ start: null, dates: [], day: null }, w)), back = whenRead_(y);'
    + ' return JSON.stringify(y.when) === want && JSON.stringify(back) === JSON.stringify(Object.assign({ start: null, dates: [], day: null }, w)) ? "" : JSON.stringify([x, w, y.when, back]); }).filter(Boolean));');
  return r === '[]' ? [] : ['a form does not round-trip: ' + r];
}
module.exports = { fail: 'a task or lesson time was lost, read differently, or moved without a backup', pass: 'every Docket item and lesson time moved to the one `when` on a book(), nothing lost or read differently, the backup first, a re-run nothing to do',
  run: (t, tr, p) => forms().concat(faults(p), faults(Object.assign({}, p, { rows: true })).map(x => 'on rows: ' + x)),
  breaks: [{ what: 'the job run without a backup', code: 'MIGRATIONS.find(m => m.id === "when-one-9dec").backups = []; MIGRATIONS.find(m => m.id === "when-one-9dec").run = () => migrate_(Object.assign({ id: "when-one-9dec", backup: "backup_elsewhere" }, whenOneJob_()));' },
    { what: 'the job losing a time', code: 'whenPure_ = function (got) { let n = 0; got.lists.forEach(L => L.items.forEach(it => { if (it && it.due) { delete it.due; n++; } })); return n ? got : null; };' }] };
if (require.main === module) { const f = module.exports.run(); f.forEach(x => console.error('when-one: ' + x)); console.log('when-one: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
