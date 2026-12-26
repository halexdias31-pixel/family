/* @family. — tools/checks/sats-booklets.js A SATS READING PAPER CARRIES ITS BOOKLET; EVERY YEAR'S TESTS ARE FOUND (owner, 8 Dec).
   (1) every reading booklet the chain lists for an STA paper (role `insert`) has its card in data/inserts.json, under the id the reader
   sends its text by (INS-STA-<paper id>), `for_papers` that paper, its text promised (lib_has source_text): the question's Insert tile opens it.
   (2) bookletText keeps the booklet's paragraphs and drops its cover, page numbers, and the publisher's back page.
   (3) the machine door (backend/library-machine.gs) takes a booklet as id and text only, and nothing else in its place.
   (4) the SATs Papers Guide layouts (sources.json SPG2, SPG1) read its names into the STA's ids: a booklet as `insert`, the shared
   mark scheme to each paper, the spelling paper (read aloud) and a year gov.uk lists left out.
   (6) satspapers.org.uk's table (sources.json SPO1) is read by row (the year) and column (the test), a short link's Drive viewer page
   made its direct download. (7) an old KS2 paper (2003 to 2015) is split by its margin codes ("3a", "7aii") with the marks below each;
   one read with a number skipped is never made. (8) a part takes the marks its scheme states where the paper's are lost; a KS1
   maths scheme's aural questions are known; each STA test from 2016 has its known total. because: should.true */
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
/* satspapers.org.uk's table: the year from the row, the test from the column, two links in a cell told apart by their labels */
const td = (...links) => '<td>' + links.map(([u, l]) => '<a href="https://bit.ly/' + u + '"><img src="p.png" /></a><br /> ' + l + '<br />').join('') + '</td>';
const KS1T = '<p id="KS1_ENG">English</p><table class="Tbl dHnd"><tr><th>Year</th><th>Grammar,<br /> Punctuation<br /> &amp; Spelling<br /> GPS<br /> Paper 1 &amp; 2</th><th>GPS<br /> Paper 1<br /> &amp; Paper 2<br /> Mark<br /> Scheme</th><th>Reading<br /> Paper 1<br /> &amp; Prompt<br /> Answer<br /> Booket</th><th>Reading<br /> Paper 2<br /> Booket &amp;<br /> Answer<br /> Booklet</th><th>Reading<br /> Paper 1<br /> &amp; Paper 2<br /> Mark<br /> Scheme</th></tr>'
  + '<tr><td> 2019</td>' + td(['s1', 'Paper 1 Spelling'], ['g2', 'Paper 2 Grammar &amp; Punctuation']) + td(['gm', 'Mark Scheme']) + td(['r1', 'My Big Brother']) + td(['rb', 'Liam the Park Keeper'], ['ra', 'Answer Booklet']) + td(['rm', 'Mark Scheme']) + '</tr>'
  + '<tr><td> 2016</td>' + td(['x1', 'Paper 1 Spelling'], ['x2', 'Paper 2 Grammar &amp; Punctuation']) + td() + td() + td() + td() + '</tr></table>'
  + '<p id="KS1_MATHS">Maths</p><table class="Tbl dHnd"><tr><th>Year</th><th>Paper 1<br /> Arithmetic</th><th>Paper 2<br /> Reasoning</th><th>Paper 1<br /> Instruct-<br /> ions</th><th>Marking<br /> Scheme</th></tr>'
  + '<tr><td>2019</td>' + td(['p1', '']) + td(['p2', '']) + td(['pi', '']) + td(['pm', '']) + '</tr></table>';
const WANTT = 'P-STA-KS1-2019-GPS2 ms gm|P-STA-KS1-2019-GPS2 qp g2|P-STA-KS1-2019-P1 ms pm|P-STA-KS1-2019-P1 qp p1|P-STA-KS1-2019-P2 ms pm|P-STA-KS1-2019-P2 qp p2'
  + '|P-STA-KS1-2019-R1 ms rm|P-STA-KS1-2019-R1 qp r1|P-STA-KS1-2019-R2 insert rb|P-STA-KS1-2019-R2 ms rm|P-STA-KS1-2019-R2 qp ra';
