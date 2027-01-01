/* @family. — tools/checks/figs-machine-drive.js A MACHINE IMPORT'S NEW FIGURES NEVER SPEND THE DAY'S FETCHES (1 Jan: the papers run's 70,203 new
   rows uploaded and read back each new figure through UrlFetchApp, two fetches a figure, and spent the daily quota: every visitor's read of the
   site then waited ~9.5 s and failed). backend/library-figs.gs figsOutMany_ in the backend's vm with the machine door's flag on: three new
   figures are made through DriveApp and no fetch carries them. Planted: the flag not heeded. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const LF = () => fs.readFileSync(path.join(__dirname, '..', '..', 'backend', 'library-figs.gs'), 'utf8');
function run(t, tracked, plant) {
  const out = [], files = [], c = { made: 0, posts: 0 };
  const wrap = f => ({ isTrashed: () => false, setTrashed() {}, getBlob: () => ({ getDataAsString: () => f.text }), getId: () => 'id-' + f.name });
  const folder = { isTrashed: () => false, getId: () => 'F', createFile: (n, tx) => { c.made++; const f = { name: n, text: tx }; files.push(f); return wrap(f); }, getFilesByName: n => { const l = files.filter(f => f.name === n).map(wrap); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; } };
  const C = {}, cache = { get: k => C[k] || null, getAll: ks => Object.fromEntries(ks.filter(k => k in C).map(k => [k, C[k]])), put: (k, v) => { C[k] = v; }, putAll: o => Object.assign(C, o), remove: k => { delete C[k]; } };
  const B = require('../lib/backend-vm.js').load({ at: true, console: { log() {}, warn() {}, error() {} }, src: plant ? { 'library-figs.gs': plant.src() } : {}, google: {
    DriveApp: { getFolderById: () => folder, createFolder: () => folder, getFileById: id => wrap(files.find(f => 'id-' + f.name === id)) }, ScriptApp: { getOAuthToken: () => 't' },
    UrlFetchApp: { fetch: () => ({ getResponseCode: () => 200, getContentText: () => '{"files":[]}' }), fetchAll: rs => { c.posts += rs.filter(r => r.method === 'post').length; return rs.map(r => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ id: 'x' }) })); } },
    CacheService: { getScriptCache: () => cache, getUserCache: () => cache },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, s) => Array.from(require('crypto').createHash('sha256').update(String(s)).digest()), base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64') } } });
  B.$('figsSheet_ = () => null; figsIdsSay_ = () => {}; quotaUse_ = () => {}; FIGS_BY_DRIVE_ = true;');
  const svg = k => '<svg viewBox="0 0 10 10">' + ('<line x1="' + k + '" y1="0" x2="10" y2="10"/>').repeat(10) + '</svg>';
  let got; try { got = B.$('figsOutMany_(' + JSON.stringify([1, 2, 3].map(k => JSON.stringify({ html: '<p>Q' + k + '</p>' + svg(k) }))) + ')'); } catch (e) { return ['figsOutMany_ threw: ' + e.message]; }
  if (c.posts) out.push('a machine import uploaded ' + c.posts + ' new figure(s) through UrlFetchApp (the day\'s quota): DriveApp makes them');
  if (c.made !== 3 || got.some(w => /<svg viewBox/.test(w))) out.push('three new figures were not each made through DriveApp and referenced (' + c.made + ')');
  return out;
}
module.exports = { run, fail: "a machine import's figures spend the day's fetches", pass: "a machine import's new figures are made through DriveApp",
  breaks: [{ what: 'the flag not heeded', src: () => LF().replace('const fresh = FIGS_BY_DRIVE_ ? {} :', 'const fresh =') }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('figs-machine-drive: ' + x)); const m = module.exports.breaks.filter(b => !run(null, null, b).length); m.forEach(b => console.error('figs-machine-drive: break not caught: ' + b.what)); console.log('figs-machine-drive: ' + (o.length || m.length ? 'FAIL' : 'ok')); process.exit(o.length || m.length ? 1 : 0); }
