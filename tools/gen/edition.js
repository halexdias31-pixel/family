/* @family. — tools/gen/edition.js A SHAPE OF tools/gen.js: a published edition, fixed (a published edition never changes, so nothing is fetched
   again): the card says where it is (`where`), its `licence`, the files it was copied into (the card's key, a glob) and the `fields` each file
   holds. Run, it reads every file of the edition and fails on one that is not JSON or lacks a field, so a new edition is its files and a card.
   It writes nothing, so it returns null. because: world:texts */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT } = require('../lib/gen.js');
const { globRe: glob, walkFiles: walk } = require('../lib/gen.js');
function shape(c) {
  const re = glob(c.file), files = walk('data').filter(f => re.test(f));
  if (!files.length) throw new Error('gen: edition ' + c.file + ' has no files');
  files.forEach(f => { const j = JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), o = Array.isArray(j) ? j[0] : j;
    const gone = (c.details || []).filter(k => !o || !(k in o)); if (gone.length) throw new Error('gen: ' + f + ' lacks ' + gone.join(', ')); });
  console.log('gen: edition ' + c.file + ': ' + files.length + ' files, each with ' + ((c.details || []).join(', ') || 'its text'));
  return null;
}
module.exports = shape;
