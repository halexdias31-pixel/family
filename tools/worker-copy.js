#!/usr/bin/env node
/* @family. — tools/worker-copy.js THE LEDGER COPIED INTO D1, AND PROVEN THE SAME ROW FOR ROW (docs/cloudflare-plan.md "The data copy").
   In: a Ledger export, { tabs: { name: [[header...], [row...], ...] }, props: { NAME: value } } (every cell as Sheets' getValues gives it,
   a date as an ISO string marked {"$d": iso}); written by the backend's export (phase 2), never kept in the repository (it is real data).
     node tools/worker-copy.js sql <export.json> > copy.sql            the D1 statements: wrangler d1 execute family-ledger --file copy.sql
     node tools/worker-copy.js verify <export.json> <d1-export.sql>    every tab, row and cell the same; exit 1 and the first differences if not
   The d1 export is `wrangler d1 export family-ledger --remote --output d1-export.sql`: loaded into a local D1 (miniflare) and read back the
   way the Worker reads it (dump), so the proof reads D1 as the site will. The parity test
   (tools/worker-test.js) runs both halves on the made-up Ledger every CI run. */
'use strict';
const fs = require('fs');
const mods = async () => [await import('../worker/src/schema.mjs'), await import('../worker/src/store.mjs')];

const lit = v => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'");
const cellIn = v => (v && typeof v === 'object' && !Array.isArray(v) && '$d' in v ? new Date(v.$d) : v);

/* THE STATEMENTS that make D1 hold the export: every tab as the store writes it (schema.mjs colsOf, store.mjs enc), its header row in
   _tabs, the script properties in _props. Row numbers are the sheet's own (an empty row keeps its number). */
async function sql(exp) {
  const [S, T] = await mods(), out = S.SYSTEM_SQL.map(s => s + ';');
  Object.keys(exp.tabs || {}).sort().forEach(name => {
    const rows = exp.tabs[name].map(r => r.map(cellIn)), head = rows[0] || [];
    const width = rows.reduce((m, r) => Math.max(m, r.length), 0), cols = S.colsOf(head, width), tb = S.q(S.table(name));
    out.push('DROP TABLE IF EXISTS ' + tb + ';', S.tableSql(name, cols) + ';');
    rows.slice(1).forEach((r, k) => {
      const types = {}, vals = cols.map((c, j) => { const [v, t] = T.enc(r[j]); if (t) types[c] = t; return lit(v); });
      if (vals.every(v => v === 'NULL')) return;
      out.push('INSERT INTO ' + tb + ' (_row, _t' + cols.map(c => ', ' + S.q(c)).join('') + ') VALUES (' + (k + 2) + ', '
        + lit(Object.keys(types).length ? JSON.stringify(types) : null) + ', ' + vals.join(', ') + ');');
    });
    out.push('INSERT OR REPLACE INTO _tabs (name, headers, rows, cols) VALUES (' + [name, JSON.stringify(head.map(h => (h == null ? '' : String(h)))), rows.length, JSON.stringify(cols)].map(lit).join(', ') + ');');
  });
  Object.keys(exp.props || {}).sort().forEach(k => out.push('INSERT OR REPLACE INTO _props (k, v) VALUES (' + lit(k) + ', ' + lit(String(exp.props[k])) + ');'));
  out.push("UPDATE _meta SET v = v + 1 WHERE k = 'v';");
  return out.join('\n') + '\n';
}

/* WHAT D1 HOLDS, back as an export: { tabs, props } from the rows of _tabs, each t_<tab> and _props (db: a D1 binding, or rows given). */
async function dump(db) {
  const [S, T] = await mods(), tabs = {};
  const meta = (await db.prepare('SELECT name, headers, rows, cols FROM _tabs ORDER BY name').all()).results;
  for (const m of meta) {
    const cols = JSON.parse(m.cols), rows = Array.from({ length: m.rows }, () => []);
    if (m.rows) rows[0] = JSON.parse(m.headers);
    (await db.prepare('SELECT * FROM ' + S.q(S.table(m.name)) + ' ORDER BY _row').all()).results.forEach(rec => {
      const ty = rec._t ? JSON.parse(rec._t) : {};
      if (rec._row >= 2 && rec._row <= m.rows) rows[rec._row - 1] = cols.map(c => T.dec(rec[c], ty[c]));
    });
    tabs[m.name] = rows;
  }
  const props = {}; (await db.prepare('SELECT k, v FROM _props').all()).results.forEach(r => { props[r.k] = r.v; });
  return { tabs, props };
}

