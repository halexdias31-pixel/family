/* @family. — tools/checks/finder-values-english.js A FINDER VALUE IS KEPT IN THE RECORDS' ONE LANGUAGE (owner: the site speaks one universal
   language and each reader sees it in theirs; live walk, 26 Dec: en-GB showed "Nível de leitura 1" at the webLevel step, as the Portuguese
   reading web wrote its ladder's word in Portuguese into data/questions.json). A Finder step's value (web_level, level, subject, key_stage,
   document_type, kind, band_value) is the records' English; the phone turns it into its own words (js/shared-country.js sayWords_). Here,
   over every row of data/questions.json: no such value (its word part, a number aside) is a word some other language says for an English
   one (settings.json words.derived) without being English itself; and the generator writes its ladder word from the English table.
   Planted: a row's level said in Portuguese; the reading web's ladder word said in the web's language again. because: persons */
'use strict';
const FIELDS = ['web_level', 'level', 'subject', 'key_stage', 'document_type', 'kind', 'band_value'];
function run(read, tracked, b) { const plant = b && b.plant, out = [];
  const S = JSON.parse(read('data/settings/settings.json')), D = (S.words && S.words.value && S.words.value.derived) || {};
  const en = new Set(), other = new Map();
  Object.keys(D).forEach(l => Object.keys(D[l] || {}).forEach(k => { en.add(k.toLowerCase()); const v = D[l][k]; if (typeof v === 'string') other.set(v.toLowerCase(), l); }));
  if (!other.size) return ['no derived words found in settings.json words.derived'];
  const all = JSON.parse(read('data/questions.json')), R = all.questions || all;
  if (plant === 'row') R.push({ row_id: 'PLANT', web_level: 'Nível de leitura 1' });
  const seen = new Set();
  R.forEach(r => FIELDS.forEach(f => { const v = String(r[f] || ''); if (!v) return; const w = v.replace(/ \d+$/, '').toLowerCase();
    if (other.has(w) && !en.has(w) && !seen.has(f + v)) { seen.add(f + v); out.push(r.row_id + ' ' + f + ' "' + v + '" is in ' + other.get(w) + ', not the records\' English'); } }));
  let ed = read('tools/lib/english-derive.js'); if (plant === 'gen') ed = ed.replace("level_word: settings().words.value.words['rd-level']", "level_word: say('rd-level')");
  if (/level_word:\s*say\(/.test(ed)) out.push('tools/lib/english-derive.js says its ladder word (level_word) in the web\'s language: a Finder value must be the English one');
  return out.slice(0, 20);
}
module.exports = { run,
  fail: 'a Finder value in data/questions.json is written in another language than the records\' English',
  pass: 'every Finder value in data/questions.json is the records\' English; each phone says it in its own words',
  breaks: [
    { what: 'a row\'s level said in Portuguese', plant: 'row' },
    { what: 'the reading web\'s ladder word said in its own language', plant: 'gen' },
  ] };
