/* @family. — worker/src/book.mjs THE LEDGER AS APPS SCRIPT SEES IT, in memory (docs/cloudflare-plan.md): a Spreadsheet's getSheetByName,
   insertSheet, getSheets and each Sheet's getRange/getValues/setValues/appendRow/deleteRows, over a snapshot the store read from D1. The
   backend's code is synchronous and D1 is not, so a request runs on what was read before it began; a tab kept sparse (the library's tens of
   thousands of rows, kinds.json ledger.kept) asks for rows it lacks by throwing NeedRows, and the Worker reads them and runs the request
   again from the start (nothing is written until a run completes). Every write is marked, and the store writes only those rows. */
export class NeedRows extends Error {
  constructor(tab, from, to) { super('need rows ' + tab + ' ' + from + '-' + to); this.tab = tab; this.from = from; this.to = to; }
}
const cell = v => (v === undefined || v === null ? '' : v);

export class Sheet {
  /* t: the snapshot's tab { name, headers, count, rows (all, header first) | null, cache (Map row -> cells) }. */
  constructor(book, t, fresh) {
    this.book = book; this.name = t.name; this.t = t;
    this.sparse = !t.rows;
    this.rows = t.rows ? null : undefined;            /* own copy once written (full tabs) */
    this.over = new Map();                            /* own rows (sparse tabs) */
    this.count = t.count;
    this.head = (t.headers || []).slice();
    this.dirty = new Set(); this.all = !!fresh; this.made = !!fresh;
  }
  _own() { if (!this.sparse && !this.rows) this.rows = this.t.rows.map(r => r.slice()); }
  _row(i) {                                         /* 1-based; null when a sparse tab has not read it */
    if (i < 1) return [];
    if (!this.sparse) { const src = this.rows || this.t.rows; return src[i - 1] || []; }
    if (i === 1) return this.head;
    if (this.over.has(i)) return this.over.get(i);
    if (i > this.count) return [];
    return this.t.cache.has(i) ? this.t.cache.get(i) : null;
  }
  /* ROWS r..r+n-1 READ, or (c, nc given) just those columns of them: a whole column of a long tab is read as a column (the library's index
     reads every id, core.gs libIndex_), a few rows as their block. */
  _need(r, n, c, nc) {
    if (!this.sparse) return;
    let lo = 0, hi = 0;
    const cc = this.t.cols && c ? Array.from({ length: nc }, (_, j) => c - 1 + j) : null;
    const colsHave = cc && cc.every(j => this.t.colCache && this.t.colCache.has(j));
    for (let i = r; i < r + n; i++) if (this._row(i) === null && !colsHave) { if (!lo) lo = i; hi = i; }
    if (!lo) return;
    this.book.need = cc && nc <= 2 && hi - lo > 50 ? { tab: this.name, cols: cc } : { tab: this.name, from: lo, to: hi };
    throw new NeedRows(this.name, lo, hi);
  }
  _cell(i, j) {
    const row = this._row(i);
    if (row !== null) return row[j];
    const col = this.t.colCache && this.t.colCache.get(j);
    return col ? col[i] : '';
  }
  _put(i, row) {
    if (!this.sparse) { this._own(); while (this.rows.length < i) this.rows.push([]); this.rows[i - 1] = row; }
    else if (i === 1) this.head = row;
    else this.over.set(i, row);
    if (i > this.count) this.count = i;
    if (i === 1) this.all = true;                   /* a new header moves every column's name */
    this.dirty.add(i); this.book.wrote = true;
  }
  getName() { return this.name; }
  setName(n) { this.book._rename(this, n); return this; }
  getParent() { return this.book.ss; }
  getSheetId() { return this.name; }
  getLastRow() { return this.count; }
  getLastColumn() {
    if (this.sparse) { let w = this.head.length; this.over.forEach(r => { w = Math.max(w, r.length); }); return w; }
    return (this.rows || this.t.rows).reduce((m, r) => Math.max(m, r.length), 0);
  }
  getDataRange() { return this.getRange(1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); }
  getMaxRows() { return Math.max(this.count, 1000); }
  getMaxColumns() { return Math.max(this.getLastColumn(), 26); }
  getRange(r, c, nr, nc) {
    if (typeof r === 'string') throw new Error('A1 ranges are not used by this backend');
    const sh = this; nr = nr || 1; nc = nc || 1;
    const g = {
      getValues: () => { sh._need(r, nr, c, nc); return Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => cell(sh._cell(r + i, c - 1 + j)))); },
      getValue: () => g.getValues()[0][0],
      getDisplayValues: () => g.getValues().map(row => row.map(v => String(v))),
      setValues: vals => { sh._need(r, Math.min(nr, Math.max(0, sh.count - r + 1)));
        vals.forEach((src, i) => { const row = (sh._row(r + i) || []).slice(); while (row.length < c - 1) row.push('');
          src.forEach((v, j) => { row[c - 1 + j] = v; }); sh._put(r + i, row); }); return g; },
      setValue: v => g.setValues([[v]]),
      clearContent: () => g.setValues(Array.from({ length: nr }, () => Array.from({ length: nc }, () => ''))),
      setNumberFormat: () => g, setNumberFormats: () => g, setFontWeight: () => g, setBackground: () => g, setWrap: () => g,
      getNumRows: () => nr, getNumColumns: () => nc, getRow: () => r, getColumn: () => c,
    };
    return g;
  }
  appendRow(vals) { this._put(this.count + 1, vals.slice()); return this; }
  deleteRows(r, n) {
    this._need(r, this.count - r + 1);
    const keep = []; for (let i = r + n; i <= this.count; i++) keep.push(this._row(i));
    const was = this.count;
    keep.forEach((row, k) => this._put(r + k, row.slice()));
    this.count = r - 1 + keep.length;
    if (!this.sparse) { this._own(); this.rows.length = this.count; } else for (let i = this.count + 1; i <= was; i++) this.over.delete(i);
    this.book.wrote = true; this.cut = true;
  }
  deleteRow(r) { this.deleteRows(r, 1); }
  insertRowsAfter() { return this; } insertColumnsAfter() { return this; } setFrozenRows() { return this; }
  autoResizeColumns() { return this; } hideSheet() { return this; } protect() { return { setWarningOnly() {} }; }
  clear() { for (let i = 1; i <= this.count; i++) this._put(i, []); this.deleteRows(1, this.count); return this; }
}

