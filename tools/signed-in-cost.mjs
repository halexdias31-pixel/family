/* @family. — tools/signed-in-cost.mjs THE SIGNED-IN OPEN, ON AN OWNER-SHAPED LEDGER (owner, 10 Dec: signed in, the site was slow): backend/*.gs
   in tools/lib/backend-vm.js over a made-up Ledger the owner's size (100 tasks, 1,189 reading rows, 4,000 answers, 24 people), the services
   worker/src/google.mjs gives. Signs in with `payload: 1` (js/sign.js) and says, as JSON: whether the reply carried the payload and its asks
   (so the page needs no second request), the sheet calls and cells it took, and its milliseconds. Read by tools/checks/signed-in-cost.js.
   `--plant <code>` runs code in the backend first (a planted break). No real name or id. */
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const BV = require('./lib/backend-vm.js'), F = require('./lib/worker-fixture.js'), OD = require('./fixtures/owner-docket.js');
const { google } = await import('../worker/src/google.mjs');
const plant = process.argv[2] === '--plant' ? process.argv[3] : '';
const tabs = F.tabs(), thing = (id, kind, words, fields) => [id, kind, JSON.stringify(words), '', '', '', JSON.stringify(fields)];
for (let i = 0; i < 20; i++) tabs.tasks.push(thing('PX' + i, 'person', 'Made' + i, { person_id: 'PX' + i, first_name: 'Made' + i, last_name: 'Up', handle: 'mu' + i }));
tabs.tasks.push(thing('owner_email', 'setting', 'owner_email', { key: 'owner_email', value: F.USERS.admin.handle + '@x.invalid' }));
for (let i = 0; i < 4000; i++) tabs.events_log.push(['2026-11-' + String(1 + i % 28).padStart(2, '0') + 'T10:00', F.USERS.admin.personId, 'entry', '', '', JSON.stringify({ person_id: F.USERS.admin.personId, key: 'q' + i, label: 'Q', answer: 'a', verdict: 'right', submitted_at: '2026-11-01T10:00' })]);
const bk = BV.book(), props = new Map(Object.entries(F.PROPS)), C = { calls: 0, cells: 0, svc: 0, pw: 0 };
let wrote = 0; /* writes to the book so far: the Ledger file's last-changed time (DriveApp, below) */
const mk = (n, rows) => { const s = bk.sheet(n, rows); s.getName = () => n; s.setFrozenRows = () => s; s.getMaxColumns = () => Math.max(26, s.getLastColumn());
  s.getMaxRows = () => Math.max(1000, s.getLastRow()); s.insertColumnsAfter = () => s; s.insertRowsAfter = () => s; s.setName = m => { delete bk.tabs[n]; bk.tabs[m] = s; n = m; return s; };
  const gr = s.getRange; s.getRange = (r, c, nr, nc) => { const g = gr(r, c, nr || 1, nc || 1), gv = g.getValues; g.getValues = () => { C.calls++; C.cells += (nr || 1) * (nc || 1); return gv(); };
    ['setValues', 'setValue'].forEach(f => { const w = g[f]; g[f] = (...a) => { wrote++; return w(...a); }; }); return g; };
  const ap = s.appendRow; s.appendRow = row => { wrote++; return ap(row); };
  bk.tabs[n] = s; return s; };
Object.entries(tabs).forEach(([n, v]) => mk(n, v.map(r => r.slice())));
bk.ss.insertSheet = n => mk(n, []); bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getId = () => 'BOOK'; bk.ss.getName = () => 'Ledger'; bk.ss.deleteSheet = s => { delete bk.tabs[s.getName()]; };
let u = 0; const cache = new Map(), G = google({ book: { ss: bk.ss }, props, propsWrote: props, cache, outbox: [], uuid: () => '00000000-0000-4000-8000-' + String(++u).padStart(12, '0') });
/* THE LEDGER FILE'S LAST-CHANGED TIME, as Drive says it (core.gs ledgerStamp_): moved by every write to the book, so a sign-in's own event row
   moves it as it does live. */
