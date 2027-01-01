/* @family. — tools/checks/card-ids.js THE BACKEND KNOWS THE QUESTION CARDS BY A FILE IT CAN FETCH (1 Jan: data/questions.json served at 54 MB,
   past the 50 MB an Apps Script fetch takes; backend/library-drive.gs libPublicIds_ always failed to read it, and a pack holding a hand-made
   row, Q-1MA1-SAM-3H-7c, was refused as "not a card"). tools/split-library.js writes data/q/card-ids.json, the ids alone, and libPublicIds_
   reads the questions' ids from it. Planted: the ids file not written; the backend reading the whole file again. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let sl = R('tools/split-library.js'), d = R('backend/library-drive.gs');
  if (p === 'write') sl = sl.replace("fs.writeFileSync(path.join(OUT, 'card-ids.json')", "void (path.join(OUT, 'x')");
  if (p === 'whole') d = d.replace("idsOnly ? 'data/q/card-ids.json' : def.file", 'def.file');
  if (!/fs\.writeFileSync\(path\.join\(OUT, 'card-ids\.json'\), JSON\.stringify\(cardIds\(/.test(sl)) out.push('tools/split-library.js does not write data/q/card-ids.json');
  if (!/fetchSiteThenRaw_\(idsOnly \? 'data\/q\/card-ids\.json' : def\.file/.test(d)) out.push('the backend reads the questions\' ids from their whole file, past what a fetch takes');
  const rows = JSON.parse(R('data/questions.json')), ids = require('../split-library.js').cardIds(rows), body = JSON.stringify(ids);
  if (ids.length !== rows.filter(r => r && r.row_id).length || ids.indexOf('Q-1MA1-SAM-3H-7c') < 0) out.push('the ids file does not hold every card\'s id');
  if (body.length * 4 > R('data/questions.json').length) out.push('the ids file (' + body.length + ' bytes) is not far smaller than the whole file it stands for');
  return out;
}
module.exports = { run, fail: 'the backend cannot fetch the question cards it checks packs against', pass: 'the backend checks packs against data/q/card-ids.json, the ids alone',
  breaks: [{ what: 'the ids file not written', p: 'write' }, { what: 'the backend reading the whole file again', p: 'whole' }] };
if (require.main === module) { const o = run(), miss = module.exports.breaks.filter(b => !run(null, null, b).length); o.forEach(x => console.error('card-ids: ' + x));
  miss.forEach(b => console.error('card-ids: break not caught: ' + b.what)); const bad = o.length || miss.length;
  console.log('card-ids: ' + (bad ? 'FAIL' : module.exports.pass)); process.exit(bad ? 1 : 0); }
