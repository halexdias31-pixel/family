/* @family. — tools/checks/read-count.js THE SIGNED-IN OPEN READS THE LEDGER A FEW TIMES, NOT ONCE PER ROW (owner, 6 Dec: a cold open took 20 s):
   the owner's Docket read (birthdays, dated items, place bookings, pools) and lessons, as the payload's asks run them (doget.gs GET_ASKS_), on a
   book() of 60 people, 40 lessons and 5 places, read the sheet at most MAX times (each read is a round trip on Apps Script), and do not grow
   with the rows: the same with twice the rows. because: should.now */
'use strict';
const MAX = 6;
function reads(scale, plant) {
  const V = require('../lib/backend-vm.js');
  const bk = V.book(), cnt = { getValues: 0 };
  const B = V.load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {};
  const gr = s.getRange; s.getRange = (...a) => { const g = gr(...a); const gv = g.getValues; g.getValues = () => { cnt.getValues++; return gv(); }; return g; }; };
const thing = (id, kind, words, f, set, time) => [id, kind, words, '', set || '', time || '', JSON.stringify(f)];
const people = [], lessons = [];
for (let i = 0; i < 60 * scale; i++) people.push(thing('P' + i, 'person', '', { id: 'P' + i, person_id: 'P' + i, first_name: 'N' + i, roles: i % 3 ? 'student' : 'tutor', date_of_birth: '2010-0' + (1 + i % 9) + '-1' + (i % 9), dbs_checked_on: i % 3 ? '' : '2024-05-01', todo: i === 0 ? JSON.stringify({ v: 1, lists: [{ name: 'Docket', items: [{ title: 'a' }] }] }) : '' }));
for (let i = 0; i < 40 * scale; i++) lessons.push(thing('L' + i, 'lesson', JSON.stringify('Maths'), { id: 'L' + i, tutorId: 'P' + (i % 20) * 3, learnerId: 'P' + (1 + i), placeId: 'PL' + (i % 5) }, JSON.stringify(['P0']), JSON.stringify({ start: '2026-09-0' + (1 + i % 7) + 'T16:00', minutes: 60, every: 21, end: '2027-07-20' })));
const places = []; for (let i = 0; i < 5; i++) places.push(['PL' + i, 'person', JSON.stringify('Place ' + i), 'place', JSON.stringify(['PL' + i, 'P0']), '', JSON.stringify({ id: 'PL' + i, book_days: i ? 2 : '' })]);
mk('things', [require('../lib/backend-vm.js').HEAD.things].concat(people, lessons, places));
mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
const $ = c => B.$('(() => {' + c + '})()');
$('holdsSite_ = r => String(r && r.person_id) === "P0";');
  $('holdsSite_ = r => String(r && r.person_id) === "P0";');
  if (plant) $(plant);
  $('clearCache(); docketDated_(); docketRows_(); postLessons_({ personId: "P0" }, "lessons", Date.now()); postDocketImport_({ personId: "P0", read: true }, "docketImport", Date.now());');
  return cnt.getValues;
}
function faults(plant) {
  const a = reads(1, plant && plant.code), b = reads(2, plant && plant.code), out = [];
  if (a > MAX) out.push('the owner\'s open read the sheet ' + a + ' times (at most ' + MAX + ')');
  if (b !== a) out.push('the reads grow with the rows: ' + a + ' then ' + b);
  return out;
}
module.exports = {
  fail: 'the signed-in open reads the sheet too often', pass: 'the owner\'s Docket and lessons read the sheet a few times, whatever the rows',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'a read per lesson', code: 'const __a = allLessons_; allLessons_ = () => { clearCache(); return __a(); }; const __d = docketDated_; docketDated_ = () => { allLessons_().forEach(() => { clearCache(); read(TAB.people); }); return __d(); };' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('read-count: ' + x)); console.log('read-count: ' + (f.length ? 'FAIL' : module.exports.pass) + ' (' + reads(1) + ' reads)'); process.exit(f.length ? 1 : 0); }
