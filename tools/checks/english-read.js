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
  /* ONE BUILD PER SETTINGS (the plants below never change what is built: each works on its own copy) */
  const key = read('data/settings/settings.json'); if (!faults.memo || faults.memo.key !== key) faults.memo = { key, W: D.build(S) };
  const W = Object.assign({}, faults.memo.W, { passages: faults.memo.W.passages.map(p => Object.assign({}, p)) }), seq = W.order, at = new Map(seq.map((l, i) => [l, i + 1])), lev = W.wordLevels, tricky = new Set(S.englishPhonics.value.tricky);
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
      if (q.kind === 'first' || q.kind === 'last' || q.kind === 'middle') { if (!g) { out.push(id + ': ' + d.word + ' is not decodable at level ' + L); return; }
        want = q.kind === 'first' ? g[0] : q.kind === 'last' ? g[g.length - 1] : g.length === 3 ? g[1] : null; marks = 1; if (want !== seq[L - 1]) out.push(id + ': not this level\'s link'); }
      if (q.kind === 'spell' || q.kind === 'spell-tricky') { want = d.word; marks = q.kind === 'spell' ? (g || []).length : 2;
        if (q.kind === 'spell' && !g) out.push(id + ': ' + d.word + ' is not decodable at level ' + L); if (q.kind === 'spell-tricky' && !(tricky.has(d.word) && lev[d.word] === L)) out.push(id + ': not this level\'s tricky word');
        if (plant === 'shown' || new RegExp('\\b' + d.word + '\\b', 'i').test(String(q.text).split(': ').slice(1).join(': '))) out.push(id + ': the word to spell is shown');
        if (!q.say || q.say.indexOf(d.word) < 0) out.push(id + ': Read aloud does not say the word');
        D.wordsOf(d.frame).forEach(w => { if (!(w in lev) || lev[w] > L) out.push(id + ': its sentence uses "' + w + '" above its level'); }); }
      /* THE OTHER KINDS, each answer worked out again from what it names */
      const A = 'abcdefghijklmnopqrstuvwxyz', can = w => (w in lev) && lev[w] <= L, opts = () => String(q.text).replace(/^.*: /, '').replace(/\?$/, '').split(/, | or /);
      if (q.kind === 'after') { want = A[A.indexOf(d.letter) + 1]; marks = 1; }
      if (q.kind === 'before') { want = A[A.indexOf(d.letter) - 1]; marks = 1; }
      if (q.kind === 'vowel') { want = /^[aeiou]$/.test(d.letter) ? 'vowel' : 'consonant'; marks = 1; }
      if (q.kind === 'abc') { want = opts().slice().sort()[0]; marks = 1; if (!opts().every(can)) out.push(id + ': a word above its level'); }
      if (q.kind === 'rhyme') { const rime = w => { const h = D.decodes(w, known, tricky) || []; const u = h.map(x => /^[aeiou]/.test(x)).lastIndexOf(true); return u < 0 ? null : h.slice(u).join('|'); };
        const hit = opts().filter(w => rime(w) && rime(w) === rime(d.word)); if (hit.length === 1) want = hit[0]; else out.push(id + ': ' + hit.length + ' words rhyme, not one'); marks = 1; }
      if (q.kind === 'beats') { const h = D.decodes(d.word, known, tricky); if (h) { want = String(h.filter(x => /^[aeiou]/.test(x)).length); marks = +want; } }
      if (q.kind === 'plural' || q.kind === 'ending') { want = q.key; marks = 1; const F = new Set(JSON.parse(read('data/word-freq.json')).words);
        if (!F.has(q.key)) out.push(id + ': ' + q.key + ' is not a form the texts use'); if (!can(d.word)) out.push(id + ': ' + d.word + ' above its level'); }
      if (q.kind === 'mark') { want = d.sentence.slice(-1); marks = 1; D.wordsOf(d.sentence).forEach(w => { if (!can(w)) out.push(id + ': "' + w + '" above its level'); }); }
      if (q.kind === 'count' || q.kind === 'blend' || q.kind === 'aloud') { if (!g) { out.push(id + ': ' + d.word + ' is not decodable at level ' + L); return; } want = q.kind === 'count' ? String(g.length) : d.word; if (q.kind === 'aloud' && (!q.listen || q.answer_type !== 'spoken')) out.push(id + ': a read-aloud question not marked as listened'); marks = g.length; }
      if (q.kind === 'passage') { const p = PS.get(d.passage); if (!p || p.level !== L || !D.wordsOf(p.text).includes(d.gap)) out.push(id + ': its passage is not at level ' + L + ' or lacks its gap');
        want = d.gap; marks = 1 + (tricky.has(d.gap) ? 1 : (D.decodes(d.gap, known, tricky) || [d.gap]).length); }
      if (q.kind === 'who') { const p = W.written.find(y => y.id === d.passage), x = p && p.sentences[d.asked];
        if (!p || p.level !== L || !x || p.sentences.filter(y => y.rest === x.rest).length !== 1) out.push(id + ': its passage is not at level ' + L + ' or its question has not one answer');
        else { want = x.S; marks = 1 + (tricky.has(x.S) ? 1 : (D.decodes(x.S, known, tricky) || [x.S]).length); } }
      if (want == null) { out.push(id + ': a kind the web does not derive (' + q.kind + ')'); return; }
      if (q.key !== want) out.push(id + ': its key ' + q.key + ' is not the worked-out ' + want);
      if (+q.marks !== marks) out.push(id + ': ' + q.marks + ' marks, not its ' + marks + ' steps');
      const X = { marks: +q.marks, answer: '<b>' + q.key + '</b>', accept: q.key };
      if (mark(X, q.typed[0]) !== true) out.push(id + ': its own answer "' + q.typed[0] + '" does not score');
      if (mark(X, q.wrong) !== false) out.push(id + ': the wrong answer "' + q.wrong + '" is not marked wrong');
    }); });
  /* RETIRED: no hand template of the English web asks what the derived web asks (the same words, the word asked aside) */
  const shape = t => String(t).replace(/“[^”]*”/g, '“#”'), asks = W.questions.map(q => shape(q.text));
  /* a hand template's slots ({s}) stand for any words */
  const covers = t => { const bits = shape(t).split(/\{[a-z]+\}/);
    return asks.some(a => { if (!a.startsWith(bits[0]) || !a.endsWith(bits[bits.length - 1])) return false; let at = bits[0].length; return bits.slice(1).every((b, k) => { const n = k === bits.length - 2 ? a.length - b.length : a.indexOf(b, at + 1); if (n < at + (bits.length > 1 ? 1 : 0)) return false; at = n + b.length; return true; }); }); };
  const hand = (S.englishWeb && S.englishWeb.value.questions || []).slice(); if (plant === 'covered') hand.push({ id: 'enw-planted', text: 'Spell the word you hear (tap Read aloud to hear it): {s} ({n} letters)' });
  hand.forEach(t => { if (covers(t.text)) out.push(t.id + ': a hand template asking what the derived reading web asks: retire it'); });
  ['letters', 'first', 'last', 'middle', 'count', 'blend', 'aloud', 'spell', 'spell-tricky', 'passage', 'who', 'after', 'before', 'vowel', 'abc', 'rhyme', 'beats', 'plural', 'ending', 'mark'].forEach(k => { if (!W.questions.some(q => q.kind === k)) out.push('the reading web makes no ' + k + ' question'); });
  faults.count = { links: seq.length, words: Object.keys(lev).length, passages: W.passages.length, questions: W.questions.length };
  return out;
}
module.exports = {
  fail: 'the English reading web is not wholly derived', pass: 'the English reading web: one premise and the code, every link, word level, graded passage, answer and mark worked out, every key marked right and every wrong answer wrong',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a question typed into englishPhonics', p: 'typed' }, { what: 'a passage placed below a word it uses', p: 'above' }, { what: 'the marker taking any answer', p: 'any' }, { what: 'a hand template the derived web covers', p: 'covered' }, { what: 'a word to spell shown in its words', p: 'shown' }],
};
