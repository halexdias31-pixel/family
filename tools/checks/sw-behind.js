/* @family. — tools/checks/sw-behind.js THE WORKER STAYS UNTIL THE FRESH COPY BEHIND A KEPT ONE IS IN (sw.js; 31 Dec, WebKit: "Service Worker context
   closed"): sw.js's fetch handler run in a sandbox for a file of the site: it answers from the kept copy at once, and hands the fetch of the
   fresh one to e.waitUntil. Planted: the waitUntil taken out. because: should.now */
'use strict';
const vm = require('vm');
const PLANTS = { gone: t => t.replace('  e.waitUntil(f.then(x => x.w).catch(() => {}));\n', ''),
  scan: t => t.replace("k.delete(q.url, { ignoreSearch: true }).then(() => k.put(q, c))", "k.keys().then(ks => Promise.all(ks.filter(x => new URL(x.url).pathname === new URL(q.url).pathname && x.url !== q.url).map(x => k.delete(x)))).then(() => k.put(q, c))") };
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0); let t = read('sw.js'); if (plant) t = PLANTS[plant](t);
  const L = {}, S = v => ({ then: f => { const r = f(v); return r && r.then ? r : S(r); }, catch: () => S(v) });
  let fetched = 0, scans = 0, puts = 0; const self = { location: { href: 'https://site.example/sw.js?v=1', origin: 'https://site.example' }, addEventListener: (k, f) => { L[k] = f; }, registration: {}, clients: {} };
  const box = { self, URL, caches: { match: () => S({ kept: 1 }), open: () => S({ keys: () => { scans++; return S([]); }, put: () => { puts++; return S(0); }, delete: () => S(0) }), keys: () => S([]) }, fetch: () => { fetched++; return S({ ok: true, type: 'basic', clone: () => ({}) }); }, Promise: { all: a => S(a) } };
  vm.runInNewContext(t, box); if (!L.fetch) return ['sw.js has no fetch handler'];
  let answered = null, kept = 0; L.fetch({ request: { method: 'GET', url: 'https://site.example/data/q/a.json', mode: 'cors' }, respondWith: p => { p.then(r => { answered = r; }); }, waitUntil: p => { kept++; } });
  const out = []; if (!answered || !answered.kept) out.push('a kept file was not answered from the kept copy'); if (!fetched) out.push('no fresh copy fetched behind the kept one');
  if (!puts) out.push('the fresh copy was not put in'); if (scans) out.push('a file put in read every key of the cache (' + scans + ' walks): every match waits behind it in WebKit');
  if (!kept) out.push('the fresh copy\'s fetch is not held by e.waitUntil: the worker may close with it open'); return out; }
module.exports = { run, fail: 'the worker can close with the fresh copy\'s fetch still open', pass: 'the worker answers from its copy and stays until the fresh one is in', breaks: [{ what: 'the waitUntil taken out', p: 'gone' }, { what: 'the whole cache read for each file', p: 'scan' }] };