G.DriveApp = { getFileById: () => ({ getLastUpdated: () => { C.svc++; return new Date(BV.AT + wrote); } }) };
/* EVERY PROPERTY AND CACHE CALL counted too: each is a round trip inside Google, as a sheet call is. */
const counted = o => new Proxy(o, { get: (t, k) => { const v = t[k]; return typeof v !== 'function' ? v : (...a) => { C.svc++; if (/^(set|delete)Propert/.test(String(k))) C.pw++; /* a property write: 6-8 s each, live, on a crowded store (run 52800506474) */ const x = v.apply(t, a); return x && typeof x === 'object' && !Array.isArray(x) ? counted(x) : x; }; } });
['PropertiesService', 'CacheService', 'LockService', 'ScriptApp'].forEach(k => { if (G[k] && typeof G[k] === 'object') G[k] = counted(G[k]); });
const quiet = { log() {}, error() {}, warn() {} }, B = () => { const b = BV.load({ at: true, random: 0.5, google: G, console: quiet }); if (plant) b.$(plant); return b; };
/* the owner's Docket: the fixture's shapes, as served now, and 84 more */
const cell = OD.NOW_CELL(OD.CELL()); cell.lists[0].tasks.push(...OD.random(7, 84));
B().$('(c => { docketWrite_(' + JSON.stringify(F.USERS.admin.personId) + ', JSON.stringify(c)); })(' + JSON.stringify(cell) + ')');
const post = o => { C.calls = 0; C.cells = 0; C.svc = 0; C.pw = 0; const t = Date.now(), out = B().doPost({ parameter: {}, postData: { contents: JSON.stringify(o) } }).getContent(); return { ms: Date.now() - t, calls: C.calls, cells: C.cells, svc: C.svc, pw: C.pw, kb: Math.round(out.length / 1024), d: JSON.parse(out) }; };
const signIn = () => post({ action: 'verifyLogin', email: F.USERS.admin.handle, name: F.USERS.admin.handle, pin: F.PIN, payload: 1 });
const r = signIn(); cache.delete('LEDGER_STAMP'); /* a minute later: the stamp is looked up again */ const again = signIn(); /* the first on a cold cache; again as a phone signs in a second time, the caches warm */
/* A THEN B ON THE SAME WARM CACHES (coordinator, 28 Dec: a kept copy must never reach another person): a second person signs in right after */
const signB = () => post({ action: 'verifyLogin', email: F.USERS.tutor.handle, name: F.USERS.tutor.handle, pin: F.PIN, payload: 1 });
const b1 = signB(), a3 = signIn(); /* (B's first sign-in writes its own first rows: then A once more on those caches, and B again) */ const b = signB(), bp = b.d.payload || null;
const b1p = b1.d.payload || {}, diff = Object.keys(b1p).filter(k => !['cached', 'migrated', 'asks', 'entries'].includes(k) && JSON.stringify(b1p[k]) !== JSON.stringify((bp || {})[k]));
const aDock = JSON.stringify(((again.d.payload || {}).asks || {})['docket:fetch'] || ''), bText = JSON.stringify(bp || {});
const sameKey = B().$('payloadKey_({}, ' + JSON.stringify(F.USERS.admin.personId) + ') === payloadKey_({}, ' + JSON.stringify(F.USERS.tutor.personId) + ')');
const leak = sameKey ? 'two people keep their payloads under one key' : diff.length ? 'the second person was sent the first\'s ' + diff.join(', ') : !bp ? 'no payload for the second person' : bp.familyFor !== F.USERS.tutor.personId ? 'the second person was sent the payload of ' + (bp.familyFor === F.USERS.admin.personId ? 'the first' : 'nobody')
  : aDock.length > 200 && bText.includes(aDock) ? "the first person's Docket rode on the second's payload"
  : JSON.stringify(((a3.d.payload || {}).asks || {})['docket:fetch'] || '') !== aDock ? "the first person, signing in after the second, was sent another Docket" : '';
const p = r.d.payload || null, part = k => (p && p[k] ? Math.round(JSON.stringify(p[k]).length / 1024) : 0);
if (process.env.SIGNED_COST_DUMP) require("fs").writeFileSync(process.env.SIGNED_COST_DUMP, JSON.stringify(p));
process.stdout.write(JSON.stringify({ signedIn: !!r.d.success, payload: !!p, asks: p ? Object.keys(p.asks || {}).filter(k => p.asks[k] && p.asks[k].success) : [],
  forMe: !!p && p.familyFor === F.USERS.admin.personId, thingsRows: bk.tabs.tasks.v.length, ms: r.ms, calls: r.calls, cells: r.cells, svc: r.svc, pw: r.pw, kb: r.kb,
  answersKb: part("submissions"),  setupKb: part('setup'), againCalls: again.calls, againCells: again.cells, againSvc: again.svc, againPw: again.pw, againMs: again.ms, againKept: !!(again.d.payload && again.d.payload.cached), leak }));
