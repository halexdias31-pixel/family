/* @family. — tools/checks/figs-deploy-drive.js A DEPLOY'S READS OF PICTURES NEVER SPEND THE DAY'S FETCHES (1 Jan: 14,406 Drive API fetches by 10:45, public-words.yml
   reading every public row as `device: 'deploy'`). Adapted from figs-fetch-all.js: (live, 31 Dec, a get's `took`: figs 5-14 s of a cold get of
   20 questions, each file read one after another through DriveApp). backend/library-figs.gs figsById_ in the backend's vm, Drive stubbed: five
   kept pictures come in one UrlFetchApp.fetchAll and no DriveApp read; one that comes back wrong is read alone. Planted: each read alone. because: should.now */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', 'backend', f), 'utf8');
function run(t, tracked, plant) {
  const out = [], c = { all: 0, reqs: 0, drive: 0 }, store = {};
  const B = require('../lib/backend-vm.js').load({ src: plant && plant.src ? plant.src() : {}, console: { log() {}, warn() {}, error() {} }, google: {
    UrlFetchApp: { fetchAll: rs => { c.all++; c.reqs += rs.length; return rs.map(r => { const id = r.url.split('/files/')[1].split('?')[0]; return { getResponseCode: () => (id === 'f4' ? 500 : 200), getContentText: () => store[id] }; }); } },
    DriveApp: { getFileById: id => { c.drive++; return { getBlob: () => ({ getDataAsString: () => store[id] }) }; } },
    ScriptApp: { getOAuthToken: () => 'tok' },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, s) => Array.from(require('crypto').createHash('sha256').update(String(s)).digest()),
      base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64') } } });
  const b64 = [0, 1, 2, 3, 4].map(i => 'QUJD' + i + 'RUZH'), hs = JSON.parse(B.$('JSON.stringify(' + JSON.stringify(b64) + '.map(b => figsHash_(b)))'));
  hs.forEach((h, i) => { store['f' + i] = 'png:' + b64[i]; });
  B.__IDS = Object.fromEntries(hs.map((h, i) => [h, 'f' + i]));
  B.$("figsById_ = eval('(' + String(figsById_).split('figsIdsOf_(hs)').join('__IDS') + ')'); FIGS_MEM_ = {}; FIGS_BY_DRIVE_ = true;");
  let got; try { got = JSON.parse(B.$('JSON.stringify(figsById_(' + JSON.stringify(hs) + '))')); } catch (e) { return ['figsById_ threw: ' + e.message]; }
  if (Object.keys(got).length !== 5) out.push('five kept pictures gave ' + Object.keys(got).length + ' read by a deploy');
  if (c.all) out.push('a deploy\'s read of five pictures made ' + c.all + ' UrlFetch call(s) (none: DriveApp reads them)');
  const pl = (plant && plant.src && plant.src()['post-learning.gs']) || R('post-learning.gs');
  if (!/if \(S\(body\.device\) === 'deploy'\) FIGS_BY_DRIVE_ = true;/.test(pl)) out.push('a read as device "deploy" does not read its pictures through DriveApp');
  return out;
}
module.exports = { run, fail: "a deploy's reads spend the day's fetches on pictures", pass: "a deploy's reads of pictures go through DriveApp",
  breaks: [{ what: 'the flag not heeded', src: () => ({ 'library-figs.gs': R('library-figs.gs').replace('  if (!FIGS_BY_DRIVE_) try {', '  try {') }) },
    { what: 'the deploy not flagged', src: () => ({ 'post-learning.gs': R('post-learning.gs').replace("if (S(body.device) === 'deploy') FIGS_BY_DRIVE_ = true;", '') }) }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('figs-deploy-drive: ' + x)); const m = module.exports.breaks.filter(b => !run(null, null, b).length); m.forEach(b => console.error('figs-deploy-drive: break not caught: ' + b.what)); console.log('figs-deploy-drive: ' + (o.length || m.length ? 'FAIL' : 'ok')); process.exit(o.length || m.length ? 1 : 0); }
