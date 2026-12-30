/* @family. — tools/checks/said-words.js SAID IN THE PERSON'S LANGUAGE, AT THE TAGS' SIZE (pt-BR walk, 25 Dec): the Mark scheme tag (§) has as its
   accessible name its word through sayWords_ (js/view.js schemeTag_), never raw; an answer box's placeholder is the tags' size (css ::placeholder, --tag-fs-one).
   Planted: the scheme word raw; the placeholder at the box's size. because: should.word */
'use strict';
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let v = read('js/view.js');
  if (p === 'raw') v = v.replace('w = sayWords_(S.scheme)', 'w = S.scheme');
  const m = /^const schemeTag_ = [\s\S]*?\}\); \};\n/m.exec(v); if (!m) return ['js/view.js: schemeTag_ not found'];
  const C = { learnSchemeOf_: () => ({}), defOf_: () => ({ answer: { side: { scheme: 'Mark scheme' } } }), sayWords_: w => 'pt:' + w, pill_: (is, o) => String(o.label), esc: x => x };
  require('vm').runInNewContext(m[0] + '\nthis.f = schemeTag_;', C);
  if (C.f({}, 'k', '') !== 'pt:Mark scheme') out.push('js/view.js schemeTag_: the Mark scheme word is not said in the person\'s language');
  return out;
}
module.exports = { run, fail: 'a word shown raw or a placeholder too large', pass: 'the scheme tag said in the person\'s language; placeholders at the tags\' size',
  breaks: [{ what: 'the scheme word raw', p: 'raw' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('said-words: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('said-words: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
