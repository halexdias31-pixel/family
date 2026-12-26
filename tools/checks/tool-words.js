/* @family. — tools/checks/tool-words.js EVERY WORD ON A CARD'S TOOL ROW IN EVERY LANGUAGE THE SITE SPEAKS (pt-BR walk, 25 Dec: "Ler em voz alta ·
   Desenhar · Falar · Mark scheme · Compartilhar"): each tool's word (schema.json actions, said by its words key) has a translation in each
   language of settings.json words.translations, and each side of a question (answer.side: Question, Mark scheme), said through sayWords_,
   has one in that language's derived words. Planted: the mark scheme's derived word taken out. because: persons */
'use strict';
function run(read, tracked, plant) {
  const S = JSON.parse(read('data/settings/schema.json')), T = JSON.parse(read('data/settings/settings.json')), W = T.words.value, out = [];
  const D = JSON.parse(JSON.stringify(W.derived || {})); if (plant) Object.keys(D).forEach(l => { delete D[l]['mark scheme']; });
  const words = []; (function walk(o) { if (Array.isArray(o)) return o.forEach(walk); if (!o || typeof o !== 'object') return; if (typeof o.word === 'string' && o.tap) words.push(o.word); Object.values(o).forEach(walk); })(S.actions.value);
  const sides = []; (function walk(o) { if (!o || typeof o !== 'object') return; if (o.side && typeof o.side === 'object') ['question', 'scheme'].forEach(k => typeof o.side[k] === 'string' && sides.push(o.side[k])); Object.values(o).forEach(walk); })(S);
  if (!words.length) out.push('schema.json actions holds no tool words to check');
  if (!sides.length) out.push('no answer.side words found to check');
  Object.keys(W.translations || {}).forEach(l => {
    words.forEach(w => { if (typeof (W.translations[l] || {})[w] !== 'string') out.push('the tool word "' + w + '" has no ' + l + ' translation'); });
    sides.forEach(s => { if (typeof ((D[l] || {})[s.toLowerCase()]) !== 'string') out.push('"' + s + '" (a question\'s side, on its tag) has no ' + l + ' word in words.derived'); }); });
  return out;
}
module.exports = { run, fail: 'a card tool word shows untranslated in a language the site speaks', pass: 'every card tool word and question side has a word in every language', breaks: [{ what: 'the mark scheme\'s derived word taken out', p: 'nodrop' }] };
