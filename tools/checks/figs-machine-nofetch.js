/* @family. — tools/checks/figs-machine-nofetch.js A MACHINE IMPORT'S FIGURES SPEND NO URLFETCH (1 Jan: the papers run's fetches spent the
   day's quota and visitors' reads failed; the machine door sets FIGS_BY_DRIVE_, and the by-name search was still a fetch a pack). Run as the
   backend runs (backend/library-figs.gs figsOutMany_, Drive faked): new figures under FIGS_BY_DRIVE_ are made through DriveApp, each read back
   whole, with no urlFetch_ at all. Planted: the by-name search asked. because: owner (1 Jan choice) */
'use strict';
function faults(plant) {
  const files = {}, cache = {}, out = []; let reads = 0;
  const file = (n, v) => ({ getId: () => 'id-' + n, getBlob: () => ({ getDataAsString: () => { reads++; return v; } }), setTrashed() { delete files[n]; } });
  const folder = { getId: () => 'F', createFile: (n, v) => { files[n] = v; return file(n, v); } };
  const B = require('../lib/backend-vm.js').load({ at: true, google: {
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; }, put: (k, v) => { cache[k] = v; }, putAll: o => Object.assign(cache, o), remove: k => { delete cache[k]; }, removeAll: ks => ks.forEach(k => delete cache[k]) }) },
    Utilities: Object.assign({}, require('../lib/backend-vm.js').utilities || {}, { DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }, computeDigest: (a, t) => Array.from(require('crypto').createHash('sha256').update(String(t)).digest()), base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64') }),
    __figsFolder: folder, DriveApp: { getFolderById: () => folder, createFolder: () => folder } } });
  const $ = c => B.$('(() => {' + c + '})()');
  $('figsFolder_ = () => __figsFolder; figsSheet_ = () => null; figsIdTabAll_ = () => ({}); figsIdsSay_ = () => {}; globalThis.__fetch = 0; urlFetch_ = () => { __fetch++; return { getResponseCode: () => 500 }; }; urlFetchAll_ = l => { __fetch += l.length; return []; }; ScriptApp = { getOAuthToken: () => "t" }; FIGS_BY_DRIVE_ = true;');
  if (plant) $('const m = figsOutMany_Of_; figsOutMany_Of_ = l => { figsNamed_(["x"]); return m(l); };');
  const w = ['A', 'B'].map(c => JSON.stringify({ q: '<img src="data:image/png;base64,' + c.repeat(400) + '">' }));
  const r = JSON.parse($('FIGS_MEM_ = {}; const o = figsOutMany_(' + JSON.stringify(w) + '); return JSON.stringify({ moved: o.filter((t, i) => t !== ' + JSON.stringify(w) + '[i]).length, fetch: __fetch });'));
  if (r.fetch) out.push('a machine import\'s figures made ' + r.fetch + ' UrlFetch call(s)');
  if (r.moved !== 2 || Object.keys(files).length !== 2) out.push('the new figures were not made as DriveApp files (' + r.moved + ' moved)');
  if (reads < 2) out.push('a new figure was referenced without reading its file back');
  return out;
}
module.exports = { fail: 'a machine import\'s figures spend UrlFetch', pass: 'a machine import\'s figures spend no UrlFetch, each read back', run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the by-name search asked', p: 'search' }] };
if (require.main === module) { const f = faults(); if (!faults('search').length) f.push('plant not caught');
  f.forEach(x => console.error('figs-machine-nofetch: ' + x)); console.log('figs-machine-nofetch: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
