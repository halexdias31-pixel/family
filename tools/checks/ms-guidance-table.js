/* @family. — tools/checks/ms-guidance-table.js A SCHEME TABLE'S HEADS ARE NEVER AN ANSWER, AND A "MARKING GUIDANCE" TABLE IS READ AS CELLS ONLY
   WHERE A SHAPE NAMES ITS PAPER (owner, 27 Dec: Q-AQA-7191-2406-2-02's scheme held Q03's guidance; Biblical Hebrew 7677's ended "Qu Accept Mark
   Notes"; 29 Dec, History 8145's bands mid-sentence): tools/gen/paper-pdfs.js schemeClean is run on a made-up part's scheme text (column heads, a running head, the next section's heading)
   and must leave the guidance alone; the cell-table test must ask for a shape before taking "Marking guidance". Planted: heads kept; any
   "Marking guidance" read as cells. */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let s = read('tools/gen/paper-pdfs.js');
  if (p === 'heads') s = s.replace(".filter(l => !MS_RUNNING.test(l)", ".filter(l => l || !MS_RUNNING.test(l)");
  if (p === 'band') s = s.replace('L.splice(i + 1, 1); i--;', 'break;');
  if (p === 'cells') s = s.replace(' && !!MSF.shapeOf(cells, pid)', '');
  const a = s.indexOf('const MS_HEAD_WORDS = '), b = s.indexOf('\n/* A PAPER, READ WHOLE', a), C = {};
  const txt = '   Define the term high culture.     2\n\n   Two marks for a satisfactory definition.\n   MARK SCHEME – AS SOCIOLOGY – 7191/2 – JUNE 2024\n   No marks for no definition.\n\n                Section B\n          Topic B1 Culture and Identity\n                                       Total\nQu                                     Marking guidance\n                                       marks\nQu          Accept        Mark        Notes\n';
  const band = 'Level 2:    Developed analysis of interpretations based on               3\u20134\ntheir content\nStudents may progress.\nLevel 1:    Simple analysis                 1\u20132\nStudents identify.';
  try { vm.runInNewContext((a < 0 ? '' : s.slice(a, b)) + '; this.r = schemeClean(' + JSON.stringify(txt) + '); this.b = schemeClean(' + JSON.stringify(band) + ');', C); } catch (e) { C.r = 'throws ' + e.message; }
  const want = '   Define the term high culture.     2\n\n   Two marks for a satisfactory definition.\n   No marks for no definition.';
  if (C.r !== want) out.push('tools/gen/paper-pdfs.js schemeClean leaves a scheme table\'s heads in an answer: ' + JSON.stringify(C.r));
  if (C.b !== 'Level 2:    Developed analysis of interpretations based on their content               3\u20134\nStudents may progress.\nLevel 1:    Simple analysis                 1\u20132\nStudents identify.') out.push('tools/gen/paper-pdfs.js schemeClean leaves a level\'s mark band mid-sentence ("based on 3\u20134 their content"): ' + JSON.stringify(C.b));
  const k = s.indexOf('const cellTable = '), D = { MSF: { shapeOf: (c, pid) => (/^P-AQA-8525-/.test(pid) ? {} : null) } };
  try { vm.runInNewContext((k < 0 ? '' : s.slice(k, s.indexOf('\n', k))) + '; this.soc = cellTable("Qu   Marking guidance   Total marks", [{}], "P-AQA-7191-2406-2"); this.cs = cellTable("Question  Part  Marking guidance", [{}], "P-AQA-8525-2206-1A"); this.sci = cellTable("Answers   Extra information   Mark", [{}], "P-AQA-8464-2206-1F");', D); } catch (e) { D.soc = 'throws ' + e.message; }
  if (D.soc !== false || D.cs !== true || D.sci !== true) out.push('tools/gen/paper-pdfs.js cellTable reads an essay scheme as cells, or a shaped one not: ' + JSON.stringify([D.soc, D.cs, D.sci]));
  if (!s.includes('a.forEach(x => { x.text = schemeClean(x.text); });')) out.push('tools/gen/paper-pdfs.js read does not clean each scheme part (schemeClean)');
  return out;
}
module.exports = { run, fail: 'a mark scheme\'s table heads reach an answer, or an essay scheme is read as cells', pass: 'scheme table heads are dropped; only a shaped paper is read as cells',
  breaks: [{ what: 'table heads kept', p: 'heads' }, { what: 'every Marking guidance table read as cells', p: 'cells' }, { what: 'a level\'s band left mid-heading', p: 'band' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('ms-guidance-table: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('ms-guidance-table: planted break not caught: ' + missed.join(', '));
  console.log('ms-guidance-table: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
