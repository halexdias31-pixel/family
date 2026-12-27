/* @family. — tools/checks/insert-cards.js EVERY BOOKLET THE CHAIN LISTS HAS A CARD, NONE HAND-LISTED (27 Dec: twelve AQA 7677 booklets had none,
   so the machine door refused them). tools/lib/insert-cards.js derives a card for a chain `insert` entry whose paper the site holds and no hand
   card names; the build serves them (tools/split-library.js, data/q/inserts.json), the reader sends under their ids (tools/gen/paper-pdfs.js)
   and the door counts them as cards (backend/library-drive.gs libPublicIds_). Its break: a chain booklet left without its card. A rule of tools/ci.js. */
'use strict';
const fs = require('fs'), path = require('path');
const IC = require('../lib/insert-cards.js'), ROOT = path.join(__dirname, '..', '..');
function run(text, tracked, plant) {
  const out = [], derive = plant && plant.drop ? () => [] : IC.derive;
  const hand = [{ insert_id: 'INS-AQA-8700-P-H', for_papers: 'P-H' }];
  const entries = [{ paper_id: 'P-H', role: 'insert', url: 'u0' }, { paper_id: 'P-AQA-7677-2206-1', role: 'insert', url: 'u1' }, { paper_id: 'P-AQA-7677-2206-1', role: 'qp', url: 'u2' }, { paper_id: 'P-NONE', role: 'insert', url: 'u3' }];
  const docs = new Map([['P-H', { kind: 'document' }], ['P-AQA-7677-2206-1', { kind: 'document', exam_board: 'AQA', subject: 'Sociology', level: 'A-Level', name: 'Paper 1 — June 2022' }]]);
  const got = derive(hand, entries, docs), ids = got.map(c => c.insert_id);
  if (ids.join() !== 'INS-AQA-P-AQA-7677-2206-1') out.push('a chain booklet whose paper is held and no hand card names gets one card (got ' + (ids.join() || 'none') + ')');
  const c = got[0] || {};
  if (c.for_papers !== 'P-AQA-7677-2206-1' || c.lib_has !== 'source_text' || c.active !== 'True' || c.subject !== 'Sociology') out.push('the derived card names its paper, promises its text and is active');
  const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  if (!/insert-cards\.js'\)\.all\(/.test(read('tools/split-library.js'))) out.push('tools/split-library.js serves the derived cards (data/q/inserts.json)');
  if (!/insert-cards\.js'\)\)\.all\(/.test(read('tools/gen/paper-pdfs.js'))) out.push('tools/gen/paper-pdfs.js sends a booklet under a derived card\'s id');
  if (!/data\/q\/inserts\.json/.test(read('backend/library-drive.gs'))) out.push('the backend counts the served (derived) cards as cards');
  return out;
}
module.exports = { run, breaks: [{ what: 'a chain booklet left without its card', drop: true }],
  fail: 'a booklet the chain lists has no card', pass: 'every booklet the chain lists has a card, none hand-listed' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('insert-cards: ' + x)); console.log('insert-cards: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
