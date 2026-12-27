/* @family. — access-migrate.gs ONE SAFE CHANGE (owner, 4 Dec: one way for each kind of work; a new task of that kind is data, not new code).
   Every one-off job that changes stored facts is a data entry in MIGRATIONS (backend/access-jobs.gs) with `change: () => <job>` and one
   `backups` tab, run by migrate_: the old values backed up in that tab, read back, then written, then read back; the backup expires by itself
   once the job is proven (setup.gs backupsExpire_). A re-run with nothing left says "nothing to do". No access-job file has its own backup or expiry // because: persons (the owner reads what the job did; sheet rows count from the header, 1)
   code (tools/one-change.js --prove). because: should.oneway+should.safe

   A job: { tab, kinds?, from, to, write?, make?, said? } or { parts: [{ tab, kinds?, from, to, write?, make? }], said? }
     read()         the tab's rows when it is not one read() knows (an old tab outside WHERE)
     from(t)        the rows of t to change (t = read(tab), or storeImg_(tab, kinds) for stored kinds)
     to(row, t)     { detail: value } to set (undefined removes the detail); null deletes the row; {} leaves it
     write(row, set, t)  how the set is written when it is not cell by cell (a stored JSON cell): '' or why not
     make(row)      the row stays; something is made from it (after the backup holds the row): '' or why not
     said(list)     the job's own words for what it did */
