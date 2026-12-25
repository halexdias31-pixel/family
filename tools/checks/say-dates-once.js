/* @family. — tools/checks/say-dates-once.js A MONTH'S NAME IN THE READER'S WORDS, WORKED OUT ONCE (live walk, 25 Dec): js/shared-country.js
   sayWords_ made Intl formatters for every word it was asked and every month it tried, so a screen of thousands of choices under pt-BR
   (Read › KS4) ran the phone out of memory and the page died. Run on made-up words: a thousand asks make the formatters of one language
   once, and June is still Junho. Planted: the kept names thrown away each ask. because: persons */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let s = read('js/shared-country.js'); const out = [];
  if (plant && plant.p === 'fresh') s = s.replace('const DT = sayWords_.dt || (sayWords_.dt = {})', 'const DT = {}');
  const m = /function sayWords_\([\s\S]*?\n}\n/.exec(s); if (m == null) return ['js/shared-country.js: no sayWords_'];
  let made = 0; const I = Object.assign({}, Intl, { DateTimeFormat: function (...a) { made++; return new Intl.DateTimeFormat(...a); } });
  const C = { Intl: I, lang_: () => 'pt-BR', locale_: () => 'pt-BR', COUNTRY_: { anyYear: 2000, mondayYear: 2024 }, DERIVED_LANG: {} };
  vm.runInNewContext(m[0] + '; this.f = sayWords_;', C);
  let june = ''; for (let i = 0; i < 1000; i++) { C.f('Topic ' + i); june = C.f('June'); }
  if (june !== 'Junho') out.push('js/shared-country.js sayWords_: June under pt-BR says ' + JSON.stringify(june) + ' (want Junho)');
  if (made > 8) out.push('js/shared-country.js sayWords_: ' + made + ' date formatters made for 2000 words (want one set a language)');
  return out;
}
module.exports = { run, fail: 'a month\'s name is worked out afresh for every word said', pass: 'months and weekdays in the reader\'s words are worked out once a language',
  breaks: [{ what: 'the kept names thrown away each ask', p: 'fresh' }] };
