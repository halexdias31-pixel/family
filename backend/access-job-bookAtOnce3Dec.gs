/* A BOOKING IS BOOKED AT ONCE (owner, 3 Dec, book-at-once): every events-log row with an old booking move becomes Book or Cancel (Request,
   Accept, Pay and Confirm put their actor on; Withdraw takes its actor off; Decline its target; Edit is a note), and every job still marked
   unconfirmed that has someone on it is active. Each old value is kept in a backup tab and read back first; nothing is deleted; a re-run a no-op. */
const BOOK_NOW_BACKUP = 'backup_booking_stages_3dec';
/* THE OLD MOVES, each to what it now is. because: book-at-once (the site keeps a booking as soon as one is made; it stops only when taken away) */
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
/* because: word:derive (a one-off job that runs and stops by itself; backup first, read back, then the write) */
function bookAtOnce3DecRun_() {
  let moved = 0, jobs = 0;
  withWriteLock_(() => {
    [bookNowTodo_, bookNowJobs_].forEach((todo, k) => { // because: book-at-once (a one-off job: old values backed up and read back before the one write; row 1 is the header)
      clearCache();
      const list = todo();
      if (!list.length) return;
      const t = read(list[0].tab), ss = t.sheet.getParent(), bk = ss.getSheetByName(BOOK_NOW_BACKUP) || ss.insertSheet(BOOK_NOW_BACKUP), H = ['tab', 'id', 'field', 'old', 'now']; // because: book-at-once (a one-off job: old values backed up and read back before the one write; row 1 is the header)
      if (!bk.getLastRow()) bk.getRange(1, 1, 1, H.length).setValues([H]);
      const line = x => [x.tab, x.id, x.field, x.old, x.now], keyOf = v => v.map(String).join('\u0001'); // because: book-at-once (a one-off job: old values backed up and read back before the one write; row 1 is the header)
      const held = () => { const n = bk.getLastRow(); return n > 1 ? bk.getRange(2, 1, n - 1, H.length).getValues().map(keyOf) : []; }; // because: book-at-once (a one-off job: old values backed up and read back before the one write; row 1 is the header)
      const have = held(), add = list.map(line).filter(v => have.indexOf(keyOf(v)) === -1);
      if (add.length) bk.getRange(bk.getLastRow() + 1, 1, add.length, H.length).setValues(add);
      const now = held();
      if (!list.every(x => now.indexOf(keyOf(line(x))) !== -1)) throw new Error('the backup does not hold every old value - nothing was changed'); // because: book-at-once (a one-off job: old values backed up and read back before the one write; row 1 is the header)
      list.forEach(x => setCell(t, x.row, x.field, x.now));
      if (k) jobs += list.length; else moved += list.length;
    });
  }, { block: true, wait: 30000 }); // because: book-at-once (a one-off job: old values backed up and read back before the one write; row 1 is the header)
  POST_WROTE = true;
  clearCache();
  return moved + ' old booking move(s) now Book or Cancel, ' + jobs + ' job(s) now active (old values in ' + BOOK_NOW_BACKUP + ')';
}
