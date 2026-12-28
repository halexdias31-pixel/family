/* @family. — tools/checks/finder-words.js EVERY WORD THE FINDER SHOWS, IN EVERY LANGUAGE (owner, 25 Dec: the site's language follows the phone;
   derived names only): each subject on the one list (js/shared-subjects.js SUBJECTS), each activity's name as the Finder says it (js/view.js
   activityWord_: the plural of its noun) and each value of a closed item column (a kinds.json `items` column with few values: an icon's subject,
   tradition, century) is said by js/shared-country.js sayWords_ from settings.json words.derived in each language, never left in English.
   Planted: a subject's word gone; the ordinal rule (6th) gone. because: persons */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.join(__dirname, '../..');
const SETTINGS = 'data/settings/settings.json', CLOSED = 30; /* a column with at most this many values is a closed list, said as words */
function needed(rd) {
  const S = {}; vm.runInNewContext(rd('js/shared-subjects.js') + ';this.S = SUBJECTS;', S);
  const vw = rd('js/view.js'), pl = vw.match(/^const PLURAL_ = [^\n]*$/m), P = {}; vm.runInNewContext((pl ? pl[0] : 'const PLURAL_ = w => w;') + 'this.P = PLURAL_;', P);
  const K = require('../lib/site-data.js').json('data/settings/kinds.json'), out = new Set(S.S.list);
  Object.keys(K.activities || {}).filter(a => a !== 'say').forEach(a => out.add(K.activities[a].plural ? String(K.activities[a].plural) : P.P(String(K.activities[a].noun || a))) /* its own plural where given (view.js activityWord_) */);
  Object.values(K.kinds || {}).forEach(k => { const it = k.items; if (!it || !it.from || !it.as || !/\.json$/.test(it.from)) return;
    let rows; try { const j = JSON.parse(fs.readFileSync(path.join(R, it.from), 'utf8')); rows = Array.isArray(j) ? j : Object.values(j).find(Array.isArray); } catch (e) { return; }
    if (!rows) return;
    Object.entries(it.as).forEach(([to, tpl]) => { const m = /^\{(\w+)\}$/.exec(String(tpl)); if (!m || /^(id|title|picture|notes)$/.test(to)) return;
      const vals = [...new Set(rows.flatMap(r => [].concat(r[m[1]])).filter(v => typeof v === 'string' && /[A-Za-z]/.test(v)))];
      if (vals.length && vals.length <= CLOSED) vals.forEach(v => out.add(v)); }); });
  return [...out];
}
function run(read, tracked, plant) {
  const rd = f => { const t = f === SETTINGS && read ? read(f) : fs.readFileSync(path.join(R, f), 'utf8'); return plant && plant.file === f ? plant.edit(t) : t; };
  const sc = rd('js/shared-country.js'), i = sc.indexOf('function sayWords_('), fn = i < 0 ? '' : sc.slice(i, sc.indexOf('\n}\n', i) + 3);
  const W = JSON.parse(rd(SETTINGS)).words.value, out = [];
  for (const lang of W.languages || []) {
    const D = {}, MARK = '\u0001'; Object.entries((W.derived || {})[lang] || {}).forEach(([k, v]) => { D[k] = MARK + v; });
    const C = { DERIVED_LANG: { [lang]: D }, COUNTRY_: { anyYear: 2000, mondayYear: 2024 }, lang_: () => lang, locale_: () => lang };
    vm.runInNewContext(fn + 'this.say = sayWords_;', C);
    const bare = needed(rd).filter(w => { const s = typeof C.say === 'function' ? String(C.say(w)) : w; return s.split(', ').some(p => p.indexOf(MARK) < 0 && !/^\d+$/.test(p)); });
    if (bare.length) out.push(lang + ': ' + bare.length + ' Finder word(s) left in English: ' + bare.slice(0, 15).join(' | ') + ' (should: add each to settings.json words.derived.' + lang + ')');
  }
  /* A LEVEL'S LADDER WORD (web_level "Reading level 2", was tools/checks/level-english.js): said in every language the site translates to. */
  Object.keys(W.translations || {}).forEach(l => { if (typeof ((W.derived || {})[l] || {})[String(W.words['rd-level']).toLowerCase()] !== 'string') out.push('"' + W.words['rd-level'] + '" has no ' + l + ' word in words.derived'); });
  return out;
}
module.exports = { run, fail: 'a word the Finder shows (a subject, an activity, a closed value) has no word in a language the site speaks',
  pass: 'every subject, activity and closed value the Finder shows is said in each language',
  breaks: [{ what: 'a subject\'s word gone', file: SETTINGS, edit: t => t.replace('"further mathematics": "matemática avançada",', '') },
    { what: 'the ordinal rule gone', file: 'js/shared-country.js', edit: t => t.replace("D['{n}th']", "D['{none}']") }] };
if (require.main === module) { const rd = f => fs.readFileSync(path.join(R, f), 'utf8'), o = run(rd); o.forEach(x => console.error('finder-words: ' + x));
  const caught = module.exports.breaks.map(b => [b.what, run(rd, null, b).length]);
  console.log('finder-words: ' + (o.length ? 'FAIL' : module.exports.pass), JSON.stringify(caught)); process.exit(o.length || caught.some(c => !c[1]) ? 1 : 0); }
