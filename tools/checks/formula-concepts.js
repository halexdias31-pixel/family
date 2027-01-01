/* @family. — tools/checks/formula-concepts.js A FORMULA LINE'S NAME OUTSIDE ENGLISH IS ITS CONCEPT'S OWN (owner, 31 Dec: curated Wikidata
   items, each verified mechanically): every line data/formula-concepts.json ties to an item has its name among that item's held English
   label and aliases (data/concept-labels.json, tools/gen.js), the item is no disambiguation page, and no line's name is a held English name
   of another line's item (tools/concept-names.js faults); and js/cheatsheet.js, run on a made-up sheet, says a tied line in the site's
   language and an untied one in English. Planted: a wrong item, a disambiguation page, an ambiguous name, the sheet's own name always.
   because: should.true */
'use strict';
const vm = require('vm');
const C = require('../concept-names.js');
function run(read, tracked, plant) {
  const p = plant && plant.p, lines = C.allNames(f => JSON.parse(read(f))), items = JSON.parse(read('data/concept-labels.json')).items;
  const [n0, q0] = Object.entries(lines)[0], [n1, q1] = Object.entries(lines).find(([, q]) => q !== q0);
  if (p === 'wrong') lines[n0] = q1;
  if (p === 'disambiguation') items[q0] = Object.assign({}, items[q0], { is: items[q0].is.concat('Q4167410') });
  if (p === 'ambiguous') items[q1] = Object.assign({}, items[q1], { en: items[q1].en.concat(n0) });
  const out = C.faults(lines, items).map(f => 'data/formula-concepts.json: ' + f);
  let s = read('js/cheatsheet.js'); if (p === 'own') s = s.replace('return (c && typeof lang_', 'return (false && typeof lang_');
  const lang = Object.keys(items[q1].labels)[0], want = items[q1].labels[lang], plain = 'Not a concept line';
  const ctx = { CONCEPT_NAMES: C.names(lines, items), lang_: () => lang, LEARN: { books: [{ of: 'sheet', name: 'S', sections: [{ head: 'h', lines: [{ id: 1, name: n1, math: 'm' }, { id: 2, name: plain, math: 'm' }] }] }] } };
  let got = []; try { vm.runInNewContext(s.slice(0, s.indexOf('/* THE PICKS:')) + '\nthis.got = csLines_().map(l => l.name);', ctx); got = ctx.got; } catch (e) { got = ['error ' + e.message]; }
  if (got[0] !== want) out.push('js/cheatsheet.js: "' + n1 + '" under ' + lang + ' says "' + got[0] + '", not its concept\'s label "' + want + '"');
  if (got[1] !== plain) out.push('js/cheatsheet.js: a line with no concept says "' + got[1] + '", not its own English name');
  /* AND A TOPIC'S NAME (js/shared-country.js sayWords_, as every chip says a word value): a tied name in its concept's label, capitalised as the
     name is; an untied one as it was */
  let W = read('js/shared-country.js'); if (p === 'topic') W = W.replace("CONCEPT_NAMES[t]; if (c &&", "CONCEPT_NAMES[t]; if (false &&");
  const C2 = { locale_: () => lang, COUNTRY_: { anyYear: 2001, mondayYear: 2001 }, CONCEPT_NAMES: C.names(lines, items), Intl };
  let said = []; try { vm.runInNewContext(W + '\nlang_ = () => ' + JSON.stringify(lang) + '; this.said = [sayWords_(' + JSON.stringify(n1) + '), sayWords_(' + JSON.stringify(plain) + ')];', C2); said = C2.said; } catch (e) { said = ['error ' + e.message]; }
  const cap = w => w.charAt(0).toUpperCase() + w.slice(1);
  if (said[0] !== (/^[A-Z]/.test(n1) ? cap(want) : want)) out.push('js/shared-country.js sayWords_: "' + n1 + '" under ' + lang + ' says "' + said[0] + '", not its concept\'s label');
  if (said[1] !== plain) out.push('js/shared-country.js sayWords_: a name with no concept says "' + said[1] + '"');
  return out;
}
module.exports = { run, fail: 'a formula name outside English is not its verified concept\'s', pass: 'each formula name outside English is its verified concept\'s label',
  breaks: [{ what: 'a wrong item', p: 'wrong' }, { what: 'a disambiguation page', p: 'disambiguation' }, { what: 'an ambiguous name', p: 'ambiguous' }, { what: 'the sheet\'s own name always', p: 'own' }, { what: 'a topic said as it was', p: 'topic' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('formula-concepts: ' + x)); const miss = module.exports.breaks.filter(b => !run(read, null, b).length);
  miss.forEach(b => console.error('formula-concepts: break not caught: ' + b.what));
  console.log('formula-concepts: ' + (o.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || miss.length ? 1 : 0); }
