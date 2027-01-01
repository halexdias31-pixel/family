/* @family. — tools/checks/figs-ids-once.js A PACK'S NEW FIGURES' IDS KEPT ONCE (1 Jan, drain 53170087280: figures were 30-98 s of each
   45-144 s call; a machine import makes each new figure through DriveApp, and its id was then kept alone, a cache write, a cache removal and
   an id-tab append a figure). Run as the backend runs (backend/library-figs.gs figsOutMany_, the machine door's FIGS_BY_DRIVE_, Drive faked):
   three new figures make three files and their ids are kept in one figsIdsSay_, all three in it. Planted: each id kept alone. because: owner */
'use strict';
function faults(plant) {
  const files = {}, cache = {}, out = [];
  const file = (n, v) => ({ getId: () => 'id-' + n, getBlob: () => ({ getDataAsString: () => v }), setTrashed() { delete files[n]; } });
  const folder = { getId: () => 'F', createFile: (n, v) => { files[n] = v; return file(n, v); } };
  const B = require('../lib/backend-vm.js').load({ at: true, google: {
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; }, put: (k, v) => { cache[k] = v; }, putAll: o => Object.assign(cache, o), remove: k => { delete cache[k]; }, removeAll: ks => ks.forEach(k => delete cache[k]) }) },
    Utilities: Object.assign({}, require('../lib/backend-vm.js').utilities || {}, { DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }, computeDigest: (a, t) => Array.from(require('crypto').createHash('sha256').update(String(t)).digest()), base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64') }),
    __figsFolder: folder, DriveApp: { getFolderById: () => folder, createFolder: () => folder } } });
  const $ = c => B.$('(() => {' + c + '})()');
  $('figsFolder_ = () => __figsFolder; figsSheet_ = () => null; figsIdTabAll_ = () => ({}); figsNamed_ = hs => Object.fromEntries(hs.map(h => [h, false])); FIGS_BY_DRIVE_ = true; globalThis.__said = []; const say = figsIdsSay_; figsIdsSay_ = m => { __said.push(Object.keys(m).length); };');
  if (plant) $('const n = figsFileNew_; figsFileNew_ = f => n(f);');
  const w = ['A', 'B', 'C'].map(c => JSON.stringify({ q: '<img src="data:image/png;base64,' + c.repeat(400) + '">' }));
  const r = JSON.parse($('FIGS_MEM_ = {}; const o = figsOutMany_(' + JSON.stringify(w) + '); return JSON.stringify({ moved: o.filter((t, i) => t !== ' + JSON.stringify(w) + '[i]).length, said: __said });'));
  if (r.moved !== 3 || Object.keys(files).length !== 3) out.push('the three new figures were not all kept as files (' + r.moved + ' moved)');
  if (r.said.join() !== '3') out.push('the new files\' ids were kept in ' + r.said.length + ' writes (' + r.said.join(', ') + '), not one of three');
  return out;
}
module.exports = { fail: 'each new figure\'s id is kept alone', pass: 'a pack\'s new figures\' ids are kept in one write', run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'each id kept alone', p: 'alone' }] };
if (require.main === module) { const f = faults(); if (!faults('alone').length) f.push('plant not caught');
  f.forEach(x => console.error('figs-ids-once: ' + x)); console.log('figs-ids-once: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
