/* @family. — tools/checks/english-read.js THE ENGLISH WEB'S READING IS DERIVED, NOTHING TYPED (owner, 22 Dec: English premises cut to the
   fewest, vocabulary derived, graded reading). Over tools/lib/english-derive.js, as the build reads it:
   - the one premise is webDefinitions english `premise`; settings.json englishPhonics holds only the code (`links`) and the few rule-breaking
     words (`tricky`, at most TRICKY) — never an order, a word list, a passage, a question, an answer or a mark;
   - every link comes after the links it is made of; every word in a passage has a level no deeper than the passage's;
   - every question: its key worked out again (the link; the word's sounds counted; the word blended from its sounds, decodable at its level;
     the gap's word in its passage, at its level); its marks its steps; one question per kind per link; through the site's one marker
     (tools/checks/key-self.js marker) its key scores and its wrong answer does not.
   - no hand template of the English web (englishWeb `questions`) asks what the derived web asks: it is retired.
   Planted: a question typed into englishPhonics; a passage placed below a word it uses; the marker taking any answer. because: owner */
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
const ALLOWED = ['links', 'tricky'], TRICKY = 40;
function faults(read, plant) {
  const out = [], R = require('module').createRequire(path.join(ROOT, 'tools', 'lib', 'english-derive.js'));
  const D = R('./english-derive.js'), S = JSON.parse(read('data/settings/settings.json'));
  if (!S.englishPhonics) return ['settings.json has no englishPhonics'];
  if (plant === 'typed') S.englishPhonics.value.questions = [{ id: 'hand', text: 'Read “cat”.', key: 'cat' }];
  const P = S.webDefinitions.value.subjects.english.premise;
  if (!P || !P.statement) out.push('the English premise (webDefinitions english premise) is missing');
  Object.keys(S.englishPhonics.value).forEach(k => { if (!ALLOWED.includes(k)) out.push('settings.json englishPhonics.' + k + ' is typed: only ' + ALLOWED.join(', ') + ' may be written; the order, words, passages, questions and marks are derived'); });
  if ((S.englishPhonics.value.tricky || []).length > TRICKY) out.push(S.englishPhonics.value.tricky.length + ' tricky words recorded, more than ' + TRICKY);
  if (out.length) return out;
  const W = D.build(S), seq = W.order, at = new Map(seq.map((l, i) => [l, i + 1])), lev = W.wordLevels, tricky = new Set(S.englishPhonics.value.tricky);
  seq.forEach((l, i) => l.split('').forEach(c => { if (l.length > 1 && at.has(c) && at.get(c) > i + 1) out.push('the link ' + l + ' comes before its letter ' + c); }));
  if (plant === 'above') { const p = W.passages.find(x => x.level > 1); p.level = 1; }
  W.passages.concat(W.written).forEach(p => D.wordsOf(p.text).forEach(w => { if (!(w in lev)) out.push(p.id + ': "' + w + '" has no level'); else if (lev[w] > p.level) out.push(p.id + ' (level ' + p.level + ') uses "' + w + '", a level ' + lev[w] + ' word'); }));
  let mark; try { mark = R('../checks/key-self.js').marker(read, null); } catch (err) { return ['the marker does not load: ' + err.message]; }
  if (plant === 'any') { const m0 = mark; mark = (x, g) => m0(x, g) || true; }
  const Q = new Map(W.questions.map(q => [q.id, q])), PS = new Map(W.passages.map(p => [p.id, p]));
  W.nodes.forEach(n => { const kinds = new Set();
    (W.templates[n.id] || []).forEach(id => { const q = Q.get(id), d = q.derived, L = n.steps, known = new Set(seq.slice(0, L));
      if (kinds.has(q.kind)) out.push(id + ': a second question of one kind'); kinds.add(q.kind);
      const g = d.word ? D.decodes(d.word, known, tricky) : null;
      let want = null, marks = null;
      if (q.kind === 'letters') { want = seq[L - 1]; marks = 1; if (!g || !g.includes(want)) out.push(id + ': ' + d.word + ' is not read with ' + want + ' at level ' + L); }
      if (q.kind === 'count' || q.kind === 'blend') { if (!g) { out.push(id + ': ' + d.word + ' is not decodable at level ' + L); return; } want = q.kind === 'count' ? String(g.length) : d.word; marks = g.length; }
      if (q.kind === 'passage') { const p = PS.get(d.passage); if (!p || p.level !== L || !D.wordsOf(p.text).includes(d.gap)) out.push(id + ': its passage is not at level ' + L + ' or lacks its gap');
        want = d.gap; marks = 1 + (tricky.has(d.gap) ? 1 : (D.decodes(d.gap, known, tricky) || [d.gap]).length); }
      if (q.kind === 'who') { const p = W.written.find(y => y.id === d.passage), x = p && p.sentences[d.asked];
        if (!p || p.level !== L || !x || p.sentences.filter(y => y.V + y.D + y.N === x.V + x.D + x.N).length !== 1) out.push(id + ': its passage is not at level ' + L + ' or its question has not one answer');
        else { want = x.S; marks = 1 + (tricky.has(x.S) ? 1 : (D.decodes(x.S, known, tricky) || [x.S]).length); } }
      if (want == null) { out.push(id + ': a kind the web does not derive (' + q.kind + ')'); return; }
      if (q.key !== want) out.push(id + ': its key ' + q.key + ' is not the worked-out ' + want);
      if (+q.marks !== marks) out.push(id + ': ' + q.marks + ' marks, not its ' + marks + ' steps');
      const X = { marks: +q.marks, answer: '<b>' + q.key + '</b>', accept: q.key };
      if (mark(X, q.typed[0]) !== true) out.push(id + ': its own answer "' + q.typed[0] + '" does not score');
      if (mark(X, q.wrong) !== false) out.push(id + ': the wrong answer "' + q.wrong + '" is not marked wrong');
    }); });
  /* RETIRED: no hand template of the English web asks what the derived web asks (the same words, the word asked aside) */
  const shape = t => String(t).replace(/“[^”]*”/g, '“#”'), asks = new Set(W.questions.map(q => shape(q.text)));
  const hand = (S.englishWeb && S.englishWeb.value.questions || []).slice(); if (plant === 'covered') hand.push({ id: 'enw-planted', text: 'Say the word “{w}” slowly. How many sounds can you hear in it?' });
  hand.forEach(t => { if (asks.has(shape(t.text))) out.push(t.id + ': a hand template asking what the derived reading web asks: retire it'); });
  ['letters', 'count', 'blend', 'passage', 'who'].forEach(k => { if (!W.questions.some(q => q.kind === k)) out.push('the reading web makes no ' + k + ' question'); });
  faults.count = { links: seq.length, words: Object.keys(lev).length, passages: W.passages.length, questions: W.questions.length };
  return out;
}
module.exports = {
  fail: 'the English reading web is not wholly derived', pass: 'the English reading web: one premise and the code, every link, word level, graded passage, answer and mark worked out, every key marked right and every wrong answer wrong',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a question typed into englishPhonics', p: 'typed' }, { what: 'a passage placed below a word it uses', p: 'above' }, { what: 'the marker taking any answer', p: 'any' }, { what: 'a hand template the derived web covers', p: 'covered' }],
};
