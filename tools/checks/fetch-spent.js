/* @family. — tools/checks/fetch-spent.js THE DAY'S FETCHES SPENT, NO CALL WAITS AGAIN (live, 1 Jan: Google's "Service invoked too many times
   for one day: urlfetch" took ~9.5 s to come back each time; every read of the site paid it twice over and guests' answers waited 40 s
   unmarked). Run as Apps Script runs it (tools/lib/backend-vm.js): once one fetch is refused so, the next urlFetch_ and urlFetchAll_ fail at
   once without asking Google; only the fetches Google made are counted, each by its host. It is kept at most an hour, so Google's new day is found. Planted: kept six hours; the refusal not kept (every call asks, and waits, again); a refused fetch counted.
   because: should.now */
'use strict';
const fs = require('fs'), path = require('path');
const FS = () => fs.readFileSync(path.join(__dirname, '..', '..', 'backend', 'fetch-site.gs'), 'utf8');
function faults(src) {
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2027, 0, 1, 10, 0), src: src || {} }), out = [];
  B.$(`(() => { globalThis.__asked = 0; globalThis.__kinds = {}; globalThis.__ttl = 0; const C = {}; quotaUse_ = (k, n) => { __kinds[k] = (__kinds[k] || 0) + n; };
    payloadCache_ = () => ({ get: k => (k in C ? C[k] : null), put: (k, v, ttl) => { C[k] = v; globalThis.__ttl = ttl; } });
    UrlFetchApp = { fetch: () => { __asked++; throw new Error('Service invoked too many times for one day: urlfetch.'); }, fetchAll: r => { __asked++; throw new Error('Service invoked too many times for one day: urlfetch.'); } }; })()`);
  const tries = ["urlFetch_('https://a.example/x')", "urlFetch_('https://b.example/y', {})", "urlFetchAll_([{ url: 'https://c.example/z' }])"];
  tries.forEach(t => { try { B.$(t); out.push(t + ' did not fail'); } catch (e) { /* refused, as it must be */ } });
  const asked = B.$('__asked'); if (asked !== 1) out.push('Google was asked ' + asked + ' times after refusing the day\'s fetches (once: each ask waits ~9.5 s)');
  const ttl = B.$('__ttl'); if (!(ttl > 0 && ttl <= 3600)) out.push('the refusal is kept ' + ttl + ' s: past an hour, fetches stay refused here long after Google\'s day has turned');
  const k = B.$('__kinds'); if (k.fetches || k['fetch a.example']) out.push('a fetch Google refused was counted (' + (k.fetches || 0) + '): `?quota=1` read 125% of the day');
  /* ONLY THE FETCHES GOOGLE MADE COUNTED, each by its host (fetch-site.gs fetchCount_) */
  B.$("(() => { __kinds = {}; payloadCache_ = () => ({ get: () => null, put() {} }); UrlFetchApp = { fetch: () => ({ getResponseCode: () => 200 }), fetchAll: r => r.map(() => ({ getResponseCode: () => 200 })) }; })()");
  B.$("urlFetch_('https://d.example/x'); urlFetchAll_([{ url: 'https://d.example/y' }, { url: 'https://e.example/z' }])");
  const m = B.$('__kinds'); if (m.fetches !== 3 || m['fetch d.example'] !== 2 || m['fetch e.example'] !== 1) out.push('three fetches made were counted as ' + JSON.stringify(m) + ' (3, by host)');
  return out;
}
const BREAKS = [{ what: 'a refused fetch counted', src: () => ({ 'fetch-site.gs': FS().replace("))) return; quotaUse_('fetches', hosts.length);", "))) {} quotaUse_('fetches', hosts.length);").replace("const hs = [fetchHost_(url)]; if (typeof fetchSpentGate_ === 'function') fetchSpentGate_(hs);", "const hs = [fetchHost_(url)]; quotaUse_('fetches', 1); if (typeof fetchSpentGate_ === 'function') fetchSpentGate_(hs);") }) }, { what: 'the refusal kept the cache\'s six hours', src: () => ({ 'fetch-site.gs': FS().replace('FETCH_SPENT_.keepS);', 'CORE_.cacheS);') }) }, { what: 'the refusal not kept', src: () => ({ 'fetch-site.gs': FS().replace("try { payloadCache_().put(FETCH_SPENT_.key", "try { (() => ({ put() {} }))().put(FETCH_SPENT_.key") }) }];
module.exports = { fail: "a spent day's fetches still wait on Google", pass: "once the day's fetches are spent every later one fails at once",
  run: (t, tr, p) => faults(p && p.src ? p.src() : null), breaks: BREAKS };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('fetch-spent: ' + x));
  const missed = BREAKS.filter(b => !faults(b.src()).length); missed.forEach(b => console.error('fetch-spent: planted break not caught: ' + b.what));
  console.log('fetch-spent: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0); }
