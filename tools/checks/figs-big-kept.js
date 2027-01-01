/* @family. — tools/checks/figs-big-kept.js A BIG PICTURE IS FETCHED ONCE, NOT AT EVERY VIEW (1 Jan: the day's UrlFetch quota ran out; a picture
   over one cache value was never kept, so each view of its question fetched it from Drive again, one fetch a picture a view, every walk and
   every visitor). backend/library-figs.gs figsResolve_ in the backend's vm, the cache a real store with Google's value limit: a picture over
   CACHE_CHUNK asked twice is fetched once. Planted: the big picture left out of the cache, as before. because: should.now+should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const LF = () => fs.readFileSync(path.join(__dirname, '..', '..', 'backend', 'library-figs.gs'), 'utf8');
function run(t, tracked, plant) {
  const out = [], c = { reqs: 0 }, store = {}, C = {};
  const cache = { getAll: ks => Object.fromEntries(ks.filter(k => k in C).map(k => [k, C[k]])), putAll: o => { Object.keys(o).forEach(k => { if (String(o[k]).length > 100000) throw new Error('value too big'); C[k] = o[k]; }); }, get: k => (k in C ? C[k] : null), put: (k, v) => { C[k] = v; } };
  const B = require('../lib/backend-vm.js').load({ console: { log() {}, warn() {}, error() {} }, src: plant ? { 'library-figs.gs': plant.src() } : {}, google: {
    UrlFetchApp: { fetchAll: rs => { c.reqs += rs.length; return rs.map(r => { const id = r.url.split('/files/')[1].split('?')[0]; return { getResponseCode: () => 200, getContentText: () => store[id] }; }); } },
    DriveApp: { getFileById: id => ({ getBlob: () => ({ getDataAsString: () => store[id] }) }) }, ScriptApp: { getOAuthToken: () => 'tok' },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, s) => Array.from(require('crypto').createHash('sha256').update(String(s)).digest()),
      base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64') } } });
  const b64 = 'QUJD'.repeat(60000), h = B.$('figsHash_(' + JSON.stringify(b64) + ')'); store.f0 = 'png:' + b64;
  B.__C = cache; B.__IDS = { [h]: 'f0' };
  B.$("rowCache_ = () => __C; figsSheet_ = () => null; figsIdsOf_ = () => __IDS; figsFileIn_ = () => null; quotaUse_ = () => {};");
  for (let i = 0; i < 2; i++) { B.$('FIGS_MEM_ = {}'); let got; try { got = JSON.parse(B.$('JSON.stringify(figsResolve_([' + JSON.stringify(h) + ']))')); } catch (e) { return ['figsResolve_ threw: ' + e.message]; } if (!got[h] || got[h].b64 !== b64) out.push('the big picture did not come back whole (view ' + (i + 1) + ')'); }
  if (c.reqs !== 1) out.push('a picture over one cache value was fetched ' + c.reqs + ' times for two views (once: every view is a fetch of the day\'s quota)');
  return out;
}
module.exports = { run, fail: 'a big picture is fetched at every view', pass: 'a big picture is fetched once and kept in pieces',
  breaks: [{ what: 'the big picture left out of the cache, as before', src: () => LF().replace("libCacheChunks_(bigs, 'fgb:' + k.slice('fg:'.length), put[k]); delete put[k];", 'delete put[k];') }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('figs-big-kept: ' + x)); const m = module.exports.breaks.filter(b => !run(null, null, b).length); m.forEach(b => console.error('figs-big-kept: break not caught: ' + b.what)); console.log('figs-big-kept: ' + (o.length || m.length ? 'FAIL' : 'ok')); process.exit(o.length || m.length ? 1 : 0); }
