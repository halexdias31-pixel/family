/* ONE KIND OF STORED ROW (owner, 4 Dec): the things tab, one row per task: id, kind, words, goal, set, time, and its other typed details
   as JSON.
   Its parts are the kind's thing shape (tools/lib/thing.js, TASK_STORE_KINDS.kinds[k].thing); each value is held once: in its part's
   column (as JSON, so it reads back exactly) or in `fields`, never both. because: site.holds */
/* because: site.holds (each task has words, the goal it is for, its set and a time) */
const ITEMS_COLS = LEDGER_STORE.tasks; /* schema.json ledger.store */
/* THE LEDGER TABS' HEADERS, said once: the things tab (above), the old items tab (a row's JSON in data_1) and the one log (core.gs recordEvent_). */
const TAB_HEADS = { things: ITEMS_COLS, items: LEDGER_STORE.items, events_log: LEDGER_EVENTS.columns, backup: ['tab', 'id', 'field', 'was'] };
const storeTaskShape_ = k => itemShapeOf_((TASK_STORE_KINDS.kinds[k] || {}).thing);
/* THE ONE WRITE of a things row: its id, and its details split into the cells. */
function storeTaskPut_(img, task, kind, d) { setCells(img, task, taskCells_(storeTaskShape_(kind), d)); }
/* ---------- THE INBOX IS THINGS (owner, 4 Dec): an inbox row is a task of kind `inbox`, its details the inbox's columns, `to` (docket or booking)
   and `status`: not yet applied until the one run applies it as the owner, then applied; a refused row keeps its reason in `result`. No
   separate tab: the old docket_inbox and booking_inbox were read only until inbox-tabs-5dec copied their waiting rows here; never deleted. because: site.holds+owner */
/* because: site.holds+owner (the words the owner reads on an inbox task) */
/* A BOOKING READ BY ITS STANDARD NAMES (owner, 11 Dec: one task standard; 13 Dec: no reader maps it back to the old booking names): its
   listed dates (`when`) as the days a card says (dd/mm/yy), its weekdays and start time worked out from them, its place's name, its people's
   names, its length in hours and its costs, each from the one detail that holds it. Pure but for the names. tools/checks/booking-std.js. */
const bookingDays_ = j => whenRead_(j).dates.map(String).filter(d => /^\d{4}-\d\d-\d\d/.test(d));
const bookingDatesOf_ = j => bookingDays_(j).map(d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4)); // because: world:standards (dd/mm/yy, as the card says a day)
function bookingAt_(j) { const ds = bookingDays_(j), hm = (/T(\d\d:\d\d)/.exec(ds[0] || '') || [])[1], on = {};
  ds.forEach(d => { on[(new Date(d.slice(0, 10) + 'T12:00:00Z').getUTCDay() + 6) % 7] = 1; });
  return { day: SHARED_SETTINGS.days.map(([, n], i) => (on[i] ? n : '')).filter(Boolean).join(', '), time: hm ? hm + ':00' : '' }; }
const bookingPlace_ = (j, nameOf) => (S(j && j.place) ? (nameOf || personNameOf_)(S(j.place)) : '');
const bookingPeople_ = (j, nameOf) => listOf_(j && j.people).map(S).filter(Boolean).map(nameOf || personNameOf_);
const bookingHours_ = j => (S(j && j.length) !== '' && isFinite(+j.length) ? +j.length / 60 : 0);
const bookingCost_ = (j, k) => ((j && j.costs && typeof j.costs === 'object') ? j.costs[k] : undefined);
/* ITS SEATS, OPENNESS, PRICE AND COSTS, by the standard's own details (the store layer names the columns; its readers ask these). */
const bookingSeats_ = j => N(j && j.people_max), bookingOpen_ = j => TRUE_(j && j.open), bookingPrice_ = j => N(j && j.price);
const bookingMoney_ = j => ({ tutorPay: bookingCost_(j, 'tutor_pay'), adminProfit: bookingCost_(j, 'admin_profit'), venueCost: bookingCost_(j, 'venue_cost'), cardFees: bookingCost_(j, 'card_fees') });
const INBOX_KIND = 'inbox', INBOX_WAITING = 'not yet applied', INBOX_APPLIED = 'applied';
function inboxItems_(to) {
  const sh = tabSheet_(TAB.things);
  if (!sh) return { H: [], rows: [] };
  const img = storeImg_(TAB.things, [INBOX_KIND]), its = [], H = ['result'];
  img.rows.filter(r => S(r.kind) === INBOX_KIND).forEach(r => {
    const d = taskDetails_(storeTaskShape_(INBOX_KIND), r);
    if (S(d.to) !== to || S(d.status) === INBOX_APPLIED) return;
    Object.keys(d).forEach(k => { const h = k.toLowerCase(); if (H.indexOf(h) < 0) H.push(h); });
    its.push({ r: r, d: d });
  });
  const rows = its.map(x => H.map(h => { const k = Object.keys(x.d).find(f => f.toLowerCase() === h); return k === undefined || h === 'result' ? '' : x.d[k]; }));
  /* A ROW MARKED: done is applied; any other answer is its reason, the row still waiting. */
  const mark = (i, r, v) => { const x = its[i], d = Object.assign({}, x.d, { result: v, status: v === INBOX_DONE ? INBOX_APPLIED : INBOX_WAITING }); storeTaskPut_(img, x.r, INBOX_KIND, d); x.d = d; };
  return { H: H, rows: rows, mark: mark };
}
/* THE ONE MAKE-A-TASK WRITE (owner, 4 Dec: a lesson is made as any task is, its set and agreement parts of it; no separate booking write):
   a things row by its cells { id, kind, words, goal, set, time, details }, set in place when that id and kind is held, else added. because: site.holds */
