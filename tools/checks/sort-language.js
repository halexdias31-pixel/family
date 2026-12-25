/* @family. — tools/checks/sort-language.js CHOICES SORT BY THE READER'S OWN ALPHABET (owner, 25 Dec, owner.json "Arbitrariness, more"):
   js/shell.js byName_ compares in the site's language (lang_, which follows the phone) with numbers by size: in Swedish ö comes after z, in
   German beside o; 9 before 10. Planted: a compare in no language (the browser's default). because: world:standards */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let sh = read('js/shell.js'); const out = [];
  if (plant && plant.p === 'nolang') sh = sh.replace("new Intl.Collator(l, {", "new Intl.Collator('en', {");
  const src = (/^const byName_ = [^\n]*/m.exec(sh) || [''])[0];
  if (!src) return ['js/shell.js: no byName_'];
  const sort = (lang, l) => { const C = { lang_: () => lang }; vm.runInNewContext(src + '; this.f = byName_;', C); return l.slice().sort(C.f(x => x)).join(' '); };
  const want = [['sv', ['ö', 'z', 'a'], 'a z ö'], ['de', ['z', 'ö', 'a'], 'a ö z'], ['en', ['10', '9', '2'], '2 9 10'], ['pt-BR', ['Ética', 'Arte', 'Dança'], 'Arte Dança Ética']];
  want.forEach(([lang, l, w]) => { let got; try { got = sort(lang, l); } catch (e) { got = 'throws ' + e.message; } if (got !== w) out.push('js/shell.js byName_ in ' + lang + ': ' + got + ' (want ' + w + ')'); });
  return out;
}
module.exports = { run, fail: 'choices do not sort by the reader\'s own alphabet', pass: 'choices sort by the reader\'s own alphabet (Intl.Collator in the site\'s language), numbers by size',
  breaks: [{ what: 'a compare in one fixed language', p: 'nolang' }] };
