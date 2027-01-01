/* @family. — tools/checks/lang-read.js EVERY READING LANGUAGE'S WEB IS DERIVED (Portuguese first, 22 Dec; Spanish, 31 Dec), NOTHING TYPED (owner, 22 Dec: each language is its own
   web of sounds and words, on the one engine). Over each row of settings.json readingLanguages on tools/lib/lang-engine.js, as the build reads it:
   - settings.json portuguesePhonics holds only the code (`links`) and the few rule-breaking words (`tricky`);
   - every passage word has a level no deeper than the passage's; every text and record keeps its source's address, sha256 and date;
   - every question: its key worked out again (the link, the word's sounds, the blend, the alphabet, the gap's word), its words from the one
     word table's pt-BR, and through the site's one marker its key scores and its wrong answer does not.
   Planted: a question typed into portuguesePhonics; a passage placed below a word it uses; the marker taking any answer. because: owner */
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..', '..');
/* EVERY READING LANGUAGE (settings.json readingLanguages: Portuguese, Spanish…), each on the one engine; a plant is put in each */
function faults(read, plant) { const S = JSON.parse(read('data/settings/settings.json')), rows = (S.readingLanguages || {}).value || {};
  return [].concat(...Object.keys(rows).map(c => one(read, plant, c, rows[c]).map(x => c + ': ' + x))); }
