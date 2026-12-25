/* @family. — tools/checks/stem-card.js A QUESTION'S SHARED START IS ITS OWN CARD (owner, 25 Dec): the text, diagram or table above 7a and 7b
   (a preamble row) is a card of its own among the question's rows (js/learn.js learnRows_ puts it in the list), first by its number, with no
   answer box and no marks; js/learn.js learnStems_ lends a part neither its words (`stem`) nor its figure, so each part shows only what sits
   under it. Run on made-up rows. Planted: the shared start kept off the list; its words lent to every part again. because: word:shows */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let L = read('js/learn.js');
  if (p === 'off') L = L.replace('SLICE_ROW_.set(st, +i); out.push(st); }', 'SLICE_ROW_.set(st, +i); }');
  if (p === 'lend') L = L.replace("    const w = wordsOf(s); if (!w) return;\n", "    const w = wordsOf(s); if (!w) return; if (w.html) x.stem = w.html; if (!x[F] && w[F]) fig.set(k(x), w[F]);\n");
  if (!/r\.kind === 'preamble'\) \{ const st = [^\n]*out\.push\(st\); \}/.test(L)) out.push('js/learn.js learnRows_: a question\'s shared start is not a card of its own');
  const i = L.indexOf('function learnStems_('), j = L.indexOf('\n}\n', i); if (i < 0) return out.concat('js/learn.js: learnStems_ not found');
  const W = {}; vm.runInNewContext('var LEARN_STEM_FIG_ = new Set(); var learnFigNeed_ = () => true;\n' + L.slice(i, j + 2) + '\nthis.f = learnStems_; this.S = LEARN_STEM_FIG_;', W);
  const svg = '<svg viewBox="0 0 1 1"></svg>', st = { row_id: 'S7', paper_id: 'P', question: '7' }, a = { row_id: 'Q7a', paper_id: 'P', question: '7', html: 'Find AC.' }, b = { row_id: 'Q7b', paper_id: 'P', question: '7', html: 'Find CE.' };
  W.f([st, a, b], [st], s => (s === st ? { html: '<p>ABCDEFGH is a cube.</p>', diagram: svg } : null), 'diagram');
  [a, b].forEach(x => { if (x.stem != null || x.diagram) out.push(x.row_id + ' shows its shared start (' + (x.stem != null ? 'words' : 'figure') + '), which is the card above it'); if (!W.S.has(x.row_id)) out.push(x.row_id + ' is not known to have its figure on the card above'); });
  return out;
}
module.exports = { run, fail: 'a question\'s shared start is not its own card', pass: 'a shared start is its own card; each part only what sits under it',
  breaks: [{ what: 'the shared start kept off the list', p: 'off' }, { what: 'its words lent to every part again', p: 'lend' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('stem-card: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('stem-card: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
