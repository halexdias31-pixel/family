/* @family. — tools/checks/row-cache.js THE PER-ROW CACHE APART FROM THE PAYLOADS (28 Dec: live, kept payloads, asks and videos were evicted
   from the script cache within 20 s by thousands of per-row entries a sweep wrote: each question's pictures, library rows, photos, mark keys).
   The files that keep one entry per row (or per picture) must keep them through core.gs rowCache_() (the user cache), never the script cache,
   and rowCache_ must not be the script cache first. Planted: per-row pictures back in the script cache. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
const PER_ROW = ['library-figs.gs', 'library-tasks.gs', 'library.gs', 'photo-drive.gs', 'post-marks.gs'];
function faults(plant) {
  const read = f => (plant && plant.file === f ? plant.edit(fs.readFileSync(path.join(ROOT, 'backend', f), 'utf8')) : fs.readFileSync(path.join(ROOT, 'backend', f), 'utf8')), out = [];
  PER_ROW.forEach(f => { if (/CacheService\.getScriptCache\(\)/.test(read(f))) out.push('backend/' + f + ' keeps per-row entries in the script cache (use rowCache_(), so payloads are not evicted)'); });
  const core = read('core.gs'), m = /function rowCache_\(\)[^\n]*/.exec(core);
  if (!m || !/getUserCache\(\)\s*\|\|/.test(m[0])) out.push('core.gs rowCache_ is not the user cache first');
  return out;
}
module.exports = { run: (t, tr, plant) => faults(plant), fail: 'per-row entries can push the kept payloads out of the script cache', pass: 'per-row entries kept in the user cache, apart from the payloads',
  breaks: [{ what: 'per-row pictures back in the script cache', file: 'library-figs.gs', edit: t => t.replace('cache = rowCache_(), hit = cache.getAll', 'cache = CacheService.getScriptCache(), hit = cache.getAll') }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('row-cache: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('row-cache: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('row-cache: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
