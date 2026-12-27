/* @family. — tools/checks/figs-nested.js A PICTURE INSIDE A DRAWING SERVES BACK WHOLE (27 Dec: live, 67 rows skipped by svg-out-26dec as "its
   words would not serve back": a drawing holding a data:image kept the picture's reference inside the drawing's file, which one join never
   read). Run as the backend runs: words with such a drawing go out (figsOutMany_, Drive files faked) and come back (figsIn_) byte for byte.
   Planted: one join only. because: should.now */
'use strict';
function faults(plant) {
  const files = {}, cache = {};
  const file = (n, v) => ({ getBlob: () => ({ getDataAsString: () => v }), setTrashed() { delete files[n]; } });
  const folder = { getFilesByName: n => { const has = n in files; return { hasNext: () => has, next: () => file(n, files[n]) }; }, createFile: (n, v) => { files[n] = v; return file(n, v); } };
  const B = require('../lib/backend-vm.js').load({ at: true, google: {
    CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, getAll: ks => { const o = {}; ks.forEach(k => { if (k in cache) o[k] = cache[k]; }); return o; }, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
    Utilities: Object.assign({}, require('../lib/backend-vm.js').utilities || {}, { DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' }, computeDigest: (a, t) => Array.from(require('crypto').createHash('sha256').update(String(t)).digest()), base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64') }),
    __figsFolder: folder, DriveApp: { getFolderById: () => folder, createFolder: () => ({ getId: () => 'F' }), getFoldersByName: () => ({ hasNext: () => true, next: () => folder }) } } });
  const $ = c => B.$('(() => {' + c + '})()');
  $('figsFolder_ = () => __figsFolder; figsSheet_ = () => null;');
  if (plant && plant.code) $(plant.code);
  const pic = 'A'.repeat(400), words = JSON.stringify({ q: 'see <svg viewBox="0 0 9 9"><image href="data:image/png;base64,' + pic + '"/>' + '<path d="M0 0L9 9"/>'.repeat(20) + '</svg> here' });
  const old = 'fig:jpeg:' + 'B'.repeat(32); cache['fg:' + 'B'.repeat(32)] = 'jpeg:' + 'C'.repeat(300);
  const got2 = JSON.parse($('FIGS_MEM_ = {}; const w = ' + JSON.stringify(JSON.stringify({ q: '<img src="' + old + '">' + JSON.parse(words).q })) + ', out = figsOutMany_([w])[0]; return JSON.stringify({ same: figsIn_(out) === figsIn_(w) });'));
  const got = $('FIGS_MEM_ = {}; const w = ' + JSON.stringify(words) + ', out = figsOutMany_([w])[0]; FIGS_MEM_ = {}; const b = figsIn_(out); return JSON.stringify({  moved: out !== w, back: b === w});');
  const r = JSON.parse(got), out = [];
  if (!r.moved) out.push('the drawing was not moved out at all (the made-up Drive did not take it)');
  else if (!r.back) out.push('words with a picture inside a drawing did not serve back byte for byte');
  if (!got2.same) out.push('words already holding a moved picture (fig:jpeg:<hash>) did not serve back as they served before');
  return out;
}
module.exports = { fail: 'a picture inside a drawing does not serve back', pass: 'a picture inside a drawing serves back byte for byte',
  run: (t, tr, plant) => faults(plant), breaks: [{ what: 'one join only', code: 'figsIn_ = figsInOnce_;' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('figs-nested: ' + x)); console.log('figs-nested: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
