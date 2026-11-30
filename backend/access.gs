/* @family. — access.gs WHAT A URL MAY RUN, THE ONE-OFF MIGRATIONS, AND WHO MAY DO WHAT: loads right after constants.gs. */

/* ============================== GET ========================================================== */
/* ---------- RUNNING A JOB FROM A URL § */
/* RUNNABLE is generated below from kinds.json `posts` (`run: true`); these are the jobs that are more than one call. */
/* Forced, and then CHECKED — the report says what it meant to do, and this says what is actually on the sheet afterwards. */
function runEnsureSchema_() { return { ran: ensureSchema_(), stillMissing: schemaGaps() }; }
function runClearPayloadCache_() {
  clearPayloadCache();
  return { cleared: true, generation: payloadGen_(), means: 'the next request rebuilds from the sheet as it is now' };
}
function runRegeocode_() { return geocodeVenues(true); }
/* LIBRARY UPDATES WAITING IN THE OWNER'S DRIVE (407), imported as the Business card's tile does. */
function runLibImportDrive_() { return libImportDrive_(null); }
/* FORGET A ONE-OFF JOB, so it runs again on the next request. § */
function runRerun_(a) {
  const props = PropertiesService.getScriptProperties();
  const id = S(a);
  if (id === 'schema') { props.deleteProperty('SCHEMA_VERSION'); return 'the schema will rebuild'; }
  if (!MIGRATIONS.some(m => m.id === id)) {
    return { error: 'No job called "' + id + '".', jobs: MIGRATIONS.map(m => m.id) };
  }
  props.deleteProperty('MIGRATED_' + id);
  return id + ' will run again on the next request';
}

/* ---------- THE SHEET CATCHES UP WITH THE CODE, BY ITSELF § */


/* THE OWNER'S DOCKET JOBS OF 21-25 NOV WERE HERE (the tidies, hot breakfast, food slots, the same slots at every meal, the two lists): each one
   reshaped the lists the one list below replaces, so they went with it (owner, 25 Nov night); their ids stay spent (MIGRATIONS). */
/* THE DOCKET IS ONE LIST, NAMES ONLY (owner, 25 Nov night: "simplest, most stable"): "Every 8 hours" and "@ Desk" (and any other list, after them, in
   order) become the one list "Docket". Each item keeps only its title, its repeat ('8h'; a 'daily' one becomes '8h'), its date (a one-off's), its done
   state and `runs` (owner, 25 Nov night: the one hidden number), and a slot item its slot's option names as `options` (the plan, owner 27 Nov: "<title> ·
   <option>"); its note, minutes, place, effort, slot, covers and the rest go, and so do the cell's `slots` (their notes with them): all of it stays in the backup row. "10-minute
   tidy" is renamed "Tidy room"; the food, reading and Exercise slot items are plain items. Only a cell the two-list job left ("Every 8 hours" among its
   lists) is changed; the backup tab first, read back; the size cap; the cell read back; a re-run finds nothing to do. tools/docket-onelist.js checks it. */
