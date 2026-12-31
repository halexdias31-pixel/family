/* @family. — tools/checks/lang-grammar.js A LANGUAGE'S GRAMMAR STEPS ARE ITS OWN (owner, 31 Dec: no claim carried over from English — a silent
   final e, an -ing ending — into Portuguese or Spanish). For every row of settings.json readingLanguages, every grammar step (a `concept` node)
   its web holds is born only where that language's own questions ask its kinds, and every word its claim gives as an example (in brackets)
   is a word of that language's records; and the row's own words hold no English grammar claim (rd-c-*: those are English's, shown in
   another language only as a translation of the English web). Today the engine gives no other language a grammar step (tools/lib/english-derive.js
   build: concepts are English's); one born later must pass this. Planted: English's split-vowel step put into a language's web; an English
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
    const RC = JSON.parse(read(r.records)).words || {};
    nodes.filter(n => n.rule === 'concept').forEach(n => { const id = String(n.id).split('.').pop().replace(/^c-/, ''), C = CON.find(x => x.id === id), at = c + ': grammar step ' + JSON.stringify(String(n.def).slice(0, 50));
      if (!C || !C.kinds.some(k => kinds.has(k)) || !(T[n.id] || []).length) out.push(at + ' is born where none of its own questions ask it');
      (String(n.def).match(/\(([^)]*)\)/g) || []).forEach(m => m.slice(1, -1).split(/[^\p{L}]+/u).filter(w => w.length > 1).forEach(w => { if (!RC[w.toLowerCase()]) out.push(at + ': its example "' + w + '" is no word of ' + r.records); })); });
  });
  return out;
}
module.exports = { run, fail: 'a language holds a grammar step that is not its own', pass: 'each language\'s grammar steps are its own (none carried over from English)',
  breaks: [{ what: 'English\'s split-vowel step in a language\'s web', p: 'split' }, { what: 'an English grammar claim in a row\'s words', p: 'word' }] };
