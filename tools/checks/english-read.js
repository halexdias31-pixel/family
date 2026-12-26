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
  const W = Object.assign({}, faults.memo.W, { passages: faults.memo.W.passages.map(p => Object.assign({}, p)) }), seq = W.order, at = new Map(seq.map((l, i) => [l, i + 1])), lev = W.wordLevels, tricky = new Set(faults.memo.W.tricky);
  seq.forEach((l, i) => l.split('').forEach(c => { if (l.length > 1 && at.has(c) && at.get(c) > i + 1) out.push('the link ' + l + ' comes before its letter ' + c); }));
  if (plant === 'above') { const p = W.passages.find(x => x.level > 1); if (p) p.level = 1; else { const deep = Object.keys(lev).find(w => lev[w] > 1); W.passages.push({ id: 'planted', text: 'A ' + deep + ' here.', level: 1 }); } }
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
      if (q.kind === 'rhyme') { const hit = opts().filter(w => D.rime(w) && D.rime(w) === D.rime(d.word)); if (hit.length === 1) want = hit[0]; else out.push(id + ': ' + hit.length + ' words rhyme, not one'); marks = 1; }
      if (q.kind === 'beats') { want = String(D.beats(d.word)); marks = +want; }
      const R = w => D.rec(w) || {}, ks = String(q.key).split(' | ');
      if (q.kind === 'opposite' || q.kind === 'synonym') { const rel = R(d.word)[q.kind === 'opposite' ? 'ant' : 'syn'] || []; marks = 1;
        if (ks.length && ks.every(k => rel.includes(k) && can(k))) want = q.key; else out.push(id + ': its answers are not the recorded ' + q.kind + 's known here'); }
      if (q.kind === 'family') { marks = 1; const hit = opts().filter(w => (R(d.word).family || []).includes(w)); if (hit.length === 1) want = hit[0]; else out.push(id + ': ' + hit.length + ' family words among its options'); }
      if (q.kind === 'homophone') { marks = 1; if (D.rec(d.word) && D.rec(d.other) && (R(d.word).sounds || [])[0] === (R(d.other).sounds || [])[0] && D.wordsOf(d.sentence).includes(d.word)) want = d.word; else out.push(id + ': not two words said alike, or its sentence lacks the word'); }
      if (q.kind === 'verb') { marks = 1; const v = D.wordsOf(d.sentence).filter(w => (R(w).pos || []).includes('v') || D.verbForm(w)); if (v.length === 1 && D.isVerb(v[0])) want = v[0]; else out.push(id + ': ' + v.length + ' verbs in its sentence'); }
      if (q.kind === 'capital') { marks = 1; want = d.name; if (!D.names().has(d.name.toLowerCase()) || d.sentence.split(' ').slice(1).filter(w => /^[A-Z]/.test(w)).length !== 1) out.push(id + ': not one name to capitalise'); }
      if (q.kind === 'order') { want = d.sentence; marks = D.wordsOf(d.sentence).length - 1; if (String(q.text).split(': ')[1] !== D.wordsOf(d.sentence).slice().sort().join(', ')) out.push(id + ': its words are not its sentence\'s'); }
      if (q.kind === 'homophone' || q.kind === 'verb' || q.kind === 'capital' || q.kind === 'order') D.wordsOf(d.sentence).forEach(w => { if (!can(w) && !(q.kind === 'capital' && D.names().has(w))) out.push(id + ': "' + w + '" above its level'); });
      if (q.kind === 'plural' || q.kind === 'ending') { want = q.key; marks = 1; const F = new Set(JSON.parse(read('data/word-freq.json')).words);
        if (!F.has(q.key)) out.push(id + ': ' + q.key + ' is not a form the texts use'); if (!can(d.word)) out.push(id + ': ' + d.word + ' above its level'); }
      if (q.kind === 'mark') { want = d.sentence.slice(-1); marks = 1; D.wordsOf(d.sentence).forEach(w => { if (!can(w)) out.push(id + ': "' + w + '" above its level'); }); }
      if (q.kind === 'odd') { marks = 1; const I = w => D.rec(w) && D.rec(w).isa || [], c = d.kind_of, inn = opts().filter(w => I(w).includes(c) && D.rec(w).concrete);
        const out1 = opts().filter(w => !I(w).includes(c)); if (inn.length === 3 && out1.length === 1) want = out1[0]; else out.push(id + ': not three of one kind and one other'); }
      if (q.kind === 'day-after' || q.kind === 'day-before') { marks = 1; const i = D.DAYS().indexOf(d.day); want = D.DAYS()[(i + (q.kind === 'day-after' ? 1 : 6)) % 7]; }
      if (q.kind === 'split') { marks = 1; const m = D.SPLIT.exec(d.word), p = D.phones(d.word).split(' ').filter(x => /\d/.test(x));
        if (m && p.length === 1 && D.NAME[m[1]].includes(p[0].replace(/\d/, ''))) want = q.key; else out.push(id + ': ' + d.word + ' does not say its vowel\'s name'); }
      if (q.kind === 'count' || q.kind === 'blend' || q.kind === 'aloud') { if (!g) { out.push(id + ': ' + d.word + ' is not decodable at level ' + L); return; } want = q.kind === 'count' ? String(g.length) : d.word; if (q.kind === 'aloud' && (!q.listen || q.answer_type !== 'spoken')) out.push(id + ': a read-aloud question not marked as listened'); marks = g.length; }
      if (q.kind === 'passage') { const p = PS.get(d.passage); if (!p || p.level !== L || !D.wordsOf(p.text).includes(d.gap)) out.push(id + ': its passage is not at level ' + L + ' or lacks its gap');
        want = d.gap; marks = 1 + (tricky.has(d.gap) ? 1 : (D.decodes(d.gap, known, tricky) || [d.gap]).length); }
      if (q.kind === 'who') { const p = W.written.find(y => y.id === d.passage), x = p && p.sentences[d.asked];
        if (!p || p.level !== L || !x || p.sentences.filter(y => y.rest === x.rest).length !== 1) out.push(id + ': its passage is not at level ' + L + ' or its question has not one answer');
        else { want = x.S; marks = 1 + (tricky.has(x.S) ? 1 : (D.decodes(x.S, known, tricky) || [x.S]).length); } }
      /* KS2 GRAMMAR, each worked out again: the one word of its class; the suffix or prefix the records show; the word before the comma; the
         past form's base; the passive; the form the texts put after the pronoun */
      const CL = { noun: w => (R(w).pos || []).join() === 'n' && D.noun(w), adjective: w => (R(w).pos || []).join() === 'a', adverb: w => (R(w).pos || []).join() === 'r', pronoun: w => D.PRON().has(w) };
      if (CL[q.kind]) { marks = 1; const hit = D.wordsOf(d.sentence).filter(CL[q.kind]); if (hit.length === 1) want = hit[0]; else out.push(id + ': ' + hit.length + ' words of its class in its sentence, not one'); }
      if (q.kind === 'suffix') { marks = 1; if ((R(d.word).family || []).includes(d.longer) && d.longer.startsWith(d.word)) want = d.longer.slice(d.word.length); else out.push(id + ': ' + d.longer + ' is not ' + d.word + ' and a suffix'); }
      if (q.kind === 'prefix') { marks = 1; if (D.PREFIX().has(d.prefix)) want = d.prefix + d.word; else out.push(id + ': ' + d.prefix + ' is no recorded prefix'); }
      if (q.kind === 'clause' || q.kind === 'comma') { marks = 1; if ((d.sentence.match(/,/g) || []).length === 1) want = q.kind === 'clause' ? '2' : d.sentence.split(',')[0].split(' ').pop(); else out.push(id + ': not one comma between two clauses'); }
      if (q.kind === 'tense') { marks = 1; const b = (R(d.word).of || {}).v; if (b && D.wordsOf(d.sentence).includes(d.word)) want = b; else out.push(id + ': ' + d.word + ' is no past form in its sentence'); }
      if (q.kind === 'voice') { marks = 1; if (/\b(was|were) [a-z]+ed by\b/.test(d.sentence)) want = q.key; else out.push(id + ': its sentence is not passive'); }
      if (q.kind === 'standard') { marks = 1; const b = D.BE()[d.pronoun] || {}; if (!!b.was !== !!b.were) want = d.pronoun + ' ' + (b.was ? 'was' : 'were'); else out.push(id + ': the texts do not settle was or were after ' + d.pronoun); }
      if (want == null) { out.push(id + ': a kind the web does not derive (' + q.kind + ')'); return; }
      if (q.key !== want) out.push(id + ': its key ' + q.key + ' is not the worked-out ' + want);
      if (+q.marks !== marks) out.push(id + ': ' + q.marks + ' marks, not its ' + marks + ' steps');
      const X = { marks: +q.marks, answer: '<b>' + q.key + '</b>', accept: q.key };
      if (mark(X, q.typed[0]) !== true) out.push(id + ': its own answer "' + q.typed[0] + '" does not score');
      if (mark(X, q.wrong) !== false) out.push(id + ': the wrong answer "' + q.wrong + '" is not marked wrong');
    }); });
  /* THE RECORDS: two open sources, each with its address, sha256 and date; only the words the web reads */
  const RC = JSON.parse(read('data/english-records.json')), web = new Set(D.words());
  ['cmudict', 'wordnet'].forEach(k => { const x = RC.sources[k] || {}; if (!/^https:\/\//.test(x.url || '') || String(x.sha256 || '').length !== 64 || /[^0-9a-f]/.test(x.sha256) || !x.fetched) out.push('english-records: ' + k + ' has no address, sha256 or date'); });
  const extra = Object.keys(RC.words).filter(w => !web.has(w)); if (plant === 'extra') extra.push('planted');
  if (extra.length) out.push('english-records keeps ' + extra.length + ' words the web does not read (' + extra.slice(0, 3).join(', ') + ')');
  /* RETIRED: no hand template of the English web asks what the derived web asks (the same words, the word asked aside) */
  const shape = t => String(t).replace(/“[^”]*”/g, '“#”'), asks = W.questions.map(q => shape(q.text));
  /* a hand template's slots ({s}) stand for any words */
  /* and, after a quoted passage, the question's first word is the same in the template's own first item (Who ... is not How ...) */
  const lead = x => { const m = /”\s+(\S+)/.exec(x); return m ? m[1] : ''; };
  const filled = t => { let x = String(t.text); (t.cols || []).forEach((c, i) => { x = x.split('{' + c + '}').join(String(((t.items || [])[0] || [])[i] || '')); }); return x; };
  const covers = t => { const bits = shape(t.text).split(/\{[a-z]+\}/), want = lead(filled(t));
    return W.questions.some(q => lead(q.text) === want) && asks.filter((a, i) => lead(W.questions[i].text) === want).some(a => { if (!a.startsWith(bits[0]) || !a.endsWith(bits[bits.length - 1])) return false; let at = bits[0].length; return bits.slice(1).every((b, k) => { const n = k === bits.length - 2 ? a.length - b.length : a.indexOf(b, at + 1); if (n < at + (bits.length > 1 ? 1 : 0)) return false; at = n + b.length; return true; }); }); };
  const hand = (S.englishWeb && S.englishWeb.value.questions || []).slice(); if (plant === 'covered') hand.push({ id: 'enw-planted', text: 'Spell the word you hear (tap Read aloud to hear it): {s} ({n} letters)' });
  hand.forEach(t => { if (covers(t)) out.push(t.id + ': a hand template asking what the derived reading web asks: retire it'); });
  ['letters', 'first', 'last', 'count', 'blend', 'aloud', 'after', 'before', 'vowel', 'abc', 'rhyme', 'beats', 'plural', 'ending', 'mark', 'order'].forEach(k => { if (!W.questions.some(q => q.kind === k)) out.push('the reading web makes no ' + k + ' question'); });
  faults.count = { links: seq.length, words: Object.keys(lev).length, passages: W.passages.length, questions: W.questions.length };
  return out;
}
module.exports = {
  fail: 'the English reading web is not wholly derived', pass: 'the English reading web: one premise and the code, every link, word level, graded passage, answer and mark worked out, every key marked right and every wrong answer wrong',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a question typed into englishPhonics', p: 'typed' }, { what: 'a passage placed below a word it uses', p: 'above' }, { what: 'the marker taking any answer', p: 'any' }, { what: 'a hand template the derived web covers', p: 'covered' }, { what: 'a word to spell shown in its words', p: 'shown' }, { what: 'a record the web does not need', p: 'extra' }],
};
