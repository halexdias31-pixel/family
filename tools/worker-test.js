#!/usr/bin/env node
/* @family. — tools/worker-test.js THE WORKER ANSWERS AS APPS SCRIPT ANSWERS (owner, 8 Dec: Cloudflare Workers + D1, phase 1; docs/cloudflare-plan.md).
   One made-up Ledger (tools/lib/worker-fixture.js) is put in two places: an in-memory spreadsheet run by Apps Script's own loading of
   backend/*.gs (tools/lib/backend-vm.js load() and book(), as every backend check runs it), and a local D1 behind the Worker in miniflare
   (worker/src/index.mjs; no network, no Cloudflare account), the D1 filled by the copy (tools/worker-copy.js sql) and proven the same row for
   row first. Then the front end's real calls (CALLS: each as js/store.js, js/sign.js, js/view.js, js/learn.js send it) are made to both, in
   order, and every reply must be the same text; at the end the two Ledgers must be the same row for row, and so must the script properties
   and the mail each would send. Run by tools/checks/worker-parity.js; alone: node tools/worker-test.js. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const PLANT = process.env.WORKER_TEST_PLANT || '';   /* tools/checks/worker-parity.js's planted breaks: copy, clock, race */
const BV = require('./lib/backend-vm.js'), F = require('./lib/worker-fixture.js'), C = require('./worker-copy.js');

/* THE CALLS, in order; `$token` is the session the last sign-in answered with. The shapes are the front end's own. */
const U = F.USERS;
const CALLS = [
  ['GET', { ping: '1' }, 'keep-awake ping (core.gs keepWarm)'],
  ['GET', { _: '1' }, 'a guest opens the site (js/store.js load)'],
  ['POST', { action: 'verifyLogin', probe: true, email: U.tutor.handle, name: U.tutor.handle }, 'sign-in probe as the name is typed (js/sign.js)'],
  ['POST', { action: 'verifyLogin', email: U.tutor.handle + '@x.invalid', name: U.tutor.handle + '@x.invalid', pin: '0000' }, 'a wrong PIN'],
  ['POST', { action: 'verifyLogin', email: U.tutor.handle + '@x.invalid', name: U.tutor.handle + '@x.invalid', pin: F.PIN }, 'sign in: the plain PIN is hashed with PIN_PEPPER (a write)'],
  ['GET', { person: U.tutor.personId, token: '$token', asks: '1', _: '2' }, 'the signed-in open with its asks (js/store.js)'],
  ['POST', { action: 'item', door: 'save', item: 'todo', personId: U.tutor.personId, base: '', todo: JSON.stringify({ lists: [{ name: 'Docket', tasks: [{ title: 'Mark homework' }] }] }), token: '$token' }, 'a Docket save (js/view.js docketImport)'],
  ['POST', { action: 'item', door: 'save', item: 'todo', personId: U.tutor.personId, base: '$base', todo: JSON.stringify({ lists: [{ name: 'Docket', tasks: [{ title: 'Mark homework' }] }] }), token: '$token' }, 'the same save on the base the stale reply gave'],
  ['POST', { action: 'item', door: 'save', item: 'attempt', personId: U.tutor.personId, sent: 1, items: [{ id: 's1', key: 'q1', answer: '42', verdict: 'right', at: 1, label: 'Q1' }], token: '$token' }, 'an answer sent (js/view.js done_)'],
  ['POST', { action: 'item', door: 'save', item: 'pin', personId: U.tutor.personId, currentPin: F.PIN, newPin: '2468', token: '$token' }, 'change PIN (js/sign.js)'],
  ['POST', { action: 'verifyLogin', email: U.tutor.handle + '@x.invalid', name: U.tutor.handle + '@x.invalid', pin: '2468' }, 'sign in with the new PIN'],
  ['POST', { action: 'clientError', personId: '', what: 'load: made-up', at: '#home', ua: 'test' }, 'a page error reported (js/store.js)'],
  ['POST', { action: 'nope' }, 'an unknown action'],
  ['GET', { docket: '', token: '$token' }, "the owner's plain-text Docket"],
  ['POST', { action: 'item', door: 'get', kind: 'question', ids: ['q:r7', 'q:r1150', 'q:nope'] }, 'library rows by id (js/learn.js; a long tab read a block at a time)'],
  ['POST', { action: 'item', door: 'get', kind: 'question', ids: ['q:r600'] }, 'another library row'],
];

