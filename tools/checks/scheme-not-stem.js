/* @family. — tools/checks/scheme-not-stem.js A MARK SCHEME NEVER SHOWS ITS QUESTION'S WORDS (owner.json Questions: the Mark scheme tag shows
   the scheme; live 25 Dec: P-9MA0-2406-31 Q1b's scheme showed its shared start "Xian rolls a fair die 10 times…"): js/learn.js learnScheme_
   copies a question's details onto its scheme but never its words (what its lib_has names, its shared start `stem`, its `html`), only the
   `shows` the scheme holds. Run on a made-up part with a shared start. Planted: every detail copied again. because: should.true */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let L = read('js/learn.js');
  if (plant && plant.p === 'copy') L = L.replace('hide.indexOf(f) === -1 && qWords.indexOf(f) === -1', 'hide.indexOf(f) === -1');
  const src = [(/^const LEARN_Q_WORDS_ = [^\n]*/m.exec(L) || [''])[0], (/^function learnScheme_\(x\) \{[\s\S]*?\n\}\n/m.exec(L) || [''])[0]];
  if (src.some(s => !s)) return ['js/learn.js: learnScheme_ or LEARN_Q_WORDS_ not found'];
  const S = { detail: 'paper_side', question: 'Question', scheme: 'Mark scheme', shows: ['answer', 'mark_words'] };
  const W = { defOf_: () => ({ answer: { side: S, key: 'answer' } }), learnWire_: x => x.row_id || 'q:1', libOf_: () => ({ private: [] }), libAct_: () => 'question', LEARN: { words: {} }, learnInLang_: w => w };
  try { vm.runInNewContext(src.join('\n') + '\nthis.m = learnScheme_({ row_id: "q:P-1|1b", paper_id: "P-1", question: "1", lib_has: "html answer", stem: "Xian rolls a fair die 10 times.", html: "Find the probability.", answer: "0.3" });', W); } catch (e) { return ['learnScheme_ does not run: ' + e.message]; }
  const m = W.m, out = [];
  if (!m) return ['learnScheme_ made no scheme for a question that holds its key'];
  ['stem', 'html'].forEach(f => { if (m[f] != null) out.push('the mark scheme carries its question\'s `' + f + '` ("' + m[f] + '"), so the Mark scheme tag shows the question'); });
  return out;
}
module.exports = { run, fail: 'a mark scheme shows its question\'s words', pass: 'a mark scheme carries none of its question\'s words',
  breaks: [{ what: 'every detail copied onto the scheme again', p: 'copy' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('scheme-not-stem: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('scheme-not-stem: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