const DK_ONE_LIST = 'Docket', DK_ONE_BACKUP = 'backup_docket_onelist_25nov', DK_ONE_FIRST = ['every 8 hours', '@ desk'];
const DK_ONE_RENAME = [[/^10[- ]?minute tidy$/i, 'Tidy room']];
/* ONE ITEM, NAMES ONLY: title, repeat, date, done, doneOn and the one hidden number `runs` (minutes it runs by itself; the Now order), each only when it says something. Pure. */
function docketOneItem_(it, slots) {
  const title = DK_ONE_RENAME.reduce((t, r) => (r[0].test(t) ? r[1] : t), S(it && it.title)), o = { title: title };
  /* A re-run (the cell's `slots` gone) keeps the options the first run gave. */
  const opts = (slots && it.slot && slots[S(it.slot).toLowerCase()]) || (Array.isArray(it.options) ? it.options.map(o => S(o)).filter(Boolean) : []);
  if (opts.length) o.options = opts;
  if (it.repeat === '8h' || it.repeat === 'daily') { o.repeat = '8h'; if (/^\d{4}-\d{2}-\d{2}\/[123]$/.test(S(it.doneOn))) o.doneOn = S(it.doneOn); if (+it.runs > 0) o.runs = Math.round(+it.runs); return o; }
  if (/^\d{4}-\d{2}-\d{2}$/.test(S(it.date))) o.date = S(it.date);
  if (+it.runs > 0) o.runs = Math.round(+it.runs);
  if (it.done === true) { o.done = true; if (/^\d{4}-\d{2}-\d{2}$/.test(S(it.doneOn))) o.doneOn = S(it.doneOn); }
  return o;
}
function docketOneList25NovRun_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo);
  let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists)) throw new Error('the owner has no docket lists');
  const lists = got.lists.filter(Boolean), key = L => S(L.name).trim().toLowerCase();
  /* ALREADY THE ONE LIST: left whole, so a late re-run never strips what came after it (the plan's numbers, docket-plan-27nov). */
  if (lists.length === 1 && S(lists[0].name) === DK_ONE_LIST) return 'nothing to do';
  if (!lists.some(L => key(L) === DK_ONE_FIRST[0]))
    throw new Error('the docket is not the two lists (Every 8 hours, @ Desk) - nothing changed');
  const rank = L => { const k = DK_ONE_FIRST.indexOf(key(L)); return k < 0 ? DK_ONE_FIRST.length : k; };
  const order = lists.map((L, n) => [L, n]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(x => x[0]);
  /* EACH SLOT'S OPTION NAMES, by the slot's name (any case); no notes. */
  const slots = {};
  (Array.isArray(got.slots) ? got.slots : []).forEach(x => { if (x && S(x.name)) slots[S(x.name).toLowerCase()] = (Array.isArray(x.options) ? x.options : [])
    .map(o => S(o && typeof o === 'object' ? o.name : o).slice(0, 100)).filter(Boolean).slice(0, 50); });
  const items = [].concat(...order.map(L => (Array.isArray(L.items) ? L.items : []).filter(it => it && S(it.title)).map(it => docketOneItem_(it, slots))));
  const cell = todoTidy_(JSON.stringify({ v: got.v || 1, lists: [{ name: DK_ONE_LIST, items: items }] }));
  if (cell === was) return 'nothing to do';
  const said = 'one list "' + DK_ONE_LIST + '" of ' + JSON.parse(cell).lists[0].items.length + ' item(s), from ' + order.map(L => S(L.name)).join(' + ');
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(DK_ONE_BACKUP) || ss.insertSheet(DK_ONE_BACKUP);
  bk.appendRow([new Date(), was, said]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be ' + cell.length + ' characters, over ' + DOCKET_CELL_MAX + ' - nothing was saved');
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return said + ' (the old cell in ' + DK_ONE_BACKUP + ')';
}






/* NO TYPED LEAD (owner, 29 Nov: a place's minutes to get there are worked out, booking.gs placeLeadsPure_): `lead` removed from every lessons
   cell's places and every todo cell's Docket items; nothing else touched. Backup tab first (each old cell), read back; none to change is
   "nothing to do", so a re-run is a no-op. tools/place-lead.js. */
const PLACE_LEAD_BACKUP = 'backup_place_lead_29nov';
function placeLead29NovRun_() {
  const t = read(TAB.people), parse = v => { try { return JSON.parse(S(v)); } catch (e) { return null; } }, want = [];
  t.rows.forEach(r => {
    const c = parse(r.lessons);
    if (c && Array.isArray(c.places) && c.places.some(p => p && 'lead' in p)) { c.places.forEach(p => { if (p) delete p.lead; }); want.push([r, 'lessons', JSON.stringify(c)]); }
    const d = parse(r.todo), items = d && Array.isArray(d.lists) ? [].concat(...d.lists.map(L => (L && Array.isArray(L.items) ? L.items : []))) : [];
    if (items.some(it => it && 'lead' in it)) { items.forEach(it => { if (it) delete it.lead; }); want.push([r, 'todo', JSON.stringify(d)]); }
  });
  if (!want.length) return 'nothing to do';
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(PLACE_LEAD_BACKUP) || ss.insertSheet(PLACE_LEAD_BACKUP);
  want.forEach(([r, col]) => { bk.appendRow([new Date(), S(r.person_id), col, S(r[col])]);
    if (S(bk.getRange(bk.getLastRow(), 4).getValue()) !== S(r[col])) throw new Error('the backup did not read back - nothing changed'); });
  want.forEach(([r, col, cell]) => { if (!setCell(t, r, col, cell)) throw new Error('the people tab has no ' + col + ' column'); });
  clearCache();
  return want.length + ' cell(s) without a typed lead (the old cells in ' + PLACE_LEAD_BACKUP + ')';
}



/* ASSIGNMENTS INTO THE DOCKET (owner, 27 Nov: the one time list; "migrate the 6 existing assignments, don't drop them"): every person's `assignments` cell
   becomes to-dos at the end of their own one list ("Docket", made when missing): its title, its due day as `date`, its time as `until`, minutes from its
   words (ASG_WORDS_AN_HOUR), its course, weight, mark and noAI; a submitted or marked one ticked for good (done, no day, so it never leaves). A title
   already on the list (any case) is not added twice. Per person: the backup tab first (time, person, the old assignments cell, the old todo cell),
   read back; the size cap; the todo cell read back; only then the assignments cell emptied. Nothing left to move is "nothing to do", so a re-run is a
   no-op. Its note and link stay in the backup row (the Docket keeps names only). tools/docket-assignments.js checks it. */
const ASG_DOCKET_BACKUP = 'backup_assignments_docket_27nov', ASG_WORDS_AN_HOUR = 250;
function asgDocketItem_(a) {
  const o = { title: S(a && a.title).slice(0, 300) }, words = S(a.unit).toLowerCase() === 'words' ? Number(a.amount) || 0 : 0;
  if (/^\d{4}-\d{2}-\d{2}$/.test(S(a.due))) o.date = S(a.due);
  if (/^\d{2}:\d{2}$/.test(S(a.time))) o.until = S(a.time);
  if (words > 0) o.minutes = Math.min(1440, Math.max(1, Math.round(words * 60 / ASG_WORDS_AN_HOUR)));
  if (S(a.course)) o.course = S(a.course).slice(0, 120);
  if (S(a.weight) !== '' && isFinite(Number(a.weight))) o.weight = Number(a.weight);
  if (S(a.mark)) o.mark = S(a.mark).slice(0, 40);
  if (a.noAI === true) o.noAI = true;
  if (S(a.status) === 'submitted' || S(a.status) === 'marked') { o.done = true; o.doneOn = ''; }
  return o;
}
function assignmentsToDocket27NovRun_() {
  const t = read(TAB.people);
  let n = 0, people = 0;
  t.rows.forEach(r => {
    const was = S(r.assignments);
    let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
    const list = got && Array.isArray(got.assignments) ? got.assignments.filter(a => a && S(a.title)) : [];
    if (!was || !list.length) return;
    const todoWas = S(r.todo);
    let cell = null; try { cell = JSON.parse(todoWas); } catch (e) { cell = null; }
    if (!cell || typeof cell !== 'object' || !Array.isArray(cell.lists))
      cell = { v: 1, lists: todoWas ? [{ name: DK_ONE_LIST, items: todoWas.split('\n').map(x => x.trim()).filter(Boolean).map(title => ({ title: title })) }] : [] };
    if (!cell.lists.length) cell.lists.push({ name: DK_ONE_LIST, items: [] });
    const L = cell.lists[0]; L.items = Array.isArray(L.items) ? L.items : [];
    const have = L.items.map(it => S(it && it.title).toLowerCase());
    list.forEach(a => { const it = asgDocketItem_(a); if (have.indexOf(it.title.toLowerCase()) < 0) { L.items.push(it); have.push(it.title.toLowerCase()); n++; } });
    const todo = todoTidy_(JSON.stringify(cell));
    if (todo.length > DOCKET_CELL_MAX) throw new Error('a docket would be ' + todo.length + ' characters, over ' + DOCKET_CELL_MAX + ' - nothing was saved for ' + S(r.person_id));
    const ss = t.sheet.getParent(), bk = ss.getSheetByName(ASG_DOCKET_BACKUP) || ss.insertSheet(ASG_DOCKET_BACKUP);
    bk.appendRow([new Date(), S(r.person_id), was, todoWas]);
    if (S(bk.getRange(bk.getLastRow(), 3).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
    if (!setCell(t, r, 'todo', todo)) throw new Error('the people tab has no todo column - nothing was saved');
    clearCache();
    const back = read(TAB.people).rows.find(x => S(x.person_id) === S(r.person_id));
    if (!back || S(back.todo) !== todo) throw new Error('the docket did not read back - the assignments were kept');
    if (!setCell(t, r, 'assignments', '')) throw new Error('the people tab has no assignments column');
    people++;
  });
  if (!people) return 'nothing to do';
  return n + ' assignment(s) of ' + people + ' person(s) now Docket to-dos (the old cells in ' + ASG_DOCKET_BACKUP + ')';
}

/* BOOKINGS ARE LESSONS ON THE ONE LIST (owner, 27 Nov: BOOKING IS ADDING TO THE ONE LIST; NO ACCEPT/DECLINE). Every booking (jobs tab, not a waiting
   list, not cancelled) with a date today or later becomes a lesson in each learner's `lessons` cell (booking.gs): its dates and start time, its
   length, its confirmed tutor (else the one it named), its payer (the client), its learners (its children matched among the payer's own, else the
   client), its venue and room, its money (from today on) shared over the learners, the owner's paid tick set for its term when it was paid (nobody is asked to accept it any more; no money moves on the site).
   The backup tab first (time, job id, the whole row, the learners), read back; then each cell, read back. A booking already moved (a lesson
   `fromJob` it) is skipped, so a re-run is a no-op; one with no tutor or client found is left and named. tools/lesson-book.js checks it. */
const JOBS_LESSONS_BACKUP = 'backup_bookings_lessons_27nov';
function bookingsToLessons27NovRun_() {
  const jobs = read(TAB.jobs), people = read(TAB.people), today = lsDay_(new Date());
  const moved = {};
  people.rows.forEach(r => lessonsOfRow_(r).forEach(ls => { if (S(ls.fromJob)) moved[S(ls.fromJob)] = true; }));
  let n = 0; const left = [];
  (jobs.rows || []).forEach(j => {
    const jobId = S(j.job_id) || String(j._row);
    if (moved[jobId] || norm(j.kind) === 'waitlist') return;
    const status = jobStatusOf(jobId);
    if (status === 'cancelled') return;
    const tm = /(\d{1,2}):(\d{2})/.exec(fmtTime(j.start_time)), at = tm ? ('0' + tm[1]).slice(-2) + ':' + tm[2] : '00:00';
    const all = sessionDatesOf(j).map(sheetDate).filter(Boolean).map(d => lsDay_(d) + 'T' + at).sort();
    /* FORWARD ONLY (owner, 28 Nov): the lesson holds the dates from today; its money is their share. */
    const dates = all.filter(d => d.slice(0, 10) >= today);
    if (!dates.length) return;
    const tp = tutorsIn(jobId), tName = (tp.find(p => p.status === BM.AGREED || p.status === BM.BOOKED) || tp[0] || {}).name;
    const tutor = tName ? findPerson(tName) : null, client = clientsIn(jobId)[0], payer = client ? findPerson(client.name) : null;
    if (!tutor || !payer) { left.push(jobId); return; }
    const kids = S(j.for_children).split(/[,\n]/).map(x => key(x)).filter(Boolean), own = acceptedChildren(S(payer.person_id));
    const learners = kids.map(k => own.find(c => key(personDisplayName(c)) === k || key(c.first_name) === k || key(S(c.first_name) + ' ' + S(c.last_name)) === k)).filter(Boolean);
    const who = learners.length ? learners : [payer];
    const total = Math.round(N(S(j.price_total) !== '' ? j.price_total : j.gross) * 100 * dates.length / all.length), share = Math.round(total / who.length);
    const ss = jobs.sheet.getParent(), bk = ss.getSheetByName(JOBS_LESSONS_BACKUP) || ss.insertSheet(JOBS_LESSONS_BACKUP);
    const row = {}; Object.keys(j).filter(k => k !== '_row').forEach(k => { row[k] = j[k] instanceof Date ? j[k].toISOString() : j[k]; });
    const was = JSON.stringify(row);
    bk.appendRow([new Date(), jobId, was, who.map(p => S(p.person_id)).join(',')]);
    if (S(bk.getRange(bk.getLastRow(), 3).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
    who.forEach((p, i) => {
      clearCache();
      const t = read(TAB.people), r = t.rows.find(x => S(x.person_id) === S(p.person_id));
      const ls = { id: 'L-' + jobId + (who.length > 1 ? '-' + (i + 1) : ''), kind: 'lesson', fromJob: jobId,
        title: ('Lesson ' + S(j.subject)).trim().slice(0, 120), start: dates[0], minutes: Math.round((N(j.hours_per_session) || 1) * 60), rrule: '', rdate: dates.slice(1),
        exdate: [], moved: [], dates, term: S(j.term_name), tutorId: S(tutor.person_id), learnerId: S(p.person_id), payerId: S(payer.person_id),
        subject: S(j.subject).slice(0, 60), level: S(j.level).slice(0, 40), venue: S(j.venue).slice(0, 80), room: S(j.room).slice(0, 60),
        meet: '', from: today, totalPence: share, perLessonPence: Math.round(share / dates.length), tutorPayPence: Math.round(N(j.tutor_pay) * 100 / who.length),
        /* THE OWNER'S PAID TICK (owner, 28 Nov): a booking paid through the old checkout is ticked for its term; no money moves on the site. */
        paid: status === 'active' ? { [S(j.term_name) || 'term']: today } : {}, bookedAt: lsIso_(Math.floor(Date.now() / 6e4)) };
      const why = lessonSave_(t, r, lessonsOfRow_(r).concat([ls]));
      if (why) throw new Error(why + ' - ' + jobId + ' stopped there');
      clearCache();
      const back = read(TAB.people).rows.find(x => S(x.person_id) === S(p.person_id));
      if (!lessonsOfRow_(back).some(x => x.id === ls.id)) throw new Error('a lesson did not read back - ' + jobId + ' stopped there');
      n++;
    });
  });
  if (!n) return 'nothing to do' + (left.length ? ' (' + left.length + ' booking(s) with no tutor or client found: ' + left.join(', ') + ')' : '');
  return n + ' lesson(s) from the bookings (their rows in ' + JOBS_LESSONS_BACKUP + ')' + (left.length ? '; left for an admin: ' + left.join(', ') : '');
}

/* DOCKET INBOX (owner, 25 Nov; one list, 25 Nov night; EVERY FIELD, 28 Nov): a private Ledger tab `docket_inbox` that Claude, Gemini or the owner drops
   rows into. Its columns are `title`, `replaces`, `delete` and one for EVERY field kinds.json declares for a docket item (LIST_KINDS.docket.fields, the
   one source: a new field is a new column by itself); any other column (`note`, `list`) is ignored. A cell is read as its field's type: a `titles`
   field " | "-separated, a flag yes/no, a number, a date, time or moment as written (a sheet date read as one); every given field is put through
   listItemTidy_, the site's own save tidy, and a value it would cut, change or drop refuses the whole row (named in the answer, the row left in the
   tab for the owner). On every admin page load (setupOnAdminLoad_), if it has rows: the owner's cell is backed up (backup_docket_inbox: time, old
   cell, what changed), then each good row in order: `replaces` (" | ", any case) removes those items, the new one taking the first one's place; a
   title not there is added at the end of the one list ("Docket"; made when missing) with its given fields; a title already there (any case) has
   only its given fields set (an empty cell leaves a field alone; with none given it is skipped); `delete` yes removes the titled item; a row with no
   title and a `replaces` only removes. The size cap is kept and the cell read back, then the rows applied are deleted (the header and refused rows
   stay). No tab or no rows: nothing happens. No item text is ever in the repo. tools/docket-inbox.js checks it. */
const DOCKET_INBOX_TAB = 'docket_inbox', DOCKET_INBOX_BACKUP = 'backup_docket_inbox';
const DOCKET_INBOX_YES = ['yes', 'y', 'true', '1', 'x'], DOCKET_INBOX_NO = ['no', 'n', 'false', '0'];
/* ONE CELL AS ITS FIELD: { v } read, or { why } refused, or null for an empty cell. */
function docketInboxCell_(F, raw) {
  if (raw === '' || raw == null) return null;
  if (raw instanceof Date) {
    const hm = /(\d{1,2}):(\d{2})/.exec(fmtTime(raw)), t = hm ? ('0' + hm[1]).slice(-2) + ':' + hm[2] : '';
    raw = F.type === 'time' ? t : F.type === 'moment' && t && t !== '00:00' ? lsDay_(raw) + 'T' + t : lsDay_(raw);
  }
  const s = S(raw).trim();
  if (!s) return null;
  if (F.type === 'titles') return { v: s.split('|').map(x => x.trim()).filter(Boolean) };
  if (F.type === 'flag') { const w = s.toLowerCase(); return DOCKET_INBOX_YES.indexOf(w) >= 0 ? { v: true } : DOCKET_INBOX_NO.indexOf(w) >= 0 ? { v: false } : { why: F.f + ' is yes or no' }; }
  if (F.type === 'number') return { v: s };
  return { v: s };
}
function docketInboxRun_() {
  const t = read(TAB.people), ss = t.sheet && t.sheet.getParent(), ib = ss && ss.getSheetByName(DOCKET_INBOX_TAB);
  if (!ib) return 'no inbox tab';
  const n = ib.getLastRow() - 1;
  if (n < 1) return 'nothing to do';
  const H = ib.getRange(1, 1, 1, Math.max(ib.getLastColumn(), 1)).getValues()[0].map(h => S(h).trim().toLowerCase());
  const col = k => H.indexOf(k), rows = ib.getRange(2, 1, n, H.length).getValues();
  const cell = (r, k) => (col(k) < 0 ? '' : S(r[col(k)]).trim());
  const LK = LIST_KINDS.docket, FIELDS = LK.fields.filter(F => F.f !== 'title' && col(F.f.toLowerCase()) >= 0);
  const me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo);
  let got = null; try { got = was ? JSON.parse(was) : { v: 1, lists: [] }; } catch (e) { got = null; }
  if (!got || typeof got !== 'object') throw new Error('the owner\'s docket cell is not JSON - nothing changed');
  got.lists = Array.isArray(got.lists) ? got.lists.filter(Boolean) : [];
  let L = got.lists.find(x => S(x.name) === DK_ONE_LIST) || got.lists[0];
  if (!L) { L = { name: DK_ONE_LIST, items: [] }; got.lists.push(L); }
  L.items = (L.items || []).filter(Boolean);
  const added = [], skipped = [], removed = [], updated = [], refused = [], done = [];
  const lc = v => S(v).trim().toLowerCase();
  rows.forEach((r, i) => {
    const title = cell(r, 'title'), del = DOCKET_INBOX_YES.indexOf(lc(cell(r, 'delete'))) >= 0;
    const rep = cell(r, 'replaces').split('|').map(x => x.trim().toLowerCase()).filter(x => x && x !== title.toLowerCase());
    /* EACH GIVEN FIELD THROUGH THE SITE'S OWN TIDY: what it would not keep as given refuses the row. */
    const given = {}, why = [];
    FIELDS.forEach(F => { const c = docketInboxCell_(F, r[col(F.f.toLowerCase())]); if (!c) return; if (c.why) why.push(c.why); else given[F.f] = c.v; });
    if (title.length > 300) why.push('title over 300 characters');
    const tidy = listItemTidy_(LK, Object.assign({}, given), false, 0);
    Object.keys(given).forEach(f => { const a = given[f], b = tidy[f], F = LK.fields.find(x => x.f === f);
      const same = Array.isArray(a) ? Array.isArray(b) && b.length === a.length && b.every((x, k) => x === a[k]) : F.type === 'number' ? b === Number(a) : b === a;
      if (!same) why.push(f + ' "' + (Array.isArray(a) ? a.join(' | ') : S(a)) + '" is not a ' + F.type + (F.type === 'number' ? ' from ' + F.min + ' to ' + F.max : '') + (F.max && F.type !== 'number' ? ' (at most ' + F.max + ' characters)' : '') + (F.options ? ' (' + F.options.join(', ') + ')' : '')); });
    if (!title && (Object.keys(given).length || del)) why.push('no title');
    if (why.length) { refused.push('row ' + (i + 2) + ': ' + why.join('; ')); return; }
    done.push(i);
    if (!title && !rep.length) return;
    const delTitle = del ? [title.toLowerCase()] : [];
    let at = -1, kept = 0;
    L.items = L.items.filter(it => {
      const k = lc(it.title);
      if (rep.indexOf(k) < 0 && delTitle.indexOf(k) < 0) { kept++; return true; }
      if (at < 0) at = kept;
      removed.push(S(it.title)); return false;
    });
    /* A DELETE-ONLY ROW (owner, 25 Nov night): no title, only `replaces`, or `delete` yes: those items go, nothing is added. */
    if (!title || del) return;
    const there = L.items.find(it => lc(it.title) === title.toLowerCase());
    if (there) {
      if (!Object.keys(given).length) { skipped.push(title); return; }
      Object.assign(there, tidy); updated.push(title + ' (' + Object.keys(given).join(', ') + ')'); return;
    }
    L.items.splice(at < 0 ? L.items.length : at, 0, Object.assign({ title }, tidy));
    added.push(title);
  });
  if (added.length || removed.length || updated.length) {
    const titles = 'added (' + added.length + '): ' + added.join(' | ') + (skipped.length ? '; skipped (' + skipped.length + '): ' + skipped.join(' | ') : '')
      + (removed.length ? '; replaced (' + removed.length + '): ' + removed.join(' | ') : '') + (updated.length ? '; updated (' + updated.length + '): ' + updated.join(' | ') : '');
    const bk = ss.getSheetByName(DOCKET_INBOX_BACKUP) || ss.insertSheet(DOCKET_INBOX_BACKUP);
    bk.appendRow([new Date(), was, titles]);
    if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
    const out = JSON.stringify(got);
    if (out.length > DOCKET_CELL_MAX) throw new Error('the docket would be ' + out.length + ' characters, over ' + DOCKET_CELL_MAX + ' - nothing was saved');
    if (!setCell(t, me, 'todo', out)) throw new Error('the people tab has no todo column - nothing was saved');
    clearCache();
    const back = read(TAB.people).rows.find(r => isOwner_(r));
    if (!back || S(back.todo) !== out) throw new Error('the docket did not read back - the inbox rows were kept');
  }
  done.slice().reverse().forEach(i => ib.deleteRows(2 + i, 1));
  return added.length + ' added, ' + updated.length + ' updated, ' + skipped.length + ' already there, ' + removed.length + ' replaced; ' + done.length + ' inbox row(s) cleared'
    + (refused.length ? '; ' + refused.length + ' refused and left in the tab: ' + refused.join(' / ') : '');
}
/* THE REGULAR CLIENTS AS LESSONS (owner, 29 Nov: his five regulars were only `session` rows in the items tab, so not on his Docket). Each
   session row becomes an official lesson through the site's own path (lessonShape_ then lessonKeep_, post-booking.gs; lessonTell_ is never
   called, and neither reaches notify, deliver_ or mail, so nobody is told): learner its person_id (and its `learners` names matched among the
   payer's children), payer the learner's parent (family_link) else the learner, tutor the owner, the first lesson the first `days` on/after
   SESS_LESSONS_FROM at `start`, weekly on `days`, minutes end - start, end date `last_date` else open-ended, `through` as the row's, a private
   place built from place/address/room (Online carries the Meet link found in `notes`), `paid` the booking's paid tick. The backup tab first
   (every session row, once), read back. A row already moved (a lesson `fromSession` it) is skipped, so a re-run is a no-op; a row the shape
   refuses is named and the job throws (retried) once the rest are kept. The session rows stay. */
const SESS_LESSONS_BACKUP = 'backup_sessions_lessons_29nov', SESS_LESSONS_FROM = '2026-11-30';
const SESS_DAY_ = { mo: 'MO', tu: 'TU', we: 'WE', th: 'TH', fr: 'FR', sa: 'SA', su: 'SU' };
function sessHm_(v) {
  if (v instanceof Date) return ('0' + v.getHours()).slice(-2) + ':' + ('0' + v.getMinutes()).slice(-2);
  const m = /(\d{1,2})[:.](\d{2})/.exec(S(v)) || /^(\d{1,2})$/.exec(S(v).trim());
  return m ? ('0' + m[1]).slice(-2) + ':' + (m[2] || '00') : '';
}
/* WHO A SESSION ROW TEACHES AND WHO PAYS: a row on a parent naming `learners` teaches those children (not the parent), the parent paying;
   otherwise its person, paid by their first parent. ids[0] is the main learner. */
function sessLearners_(d, person) {
  const parents = acceptedParents(S(person.person_id)), payer = parents[0] || person;
  const kids = acceptedChildren(S(payer.person_id)), names = S(d.learners).split(/[,&\n]|\band\b/).map(x => key(x)).filter(Boolean);
  /* `learners` holds ids (names-to-ids-30nov); a name is still read for a row not yet moved */
  const named = names.map(nm => kids.find(c => key(c.person_id) === nm || key(personDisplayName(c)) === nm || key(c.first_name) === nm || key(S(c.first_name) + ' ' + S(c.last_name)) === nm))
    .filter(Boolean).map(c => S(c.person_id)).filter((x, i, a) => a.indexOf(x) === i);
  const teachesKids = !parents.length && named.length && named.indexOf(S(person.person_id)) === -1;
  const ids = teachesKids ? named : [S(person.person_id)].concat(named.filter(x => x !== S(person.person_id)));
  return { payer, ids };
}
/* A SESSION'S MEET LINK, written with or without https:// in its notes. */
function sessMeet_(notes) {
  const m = /(?:https:\/\/)?meet\.google\.com\/[a-z]{3,4}-[a-z]{4}-[a-z]{3,4}/.exec(S(notes));
  return m ? lessonMeet_(m[0].indexOf('https://') === 0 ? m[0] : 'https://' + m[0]) : '';
}
/* A SESSION'S DAYS AS RRULE DAYS: "Mon-Fri" is every day from Monday to Friday, "Mon, Wed-Fri" Monday and Wednesday to Friday (the first
   version read a range as its two ends). */
function sessDays_(text) {
  const week = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'], out = [];
  S(text).toLowerCase().split(/[,;&\/]|\band\b/).forEach(part => {
    const ends = part.split(/\s*(?:-|–|to)\s*/).map(x => (x.match(/mo|tu|we|th|fr|sa|su/) || [''])[0]).filter(Boolean);
    if (ends.length === 2) { let i = week.indexOf(ends[0]); for (let n = 0; n < 7; n++, i = (i + 1) % 7) { out.push(week[i]); if (week[i] === ends[1]) break; } }
    else (part.match(/mo|tu|we|th|fr|sa|su/g) || []).forEach(x => out.push(x));
  });
  return out.map(x => SESS_DAY_[x]).filter((x, i, a) => a.indexOf(x) === i);
}
/* THE LESSONS MADE FROM A RANGE OF DAYS, MADE AGAIN: one whose BYDAY is not its session's days (sessDays_) is taken out of every lessons
   cell, then the move runs again and makes it right; none wrong is "nothing to do". Its backup is the move's (the session rows, kept). */
function sessionDaysFix30NovRun_() {
  clearCache();
  const bad = sessionWrong_();
  if (!Object.keys(bad).length) return 'nothing to do';
  let cells = 0;
  withWriteLock_(() => {
    clearCache();
    const t2 = read(TAB.people);
    t2.rows.forEach(r => { const list = lessonsOfRow_(r), keep = list.filter(ls => !bad[S(ls.fromSession)]);
      if (keep.length !== list.length) { const why = lessonSave_(t2, r, keep); if (why) throw new Error(why); cells++; } });
  }, { block: true, wait: 30000 });
  clearCache();
  return Object.keys(bad).length + ' session lesson(s) not as their rows say taken out of ' + cells + ' cell(s); made again: ' + sessionsToLessons29NovRun_();
}
function sessionsToLessons29NovRun_() {
  clearCache();
  const img = storeImg_(TAB.items, ['session']);
  if (!img.sheet) throw new Error('no items tab');
  const H = img.headers, rows = img.rows.filter(r => S(r.kind) === 'session').sort((a, b) => a._row - b._row);
  if (!rows.length) return 'nothing to do';
  const owner = read(TAB.people).rows.find(r => isOwner_(r));
  if (!owner) throw new Error('no owner found');
  const me = findPerson('', S(owner.person_id)), moved = {};
  read(TAB.people).rows.forEach(r => lessonsOfRow_(r).forEach(ls => { if (S(ls.fromSession)) moved[S(ls.fromSession)] = true; }));
  const data = r => { let d = {}; try { d = JSON.parse(S(r.data_1) || '{}'); } catch (e) { d = {}; } const o = {}; Object.keys(d).forEach(k => { o[k] = storeCell_(d[k]); }); return o; };
  const todo = rows.map(r => { const d = data(r); return { r, d, sid: S(d.session_id) || S(r.id) || String(r._row) }; }).filter(x => !moved[x.sid]);
  if (!todo.length) return 'nothing to do';
  /* THE BACKUP, FIRST: every session row to move, each column as it is; one already held is not added again. */
  const cells = r => H.map(h => (r[h] === undefined || r[h] === null ? '' : r[h])), k = v => JSON.stringify(v.map(c => (c instanceof Date ? c.getTime() : String(c))));
  const ss = img.sheet.getParent(), bk = ss.getSheetByName(SESS_LESSONS_BACKUP) || ss.insertSheet(SESS_LESSONS_BACKUP);
  const held = () => { const n = bk.getLastRow(); return n > 1 ? bk.getRange(2, 1, n - 1, H.length).getValues().map(k) : []; };
  if (!bk.getLastRow()) bk.getRange(1, 1, 1, H.length).setValues([H]);
  const have = held(), add = todo.map(x => cells(x.r)).filter(v => have.indexOf(k(v)) === -1);
  if (add.length) bk.getRange(bk.getLastRow() + 1, 1, add.length, H.length).setValues(add);
  const now = held();
  if (!todo.every(x => now.indexOf(k(cells(x.r))) !== -1)) throw new Error('the backup does not hold every session row - nothing changed');
  let n = 0; const left = [];
  todo.forEach(({ d, sid }) => {
    const no = why => { left.push(sid + ': ' + why); };
    const learner = findPerson('', S(d.person_id));
    if (!learner) return no('no person ' + S(d.person_id));
    const who = sessLearners_(d, learner), payer = who.payer, more = who.ids.slice(1);
    const days = sessDays_(d.days);
    const a = sessHm_(d.start), b = sessHm_(d.end);
    if (!days.length || !a || !b) return no('its days or times could not be read');
    const minutes = (+b.slice(0, 2) * 60 + +b.slice(3)) - (+a.slice(0, 2) * 60 + +a.slice(3));
    const order = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], base = Date.parse(SESS_LESSONS_FROM + 'T00:00Z');
    let first = '';
    for (let i = 0; i < 7 && !first; i++) { const day = new Date(base + i * 864e5); if (days.indexOf(order[day.getUTCDay()]) >= 0) first = day.toISOString().slice(0, 10); }
    const end = d.last_date ? lsDay_(d.last_date) : '';
    /* ITS PLACE, a private record in the owner's lessons cell (as postPlaceSave_ keeps one); an Online one named with its learner, each its own Meet link. */
    const online = /online/i.test(S(d.place)), meet = online ? sessMeet_(d.notes) : '';
    let placeId = '';
    if (S(d.place) || S(d.address)) {
      /* AN ONLINE PLACE is "Online" for one learner (`learnerId`); its shown name is worked out (placeNameOf_). */
      const name = (online ? 'Online' : (S(d.place).trim() || S(d.address).trim())).slice(0, 80);
      const why = withWriteLock_(() => {
        clearCache();
        const t = read(TAB.people), row = t.rows.find(r => S(r.person_id) === S(me.person_id));
        let c = null; try { c = JSON.parse(S(row && row.lessons)); } catch (e) { c = null; }
        const list = c && Array.isArray(c.places) ? c.places : [];
        const was = online ? list.find(p => S(p.learnerId) === who.ids[0] && /^online/i.test(S(p.name))) || null : placeFindPure_(list, '', name);
        const pc = (/[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}/i.exec(S(d.address)) || [''])[0];
        const p = { id: was ? S(was.id) : newId_('PL-'), name, learnerId: online ? who.ids[0] : undefined,
          address: online ? '' : S(d.address).slice(0, 160), postcode: pc.toUpperCase().slice(0, 10), meet };
        placeId = p.id;
        return lessonSave_(t, row, lessonsOfRow_(row), list.filter(x => x !== was).concat([p]));
      }, { wait: 10000, busy: () => 'busy' });
      if (why) return no('its place: ' + why);
    }
    const it = { id: 'L-S-' + sid, fromSession: sid, start: first + 'T' + a, rrule: 'FREQ=WEEKLY;BYDAY=' + days.join(','), rdate: [] };
    const body = { learnerId: who.ids[0], learnerIds: more, payerId: S(payer.person_id), tutorId: S(me.person_id), minutes, end,
      through: S(d.through), placeId, room: S(d.room), subject: S(d.subject), level: S(d.level) };
    clearCache();
    const got = lessonShape_(me, body, it, { standing: true });
    if (got.error) return no(got.error);
    /* THE BOOKING'S PAID TICK (the invoice's, lessonMoneyPure_). */
    if (TRUE_(d.paid)) got.ls.paid = { invoice: lsDay_(new Date()) };
    const saved = lessonKeep_(got);
    if (!saved || !saved.id) { let e = 'not saved'; try { e = JSON.parse(saved.getContent()).error || e; } catch (x) { e = 'not saved'; } return no(e); }
    n++;
  });
  clearCache();
  const said = n + ' lesson(s) from the session rows (the rows kept, and copied to ' + SESS_LESSONS_BACKUP + ')';
  if (left.length) throw new Error(said + '; not made: ' + left.join(' / '));
  return said;
}
/* VENUE PHOTOS KEPT, NOT HOT-LINKED (owner, 30 Nov): each venue whose `photo` is an outside address has the picture fetched once,
   kept in the photo folder (driveKeep_, shared by link) and its cell set to the Drive address. Backup tab first (venue row, old address),
   read back; a photo already on Drive or blank is left, so a re-run is a no-op. A picture that will not fetch is named and the rest go on. */
const VENUE_PHOTO_BACKUP = 'backup_venue_photos_30nov';
function venuePhotosIn30NovRun_() {
  const t = read(TAB.venues), outside = u => /^https?:\/\//i.test(u) && !/(?:drive|docs)\.google\.com|googleusercontent\.com/i.test(u);
  const want = (t.rows || []).filter(r => outside(S(r.photo)));
  if (!want.length) return 'nothing to do';
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(VENUE_PHOTO_BACKUP) || ss.insertSheet(VENUE_PHOTO_BACKUP), left = [];
  let n = 0;
  want.forEach(r => {
    const old = S(r.photo);
    bk.appendRow([new Date(), r._row, old]);
    if (S(bk.getRange(bk.getLastRow(), 3).getValue()) !== old) throw new Error('the backup did not read back - nothing changed');
    try {
      const res = UrlFetchApp.fetch(old, { muteHttpExceptions: true, followRedirects: true });
      const type = S(res.getHeaders()['Content-Type'] || res.getHeaders()['content-type']).split(';')[0];
      if (res.getResponseCode() !== 200 || !/^image\//i.test(type)) { left.push('row ' + r._row + ': ' + res.getResponseCode()); return; }
      const url = driveKeep_(propFolder_(PHOTO_FOLDER_PROP, PHOTO_FOLDER_NAME), 'data:' + type + ';base64,' + Utilities.base64Encode(res.getContent()), 'venue-' + r._row);
      if (url && setCell(t, r, 'photo', url)) n++;
    } catch (e) { left.push('row ' + r._row + ': ' + S(e && e.message || e)); }
  });
  clearCache();
  return n + ' venue photo(s) kept on Drive (the old addresses in ' + VENUE_PHOTO_BACKUP + ')' + (left.length ? '; not fetched: ' + left.join(' / ') : '');
}
/* ---------- THE ONE-OFF JOBS, RUN ONCE, BY THEMSELVES § */
/* THE 30 NOV LESSON THE TUTOR CANCELLED (owner, 30 Nov): a term already paid keeps its invoice, so the paid session lesson whose 30 Nov
   occurrence the remake dropped gets that date back in `dates` (the invoice counts it), in `exdate` (not taught, so no tutor pay is owed) with
   `cancelledBy` tutor, and the family's credit the owner stated as a fact on the lesson (`credit`: minutes, why, on). Owner's facts, not derived. */
const CANCEL_30NOV = { day: '2026-11-30', minutes: 160, why: 'tutor cancelled the 30 Nov lesson (wrong place): 2h, plus about 40 min of past lateness' };
function cancel30NovPick_(ls) {
  const at = lessonOccurPure_(Object.assign({}, ls, { exdate: [] }), CANCEL_30NOV.day).find(d => d.slice(0, 10) === CANCEL_30NOV.day);
  return S(ls.fromSession) && ls.paid && S(ls.paid.invoice) && S(ls.end) && at ? at : '';
}
function cancel30NovWrong_() {
  const bad = [];
  read(TAB.people).rows.forEach(r => lessonsOfRow_(r).forEach(ls => { const at = cancel30NovPick_(ls); if (!at) return;
    const ok = (ls.dates || []).indexOf(at) >= 0 && (ls.exdate || []).indexOf(at) >= 0 && (ls.cancelledBy || {})[at] === 'tutor'
      && N(ls.tutorPayPence) === N(ls.perLessonPence) * (ls.dates || []).length && (ls.credit || []).some(c => S(c.on) === CANCEL_30NOV.day && N(c.minutes) === CANCEL_30NOV.minutes);
    if (!ok) bad.push(S(ls.id)); }));
  return bad;
}
function cancel30NovRun_() {
  clearCache();
  if (!cancel30NovWrong_().length) return 'nothing to do';
  let n = 0;
  withWriteLock_(() => {
    clearCache();
    const t = read(TAB.people);
    t.rows.forEach(r => { const list = lessonsOfRow_(r); let changed = false;
      list.forEach(ls => { const at = cancel30NovPick_(ls); if (!at) return;
        ls.dates = (ls.dates || []).concat((ls.dates || []).indexOf(at) >= 0 ? [] : [at]).sort();
        ls.exdate = (ls.exdate || []).concat((ls.exdate || []).indexOf(at) >= 0 ? [] : [at]);
        ls.cancelledBy = Object.assign({}, ls.cancelledBy, { [at]: 'tutor' });
        /* the paid term's totals as invoiced: every booked date at the per-lesson price; the tutor's per-lesson pay likewise (pay counts taught dates only) */
        ls.totalPence = N(ls.perLessonPence) * ls.dates.length; ls.tutorPayPence = N(ls.perLessonPence) * ls.dates.length;
        if (!(ls.credit || []).some(c => S(c.on) === CANCEL_30NOV.day)) ls.credit = (ls.credit || []).concat([{ minutes: CANCEL_30NOV.minutes, why: CANCEL_30NOV.why, on: CANCEL_30NOV.day }]);
        changed = true; n++; });
      if (changed) { const why = lessonSave_(t, r, list); if (why) throw new Error(why); } });
  }, { block: true, wait: 30000 });
  clearCache();
  return n + ' lesson(s): 30 Nov back as a booked date, cancelled by the tutor, the credit recorded';
}

/* A NAME IN ONE PLACE (owner, 30 Nov: fixing one spelling took 17 cells): the rows that kept a copy of a person's name beside (or instead of)
   their id keep only the id; the name is worked out when read (personNameOf_). Family links' `child_typed` where the child is linked;
   receipts' old `person_name` (its person_id filled first when the name is exactly one person's); the events log's `actor` and `target`
   when they name exactly one person; session rows' `who` (their person_id says it) and `learners` as ids. A name nobody or two people
   have, and free text anybody typed (notes, messages, a booking's typed children), stay as they are. Backup first; proof after. */
const NAMES_BACKUP = 'backup_names_30nov';
function namesToIdsTodo_() {
  const todo = [], people = read(TAB.people).rows;
  const one = v => { const id = personIdOf_(v); return id && people.some(p => S(p.person_id) === id) ? id : ''; };
  read(TAB.family).rows.forEach(r => { if (S(r.child_id) && S(r.child_typed)) todo.push({ tab: TAB.family, r, field: 'child_typed', to: '' }); });
  read(TAB.receipts).rows.forEach(r => { if (!S(r.person_name)) return;
    const id = S(r.person_id) || one(r.person_name);
    if (!id) return;
    if (!S(r.person_id)) todo.push({ tab: TAB.receipts, r, field: 'person_id', to: id });
    todo.push({ tab: TAB.receipts, r, field: 'person_name', to: '' }); });
  read(TAB.events).rows.forEach(r => ['actor', 'target'].forEach(f => { const v = S(r[f]); if (!v) return;
    const id = one(v); if (id && id !== v) todo.push({ tab: TAB.events, r, field: f, to: id }); }));
  storeImg_(TAB.items, ['session']).rows.filter(r => S(r.kind) === 'session').forEach(r => {
    let d = {}; try { d = JSON.parse(S(r.data_1) || '{}'); } catch (e) { return; }
    const person = people.find(p => S(p.person_id) === S(d.person_id));
    if (!person) return;
    const ids = S(d.learners) ? sessLearners_(d, person).ids : [];
    const want = S(d.learners) ? ids.join(', ') : '';
    if (S(d.who) || S(d.learners) !== want) todo.push({ item: r, d, set: { who: '', learners: want } });
  });
  return todo;
}
function namesToIds30NovRun_() {
  clearCache();
  const todo = namesToIdsTodo_();
  if (!todo.length) return 'nothing to do';
  const ss = read(TAB.people).sheet.getParent(), bk = ss.getSheetByName(NAMES_BACKUP) || ss.insertSheet(NAMES_BACKUP);
  const rows = [['tab', 'id', 'field', 'was']].concat([].concat(...todo.map(x => x.item
    ? Object.keys(x.set).map(f => ['session', S(x.item.id), f, S(x.d[f])])
    : [[x.tab, S(x.r[Object.keys(x.r).find(k => /_id$/.test(k))] || x.r._row), x.field, S(x.r[x.field])]])));
  const n0 = bk.getLastRow(), at = n0 ? n0 + 1 : 1, put = n0 ? rows.slice(1) : rows;
  bk.getRange(at, 1, put.length, 4).setValues(put);
  const back = bk.getRange(at, 1, put.length, 4).getValues();
  if (!put.every((r, i) => r.every((c, j) => S(back[i][j]) === S(c)))) throw new Error('the backup did not read back - nothing changed');
  withWriteLock_(() => {
    const tabs = {};
    todo.forEach(x => {
      if (x.item) { Object.assign(x.d, x.set); const it = storeImg_(TAB.items, ['session']).sheet; it.getRange(x.item._row, 3).setValue(JSON.stringify(x.d)); return; }
      const t = tabs[x.tab] || (tabs[x.tab] = read(x.tab));
      setCell(t, x.r, x.field, x.to);
    });
  }, { block: true, wait: 30000 });
  POST_WROTE = true;
  clearCache();
  return todo.length + ' name copies replaced by ids or emptied (each old value in ' + NAMES_BACKUP + ')';
}
function proofNamesToIds_() { const n = namesToIdsTodo_().length; return n ? n + ' name copies left' : ''; }

/* THE LEFTOVER COPIES (owner, 30 Nov): a lesson with a place keeps no `venue` (the place's name is worked out when shown); an online place
   named "Online (<learner>)" becomes "Online" with that learner's id; a receipt line whose value is exactly one person's name holds their id
   (`ref: 'people'`); an events-log actor or target that is no one's (or more than one person's) is emptied and noted as unmatched in its
   message, never guessed. Backup first; proof after; the backup goes 30 days after it is proven (backupsExpire_) and a re-run does nothing. */
const REFS_BACKUP = 'backup_refs_30nov';
function refsTodo_() {
  const todo = [], people = read(TAB.people).rows, isId = v => people.some(p => key(p.person_id) === key(v));
  people.forEach(r => {
    let c = null; try { c = JSON.parse(S(r.lessons)); } catch (e) { c = null; }
    if (!c) return;
    const lessons = Array.isArray(c.lessons) ? c.lessons : [], places = Array.isArray(c.places) ? c.places : [];
    const mine = allLessons_().map(x => x.ls);
    const bad = lessons.some(ls => S(ls.placeId) && S(ls.venue))
      || places.some(p => /^online \(/i.test(S(p.name)) && !S(p.learnerId) && mine.some(ls => S(ls.placeId) === S(p.id)));
    if (bad) todo.push({ lessonsOf: r, was: S(r.lessons) });
  });
  read(TAB.receipts).rows.forEach(r => {
    let lines = []; try { lines = JSON.parse(S(r.lines) || '[]'); } catch (e) { return; }
    if (lines.some(l => l && l.ref !== 'people' && typeof l.v === 'string' && personIdOf_(l.v) && !isId(l.v))) todo.push({ receipt: r, was: S(r.lines) });
  });
  read(TAB.events).rows.forEach(r => ['actor', 'target'].forEach(f => { if (S(r[f]) && !isId(r[f])) todo.push({ event: r, field: f, was: S(r[f]) }); }));
  return todo;
}
function refs30NovRun_() {
  clearCache();
  const todo = refsTodo_();
  if (!todo.length) return 'nothing to do';
  const ss = read(TAB.people).sheet.getParent(), bk = ss.getSheetByName(REFS_BACKUP) || ss.insertSheet(REFS_BACKUP);
  const rows = todo.map(x => x.lessonsOf ? ['lessons', S(x.lessonsOf.person_id), 'lessons', x.was] : x.receipt ? ['receipts', S(x.receipt.receipt_id), 'lines', x.was]
    : ['events', S(x.event.event_id), x.field, x.was]);
  const n0 = bk.getLastRow(), at = n0 ? n0 + 1 : 1, put = n0 ? rows : [['tab', 'id', 'field', 'was']].concat(rows);
  bk.getRange(at, 1, put.length, 4).setValues(put);
  const back = bk.getRange(at, 1, put.length, 4).getValues();
  if (!put.every((r, i) => r.every((c, j) => S(back[i][j]) === S(c)))) throw new Error('the backup did not read back - nothing changed');
  const lessonOf = {}; allLessons_().forEach(x => { if (S(x.ls.placeId)) lessonOf[S(x.ls.placeId)] = x.ls; });
  withWriteLock_(() => {
    clearCache();
    const tp = read(TAB.people), tr = read(TAB.receipts), te = read(TAB.events);
    todo.forEach(x => {
      if (x.lessonsOf) {
        const row = tp.rows.find(r => S(r.person_id) === S(x.lessonsOf.person_id)); let c = null; try { c = JSON.parse(S(row.lessons)); } catch (e) { return; }
        const lessons = (c.lessons || []).map(ls => (S(ls.placeId) && S(ls.venue) ? Object.assign({}, ls, { venue: '' }) : ls));
        const places = (c.places || []).map(p => { const ls = lessonOf[S(p.id)];
          return /^online \(/i.test(S(p.name)) && !S(p.learnerId) && ls ? Object.assign({}, p, { name: 'Online', learnerId: S(ls.learnerId) }) : p; });
        const why = lessonSave_(tp, row, lessons, places); if (why) throw new Error(why);
      } else if (x.receipt) {
        const lines = JSON.parse(x.was).map(l => (l && l.ref !== 'people' && typeof l.v === 'string' && personIdOf_(l.v) ? Object.assign({}, l, { v: personIdOf_(l.v), ref: 'people' }) : l));
        setCell(tr, tr.rows.find(r => S(r.receipt_id) === S(x.receipt.receipt_id)), 'lines', JSON.stringify(lines));
      } else {
        const r = te.rows.find(y => S(y.event_id) === S(x.event.event_id));
        setCells(te, r, { [x.field]: '', message: '[unmatched ' + x.field + ': ' + x.was + '] ' + S(r.message) });
        r.message = '[unmatched ' + x.field + ': ' + x.was + '] ' + S(r.message);
      }
    });
  }, { block: true, wait: 30000 });
  POST_WROTE = true;
  clearCache();
  return todo.length + ' copies made references (each old value in ' + REFS_BACKUP + ')';
}

/* THE OWNER'S WEEK (owner, 30 Nov): subjects he stated for lessons already in the Ledger, by learner id (never a name), written only where
   the lesson has none; no price is touched. Tuesday's lessons for the first learner: Maths, KS2; for the second: Maths, English and Science. */
const WEEK_SUBJECTS_1DEC = [
  { learnerId: 'P1792050400971', day: 'TU', subject: 'Maths', level: 'KS2' },
  { learnerId: 'P1794231118602', day: 'TU', subject: 'Maths, English, Science', level: '' },
];
function weekSubjectsWrong_() {
  const bad = [];
  allLessons_().forEach(x => WEEK_SUBJECTS_1DEC.forEach(w => {
    if (S(x.ls.learnerId) !== w.learnerId || (/BYDAY=([A-Z,]+)/.exec(S(x.ls.rrule)) || ['', ''])[1].split(',').indexOf(w.day) === -1) return;
    if (S(x.ls.subject) !== w.subject || (w.level && S(x.ls.level) !== w.level)) bad.push(S(x.ls.id));
  }));
  return bad;
}
function weekSubjects1DecRun_() {
  clearCache();
  const bad = weekSubjectsWrong_();
  if (!bad.length) return 'nothing to do';
  withWriteLock_(() => {
    clearCache();
    const t = read(TAB.people);
    t.rows.forEach(r => { const list = lessonsOfRow_(r); let changed = false;
      list.forEach(ls => { if (bad.indexOf(S(ls.id)) === -1) return;
        const w = WEEK_SUBJECTS_1DEC.find(y => y.learnerId === S(ls.learnerId));
        if (!S(ls.subject) || S(ls.subject) !== w.subject) { ls.subject = w.subject; changed = true; }
        if (w.level && S(ls.level) !== w.level) { ls.level = w.level; changed = true; } });
      if (changed) { const why = lessonSave_(t, r, list); if (why) throw new Error(why); } });
  }, { block: true, wait: 30000 });
  clearCache();
  return bad.length + ' lesson(s) given the subjects the owner stated';
}

/* A WEDNESDAY LESSON (owner, 30 Nov): weekly on Wednesdays at 18:30 from 2 Dec, 60 minutes, @family, paid by P006; who comes varies
   each week (`varies`: P012 and P013 both possible, who came recorded per session, lessonSessionPure_), priced by the same rules. No place yet
   (the owner is confirming the street); it is added to the Ledger after. */
const WED_LESSON = { id: 'L-P012-WE', learnerId: 'P012', learnerIds: ['P013'], payerId: 'P006', start: '2026-12-02T18:30', rrule: 'FREQ=WEEKLY;BYDAY=WE', minutes: 60 };
function wedLessonWrong_() {
  const x = allLessons_().find(y => S(y.ls.id) === WED_LESSON.id);
  if (!x) return 'no lesson ' + WED_LESSON.id;
  const ls = x.ls;
  return S(ls.learnerId) === WED_LESSON.learnerId && (ls.learners || []).join() === 'P012,P013' && ls.varies === true && S(ls.rrule) === WED_LESSON.rrule
    && S(ls.start) === WED_LESSON.start && N(ls.minutes) === WED_LESSON.minutes && S(ls.payerId) === WED_LESSON.payerId && lessonOursPure_(ls)
    && (ls.seatPence || []).length === 2 ? '' : 'lesson ' + WED_LESSON.id + ' not as stated';
}
function wedLesson2DecRun_() {
  clearCache();
  if (!wedLessonWrong_()) return 'nothing to do';
  const owner = read(TAB.people).rows.find(r => isOwner_(r));
  if (!owner) throw new Error('no owner found');
  const me = findPerson('', S(owner.person_id));
  const it = { id: WED_LESSON.id, start: WED_LESSON.start, rrule: WED_LESSON.rrule, rdate: [], varies: true };
  const body = { learnerId: WED_LESSON.learnerId, learnerIds: WED_LESSON.learnerIds, payerId: WED_LESSON.payerId, tutorId: S(me.person_id), minutes: WED_LESSON.minutes,
    end: '', through: LESSON_US, placeId: '', room: '', subject: '', level: '', varies: true };
  clearCache();
  const got = lessonShape_(me, body, it, { standing: true });
  if (got.error) throw new Error(got.error);
  const saved = lessonKeep_(got);
  if (!saved || !saved.id) throw new Error('not saved');
  clearCache();
  return 'the Wednesday lesson made (60 minutes, P012 and P013 varying, @family)';
}

/* THE SUNDAY PARENT EMAIL SENT (owner, 30 Nov: his go-ahead): `weekly_digest` send, at the hour on the config tab (weekly_digest_hour, the
   owner's 18:00, London: his time zone, DIGEST_TZ), booked by installWeeklyDigest_. Each child's lesson comments go beside their practice. */
const DIGEST_SEND_1DEC = { mode: 'send', hour: '18' };
function digestSendWrong_() {
  clearCache();
  const cfg = config(), bad = [];
  if (digestMode_(cfg) !== DIGEST_SEND_1DEC.mode) bad.push('weekly_digest is ' + digestMode_(cfg));
  if (digestHour_(cfg) !== +DIGEST_SEND_1DEC.hour) bad.push('weekly_digest_hour is ' + digestHour_(cfg));
  if (!digestScheduled_(DIGEST_RUN)) bad.push('no Sunday run booked');
  else if (digestBookedHour_(cfg) !== +DIGEST_SEND_1DEC.hour) bad.push('booked at ' + digestBookedHour_(cfg));
  return bad.join('; ');
}
function digestSend1DecRun_() {
  if (!digestSendWrong_()) return 'nothing to do';
  withWriteLock_(() => {
    clearCache();
    const t = read(TAB.config);
    if (!t.sheet) throw new Error('no config tab');
    [['weekly_digest', DIGEST_SEND_1DEC.mode], ['weekly_digest_hour', DIGEST_SEND_1DEC.hour]].forEach(([k, v]) => {
      const row = t.rows.find(x => norm(x.key) === k);
      if (row) setCell(t, row, 'value', v); else addRow(t, { key: k, value: v, what_it_does: '' }); });
  }, { block: true, wait: 30000 });
  clearCache();
  installWeeklyDigest_();
  return 'the Sunday parent email set to send at ' + DIGEST_SEND_1DEC.hour + ':00 London';
}

/* SATURDAY'S LESSON (owner, 30 Nov): the owner's personal client P011, weekly on Saturdays at 09:00 from 5 Dec, GCSE, paid by his
   parent P004; `through` Personal, so it makes no business invoice (lessonOursPure_) and shows on the owner's Docket. No past lesson of his
   is in the Ledger, so its length is the owner's usual personal lesson (120 minutes, as his other weekly family lessons) and it has no place yet. */
const SAT_LESSON = { id: 'L-P011-SA', learnerId: 'P011', payerId: 'P004', start: '2026-12-05T09:00', rrule: 'FREQ=WEEKLY;BYDAY=SA', minutes: 120, level: 'GCSE', through: 'Personal' };
function satLessonWrong_() {
  const x = allLessons_().find(y => S(y.ls.id) === SAT_LESSON.id);
  if (!x) return 'no lesson ' + SAT_LESSON.id;
  const ls = x.ls;
  return S(ls.learnerId) === SAT_LESSON.learnerId && S(ls.rrule) === SAT_LESSON.rrule && S(ls.start) === SAT_LESSON.start
    && N(ls.minutes) === SAT_LESSON.minutes && !lessonOursPure_(ls) ? '' : 'lesson ' + SAT_LESSON.id + ' not as stated';
}
function satLesson5DecRun_() {
  clearCache();
  if (!satLessonWrong_()) return 'nothing to do';
  const owner = read(TAB.people).rows.find(r => isOwner_(r));
  if (!owner) throw new Error('no owner found');
  const me = findPerson('', S(owner.person_id));
  const it = { id: SAT_LESSON.id, start: SAT_LESSON.start, rrule: SAT_LESSON.rrule, rdate: [] };
  const body = { learnerId: SAT_LESSON.learnerId, learnerIds: [], payerId: SAT_LESSON.payerId, tutorId: S(me.person_id), minutes: SAT_LESSON.minutes,
    end: '', through: SAT_LESSON.through, placeId: '', room: '', subject: '', level: SAT_LESSON.level };
  clearCache();
  const got = lessonShape_(me, body, it, { standing: true });
  if (got.error) throw new Error(got.error);
  const saved = lessonKeep_(got);
  if (!saved || !saved.id) throw new Error('not saved');
  clearCache();
  return 'the Saturday lesson made (' + SAT_LESSON.minutes + ' minutes, Personal)';
}

/* EACH ONE-OFF JOB'S PROOF (owner, 30 Nov): what its result must look like, read from the Ledger after it runs; '' when it holds, else
   what is wrong. The runner (setup.gs autoMigrate_) marks a job done only when its proof holds. */
function proofSessionLessons_() { const b = sessionWrong_(); return Object.keys(b).map(k => k + ': ' + b[k]).join('; '); }
/* EACH SESSION ROW'S LESSON AS IT MUST BE: on its learner's record, the weekdays its `days` names, the learners it names (a parent paying for
   named children is not a learner), and an online one's Meet link from its notes. { sid: what is wrong }. */
function sessionWrong_() {
  const img = storeImg_(TAB.items, ['session']), people = read(TAB.people).rows, bad = {};
  img.rows.filter(r => S(r.kind) === 'session').forEach(r => {
    let d = {}; try { d = JSON.parse(S(r.data_1) || '{}'); } catch (e) { d = {}; }
    const sid = S(d.session_id) || S(r.id), want = sessDays_(d.days).join(',');
    if (!sid || !want) return;
    const person = people.find(p => S(p.person_id) === S(d.person_id));
    if (!person) { bad[sid] = 'no person ' + S(d.person_id); return; }
    const who = sessLearners_(d, person);
    const holder = people.find(p => S(p.person_id) === who.ids[0]);
    const ls = holder && lessonsOfRow_(holder).find(x => S(x.fromSession) === sid);
    if (!ls) { bad[sid] = 'no lesson on its learner'; return; }
    const by = (/BYDAY=([A-Z,]+)/.exec(S(ls.rrule)) || ['', ''])[1], sort = v => v.slice().sort().join(',');
    if (sort(by.split(',')) !== sort(want.split(','))) bad[sid] = 'days ' + by + ', its row says ' + want;
    else if (sort((ls.learners || []).map(S)) !== sort(who.ids)) bad[sid] = 'learners ' + (ls.learners || []).join(',') + ', its row says ' + who.ids.join(',');
    else if (/online/i.test(S(d.place)) && sessMeet_(d.notes) && !S(ls.meet)) bad[sid] = 'no Meet link (its notes have one)';
  });
  return bad;
}
function proofNoAvailability_() {
  const t = read(TAB.people);
  if (t.headers.indexOf('availability') !== -1) return 'the people headers still name availability';
  const n = t.rows.filter(r => Object.prototype.hasOwnProperty.call(r, 'availability')).length;
  return n ? n + ' person record(s) still have availability' : '';
}
function proofPlaceLead_() {
  const n = read(TAB.people).rows.filter(r => /"lead"\s*:/.test(S(r.lessons)) || /"lead"\s*:/.test(S(r.todo))).length;
  return n ? n + ' person record(s) still hold a typed lead' : '';
}
function proofVenuePhotos_() {
  const outside = u => /^https?:\/\//i.test(u) && !/(?:drive|docs)\.google\.com|googleusercontent\.com/i.test(u);
  const n = (read(TAB.venues).rows || []).filter(r => outside(S(r.photo))).length;
  return n ? n + ' venue photo(s) still point at an outside site' : '';
}
/* every PIN hashed, but a number cell of four or more digits, which hashes at its owner's sign-in (hashPins_) */
function proofPinsHashed_() {
  const n = read(TAB.people).rows.filter(r => S(r.pin) && !authPinHashed_(r.pin) && !(typeof r.pin === 'number' && String(r.pin).length >= 4)).length;
  return n ? n + ' PIN(s) still plain' : '';
}
/* A LESSON IS ITS BOOKING, NEVER A TYPED COPY (owner, 30 Nov: "an automated week"): a timed Docket event every one of whose occurrences in the
   next two weeks, from now, is the start of a lesson the owner teaches (same moment; 1 Dec: past ones today count for nothing) is that lesson typed by hand, so it goes; and a note's "was: …" paragraphs
   (old wordings kept as copies) go. Nothing else touched. Backup tab first (the old cell), read back; the size cap; the cell read back; none to
   change is "nothing to do", so a re-run is a no-op. Pure part: docketCopiesPure_. */
const DK_COPIES_BACKUP = 'backup_docket_copies_30nov';
function docketCopiesPure_(items, lessonStarts, now) {
  const at = {}, until = lsIso_(lsMin_(S(now).slice(0, 10) + 'T00:00') + 14 * 1440).slice(0, 10), gone = [];
  (lessonStarts || []).forEach(d => { at[S(d).slice(0, 16)] = true; });
  const kept = (items || []).filter(it => {
    if (!it || !S(it.start) || !/T\d\d:\d\d/.test(S(it.start))) return true;
    const occ = lessonOccurPure_(it, until).filter(o => S(o).slice(0, 16) > now);
    if (occ.length && occ.every(o => at[S(o).slice(0, 16)])) { gone.push(S(it.title)); return false; }
    return true; });
  let notes = 0;
  kept.forEach(it => { if (!it || !S(it.note)) return;
    const n = S(it.note).split(/\n\s*\n/).filter(p => !/^\s*was:/i.test(p)).join('\n\n').trim();
    if (n !== S(it.note)) { notes++; if (n) it.note = n; else delete it.note; } });
  return { items: kept, gone, notes };
}
function docketCopiesPlan_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  let got = null; try { got = JSON.parse(S(me.todo)); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists)) return { t, me, cell: null };
  const id = S(me.person_id), starts = [].concat(...allLessons_().filter(x => S(x.ls.tutorId) === id).map(x => {
    const off = [].concat(x.ls.exdate || [], x.ls.cancelled || []); return (x.ls.dates || []).filter(d => off.indexOf(d) < 0); }));
  const now = lsIso_(Math.floor(Date.now() / 6e4)).slice(0, 16);
  let gone = [], notes = 0;
  got.lists.forEach(L => { if (!L || !Array.isArray(L.items)) return; const p = docketCopiesPure_(L.items, starts, now); L.items = p.items; gone = gone.concat(p.gone); notes += p.notes; });
  return { t, me, cell: gone.length || notes ? JSON.stringify(got) : null, gone, notes };
}
function proofDocketCopies_() { const p = docketCopiesPlan_(); return p.cell ? p.gone.length + ' typed lesson copy(ies), ' + p.notes + ' note(s) with old wordings' : ''; }
function docketCopies30NovRun_() {
  const p = docketCopiesPlan_(), was = S(p.me.todo);
  if (!p.cell) return 'nothing to do';
  const cell = todoTidy_(p.cell), said = 'removed ' + p.gone.length + ' typed lesson copy(ies) (' + p.gone.join(', ') + ') and old wordings from ' + p.notes + ' note(s)';
  const ss = p.t.sheet.getParent(), bk = ss.getSheetByName(DK_COPIES_BACKUP) || ss.insertSheet(DK_COPIES_BACKUP);
  bk.appendRow([new Date(), was, said]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be over ' + DOCKET_CELL_MAX + ' characters - nothing was saved');
  if (!setCell(p.t, p.me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return said + ' (the old cell in ' + DK_COPIES_BACKUP + ')';
}
/* READING PLANS ARE THE PERSON'S OWN (owner, 30 Nov: "they are my own facts, not code; other people would have different plans, or none"):
   a plan is { id, name, loop, parts: [[file under data/, first chapter, last chapter]], cuts? } in that person's own `todo` cell (`plans`),
   read only by them. Unit: the chapter; pace: one chapter a reading, or `cuts` (the chapter index each reading starts at). The site's old
   generated tracks file (fetched at its last commit, so it is never in the repo again) becomes the owner's plans. Backup tab first, read back;
   the size cap; the cell read back; plans already there is "nothing to do". */
const PLANS_FROM = 'https://raw.githubusercontent.com/halexdias31-pixel/family/3834cf853be5bc76266136c63fb59f8f3b1d6f91/data/tracks.json';
const PLANS_BACKUP = 'backup_reading_plans_30nov';
function plansFromTracksPure_(T) {
  return ((T && T.tracks) || []).map(tr => { const parts = [], cuts = []; let n = 0;
    (tr.passages || []).forEach(p => { cuts.push(n); (p.parts || []).forEach(([f, c]) => { n++; const l = parts[parts.length - 1];
      if (l && l[0] === f && l[2] === c - 1) l[2] = c; else parts.push([f, c, c]); }); });
    const o = { id: S(tr.id), name: S(tr.name), loop: !!tr.loop, parts };
    if (!cuts.every((x, i) => x === i)) o.cuts = cuts;
    return o; });
}
function proofReadingPlans_() {
  const me = read(TAB.people).rows.find(r => isOwner_(r));
  let got = null; try { got = JSON.parse(S(me && me.todo)); } catch (e) { got = null; }
  const have = got && Array.isArray(got.plans) ? got.plans.map(p => S(p && p.id)) : [];
  const want = [].concat(...((got && got.lists) || []).map(L => (L && L.items) || [])).map(it => (it && it.tracks) || [])
    .reduce((a, b) => a.concat(b), []).map(t => S(t).split('=')[1]).filter(Boolean);
  const miss = want.filter(id => have.indexOf(id) < 0);
  return miss.length ? miss.length + ' reading track(s) with no plan of their own' : '';
}
function readingPlans30NovRun_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo);
  let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists)) return 'nothing to do';
  if (Array.isArray(got.plans) && got.plans.length) return 'nothing to do';
  const res = UrlFetchApp.fetch(PLANS_FROM, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('the old tracks file did not load (' + res.getResponseCode() + ') - nothing changed');
  const plans = plansFromTracksPure_(JSON.parse(res.getContentText()));
  if (!plans.length || plans.some(p => !p.id || !p.parts.length)) throw new Error('the old tracks file held no plans - nothing changed');
  got.plans = plans;
  const cell = JSON.stringify(got), said = plans.length + ' reading plan(s) on the owner\'s own record: ' + plans.map(p => p.name).join(', ');
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(PLANS_BACKUP) || ss.insertSheet(PLANS_BACKUP);
  bk.appendRow([new Date(), was, said]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be over ' + DOCKET_CELL_MAX + ' characters - nothing was saved');
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return said + ' (the old cell in ' + PLANS_BACKUP + ')';
}
/* ONE RULE PER ROTATING LIST (owner, 30 Nov: "repeating things come from one rule, not copies"): the Docket's lines that each rotate one
   group of a list (Protein, Carbs, …; Push, Pull, …) become one line per list, `of: "*"` (js/shared.js dkRotAll_), at the first one's place:
   titled by its list's key, its minutes the sum, its `before` the union, its group, place and repeat the first's, its `picks` all of theirs, its
   tick kept when every one shared it. The old `slot` field (a Fats line filed under Fruit) goes from every item. Backup tab first, read back;
   the size cap; the cell read back; none left is "nothing to do". Pure part: docketOneRulePure_. */
const DK_RULE_BACKUP = 'backup_docket_one_rule_30nov';
function docketOneRulePure_(items) {
  const out = [], at = {}, cap = k => k.charAt(0).toUpperCase() + k.slice(1);
  let n = 0;
  (items || []).forEach(it => {
    if (it && 'slot' in it) { it = Object.assign({}, it); delete it.slot; n++; }
    if (!it || !S(it.rotate) || !S(it.of) || S(it.of).trim() === '*') { out.push(it); return; }
    const k = S(it.rotate);
    if (!(k in at)) { at[k] = out.length; out.push({ title: cap(k), repeat: it.repeat, of: '*', rotate: k, minutes: 0, before: [], picks: [], _done: [] });
      ['group', 'place', 'from', 'until'].forEach(f => { if (S(it[f])) out[at[k]][f] = it[f]; }); }
    const o = out[at[k]];
    o.minutes += +it.minutes || 0; n++;
    (it.before || []).forEach(b => { if (o.before.indexOf(b) < 0) o.before.push(b); });
    (it.picks || []).forEach(p => { if (o.picks.indexOf(p) < 0) o.picks.push(p); });
    o._done.push(S(it.doneOn));
  });
  out.forEach(o => { if (!o || !o._done) return; const d = o._done; delete o._done;
    if (d.length && d.every(x => x && x === d[0])) o.doneOn = d[0];
    if (!o.before.length) delete o.before; if (!o.minutes) delete o.minutes; if (!o.picks.length) delete o.picks; });
  return { items: out, changed: n };
}
function docketOneRule30NovRun_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo);
  let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists)) return 'nothing to do';
  let n = 0;
  got.lists.forEach(L => { if (!L || !Array.isArray(L.items)) return; const p = docketOneRulePure_(L.items); L.items = p.items; n += p.changed; });
  if (!n) return 'nothing to do';
  const cell = todoTidy_(JSON.stringify(got)), said = n + ' Docket line(s) made one rule per rotating list, the old slot field gone';
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(DK_RULE_BACKUP) || ss.insertSheet(DK_RULE_BACKUP);
  bk.appendRow([new Date(), was, said]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be over ' + DOCKET_CELL_MAX + ' characters - nothing was saved');
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return said + ' (the old cell in ' + DK_RULE_BACKUP + ')';
}
function proofDocketOneRule_() {
  const me = read(TAB.people).rows.find(r => isOwner_(r));
  let got = null; try { got = JSON.parse(S(me && me.todo)); } catch (e) { got = null; }
  const items = [].concat(...((got && got.lists) || []).map(L => (L && L.items) || []));
  const n = items.filter(it => it && ('slot' in it || (S(it.rotate) && S(it.of).trim() !== '*'))).length;
  return n ? n + ' Docket line(s) still a copy per group or with a slot' : '';
}
/* HIS DAY'S DIVISIONS (owner, 30 Nov: "06:00, 12:00 and 18:00", a fact he gave): written once into his own todo cell as `cycle`, which the
   Docket reads (js/shared.js dkCycleSet_); the code holds none. Backup tab first, read back; the cell read back; already there is "nothing to do". */
const DK_CYCLE_BACKUP = 'backup_docket_cycle_1dec', DK_CYCLE_GIVEN = ['06:00', '12:00', '18:00'];
function proofDocketCycle_() { const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  return g && Array.isArray(g.lists) && !(Array.isArray(g.cycle) && g.cycle.length) ? 'the owner\'s day divisions are not on his record' : ''; }
function docketCycle1DecRun_() {
  const t = read(TAB.people), me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo); let got = null; try { got = JSON.parse(was); } catch (e) { got = null; }
  if (!got || !Array.isArray(got.lists) || (Array.isArray(got.cycle) && got.cycle.length)) return 'nothing to do';
  got.cycle = DK_CYCLE_GIVEN.slice();
  const cell = JSON.stringify(got), ss = t.sheet.getParent(), bk = ss.getSheetByName(DK_CYCLE_BACKUP) || ss.insertSheet(DK_CYCLE_BACKUP);
  bk.appendRow([new Date(), was, 'cycle ' + DK_CYCLE_GIVEN.join(', ')]);
  if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
  if (cell.length > DOCKET_CELL_MAX) throw new Error('the docket would be over the size cap - nothing was saved');
  if (!setCell(t, me, 'todo', cell)) throw new Error('the people tab has no todo column - nothing was saved');
  clearCache();
  const back = read(TAB.people).rows.find(r => isOwner_(r));
  if (!back || S(back.todo) !== cell) throw new Error('the docket did not read back');
  return 'his day divisions ' + DK_CYCLE_GIVEN.join(', ') + ' on his own record (the old cell in ' + DK_CYCLE_BACKUP + ')';
}

const MIGRATIONS = [
  /* Every job before 29 Nov ran and was cut (owner, 29 Nov): pins-four, nightly-jobs, nightly-jobs-with-geocode, english-lang-to-english-language, english-language-merge-duplicates, exam-board-one-spelling, venue-coordinates, place-the-venues, price-the-wearables, sunday-email, handles-to-template, handles-initial-year, handles-first-last-year, handles-follow-first-name, reports-to-notes, library-to-ledger, jobs-slot-codes, notes-reopen-2026-10-28, dead-kinds-22nov, assign-noai-22nov, docket-onelist-25nov, docket-onelist-28nov, docket-plan-27nov, assignments-docket-27nov, archive-28nov, docket-slot-28nov, docket-tracks-28nov, docket-before-28nov, docket-before-2-28nov, docket-food-28nov, bookings-lessons-27nov. The Ledger keeps their ids. */
  /* HIS DAY'S DIVISIONS ARE HIS FACT (owner, 30 Nov): 06:00, 12:00, 18:00 onto his own record, out of the code (backup tab first; a re-run a no-op). */
  { id: 'docket-cycle-1dec',
    proof: () => proofDocketCycle_(),
    backups: [DK_CYCLE_BACKUP],
    retry: true,
    what: "the owner's day divisions (06:00, 12:00, 18:00) kept on his own record, read by the Docket (backup tab first)",
    run: () => docketCycle1DecRun_() },
  /* ONE RULE PER ROTATING LIST (owner, 30 Nov): the food lines and the exercise lines each one line (backup tab first; a re-run a no-op). */
  { id: 'docket-one-rule-30nov',
    proof: () => proofDocketOneRule_(),
    backups: [DK_RULE_BACKUP],
    retry: true,
    what: "the Docket's food lines and exercise lines each made one rotating line, and the old slot field removed (backup tab first)",
    run: () => docketOneRule30NovRun_() },
  /* READING PLANS ARE HIS OWN (owner, 30 Nov): the old generated tracks become plans on his own record (backup tab first; a re-run a no-op). */
  { id: 'reading-plans-30nov',
    proof: () => proofReadingPlans_(),
    backups: [PLANS_BACKUP],
    retry: true,
    what: "the owner's reading plans moved out of the site's code onto his own private record (backup tab first)",
    run: () => readingPlans30NovRun_() },
  /* A LESSON IS ITS BOOKING (owner, 30 Nov): the Docket's typed copies of lessons, and notes' old "was:" wordings, gone (backup tab first; a re-run a no-op). */
  { id: 'docket-copies-1dec',
    proof: () => proofDocketCopies_(),
    backups: [DK_COPIES_BACKUP],
    retry: true,
    what: "the Docket's hand-typed copies of lessons the owner teaches (the lesson is the one record) and its notes' old 'was:' wordings removed (backup tab first)",
    run: () => docketCopies30NovRun_() },
  /* GETTING THERE IS WORKED OUT (owner, 29 Nov): every typed `lead` gone from places and Docket items (backup tab first; a re-run a no-op). */
  { id: 'place-lead-29nov',
    proof: () => proofPlaceLead_(),
    backups: [PLACE_LEAD_BACKUP],
    retry: true,
    what: "every place's and Docket item's typed minutes to get there (lead) removed: it is worked out from the addresses now (backup tab first)",
    run: () => placeLead29NovRun_() },
  /* THE REGULAR CLIENTS (owner, 29 Nov): every `session` row an official lesson by the site's own path, nobody told (backup tab first; a re-run a no-op). */
  { id: 'lessons-from-sessions-29nov',
    proof: () => proofSessionLessons_(),
    backups: [SESS_LESSONS_BACKUP],
    retry: true,
    what: "every session row (the owner's regular clients) as an official lesson: its learner, the parent paying, the owner teaching, weekly on its days from 30 Nov, its own place, through and paid tick; no notifications; the rows stay (backup tab first)",
    run: () => sessionsToLessons29NovRun_() },
  /* VENUE PHOTOS KEPT ON DRIVE, NOT HOT-LINKED (owner, 30 Nov; backup tab first; a re-run a no-op). */
  { id: 'venue-photos-in-30nov',
    proof: () => proofVenuePhotos_(),
    backups: [VENUE_PHOTO_BACKUP],
    retry: true,
    what: "every venue photo that pointed at an outside site fetched once and kept on Drive (backup tab first)",
    run: () => venuePhotosIn30NovRun_() },
  /* PINS STORED HASHED (Y9, owner 30 Nov): every plain PIN cell its salted hash (backup in script properties first; a re-run a no-op). */
  { id: 'pins-hashed-30nov',
    proof: () => proofPinsHashed_(),
    retry: true,
    what: "every sign-in PIN on the people tab stored as a salted hash, never digits (the plain cells backed up in script properties first; `?run=forgetPinBackup` drops them)",
    run: () => { const o = hashPins_(); if (o.error) throw new Error(o.error); return o; } },
  /* NO AVAILABILITY GRID (owner, 30 Nov): a tutor's free time is the gaps in their Docket (booking.gs tutorAvail_); the people tab's typed
     `availability` column kept whole in a backup tab, then removed (a re-run a no-op). Venues' and rooms' opening hours are theirs and stay. */
  /* "Mon-Fri" READ AS MONDAY AND FRIDAY: the session lessons with the wrong days made again (sessDays_). */
  { id: 'session-lessons-fix-30nov',
    proof: () => proofSessionLessons_(),
    retry: true,
    backups: [],
    what: "the regular clients' lessons not as their session rows say (a day range read as its ends, a paying parent listed as a learner, an online Meet link missed) made again",
    run: () => sessionDaysFix30NovRun_() },
  { id: 'digest-send-1dec',
    retry: true,
    proof: () => digestSendWrong_(),
    what: "the Sunday parent email sent for real at 18:00 London (weekly_digest send, weekly_digest_hour 18), with each child's lesson comments beside their practice, to that child's parents only",
    run: () => digestSend1DecRun_() },
  { id: 'wed-lesson-2dec',
    retry: true,
    proof: () => wedLessonWrong_(),
    what: "a tutor's Wednesday 18:30 lesson from 2 Dec, 60 minutes, one or both of two children each week (who came recorded per session), priced by the usual rules; no place yet",
    run: () => wedLesson2DecRun_() },
  { id: 'sat-lesson-5dec',
    retry: true,
    proof: () => satLessonWrong_(),
    what: "the owner's personal Saturday 09:00 lesson (GCSE) from 5 Dec, no business invoice",
    run: () => satLesson5DecRun_() },
  { id: 'week-subjects-1dec',
    retry: true,
    proof: () => weekSubjectsWrong_().join(', '),
    what: "Tuesday's lessons given the subjects the owner stated (Maths KS2; Maths, English and Science); no price touched",
    run: () => weekSubjects1DecRun_() },
  { id: 'refs-30nov',
    retry: true,
    backups: [REFS_BACKUP],
    proof: () => { const n = refsTodo_().length; return n ? n + ' copies left' : ''; },
    what: "a lesson's venue and an online place's name worked out from the place and the learner, receipt lines naming a person by id, unmatched event names noted, never guessed (backup first)",
    run: () => refs30NovRun_() },
  { id: 'names-to-ids-30nov',
    retry: true,
    backups: [NAMES_BACKUP],
    proof: () => proofNamesToIds_(),
    what: "a person's name kept only on their own record: links, receipts, the events log and session rows keep the id, the name worked out when read (backup first)",
    run: () => namesToIds30NovRun_() },
  { id: 'lesson-cancel-30nov',
    retry: true,
    proof: () => cancel30NovWrong_().join(', '),
    what: "the paid term's 30 Nov lesson the tutor cancelled: back as a booked date (the paid invoice unchanged), not taught (no tutor pay), and the family's 2h40 credit recorded on the lesson",
    run: () => cancel30NovRun_() },
  /* `people-availability-30nov` ran and did nothing on the items-backed people tab (its id spent); this is the job done right. */
  { id: 'people-availability-fix-30nov',
    proof: () => proofNoAvailability_(),
    backups: ['backup_people_availability_30nov'],
    retry: true,
    what: "the people tab's typed availability column removed: free time is the gaps in each Docket (the column kept whole in backup_people_availability_30nov first)",
    run: () => peopleAvail30NovRun_() },
  /* SONGS (owner, 30 Nov): his first song, the seed he named; added only when the songs tab has no row of that track (a re-run a no-op). */
  { id: 'songs-seed-30nov',
    retry: true,
    what: "the owner's first song: Closer, The Chainsmokers (featuring Halsey is derived from iTunes), on his list white girl party songs",
    run: () => songsSeed30NovRun_() },
  /* THE TYPED OPTION ROWS GO (owner, 30 Nov): subjects, exam boards, boroughs, days and start times are derived (core.gs OPTION_DERIVED_);
     their typed rows kept whole in a backup tab first, read back, then deleted (a re-run a no-op). */
  { id: 'options-derived-30nov',
    retry: true,
    what: "the options tab's typed subject, exam board, borough, weekday and start time rows removed: each list comes from its source now (kept in backup_options_30nov first)",
    run: () => optionsDerived30NovRun_() },
  /* THE TUTOR PROFILE FROM FIRST PRINCIPLES (owner, 30 Nov): the typed headline, three adjectives and years of experience no booking decision
     uses (experience is derived); each non-empty cell kept in a backup tab and read back first, then cleared (a re-run a no-op). */
  { id: 'profile-fields-30nov',
    proof: () => { const n = profileDropTodo_().length; return n ? n + ' person(s) still have a dropped profile field' : ''; },
    backups: ['backup_people_profile_30nov'],
    retry: true,
    what: "every tutor's typed headline, three adjectives and years of experience removed: the profile shows only what a family books by, and experience comes from their first lesson or teaching certificate (backup tab first)",
    run: () => profileDrop30NovRun_() },
];

/* THE PROFILE FIELDS NO BOOKING DECISION USES, and the people who still have one. */
const PROFILE_DROPPED = ['headline', 'adjective_1', 'adjective_2', 'adjective_3', 'years_experience'];
const PROFILE_DROP_BACKUP = 'backup_people_profile_30nov';
const profileDropTodo_ = () => read(TAB.people).rows.filter(r => PROFILE_DROPPED.some(f => r[f] !== undefined && S(r[f]) !== ''));
/* BACKED UP (person_id, field, value) AND READ BACK, THEN DROPPED FROM EACH PERSON'S STORED DATA, as peopleAvail30NovRun_. */
function profileDrop30NovRun_() {
  clearCache();
  const t = read(TAB.people), has = profileDropTodo_();
  if (!t.sheet || !has.length) return 'nothing to do';
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(PROFILE_DROP_BACKUP) || ss.insertSheet(PROFILE_DROP_BACKUP);
  const rows = [].concat(...has.map(r => PROFILE_DROPPED.filter(f => r[f] !== undefined && S(r[f]) !== '').map(f => [S(r.person_id), f, S(r[f])])));
  const n = bk.getLastRow(), J = v => v.map(S).join('\u0001'), old = n > 1 ? bk.getRange(2, 1, n - 1, 3).getValues().map(J) : [];
  if (!n) bk.getRange(1, 1, 1, 3).setValues([['person_id', 'field', 'value']]);
  const add = rows.filter(v => old.indexOf(J(v)) === -1);
  if (add.length) bk.getRange(bk.getLastRow() + 1, 1, add.length, 3).setValues(add);
  const now = bk.getRange(2, 1, bk.getLastRow() - 1, 3).getValues().map(J);
  if (!rows.every(v => now.indexOf(J(v)) !== -1)) throw new Error('the backup did not read back - nothing was cleared');
  has.forEach(r => { PROFILE_DROPPED.forEach(f => { delete r[f]; }); storeSave_(t, r); });
  POST_WROTE = true;
  clearCache();
  return rows.length + ' cell(s) of ' + has.length + ' person(s) kept in ' + PROFILE_DROP_BACKUP + ' and cleared';
}

/* THE PEOPLE'S `availability` CELLS, BACKED UP (person_id and the cell) AND READ BACK, THEN CLEARED FROM EACH PERSON'S STORED DATA. The people
   live in the items tab (a moved kind): a person's fields are one JSON cell, so the field is dropped from it, never a sheet column deleted. */
function peopleAvail30NovRun_() {
  clearCache();
  const t = read(TAB.people), has = t.rows.filter(r => r.availability !== undefined && r.availability !== '');
  if (!t.sheet || !has.length) return 'nothing to do';
  const ss = t.sheet.getParent(), name = 'backup_people_availability_30nov', bk = ss.getSheetByName(name) || ss.insertSheet(name);
  const rows = [['person_id', 'availability']].concat(has.map(r => [S(r.person_id), S(r.availability)]));
  const n = bk.getLastRow(), old = n > 1 ? bk.getRange(2, 1, n - 1, 2).getValues().map(v => v.map(S).join('\u0001')) : [];
  const add = rows.slice(1).filter(v => old.indexOf(v.join('\u0001')) === -1);
  if (!n) bk.getRange(1, 1, 1, 2).setValues([rows[0]]);
  if (add.length) bk.getRange(bk.getLastRow() + 1, 1, add.length, 2).setValues(add);
  const now = bk.getRange(2, 1, bk.getLastRow() - 1, 2).getValues().map(v => v.map(S).join('\u0001'));
  if (!rows.slice(1).every(v => now.indexOf(v.join('\u0001')) !== -1)) throw new Error('the backup did not read back - nothing was cleared');
  has.forEach(r => { delete r.availability; storeSave_(t, r); });
  POST_WROTE = true;
  clearCache();
  return has.length + ' availability cell(s) kept in ' + name + ' and cleared';
}
function songsSeed30NovRun_() {
  const t = read('songs');
  if (t.rows.some(r => S(r.itunes_id) === '1170699703')) return 'nothing to do';
  addRow(t, listTidy_('song', [{ song_id: 'song-closer', title: 'Closer', artist: 'The Chainsmokers', itunes_id: '1170699703', lists: 'white girl party songs', downloaded: '' }], 'as-is')[0]);
  clearCache();
  if (!read('songs').rows.some(r => S(r.itunes_id) === '1170699703')) throw new Error('the song did not read back');
  return '1 song added';
}

/* THE TYPED ROWS OF THE DERIVED LISTS, the option kind's rows in the items tab whose list is derived: storeDropKinds_ backs them up whole and deletes them. */
function optionsDerived30NovRun_() {
  const listOf = r => { try { return S(JSON.parse(S(r.data_1) || '{}').list_name); } catch (e) { return ''; } };
  return storeDropKinds_(['option'], 'backup_options_30nov', r => !!OPTION_DERIVED_[listOf(r)]);
}

function storeDropKinds_(kinds, backup, pick) {
  clearCache();
  const img = storeImg_(TAB.items, kinds);
  if (!img.sheet) throw new Error('no items tab');
  const H = img.headers, cells = r => H.map(h => (r[h] === undefined || r[h] === null ? '' : r[h]));
  const key = v => JSON.stringify(v.map(c => (c instanceof Date ? c.getTime() : String(c))));
  const gone = img.rows.filter(r => kinds.indexOf(S(r.kind)) !== -1 && (!pick || (S(r.id) !== STORE_MARK && pick(r)))).sort((a, b) => a._row - b._row);
  if (!gone.length) return 'nothing left to move';
  const ss = img.sheet.getParent(), bk = ss.getSheetByName(backup) || ss.insertSheet(backup);
  const held = () => { const n = bk.getLastRow(); return n > 1 ? bk.getRange(2, 1, n - 1, H.length).getValues().map(key) : []; };
  if (!bk.getLastRow()) bk.getRange(1, 1, 1, H.length).setValues([H]);
  const have = held(), add = gone.map(cells).filter(v => have.indexOf(key(v)) === -1);
  if (add.length) bk.getRange(bk.getLastRow() + 1, 1, add.length, H.length).setValues(add);
  const now = held();
  if (!gone.every(r => now.indexOf(key(cells(r))) !== -1)) throw new Error('the backup does not hold every row - nothing was deleted');
  const at = gone.map(r => r._row).sort((a, b) => b - a);
  for (let i = 0; i < at.length;) {
    let j = i;
    while (j + 1 < at.length && at[j + 1] === at[j] - 1) j++;
    img.sheet.deleteRows(at[j], j - i + 1);
    i = j + 1;
  }
  POST_WROTE = true;
  clearCache();
  return gone.length + ' row(s) kept in ' + backup + ' and deleted from items';
}

/* ---------- THE PERSONAL ARCHIVE (owner, 27 Nov): every library card and every notepad becomes an Archive entry of its person ----------
   A library card is a title (its library, else "Library card") and its free fields, one `name: value` a line (Card number, PIN); a notepad is the
   entry "Notepad", its words the text. The backup tab first (every old card and notepad, once), read back; then the entries (an id made from the
   person and the card's place, so a re-run finds them there); read back; then the old rows go (storeDropKinds_, its own backup) and the notepad cells
   are emptied. Nothing to move is "nothing to do". A login is never written to the log or the reply: the reply counts. tools/archive-move.js checks it. */
const ARCHIVE_BACKUP = 'backup_archive_28nov', ARCHIVE_LIB_BACKUP = 'backup_archive_28nov_items';
function archiveOfCard_(r, n) {
  const pid = S(r.person_id), lines = [['Card number', S(r.card_number).trim()], ['PIN', S(r.pin).trim()]].filter(x => x[1]);
  return { archive_id: 'lib-' + pid + '-' + n, person_id: pid, title: S(r.library).trim() || 'Library card', fields: lines.map(x => x[0] + ': ' + x[1]).join('\n'), text: '' };
}
function archive28NovRun_() {
  clearCache();
  const cards = read(TAB.library_cards).rows.filter(r => S(r.person_id) && (S(r.library) || S(r.card_number) || S(r.pin))).sort((a, b) => a._row - b._row);
  const ppl = read(TAB.people), pads = ppl.rows.filter(r => S(r.person_id) && S(r.notepad).trim());
  if (!cards.length && !pads.length) return 'nothing to do';
  const most = LIST_KINDS.archive.fields.find(F => F.f === 'text').max;
  if (pads.some(r => S(r.notepad).length > most)) throw new Error('a notepad is over ' + most + ' characters - nothing changed');
  /* THE BACKUP, FIRST: [when, what, person, the old value as it was]; one already held is not added again. */
  const old = cards.map(r => ['library_card', S(r.person_id), JSON.stringify({ library: S(r.library), card_number: S(r.card_number), pin: S(r.pin) })])
    .concat(pads.map(r => ['notepad', S(r.person_id), S(r.notepad)]));
  const ss = ppl.sheet.getParent(), bk = ss.getSheetByName(ARCHIVE_BACKUP) || ss.insertSheet(ARCHIVE_BACKUP);
  const key = v => JSON.stringify(v.map(S)), held = () => { const n = bk.getLastRow(); return n ? bk.getRange(1, 2, n, 3).getValues().map(key) : []; };
  const was = held();
  old.filter(v => was.indexOf(key(v)) === -1).forEach(v => bk.appendRow([new Date()].concat(v)));
  const now = held();
  if (!old.every(v => now.indexOf(key(v)) !== -1)) throw new Error('the backup did not read back - nothing changed');
  /* THE ENTRIES, each through the one tidy; one already there (a re-run after a stop) is not added twice. */
  const seen = {}, want = cards.map(r => { const p = S(r.person_id); seen[p] = (seen[p] || 0) + 1; return archiveOfCard_(r, seen[p]); })
    .concat(pads.map(r => ({ archive_id: 'notepad-' + S(r.person_id), person_id: S(r.person_id), title: 'Notepad', fields: '', text: S(r.notepad) })));
  const t = read('archive'), there = t.rows.map(r => S(r.archive_id));
  want.filter(e => there.indexOf(e.archive_id) === -1).forEach(e => addRow(t, listTidy_('archive', [e], 'as-is')[0]));
  clearCache();
  const back = read('archive').rows.map(r => S(r.archive_id));
  if (!want.every(e => back.indexOf(e.archive_id) !== -1)) throw new Error('the archive did not read back - the old rows are kept');
  /* AND ONLY THEN THE OLD: the card rows out of the items tab, the notepad cells emptied. */
  if (cards.length) storeDropKinds_(['library_card'], ARCHIVE_LIB_BACKUP);
  clearCache();
  const p2 = read(TAB.people);
  p2.rows.filter(r => S(r.notepad).trim()).forEach(r => { if (!setCell(p2, r, 'notepad', '')) throw new Error('the people tab has no notepad column'); });
  clearCache();
  return cards.length + ' library card(s) and ' + pads.length + ' notepad(s) moved into the Archive (the old values in ' + ARCHIVE_BACKUP + ')';
}

/* HANDS UP (455): who wants the tutor, kept 30 minutes in one script property, pruned on every read. */
const HANDS_KEY = 'HELP_HANDS';
const HANDS_TTL_MS = 30 * 60 * 1000;
function handsRead_() {
  let all = {};
  try { all = JSON.parse(PropertiesService.getScriptProperties().getProperty(HANDS_KEY) || '{}') || {}; } catch (e) { all = {}; }
  const now = Date.now();
  Object.keys(all).forEach(k => { if (!all[k] || !(now - Number(all[k].at) < HANDS_TTL_MS)) delete all[k]; });
  return all;
}
function handsWrite_(all) {
  try { PropertiesService.getScriptProperties().setProperty(HANDS_KEY, JSON.stringify(all || {})); } catch (e) { /* script properties are best-effort here; the next run tries again */ }
}

/* ============================== POST ========================================================= */
/* ---------- WHO MAY DO WHAT: PERMISSIONS and levelOf_ (booking.gs), generated from kinds.json `posts`; RUNNABLE below. */

/* ---------- ACTIONS (generated) ---------- */
/* GENERATED by tools/permissions.js from kinds.json `posts`: edit the json, never this. */
/* A JOB FROM A URL (`?run=<job>&arg=…`), for an admin who proves name and PIN (getRun_). */
const RUNNABLE = {
  ensureSchema: () => runEnsureSchema_(),
  schemaGaps: () => schemaGaps(),
  makeBrandAccount: a => makeBrandAccount(a),
  installTriggers: () => installTriggers_(),
  listTriggers: () => listTriggers(),
  installSheetWatch: () => installSheetWatch_(),
  sheetWatchStatus: () => sheetWatchStatus(),
  clearPayloadCache: () => runClearPayloadCache_(),
  warmPayload: () => warmPayload(),
  checkEverything: () => checkEverything(),
  libraryCopyStep: () => libraryCopyStep(),
  libraryStatus: () => libMigState_(),
  libImportDrive: () => runLibImportDrive_(),
  authoriseDrive: () => authoriseDrive(),
  checkScopes: () => checkScopes(),
  geocode: () => geocodeVenues(),
  regeocode: () => runRegeocode_(),
  rename: a => renameValue_(a),
  seedOptions: () => seedOptions(),
  priceWearables: () => repairShopPrices(),
  fillHandles: () => fillHandles(),
  tidyOldRows: () => migrateOldRows_(),
  renameHandles: () => renameHandles_(),
  seedHolidays: a => seedHolidays(a),
  rerun: a => runRerun_(a),
  hashPins: () => hashPins_(),
  forgetPinBackup: () => forgetPinBackup_(),
};
/* ---------- END ACTIONS ---------- */
