/* @family. — tools/checks/ms-cells.js ONE READER OF A MARK SCHEME'S CELL (tools/lib/ms-flow.js; owner: never a wrong score): an AQA
   science cell as pdftotext lays it out gives a key only where it is sure, with its "allow" notes as alternatives; the table's own columns
   (mark, AO, spec ref, header, page title) never join a key; a cell of notes alone (a matching question's lines are drawn), a cell over two
   lines, a "do not accept" note, a key a tick-box does not print and a part worth two marks give none ("Can not be marked yet").
   Planted: the columns kept; an "allow" alternative dropped; a note-only cell given a key. because: owner */
'use strict';
const path = require('path'), Module = require('module');
const H = '\n\n                                                                   AO /\n Question                Answers              Extra information     Mark\n                                                                   Spec. Ref.\n';
/* [cell text (its question number already cut), marks, tick-box options or null, { answer, accept } or null] */
const CELLS = [['      9                                                     1       AO2\n                                                            4.1.1.1\n' + H, 1, '2 3 6 9', { answer: '9', accept: '' }],
  ['      iron                    allow Fe                   1        AO1\n                                                           4.10.3.2\n\f            MARK SCHEME – GCSE CHEMISTRY – 8462/2F – JUNE 2025\n', 1, null, { answer: 'iron', accept: 'rule: points max 1; iron / Fe' }],
  ['      4 / four                                                 1       AO1\n                                                          4.6.1.2\n', 1, null, { answer: '4', accept: 'rule: points max 1; 4 / four' }],
  ['      carbon dioxide           ignore CO                   1       AO1\n                                                           4.8.3.3\n' + H, 1, null, { answer: 'carbon dioxide', accept: '' }],
  ['                                                                 AO1\n                                                          4.8.3.1\n                                                          RPA7\n\n                                                     1\n\n                                                     1\n\n             do not accept more than one line from a box on the left\n' + H, 2, null, null],
  ['                                                                 AO1\n                                                          4.8.3.1\n\n             do not accept more than one line from a box on the left\n', 1, null, null],
  ['      put sample on (metal) wire    ignore references to cleaning    1       AO1\n                                                       4.8.3.1\n             hold wire in (blue / non-                         1      RPA7\n             luminous) flame\n', 1, null, null],
  ['      ignore spelling                                       1       AO1\n                                                    4.8.3.1\n', 1, null, null],
  ['      23 / twenty three          do not accept 23 pairs          1       AO1\n', 1, null, null],
  ['      propene                                                   1       AO1\n', 1, 'Ethene Propane Butene', null],
  ['      evaporation                allow vaporisation                1       AO1\n             allow boiling\n', 1, null, null],
  ['      0.1 ºC                                                    1       AO2\n', 1, null, null],
  /* AQA 8525 (computer science): a page of marking guidance is no key */
  ['      2 marks for AO3 (design), 3 marks for AO3 (program)                                5\n      Program Design\n      Mark A for using meaningful variable names;\n\f            MARK SCHEME – GCSE COMPUTER SCIENCE – 8525/1A – JUNE 2022\n', 5, null, null],
  ['      osmosis                                                   2       AO1\n', 2, null, null]];
function faults(read, plant) {
  let src = read('tools/lib/ms-flow.js');
  let pp = read('tools/gen/paper-pdfs.js'); if (plant === 'cs') pp = pp.replace('/Extra information|Marking guidance/', '/Extra information/');
  if (plant === 'columns') src = src.replace("if (FURN.test(x.t)) return;", '');
  if (plant === 'allow') src = src.replace('alts.push(...m[1].split(', '[].push(...m[1].split(');
  if (plant === 'notes') src = src.replace('if (NOTE.test(x.t)) { e.push(x.t); return; }', '');
  const m = new Module(path.join(__dirname, '..', 'lib', 'ms-flow.js')); m.paths = Module._nodeModulePaths(path.join(__dirname, '..', 'lib'));
  try { m._compile(src, m.id); } catch (e) { return ['the cell reader does not load: ' + e.message]; }
  const F = m.exports, out = [];
  CELLS.forEach(([text, marks, opts, want]) => { const inQ = opts ? k => new RegExp('(^|[^a-z0-9])' + k + '(?![a-z0-9])', 'i').test(opts) : null;
    const got = F.keyOf(F.rowsOfLayout(text), marks, inQ);
    if (JSON.stringify(got) !== JSON.stringify(want)) out.push(JSON.stringify(text.split('\n')[0].trim()) + ' gives ' + JSON.stringify(got) + ', not ' + JSON.stringify(want)); });
  /* the markscheme step reads cells by the same flow */
  const ct = plant === 'flowkey' ? read('tools/content.js').replace(/const K = keyOf\([^;]*;/, 'const K = { answer: flow(r.cell) };') : read('tools/content.js');
  if (!/require\('\.\/lib\/ms-flow\.js'\)/.test(ct) || /\nfunction flow\(/.test(ct)) out.push('tools/content.js has a second cell reader');
  /* ONE KEY DECISION: the markscheme step takes a cell's key only through keyOf, as the papers' reader does; never its whole flow */
  if (!/const K = keyOf\(r\.cell,/.test(ct) || /\bflow\(r\.cell\)/.test(ct)) out.push('tools/content.js markscheme keys a cell by its own decision (use ms-flow.js keyOf)');
  if (!/aqaTable = [^\n]*Marking guidance/.test(pp)) out.push('tools/gen/paper-pdfs.js keeps an AQA 8525 page (Marking guidance) as its key, not through the one reader');
  if (!/MSF\.keyOf\(MSF\.rowsOfLayout\(/.test(pp)) out.push('tools/gen/paper-pdfs.js does not read AQA cells by the one reader');
  return out;
}
module.exports = { fail: 'a mark scheme cell gives a key it is not sure of', pass: 'AQA cells give a key only where sure, with their allow alternatives; columns and notes never a key',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'the markscheme step keying a whole cell', p: 'flowkey' }, { what: 'the table columns kept', p: 'columns' }, { what: 'an allow alternative dropped', p: 'allow' }, { what: 'a note-only cell given a key', p: 'notes' }, { what: 'AQA 8525 pages kept as keys', p: 'cs' }] };