/* THE THINGS ROW OF ONE KIND AND ID in an image, or undefined (the one lookup: storeTaskWrite_ and every job that asks what is held). */
function taskHeld_(img, c) { return img.rows.find(r => S(r.kind) === S(c.kind) && S(r.id) === S(c.id)); }
function storeTaskWrite_(img, c) {
  const have = taskHeld_(img, c);
  const cells = { words: c.words, goal: c.goal, set: c.set, time: c.time, fields: c.fields };
  if (have) { setCells(img, have, cells); return; }
  const H = img.headers;
  tabAppend_(img.sheet, [H.map(h => (h === 'id' ? c.id : h === 'kind' ? c.kind : cells[h] === undefined ? '' : cells[h]))], true);
  POST_WROTE = true;
  clearCache();
}
/* WHO IS ON A BOOKING, TWO WAYS, COMPARED (owner's model, 15 Dec: a booking is a task shared with people): the people its book and cancel
   log rows leave on (participantsOf), and the task's own people, maker and shared_with. `?bookings=match` answers counts only (no id, no name),
   read-only, so the log's reading can be dropped only when nobody would see anyone differently. */
function bookingsMatch_() {
  const tasks = bookingRows_(), ev = readKind_('booking_event').rows, byJob = {};
  ev.forEach(r => { const j = jobIdOf_(r); if (!j) return; (byJob[j] = byJob[j] || []).push(r); });
  const on = rows => { const st = {}; rows.forEach(r => { const who = key(r.actor), act = S(r.action); if (!who) return; if (act === EV_CANCEL) { delete st[key(r.target) || who]; return; } if (act === EV_BOOK) st[who] = true; }); return Object.keys(st); };
  const out = { bookings: tasks.length, withLog: 0, matched: 0, onlyInLog: 0, onlyInTask: 0, makerOnlyInTask: 0, namedOnlyInTask: 0, peopleNamedOnlyInTask: 0, peopleOnlyInLog: 0, logJobsWithoutTask: 0, logRows: ev.length };
  const ids = {};
  tasks.forEach(j => { const id = jobIdOf_(j) || S(j.id) || String(j._row); ids[id] = true;
    const fromTask = [S(j.made_by)].concat(listOf_(j.people), listOf_(j.shared_with)).map(key).filter(Boolean);
    const fromLog = on(byJob[id] || []);
    if (!(byJob[id] || []).length) return; out.withLog++;
    const miss = fromLog.filter(x => fromTask.indexOf(x) === -1), extra = fromTask.filter(x => fromLog.indexOf(x) === -1);
    if (!miss.length) out.matched++; else { out.onlyInLog++; out.peopleOnlyInLog += miss.length; }
    if (extra.length) out.onlyInTask++;
    /* the task's maker apart from its other people: who would see more only because they made it, and who because they are named on it */
    const maker = key(j.made_by), named = extra.filter(x => x !== maker);
    if (maker && extra.indexOf(maker) !== -1) out.makerOnlyInTask++;
    if (named.length) { out.namedOnlyInTask++; out.peopleNamedOnlyInTask += named.length; } });
  Object.keys(byJob).forEach(j => { if (!ids[j]) out.logJobsWithoutTask++; });
  return out;
}
