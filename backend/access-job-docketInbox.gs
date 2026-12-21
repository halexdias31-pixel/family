
/* DOCKET INBOX (owner, 25 Nov; one list, 25 Nov night; EVERY DETAIL, 28 Nov): a private Ledger tab `docket_inbox` that Claude, Gemini or the owner drops
   rows into. Its columns are `title`, `replaces`, `delete` and one for EVERY detail kinds.json declares for a docket task (LIST_KINDS.docket.details, the
   one source: a new detail is a new column by itself); any other column (`note`, `list`) is ignored. A cell is read as its field's type: a `titles`
   detail " | "-separated, a flag yes/no, a number, a date, time or moment as written (a sheet date read as one); every given detail is put through
   listTaskTidy_, the site's own save tidy, and a value it would cut, change or drop refuses the whole row (named in the answer, the row left in the
   tab for the owner); a `steps` cell is written as separate tasks, one task each after its row's (tickFlat_). On every admin page load (setupOnAdminLoad_), if it has rows: the owner's cell is backed up (backup_docket_inbox: time, old
   cell, what changed), then each good row in order: `replaces` (" | ", any case) removes those tasks, the new one taking the first one's place; a
   title not there is added at the end of the one list ("Docket"; made when missing) with its given details; a title already there (any case) has
   only its given details set (an empty cell leaves a detail alone; with none given it is skipped); `delete` yes removes the titled task; a row with no
   title and a `replaces` only removes. The size cap is kept and the cell read back, then the rows applied are deleted (the header and refused rows
   stay). No tab or no rows: nothing happens. No task text is ever in the repo. tools/docket-inbox.js checks it. */
