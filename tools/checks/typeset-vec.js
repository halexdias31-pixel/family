/* @family. — tools/checks/typeset-vec.js MATHS IS TYPESET, NEVER LOST (importer, 6 Dec): js/shared-typeset.js typeset_ over a column vector
   (⟮3, −2⟯), a power and a fraction gives each its group (cardBlock_ `group`, js/cards-render.js): the vector's two entries one above the
   other, the power raised, the fraction's two parts; nothing throws and no number is dropped. Planted: the group block gone (every fraction
   once came out empty), and the vector reader gone. because: should.true */
'use strict';
const SAMPLE = 'The vector ⟮3, −2⟯ translates A; 3^2 and 1⁄64.';
function faults(plant) {
  const B = require('../lib/backend-vm.js').load({}), out = [];
  if (plant && plant.code) B.$(plant.code);
  let h; try { h = B.$('typeset_')(SAMPLE); } catch (e) { return ['typeset_ throws on a vector: ' + e.message]; }
  if (!/<span class="vec"><span class="vec-e">3<\/span><span class="vec-e">−2<\/span><\/span>/.test(h)) out.push('the column vector is not two entries one above the other: ' + h);
  if (!/3<sup>2<\/sup>/.test(h)) out.push('the power is not raised: ' + h);
  if (!/class="frac-n">1<\/span>.*class="frac-d">64<\/span>/.test(h)) out.push('the fraction lost a part: ' + h);
  ['3', '−2', '64'].forEach(n => { if (h.replace(/<[^>]*>/g, ' ').indexOf(n) === -1) out.push('a number was dropped: ' + n); });
  return out;
}
module.exports = {
  fail: 'maths is not typeset whole', pass: 'a column vector, a power and a fraction are each typeset, every number kept',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the group block gone', code: 'delete CARD_BLOCKS.group;' }, { what: 'the vector reader gone', code: 'typeset_ = (f => h => f(String(h).replace(/\\u27ee|\\u27ef/g, "")))(typeset_);' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('typeset-vec: ' + x));
  const bad = module.exports.breaks.filter(b => !faults(b).length); bad.forEach(b => console.error('typeset-vec: a planted break was not caught: ' + b.what));
  console.log('typeset-vec: ' + (f.length || bad.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || bad.length ? 1 : 0); }
