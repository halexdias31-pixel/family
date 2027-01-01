/* @family. — tools/checks/board-roles.js A BOARD'S FILE IS READ FOR WHAT IT IS, WHATEVER ITS CASE (29 Dec: OCR lists its newer booklets as
   "Question Paper - Problem solving in product design resource booklet", a capital P its listing did not read, so 2022-25 H404-H406 and others
   came with no insert and their questions were withheld for a figure in it; and its "printed answer booklet", its errata and its advance notice articles, read in any case,
   took the question paper's place: 21 papers). The OCR layout (settings.json contentSources) read through tools/lib/board-papers.js over a made-up assessment
   page: the booklet is the paper's insert, the paper its qp, the answer booklet none. Planted: the role read in one case only; the answer
   booklet not skipped. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.join(__dirname, '..', '..');
const BP = require(path.join(ROOT, 'tools/lib/board-papers.js')), SITE = require(path.join(ROOT, 'tools/lib/made-up.js')).PAPERS_SITE;
const entry = (u, label, code) => '<a href="/Images/' + u + '.pdf"  target="_blank" data-link-type="pdf">' + label + '</a>\t\t<span class="unit-code">' + code + '</span>';
const PAGE = '<span>2024 - June series</span>' + [entry('1-question-paper-made-up-design', 'Question paper - Made-up design', 'H999/02'),
  entry('2-question-paper-made-up-design-resource-booklet', 'Question Paper - Made-up design resource booklet', 'H999/02'),
  entry('3-mark-scheme-made-up-design', 'Mark Scheme - Made-up design', 'H999/02'),
  entry('4-question-paper-made-up-statistics-printed-answer-booklet', 'Question Paper - Made-up statistics printed answer booklet', 'H999/03'),
  entry('5-question-paper-made-up-statistics', 'Question paper - Made-up statistics', 'H999/03'),
  entry('6-question-paper-made-up-mechanics-answer-booklet', 'Question paper - Made-up mechanics answer booklet', 'H999/04'),
  entry('7-question-paper-made-up-literacy-erratum', 'Question paper - Made-up literacy erratum', 'H999/05'),
  entry('8-question-paper-made-up-literacy', 'Question paper - Made-up literacy', 'H999/05'),
  entry('9-question-paper-made-up-literacy-advance-notice-article', 'Question paper - Made-up literacy advance notice article', 'H999/05'),
  entry('10-question-paper-made-up-biology-advance-notice-article', 'Question paper - Made-up biology advance notice article', 'H999/06'),
  entry('11-question-paper-made-up-biology-insert', 'Question paper - Made-up biology insert', 'H999/06'),
  entry('12-question-paper-made-up-biology', 'Question paper - Made-up biology', 'H999/06'),
  entry('13-question-paper-made-up-geography-resources-booklet', 'Question paper - Made-up geography resources booklet', 'H999/07'),
  entry('14-question-paper-made-up-geography', 'Question paper - Made-up geography', 'H999/07'),
  entry('15-question-paper-made-up-diversity', 'Question paper - Made-up diversity', 'H999/08'), entry('16-mark-scheme-made-up-diversity', 'Mark scheme - Made-up diversity', 'H999A/08')].join('\n');
/* (a scheme listed under the A level's own code, "H420A/02" beside the paper's "H420/02": OCR's June 2017 schemes, 1 Jan, none read, so
   H420 June 2017 2 had no scheme and its 44 lost keys stayed) */
/* (an answer booklet, an erratum, an advance notice give way to the paper's own file; an answer booklet alone is its paper, as OCR's Y421;
   an advance notice article alone is its insert, as H557's) */
const WANT = 'P-OCR-H999-2406-02 insert 2|P-OCR-H999-2406-02 ms 3|P-OCR-H999-2406-02 qp 1|P-OCR-H999-2406-03 qp 5|P-OCR-H999-2406-04 qp 6'
  + '|P-OCR-H999-2406-05 insert 9|P-OCR-H999-2406-05 qp 8|P-OCR-H999-2406-06 insert 11|P-OCR-H999-2406-06 qp 12|P-OCR-H999-2406-07 insert 13|P-OCR-H999-2406-07 qp 14|P-OCR-H999-2406-08 ms 16|P-OCR-H999-2406-08 qp 15';
function faults(read, plant) {
  const all = JSON.parse(read('data/settings/settings.json')); let L = null;
  (function walk(o) { if (L || !o || typeof o !== 'object') return; if (o.id === 'OCR' && o.kind === 'paper') { L = o; return; } Object.values(o).forEach(walk); })(all);
  if (!L) return ['no OCR paper layout in settings.json'];
  L = Object.assign({}, L);
  if (plant === 'case') L.listing = L.listing.replace(/\[(\w)(\w)\]/g, '$2');
  if (plant === 'skip') delete L.skip;
  if (plant === 'suffix') L.listing = L.listing.replace('\\d{3})[A-Z]?/', '\\d{3})/');
  if (plant === 'notice') L.listing = L.listing.replace(/^/, '(?!<a href="[^"]*advance-notice)');
  let bp = BP;
  if (plant === 'lone') { const file = path.join(ROOT, 'tools/lib/board-papers.js'), m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file));
    m._compile(read('tools/lib/board-papers.js').replace('!f.weak || !strong.has(', '!f.weak && !strong.has('), file); bp = m.exports; }
  if (plant === 'plural') { const file = path.join(ROOT, 'tools/lib/board-papers.js'), m = new Module(file, module); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file));
    m._compile(read('tools/lib/board-papers.js').replace('sources?[\\s_-]?booklet', 'source[\\s_-]?booklet'), file); bp = m.exports; }
  const got = bp.files(L, PAGE, SITE).map(f => f.paper_id + ' ' + f.role + ' ' + f.url.split('/').pop().split('-')[0]).sort().join('|');
  return got === WANT ? [] : ['the OCR layout reads ' + got + ', not ' + WANT];
}
module.exports = { fail: 'a board\'s file is not read for what it is', pass: 'OCR\'s booklets read as inserts in either case; its answer booklets never a question paper',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the role read in one case only', p: 'case' }, { what: 'an answer booklet, an erratum or an advance notice not giving way', p: 'skip' },
    { what: 'an advance notice article not read as the insert', p: 'notice' }, { what: 'a lone answer booklet dropped', p: 'lone' }, { what: 'a "resources booklet" not read as the insert', p: 'plural' }, { what: 'a scheme under the A level\'s code (H420A/02) not read', p: 'suffix' }] };
if (require.main === module) { const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = faults(read);
  f.forEach(x => console.error('board-roles: ' + x)); const missed = module.exports.breaks.filter(b => !faults(read, b.p).length).map(b => b.what);
  missed.forEach(w => console.error('board-roles: a planted break was not caught: ' + w));
  console.log('board-roles: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass + '; ' + module.exports.breaks.length + ' planted breaks caught')); process.exit(f.length || missed.length ? 1 : 0); }
