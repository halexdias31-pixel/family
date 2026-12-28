/* @family. — tools/checks/level-english.js A STORED LEVEL IS IN ENGLISH (audit, 26 Dec: "Nível de leitura 1" on the en-GB site at webLevel): every
   active question's web_level is stored as the English words of its ladder ("Level 3", "Reading level 2", tools/lib/qgen.js, english-derive.js)
   and said in the viewer's language by the page (sayWords_, a derived word for each ladder in each language). Planted: a row stored in Portuguese. because: persons */
'use strict';
function run(read, tracked, plant) {
  const T = JSON.parse(read('data/settings/settings.json')).words.value, q = JSON.parse(read('data/questions.json')), R = (Array.isArray(q) ? q : q.rows).slice(), out = [];
  if (plant) R.push({ row_id: 'Q-PLANT', active: 'True', web_level: T.translations['pt-BR']['rd-level'] + ' 1' });
  const ladders = ['Level', T.words['rd-level']], ok = new RegExp('^(' + ladders.join('|') + ') \\d+$');
  const bad = R.filter(r => String(r.active) !== 'False' && r.web_level && !ok.test(r.web_level));
  if (bad.length) out.push(bad.length + ' active question(s) store their level in another language, e.g. ' + bad[0].row_id + ': "' + bad[0].web_level + '"');
  Object.keys(T.translations).forEach(l => ladders.slice(1).forEach(w => { if (typeof (T.derived[l] || {})[w.toLowerCase()] !== 'string') out.push('"' + w + '" has no ' + l + ' word in words.derived'); }));
  return out;
}
module.exports = { guards: 'rows', run, fail: 'a stored level is not in English, or has no word in a language', pass: 'every stored level is in English and said in every language', breaks: [{ what: 'a row stored in Portuguese', p: 'pt' }] };
