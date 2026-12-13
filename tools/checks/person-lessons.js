/* @family. — tools/checks/person-lessons.js THE LESSON ROW IS THE ONLY TRUTH (owner, 9 Dec): no code reads or writes a person's old
   `lessons` copy, and kinds.json declares no such cell or column. Planted: a reader put back; the cell declared again. because: should.once */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
/* NO CODE READS OR WRITES A PERSON'S `lessons` FIELD: r.lessons, row.lessons, p.lessons, me.lessons, person.lessons (and ['lessons'] on
   them), the old cell's helpers, itemPut_('lessons', ...); and kinds.json declares no `lessons` cell and no people column. */
const SRC_RE = /\b(?:r|row|p|me|person|holder|who|viewer|x\.row)(?:\.lessons\b|\[['"`]lessons['"`]\])|\blessonsCell(?:Of|All)_\b|\blessonSave_\b|\bitemPut_\(\s*['"`]lessons['"`]|\bLESSONS_CELL_MAX\b|ITEM_CELL_KINDS\.lessons\b/;
function named(read, plant) {
  const out = [], strip = t => t.replace(require('../lib/gen.js').COMMENT_RE, ' ');
  const files = fs.readdirSync(path.join(ROOT, 'backend')).filter(f => f.endsWith('.gs') && f !== 'constants.gs' && f !== 'cards-gen.gs').map(f => 'backend/' + f)
    .concat(fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && f !== 'core.js' && f !== 'kinds.js').map(f => 'js/' + f));
  files.forEach(f => { let t = read(f); if (plant && plant.file === f) t = t.replace(plant.find, plant.put); const m = strip(t).match(SRC_RE); if (m) out.push(f + ' reads or writes a person\'s lessons field: ' + m[0]); });
  let K = read('data/settings/kinds.json'); if (plant && plant.file === 'data/settings/kinds.json') K = K.replace(plant.find, plant.put);
  const k = JSON.parse(K);
  if ((k.cells || {}).lessons) out.push('kinds.json still declares a `lessons` cell on a person');
  if ((((k.ledger || {}).columns || {}).people || []).indexOf('lessons') >= 0) out.push('kinds.json still lists `lessons` among the people columns');
  return out;
}
module.exports = { fail: 'code reads or writes a person\'s old lessons copy again', pass: 'no code reads or writes a person\'s old lessons copy',
  run: (t, tr, p) => named(t, p),
  breaks: [{ what: 'a reader put back', file: 'backend/store-lessons.gs', find: 'function lessonFind_(id) {', put: 'function lessonFind_(id, r) { if (r && r.lessons) return null;' },
    { what: 'the cell declared again', file: 'data/settings/kinds.json', find: '"cells": {', put: '"cells": {"lessons": {"store": {"in": "person"}}, ' }] };
if (require.main === module) { const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = named(rd, null); f.forEach(x => console.error('person-lessons: ' + x)); console.log('person-lessons: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
