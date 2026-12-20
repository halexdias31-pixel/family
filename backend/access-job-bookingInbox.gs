/* BOOKING INBOX (owner, 3 Dec: "one way in": he books through Claude as on the site, by the same write path). A private Ledger tab `booking_inbox`
   whose rows are lessons booked by the owner on someone's behalf. Columns (BOOKING_INBOX_COLS, the header written by the backend when the tab is
   missing): learner, tutor (blank: the owner), subject, level, place (a name among the places of the tutor, else of the owner: a place is the site's, not per tutor; an online one keeps its meet link), start (local yyyy-mm-dd hh:mm, Europe/London),
   minutes, repeat (an RRULE); subject and level may be empty: then the learner's own facts give them, end (yyyy-mm-dd), delete (yes: the row is dropped unbooked), result (written by the backend). On every admin page load
   (setupOnAdminLoad_, everyLoad), like the docket inbox: BOOKING IS ADDING A TASK (owner, 9 Dec): each row becomes one task by the one save
   (tasks.gs taskWrite_, as the owner): its day, time, minutes, repeat, end, place and price (by the rules, serverPrice_), shared with the learner
   and the tutor (its `person_id` set); the price stays the owner's and the payer's, never a child's (the one net). Nothing is sent. A person is
   found by exact name or handle among everyone (the owner sees all); none or two is refused. A refused row stays with its reason in `result`; done
   rows are copied to backup_booking_inbox, then marked done. tools/booking-inbox.js checks it. because: should.once (fewest steps: each task is written in one place) */