/* WHAT A REPLY HANDS THE NEXT CALL: its session token and a Docket's base, as the front end keeps them. */
const said = (text, k) => { try { const d = JSON.parse(text); return d && d[k] || ''; } catch (e) { return ''; } };
const fill = (o, v) => JSON.parse(JSON.stringify(o).replace(/"\$(token|base)"/g, (m, k) => JSON.stringify(v[k] || '')));

/* THE APPS SCRIPT SIDE: backend-vm's load() over book(), with worker/src/google.mjs's services (the same fixed ids, clock and properties). */
async function gasSide(google, tabs, reuse, plant) {
  const bk = BV.book(), props = new Map(Object.entries(F.PROPS)), outbox = [], cache = new Map();
  const mk = (n, rows) => { const s = bk.sheet(n, rows); s.getName = () => n; s.setFrozenRows = () => s; s.getMaxColumns = () => Math.max(26, s.getLastColumn());
    s.getMaxRows = () => Math.max(1000, s.getLastRow()); s.insertColumnsAfter = () => s; s.insertRowsAfter = () => s; s.setName = m => { delete bk.tabs[n]; bk.tabs[m] = s; n = m; return s; }; bk.tabs[n] = s; return s; };
  Object.entries(tabs).forEach(([n, v]) => mk(n, v.map(r => r.slice())));
  bk.ss.insertSheet = n => mk(n, []); bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getId = () => 'BOOK'; bk.ss.getName = () => 'Ledger';
  bk.ss.deleteSheet = s => { delete bk.tabs[s.getName()]; };
  let seq = 0, n = 0;
  const G = google({ book: { ss: bk.ss }, props, propsWrote: props, cache, outbox, uuid: () => '00000000-0000-4000-' + String(8000 + seq) + '-' + String(++n).padStart(12, '0') });
  /* A FRESH INSTANCE EACH CALL, as the Worker makes one each request; or, `reuse`, ONE INSTANCE FOR EVERY CALL, as a warm Apps Script may
     (tools/checks/request-fresh.js: the two must answer and write the same). `plant` runs in each instance once it is loaded. */
  let B = null;
  return {
    call: (method, o, i) => { seq = i; n = 0; if (!B || !reuse) { B = BV.load({ at: true, random: 0.5, google: G, console: { log() {}, error() {}, warn() {} } }); if (plant) B.$(plant); } return method === 'GET' ? B.doGet({ parameter: o }).getContent() : B.doPost({ parameter: {}, postData: { contents: JSON.stringify(o) } }).getContent(); },
    /* THE LEDGER CHANGED FROM ELSEWHERE between two requests (the owner editing the sheet, another instance): `f` given the book. */
    edit: f => f(bk),
    /* AND ITS CHANGE TRIGGER, as an edit by hand fires it (core.gs onSheetChange): run in the instance that answered last. */
    changed: () => { if (B) B.$('onSheetChange({})'); },
    state: () => ({ tabs: Object.fromEntries(Object.entries(bk.tabs).map(([k, s]) => [k, s.v])), props: Object.fromEntries(Array.from(props).filter(([, v]) => v !== null)), outbox }),
  };
}

