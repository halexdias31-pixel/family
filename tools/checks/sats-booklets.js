/* @family. — tools/checks/sats-booklets.js A SATS READING PAPER CARRIES ITS BOOKLET; EVERY YEAR'S TESTS ARE FOUND (owner, 8 Dec).
   (1) every reading booklet the chain lists for an STA paper (role `insert`) has its card in data/inserts.json, under the id the reader
   sends its text by (INS-STA-<paper id>), `for_papers` that paper, its text promised (lib_has source_text): the question's Insert tile opens it.
   (2) bookletText keeps the booklet's paragraphs and drops its cover, page numbers, and the publisher's back page.
   (3) the machine door (backend/library-machine.gs) takes a booklet as id and text only, and nothing else in its place.
   (4) the SATs Papers Guide layouts (countries.json SPG2, SPG1) read its names into the STA's ids: a booklet as `insert`, the shared
   mark scheme to each paper, the spelling paper (read aloud) and a year gov.uk lists left out. because: should.true */
'use strict';
const path = require('path'), vm = require('vm');
const P = require(path.join(__dirname, '../gen/paper-pdfs.js')), BP = require(path.join(__dirname, '../lib/board-papers.js'));
const para = 'The tenrec is a small animal that lives in the rainforests of Madagascar and has spines like a hedgehog. ';
const BOOKLET = ['Reading', 'Booklet', '2024 key stage 2 English reading booklet', 'Contents', 'Streaky   pages 4 - 5']
  .join('\n') + '\f' + [para.repeat(3).trim(), '', para.repeat(2).trim(), '', 'Are tenrecs social? ' + para.repeat(2).trim(), '', '            4'].join('\n')
  + '\f' + ['For more copies', 'Third-party texts ' + para.repeat(4), '© Crown copyright 2024'].join('\n');
const KS2 = '<h2>Key Stage 2- KS2 English Reading Year 6 SATs Past Papers</h2><a href="https://x.test/a/2017-Reading-Booklet.pdf">2017 Reading Booklet</a>'
  + '<a href="https://x.test/a/2017-RAB.pdf">2017 Reading Answer Booklet</a><a href="https://x.test/a/2017-MS.pdf">2017 Marking Scheme</a>'
  + '<a href="https://x.test/a/2024-RB.pdf">2024 Reading Booklet</a>'
  + '<h2>Key Stage 2- KS2 SPaG Year 6 SATs Past Papers</h2><a href="https://x.test/a/2017-S1.pdf">2017 SPaG Paper 1</a>'
  + '<a href="https://x.test/a/2017-S2.pdf">2017 Spelling Paper 2</a><a href="https://x.test/a/2017-SMS.pdf">2017 Marking Scheme</a>'
  + '<h2>Key Stage 2- KS2 Maths Year 6 SATs Past Papers</h2><a href="https://x.test/a/2017-P3.pdf">2017 Paper 3</a><a href="https://x.test/a/2017-MMS.pdf">2017 Marking Scheme</a>';
const KS1 = ['2016-KS1-English-Reading-Paper-2-Reading-Booklet', '2016-KS1-English-Reading-Paper-2-Reading-Answer-Booklet',
  '2016-KS1-English-Reading-Paper-1-and-Paper-2-Marking', '2016-KS1-English-Reading-Paper-1-Reading-Prompt-and-Answer-Booklet',
  '2016-KS1-English-GPS-Paper-1-Spelling', '2016-KS1-English-GPS-Paper-2', '2016-KS1-English-GPS-Paper-1-and-Paper-2-Marking', '2016-KS1-English-Reading-Paper-2-Instructions']
  .map(n => '<a href="https://x.test/wp-content/uploads/2017/12/' + n + '.pdf">x</a>').join('');
const WANT2 = 'P-STA-KS2-2017-GPS1 ms|P-STA-KS2-2017-GPS1 qp|P-STA-KS2-2017-P3 ms|P-STA-KS2-2017-P3 qp|P-STA-KS2-2017-R insert|P-STA-KS2-2017-R ms|P-STA-KS2-2017-R qp';
const WANT1 = 'P-STA-KS1-2016-GPS2 ms|P-STA-KS1-2016-GPS2 qp|P-STA-KS1-2016-R1 ms|P-STA-KS1-2016-R1 qp|P-STA-KS1-2016-R2 insert|P-STA-KS1-2016-R2 ms|P-STA-KS1-2016-R2 qp';
const got = (b, html) => BP.files(b, html, 'https://x.test/').map(f => f.paper_id + ' ' + f.role).sort().join('|');