function one(read, plant, code, row) {
  const out = [], R = require('module').createRequire(path.join(ROOT, 'tools', 'lib', 'lang-engine.js'));
  const D = R('./lang-engine.js').engine(code), S = JSON.parse(read('data/settings/settings.json')), PH = row.phonics;
  if (!S[PH]) return ['settings.json has no ' + PH];
  if (plant === 'typed') S[PH].value.questions = [{ id: 'hand', text: 'Leia “casa”.', key: 'casa' }];
  Object.keys(S[PH].value).forEach(k => { if (!['links', 'tricky'].includes(k)) out.push('settings.json ' + PH + '.' + k + ' is typed: only links and tricky may be written'); });
  if (out.length) return out;
  fs.readdirSync(path.join(ROOT, row.texts)).filter(f => /\.json$/.test(f)).forEach(f => { const s = (JSON.parse(read(row.texts + '/' + f)).sources || [])[0] || {};
    if (!/^https:\/\//.test(s.url || '') || String(s.sha256 || '').length !== 64 || !s.fetched) out.push(f + ': no address, sha256 or date'); });
  const RC = JSON.parse(read(row.records)); Object.keys(RC.sources).forEach(k => { const x = RC.sources[k]; if (!/^https:\/\//.test(x.url || '') || String(x.sha256 || '').length !== 64 || !x.fetched) out.push(row.records + ': ' + k + ' has no address, sha256 or date'); });
  const key = read('data/settings/settings.json'), M = faults.memo = faults.memo || {}; if (!M[code] || M[code].key !== key) M[code] = { key, W: D.build(S) };
  const W = Object.assign({}, M[code].W, { passages: M[code].W.passages.map(p => Object.assign({}, p)) }), seq = W.order, lev = W.wordLevels;
  const tricky = new Set(M[code].W.tricky), A = 'abcdefghijklmnopqrstuvwxyz';
  if (plant === 'above') { const p = W.passages.find(x => x.level > 1); if (p) p.level = 1; else { const deep = Object.keys(lev).find(w => lev[w] > 1); W.passages.push({ id: 'planted', text: 'A ' + deep + ' here.', level: 1 }); } }
  W.passages.forEach(p => D.wordsOf(p.text).forEach(w => { if (!(w in lev)) out.push(p.id + ': "' + w + '" has no level'); else if (lev[w] > p.level) out.push(p.id + ' (level ' + p.level + ') uses "' + w + '", a level ' + lev[w] + ' word'); }));
  let mark; try { mark = R('../checks/key-self.js').marker(read, null); } catch (err) { return ['the marker does not load: ' + err.message]; }
  if (plant === 'any') { const m0 = mark; mark = (x, g) => m0(x, g) || true; }
  /* the language's own "or" between two choices (its word rd-or, {a} or {b}) */
  const OR = String((S.words.value.translations[code] || row.words || {})['rd-or'] || '{a} or {b}').replace('{a}', '').replace('{b}', '');
  const Q = new Map(W.questions.map(q => [q.id, q])), PS = new Map(W.passages.map(p => [p.id, p]));
  W.nodes.forEach(n => (W.templates[n.id] || []).forEach(id => { const q = Q.get(id), d = q.derived, L = n.steps, known = new Set(seq.slice(0, L)), g = d.word ? D.decodes(d.word, known, tricky) : null;
    let want = null;
    if (q.kind === 'letters') want = seq[L - 1];
    if (q.kind === 'first' && g) want = g[0];
    if (q.kind === 'last' && g) want = g[g.length - 1];
    if (q.kind === 'middle' && g && g.length === 3) want = g[1];
    if (q.kind === 'count' && g) want = String(g.length);
    if (q.kind === 'blend' && g) want = d.word;
    if (q.kind === 'after') want = A[A.indexOf(d.letter) + 1];
    if (q.kind === 'before') want = A[A.indexOf(d.letter) - 1];
    if (q.kind === 'day-after' || q.kind === 'day-before') { const i = D.DAYS().indexOf(d.day); want = D.DAYS()[(i + (q.kind === 'day-after' ? 1 : 6)) % 7]; }
    if (q.kind === 'passage') { const p = PS.get(d.passage); if (p && p.level === L && D.wordsOf(p.text).includes(d.gap)) want = d.gap; }
    if (['vowel', 'abc', 'capital', 'mark', 'order'].includes(q.kind)) want = q.key;
    /* A GRAMMAR STEP'S QUESTION, worked out again from the language's treebank counts (the row's grammar file) */
    if (d.grammar) { const G = D.grammarData() || { nouns: {}, articles: {}, verbs: {} };
      if (d.grammar === 'article' && G.nouns[d.word]) want = G.articles[G.nouns[d.word].gender + '|' + (d.number || 'Sing')];
      if (d.grammar === 'plural' && G.nouns[d.word]) want = G.nouns[d.word].plural;
      if (d.grammar === 'person' && G.verbs[d.word]) want = G.verbs[d.word][d.person];
      if (d.grammar === 'past' && (G.past || {})[d.word]) want = G.past[d.word][d.person];
      if (d.grammar === 'imperfect' && (G.imperfect || {})[d.word]) want = G.imperfect[d.word][d.person];
      if (d.grammar === 'future' && (G.future || {})[d.word]) want = G.future[d.word][d.person];
      if (d.grammar === 'pronoun' && G.verbs[d.word] && G.pronouns[d.person]) { const ks = q.key.split(' | '), mine = [G.pronouns[d.person]].concat((G.pronounForms || {})[d.person] || []);
        if (ks[0] === G.pronouns[d.person] && ks.every(k => mine.includes(k)) && D.wordsOf(q.text).includes(G.verbs[d.word][d.person])) want = q.key; }
      if (d.grammar === 'agreement' && G.verbs[d.word] && G.nouns[d.noun]) want = G.verbs[d.word]['3|' + d.number];
      if (d.grammar === 'copula' && (G.copula || {})[d.word] && D.wordsOf(q.text).includes(d.word)) want = G.copula[d.word].copula;
      if (d.grammar === 'reflexive' && ((G.reflexive || {})[d.word] || {})[d.person] && G.verbs[d.word] && D.wordsOf(q.text).includes(G.verbs[d.word][d.person])) want = G.reflexives[d.person];
      if (d.grammar === 'contraction') { const w = Object.keys(G.contractions || {}).find(x => G.contractions[x].parts === d.parts); if (w && d.parts.split(' ').every(x => D.wordsOf(q.text).includes(x))) want = w; }
      if (d.grammar === 'object' && G.nouns[d.word] && (((G.objects || {}).verbs || {})[d.verb] || {})[d.word]) want = ((G.objects || {}).forms || {})[G.nouns[d.word].gender + '|' + (d.number || 'Sing')];   /* (its noun one the treebank shows as its verb's object) */
      if (d.grammar === 'indirect' && G.nouns[d.word] && (((G.indirect || {}).verbs || {})[d.verb] || {})[d.word]) want = ((G.indirect || {}).forms || {})[d.number || 'Sing'];   /* (its noun one the treebank shows with "a" on its verb) */
      if (/^(possessive|demonstrative)$/.test(d.grammar) && G.nouns[d.word]) { const T = (G.determiners || {})[d.grammar] || { forms: {}, nouns: {} }; if (T.nouns[d.word]) want = T.forms[G.nouns[d.word].gender + '|' + (d.number || 'Sing')]; }   /* (its noun one the treebank shows after it) */
      if (d.grammar === 'adjective' && (G.adjectives || {})[d.word] && G.nouns[d.noun]) want = G.adjectives[d.word][G.nouns[d.noun].gender + '|' + (d.number || 'Sing')]; }
    const R0 = w => D.rec(w) || {}, ks = String(q.key).split(' | '), can = w => (w in lev) && lev[w] <= L;
    if (q.kind === 'aloud' && g && q.answer_type === 'spoken') want = d.word;
    if ((q.kind === 'spell' || q.kind === 'spell-tricky') && !new RegExp('(^|[^a-zà-ú])' + d.word + '($|[^a-zà-ú])', 'i').test(String(q.text).split(': ').slice(1).join(': '))) want = d.word;
    if (q.kind === 'plural' && !d.grammar && D.counted().includes(q.key) && (R0(d.word).pos || []).includes('n')) want = q.key;
    if ((q.kind === 'opposite' || q.kind === 'synonym') && ks.every(k => (R0(d.word)[q.kind === 'opposite' ? 'ant' : 'syn'] || []).includes(k) && can(k))) want = q.key;
    if (q.kind === 'verb') { const v = D.wordsOf(d.sentence).filter(w => (R0(w).pos || []).includes('v')); if (v.length === 1) want = v[0]; }
    const opts = () => String(q.text).replace(/^.*: /, '').replace(/\?$/, '').split(new RegExp(', |' + OR));
    if (q.kind === 'rhyme') { const hit = opts().filter(w => D.rime(w) && D.rime(w) === D.rime(d.word)); if (hit.length === 1) want = hit[0]; }
    if (q.kind === 'beats' && D.beats(d.word)) want = String(D.beats(d.word));
    if (q.kind === 'odd') { const I = w => R0(w).isa || [], inn = opts().filter(w => I(w).includes(d.kind_of)), o = opts().filter(w => !I(w).includes(d.kind_of)); if (inn.length === 3 && o.length === 1) want = o[0]; }
    if (q.kind === 'homophone' && (R0(d.word).sounds || [])[0] && (R0(d.word).sounds || [])[0] === (R0(d.other).sounds || [])[0]) want = d.word;   /* checked by the English web's own rules, the same engine */
    if (want == null) { out.push(id + ': its answer is not worked out again (' + q.kind + ')'); return; }
    if (q.key !== want && q.key.split(' | ')[0] !== want) out.push(id + ': its key ' + q.key + ' is not the worked-out ' + want);
    const X = { marks: +q.marks, answer: '<b>' + q.key + '</b>', accept: q.key };
    if (mark(X, q.typed[0]) !== true) out.push(id + ': its own answer "' + q.typed[0] + '" does not score');
    if (d.grammar === 'pronoun') ks.slice(1).forEach(k => { if (mark(X, k) !== true) out.push(id + ': its other pronoun "' + k + '" does not score'); });   /* (ele, ela and você all go before "é") */
    if (mark(X, q.wrong) !== false) out.push(id + ': the wrong answer "' + q.wrong + '" is not marked wrong');
  }));
  /* BRAZILIAN ONLY (owner, 22 Dec): no question holds a European or old form (records european), and every answer word has a Brazilian
     pronunciation (a word Wiktionary gives none, facto, comboio, telemóvel, is no Brazilian word), names and tricky words aside */
  const EU = new Set(RC.european || []), qs = W.questions.map(q => Object.assign({}, q));
  if (plant === 'european') qs[0].text += ' ' + (RC.european || ['desporto'])[0];

  /* (an answer that is a letter or letter group, or a day the calendar says, is no word of the prose) */
  const LETTERS = ['letters', 'first', 'last', 'middle', 'after', 'before', 'vowel', 'split', 'day-after', 'day-before', 'count', 'beats', 'mark'];
  if (plant === 'nobr') { qs.find(q => !LETTERS.includes(q.kind)).key = 'facto'; }
  const names = D.names(), TABLE = new Set([].concat(...Object.values(S.words.value.translations[code] || row.words || {}).map(x => D.wordsOf(String(x)))));   /* (the site's own words: vogal, consoante) */
  qs.forEach(q => { D.wordsOf(q.text + ' ' + q.key).forEach(w => { if (EU.has(w)) out.push(q.id + ': "' + w + '" is a European or old form'); });
    if (!LETTERS.includes(q.kind)) String(q.key).split(' | ').forEach(k => D.wordsOf(k).forEach(w => { if (w.length > 1 && !TABLE.has(w) && !names.has(w) && !tricky.has(w) && !((RC.words[w] || {}).sounds)) out.push(q.id + ': its answer "' + w + '" has no Brazilian pronunciation'); })); });
  if (!W.questions.length) out.push('the ' + row.name + ' reading web makes no question');
  return out;
}
module.exports = {
  fail: 'a reading language\'s web is not wholly derived', pass: 'every reading language\'s web: the one engine, its own code, texts and levels, every answer worked out, every key marked right and every wrong answer wrong',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a question typed into portuguesePhonics', p: 'typed' }, { what: 'a passage placed below a word it uses', p: 'above' }, { what: 'the marker taking any answer', p: 'any' }, { what: 'a European form in a question', p: 'european' }, { what: 'an answer with no Brazilian pronunciation', p: 'nobr' }],
};
