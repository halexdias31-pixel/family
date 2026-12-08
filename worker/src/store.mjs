/* @family. — worker/src/store.mjs THE LEDGER'S ONE READER AND ONE WRITER ON D1 (docs/cloudflare-plan.md). A request reads a snapshot (each
   tab whole, except the sparse ones, kinds.json ledger.kept, read a block at a time when asked), runs, then writes back only the rows it
   changed, in ONE D1 batch (a transaction), and only if the Ledger is still the version it read: `_guard` takes a row only when the version
   moved, and its CHECK fails the whole batch, so two writers never lose each other's rows (Apps Script's LockService did this; the Worker
   then runs the request again on the new version). */
import { table, q, colsOf } from './schema.mjs';

const BLOCK = 500; /* a sparse tab's rows read at once: one D1 query of at most this many (the library reads a few rows by number) */
let CACHE = null;   /* this isolate's snapshot, good while the version is the same */

export const enc = v => {
  if (v === undefined || v === null || v === '') return [null, null];
  if (v instanceof Date) return [isNaN(v) ? '' : v.toISOString(), 'd'];
  if (typeof v === 'boolean') return [v ? 1 : 0, 'b'];
  if (typeof v === 'number') return Number.isFinite(v) ? [v, null] : [String(v), null];
  if (typeof v === 'object') return [JSON.stringify(v), 'j'];
  return [String(v), null];
};
export const dec = (v, t) => {
  if (v === null || v === undefined) return '';
  if (t === 'd') return new Date(v);
  if (t === 'b') return !!v;
  if (t === 'j') { try { return JSON.parse(v); } catch (e) { return v; } }
  return v;
};
function rowOf(rec, cols) {
  const T = rec._t ? JSON.parse(rec._t) : {};
  return cols.map(c => dec(rec[c], T[c]));
}

export async function version(db) { const r = await db.prepare("SELECT v FROM _meta WHERE k = 'v'").first(); return r ? r.v : 0; }

/* THE SNAPSHOT: { v, tabs: Map(name -> { name, headers, cols, count, rows | null, cache }), props: Map }. */
export async function snapshot(db, sparse) {
  const v = await version(db);
  if (CACHE && CACHE.v === v) return CACHE;
  const [tabsR, propsR] = await db.batch([db.prepare('SELECT name, headers, rows, cols FROM _tabs'), db.prepare('SELECT k, v FROM _props')]);
  const tabs = new Map(), full = [];
  for (const t of tabsR.results) {
    const tab = { name: t.name, headers: JSON.parse(t.headers), cols: JSON.parse(t.cols), count: t.rows, rows: null, cache: new Map() };
    tabs.set(t.name, tab);
    if (!(sparse || []).includes(t.name)) full.push(tab);
  }
  const got = full.length ? await db.batch(full.map(t => db.prepare('SELECT * FROM ' + q(table(t.name)) + ' ORDER BY _row'))) : [];
  full.forEach((t, i) => {
    const rows = Array.from({ length: t.count }, () => []);
    if (t.count) rows[0] = t.headers.slice();
    got[i].results.forEach(rec => { if (rec._row >= 2 && rec._row <= t.count) rows[rec._row - 1] = rowOf(rec, t.cols); });
    t.rows = rows;
  });
  const props = new Map(propsR.results.map(r => [r.k, r.v]));
  return (CACHE = { v, tabs, props });
}
export function forget() { CACHE = null; }

/* ROWS A SPARSE TAB WAS ASKED FOR (book.mjs NeedRows), and the rest of their block, into the snapshot. */
export async function fetchRows(db, snap, need) {
  const t = snap.tabs.get(need.tab);
  if (need.cols) {
    t.colCache = t.colCache || new Map();
    const names = need.cols.map(j => t.cols[j]).filter(Boolean);
    const r = await db.prepare('SELECT _row, _t' + names.map(c => ', ' + q(c)).join('') + ' FROM ' + q(table(t.name))).all();
    need.cols.forEach(j => { const col = new Array(t.count + 1).fill(''); col[1] = t.headers[j] == null ? '' : t.headers[j];
      const name = t.cols[j]; if (name) r.results.forEach(rec => { const ty = rec._t ? JSON.parse(rec._t) : {}; col[rec._row] = dec(rec[name], ty[name]); });
      t.colCache.set(j, col); });
    return;
  }
  const to = Math.min(t.count, Math.max(need.to, need.from + BLOCK - 1));
  const r = await db.prepare('SELECT * FROM ' + q(table(t.name)) + ' WHERE _row BETWEEN ? AND ? ORDER BY _row').bind(need.from, to).all();
  for (let i = need.from; i <= to; i++) t.cache.set(i, []);
  r.results.forEach(rec => t.cache.set(rec._row, rowOf(rec, t.cols)));
}

