/* @family. — tools/checks/stem-alone.js A SHARED START WITH NONE OF ITS PARTS IS NO CARD (audit walk, 29 Dec: OCR H481 June 2023 Paper 1 Q1,
   Edexcel 1PG0 Nov 2020 1H Q9b, STA KS2 2025 GPS1 Q32, every part withheld or under another step, their opening words each a card alone with
   no answer box under Answer; Access Tuition Plant Diseases Q1 under a topic none of its parts is under). js/learn.js learnStemOf_ keeps a
   start only while a part it heads is offered, and under no topic of its own. Run on made-up rows. Planted: a start kept with no part; its
   own topic kept. because: word:shows */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let L = read('js/learn.js');
  if (p === 'alone') L = L.replace('return ps.length ? { topics: undefined } : null;', 'return { topics: undefined };');
  if (p === 'topic') L = L.replace('return ps.length ? { topics: undefined } : null;', 'return ps.length ? {} : null;');
  const i = L.indexOf('const LEARN_BYQ_'), j = L.indexOf('\n}\n', L.indexOf('function learnStemOf_(')); if (i < 0 || j < 0) return ['js/learn.js: learnStemOf_ not found'];
  const W = {}; vm.runInNewContext(L.slice(i, j + 2) + '\nthis.f = learnStemOf_;', W);
  const s1 = { row_id: 'S1b', paper_id: 'P', question: '1', part: 'b', kind: 'preamble', topics: ['Paper topic'] };
  const rows = [s1, { row_id: 'Q1a', paper_id: 'P', question: '1', part: 'a', kind: 'question', topics: ['Defence'] }, { row_id: 'Q1bi', paper_id: 'P', question: '1', part: 'b(i)', kind: 'question', topics: ['Defence'] },
    { row_id: 'Q1bii', paper_id: 'P', question: '1', part: 'b(ii)', kind: 'question', topics: ['Drugs'] }];
  const all = () => true, noB = r => !/^Q1b/.test(r.row_id);
  if (W.f(s1, rows, noB) !== null) out.push('a start whose parts are all withheld is still a card (1a, not under it, kept it)');
  const k = W.f(s1, rows, all);
  if (!k) out.push('a start with its parts offered is not a card');
  else if (!('topics' in k) || Object.assign({}, s1, k).topics !== undefined) out.push('a start keeps its own topic, so it shows alone under it');
  return out;
}
module.exports = { run, fail: 'a shared start shows with none of its parts', pass: 'a shared start shows only with a part, under no topic of its own',
  breaks: [{ what: 'a start kept with no part', p: 'alone' }, { what: 'its own topic kept', p: 'topic' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('stem-alone: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('stem-alone: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
