/* @family. — tools/checks/figs-file-trashed.js A TRASHED FIGURE FILE NEVER HIDES A GOOD ONE (28 Dec: live, 14 Questions rows skipped by
   svg-out-26dec, "no picture could be kept in the Figures book"): Drive's by-name search answers trashed files too, so a figure whose first
   file had failed read that trashed one back first and every new file was judged wrong. backend/library-figs.gs figsFileOut_ run with Drive
   stubbed: a trashed, wrong file of the same name is already there, and the figure must still be kept; the skip reason names the 80
   characters at the drawing left. Planted: the old first-file-only read. because: should.now */
'use strict';
function faults(plant) {
  const out = [], files = [], props = { FIGS_FOLDER_ID: 'F' };
  const mkFile = (name, text, trashed) => { const f = { name, text, trashed }; files.push(f);
    return { isTrashed: () => f.trashed, setTrashed: b => { f.trashed = !!b; }, getBlob: () => ({ getDataAsString: () => f.text }), getId: () => 'x' }; };
  const wrap = f => ({ isTrashed: () => f.trashed, setTrashed: b => { f.trashed = !!b; }, getBlob: () => ({ getDataAsString: () => f.text }) });
  const folder = { isTrashed: () => false, getId: () => 'F', createFile: (n, t) => mkFile(n, t, false),
    getFilesByName: n => { const l = files.filter(f => f.name === n).map(wrap); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; } };
  const google = { PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = v; } }) },
    DriveApp: { getFolderById: () => folder, createFolder: () => folder },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, Charset: { UTF_8: 1 }, computeDigest: (a, s) => Array.from(require('crypto').createHash('sha256').update(String(s)).digest()),
      base64Encode: b => Buffer.from(b.map(x => x & 255)).toString('base64') } };
  const B = require('../lib/backend-vm.js').load({ at: true, google });
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  if (plant && plant.code) $(plant.code);
  const svg = '<svg viewBox="0 0 10 10">' + '<line x1="0" y1="0" x2="10" y2="10"/>'.repeat(10) + '</svg>';
  const h = $('return figsHash_(' + JSON.stringify(svg) + ');');
  files.push({ name: h, text: 'svg:<svg>cut short', trashed: true });
  const kept = $('return figsFileOut_({ hash: ' + JSON.stringify(h) + ', type: "svg", b64: ' + JSON.stringify(svg) + ' });');
  if (kept !== true) out.push('a figure was not kept because a trashed file of its name was read first (' + kept + ')');
  const near = String($('return figsNear_(' + JSON.stringify('words <svg>' + 'x'.repeat(300)) + ');'));
  if (near.indexOf('<svg>') === -1 || near.length > 90) out.push('the skip reason does not name the 80 characters at the drawing left (' + near.slice(0, 40) + ')');
  return out;
}
module.exports = { fail: 'a trashed figure file hides a good one, or a skip does not say where', pass: 'a figure is kept past a trashed file of its name; a skip names the drawing left',
  run: (t, tr, plant) => faults(plant),
  breaks: [{ what: 'the old first-file-only read', code: "figsFileIn_ = function (h) { const folder = figsFolder_(false); if (!folder) return null; const it = folder.getFilesByName(h); if (!it.hasNext()) return null; const v = it.next().getBlob().getDataAsString(), k = v.indexOf(':'); if (k < 1) return null; const f = { type: v.slice(0, k), b64: v.slice(k + 1) }; return figsHash_(f.b64) === h ? f : null; };" }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('figs-file-trashed: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('figs-file-trashed: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('figs-file-trashed: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
