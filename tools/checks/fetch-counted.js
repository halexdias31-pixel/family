/* @family. — tools/checks/fetch-counted.js EVERY OUTSIDE CALL IS COUNTED (25 Dec: Apps Script's daily UrlFetch quota ran out while `?quota=1`
   said 0.4%, a few callers counted by hand): run as Apps Script runs it (tools/lib/backend-vm.js), urlFetch_ and urlFetchAll_ each add their
   requests to the day's 'fetches' (nightly.gs quotaUse_), so the report is the true use, and no caller counts again by hand.
   Planted: urlFetch_ uncounted; urlFetchAll_ counted as one. because: should.once */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({ at: Date.UTC(2026, 11, 25, 10, 0) }), out = [];
  const re = (fn, a, b) => B.$(fn + " = eval('(' + String(" + fn + ").replace(" + JSON.stringify(a) + ", " + JSON.stringify(b) + ") + ')')");
  B.$(`(() => { globalThis.__q = 0; quotaUse_ = (k, n) => { if (k === 'fetches') __q += n; };
    UrlFetchApp = { fetch: () => ({ getResponseCode: () => 200 }), fetchAll: r => r.map(() => ({ getResponseCode: () => 200 })) }; })()`);
  if (plant === 'one') re('urlFetch_', 'fetchCount_(hs); return r;', 'return r;');
  if (plant === 'all') re('urlFetchAll_', 'fetchCount_(hs); return rs;', 'fetchCount_(hs.slice(0, 1)); return rs;');
  B.$("urlFetch_('https://a.example'); urlFetch_('https://b.example', {}); urlFetchAll_([{ url: 'https://c.example' }, { url: 'https://d.example' }, { url: 'https://e.example' }]);");
  const n = B.$('__q');
  if (n !== 5) out.push('five outside requests counted as ' + n);
  const dir = path.join(__dirname, '..', '..', 'backend');
  fs.readdirSync(dir).filter(f => /\.gs$/.test(f) && f !== 'fetch-site.gs').forEach(f => { if (/quotaUse_\('fetches'/.test(fs.readFileSync(path.join(dir, f), 'utf8'))) out.push(f + ' counts fetches by hand (urlFetch_ counts them)'); });
  return out;
}
module.exports = {
  fail: 'an outside call is not counted in the quota report', pass: 'every urlFetch_ and urlFetchAll_ request is counted once in the quota report',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'urlFetch_ uncounted', p: 'one' }, { what: 'urlFetchAll_ counted as one', p: 'all' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('fetch-counted: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b.p).length); miss.forEach(b => console.error('fetch-counted: planted break not caught: ' + b.what));
  console.log('fetch-counted: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
