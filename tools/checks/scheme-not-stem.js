/* @family. — tools/checks/scheme-not-stem.js A MARK SCHEME NEVER SHOWS ITS QUESTION'S WORDS (owner.json Questions: the Mark scheme tag shows
   the scheme; live 25 Dec: P-9MA0-2406-31 Q1b's scheme showed its shared start "Xian rolls a fair die 10 times…"): js/learn.js learnScheme_
   copies a question's details onto its scheme but never its words (what its lib_has names, its shared start `stem`, its `html`), only the
   `shows` the scheme holds. Run on a made-up part with a shared start. Planted: every detail copied again. because: should.true */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let L = read('js/learn.js');
  if (plant && plant.p === 'copy') L = L.replace('hide.indexOf(f) === -1 && qWords.indexOf(f) === -1 && f !== \'stem\'', 'hide.indexOf(f) === -1');
  const src = [(/^function learnScheme_\(x\) \{[\s\S]*?\n\}\n/m.exec(L) || [''])[0]];
  if (src.some(s => !s)) return ['js/learn.js: learnScheme_ not found'];
  const S = { detail: 'paper_side', question: 'Question', scheme: 'Mark scheme', shows: ['answer', 'mark_words'] };
  const W = { defOf_: () => ({ answer: { side: S, key: 'answer' } }), learnWire_: x => x.row_id || 'q:1', libOf_: () => ({ private: [] }), libAct_: () => 'question', LEARN: { words: {} }, learnInLang_: w => w };
  try { vm.runInNewContext(src.join('\n') + '\nthis.m = learnScheme_({ row_id: "q:P-1|1b", paper_id: "P-1", question: "1", lib_has: "html answer", stem: "Xian rolls a fair die 10 times.", html: "Find the probability.", answer: "0.3" });', W); } catch (e) { return ['learnScheme_ does not run: ' + e.message]; }
  const m = W.m, out = [];
  if (!m) return ['learnScheme_ made no scheme for a question that holds its key'];
  ['stem', 'html'].forEach(f => { if (m[f] != null) out.push('the mark scheme carries its question\'s `' + f + '` ("' + m[f] + '"), so the Mark scheme tag shows the question'); });
  /* AND THE SCHEME'S OWN WORDS NEVER OPEN WITH THE QUESTION (live, 27 Dec: AQA 7191 June 2024 Paper 2): js/shared-mark-one.js markSchemeWords_ */
  let M = read('js/shared-mark-one.js');
  if (plant && plant.p === 'echo') M = M.replace('let on = false; while (ps.length > 1 && echo(ps[0], on)) { ps.shift(); on = true; }', '').replace(' v = lead(v);', '');
  /* AND NOT AS THE HEAD OF ONE LINE WITH ITS GUIDANCE (paper walk, 31 Dec: OCR J125 June 2022 01): the question and its marks cut, the guidance kept */
  if (plant && plant.p === 'inline') M = M.replace(' v = lead(v);', '');
  const ms = [(/^const markPlain_ = .*\n/m.exec(read('js/shared-marking.js')) || [''])[0], (/^function markSchemeWords_\(x, A\) \{[\s\S]*?\n\}\n/m.exec(M) || [''])[0]];
  if (ms.some(s => !s)) return out.concat(['js/shared-mark-one.js: markSchemeWords_ not found']);
  const C = {}; try { vm.runInNewContext(ms.join('\n') + '\nthis.o = markSchemeWords_({ card: JSON.stringify({ lib_has: "html answer" }), html: "<p>Outline two characteristics of field experiments.</p>", answer: "<p>Outline two characteristics of field experiments.   4</p><p>Two marks for each.</p>" }, { side: ' + JSON.stringify(S) + ' });', C); } catch (e) { return out.concat(['markSchemeWords_ does not run: ' + e.message]); }
  if (!C.o || /Outline two/.test(C.o.answer || '') || !/Two marks/.test(C.o.answer || '')) out.push('the mark scheme\'s words open with the question\'s own ("' + (C.o && C.o.answer) + '")');
  /* (and words that carry no card: their question is their `html`, live 28 Dec: AQA 8145 June 2022 1A/A) */
  if (plant && plant.p === 'short') ms[1] = ms[1].replace('t.length >= (on ? 1 : 12)', 't.length >= 12');
  if (plant && plant.p === 'nocard') ms[1] = ms[1].replace(" || 'html';", ';');
  const N = {}; try { vm.runInNewContext(ms.join('\n') + '\nthis.o = markSchemeWords_({ html: "<p>How does Interpretation B differ from Interpretation A about Homesteading on the</p><p>Great Plains?</p>", answer: "<p>How does Interpretation B differ from Interpretation A about Homesteading on the</p><p>Great</p><p>Plains?</p><p>Level 2: developed analysis.</p>" }, { side: ' + JSON.stringify(S) + ' });', N); } catch (e) { return out.concat(['markSchemeWords_ does not run: ' + e.message]); }
  if (!N.o || /Homesteading|Plains/.test(N.o.answer || '') || !/Level 2/.test(N.o.answer || '')) out.push('a scheme whose words carry no card opens with the question\'s own ("' + (N.o && N.o.answer) + '")');
  const I = {}; try { vm.runInNewContext(ms.join('\n') + '\nthis.o = markSchemeWords_({ lib_has: "html answer", html: "<p>Outline what Christians mean when they describe God as a judge.</p>", answer: "<p>Outline what Christians mean when they describe God as a judge. 3 Responses might include: God knows people absolutely.</p>" }, { side: ' + JSON.stringify(S) + ' });', I); } catch (e) { return out.concat(['markSchemeWords_ does not run: ' + e.message]); }
  if (!I.o || /Christians mean/.test(I.o.answer || '') || !/^<p>Responses might include/.test(I.o.answer || '')) out.push('a scheme whose first line runs the question on into its guidance shows the question ("' + (I.o && I.o.answer) + '")');
  return out;
}
module.exports = { run, fail: 'a mark scheme shows its question\'s words', pass: 'a mark scheme carries none of its question\'s words',
  breaks: [{ what: 'the question left at the head of its first line', p: 'inline' }, { what: 'every detail copied onto the scheme again', p: 'copy' }, { what: 'the question\'s words left at the head of its scheme', p: 'echo' }, { what: 'words with no card read as asking nothing', p: 'nocard' }, { what: 'a short line of the question left after its echo', p: 'short' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('scheme-not-stem: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('scheme-not-stem: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
