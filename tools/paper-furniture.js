#!/usr/bin/env node
/* @family. — tools/paper-furniture.js A PAGE'S FURNITURE NEVER REACHES A QUESTION'S WORDS (live walk, 25 Dec: "Copyright Information" ended
   1,581 papers' last question, "[Turn over]", "PLEASE TURN OVER FOR SECTION C", SATs item codes "NFER Unique ID: OCT10" and "5N1 Hundred
   Counting", lone "•"). The importer's own words() reads the lines a printed page holds; the question's words must come through and every piece
   of furniture must go; and a cover's level is the qualification it names (an A Level cover never GCSE). `--plants`: each rule taken out of tools/gen/paper-pdfs.js must be caught. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'tools/gen/paper-pdfs.js');
const KEEP = ['Evaluate the impact of Jewish feminism on Jewish society.', '3D shapes have faces.', 'Item C shows the firm\'s sales.',
  /* a figure taken out for copyright: its note stays, so js/shared-lost.js LEARN_LOST_MARK_ withholds the question (26 Dec) */ 'Item removed due to third party copyright restrictions'];
const JUNK = [/* a paper read by position letter-spaces its caps (walk, 28 Dec: AQA 7677 Q03, Q06; before the paper's end, which cuts what follows) */
  '                          ANSWER  IN  THE  SPACES  PROVIDED', '            DO  NOT  WRITE  ON  THIS  PAGE', '[Turn over]', 'PLEASE TURN OVER FOR SECTION C', 'NFER Unique ID: OCT10                   ', '5N1 Hundred Counting', '5N5 Hot_cold', '•', '●',
  '*P66557A0524*                                Turn over', 'PLEASE DO NOT WRITE ON THIS PAGE', 'Do not write', '*03*',
  'END OF QUESTION PAPER', 'Oxford Cambridge and RSA', 'Copyright Information', 'OCR is committed to seeking permission to reproduce all third-party content.'];
const PLANTS = {
  end: s => s.replace("end = all.findIndex(l => PAPER_END.test(l.trim()))", 'end = -1'),
  more: s => s.replace("!FURNITURE_MORE.test(l.trim().replace(/\\s+/g, ' ')) &&", ''),
  spaced: s => s.split(".trim().replace(/\\s+/g, ' '))").join(')'),
  alevel: s => s.replace('if (gce && a) stage.splice(0, stage.length, a);', ''),
  ft: s => s.replace("if (!out.includes(r)) out.push(r);", ''),
  ftlater: s => s.replace("refs.some(r => r >= mine)", 'false'),
  codes: s => s.replace('nfer unique id:?\\s*\\S+|\\d[A-Z]{1,2}\\d{1,2}[a-z]?\\s+[A-Z][\\w ]{2,40}|', '')
};
function check(plant) {
  let src = fs.readFileSync(SRC, 'utf8');
  if (plant) { const t = PLANTS[plant](src); if (t === src) return ['plant ' + plant + ' did not apply']; src = t; }
  const m = { exports: {} };
  vm.runInNewContext(src, { module: m, exports: m.exports, require: x => require(x.startsWith('.') ? path.join(ROOT, 'tools/gen', x) : x), __dirname: path.dirname(SRC), __filename: SRC, process, console, Buffer, setTimeout, URL });
  const got = m.exports.words(KEEP.slice(0, 2).join('\n') + '\n' + KEEP.slice(2).join('\n') + '\n' + JUNK.join('\n')).split('\n'), out = [];
  KEEP.forEach(k => { if (!got.includes(k)) out.push('the question\'s words lost: ' + k); });
  got.filter(l => !KEEP.includes(l)).forEach(l => out.push('furniture kept as words: ' + JSON.stringify(l)));
  /* an A Level cover is the A-Level's stage (Pearson 9BS0 was minted as GCSE); a GCSE cover stays GCSE */
  const C = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), M = m.exports.mintFrom([], C('data/settings/curriculum/england/chain.json'), require('./lib/one-settings.js').values().iscedLevels.school.uk);
  const lv = t => M.cover('9BS0', t).level;
  if (lv('Pearson Edexcel Level 3 GCE\nBusiness\nAdvanced\nPAPER 2') !== 'A-Level') out.push('an A Level cover (Level 3 GCE Business) made as ' + lv('Pearson Edexcel Level 3 GCE\nBusiness\nAdvanced\nPAPER 2'));
  if (lv('Pearson Edexcel Level 1/Level 2 GCSE (9-1)\nBusiness\nPaper 1') !== 'GCSE') out.push('a GCSE cover not made as GCSE');
  /* a scheme's follow-through over an earlier part kept as the part's rule; never one over itself or a later part */
  const ft = m.exports.ftRules('M1 ft their (a) × 3\nA1 for 42 or ft\nB1ft (b) ÷ 2 correctly evaluated', 'b');
  if (JSON.stringify(ft) !== JSON.stringify(['rule: ft their (a) × 3'])) out.push('follow-through rules read ' + JSON.stringify(ft) + ', not ["rule: ft their (a) × 3"]');
  const neg = m.exports.ftRules('1FT FT (–their (b) ÷ 10)', 'ci');
  if (JSON.stringify(neg) !== JSON.stringify(['rule: ft -their (b) ÷ 10'])) out.push('a follow-through with a leading minus read ' + JSON.stringify(neg));
  /* an examiner report read per question: each "Question N (a)" line starts that question's words; a contents line or a running head never does */
  const pg = (b, i) => 'REPORT ON THE EXAMINATION - 8300/1H\n' + b + '\n' + i + ' of 3';
  const rep = require('./gen/paper-reports.js').split([pg('Contents\n   Question 1 (a) ......... 4', 1), pg('Question 1 (a)\nWell answered.\nQuestion 2', 2), pg('Most gave 11.', 3)].join('\f'));
  if (JSON.stringify(rep.map(x => x.question + ':' + x.text.replace(/\s+/g, ' ').trim())) !== JSON.stringify([':Contents Question 1 (a) ......... 4', '1a:Well answered.', '2:Most gave 11.'])) out.push('an examiner report read per question as ' + JSON.stringify(rep));
  return out;
}
const bad = check(null); bad.forEach(b => console.log('paper-furniture: ' + b));
let missed = 0;
if (process.argv.includes('--plants')) for (const p of Object.keys(PLANTS)) { const g = check(p); if (!g.length) { missed++; console.log('paper-furniture: planted break "' + p + '" was NOT caught'); } else console.log('paper-furniture: planted "' + p + '" caught: ' + g[0]); }
console.log('paper-furniture: ' + (bad.length || missed ? 'FAIL' : 'every piece of page furniture kept off the question\'s words'));
process.exit(bad.length || missed ? 1 : 0);