/* WRITE WHAT A RUN CHANGED: false when another writer got there first (run again), true when written. */
export async function flush(db, snap, book, extra) {
  const S = [db.prepare("INSERT INTO _guard (x) SELECT 1 WHERE (SELECT v FROM _meta WHERE k = 'v') != ?").bind(snap.v)];
  book.gone.forEach(n => { if (snap.tabs.has(n)) { S.push(db.prepare('DROP TABLE IF EXISTS ' + q(table(n)))); S.push(db.prepare('DELETE FROM _tabs WHERE name = ?').bind(n)); } });
  for (const sh of book.sheets.values()) {
    if (!sh.dirty.size && !sh.cut && !sh.made) continue;
    const T = q(table(sh.name)), had = snap.tabs.get(sh.name), head = sh._row(1) || [];
    let width = head.length; sh.dirty.forEach(i => { const r = sh._row(i); if (r) width = Math.max(width, r.length); });
    const cols = colsOf(head, Math.max(width, had && !sh.all ? had.cols.length : 0));
    const have = new Set(had && !sh.made ? had.cols : []);
    if (!had || sh.made) S.push(db.prepare('CREATE TABLE IF NOT EXISTS ' + T + ' (_row INTEGER PRIMARY KEY, _t TEXT)'));
    if (sh.made && had) S.push(db.prepare('DELETE FROM ' + T));
    /* EVERY COLUMN THE TABLE MAY LACK: ADD COLUMN fails on one it has, so the columns it has are asked of SQLite itself once (below). */
    const add = cols.filter(c => !have.has(c));
    if (add.length) S.push(...(await missingCols(db, T, add)).map(c => db.prepare('ALTER TABLE ' + T + ' ADD COLUMN ' + q(c))));
    if (sh.all && !sh.made) S.push(db.prepare('DELETE FROM ' + T));
    const rowsToWrite = sh.all ? Array.from({ length: Math.max(0, sh.count - 1) }, (_, k) => k + 2) : Array.from(sh.dirty).filter(i => i >= 2 && i <= sh.count).sort((a, b) => a - b);
    for (const i of rowsToWrite) S.push(...rowSql(db, T, i, sh._row(i) || [], cols));
    S.push(db.prepare('DELETE FROM ' + T + ' WHERE _row > ?').bind(sh.count));
    S.push(db.prepare('INSERT OR REPLACE INTO _tabs (name, headers, rows, cols) VALUES (?, ?, ?, ?)').bind(sh.name, JSON.stringify(head.map(h => enc(h)[0] ?? '')), sh.count, JSON.stringify(cols)));
  }
  (extra || []).forEach(x => S.push(x));
  S.push(db.prepare("UPDATE _meta SET v = v + 1 WHERE k = 'v'"));
  try { await db.batch(S); } catch (e) { if (/CHECK constraint/i.test(String(e && (e.cause || e).message || e))) return false; throw e; }
  forget();
  return true;
}
const CHUNK = 90; /* D1 binds at most 100 values a statement */
function rowSql(db, T, i, row, cols) {
  const vals = [], types = {};
  cols.forEach((c, j) => { const [v, t] = enc(row[j]); vals.push(v); if (t) types[c] = t; });
  const tj = Object.keys(types).length ? JSON.stringify(types) : null, out = [];
  const first = cols.slice(0, CHUNK);
  out.push(db.prepare('INSERT OR REPLACE INTO ' + T + ' (_row, _t' + first.map(c => ', ' + q(c)).join('') + ') VALUES (?, ?' + first.map(() => ', ?').join('') + ')')
    .bind(i, tj, ...vals.slice(0, CHUNK)));
  for (let k = CHUNK; k < cols.length; k += CHUNK) {
    const part = cols.slice(k, k + CHUNK);
    out.push(db.prepare('UPDATE ' + T + ' SET ' + part.map(c => q(c) + ' = ?').join(', ') + ' WHERE _row = ?').bind(...vals.slice(k, k + CHUNK), i));
  }
  return out;
}
async function missingCols(db, T, want) {
  let have = [];
  try { have = (await db.prepare('PRAGMA table_info(' + T + ')').all()).results.map(r => r.name); } catch (e) { have = []; }
  const h = new Set(have.map(x => x.toLowerCase()));
  return want.filter(c => !h.has(c.toLowerCase()));
}
