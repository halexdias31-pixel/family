/* A BOOKING IS BOOKED AT ONCE (owner, 3 Dec, book-at-once): every events-log row with an old booking move becomes Book or Cancel (Request,
   Accept, Pay and Confirm put their actor on; Withdraw takes its actor off; Decline its target; Edit is a note), and every job still marked
   unconfirmed that has someone on it is active. Each old value is kept in a backup tab and read back first; nothing is deleted; a re-run a no-op. */
/* THE OLD MOVES, each to what it now is. because: keeper (the site keeps a booking as soon as one is made; it stops only when taken away) */
const BOOK_NOW_OLD = () => ({ Request: EV_BOOK, Accept: EV_BOOK, Pay: EV_BOOK, Confirm: EV_BOOK, Withdraw: EV_CANCEL, Decline: EV_CANCEL, Edit: EV_SAY });
function bookNowTodo_() {
  const out = [];
  read(TAB.events).rows.forEach(r => { const now = BOOK_NOW_OLD()[S(r.action)]; if (now) out.push({ tab: TAB.events, row: r, id: S(r.event_id), field: 'action', old: S(r.action), now }); });
  return out;
}
function bookNowJobs_() {
  return read(TAB.jobs).rows.filter(j => norm(j.status) === 'unconfirmed' && S(j.job_id) && clientsIn(S(j.job_id)).length)
    .map(j => ({ tab: TAB.jobs, row: j, id: S(j.job_id), field: 'status', old: S(j.status), now: 'active' }));
}
function proofBookAtOnce_() {
  clearCache();
  const n = bookNowTodo_().length, m = n ? 0 : bookNowJobs_().length;
  return n ? n + ' event(s) still with an old booking move' : m ? m + ' booked job(s) still unconfirmed' : '';
}
/* a migrate_ job over the events log and the jobs tab. because: should.oneway */
const bookAtOnceJob_ = () => ({ said: l => l.length + ' old booking move(s) or unconfirmed job(s) now Book, Cancel or active', parts: [
  { tab: TAB.events, from: () => bookNowTodo_().map(x => x.row), to: r => ({ action: BOOK_NOW_OLD()[S(r.action)] }) },
  { tab: TAB.jobs, from: () => bookNowJobs_().map(x => x.row), to: () => ({ status: 'active' }) }] });
