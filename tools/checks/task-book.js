/* @family. — tools/checks/task-book.js BOOKING IS ADDING A TASK (owner, 9 Dec, data/settings/owner.json decisions): any task may have a day
   and time (`when`), a length (`length`, whole minutes; ONE TASK STANDARD, owner 11 Dec), an `end`, a `place` and a `price`, asked by the one make (js/view.js detailsOf_ over kinds.json
   task `list.details`) and kept by the one save (backend/items.gs taskWrite_); a price is a plain detail (owner, 9 Dec: children may see prices); `lesson:make` is gone; the booking inbox writes a task by the one save; a person on two overlapping timed
   tasks is warned (js/shared-time.js taskOverlap_), never refused. Made-up people and rows only. because: should.once+word:time+persons */
'use strict';
let B;
const want = ['when', 'length', 'end', 'place', 'price'];
function faults(read, plant) {
  plant = plant || {};
  B = B || require('../lib/backend-vm.js').load();
  const $ = n => B.$(n), out = [];
  /* THE ONE FORM AND THE ONE STORE HOLD EACH DETAIL */
  const K = plant.kinds || require('../lib/kinds-src.js').kindsJson(), T = K.kinds.task, F = ((T.list || {}).details || []);
  want.forEach(f => { if (!F.some(x => x.f === f)) out.push('the one add-task form does not ask ' + f + ' (kinds.json task list.details)');
    if ((T.sheet.columns || []).indexOf(f) < 0) out.push('a task row has no ' + f + ' column (kinds.json task sheet.columns)'); });
  const pf = F.find(x => x.f === 'price'); if (pf && pf.unit !== 'GBP') out.push('a task\'s price is not kept in pounds (ONE TASK STANDARD, owner 11 Dec)');
  /* THE SAVE KEEPS THEM, A MOMENT TOO */
  const tidy = (plant.tidy || $('listTidy_'))('task', [{ task_id: 'x', when: '2026-12-10T16:00', price: '35', place: 'Made-up Hall', minutes: '60', end: '2027-01-01' }], 'as-is')[0];
  if (tidy.when !== '2026-12-10T16:00' || tidy.price !== 35 || tidy.place !== 'Made-up Hall' || tidy.length !== 60 || 'minutes' in tidy || tidy.end !== '2027-01-01') out.push('the one save drops a booking detail: ' + JSON.stringify(tidy));
  /* NO SECOND BOOKING DOOR */
  const bk = plant.booking || read('backend/post-booking.gs');
  if (/function postMakeLesson_/.test(bk) || JSON.stringify(K.posts || {}).indexOf('lesson:make') >= 0) out.push('lesson:make (postMakeLesson_) is still a second way to book');
  /* THE INBOX WRITES A TASK */
  /* THE INBOX BOOKS THROUGH THE ONE SAVE, RUN (backend/access-job-bookingInbox.gs bookingInboxFrom_ in the vm, its planted text where planted): a made-up row becomes one taskWrite_ of a task, as the owner */
  { const IB = require('../lib/backend-vm.js').load({ at: true, src: plant.inbox ? { 'access-job-bookingInbox.gs': plant.inbox } : {} }); let r;
    try { r = JSON.parse(IB.$(`(() => { globalThis.__w = []; holdsSite_ = x => x.person_id === "PO"; bookingInboxWho_ = (rows, n) => { const p = rows.find(x => x.first_name === n) || null; return { p, why: p ? "" : "no " + n }; };
      bookingInboxFacts_ = () => ({ subjects: ["Maths"], level: "GCSE" }); bookingInboxPrice_ = () => "3500"; fmtName_ = p => p.first_name; taskViewer_ = x => ({ id: x.person_id, row: x });
      taskWrite_ = (b, v) => { __w.push({ kind: b.kind, title: b.item && b.item.title, by: v.id }); return { ok: true }; }; postAddLesson_ = () => { __w.push({ kind: "lesson" }); return { ok: true }; };
      const t = { rows: [{ person_id: "PO", first_name: "Own" }, { person_id: "PK", first_name: "Kid" }] }, H = BOOKING_INBOX_COLS.slice(), row = H.map(k => ({ learner: "Kid", start: "2026-12-10 16:00", minutes: "60", subject: "Maths", level: "GCSE" })[k] || "");
      bookingInboxFrom_(t, { getSheetByName: () => ({ appendRow() {} }) }, { H, rows: [row], mark() {} }); return JSON.stringify(__w); })()`)); } catch (e) { r = [{ threw: e.message }]; }
    if (r.length !== 1 || r[0].kind !== 'task' || r[0].by !== 'PO' || !/^Kid/.test(r[0].title || '')) out.push('the booking inbox does not book through the one task save: ' + JSON.stringify(r)); }
  const mk = plant.task || $('bookingInboxTaskPure_'), got = mk({ start: '2026-12-10T16:00', minutes: '60', repeat: 'RRULE:FREQ=WEEKLY;BYDAY=TH;UNTIL=20270301', place: 'Made-up Hall', subject: 'Maths', learner: 'Kid Madeup', people: ['PO', 'PK', 'PO'], price: '3500' });
  const it = got.item || {};
  if (it.when !== '2026-12-10T16:00' || it.repeat !== 'weekly' || it.end !== '2027-03-01' || it.place !== 'Made-up Hall' || it.price !== '3500' || JSON.stringify(it.person_id) !== '["PO","PK"]') out.push('a booking row is not one task with its time, repeat, end, place, price and people: ' + JSON.stringify(got));
  if (!mk({ start: '2026-12-10T16:00', repeat: 'FREQ=WEEKLY;BYDAY=MO,TH' }).why) out.push('a repeat a task cannot say (two weekdays) is booked anyway');
  /* ONE DOUBLE-BOOKING RULE, ANY TASK */
  const ov = plant.overlap || $('taskOverlap_'), now = '2026-12-09T09:00';
  const a = { task_id: 'A', title: 'Maths', person_id: ['PO', 'PK'], when: '2026-12-10T16:00', length: 60, repeat: 'weekly' };
  const b = (p, w, x) => Object.assign({ task_id: 'B', title: 'Piano', person_id: p, when: w }, x || {});
  if (!ov(a, [b('PK', '2026-12-17T16:30')], now)) out.push('two overlapping timed tasks of one person (a repeat\'s second week) are not warned of');
  if (ov(a, [b('PX', '2026-12-17T16:30')], now)) out.push('tasks of different people are warned of');
  if (ov(a, [b('PK', '2026-12-17T17:00')], now)) out.push('a task starting as the other ends is warned of');
  if (ov(Object.assign({}, a, { end: '2026-12-12' }), [b('PK', '2026-12-17T16:30')], now)) out.push('a repeat past its end is warned of');
  if (ov(a, [b('PK', '2026-12-17')], now)) out.push('an untimed task (a day only) is warned of');
  /* THE ONE SAVE WARNS OF AN OVERLAP, RUN (backend/items.gs taskWrite_ on the made-up tasks tab, tools/fixtures/task-store.js): a second timed task of one person half an hour into the first is saved with a warning; one after it, none */
  { const ST = require('../fixtures/task-store.js').load(plant.items ? { 'items.gs': plant.items } : {});
    const r = ST.$('const w = b => taskWrite_({ kind: "task", item: Object.assign({ person_id: ["P2"], length: 60 }, b) }, __as("P2")); w({ task_id: "TA", title: "Maths", when: "2026-11-21T16:00" }); return [w({ task_id: "TB", title: "Piano", when: "2026-11-21T16:30" }), w({ task_id: "TC", title: "Swim", when: "2026-11-21T18:00" })];');
    if (!Array.isArray(r) || !r[0].ok || !r[0].warn || !r[1].ok || r[1].warn) out.push('the one save does not warn of an overlap (backend/items.gs taskWrite_): ' + JSON.stringify(r)); }
  return out;
}
const fs = require('fs'), path = require('path'), rd = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
const kinds = () => require('../lib/kinds-src.js').kindsJson();
module.exports = {
  run: (read, tracked, plant) => faults(read || rd, plant),
  fail: 'booking a lesson is not just adding a task (one form, one save, one overlap warning)',
  pass: 'booking is adding a task: when, length, end, place and price by the one form and save; one overlap warning',
  breaks: [
    { what: 'no price on the form', kinds: (() => { const k = kinds(); k.kinds.task.list.details = k.kinds.task.list.details.filter(f => f.f !== 'price'); return k; })() },
    { what: 'lesson:make back', booking: 'function postMakeLesson_() {}' },
    { what: 'overlap only on equal starts', overlap: (a, rows, now) => B.$('taskOverlap_')(a, (rows || []).filter(r => r.when === a.when), now) },
    { what: 'overlap across people', overlap: (a, rows, now) => B.$('taskOverlap_')(a, (rows || []).map(r => Object.assign({}, r, { person_id: a.person_id })), now) },
    { what: 'the inbox booking by a door of its own', inbox: require('fs').readFileSync(require('path').join(__dirname, '../../backend/access-job-bookingInbox.gs'), 'utf8').replace("out = taskWrite_({ kind: 'task', item: task.item }, taskViewer_(me));", 'out = postAddLesson_(task.item);') },
    { what: 'the save keeping no overlap warning', items: require('fs').readFileSync(require('path').join(__dirname, '../../backend/items.gs'), 'utf8').replace('made: !have }, warn ? { warn } : {})', 'made: !have }, {})') },
    { what: 'inbox repeat dropped', task: b => { const r = B.$('bookingInboxTaskPure_')(b); if (r.item) delete r.item.repeat; return r; } },
  ],
};
if (require.main === module) { const f = faults(rd); f.forEach(x => console.error('task-book: ' + x)); const c = module.exports.breaks.every(b => faults(rd, b).length > 0);
  module.exports.breaks.forEach(b => { if (!faults(rd, b).length) console.error('task-book: break not caught: ' + b.what); });
  console.log('task-book: ' + (f.length || !c ? 'FAIL' : 'ok')); process.exit(f.length || !c ? 1 : 0); }
