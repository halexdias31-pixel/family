/* @family. — tools/checks/figs-resent.js A RE-SENT FIGURE COSTS NO FETCH (1 Jan: cancelled papers runs sent their packs again, and each figure
   the cache had forgotten was looked for by a Drive search fetch). backend/library-figs.gs figsOutMany_ in the backend's vm, the cache empty
   and the Figures book's id tab holding all three figures: no fetch, no file made, every figure referenced. Planted: the id tab not asked. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const LF = () => fs.readFileSync(path.join(__dirname, '..', '..', 'backend', 'library-figs.gs'), 'utf8');
function run(t, tracked, plant) {
  const out = [], c = { fetch: 0, made: 0 };
  const folder = { isTrashed: () => false, getId: () => 'F', createFile: () => { c.made++; throw new Error('no'); }, getFilesByName: () => ({ hasNext: () => false }) };
  const C = {}, cache = { get: k => C[k] || null, getAll: ks => Object.fromEntries(ks.filter(k => k in C).map(k => [k, C[k]])), put: (k, v) => { C[k] = v; }, putAll: o => Object.assign(C, o), remove() {} };
  const B = require('../lib/backend-vm.js').load({ at: true, console: { log() {}, warn() {}, error() {} }, src: plant ? { 'library-figs.gs': plant.src() } : {}, google: {
    DriveApp: { getFolderById: () => folder, createFolder: () => folder }, ScriptApp: { getOAuthToken: () => 't' },
    UrlFetchApp: { fetch: () => { c.fetch++; return { getResponseCode: () => 200, getContentText: () => '{"files":[]}' }; }, fetchAll: rs => { c.fetch += rs.length; return rs.map(() => ({ getResponseCode: () => 500, getContentText: () => '' })); } },
    CacheService: { getScriptCache: () => cache, getUserCache: () => cache },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, s) => Array.from(require('crypto').createHash('sha256').update(String(s)).digest()), base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64') } } });
  const svg = k => '<svg viewBox="0 0 10 10">' + ('<line x1="' + k + '" y1="0" x2="10" y2="10"/>').repeat(10) + '</svg>';
  const words = [1, 2, 3].map(k => JSON.stringify({ html: '<p>Q' + k + '</p>' + svg(k) }));
  B.__W = words;
  B.$("figsSheet_ = () => null; quotaUse_ = () => {}; figsIdsSay_ = () => {}; globalThis.__T = {}; __W.forEach(w => { const sp = figsSplit_(w, figsHash_); Object.keys(sp.figs).forEach(h => { __T[h] = 'id-' + h; }); }); figsIdTabAll_ = () => __T;");
  let got; try { got = B.$('figsOutMany_(__W)'); } catch (e) { return ['figsOutMany_ threw: ' + e.message]; }
  if (c.fetch || c.made) out.push('three figures the id tab holds, sent again, cost ' + c.fetch + ' fetch(es) and ' + c.made + ' file(s) (none)');
  if (got.some(w => /<svg viewBox/.test(w))) out.push('a held figure sent again was not referenced');
  return out;
}
module.exports = { run, fail: 'a re-sent figure costs fetches', pass: 'a re-sent figure the id tab holds costs no fetch',
  breaks: [{ what: 'the id tab not asked', src: () => LF().replace('rest.some(h => !at[h]) ? figsIdTabAll_() : {}', '{}') }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('figs-resent: ' + x)); const m = module.exports.breaks.filter(b => !run(null, null, b).length); m.forEach(b => console.error('figs-resent: break not caught: ' + b.what)); console.log('figs-resent: ' + (o.length || m.length ? 'FAIL' : 'ok')); process.exit(o.length || m.length ? 1 : 0); }
