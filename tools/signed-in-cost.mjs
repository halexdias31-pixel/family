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
for (let i = 0; i < 20; i++) tabs.things.push(thing('PX' + i, 'person', 'Made' + i, { person_id: 'PX' + i, first_name: 'Made' + i, last_name: 'Up', handle: 'mu' + i }));
tabs.things.push(thing('owner_email', 'setting', 'owner_email', { key: 'owner_email', value: F.USERS.admin.handle + '@x.invalid' }));
for (let i = 0; i < 4000; i++) tabs.events_log.push(['2026-11-' + String(1 + i % 28).padStart(2, '0') + 'T10:00', F.USERS.admin.personId, 'submission', '', '', JSON.stringify({ person_id: F.USERS.admin.personId, key: 'q' + i, label: 'Q', answer: 'a', verdict: 'right', submitted_at: '2026-11-01T10:00' })]);
const bk = BV.book(), props = new Map(Object.entries(F.PROPS)), C = { calls: 0, cells: 0 };
const mk = (n, rows) => { const s = bk.sheet(n, rows); s.getName = () => n; s.setFrozenRows = () => s; s.getMaxColumns = () => Math.max(26, s.getLastColumn());
  s.getMaxRows = () => Math.max(1000, s.getLastRow()); s.insertColumnsAfter = () => s; s.insertRowsAfter = () => s; s.setName = m => { delete bk.tabs[n]; bk.tabs[m] = s; n = m; return s; };
  const gr = s.getRange; s.getRange = (r, c, nr, nc) => { const g = gr(r, c, nr || 1, nc || 1), gv = g.getValues; g.getValues = () => { C.calls++; C.cells += (nr || 1) * (nc || 1); return gv(); }; return g; };
  bk.tabs[n] = s; return s; };
Object.entries(tabs).forEach(([n, v]) => mk(n, v.map(r => r.slice())));
bk.ss.insertSheet = n => mk(n, []); bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getId = () => 'BOOK'; bk.ss.getName = () => 'Ledger'; bk.ss.deleteSheet = s => { delete bk.tabs[s.getName()]; };
let u = 0; const G = google({ book: { ss: bk.ss }, props, propsWrote: props, cache: new Map(), outbox: [], uuid: () => '00000000-0000-4000-8000-' + String(++u).padStart(12, '0') });
const quiet = { log() {}, error() {}, warn() {} }, B = () => { const b = BV.load({ at: true, random: 0.5, google: G, console: quiet }); if (plant) b.$(plant); return b; };
/* the owner's Docket: the fixture's shapes and 84 more, a reading plan of 1,189 chapters as rows (as the reading-rows job left them) */
const cell = OD.CELL(); cell.plans[0].parts = [['bible/web/01-genesis', 1, 1189]]; cell.lists[0].items.push(...OD.random(7, 84));
B().$('(c => { const o = readingRowsPure_(c); readingRowsWrite_(o.rows); docketWrite_(' + JSON.stringify(F.USERS.admin.personId) + ', JSON.stringify(o.cell)); })(' + JSON.stringify(cell) + ')');
const post = o => { C.calls = 0; C.cells = 0; const t = Date.now(), out = B().doPost({ parameter: {}, postData: { contents: JSON.stringify(o) } }).getContent(); return { ms: Date.now() - t, calls: C.calls, cells: C.cells, kb: Math.round(out.length / 1024), d: JSON.parse(out) }; };
const signIn = () => post({ action: 'verifyLogin', email: F.USERS.admin.handle, name: F.USERS.admin.handle, pin: F.PIN, payload: 1 });
const r = signIn(), again = signIn(); /* the first on a cold cache; again as a phone signs in a second time, the caches warm */
const p = r.d.payload || null, part = k => (p && p[k] ? Math.round(JSON.stringify(p[k]).length / 1024) : 0);
if (process.env.SIGNED_COST_DUMP) require("fs").writeFileSync(process.env.SIGNED_COST_DUMP, JSON.stringify(p));
process.stdout.write(JSON.stringify({ signedIn: !!r.d.success, payload: !!p, asks: p ? Object.keys(p.asks || {}).filter(k => p.asks[k] && p.asks[k].success) : [],
  forMe: !!p && p.familyFor === F.USERS.admin.personId, readingRows: bk.tabs.things.v.length, ms: r.ms, calls: r.calls, cells: r.cells, kb: r.kb,
  answersKb: part("submissions"),  setupKb: part('setup'), againCalls: again.calls, againCells: again.cells }));
