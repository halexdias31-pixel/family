/* @family. — tools/checks/one-id.js ONE ID FORMAT (owner, 3 Dec): every new record's id is made by newId_ (js/shared-text.js, run by both
   sides); fails when code in js/ or backend/ makes an id of its own from the clock or a random number. Stored ids keep their old forms (never
   renamed); this looks only at the code that makes new ones. Run in-process by tools/check.js, which also proves each break is caught.
   because: should.once */
'use strict';
/* AN ID MADE BY HAND: a name ending in id given a value built from Date.now() or Math.random(), outside newId_ itself. because: should.once */
const MAKER = /\b\w*(?:id|Id|ID)\b['"]?\s*[:=]\s*[^,;{}]*(?:Date\.now\(\)|Math\.random\(\))/;
module.exports = {
  files: f => /^(js|backend)\/.*\.(js|gs)$/.test(f),
  scan: (f, text) => text.split('\n').map((l, i) => (!/function newId_\(/.test(l) && MAKER.test(l)) ? f + ':' + (i + 1) : null).filter(Boolean),
  breaks: [['x.js', "const id = 'WF-' + Date.now();"], ['x.js', "  link_id: 'F' + Date.now(),"], ['x.gs', "item.note_id = 'N-' + Math.random();"],
    ['x.js', "{ id: Date.now() + '-x' }"]],
  clean: [['x.js', "const id = newId_('N-');"]],
  fail: 'make each new id with newId_ (one format)',
  pass: 'every new id from newId_'
};
