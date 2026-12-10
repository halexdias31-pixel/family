/* A BOOKING IS A TASK (owner, 10 Dec: everything is a task or a person; booking a lesson is adding a task; booking money is open to everyone
   on the booking). Every things row stored as kind `booking` written again, in place, as kind `task` with the detail `activity` `booking`:
   its job_id kept as its id (and its task_id), so every receipt's job_id and every task's booking_id still resolves; its subject its title;
   every other field kept as it was; its person the one who booked it, and its audience its made_by and shared_with like any task: the one
   who booked it, its client hosts and everyone booked on it (the events log), as ids. A task already holding a booking's id stops the job,
   nothing changed. migrate_ backs up every old cell of the bookings and every receipt row whole first. Proven when no booking row is left,
   as many booking tasks stand as bookings were backed up, their money (bookingMoneyPure_, each money field summed) is the same as the
   backup's, and every receipt's job_id and task's booking_id that named a booking names a booking task. A re-run is "nothing to do".
   tools/checks/booking-task.js. because: should.once+should.safe */
const BOOKING_TASK_KINDS_ = ['booking', 'task'];
const BOOKING_TASK_BACKUP_ = 'backup_booking_task_10dec';
/* the old booking kind's thing shape and money fields, said here so the proof still reads them once the kind is gone. */
const BOOKING_OLD_SHAPE_ = { words: 'subject', goal: 'teaching', set: ['booked_by', 'client_hosts'], time: '' };
const BOOKING_MONEY_ = ['price_total', 'tutor_pay', 'travel_paid', 'admin_profit', 'gross', 'tutor_payout', 'venue_cost', 'materials_charge',
  'materials_cost', 'tickets_cost', 'card_fees', 'discount_value', 'net_profit'];