export class Book {
  /* snap: { tabs: Map(name -> tab) } as store.mjs reads it. */
  constructor(snap, id) {
    this.snap = snap; this.id = id || 'D1'; this.sheets = new Map(); this.gone = new Set(); this.wrote = false; this.need = null;
    const book = this;
    this.ss = {
      getId: () => book.id, getName: () => 'Ledger', getUrl: () => '',
      getSheetByName: n => book.sheet(n),
      getSheets: () => Array.from(new Set(Array.from(book.snap.tabs.keys()).concat(Array.from(book.sheets.keys()))))
        .filter(n => !book.gone.has(n)).map(n => book.sheet(n)).filter(Boolean),
      insertSheet: n => { if (book.sheet(n)) throw new Error('A sheet with the name "' + n + '" already exists.');
        book.gone.delete(n); const s = new Sheet(book, { name: n, headers: [], count: 0, rows: [] }, true); book.sheets.set(n, s); book.wrote = true; return s; },
      deleteSheet: s => { book.gone.add(s.name); book.sheets.delete(s.name); book.wrote = true; },
      toast() {},
    };
  }
  sheet(n) {
    if (this.gone.has(n)) return null;
    if (this.sheets.has(n)) return this.sheets.get(n);
    const t = this.snap.tabs.get(n);
    if (!t) return null;
    const s = new Sheet(this, t); this.sheets.set(n, s); return s;
  }
  _rename(s, n) {
    const all = s.sparse ? null : (s.rows || s.t.rows).map(r => r.slice());
    if (s.sparse) s._need(1, s.count);
    const rows = all || Array.from({ length: s.count }, (_, i) => (s._row(i + 1) || []).slice());
    this.gone.add(s.name); this.sheets.delete(s.name);
    const t = new Sheet(this, { name: n, headers: rows[0] || [], count: rows.length, rows: rows }, true);
    for (let i = 1; i <= rows.length; i++) t.dirty.add(i);
    this.gone.delete(n); this.sheets.set(n, t); s.name = n; this.wrote = true;
  }
}
