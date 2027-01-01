/* @family. — tools/checks/lego-redo.js EVERY PHOTO IS READ AT THE BATCH'S MEASURED SCALE (owner, 1 Jan: one set photographed 10-15 times, "the more
   photos I give you... maybe it helps"; the same six photos of 42218 read 57.8% in one order and 37.1% in the other, the first ones read at a
   guessed scale and never again). js/lego-check.js: once a photo measures the scale, each earlier photo of the batch read at a scale more than
   K.redoGap from it is read again at it (LC.rereads). Made-up batch: two photos read at a guess, one already at the scale; the scale measured:
   the two are read again, the third is not; no new scale, none is. Planted break: extra photos never read again. */
'use strict';
function run(read, tracked, plant) {
  const SRC = ['js/lego-data.js', 'js/lego-match.js', 'js/lego-recog.js', 'js/lego-check.js'], mods = {}, req = n => mods[n.replace('./', 'js/')];
  try { SRC.forEach(f => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} }; new Function('module', 'require', 'exports', t)(m, req, m.exports); mods[f] = m.exports; }); } catch (e) { return ['the LEGO files do not load: ' + e.message]; }
  const LC = mods['js/lego-check.js'], good = 0.17, photos = [{ n: 1, file: 'a', mm: 0.3 }, { n: 2, file: 'b', mm: 0.06 }, { n: 3, file: 'c', mm: 0.171 }], bad = [];
  const got = LC.rereads(photos, good, null).map(q => q.n).join(','), none = LC.rereads(photos, good, good).length;
  if (got !== '1,2') bad.push('once a photo measured the scale, the photos read again were [' + got + '], not the two read at a guess [1,2]');
  if (none) bad.push('with no new scale ' + none + ' photo(s) were read again');
  return bad;
}
module.exports = { run, fail: 'every photo of a batch must be read at its measured scale', pass: 'earlier photos read at a guess are read again once the scale is measured',
  breaks: [{ what: 'extra photos never read again', file: 'js/lego-check.js', edit: t => t.replace('return good && good !== good0 ? photos.filter', 'return false ? photos.filter') }] };
