/* @family. — tools/checks/papers-keyless-next.js A HELD PAPER WITH A QUESTION AWAITING ITS KEY IS READ NEXT (31 Dec: question-health
   no-key; Pearson 9MA0 June 2024's held rows had no key while every papers run spent its budget on held papers read again in the Ledger's
   order, 5,255 waiting, though the reader keys every part). tools/gen/paper-pdfs.js readOrder: never-made papers first, then the held papers
   awaitsKey names, then the rest, each once; awaitsKey takes a keyable card whose lib_has holds no answer, never a keyed one or an essay.
   Then the held papers the site withholds (lostPapers, by lib_has). Planted: the keyless list ignored; every card taken as awaiting its key;
   no paper taken as withheld; the withheld list not passed. because: should.now */
'use strict';
function faults(plant) {
  const P = require('../gen/paper-pdfs.js'), out = [];
  const order = plant === 'ignored' ? (h, ps, m) => P.readOrder(h, ps, m) : P.readOrder, awaits = plant === 'every' ? r => r.kind === 'question' : P.awaitsKey;
  const papers = ['P-A-1', 'P-A-2', 'P-A-3', 'P-NEW-1'].flatMap(id => [{ paper_id: id, role: 'qp' }, { paper_id: id, role: 'ms' }]);
  const cards = { 'P-A-1': [{ kind: 'question', answer_type: 'calculation', lib_has: 'html answer' }], 'P-A-2': [{ kind: 'question', answer_type: 'explain', lib_has: 'html' }],
    'P-A-3': [{ kind: 'question', answer_type: 'calculation', lib_has: 'html answer' }, { kind: 'question', answer_type: 'calculation', lib_has: 'html' }] };
  const keyless = new Set(Object.keys(cards).filter(p => cards[p].some(awaits)));
  if ([...keyless].join() !== 'P-A-3') out.push('the papers awaiting a key are ' + JSON.stringify([...keyless]) + ', not P-A-3');
  /* a paper the site withholds (a question naming a figure none of its rows holds: lib_has `~fig`) is read after the keyless, before the rest */
  const rows = [{ row_id: 'Q-A-2-1', paper_id: 'P-A-2', question: '1', kind: 'question', lib_has: 'html ~fig' }, { row_id: 'Q-A-1-1', paper_id: 'P-A-1', question: '1', kind: 'question', lib_has: 'html ~fig' }, { row_id: 'Q-A-1-1b', paper_id: 'P-A-1', question: '1', kind: 'question', lib_has: 'html diagram' }];
  const withheld = plant === 'shown' ? new Set() : P.lostPapers(rows);
  if ([...withheld].join() !== 'P-A-2') out.push('the papers withheld are ' + JSON.stringify([...withheld]) + ', not P-A-2 (P-A-1 holds its figure)');
  const got = plant === 'unordered' ? P.readOrder(['P-A-1', 'P-A-2', 'P-A-3'], papers, new Set(['P-A-1', 'P-A-2', 'P-A-3']), keyless) : order(['P-A-1', 'P-A-2', 'P-A-3'], papers, new Set(['P-A-1', 'P-A-2', 'P-A-3']), keyless, withheld);
  if (got.join() !== 'P-NEW-1,P-A-3,P-A-2,P-A-1') out.push('read order ' + got.join(', ') + ', not the new, then the keyless, then the withheld, then the rest');
  return out;
}
const PLANTS = ['ignored', 'every', 'shown', 'unordered'];
module.exports = { fail: 'a held paper awaiting its keys waits behind every held paper read again', pass: 'a held paper with a question awaiting its key is read next',
  run: (t, tr, p) => faults(p && p.p), breaks: PLANTS.map(p => ({ what: 'plant ' + p, p })) };
if (require.main === module) { const f = faults(); PLANTS.forEach(p => { if (!faults(p).length) f.push('plant ' + p + ' not caught'); });
  f.forEach(x => console.error('papers-keyless-next: ' + x)); console.log('papers-keyless-next: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