const BOOKING_INBOX_TAB = 'booking_inbox', BOOKING_INBOX_BACKUP = 'backup_booking_inbox';
const BOOKING_INBOX_COLS = ['learner', 'tutor', 'subject', 'level', 'place', 'start', 'minutes', 'repeat', 'end', 'delete', 'result'];
/* EVERY RECORD KEPT: AN INBOX ROW DONE IS MARKED DONE (owner, 3 Dec). because: site.holds */
const INBOX_DONE = 'done';
/* ONE PERSON BY EXACT NAME OR HANDLE: { p } or { why }. */
function bookingInboxWho_(rows, s, what) {
  const k = v => S(v).trim().toLowerCase(), w = k(s).replace(/^@/, '');
  const hit = rows.filter(r => w && (k(personDisplayName(r)) === w || k(r.handle) === w));
  return hit.length === 1 ? { p: hit[0] } : { why: hit.length ? what + ' "' + s + '" names ' + hit.length + ' people' : 'no ' + what + ' "' + s + '"' }; // because: persons (the owner reads what the inbox did; sheet rows count from the header, 1)
}
/* A SHEET CELL AS TEXT: a date cell as yyyy-mm-dd, with hh:mm when it has a time. */
function bookingInboxText_(raw, withTime) {
  if (raw instanceof Date) { const hm = /(\d{1,2}):(\d{2})/.exec(fmtTime(raw)), t = hm ? ('0' + hm[1]).slice(-2) + ':' + hm[2] : ''; // because: persons (the owner reads what the inbox did; sheet rows count from the header, 1)
    return lsDay_(raw) + (withTime && t ? 'T' + t : ''); }
  return S(raw).trim();
}
function bookingInboxRun_() {
  const t = readKind_('person'), ss = t.sheet && t.sheet.getParent();
  if (!ss) return 'no ledger'; // because: persons (the owner reads what the inbox did; sheet rows count from the header, 1)
  let ib = ss.getSheetByName(BOOKING_INBOX_TAB);
  /* BOTH WAYS IN (owner, 4 Dec): the old tab while it has rows, then the inbox tasks (store-things.gs inboxTasks_), each by the one run. */
  const out = [];
  if (!inboxTabsRetired_() && ib && ib.getLastRow() > 1) { /* the old tab only until its rows are tasks (access-job-inboxTabs5Dec.gs) */
    let H = ib.getRange(1, 1, 1, Math.max(ib.getLastColumn(), 1)).getValues()[0].map(h => S(h).trim().toLowerCase());
    if (H.indexOf('result') < 0) { ib.getRange(1, H.length + 1).setValue('result'); H = H.concat(['result']); }
    const rows = ib.getRange(2, 1, ib.getLastRow() - 1, H.length).getValues(); // because: persons (the owner reads what the inbox did; sheet rows count from the header, 1)
    out.push(bookingInboxFrom_(t, ss, { H: H, rows: rows, mark: (i, r, v) => { const at = bookingInboxAt_(ib, H.length, r); if (at > 0) ib.getRange(at, H.indexOf('result') + 1).setValue(v); } }));
  }
  const th = inboxTasks_('booking');
  if (th.rows.length) out.push(bookingInboxFrom_(t, ss, th));
  return out.length ? out.join('; ') : 'nothing to do'; // because: persons (the owner reads what the inbox did; sheet rows count from the header, 1)
}
function bookingInboxFrom_(t, ss, src) {
  const H = src.H, col = k => H.indexOf(k), rows = src.rows;
  const cell = (r, k) => (col(k) < 0 ? '' : r[col(k)]);
  const me = t.rows.find(r => holdsSite_(r));
  if (!me) throw new Error('no owner found'); // because: persons (the owner reads what the inbox did; sheet rows count from the header, 1)
  const done = [], said = [];
  rows.forEach((r, i) => {
    const txt = k => bookingInboxText_(cell(r, k), k === 'start');
    if (!BOOKING_INBOX_COLS.slice(0, 9).some(k => txt(k)) || txt('result') === INBOX_DONE) return; // because: persons (the owner reads what the inbox did; sheet rows count from the header, 1)
    if (/^(yes|y|true|1|x)$/i.test(txt('delete'))) { done.push(i); return; }
    const why = [], L = bookingInboxWho_(t.rows, txt('learner'), 'learner'), T = txt('tutor') ? bookingInboxWho_(t.rows, txt('tutor'), 'tutor') : { p: me };
    if (L.why) why.push(L.why);
    if (T.why) why.push(T.why);
    const start = txt('start').replace(' ', 'T');
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(start)) why.push('start is yyyy-mm-dd hh:mm'); // because: persons (the owner reads what the inbox did; sheet rows count from the header, 1)
    /* SUBJECT AND LEVEL FROM THE LEARNER'S OWN FACTS when the row leaves them empty (owner, 3 Dec: "you shouldn't need me to tell you the subject"):
       their `subjects` fact, used when it names exactly one; their `course` fact as the level. because: should.once (once, at its source) */
    let subject = txt('subject'), level = txt('level');
    if (L.p && (!subject || !level)) { const F = bookingInboxFacts_(L.p);
      if (!subject) { if (F.subjects.length === 1) subject = F.subjects[0]; else why.push(F.subjects.length ? 'which subject? the learner has ' + F.subjects.join(', ') : 'which subject? the learner has none on record'); }
      if (!level) level = F.level; }
    /* A PLACE IS A TASK'S DETAIL (owner, 9 Dec): its name as written, once found among the tutor's or the owner's places. */
    let place = '';
    if (txt('place') && T.p) { const pl = placeFindPure_(placesOf_(T.p.person_id), '', txt('place')) || placeFindPure_(placesOf_(me.person_id), '', txt('place'));
      if (pl) place = placeNameOf_(pl); else why.push('no place "' + txt('place') + '" among the tutor\'s or the owner\'s places'); } // because: persons (the owner reads what the inbox did; sheet rows count from the header, 1)
    let out = null;
    if (!why.length) {
      const task = bookingInboxTaskPure_({ start, minutes: txt('minutes'), repeat: txt('repeat'), end: txt('end'), place, subject, level,
        learner: fmtName_(L.p), people: [me, L.p, T.p].map(pidOf_), price: bookingInboxPrice_(T.p, subject, level, start, txt('minutes'), place) });
      if (task.why) why.push(task.why);
      else { out = taskWrite_({ kind: 'task', item: task.item }, taskViewer_(me)); if (!out || !out.ok) why.push(S(out && out.error) || 'not booked'); } // because: persons (the owner reads why a row was left)
    }
    /* A REFUSED ROW KEEPS ITS CELLS (3 Dec): the reason goes beside them, on the row that still holds them now (another run may have moved or
       taken rows since this one read them); no such row, nothing is written. because: should.safe (it can be fixed and tried again) */
    if (why.length) { said.push('row ' + (i + 2) + ': ' + why.join('; ')); src.mark(i, r, why.join('; ')); return; }
    done.push(i);
    const bk = ss.getSheetByName(BOOKING_INBOX_BACKUP) || ss.insertSheet(BOOKING_INBOX_BACKUP);
    bk.appendRow([new Date()].concat(r.map(S)).concat([S(out && out.id)]));
  });
  done.forEach(i => src.mark(i, rows[i], INBOX_DONE)); // every record kept: a done row is marked done. because: site.holds
  return done.length + ' row(s) done' + (said.length ? '; refused and left: ' + said.join(' / ') : ''); /* because: persons (the owner reads what the inbox did) */
}
/* THE SHEET ROW THAT HOLDS `r`'s cells NOW (its first nine, the booking's), or 0: rows are found by what they hold, never by where they were. */
function bookingInboxAt_(ib, w, r) {
  const n = ib.getLastRow() - 1, k = x => BOOKING_INBOX_COLS.slice(0, 9).map((_, j) => S(x[j])).join('\u0001'); // because: persons (the owner reads what the inbox did: a row is its booking cells)
  if (n < 1) return 0; // because: persons (the owner reads what the inbox did; sheet rows count from the header, 1)
  const now = ib.getRange(2, 1, n, w).getValues(), i = now.findIndex(x => k(x) === k(r));
  return i < 0 ? 0 : i + 2; // because: persons (the owner reads what the inbox did; sheet rows count from the header, 1)
}
/* A PERSON'S OWN PLACES (their lessons cell), read; never throws. */
/* A LEARNER'S SUBJECTS (their `subjects` facts, split on , ; |) and level (their latest `course` fact). */
function bookingInboxFacts_(p) {
  const mine = readKind_('fact').rows.filter(r => key(r.who) === key(p.person_id)), of = w => mine.filter(r => S(r.what).trim() === w).map(r => S(r.value).trim()).filter(Boolean);
  const subjects = [].concat(...of('subjects').map(v => v.split(/[,;|]/).map(x => x.trim()).filter(Boolean))).filter((x, i, a) => a.findIndex(y => key(y) === key(x)) === i);
  return { subjects, level: of('course').slice(-1)[0] || '' };
}
/* A BOOKING ROW AS ONE TASK (owner, 9 Dec), pure: { task } or { why }. A weekly or daily RRULE is the task's repeat; any other is refused with its reason. */
const BOOKING_REPEAT_ = { WEEKLY: 'weekly', DAILY: 'daily', MONTHLY: 'monthly', YEARLY: 'yearly' };
function bookingInboxTaskPure_(b) {
  const rr = S(b.repeat).replace(/^RRULE:/i, '').trim(), parts = {}, u = rr && /UNTIL=(\d{4})(\d\d)(\d\d)/i.exec(rr);
  rr.split(';').filter(Boolean).forEach(x => { const m = /^([A-Z]+)=(.*)$/i.exec(x); parts[m ? m[1].toUpperCase() : '?'] = m ? m[2].toUpperCase() : x; });
  const f = parts.FREQ && BOOKING_REPEAT_[parts.FREQ], wd = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'][(Math.floor(Date.UTC(+S(b.start).slice(0, 4), +S(b.start).slice(5, 7) - 1, +S(b.start).slice(8, 10)) / DAY_MS_) + 3) % 7];
  /* the start's own weekday (BYDAY) is the same repeat; anything else a task's repeat cannot say is refused with its reason */
  if (rr && (!f || Object.keys(parts).some(k => k !== 'FREQ' && k !== 'UNTIL' && !(k === 'BYDAY' && parts.BYDAY === wd)))) return { why: 'repeat "' + rr + '" is not daily, weekly, monthly or yearly from its start (an UNTIL at most)' };
  const end = S(b.end).slice(0, 10) || (u ? u[1] + '-' + u[2] + '-' + u[3] : '');
  const made = { task_id: newId_('T-'), title: [b.learner, b.subject, b.level].map(S).filter(Boolean).join(' \u2014 '), when: S(b.start).slice(0, 16),
    person_id: (b.people || []).map(S).filter((x, i, a) => x && a.indexOf(x) === i) };
  if (rr) made.repeat = f;
  if (end) made.end = end;
  if (S(b.minutes)) made.length = S(b.minutes); /* the inbox's column, written under the task's one name (core-length-14dec) */
  if (S(b.place)) made.place = S(b.place);
  if (S(b.price)) made.price = S(b.price);
  return { item: made };
}
/* ITS PRICE BY THE RULES (serverPrice_ through lessonPrice_), pence a lesson; '' when it cannot be priced. */
function bookingInboxPrice_(tutor, subject, level, start, minutes, place) {
  /* the inbox row's subject cell is the owner's typed text ("Maths, Physics"): its subjects, cut here once, at the input; a lesson's subject goes on as a list. */
  try { const p = lessonPrice_({ subject: S(subject).split(',').map(S).filter(Boolean), level, venue: place }, tutor, [start], N(minutes) || 60, 1); return p && p.perLessonPence > 0 ? String(p.perLessonPence) : ''; } catch (e) { return ''; }
}
