/* @family. — tools/checks/ms-centred-row.js A SCHEME ROW'S NUMBER IS CENTRED IN ITS ROW, AND ITS KEY IS ITS ANSWER LINE (maths audit, 1 Jan:
   AQA 8300 June 2022 3H's 12(a) held 12(b)'s statements and the working line "or 45", so "045" scored 2 of 2; Nov 2017 3H's 15 held 16's
   "36"; "10      B1" marked nothing). Through the one reader (tools/gen/paper-pdfs.js centredRows, rowKey), on rows laid out as pdftotext
   lays out those schemes: each number takes the lines set above it in its row, never a figure under Answer ("       4   B1") nor an even
   page's number; each key is the answer line with its codes off, where the row's codes add up to the part's marks, else none.
   Planted: the rows left as printed; a number under Answer read as a row; a key kept whose codes do not add up; the Comments column's marks added;
   a table's last cell taken as its key. because: owner (never a wrong score) */
'use strict';
const path = require('path'), Module = require('module'), FILE = 'tools/gen/paper-pdfs.js';
const PLANTS = {
  printed: t => t.replace("if (!lines.some(l => ROW_HEAD.test(l))) return lines;", 'return lines;'),
  column: t => t.replace("m[1].replace(/\\f/g, '').length <= qEnd && ", ''),
  sum: t => t.replace('const k = +marks > 0 && sum === +marks && key ? key : whole', 'const k = key || whole'),
  comments: t => t.replace('L.forEach(x => { if (x.code && x.at > markX + 6) x.code = null; });', ''),
  table: t => t.replace("key = main.length === 1 ? main[0]", "key = main.length ? main[main.length - 1]"),
};
const MS = [
  '      Q                   Answer                    Mark                   Comments', '',
  '     1      trapezium                                B1', '', '', '',
  '2', '                               MARK SCHEME – GCSE MATHEMATICS – 8300/3H – JUNE 2022', '', '',
  ' Q                   Answer               Mark                       Comments', '',
  '                                                   oe',
  '        180 − 90 ÷ 2', '        or', '                                           M1',
  '        tan–1 1', '2(a)    or 45', '',
  '        315                                A1      SC1 the reverse bearing', '',
  '                                      Additional Guidance', '', '        tan 1 unless recovered          M0', '', '',
  ' Q                   Answer               Mark                       Comments', '',
  '             Correct explanation that the ship        B1      eg that would take the ship over land',
  '             would be on land', '',
  '     2(b)    Examples of statements', '',
  '             Must be over 180°                                                                  B1', '', '',
  ' Q                    Answer                    Mark                       Comments', '',
  '       4                                                  B1 correct partial simplification',
  '                                                 B2       eg  20/4 or 10w/2w', '',
  '3                                         Additional Guidance', '',
  '       Correct answer followed by further work                          B1', ''].join('\n');
/* (a row read by its columns: Nov 2022 2F 24a's Comments column "B1 61.4656 or 61.5", never added nor its key; Nov 2018 2F 11a's table of
   three cells, no one key) */
const CELLS = [
  ' Q              Answer                                  Mark                       Comments', '',
  '             74.0656                                             B1 61.4656 or 61.5 or 61.47',
  '             or 74.1',
  '1(a)                                                             or 61.466',
  '             or 74.07',
  '             or 74.066                                  B2', '', '', '',
  ' Q              Answer                                  Mark                       Comments', '',
  '           Correct values and units                               B2',
  '            Flour          180 grams                              two or three correct values',
  '2(a)        Eggs             3 (eggs)                             B1',
  '            Milk           315 millilitres              B3', ''].join('\n');
function load(read, plant) {
  const src = read(FILE), t = plant ? PLANTS[plant](src) : src; if (plant && t === src) return null;
  const m = new Module(path.join(__dirname, '..', '..', FILE)); m.filename = m.id; m.paths = Module._nodeModulePaths(path.dirname(m.id)); m._compile(t, m.id); return m.exports;
}
function run(read, tracked, plant) {
  const P = load(read, plant && plant.p); if (!P) return ['the plant did not apply: ' + plant.p];
  const bad = [], L = P.centredRows(MS.split('\n')).join('\n').replace(P.MS_INDENT, '').split('\n'), got = P.parts(L.slice(L.findIndex(l => /^1\b/.test(l))).join('\n'), 'P-AQA-8300-2206-3H', true), by = new Map(got.map(x => [P.placeOf(x.q, x.part), x.text]));
  const a = by.get('2a') || '', b = by.get('2b') || '';
  if (!/180 − 90/.test(a) || !/315/.test(a)) bad.push('12(a)\'s row is not read whole under its centred number: ' + JSON.stringify(a.slice(0, 120)));
  if (/ship|180°/.test(a) || !/ship/.test(b)) bad.push('12(b)\'s lines set above its number are read as 12(a)\'s');
  const at3 = L.findIndex(l => /^3(?:\s|$)/.test(l)), at4 = L.findIndex(l => /\b4\s+B1/.test(l)), row3 = at3 < 0 ? '' : [L[at3].replace(/^3/, ' ')].concat(L.slice(at3 + 1)).join('\n');
  if (at3 < 0 || at4 < at3) bad.push('a figure under Answer ("       4   B1") is read as a row number: row 3 does not head its own answer');
  if (!L.some((l, i) => l === '2' && /MARK SCHEME/.test(L[i + 1] || ''))) bad.push('an even page\'s number "12" is read as a row');
  const k = P.rowKey(a, 2), k1 = P.rowKey('        315          A1\n', 2), k2 = P.rowKey(row3, 2);
  if (k !== '315') bad.push('12(a)\'s key is not its answer line "315": ' + JSON.stringify(k));
  if (k1) bad.push('a key whose codes (1) do not add up to its part\'s marks (2) is kept: ' + JSON.stringify(k1));
  if (k2 !== '4') bad.push('a whole-part B2 with its lesser B1 beside it does not give its answer "5": ' + JSON.stringify(k2));
  const cells = new Map(); P.centredRows(CELLS.split('\n'), cells); const o = {};
  const c1 = P.rowCellKey(cells.get('1a'), 2, o), c2 = P.rowCellKey(cells.get('2a'), 3);
  if (c1 !== '74.0656' || (o.alts || []).indexOf('61.5') !== -1) bad.push('a row\'s Comments column ("B1 61.4656 or 61.5") is read as its Mark column or its key: ' + JSON.stringify([c1, o.alts]));
  if (c2) bad.push('a table of three cells ("Flour / Eggs / Milk") gives one of them as the key: ' + JSON.stringify(c2));
  return bad;
}
module.exports = { fail: 'a scheme row\'s centred number or its key is misread', pass: 'each row takes the lines above its centred number; its key is its answer line where its codes add up',
  run, breaks: [{ what: 'the rows left as printed', p: 'printed' }, { what: 'a number under Answer read as a row', p: 'column' }, { what: 'a key kept whose codes do not add up', p: 'sum' }, { what: 'the Comments column\'s marks added', p: 'comments' }, { what: 'a table\'s last cell taken as its key', p: 'table' }] };
if (require.main === module) { const fs = require('fs'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = run(R); console.log('ms-centred-row: ' + (f.length ? f.join('; ') : module.exports.pass)); module.exports.breaks.forEach(b => { const r = run(R, null, b); console.log('planted ' + b.what + ': ' + (r.length ? 'caught' : 'MISSED')); }); process.exit(f.length ? 1 : 0); }