/* ROW FOR ROW: the same tabs, each the same number of rows, each cell the same once a missing cell is '' and a date its instant; the
   same script properties. [] when equal, else the first differences in words. */
const isDate = v => Object.prototype.toString.call(v) === '[object Date]';
const norm = v => { v = cellIn(v); if (v === undefined || v === null) return ''; if (isDate(v)) return 'D' + v.getTime(); if (typeof v === 'boolean') return 'B' + v; return typeof v === 'number' ? 'N' + v : 'S' + v; };
const rowKey = r => { const a = (r || []).map(norm); while (a.length && a[a.length - 1] === 'S') a.pop(); return JSON.stringify(a.map(x => (x === 'S' ? '' : x))); };
function verify(a, b, max) {
  const out = [], names = Array.from(new Set(Object.keys(a.tabs || {}).concat(Object.keys(b.tabs || {})))).sort();
  names.forEach(n => {
    const x = (a.tabs || {})[n], y = (b.tabs || {})[n];
    if (!x || !y) { out.push('tab ' + n + ' only in the ' + (x ? 'first' : 'second')); return; }
    const trim = rows => { const r = rows.slice(); while (r.length && rowKey(r[r.length - 1]) === '[]') r.pop(); return r; };
    const X = trim(x), Y = trim(y);
    if (X.length !== Y.length) out.push(n + ': ' + X.length + ' rows against ' + Y.length);
    for (let i = 0; i < Math.min(X.length, Y.length); i++) if (rowKey(X[i]) !== rowKey(Y[i])) out.push(n + ' row ' + (i + 1) + ': ' + rowKey(X[i]).slice(0, 160) + ' against ' + rowKey(Y[i]).slice(0, 160));
  });
  const pk = Array.from(new Set(Object.keys(a.props || {}).concat(Object.keys(b.props || {})))).sort();
  pk.forEach(k => { if (String((a.props || {})[k]) !== String((b.props || {})[k])) out.push('script property ' + k + ' differs: ' + String((a.props || {})[k]).slice(0, 80) + ' against ' + String((b.props || {})[k]).slice(0, 80)); });
  return out.slice(0, max || 20);
}

/* A D1 OF ITS OWN (miniflare, no network, no account), holding `text` (SQL), read back by dump(); then disposed. */
async function local(texts, fn) {
  const { Miniflare } = require('miniflare');
  const mf = new Miniflare({ modules: true, script: 'export default { fetch: () => new Response("") }', d1Databases: ['DB'] });
  try { const db = await mf.getD1Database('DB'); for (const t of texts) await execAll(db, t); return await fn(db); } finally { await mf.dispose(); }
}
/* THE STATEMENTS OF AN SQL TEXT, split at each ; outside a quoted string or name. */
function statements(text) {
  const out = []; let cur = '', qch = '';
  for (const ch of String(text)) {
    if (qch) { if (ch === qch) qch = ''; cur += ch; continue; }
    if (ch === "'" || ch === '"') { qch = ch; cur += ch; continue; }
    if (ch === ';') { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(Boolean);
}
/* EVERY STATEMENT OF A FILE, one a line as sql() and wrangler's export write them, in batches (D1's exec takes no bound values). */
async function execAll(db, text) {
  const lines = statements(text).filter(s => s && !/^--/.test(s) && !/^PRAGMA/i.test(s) && !/^(BEGIN|COMMIT)/i.test(s));
  for (let i = 0; i < lines.length; i += 200) await db.batch(lines.slice(i, i + 200).map(s => db.prepare(s)));
}

module.exports = { sql, dump, verify, local, execAll };
if (require.main === module) (async () => {
  const [cmd, f, g] = process.argv.slice(2), J = p => JSON.parse(fs.readFileSync(p, 'utf8'));
  if (cmd === 'sql') process.stdout.write(await sql(J(f)));
  else if (cmd === 'verify') { const d = verify(J(f), await local([fs.readFileSync(g, 'utf8')], dump)); d.forEach(x => console.error('differs: ' + x)); console.log(d.length ? 'NOT the same' : 'the same, row for row'); process.exit(d.length ? 1 : 0); }
  else { console.error('usage: worker-copy.js sql <export.json> | verify <export.json> <d1-dump.json>'); process.exit(2); }
})().catch(e => { console.error(e); process.exit(1); });
