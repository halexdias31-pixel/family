/* @family. — tools/checks/subject-words.js EVERY SUBJECT A RECORD NAMES IS SAID IN EVERY LANGUAGE THE SITE HAS (owner: one universal language,
   each reader sees it in theirs; live walk, iPhone 13, pt-BR, 26 Dec: the Subject step showed "Study Skills" in English among Portuguese
   names, as tools/words-lang.js asks a derived word only for step names, kinds and ends, never for the values a step offers). Over every row
   of every data/*.json: each subject value has a word in each language's settings.json words.derived (read by js/shared-country.js sayWords_).
   Planted: a record naming a subject no language has a word for. because: persons */
'use strict';
function run(read, tracked, b) { const plant = b && b.plant, out = [];
  const S = JSON.parse(read('data/settings/settings.json')), D = (S.words && S.words.value && S.words.value.derived) || {};
  const langs = Object.keys(D); if (!langs.length) return ['no derived words found in settings.json words.derived'];
  const subs = new Map();
  (tracked || []).filter(f => /^data\/[^/]+\.json$/.test(f)).forEach(f => { let j; try { j = JSON.parse(read(f)); } catch (e) { return; }
    const rows = Array.isArray(j) ? j : (Object.values(j || {}).find(Array.isArray) || []);
    if (plant === 'subject' && f === 'data/questions.json') rows.push({ subject: 'Underwater Basketry' });
    rows.forEach(r => r && r.subject && String(r.subject).split(/,\s*/).forEach(s => { s = s.trim(); if (s && !subs.has(s)) subs.set(s, f); })); });
  if (!subs.size) return ['no subject found in data/*.json'];
  langs.forEach(l => subs.forEach((f, s) => { const w = D[l][s.toLowerCase()]; if (typeof w !== 'string' || !w.trim()) out.push(l + ' has no word for the subject "' + s + '" (' + f + '; settings.json words.derived.' + l + ')'); }));
  return out.slice(0, 20);
}
module.exports = { run,
  fail: 'a subject some record names has no word in a language the site speaks, so it shows in English there',
  pass: 'every subject the records name is said in every language the site speaks',
  breaks: [{ what: 'a record naming a subject no language has a word for', plant: 'subject' }] };