async function main() {
  const out = [];
  if (!fs.existsSync(path.join(ROOT, 'worker/gen/backend.mjs'))) await require('./worker-build.js').run();
  const { google } = await import('../worker/src/google.mjs');
  const { Miniflare } = require('miniflare');
  const mf = new Miniflare({
    modules: true, scriptPath: path.join(ROOT, 'worker/src/index.mjs'), modulesRoot: ROOT,
    modulesRules: [{ type: 'ESModule', include: ['**/*.mjs'] }],
    d1Databases: ['DB'], compatibilityDate: '2025-11-01',
    bindings: { FIXED_AT: String(BV.AT + (PLANT === 'clock' ? 864e5 : 0)), FIXED_RANDOM: '0.5', FIXED_UUID: '1' },
  });
  try {
    const db = await mf.getD1Database('DB');
    /* THE COPY: the migration, then the made-up Ledger as worker-copy.js writes it; read back the same row for row. */
    const tabs = F.tabs();
    { const B0 = BV.load({ google: google({ book: { ss: null }, props: new Map(), cache: new Map(), outbox: [] }), console: { log() {} } }); tabs.lib_questions = F.libTab(B0.$); }
    const exp = { tabs, props: F.PROPS };
    await C.execAll(db, fs.readFileSync(path.join(ROOT, 'worker/migrations/0001_ledger.sql'), 'utf8'));
    let copy = await C.sql(exp);
    if (PLANT === 'copy') copy = copy.replace(/\nINSERT INTO "t_tasks"[^\n]*\n(?=INSERT OR REPLACE INTO _tabs)/, '\n');
    await C.execAll(db, copy);
    C.verify(exp, await C.dump(db)).forEach(d => out.push('the copy into D1 is not the same: ' + d));
    const gas = await gasSide(google, tabs);
    const vg = {}, vw = {};
    for (let i = 0; i < CALLS.length; i++) {
      const [method, o, what] = CALLS[i];
      const a = gas.call(method, fill(o, vg), i);
      const ow = fill(o, vw), url = 'http://worker.test/exec' + (method === 'GET' ? '?' + new URLSearchParams(ow) : '');
      const r = await mf.dispatchFetch(url, method === 'GET' ? { headers: { 'x-test-seq': String(i) } } : { method: 'POST', body: JSON.stringify(ow), headers: { 'content-type': 'text/plain', 'x-test-seq': String(i) } });
      const b = await r.text();
      if (process.env.WORKER_TEST_SAY) console.log(i, what, "=>", a.slice(0, 140));
      if (a !== b) out.push(what + ': the replies differ\n    apps script: ' + a.slice(0, 300) + '\n    worker:      ' + b.slice(0, 300));
      ['token', 'base'].forEach(k => { vg[k] = said(a, k) || vg[k]; vw[k] = said(b, k) || vw[k]; });
    }
    const st = gas.state(), wd = await C.dump(db);
    C.verify(st, wd).forEach(d => out.push('the Ledgers differ after the calls: ' + d));
    const mail = (await db.prepare('SELECT mail FROM _outbox ORDER BY id').all()).results.map(r => r.mail);
    if (JSON.stringify(mail) !== JSON.stringify(st.outbox.map(m => JSON.stringify(m)))) out.push('the mail differs: ' + mail.length + ' against ' + st.outbox.length);
    /* A WRITE ON A VERSION THAT HAS MOVED IS REFUSED, whole (store.mjs flush): the lost race Apps Script's lock prevented. */
    { const S = await import('../worker/src/store.mjs'), { Book } = await import('../worker/src/book.mjs');
      S.forget(); const snap = await S.snapshot(db, []), bk = new Book(snap), before = (await C.dump(db)).tabs.items.length;
      bk.sheet('items').appendRow(['RACE', 'made-up']);
      if (PLANT !== 'race') await db.prepare("UPDATE _meta SET v = v + 1 WHERE k = 'v'").run();
      const ok = await S.flush(db, snap, bk);
      if (ok || (await C.dump(db)).tabs.items.length !== before) out.push('a write on a Ledger another writer had changed was not refused'); }
    if (process.env.WORKER_TEST_SAY) console.log(JSON.stringify({ calls: CALLS.length, tabs: Object.keys(wd.tabs), mail: mail.length }));
  } finally { await mf.dispose(); }
  return out;
}
module.exports = { main, CALLS, gasSide, fill, said, U };
if (require.main === module) main().then(f => { f.forEach(x => console.error('worker: ' + x)); console.log('worker: ' + (f.length ? f.length + ' FAULT(S)' : CALLS.length + ' calls answered the same by Apps Script and the Worker; the Ledgers the same row for row'));
  process.exit(f.length ? 1 : 0); }, e => { console.error(e); process.exit(1); });
