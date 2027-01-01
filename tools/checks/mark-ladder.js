/* @family. — tools/checks/mark-ladder.js A LEVELLED SCHEME'S LADDER IS READ WHEREVER THE BOARD PRINTS ITS MARKS (owner, 1 Jan: essays marked
   by the site, no AI, and well). js/mark-words.js mwScheme_ reads "Level 3 (5-6)"; the boards also print the marks in a column of their own,
   far from the head ("Level 4 Perceptive, detailed … 16–20 marks", AQA's two-column grids), after the descriptor ("L5: Answers will … 21-25",
   AQA history), or as bare bands with no head ("8–10 Answers in this band …", AQA sociology). In a sample of 88 live essay keys the ladder
   was read on 20 before mwLadder_ and on 46 after. Each shape here, made up in the board's own form, must read its whole ladder; a mention of
   a level with no marks ("exceed the Level 6 descriptors") never adds one. A "Level   Marks" table's rows read (AQA politics, geography). Two objectives' ladders each read (AQA RS's 10 and 15). Planted: the fallback unread, heads only, bands only, the second ladder dropped. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..');
const GRID = 'Level Skills Descriptors Indicative Standard\nLevel 4 Perceptive, detailed evaluation: • Develops a convincing and critical response to the focus '
  + 'of the statement, • shows perceptive understanding of the writer\'s methods. The writer uses the repeated circular motion as a symbol.\n16–20 marks\n'
  + 'Level 3 Clear, relevant evaluation: • Makes a clear and relevant response. It says the hyena ran in circles.\n11–15 marks\nLevel 2 Some evaluation: '
  + '• Makes some response.\n6–10 marks\nLevel 1 Simple, limited evaluation: • Makes a simple, limited response.\n1–5 marks';
const HIST = 'Generic Mark Scheme L5: Answers will display a very good understanding of the full demands of the question. They will be well-organised. 21-25\n'
  + 'L4: Answers will display a good understanding of the demands of the question. 16-20\nL3: Answers will show a reasonable understanding. 11-15\n'
  + 'L2: Answers will be either descriptive or partial. 6-10\nL1: Answers will be generalist. 1-5';
const BANDS = '8–10 Answers in this band will show very good knowledge and understanding of two reasons.\n4–7 Answers in this band will show a reasonable to good '
  + 'knowledge of one or two reasons.\n1–3 Answers in this band will show limited knowledge.\n0 No relevant points.';
const NOISE = 'Examiners are encouraged to reward answers that exceed the Level 6 descriptors. Indicative content: • the island as paradise • descent into savagery';
const TWO = 'AO1 grid (10 marks)\nLevel 3 • Knowledge accurate is accurate, relevant and fully developed in breadth and depth with very good use of evidence\n  8–10 marks\nLevel 2 • Some knowledge is accurate, relevant and fully developed in breadth and depth with very good use of evidence\n  4–7 marks\nLevel 1 • Basic is accurate, relevant and fully developed in breadth and depth with very good use of evidence\n  1–3 marks\n'
  + 'AO2 grid (15 marks)\nLevel 3 • A very well-focused response is accurate, relevant and fully developed in breadth and depth with very good use of evidence\n  11–15 marks\nLevel 2 • A general response is accurate, relevant and fully developed in breadth and depth with very good use of evidence\n  6–10 marks\nLevel 1 • A basic response is accurate, relevant and fully developed in breadth and depth with very good use of evidence\n  1–5 marks';
const TABLE = 'Target AO1: 6 marks, AO2: 3 marks\n  Level Marks     Descriptors\n        3    7–9     • detailed knowledge of relevant concepts (AO1)\n'
  + '        2    4–6     • generally sound knowledge (AO1)\n        1    1–3     • limited knowledge (AO1)\n        0     0      • nothing worthy of credit.';
const GEO = '   Level       Marks        Description\n     3          5–6     AO2 – Shows thorough understanding\n (Detailed)\n     2 (Clear)   3–4     AO2 – Shows some understanding\n     1 (Basic)   1–2     AO2 – Shows limited understanding\n                 0       No relevant content.';
const CASES = [[TABLE, 9, [[1, 1, 3], [2, 4, 6], [3, 7, 9]]], [GEO, 6, [[1, 1, 2], [2, 3, 4], [3, 5, 6]]], [TWO, 25, [[1, 1, 3], [1, 1, 5], [2, 4, 7], [2, 6, 10], [3, 8, 10], [3, 11, 15]]], [GRID, 20, [[1, 1, 5], [2, 6, 10], [3, 11, 15], [4, 16, 20]]], [HIST, 25, [[1, 1, 5], [2, 6, 10], [3, 11, 15], [4, 16, 20], [5, 21, 25]]],
  [BANDS, 10, [[1, 1, 3], [2, 4, 7], [3, 8, 10]]], [NOISE, 30, []], ['Level 3 (5-6 marks) Detailed. Level 2 (3-4 marks) Some. Level 1 (1-2 marks) Basic. Indicative content: • burning fossil fuels releases carbon dioxide', 6, [[1, 1, 2], [2, 3, 4], [3, 5, 6]]]];
const PLANTS = { unread: ['if (far.length > levels.length)', 'if (false)'], heads: ['return rising(L) ? L : [];', 'return [];'],
  bands: ['if (G.every(rising)) return [].concat(...G);', 'if (0) return [];'],
  table: ['if (MW_TABLE.test(text)) {', 'if (0) {'],
  twoao: ['if (!two) return; seen = new Set(); G.push([]);', 'return;'] };
function faults(read, plant) {
  let src = read('js/mark-words.js'); if (PLANTS[plant]) src = src.replace(PLANTS[plant][0], PLANTS[plant][1]);
  const box = { module: undefined }; vm.runInNewContext(src + '\nthis.S = mwScheme_;', box);
  const out = [];
  CASES.forEach(([s, of, want]) => { const S = box.S(s, of), got = JSON.stringify((S ? (S.blocks ? [].concat(...S.blocks.map(b => b.levels)) : S.levels) : []).map(l => [l.n, l.lo, l.hi]).sort((a, b) => a[0] - b[0]));
    if (got !== JSON.stringify(want)) out.push('the ladder of "' + s.slice(0, 50).replace(/\n/g, ' ') + '…" read as ' + got + ', not ' + JSON.stringify(want)); });
  return out;
}
module.exports = { fail: 'a levelled scheme\'s ladder is not read', pass: 'levelled schemes read their ladder wherever the board prints the marks',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [['unread', 'the far-marks reading unused'], ['heads', 'bare bands unread'], ['bands', 'heads with far marks unread'], ['twoao', 'a second objective\'s ladder dropped'], ['table', 'a levels table\'s rows unread']].map(([p, what]) => ({ p, what })) };
if (require.main === module) { const r = p => fs.readFileSync(path.join(ROOT, p), 'utf8'), f = faults(r, null); f.forEach(x => console.error('mark-ladder: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(r, b.p).length) console.error('mark-ladder: break "' + b.what + '" not caught'); });
  console.log('mark-ladder: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
