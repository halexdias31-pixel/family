/* @family. — tools/checks/said-words.js SAID IN THE PERSON'S LANGUAGE, AT THE TAGS' SIZE (pt-BR walk, 25 Dec): the Mark scheme tag says its
   word through sayWords_ (js/view.js schemeTag_), never raw; an answer box's placeholder is the tags' size (css ::placeholder, --tag-fs-one).
   Planted: the scheme word raw; the placeholder at the box's size. because: should.word */
'use strict';
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let v = read('js/view.js'), c = read('css/020-base.css');
  if (p === 'raw') v = v.replace('text: sayWords_(S.scheme)', 'text: S.scheme');
  if (p === 'size') c = c.replace('font-size: var(--tag-fs-one); } /* the tags', '} /* the tags');
  if (!/text: sayWords_\(S\.scheme\)/.test(v)) out.push('js/view.js schemeTag_: the Mark scheme word is not said in the person\'s language');
  if (!/::placeholder \{[^}]*font-size: var\(--tag-fs-one\)/.test(c)) out.push('css/020-base.css: the answer box placeholder is not the tags\' size');
  return out;
}
module.exports = { run, fail: 'a word shown raw or a placeholder too large', pass: 'the scheme tag said in the person\'s language; placeholders at the tags\' size',
  breaks: [{ what: 'the scheme word raw', p: 'raw' }, { what: 'the placeholder at the box size', p: 'size' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('said-words: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('said-words: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
