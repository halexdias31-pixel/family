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
  const ms = [(/^const LETTER_ = .*\n/m.exec(read('js/shared-marking.js')) || [''])[0] + (/^const markPlain_ = .*\n/m.exec(read('js/shared-marking.js')) || [''])[0], (/^function markSchemeWords_\(x, A\) \{[\s\S]*?\n\}\n/m.exec(M) || [''])[0]];
  if (ms.some(s => !s)) return out.concat(['js/shared-mark-one.js: markSchemeWords_ not found']);
  const C = {}; try { vm.runInNewContext(ms.join('\n') + '\nthis.o = markSchemeWords_({ card: JSON.stringify({ lib_has: "html answer" }), html: "<p>Outline two characteristics of field experiments.</p>", answer: "<p>Outline two characteristics of field experiments.   4</p><p>Two marks for each.</p>" }, { side: ' + JSON.stringify(S) + ' });', C); } catch (e) { return out.concat(['markSchemeWords_ does not run: ' + e.message]); }
  if (!C.o || /Outline two/.test(C.o.answer || '') || !/Two marks/.test(C.o.answer || '')) out.push('the mark scheme\'s words open with the question\'s own ("' + (C.o && C.o.answer) + '")');
  /* (and words that carry no card: their question is their `html`, live 28 Dec: AQA 8145 June 2022 1A/A) */
  if (plant && plant.p === 'short') ms[1] = ms[1].replace('t.length >= (on ? 1 : 10)', 't.length >= 10');
  if (plant && plant.p === 'nocard') ms[1] = ms[1].replace(" || 'html';", ';');
  const N = {}; try { vm.runInNewContext(ms.join('\n') + '\nthis.o = markSchemeWords_({ html: "<p>How does Interpretation B differ from Interpretation A about Homesteading on the</p><p>Great Plains?</p>", answer: "<p>How does Interpretation B differ from Interpretation A about Homesteading on the</p><p>Great</p><p>Plains?</p><p>Level 2: developed analysis.</p>" }, { side: ' + JSON.stringify(S) + ' });', N); } catch (e) { return out.concat(['markSchemeWords_ does not run: ' + e.message]); }
  if (!N.o || /Homesteading|Plains/.test(N.o.answer || '') || !/Level 2/.test(N.o.answer || '')) out.push('a scheme whose words carry no card opens with the question\'s own ("' + (N.o && N.o.answer) + '")');
  const I = {}; try { vm.runInNewContext(ms.join('\n') + '\nthis.o = markSchemeWords_({ lib_has: "html answer", html: "<p>Outline what Christians mean when they describe God as a judge.</p>", answer: "<p>Outline what Christians mean when they describe God as a judge. 3 Responses might include: God knows people absolutely.</p>" }, { side: ' + JSON.stringify(S) + ' });', I); } catch (e) { return out.concat(['markSchemeWords_ does not run: ' + e.message]); }
  if (!I.o || /Christians mean/.test(I.o.answer || '') || !/^<p>Responses might include/.test(I.o.answer || '')) out.push('a scheme whose first line runs the question on into its guidance shows the question ("' + (I.o && I.o.answer) + '")');
  /* AND IN ANY SCRIPT, ITS STOPS READ ANYWHERE (live, 31 Dec: AQA 7672 June 2024 Paper 2, Hebrew), AND THROUGH ITS QUOTES AND ELLIPSES (OCR H408 June 2025 34) */
  if (plant && plant.p === 'script') ms[1] = ms[1].replace("[...t].filter(c => LETTER_.test(c)).join('')", "t.replace(/[\\s.]+/g, ' ').trim()");
  if (plant && plant.p === 'quotes') ms[1] = ms[1].replace("const SKIP = /[\\s.\\u2026'\"\\u2018\\u2019\\u201c\\u201d]/;", 'const SKIP = /[\\s.]/;');
  const H = {}; try { vm.runInNewContext(ms.join('\n') + '\nthis.o = markSchemeWords_({ html: "<p>\u05d1\u05e1\u05e4\u05e8 \u05d0\u05dc \u05ea\u05d2\u05d9\u05d3\u05d9 \u05dc\u05d9\u05dc\u05d4, \u05e2\u05de\u05d5\u05e1 \u05e2\u05d5\u05d6</p><p>\u05d5\u05d4\u05e9\u05e4\u05d4 \u05e9\u05dc\u05d4\u05df.</p><p>or</p>", answer: "<p>.   \u05d1\u05e1\u05e4\u05e8 \u05d0\u05dc \u05ea\u05d2\u05d9\u05d3\u05d9 \u05dc\u05d9\u05dc\u05d4 , \u05e2\u05de\u05d5\u05e1 \u05e2\u05d5\u05d6</p><p>Possible content</p>" }, { side: ' + JSON.stringify(S) + ' });', H); } catch (e) { return out.concat(['markSchemeWords_ does not run: ' + e.message]); }
  if (!H.o || /\u05d1\u05e1\u05e4\u05e8/.test(H.o.answer || '') || !/Possible content/.test(H.o.answer || '')) out.push('a scheme opening with its Hebrew question, its full stop first, shows the question ("' + (H.o && H.o.answer) + '")');
  const Q = {}; try { vm.runInNewContext(ms.join('\n') + '\nthis.o = markSchemeWords_({ html: "<p>\u2018\u2026oligarchic cities\u2019 (line 1). What does the term \u2018oligarchic\u2019 mean?</p>", answer: "<p>\u2018\u2026\u2026oligarchic cities\u2019 (line 1). What does the term \u2018oligarchic\u2019 mean?      1     All legitimate answers should be</p><p>credited.</p>" }, { side: ' + JSON.stringify(S) + ' });', Q); } catch (e) { return out.concat(['markSchemeWords_ does not run: ' + e.message]); }
  if (!Q.o || /What does/.test(Q.o.answer || '') || !/^<p>All legitimate/.test(Q.o.answer || '')) out.push('a scheme quoting its question with another ellipsis shows the question ("' + (Q.o && Q.o.answer) + '")');
  /* (its marks beside its first line, the rest of the question under them: AQA 8035 Nov 2020 1.5, paper walk 31 Dec) */
  if (plant && plant.p === 'mid') ms[1] = ms[1].replace("!mid && j) { mid = true;", "false) {");
  const G = {}; try { vm.runInNewContext(ms.join('\n') + '\nthis.o = markSchemeWords_({ html: "<p>Suggest why some tropical storms have severe primary and secondary effects.</p><p>Use Figure 3 and your own understanding.</p>", answer: "<p>Suggest why some tropical storms have severe primary and secondary   6<br>effects.<br>Use Figure 3 and your own understanding.<br>Level Marks Description</p>" }, { side: { shows: [\'answer\'] } });', G); } catch (e) { out.push('the marks-beside test does not run: ' + e.message); }
  if (!G.o || /Suggest/.test(G.o.answer || '') || !/^<p>Level Marks/.test(G.o.answer || '')) out.push('a scheme with its marks beside the question\'s first line shows the question ("' + (G.o && G.o.answer) + '")');
  return out;
}
module.exports = { run, fail: 'a mark scheme shows its question\'s words', pass: 'a mark scheme carries none of its question\'s words',
  breaks: [{ what: 'the marks beside the first line read as words', p: 'mid' }, { what: 'a question in another script read by its stops', p: 'script' }, { what: 'quotes and ellipses read as the question\'s words', p: 'quotes' }, { what: 'the question left at the head of its first line', p: 'inline' }, { what: 'every detail copied onto the scheme again', p: 'copy' }, { what: 'the question\'s words left at the head of its scheme', p: 'echo' }, { what: 'words with no card read as asking nothing', p: 'nocard' }, { what: 'a short line of the question left after its echo', p: 'short' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('scheme-not-stem: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('scheme-not-stem: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
