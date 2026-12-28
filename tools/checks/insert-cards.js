/* @family. — tools/checks/insert-cards.js EVERY BOOKLET THE CHAIN LISTS HAS A CARD, NONE HAND-LISTED (27 Dec: twelve AQA 7677 booklets had none,
   so the machine door refused them). tools/lib/insert-cards.js derives a card for a chain `insert` entry whose paper the site holds and no hand
   card names; the build serves them (tools/split-library.js, data/q/insert-cards.json), the reader sends under their ids (tools/gen/paper-pdfs.js)
   and the door counts them as cards (backend/library-drive.gs libPublicIds_). Its break: a chain booklet left without its card. A rule of tools/ci.js. */
'use strict';
const IC = require('../lib/insert-cards.js');
function run(text, tracked, plant) {
  const out = [], derive = plant && plant.drop ? () => [] : IC.derive;
  const hand = [{ insert_id: 'INS-AQA-8700-P-H', for_papers: 'P-H' }];
  const entries = [{ paper_id: 'P-H', role: 'insert', url: 'u0' }, { paper_id: 'P-AQA-7677-2206-1', role: 'insert', url: 'u1' }, { paper_id: 'P-AQA-7677-2206-1', role: 'qp', url: 'u2' }, { paper_id: 'P-NONE', role: 'insert', url: 'u3' }];
  const docs = new Map([['P-H', { kind: 'document' }], ['P-AQA-7677-2206-1', { kind: 'document', exam_board: 'AQA', subject: 'Sociology', level: 'A-Level', name: 'Paper 1 — June 2022' }]]);
  const got = derive(hand, entries, docs), ids = got.map(c => c.insert_id);
  if (ids.join() !== 'INS-AQA-P-AQA-7677-2206-1') out.push('a chain booklet whose paper is held and no hand card names gets one card (got ' + (ids.join() || 'none') + ')');
  const c = got[0] || {};
  if (c.for_papers !== 'P-AQA-7677-2206-1' || c.lib_has !== 'source_text' || c.active !== 'True' || c.subject !== 'Sociology') out.push('the derived card names its paper, promises its text and is active');
  /* a tree as the papers run holds it: the minted paper's card only in data/machine/cards.json (run 52236858121: four 7677 booklets "with no card") */
  { const fs = require('fs'), os = require('os'), path = require('path'), root = fs.mkdtempSync(path.join(os.tmpdir(), 'ic-'));
    try { const put = (f, v) => { fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); fs.writeFileSync(path.join(root, f), JSON.stringify(v)); };
      put('data/inserts.json', []); put('data/questions.json', []); put('data/settings/curriculum/x/chain.json', { papers: [{ paper_id: 'P-AQA-7677-2306-1', role: 'insert', url: 'u' }] });
      put('data/machine/cards.json', [{ row_id: 'D-P-AQA-7677-2306-1', paper_id: 'P-AQA-7677-2306-1', kind: 'document', exam_board: 'AQA', active: 'False' }]);
      const D = plant && plant.minted ? (() => { const src = fs.readFileSync(require.resolve('../lib/insert-cards.js'), 'utf8').replace(".concat(readJson(path.join(root, 'data/machine/cards.json')) || [])", ''), m = { exports: {} };
        new Function('module', 'require', '__dirname', src)(m, require, path.dirname(require.resolve('../lib/insert-cards.js'))); return m.exports; })() : IC;
      if (!D.derived(root).some(k => k.for_papers === 'P-AQA-7677-2306-1')) out.push('a booklet whose paper is minted (its card read from the Ledger, data/machine/cards.json) gets no card');
    } finally { fs.rmSync(root, { recursive: true, force: true }); } }
  return out;
}
module.exports = { run, breaks: [{ what: 'a chain booklet left without its card', drop: true }, { what: 'the minted cards not read', minted: true }],
  fail: 'a booklet the chain lists has no card', pass: 'every booklet the chain lists has a card, none hand-listed' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('insert-cards: ' + x)); console.log('insert-cards: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