const gotT = (b, html) => BP.files(b, html, require('../lib/made-up.js').PAPERS_SITE).map(f => f.paper_id + ' ' + f.role + ' ' + f.url.split('/').pop()).sort().join('|');
const got = (b, html) => BP.files(b, html, require('../lib/made-up.js').PAPERS_SITE).map(f => f.paper_id + ' ' + f.role).sort().join('|');

function run(read, tracked, plant) {
  plant = plant || {};
  const bad = [], J = s => JSON.parse(read(s));
  /* (1) a card for every booklet */
  const chain = J('data/settings/curriculum/england/chain.json'), ins = plant.inserts || J('data/inserts.json'), idOf = plant.idOf || P.insertIdOf;
  const byId = new Map(ins.map(r => [r.insert_id, r]));
  const lacking = chain.papers.filter(x => x.role === 'insert' && /^P-STA-/.test(x.paper_id)).map(x => x.paper_id).filter(pid => {
    const c = byId.get(idOf(pid)); return !c || String(c.for_papers).split(',').map(s => s.trim()).indexOf(pid) < 0 || !require('../lib/patterns.js').SOURCE_TEXT_WORD.test(c.lib_has || '') || c.active !== 'True'; });
  if (lacking.length) bad.push('reading booklets with no insert card for their paper: ' + lacking.slice(0, 5).join(' ') + (lacking.length > 5 ? ' …' : ''));
  /* (2) the booklet's own words only */
  const t = (plant.bookletText || P.bookletText)(BOOKLET), ps = t.split('\n\n');
  if (ps.length !== 3 || !/^Are tenrecs social\?/.test(ps[2])) bad.push('bookletText did not keep the booklet\'s three paragraphs (' + ps.length + ')');
  if (/Contents|For more copies|Crown copyright|Third-party|^\s*4\s*$/m.test(t)) bad.push('bookletText kept the cover, a page number or the publisher\'s back page');
  /* (2b) a picture read as one long line of letters, on an otherwise clean page, and a scan site's stamp, are not words (KS2 2016) */
  { const t2 = (plant.bookletText || P.bookletText)(BOOKLET.replace(/\f/, '\fDownloaded from www.example.co.uk\n(ae a x ive i ) Kod ORE iy)\n'));
    if (/Kod ORE|Downloaded from/.test(t2) || t2.split('\n\n').length !== 3) bad.push('bookletText kept a picture read as a line of letters, or a scan site\'s stamp'); }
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
  /* (5b) the subject the cover names first, never a longer or equal name further down (KS1 2024 reading Paper 2 carded History from a story's "history") */
  { const S = (plant.mintFrom || P.mintFrom)([{ row_id: 'D-P-AQA-8145-2306-1A', paper_id: 'P-AQA-8145-2306-1A', kind: 'document', subject: 'History', level: 'GCSE', key_stage: 'KS4', exam_board: 'AQA' }, { row_id: 'D-P-STA-KS1-2023-P1', paper_id: 'P-STA-KS1-2023-P1', kind: 'document', subject: 'Maths', level: 'SATs', key_stage: 'KS1', exam_board: 'STA' }, { row_id: 'D-P-W-1', paper_id: 'P-W-1', kind: 'document', subject: 'English', level: 'GCSE', key_stage: 'KS4', exam_board: 'AQA' }], { qualifications: [] }, {});
    const r = S.mint('P-STA-KS1-2024-R2', [1, 2, 3, 4, 5, 6].map(n => ({ place: String(n), id: 'Q-STA-KS1-2024-R2-' + n, marks: 2, words: 'Why did the boy smile?', answer: 'happy' })), '2024 key stage 1 English reading Paper 2: reading answer booklet. The history of the old train.', true);
    if (((r.rows || []).find(x => x.kind === 'document') || {}).subject !== 'English') bad.push('a paper is carded the subject a later word of its cover names, not the one it is headed with'); }
  /* (4) the second source's layouts */
  const B = (plant.boards || require(path.join(__dirname, '../lib/sources.js')).load(read).boards());
  if (!B.SPG2 || got(B.SPG2, KS2) !== WANT2) bad.push('the SATs Papers Guide KS2 layout reads ' + (B.SPG2 ? got(B.SPG2, KS2) : 'nothing') + ', want ' + WANT2);
  if (!B.SPG1 || got(B.SPG1, KS1) !== WANT1) bad.push('the SATs Papers Guide KS1 layout reads ' + (B.SPG1 ? got(B.SPG1, KS1) : 'nothing') + ', want ' + WANT1);
  /* (7) an old KS2 paper (2003 to 2015) is read by its margin codes, each part with the marks below it; a skipped number is no paper */
  const MP = plant.marginParts || P.marginParts, R = ' '.repeat(70), K = ' '.repeat(60);
  const OLD = ['1   Draw lines to join the pairs.', R + '1i', '', R + '1ii', K + '2 marks', '', '                 4', '      2    Circle three numbers.', R + '2', K + '1 mark',
    '3   Here are his results.', '     Fill in the labels.' + ' '.repeat(40) + '3a', K + '1 mark', '     How many more?           minutes' + ' '.repeat(20) + '3b', K + '1 mark', '               5             Total out of 5'].join('\n');
  const op = MP(OLD, 'P-STA-KS2-2005-P1').map(x => x.id.split('-').pop() + '/' + x.marks).join(' ');
  if (op !== '1/2 2/1 3a/1 3b/1') bad.push('an old SATs paper\'s margin codes read as ' + (op || 'nothing') + ', want 1/2 2/1 3a/1 3b/1');
  const gapped = MP(OLD.replace(R + '2\n', R + '3\n').replace(/3a/, '4a').replace(/3b/, '4b').replace('3   Here', '4   Here'), 'P-STA-KS2-2005-P1');
  const g6 = gapped.concat(gapped).map((x, i) => Object.assign({}, x, { place: String(i + 1), id: 'Q-STA-KS2-2005-P1-' + (i + 1), marks: 1, words: 'Work out', answer: '1' })); g6.gap = gapped.gap;
  if (!gapped.gap || !M.mint('P-STA-KS2-2005-P1', g6, '', true).why) bad.push('an old SATs paper read with a question number skipped was made');
  /* (6) a table's place says the file: satspapers.org.uk's layout (SPO1) by row and column, its Drive viewer links made downloads */
  if (!B.SPO1 || gotT(B.SPO1, KS1T) !== WANTT) bad.push('the satspapers.org.uk KS1 table reads ' + (B.SPO1 ? gotT(B.SPO1, KS1T) : 'nothing') + ', want ' + WANTT);
  else if (BP.directOf(B.SPO1, 'https://drive.google.com/file/d/1Ab-c_9/view?usp=sharing') !== 'https://drive.google.com/uc?export=download&id=1Ab-c_9') bad.push('a Google Drive viewer link is not made its download');
  /* (8) a part whose printed mark the paper lost takes the marks its scheme states ("1m", "Award 2 marks"), none where it states none; a KS1
     maths scheme's "Aural questions" are known; every test from 2016 has its known total (KS1 maths P2 35, KS1 reading 20, KS2 reading 50) */
  const SM = plant.schemeMarks || P.schemeMarks, AU = plant.auralOf || P.auralOf, KT = plant.knownTotal || P.knownTotal;
  const sm = [SM('Look at the paragraph.           1m\nAward 1 mark for:'), SM('Award TWO marks for three sums   2m\nAward ONE mark for two  1m'), SM('Award 2 marks for both.\nAward 1 mark for one.'), SM('ancestors')].join(' ');
  if (sm !== '1 2 2 0') bad.push('the marks a scheme states read as ' + sm + ', want 1 2 2 0');
  const au = [...AU(['7. Mark schemes for Paper 1: arithmetic', '1     2     1m', '8. Mark schemes for Paper 2: reasoning', '           Aural questions', 'P     5     none', '1     40    1m', '2     54    1m', '           Written questions', '3     6     1m'].join('\n'))].join(' ');
  if (au !== '1 2') bad.push('a KS1 maths scheme\'s aural questions read as ' + (au || 'none') + ', want 1 2');
  const kt = ['P-STA-KS1-2016-P2', 'P-STA-KS1-2023-R1', 'P-STA-KS1-2019-R2', 'P-STA-KS2-2019-R', 'P-STA-KS1-2016-GPS2'].map(KT).join(' ');
  if (kt !== '35 20 20 50 0') bad.push('the STA tests\' known totals read ' + kt + ', want 35 20 20 50 0');
  return bad;
}
const boardsWith = f => { const B = require(path.join(__dirname, '../lib/sources.js')).load().boards(); f(B); return B; };
module.exports = { run,
  fail: 'a SATs reading paper must carry its booklet, and every year the second source hosts must be found under the STA\'s ids',
  pass: 'every STA reading booklet has its insert card, its text read clean and taken by the door; the SATs Papers Guide layouts read every paper',
  breaks: [
    { what: 'a SATs paper of two parts made', mintFrom: (a, b, c) => { const M = P.mintFrom(a, b, c); return Object.assign({}, M, { mint: () => ({ rows: [] }) }); } },
    { what: 'a booklet with no card', inserts: JSON.parse(require('fs').readFileSync(path.join(__dirname, '../../data/inserts.json'), 'utf8')).filter(r => r.insert_id !== 'INS-STA-P-STA-KS2-2024-R') },
    { what: 'the reader sends a booklet under another id', idOf: pid => 'INS-' + pid },
    { what: 'a picture read as one line kept', bookletText: s => P.bookletText(s.replace(/Downloaded from[^\n]*\n/, '')) + '\nKod ORE' },
    { what: 'the longest subject name anywhere on the cover', mintFrom: (a, b, c) => { const M = P.mintFrom(a, b, c); return Object.assign({}, M, { mint: (pid, rows, t, x) => M.mint(pid, rows, String(t).replace('English', 'Eng.'), x) }); } },
    { what: 'page furniture kept', bookletText: s => String(s).replace(/\f/g, '\n\n') },
    { what: 'a door that takes anything as a booklet', door: 'function libMachineInsertOk_(r) { return true; }' },
    { what: 'a door with no booklets', door: 'function libMachineRowOk_(r) { return true; }' },
    { what: 'the spelling paper and gov.uk years let in', boards: boardsWith(B => { delete B.SPG2.only; B.SPG2.roles['SPELLING PAPER'] = 'qp'; }) },
    { what: 'the margin codes not read', marginParts: () => Object.assign([], { gap: false }) },
    { what: 'a skipped number not noticed', marginParts: (t, p) => Object.assign(P.marginParts(t, p), { gap: false }) },
    { what: 'the table read by row alone, columns ignored', boards: boardsWith(B => { B.SPO1.file = B.SPO1.file.map(f => f.replace(/\(\?<role>[^)]*\)/, '(?<role>Mark Scheme)')); }) },
    { what: 'the Drive viewer link kept', boards: boardsWith(B => { B.SPO1.direct = []; }) },
    { what: 'a scheme\'s "1m" not read', schemeMarks: t => (/award\s+([1-9])\s+marks?/i.exec(t) || [0, 0])[1] | 0 },
    { what: 'every scheme line taken as aural', auralOf: t => new Set((String(t).match(/^\s{0,3}\d{1,2}(?=\s{2,})/gm) || []).map(Number)) },
    { what: 'KS1 totals unknown', knownTotal: pid => /KS2-20(?:0|1[0-5])/.test(pid) ? 50 : 0 },
    { what: 'KS1 names misread', boards: boardsWith(B => { B.SPG1.file = B.SPG1.file.replace('(?:1(?=-and))?', ''); }) }
  ]
};
