/* @family. — tools/checks/held-in-chain.js EVERY HELD PAST-PAPER QUESTION'S PAPER IS IN THE CHAIN (1 Jan: the repository's rows hold 46 papers no
   list names, so no papers run can ever read them again: Pearson 1MA1 and 9MA0 papers held under ids the chain names otherwise, or not at all). An active question row whose paper
   (its paper_id where that is a P- id, else its row id less its part) is of a specification the chain holds (data/curriculum/england/chain.json)
   but is neither in the chain nor in the board crawl's list (crawled.json, where present) is counted, and the count held under its cap, tools/question-health.json `chain["not-in-chain"]`, which may
   only fall. Made-up rows too. Planted: every paper counted as in the chain. because: owner (never a question its source can not re-read) */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const spec = id => { const s = String(id).split('-'); return /^[A-Z]{3,4}$/.test(s[1]) && s[2] ? s[1] + '-' + s[2] : s[1]; };
const paperOf = r => /^P-/.test(String(r.paper_id || '')) ? r.paper_id : String(r.row_id).replace(/^Q-/, 'P-').split('-').slice(0, -1).join('-');
/* the active questions whose paper is of a chain specification but not in the chain, by paper */
function orphans(rows, chainPapers, plant) {
  /* (a paper the list names under another id of its series is in it: tools/lib/paper-id.js key, as the reader reads it, paper-pdfs.js heldAs) */
  const PID = require('../lib/paper-id.js'), ids = new Set(chainPapers.map(p => p.paper_id)), K = new Set(chainPapers.map(p => PID.key(p.paper_id, '', ids)));
  const P = { has: id => ids.has(id) || K.has(PID.key(id, '', ids)) }, S = new Set(chainPapers.map(p => spec(p.paper_id))), by = {};
  rows.filter(r => r && r.kind === 'question' && String(r.active) !== 'False' && /^Q-/.test(String(r.row_id)) && S.has(spec(paperOf(r))))
    .forEach(r => { const p = paperOf(r); if (plant !== 'all-in' && !P.has(p)) by[p] = (by[p] || 0) + 1; });
  return by;
}
/* (and what the board crawl found, data/curriculum/england/crawled.json, where a papers run has it: those it reads too, tools/gen/paper-pdfs.js) */
const crawled = rd => { try { return JSON.parse(rd('data/curriculum/england/crawled.json')).papers || []; } catch (e) { return []; } };
function run(read, tracked, plant) {
  const p = plant && plant.p, rd = read || (f => fs.readFileSync(path.join(ROOT, f), 'utf8')), out = [];
  const made = orphans([{ row_id: 'Q-OCR-Y999-2111-01-3a', kind: 'question' }, { row_id: 'Q-OCR-Y999-2206-01-1', kind: 'question' }, { row_id: 'Q-OCR-Y999-2111-01-4', kind: 'question', active: 'False' }],
    [{ paper_id: 'P-OCR-Y999-2206-01' }], p);
  if (made['P-OCR-Y999-2111-01'] !== 1 || Object.keys(made).length !== 1) out.push('a made-up question of a paper the chain lacks is not counted once: ' + JSON.stringify(made));
  const all = JSON.parse(rd('data/questions.json')), by = orphans(Array.isArray(all) ? all : all.rows || [], JSON.parse(rd('data/curriculum/england/chain.json')).papers.concat(crawled(rd)), p);
  const n = Object.values(by).reduce((a, b) => a + b, 0), cap = ((JSON.parse(rd('tools/question-health.json')).chain) || {})['not-in-chain'];
  if (cap == null) out.push('tools/question-health.json holds no chain["not-in-chain"] cap');
  else if (n > cap) out.push(n + ' active questions of papers the chain does not hold, more than the ' + cap + ' allowed, e.g. ' + Object.keys(by).slice(0, 5).join(', '));
  if (!plant && require.main === module) console.log('held-in-chain: ' + n + ' questions in ' + Object.keys(by).length + ' papers not in the chain (cap ' + cap + ')');
  return out;
}
module.exports = { run, orphans, fail: 'a held question\'s paper is not in the chain, so it is never read again', pass: 'no more held questions outside the chain than allowed',
  breaks: [{ what: 'every paper counted as in the chain', p: 'all-in' }] };
if (require.main === module) { const o = run(); const miss = module.exports.breaks.filter(b => !run(null, null, b).length);
  o.forEach(x => console.error('held-in-chain: ' + x)); miss.forEach(b => console.error('held-in-chain: break not caught: ' + b.what)); process.exit(o.length || miss.length ? 1 : 0); }