function migrateKey_(row) {
  const k = Object.keys(row || {}).find(f => /_id$/.test(f) && S(row[f]));
  /* A MOVED ROW WITH NO ID OF ITS OWN (a config row is a tasks `setting` row) is known by its tasks row's id, never its number, which a drop
     in the same job moves (7 Dec: price-formula-5dec and config-names-7dec read back the wrong row). */
  const it = row && row._item, own = it && S(it.id) ? S(it.kind) + ':' + S(it.id) : '';
  return S(row && (row.id || (k && row[k]))) || own || S(row && row._row);
}
/* A CELL READS BACK THE SAME: the same text, or, for a JSON object (a Docket cell rebuilt from rows: refactor 3f), the same value, key order aside. */
function migrateSame_(a, b) {
  if (S(a) === S(b)) return true;
  const x = cellOf_(S(a)), y = cellOf_(S(b)); return !!x && typeof x === 'object' && sameDeepPure_(x, y);
}
function migrateCells_(t, row) { return JSON.stringify((t.headers || Object.keys(row).filter(h => h[0] !== '_')).map(h => (row[h] instanceof Date ? row[h].getTime() : S(row[h])))); }
/* EACH CELL'S SIZE CAP, said once (the docket cell). */
const MIGRATE_CAP_ = () => ({ todo: DOCKET_CELL_MAX });
function migrate_(job) {
  clearCache();
  const parts = job.parts || [job], list = [];
  parts.forEach(p => {
    const t = p.read ? p.read() : p.kinds ? storeImg_(p.tab, p.kinds) : read(p.tab);
    (p.from(t) || []).forEach(row => {
      if (p.make) { list.push({ p, t, row, make: true }); return; }
      const set = p.to(row, t);
      if (set === null) { list.push({ p, t, row, drop: true }); return; }
      const f = Object.keys(set || {}).filter(k => (set[k] === undefined ? row[k] !== undefined && S(row[k]) !== '' : S(set[k]) !== S(row[k])));
      if (f.length) list.push({ p, t, row, set, f });
    });
  });
  if (!list.length) return 'nothing to do'; // because: persons (the owner reads what the job did; sheet rows count from the header, 1)
  /* THE BACKUP FIRST: one line per old value (tab, id, detail, was); a line already held is not added again; nothing changes until all read back. because: should.safe */
  const H = TAB_HEADS.backup, bk = tabSheet_(job.backup, H);
  const lines = [].concat(...list.map(x => (x.drop || x.make ? [[x.p.tab, migrateKey_(x.row), '*', migrateCells_(x.t, x.row)]]
    : x.f.map(k => [x.p.tab, migrateKey_(x.row), k, S(x.row[k])]))));
  const keyOf = v => v.map(S).join('\u0001'), held = () => { const n = bk.getLastRow(); return tabRows_(bk, 2, n - 1, H.length).map(keyOf); }; // because: persons (the owner reads what the job did; sheet rows count from the header, 1)
  const have = held(), add = lines.filter(v => have.indexOf(keyOf(v)) === -1);
  if (add.length) tabPut_(bk, bk.getLastRow() + 1, 1, add);
  const now = held();
  if (!lines.every(v => now.indexOf(keyOf(v)) !== -1)) throw new Error('the backup did not read back - nothing changed'); // because: persons (the owner reads what the job did; sheet rows count from the header, 1)
  if (list.some(x => x.drop && x.t.moved && !(x.row._item && x.row._item._row > 1))) throw new Error('a moved row has no store row - nothing changed'); // because: should.safe
  const cap = MIGRATE_CAP_(), left = [];
  list.forEach(x => (x.f || []).forEach(k => { if (cap[k] && S(x.set[k]).length > cap[k]) throw new Error('a ' + k + ' cell would be over ' + cap[k] + ' characters - nothing was saved'); })); // because: persons (the owner reads what the job did; sheet rows count from the header, 1)
  /* THE WRITE, under the lock. */
  /* WHAT IS MADE FROM A ROW goes through the site's own path, which takes the lock itself. */
  list.filter(x => x.make).forEach(x => { const why = x.p.make(x.row); if (why) left.push(migrateKey_(x.row) + ': ' + why); });
  /* A ROW AT A TIME, A PERSON FIRST (instant feel, 27 Dec: live, svg-out-26dec wrote 40 rows of Drive files under one hold and every task add
     waited the full 30 s): a part whose rows each write themselves (`lockEach`) takes the lock per row, yielding to a person's waiting write
     (write-lock.gs `yield`); every other part as before, under one hold. tools/checks/migrate-lock-each.js. because: should.now */
  list.filter(x => x.set && x.p.write && x.p.lockEach).forEach(x => { const prep = x.p.prepare ? x.p.prepare(x.row) : null; /* (its slow part, Drive files, before the hold) */
    withWriteLock_(() => { const why = x.p.write(x.row, x.set, x.t, prep); if (why) throw new Error(why); }, { block: true, yield: true }); });
  withWriteLock_(() => {
    list.filter(x => x.set && !(x.p.write && x.p.lockEach)).forEach(x => {
      if (x.p.write) { const why = x.p.write(x.row, x.set, x.t); if (why) throw new Error(why); return; }
      const gone = x.f.filter(k => x.set[k] === undefined);
      x.f.filter(k => x.set[k] !== undefined).forEach(k => { if (!setCell(x.t, x.row, k, x.set[k])) throw new Error('the ' + x.p.tab + ' tab has no ' + k + ' column - nothing was saved'); }); // because: persons (the owner reads what the job did; sheet rows count from the header, 1)
      if (gone.length) { gone.forEach(k => { delete x.row[k]; }); storeSave_(x.t, x.row); }
    });
    const drops = list.filter(x => x.drop);
    drops.forEach(x => recordWrite_({ tab: x.p.tab, headers: x.t.headers }, x.row, 'delete', []));
    /* EACH ROW CUT FROM ITS OWN TAB'S SHEET, bottom first (Mark 2, 37: a job dropping rows of two tabs once cut them all from the first one's
       sheet). A MOVED TAB'S ROW lives in tasks at its task's own row, never at its old-tab number. because: should.safe */
    const rowOf = x => (x.t.moved ? x.row._item._row : x.row._row);
    /* one cut per tab, by its name (Sheets hands a new object for the same tab each time it is asked). */
    const tabOf = x => x.t.sheet.getName(), tabs = drops.map(tabOf).filter((n, i, l) => l.indexOf(n) === i);
    tabs.forEach(n => { const of = drops.filter(x => tabOf(x) === n); tabCut_(of[0].t.sheet, of.map(rowOf)); });
  }, { block: true });
  POST_WROTE = true;
  clearCache();
  /* READ BACK: every cell set holds what was written. because: should.safe */
  parts.forEach(p => {
    const t = p.read ? p.read() : p.kinds ? storeImg_(p.tab, p.kinds) : read(p.tab);
    list.filter(x => x.p === p && x.set && !p.write).forEach(x => {
      /* THE SAME ROW BY ITS KEY (a drop in the same job moves the row numbers below it). because: should.safe */
      const back = (t.rows || []).find(r => migrateKey_(r) === migrateKey_(x.row));
      x.f.filter(k => x.set[k] !== undefined).forEach(k => { if (!back || !migrateSame_(back[k], x.set[k])) throw new Error('the ' + k + ' cell did not read back'); }); // because: persons (the owner reads what the job did; sheet rows count from the header, 1)
    });
  });
  const said = job.said ? job.said(list) : list.length + ' change(s)';
  if (left.length) throw new Error(said + '; not made: ' + left.join(' / '));
  return said + ' (the old values in ' + job.backup + ')';
}
/* EACH MIGRATIONS ENTRY WITH A `change` IS RUN BY migrate_: its run, its backups and its expiry come from the job, said once. */
MIGRATIONS.forEach(m => {
  if (!m.change) return;
  m.run = () => migrate_(Object.assign({ id: m.id, backup: m.backups[0] }, m.change()));
});
