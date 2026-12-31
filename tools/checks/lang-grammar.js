/* @family. — tools/checks/lang-grammar.js A LANGUAGE'S GRAMMAR STEPS ARE ITS OWN (owner, 31 Dec: no claim carried over from English — a silent
   final e, an -ing ending — into Portuguese or Spanish). For every row of settings.json readingLanguages, every grammar step (a `concept` node)
   its web holds is born only where that language's own questions ask its kinds, and every word its claim gives as an example (in brackets)
   is a word of that language's records; and the row's own words hold no English grammar claim (rd-c-*: those are English's, shown in
   another language only as a translation of the English web). Another language's grammar steps are its own (tools/lib/english-derive.js grammarSteps:
   the article, the plural, the person, from its UD treebank); each must pass this. Planted: English's split-vowel step put into a language's web; an English
   grammar claim put into a row's words. because: owner */
'use strict';
function run(read, tracked, plant) {
  const S = JSON.parse(read('data/settings/settings.json')), rows = S.readingLanguages.value, out = [], LE = require('../lib/lang-engine.js');
  const EN = require('../lib/english-derive.js'), CON = EN.CONCEPTS;
  Object.entries(rows).forEach(([c, r], idx) => {
    const words = Object.assign({}, r.words || {}); if (plant && plant.p === 'word' && idx === 0) words['rd-c-split-claim'] = 'A vowel, a consonant and a final e (cake).';
    Object.keys(words).filter(k => /^rd-c-/.test(k)).forEach(k => out.push(c + ': its row\'s words hold the English grammar claim ' + k));
    const D = LE.engine(c), W = D.web(), nodes = W.nodes.slice(), T = Object.assign({}, W.templates), kinds = new Set(W.questions.map(q => q.kind));
    if (plant && plant.p === 'split' && idx === 0) { nodes.push({ id: r.stem + 'c-split', rule: 'concept', def: S.words.value.words['rd-c-split-claim'] }); T[r.stem + 'c-split'] = []; }
    /* a word of the language: its dictionary records, or a form its own treebank counts (the row's grammar file) */
    /* A VERB IS THE TREEBANK'S: the persons read from the recorded conjugation (grammar `filled`) are fewer than half of its persons, and only
       where the record is cited with its sha256 */
    const G0 = r.grammar && tracked.includes(r.grammar) ? JSON.parse(read(r.grammar)) : {}, filled = Object.assign({}, G0.filled || {}), np = Object.keys(G0.pronouns || {}).length;
    if (plant && plant.p === 'guess' && idx === 0) { const v = Object.keys(G0.verbs || {})[0]; if (v) filled[v] = Object.keys(G0.pronouns); }
    Object.entries(filled).forEach(([v, ps]) => { if (ps.length * 2 >= np) out.push(c + ': the verb ' + v + ' is mostly read from the record (' + ps.join(', ') + '), not seen in the treebank');
      if (!(G0.conj && String(G0.conj.sha256 || '').length === 64)) out.push(c + ': the verb ' + v + ' has persons from a record not cited'); });
    const RC = Object.assign({}, JSON.parse(read(r.records)).words || {}), G = r.grammar && tracked.includes(r.grammar) ? JSON.parse(read(r.grammar)) : {};
    [].concat(...Object.entries(G.nouns || {}).map(([w, x]) => [w, x.plural]), Object.values(G.articles || {}), Object.values(G.pronouns || {}), ...Object.entries(G.adjectives || {}).map(([a, x]) => [a].concat(Object.values(x))), ...Object.entries(G.verbs || {}).map(([v, x]) => [v].concat(Object.values(x)))).forEach(w => { RC[w] = RC[w] || {}; });
    nodes.filter(n => n.rule === 'concept').forEach(n => { const id = String(n.id).split('.').pop().replace(/^c-/, ''), C = /^g-/.test(id) ? EN.GRAMMAR.find(x => 'g-' + x.id === id) : CON.find(x => x.id === id), at = c + ': grammar step ' + JSON.stringify(String(n.def).slice(0, 50));
      if (!C || !C.kinds.some(k => kinds.has(k)) || !(T[n.id] || []).length) out.push(at + ' is born where none of its own questions ask it');
      (String(n.def).match(/\(([^)]*)\)/g) || []).forEach(m => m.slice(1, -1).split(/[^\p{L}]+/u).filter(w => w.length > 1).forEach(w => { if (!RC[w.toLowerCase()]) out.push(at + ': its example "' + w + '" is no word of ' + r.records); })); });
  });
  return out;
}
module.exports = { run, fail: 'a language holds a grammar step that is not its own', pass: 'each language\'s grammar steps are its own (none carried over from English)',
  breaks: [{ what: 'a verb wholly guessed from the record', p: 'guess' }, { what: 'English\'s split-vowel step in a language\'s web', p: 'split' }, { what: 'an English grammar claim in a row\'s words', p: 'word' }] };