function run(read, tracked, plant) {
  plant = plant || {};
  const bad = [], J = s => JSON.parse(read(s));
  /* (1) a card for every booklet */
  const chain = J('data/settings/curriculum/england/chain.json'), ins = plant.inserts || J('data/inserts.json'), idOf = plant.idOf || P.insertIdOf;
  const byId = new Map(ins.map(r => [r.insert_id, r]));
  const lacking = chain.papers.filter(x => x.role === 'insert' && /^P-STA-/.test(x.paper_id)).map(x => x.paper_id).filter(pid => {
    const c = byId.get(idOf(pid)); return !c || String(c.for_papers).split(',').map(s => s.trim()).indexOf(pid) < 0 || !/\bsource_text\b/.test(c.lib_has || '') || c.active !== 'True'; });
  if (lacking.length) bad.push('reading booklets with no insert card for their paper: ' + lacking.slice(0, 5).join(' ') + (lacking.length > 5 ? ' …' : ''));
  /* (2) the booklet's own words only */
  const t = (plant.bookletText || P.bookletText)(BOOKLET), ps = t.split('\n\n');
  if (ps.length !== 3 || !/^Are tenrecs social\?/.test(ps[2])) bad.push('bookletText did not keep the booklet\'s three paragraphs (' + ps.length + ')');
  if (/Contents|For more copies|Crown copyright|Third-party|^\s*4\s*$/m.test(t)) bad.push('bookletText kept the cover, a page number or the publisher\'s back page');
  /* (3) the door takes a booklet, id and text only */
  const ctx = {}; vm.createContext(ctx);
  try { vm.runInContext(plant.door != null ? plant.door : read('backend/library-machine.gs'), ctx); } catch (e) { bad.push('backend/library-machine.gs did not load: ' + e.message); return bad; }
  const ok = ctx.libMachineInsertOk_;
  if (typeof ok !== 'function') bad.push('the machine door has no rule for a reading booklet (libMachineInsertOk_)');
  else {
    if (!ok({ id: 'INS-STA-P-STA-KS2-2024-R', source_text: 'Once upon a time.' })) bad.push('the machine door refuses a reading booklet (id, source_text)');
    if (ok({ id: 'INS-STA-P-STA-KS2-2024-R', source_text: 'x', name: 'y' }) || ok({ id: 'INS-STA-P-STA-KS2-2024-R', source_text: ' ' }) || ok({ id: 'Q-1', source_text: 'x' }))
      bad.push('the machine door takes a booklet carrying more than its id and text, no text, or another kind\'s id');
  }
  /* (5) a SATs paper read as a few huge parts is never made (its numbering was lost) */
  const M = (plant.mintFrom || P.mintFrom)([{ row_id: 'D-P-STA-KS2-2018-P1', paper_id: 'P-STA-KS2-2018-P1', kind: 'document', subject: 'Maths', level: 'SATs', key_stage: 'KS2', exam_board: 'STA' }], { qualifications: [] }, {});
  const few = M.mint('P-STA-KS2-2005-P1', [{ place: '1', id: 'Q-STA-KS2-2005-P1-1', marks: 18, words: 'Work out', answer: '' }, { place: '2', id: 'Q-STA-KS2-2005-P1-2', marks: 18, words: 'Work out', answer: '' }], '', true);
  if (!few.why) bad.push('a SATs paper read as two questions of 18 marks was made');
  /* (4) the second source's layouts */
  const B = (plant.boards || J('data/settings/countries.json').boards);
  if (!B.SPG2 || got(B.SPG2, KS2) !== WANT2) bad.push('the SATs Papers Guide KS2 layout reads ' + (B.SPG2 ? got(B.SPG2, KS2) : 'nothing') + ', want ' + WANT2);
  if (!B.SPG1 || got(B.SPG1, KS1) !== WANT1) bad.push('the SATs Papers Guide KS1 layout reads ' + (B.SPG1 ? got(B.SPG1, KS1) : 'nothing') + ', want ' + WANT1);
  return bad;
}
const boardsWith = f => { const B = JSON.parse(require('fs').readFileSync(path.join(__dirname, '../../data/settings/countries.json'), 'utf8')).boards; f(B); return B; };
module.exports = { run,
  fail: 'a SATs reading paper must carry its booklet, and every year the second source hosts must be found under the STA\'s ids',
  pass: 'every STA reading booklet has its insert card, its text read clean and taken by the door; the SATs Papers Guide layouts read every paper',
  breaks: [
    { what: 'a SATs paper of two parts made', mintFrom: (a, b, c) => { const M = P.mintFrom(a, b, c); return Object.assign({}, M, { mint: () => ({ rows: [] }) }); } },
    { what: 'a booklet with no card', inserts: JSON.parse(require('fs').readFileSync(path.join(__dirname, '../../data/inserts.json'), 'utf8')).filter(r => r.insert_id !== 'INS-STA-P-STA-KS2-2024-R') },
    { what: 'the reader sends a booklet under another id', idOf: pid => 'INS-' + pid },
    { what: 'page furniture kept', bookletText: s => String(s).replace(/\f/g, '\n\n') },
    { what: 'a door that takes anything as a booklet', door: 'function libMachineInsertOk_(r) { return true; }' },
    { what: 'a door with no booklets', door: 'function libMachineRowOk_(r) { return true; }' },
    { what: 'the spelling paper and gov.uk years let in', boards: boardsWith(B => { delete B.SPG2.only; B.SPG2.roles['SPELLING PAPER'] = 'qp'; }) },
    { what: 'KS1 names misread', boards: boardsWith(B => { B.SPG1.file = B.SPG1.file.replace('(?:1(?=-and))?', ''); }) }
  ]
};
