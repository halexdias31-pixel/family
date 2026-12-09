/* @family. — tools/checks/task-book.js BOOKING IS ADDING A TASK (owner, 9 Dec, data/settings/owner.json decisions): any task may have a day
   and time (`when`), a length (`minutes`), an `end`, a `place` and a `price`, asked by the one make (js/view.js fieldsOf_ over kinds.json
   task `list.fields`) and kept by the one save (backend/items.gs itemWrite_); a price is never asked of nor sent to a child (the one price
   rule, kinds.json details.price); `lesson:make` is gone; the booking inbox writes a task by the one save; a person on two overlapping timed
   tasks is warned (js/shared-time.js taskOverlap_), never refused. Made-up people and rows only. because: should.once+word:time+persons */
'use strict';
let B;
const want = ['when', 'minutes', 'end', 'place', 'price'];
function faults(read, plant) {
  plant = plant || {};
  B = B || require('../lib/backend-vm.js').load();
  const $ = n => B.$(n), out = [];
  /* THE ONE FORM AND THE ONE STORE HOLD EACH DETAIL */
  const K = plant.kinds || require('../lib/kinds-src.js').kindsJson(), T = K.kinds.task, F = ((T.list || {}).fields || []);
  want.forEach(f => { if (!F.some(x => x.f === f)) out.push('the one add-task form does not ask ' + f + ' (kinds.json task list.fields)');
    if ((T.sheet.columns || []).indexOf(f) < 0) out.push('a task row has no ' + f + ' column (kinds.json task sheet.columns)'); });
  const pf = F.find(x => x.f === 'price'); if (pf && pf.unit !== 'pence') out.push('a task\'s price is not kept in pence');
  if (((((K.details || {}).price || {}).see || {}).hide || {}).prices && K.details.price.see.hide.prices.indexOf('price') < 0) out.push('`price` is not a price field (kinds.json details.price): a child would see it');
  const vw = plant.view || read('js/view.js');
  if (!/hid = typeof kindHides_ === 'function' \? kindHides_\(k\) : \[\]/.test(vw) || vw.indexOf('hid.indexOf(F.f) === -1') < 0) out.push('the one make asks a field the viewer may not see (a price of a child): js/view.js fieldsOf_');
  /* THE SAVE KEEPS THEM, A MOMENT TOO */
  const tidy = (plant.tidy || $('listTidy_'))('task', [{ task_id: 'x', when: '2026-12-10T16:00', price: '3500', place: 'Made-up Hall', minutes: '60', end: '2027-01-01' }], 'as-is')[0];
  if (tidy.when !== '2026-12-10T16:00' || tidy.price !== 3500 || tidy.place !== 'Made-up Hall' || tidy.minutes !== 60 || tidy.end !== '2027-01-01') out.push('the one save drops a booking detail: ' + JSON.stringify(tidy));
  /* NO SECOND BOOKING DOOR */
  const bk = plant.booking || read('backend/post-booking.gs');
  if (/function postMakeLesson_/.test(bk) || JSON.stringify(K.posts || {}).indexOf('lesson:make') >= 0) out.push('lesson:make (postMakeLesson_) is still a second way to book');
  /* THE INBOX WRITES A TASK */
  const ib = plant.inbox || read('backend/access-job-bookingInbox.gs');
  if (/postAddLesson_\(/.test(ib) || ib.indexOf("itemWrite_({ kind: 'task', item: task.item }") < 0) out.push('the booking inbox does not book through the one task save');
  const mk = plant.task || $('bookingInboxTaskPure_'), got = mk({ start: '2026-12-10T16:00', minutes: '60', repeat: 'RRULE:FREQ=WEEKLY;BYDAY=TH;UNTIL=20270301', place: 'Made-up Hall', subject: 'Maths', learner: 'Kid Madeup', people: ['PO', 'PK', 'PO'], price: '3500' });
  const it = got.item || {};
  if (it.when !== '2026-12-10T16:00' || it.repeat !== 'weekly' || it.end !== '2027-03-01' || it.place !== 'Made-up Hall' || it.price !== '3500' || it.person_id !== 'PO,PK') out.push('a booking row is not one task with its time, repeat, end, place, price and people: ' + JSON.stringify(got));
  if (!mk({ start: '2026-12-10T16:00', repeat: 'FREQ=WEEKLY;BYDAY=MO,TH' }).why) out.push('a repeat a task cannot say (two weekdays) is booked anyway');
  /* ONE DOUBLE-BOOKING RULE, ANY TASK */
  const ov = plant.overlap || $('taskOverlap_'), now = '2026-12-09T09:00';
  const a = { task_id: 'A', title: 'Maths', person_id: 'PO,PK', when: '2026-12-10T16:00', minutes: 60, repeat: 'weekly' };
  const b = (p, w, x) => Object.assign({ task_id: 'B', title: 'Piano', person_id: p, when: w }, x || {});
  if (!ov(a, [b('PK', '2026-12-17T16:30')], now)) out.push('two overlapping timed tasks of one person (a repeat\'s second week) are not warned of');
  if (ov(a, [b('PX', '2026-12-17T16:30')], now)) out.push('tasks of different people are warned of');
  if (ov(a, [b('PK', '2026-12-17T17:00')], now)) out.push('a task starting as the other ends is warned of');
  if (ov(Object.assign({}, a, { end: '2026-12-12' }), [b('PK', '2026-12-17T16:30')], now)) out.push('a repeat past its end is warned of');
  if (ov(a, [b('PK', '2026-12-17')], now)) out.push('an untimed task (a day only) is warned of');
  const it2 = plant.items || read('backend/items.gs');
  if (it2.indexOf('const warn = LIST_KINDS[kind] ? taskWarn_(kind, ') < 0 || !/Object\.assign\(\{ ok: true, kind, id, made: !have \}, warn \? \{ warn \} : \{\}\)/.test(it2)) out.push('the one save does not warn of an overlap (backend/items.gs itemWrite_)');
  if (/'price'/.test((/const SHARED_FIELDS_ = [^\n]*/.exec(it2) || [''])[0].replace(/\/\*.*$/, ''))) out.push('a shared task sends its price');
  return out;
}
const fs = require('fs'), path = require('path'), rd = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const kinds = () => require('../lib/kinds-src.js').kindsJson();
module.exports = {
  run: (read, tracked, plant) => faults(read || rd, plant),
  fail: 'booking a lesson is not just adding a task (one form, one save, prices hidden from children, one overlap warning)',
  pass: 'booking is adding a task: when, minutes, end, place and price by the one form and save; no price to a child; one overlap warning',
  breaks: [
    { what: 'no price on the form', kinds: (() => { const k = kinds(); k.kinds.task.list.fields = k.kinds.task.list.fields.filter(f => f.f !== 'price'); return k; })() },
    { what: 'a price asked of a child', view: rd('js/view.js').replace('hid.indexOf(F.f) === -1 && ', '') },
    { what: 'lesson:make back', booking: 'function postMakeLesson_() {}' },
    { what: 'overlap only on equal starts', overlap: (a, rows, now) => B.$('taskOverlap_')(a, (rows || []).filter(r => r.when === a.when), now) },
    { what: 'overlap across people', overlap: (a, rows, now) => B.$('taskOverlap_')(a, (rows || []).map(r => Object.assign({}, r, { person_id: a.person_id })), now) },
    { what: 'inbox repeat dropped', task: b => { const r = B.$('bookingInboxTaskPure_')(b); if (r.item) delete r.item.repeat; return r; } },
  ],
};
if (require.main === module) { const f = faults(rd); f.forEach(x => console.error('task-book: ' + x)); const c = module.exports.breaks.every(b => faults(rd, b).length > 0);
  module.exports.breaks.forEach(b => { if (!faults(rd, b).length) console.error('task-book: break not caught: ' + b.what); });
  console.log('task-book: ' + (f.length || !c ? 'FAIL' : 'ok')); process.exit(f.length || !c ? 1 : 0); }