const BOOKING_TASK_SHAPE_ = { words: 'title', goal: 'again', set: ['person_id'], time: 'when' };
const bookingTaskRows_ = t => (t.rows || []).filter(r => S(r.kind) === 'booking' && S(r.id) && S(r.id)[0] !== '~');
const bookingIsTask_ = d => !!d && S(d.activity) === 'booking';
/* PURE: a booking's things row ({ id, words, set, fields, ... }) and the ids of the people on it, as the cells of its task row. */
function bookingTaskCellsPure_(r, who) {
  const d = itemFields_(BOOKING_OLD_SHAPE_, r), w = who || {}, id = S(r.id);
  const mine = [].concat(w.booker || []).map(S).filter(Boolean)[0] || '';
  const share = [].concat(S(d.shared_with).split(','), w.booker || [], w.hosts || [], w.on || []).map(x => S(x).trim())
    .filter((x, i, a) => x && a.indexOf(x) === i && x !== S(d.made_by));
  const t = Object.assign({}, d, { task_id: id, job_id: S(d.job_id) || id, title: S(d.subject) || 'Booking', activity: 'booking' });
  if (mine) t.person_id = mine;
  if (share.length) t.shared_with = share.join(','); else delete t.shared_with;
  delete t.subject; t.subject = S(d.subject);
  const c = itemCells_(BOOKING_TASK_SHAPE_, t);
  return { kind: 'task', words: c.words, goal: c.goal, set: c.set, time: c.time, fields: c.fields };
}
/* PURE: the money of a list of bookings' fields: how many, and each money field summed (to the penny). */
function bookingMoneyPure_(list) {
  const sums = {};
  BOOKING_MONEY_.forEach(f => { sums[f] = Math.round((list || []).reduce((n, d) => n + (Number(d && d[f]) || 0), 0) * 100) / 100; });
  return { count: (list || []).length, sums };
}
/* the people on a booking, as ids (a name that is exactly one person's is their id). */
function bookingTaskWho_(r) {
  const d = itemFields_(BOOKING_OLD_SHAPE_, r), idOf = x => { try { return personIdOf_(S(x).trim()) || S(x).trim(); } catch (e) { return S(x).trim(); } };
  let on = [];
  try { on = participantsOf(S(r.id)).map(p => idOf(p.name)); } catch (e) { on = []; }
  return { booker: S(d.booked_by).split(',').map(idOf).filter(Boolean), hosts: S(d.client_hosts).split(',').map(idOf).filter(Boolean), on: on.filter(Boolean) };
}
function bookingTaskJob_() {
  return { parts: [
    /* every receipt backed up whole, while a booking is still to be moved. */
    { tab: TAB.things, kinds: ['receipt', 'booking'], from: t => (bookingTaskRows_(t).length ? t.rows.filter(r => S(r.kind) === 'receipt' && S(r.id)[0] !== '~') : []),
      make: () => '' },
    { tab: TAB.things, kinds: BOOKING_TASK_KINDS_, from: t => {
      const rows = bookingTaskRows_(t), have = {};
      t.rows.filter(r => S(r.kind) === 'task').forEach(r => { have[S(r.id)] = true; });
      const both = rows.filter(r => have[S(r.id)]);
      if (both.length) throw new Error(both.length + ' booking(s) share an id with a task - nothing changed');
      return rows; },
    to: r => bookingTaskCellsPure_(r, bookingTaskWho_(r)) }],
  said: l => l.filter(x => !x.make).length + ' booking(s) written as tasks with activity booking, the same id, money and fields, seen by those on them (each old cell and every receipt kept in the backup first)' };
}
/* the bookings as the backup holds them: each one's old fields, by id. */
function bookingTaskBacked_() {
  const H = TAB_HEADS.backup, bk = tabSheet_(BOOKING_TASK_BACKUP_, H), n = bk.getLastRow(), out = {};
  if (n < 2) return out;
  const ti = H.indexOf('tab'), ki = H.indexOf('id'), fi = H.indexOf('field'), wi = H.indexOf('was'), by = {};
  tabRows_(bk, 2, n - 1, H.length).filter(v => S(v[ti]) === TAB.things).forEach(v => { (by[S(v[ki])] = by[S(v[ki])] || {})[S(v[fi])] = S(v[wi]); });
  Object.keys(by).filter(k => by[k].kind === 'booking').forEach(k => { out[k] = itemFields_(BOOKING_OLD_SHAPE_, { fields: by[k].fields, words: by[k].words, set: by[k].set }); });
  return out;
}
/* PURE PROOF: '' when the booking tasks are the backed-up bookings (as many, the same money) and every reference resolves, else why. */
function bookingTaskProofPure_(left, backed, tasks, refs) {
  if (left) return left + ' booking row(s) not yet tasks';
  const ids = Object.keys(backed || {}), T = {};
  (tasks || []).forEach(x => { T[S(x.id)] = x.d; });
  const lost = ids.filter(k => !T[k]);
  if (lost.length) return lost.length + ' booking(s) not found as a booking task: ' + lost.slice(0, 5).join(', ');
  const a = bookingMoneyPure_(ids.map(k => backed[k])), b = bookingMoneyPure_(ids.map(k => T[k]));
  if (a.count !== b.count) return a.count + ' booking(s) backed up, ' + b.count + ' booking task(s)';
  const off = BOOKING_MONEY_.filter(f => a.sums[f] !== b.sums[f]);
  if (off.length) return 'the money differs: ' + off.map(f => f + ' ' + a.sums[f] + ' -> ' + b.sums[f]).join(', ');
  const was = {}; ids.forEach(k => { was[k] = true; });
  const dead = (refs || []).filter(x => was[S(x)] && !T[S(x)]);
  return dead.length ? dead.length + ' reference(s) to a booking no longer found: ' + dead.slice(0, 5).join(', ') : '';
}
function proofBookingTask_() {
  clearCache();
  const t = storeImg_(TAB.things, ['booking', 'task', 'receipt']);
  const tasks = t.rows.filter(r => S(r.kind) === 'task').map(r => ({ id: S(r.id), d: itemFields_(BOOKING_TASK_SHAPE_, r) })).filter(x => bookingIsTask_(x.d));
  const refs = [];
  t.rows.forEach(r => { const f = jsonOr_(r.fields, {}) || {};
    if (S(r.kind) === 'receipt' && S(f.job_id)) refs.push(S(f.job_id));
    if (S(r.kind) === 'task' && S(f.booking_id)) refs.push(S(f.booking_id)); });
  return bookingTaskProofPure_(bookingTaskRows_(t).length, bookingTaskBacked_(), tasks, refs);
}
