
/* DOCKET INBOX (owner, 25 Nov; one list, 25 Nov night; EVERY FIELD, 28 Nov): a private Ledger tab `docket_inbox` that Claude, Gemini or the owner drops
   rows into. Its columns are `title`, `replaces`, `delete` and one for EVERY field kinds.json declares for a docket item (LIST_KINDS.docket.fields, the
   one source: a new field is a new column by itself); any other column (`note`, `list`) is ignored. A cell is read as its field's type: a `titles`
   field " | "-separated, a flag yes/no, a number, a date, time or moment as written (a sheet date read as one); every given field is put through
   listItemTidy_, the site's own save tidy, and a value it would cut, change or drop refuses the whole row (named in the answer, the row left in the
   tab for the owner); a `steps` cell is written as separate tasks, one item each after its row's (tickFlat_). On every admin page load (setupOnAdminLoad_), if it has rows: the owner's cell is backed up (backup_docket_inbox: time, old
   cell, what changed), then each good row in order: `replaces` (" | ", any case) removes those items, the new one taking the first one's place; a
   title not there is added at the end of the one list ("Docket"; made when missing) with its given fields; a title already there (any case) has
   only its given fields set (an empty cell leaves a field alone; with none given it is skipped); `delete` yes removes the titled item; a row with no
   title and a `replaces` only removes; `uncut` (plan ids or names, " | ") drops those plans' `cuts`, one chapter a reading. The size cap is kept and the cell read back, then the rows applied are deleted (the header and refused rows
   stay). No tab or no rows: nothing happens. No item text is ever in the repo. tools/docket-inbox.js checks it. */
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
/* BOTH WAYS IN (owner, 4 Dec): the old tab while it has rows, then the inbox things (store-things.gs inboxThings_), each by the one run. */
function docketInboxRun_() {
  const t = read(TAB.people), ss = t.sheet && t.sheet.getParent(), ib = ss && ss.getSheetByName(DOCKET_INBOX_TAB);
  const out = [];
  if (!inboxTabsRetired_() && ib && ib.getLastRow() > 1) { /* the old tab only until its rows are things (access-job-inboxTabs5Dec.gs) */
    let H = ib.getRange(1, 1, 1, Math.max(ib.getLastColumn(), 1)).getValues()[0].map(h => S(h).trim().toLowerCase());
    if (H.indexOf('result') < 0) { ib.getRange(1, H.length + 1).setValue('result'); H = H.concat(['result']); }
    const rows = ib.getRange(2, 1, ib.getLastRow() - 1, H.length).getValues(); // because: persons (the keeper reads what the inbox did; sheet rows count from the header, 1)
    out.push(docketInboxFrom_({ H: H, rows: rows, mark: (i, r, v) => ib.getRange(2 + i, H.indexOf('result') + 1).setValue(v) })); // because: persons (the keeper reads what the inbox did; sheet rows count from the header, 1)
  }
  const th = inboxThings_('docket');
  if (th.rows.length) out.push(docketInboxFrom_(th));
  return out.length ? out.join('; ') : 'nothing to do'; // because: persons (the keeper reads what the inbox did; sheet rows count from the header, 1)
}
function docketInboxFrom_(src) {
  const t = read(TAB.people), ss = t.sheet && t.sheet.getParent(), H = src.H;
  const col = k => H.indexOf(k), rows = src.rows;
  const cell = (r, k) => (col(k) < 0 ? '' : S(r[col(k)]).trim());
  const LK = LIST_KINDS.docket, FIELDS = LK.fields.filter(F => F.f !== 'title' && col(F.f.toLowerCase()) >= 0);
  const me = t.rows.find(r => isOwner_(r));
  if (!me) throw new Error('no owner found');
  const was = S(me.todo);
  let got = null; try { got = was ? JSON.parse(was) : { v: 1, lists: [] }; } catch (e) { got = null; }
  if (!got || typeof got !== 'object') throw new Error('the owner\'s docket cell is not JSON - nothing changed');
  got.lists = Array.isArray(got.lists) ? got.lists.filter(Boolean) : [];
  let L = got.lists.find(x => S(x.name) === TICK_ONE_LIST) || got.lists[0];
  if (!L) { L = { name: TICK_ONE_LIST, items: [] }; got.lists.push(L); }
  L.items = (L.items || []).filter(Boolean);
  const added = [], uncutDone = [], skipped = [], removed = [], updated = [], refused = [], done = [], doneTaps = [];
  const lc = v => S(v).trim().toLowerCase();
  rows.forEach((r, i) => {
    if (cell(r, 'result') === INBOX_DONE) return; // every record kept, a done one passed over. because: site.holds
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
    /* ONE CHAPTER A READING (owner, 3 Dec): `uncut` names plans (id or name, " | ", any case) on the owner's own `plans` whose `cuts` go. */
    const uncut = cell(r, 'uncut').split('|').map(x => x.trim().toLowerCase()).filter(Boolean), plans = Array.isArray(got.plans) ? got.plans.filter(Boolean) : [];
    const cutOf = uncut.map(u => plans.find(p => lc(p.id) === u || lc(p.name) === u));
    uncut.forEach((u, k) => { if (!cutOf[k]) why.push('no plan "' + u + '"'); }); /* because: persons (the owner reads why a row was left) */
    if (why.length) { refused.push('row ' + (i + 2) + ': ' + why.join('; ')); return; }
    done.push(i);
    cutOf.forEach(p => { if (p && p.cuts) { delete p.cuts; uncutDone.push(S(p.name || p.id)); } });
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
    const doneRow = DOCKET_INBOX_YES.indexOf(lc(cell(r, 'done'))) >= 0;
    const there = L.items.find(it => lc(it.title) === title.toLowerCase());
    if (there) {
      if (!Object.keys(given).length) { if (doneRow) doneTaps.push(there); else skipped.push(title); return; }
      Object.assign(there, tidy); updated.push(title + ' (' + Object.keys(given).join(', ') + ')'); if (doneRow) doneTaps.push(there); return;
    }
    const made = Object.assign({ id: 'dk' + Utilities.getUuid().replace(/-/g, '').slice(0, 10), title }, tidy); /* because: site.holds+persons (each person's thing, its words and time) */
    L.items.splice(at < 0 ? L.items.length : at, 0, made);
    added.push(title);
    if (doneRow) doneTaps.push(made); /* DONE IS A TAP RECORD (owner, 3 Dec): a `done` yes row is said done as a tap would say it (submissions), never a flag on the task. because: site.holds+persons */
  });
  /* A TASK HAS NO PARTS (owner, 3 Dec): a `steps` cell becomes tasks of their own, each its own item straight after its row's (js/shared-time.js tickFlat_). because: site.holds+persons */
  const flat = tickFlat_(L.items), split = flat.length !== L.items.length; L.items = flat;
  if (added.length || removed.length || updated.length || uncutDone.length || split) {
    const titles = 'added (' + added.length + '): ' + added.join(' | ') + (skipped.length ? '; skipped (' + skipped.length + '): ' + skipped.join(' | ') : '')
      + (removed.length ? '; replaced (' + removed.length + '): ' + removed.join(' | ') : '') + (updated.length ? '; updated (' + updated.length + '): ' + updated.join(' | ') : '') + (uncutDone.length ? '; one chapter a reading: ' + uncutDone.join(' | ') : '');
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
  if (doneTaps.length) { const w = submissionsAppend_(S(me.person_id), doneTaps.map(x => ({ id: 's' + Utilities.getUuid().replace(/-/g, '').slice(0, 12), key: 'habit:docket:' + S(x.id || x.title) + '@once', answer: 'done', verdict: 'sent', at: Date.now(), label: S(x.title) })), Date.now()); /* because: site.holds+persons (each person's thing, its words and time) */
    if (w && w.error) throw new Error(w.error + ' - the inbox rows were kept'); } /* because: persons (the owner reads what the inbox did) */
  done.forEach(i => src.mark(i, rows[i], INBOX_DONE)); // every record kept: a done row is marked done. because: site.holds
  return added.length + ' added, ' + updated.length + ' updated, ' + skipped.length + ' already there, ' + removed.length + ' replaced, ' + uncutDone.length + ' plan(s) one chapter a reading, ' + doneTaps.length + ' said done; ' + done.length + ' inbox row(s) marked done' /* because: persons (the owner reads what the inbox did) */
    + (refused.length ? '; ' + refused.length + ' refused and left in the tab: ' + refused.join(' / ') : ''); /* because: persons (the owner reads what the inbox did) */
}
