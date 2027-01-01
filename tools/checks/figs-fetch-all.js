/* @family. — tools/checks/figs-fetch-all.js A CALL'S PICTURE FILES FETCHED SIDE BY SIDE (live, 31 Dec, a get's `took`: figs 5-14 s of a cold get of
   20 questions, each file read one after another through DriveApp). backend/library-figs.gs figsById_ in the backend's vm, Drive stubbed: five
   kept pictures come in one UrlFetchApp.fetchAll and no DriveApp read; one that comes back wrong is read alone. Planted: each read alone. because: should.now */
'use strict';
function run(t, tracked, plant) {
  const out = [], c = { all: 0, reqs: 0, drive: 0 }, store = {};
  const B = require('../lib/backend-vm.js').load({ console: { log() {}, warn() {}, error() {} }, google: {
    UrlFetchApp: { fetchAll: rs => { if (plant) throw new Error('planted'); c.all++; c.reqs += rs.length; return rs.map(r => { const id = /files\/([^?]+)/.exec(r.url)[1]; return { getResponseCode: () => (id === 'f4' ? 500 : 200), getContentText: () => store[id] }; }); } },
    DriveApp: { getFileById: id => { c.drive++; return { getBlob: () => ({ getDataAsString: () => store[id] }) }; } },
    ScriptApp: { getOAuthToken: () => 'tok' },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, s) => Array.from(require('crypto').createHash('sha256').update(String(s)).digest()),
      base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64') } } });
  const b64 = [0, 1, 2, 3, 4].map(i => 'QUJD' + i + 'RUZH'), hs = JSON.parse(B.$('JSON.stringify(' + JSON.stringify(b64) + '.map(b => figsHash_(b)))'));
  hs.forEach((h, i) => { store['f' + i] = 'png:' + b64[i]; });
  B.__IDS = Object.fromEntries(hs.map((h, i) => [h, 'f' + i]));
  B.$("figsById_ = eval('(' + String(figsById_).split('figsIdsOf_(hs)').join('__IDS') + ')'); FIGS_MEM_ = {};");
  let got; try { got = JSON.parse(B.$('JSON.stringify(figsById_(' + JSON.stringify(hs) + '))')); } catch (e) { return ['figsById_ threw: ' + e.message]; }
  if (Object.keys(got).length !== 5) out.push('five kept pictures gave ' + Object.keys(got).length);
  if (c.all !== 1 || c.reqs !== 5) out.push('five pictures took ' + c.all + ' fetchAll call(s) of ' + c.reqs + ' (one call of five)');
  if (c.drive !== 1) out.push('DriveApp read ' + c.drive + ' file(s) alone, not only the one that came back wrong');
  return out;
}
module.exports = { run, fail: "a call's picture files are read one after another", pass: "a call's picture files are fetched side by side",
  breaks: [{ what: 'each read alone' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('figs-fetch-all: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