const TICK_ONE_LIST = 'Docket';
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
/* BOTH WAYS IN (owner, 4 Dec): the old tab while it has rows, then the inbox tasks (store-tasks.gs inboxTasks_), each by the one run. */
function docketInboxRun_() {
  const t = readKind_('person'), ss = t.sheet && t.sheet.getParent(), ib = ss && ss.getSheetByName(DOCKET_INBOX_TAB);
  const out = [];
  if (!inboxTabsRetired_() && ib && ib.getLastRow() > 1) { /* the old tab only until its rows are tasks (access-job-inboxTabs5Dec.gs) */
    let H = ib.getRange(1, 1, 1, Math.max(ib.getLastColumn(), 1)).getValues()[0].map(h => S(h).trim().toLowerCase());
    if (H.indexOf('result') < 0) { ib.getRange(1, H.length + 1).setValue('result'); H = H.concat(['result']); }
    const rows = ib.getRange(2, 1, ib.getLastRow() - 1, H.length).getValues(); // because: persons (the owner reads what the inbox did; sheet rows count from the header, 1)
    out.push(docketInboxFrom_({ H: H, rows: rows, mark: (i, r, v) => ib.getRange(2 + i, H.indexOf('result') + 1).setValue(v) })); // because: persons (the owner reads what the inbox did; sheet rows count from the header, 1)
  }
  const th = inboxTasks_('docket');
  if (th.rows.length) out.push(docketInboxFrom_(th));
  return out.length ? out.join('; ') : 'nothing to do'; // because: persons (the owner reads what the inbox did; sheet rows count from the header, 1)
}
function docketInboxFrom_(src) {
  const t = readKind_('person'), ss = t.sheet && t.sheet.getParent(), H = src.H;
  const col = k => H.indexOf(k), rows = src.rows;
  const cell = (r, k) => (col(k) < 0 ? '' : S(r[col(k)]).trim());
  const LK = LIST_KINDS.docket, FIELDS = LK.details.filter(F => F.f !== 'title' && col(F.f.toLowerCase()) >= 0);
  const me = t.rows.find(r => holdsSite_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo);
  let got = null; try { got = was ? JSON.parse(was) : { v: 1, lists: [] }; } catch (e) { got = null; }
  if (!got || typeof got !== 'object') throw new Error('the owner\'s docket cell is not JSON - nothing changed');
  got.lists = Array.isArray(got.lists) ? got.lists.filter(Boolean) : [];
  let L = got.lists.find(x => S(x.name) === TICK_ONE_LIST) || got.lists[0];
  if (!L) { L = { name: TICK_ONE_LIST, tasks: [] }; got.lists.push(L); }
  L.tasks = (L.tasks || []).filter(Boolean);
  const added = [], skipped = [], removed = [], updated = [], refused = [], done = [], doneTaps = [];
  const lc = v => S(v).trim().toLowerCase();
  rows.forEach((r, i) => {
    if (cell(r, 'result') === INBOX_DONE) return; // every record kept, a done one passed over. because: site.holds
    const title = cell(r, 'title'), del = DOCKET_INBOX_YES.indexOf(lc(cell(r, 'delete'))) >= 0;
    const rep = cell(r, 'replaces').split('|').map(x => x.trim().toLowerCase()).filter(x => x && x !== title.toLowerCase());
    /* EACH GIVEN DETAIL THROUGH THE SITE'S OWN TIDY: what it would not keep as given refuses the row. */
    const given = {}, why = [];
    FIELDS.forEach(F => { const c = docketInboxCell_(F, r[col(F.f.toLowerCase())]); if (!c) return; if (c.why) why.push(c.why); else given[F.f] = c.v; });
    if (title.length > 300) why.push('title over 300 characters');
    const tidy = listTaskTidy_(LK, Object.assign({}, given), false, 0);
    Object.keys(given).forEach(f => { const a = given[f], b = tidy[f], F = LK.details.find(x => x.f === f);
      const same = Array.isArray(a) ? Array.isArray(b) && b.length === a.length && b.every((x, k) => x === a[k]) : F.type === 'number' ? b === Number(a) : b === a;
      if (!same) why.push(f + ' "' + (Array.isArray(a) ? a.join(' | ') : S(a)) + '" is not a ' + F.type + (F.type === 'number' ? ' from ' + F.min + ' to ' + F.max : '') + (F.max && F.type !== 'number' ? ' (at most ' + F.max + ' characters)' : '') + (F.options ? ' (' + F.options.join(', ') + ')' : '')); });
    if (!title && (Object.keys(given).length || del)) why.push('no title');
    if (why.length) { refused.push('row ' + (i + 2) + ': ' + why.join('; ')); return; }
    done.push(i);
    if (!title && !rep.length) return;
    const delTitle = del ? [title.toLowerCase()] : [];
    let at = -1, kept = 0;
    L.tasks = L.tasks.filter(it => {
      const k = lc(it.title);
      if (rep.indexOf(k) < 0 && delTitle.indexOf(k) < 0) { kept++; return true; }
      if (at < 0) at = kept;
      removed.push(S(it.title)); return false;
    });
    /* A DELETE-ONLY ROW (owner, 25 Nov night): no title, only `replaces`, or `delete` yes: those tasks go, nothing is added. */
    if (!title || del) return;
    const doneRow = DOCKET_INBOX_YES.indexOf(lc(cell(r, 'done'))) >= 0;
    const there = L.tasks.find(it => lc(it.title) === title.toLowerCase());
    if (there) {
      if (!Object.keys(given).length) { if (doneRow) doneTaps.push(there); else skipped.push(title); return; }
      Object.assign(there, tidy); updated.push(title + ' (' + Object.keys(given).join(', ') + ')'); if (doneRow) doneTaps.push(there); return;
    }
    const made = Object.assign({ id: newId_('dk'), title }, tidy); /* because: site.holds+persons (each person's task, its words and time) */
    L.tasks.splice(at < 0 ? L.tasks.length : at, 0, made);
    added.push(title);
    if (doneRow) doneTaps.push(made); /* DONE IS A TAP RECORD (owner, 3 Dec): a `done` yes row is said done as a tap would say it (entries), never a flag on the task. because: site.holds+persons */
  });
  /* A TASK HAS NO PARTS (owner, 3 Dec): a `steps` cell becomes tasks of their own, each its own task straight after its row's (js/shared-time.js tickFlat_). because: site.holds+persons */
  const flat = tickFlat_(L.tasks), split = flat.length !== L.tasks.length; L.tasks = flat;
  if (added.length || removed.length || updated.length || split) {
    const titles = 'added (' + added.length + '): ' + added.join(' | ') + (skipped.length ? '; skipped (' + skipped.length + '): ' + skipped.join(' | ') : '')
      + (removed.length ? '; replaced (' + removed.length + '): ' + removed.join(' | ') : '') + (updated.length ? '; updated (' + updated.length + '): ' + updated.join(' | ') : '');
    const bk = ss.getSheetByName(DOCKET_INBOX_BACKUP) || ss.insertSheet(DOCKET_INBOX_BACKUP);
    bk.appendRow([new Date(), was, titles]);
    if (S(bk.getRange(bk.getLastRow(), 2).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
    const out = JSON.stringify(got);
    if (out.length > DOCKET_CELL_MAX) throw new Error('the docket would be ' + out.length + ' characters, over ' + DOCKET_CELL_MAX + ' - nothing was saved');
    DOCKET_DROPS_ = removed.slice(); /* the inbox's own named deletions (store-docket.gs: no task lost unasked) */
    try { if (!setCell(t, me, 'todo', out)) throw new Error('the people tab has no todo column - nothing was saved'); } finally { DOCKET_DROPS_ = null; }
    clearCache();
    const back = ownerMe_();
    if (!back || S(back.todo) !== out) throw new Error('the docket did not read back - the inbox rows were kept');
  }
  if (doneTaps.length) { const w = entrysAppend_(S(me.person_id), doneTaps.map(x => ({ id: newId_('s'), key: 'habit:docket:' + S(x.id || x.title) + '@once', answer: 'done', verdict: 'sent', at: Date.now(), label: S(x.title) })), Date.now()); /* because: site.holds+persons (each person's task, its words and time) */
    if (w && w.error) throw new Error(w.error + ' - the inbox rows were kept'); } /* because: persons (the owner reads what the inbox did) */
  done.forEach(i => src.mark(i, rows[i], INBOX_DONE)); // every record kept: a done row is marked done. because: site.holds
  return added.length + ' added, ' + updated.length + ' updated, ' + skipped.length + ' already there, ' + removed.length + ' replaced, ' + doneTaps.length + ' said done; ' + done.length + ' inbox row(s) marked done' /* because: persons (the owner reads what the inbox did) */
    + (refused.length ? '; ' + refused.length + ' refused and left in the tab: ' + refused.join(' / ') : ''); /* because: persons (the owner reads what the inbox did) */
}
