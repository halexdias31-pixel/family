/* @family. — tools/lib/marker-vm.js THE ONE GEOMETRIC MARKER, LOADED FOR A BUILD TOOL (js/mark-draw.js, as the page has it, with the one
   number pattern it borrows from js/shared-levels.js): its functions by name, for the importer (tools/gen/paper-pdfs.js graphKey) and the
   redraw check (tools/paper-redraw.js). load(names) -> { name: fn }. because: should.once */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..');
function load(names) {
  const lv = fs.readFileSync(path.join(ROOT, 'js/shared-levels.js'), 'utf8').split('\n').filter(l => /NUMBER_TEXT_RE =/.test(l)).join('\n'), box = {};
  vm.runInNewContext(lv + '\n' + fs.readFileSync(path.join(ROOT, 'js/mark-draw.js'), 'utf8') + '\nthis.M = { ' + names.join(', ') + ' };', box);
  return box.M;
}
module.exports = { load };
