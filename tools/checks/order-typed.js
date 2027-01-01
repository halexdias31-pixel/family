/* @family. — tools/checks/order-typed.js OPTIONS TYPED IN A ROW ARE MARKED (live walk, 1 Jan: AQA 8464B 2H Q1, a food chain to order,
   "algae → limpets → crabs", the scheme's own chain, scored 0 of 1): js/shared-mark-one.js markChoiceTyped_ reads what is typed split at
   arrows, commas or "then" as options named in that order, a plural or singular of an option read alike (alga(e), limpet(s)); an order
   question is right only in the key's order. Made-up rows. Planted: the row not read; order not asked of an order question. because: owner */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p; let s = read('js/shared-mark-one.js');
  if (p === 'row') s = s.replace('if (seq.length && seq.every(n => n > 0)', 'if (false && seq.length');
  if (p === 'anyorder') s = s.replace("if (x.order_ends != null ||", "if (false &&");
  const i = s.indexOf('function markChoiceTyped_('); if (i === -1) return ['js/shared-mark-one.js: markChoiceTyped_ not found'];
  const c = {}; try { vm.runInNewContext(s.slice(i, s.indexOf('\n}\n', i) + 2) + '\nthis.m = markChoiceTyped_;', c); } catch (e) { return ['markChoiceTyped_ would not run: ' + e.message]; }
  const out = [], row = { lib_has: 'html answer choices choice_right order_ends', choices: 'grass | foxes | rabbits', choice_right: 'A,C,B' };
  [['grass → rabbits → foxes', true], ['grass -> rabbit -> fox', true], ['grass, rabbits, foxes', true], ['Grass then rabbits then foxes', true], ['foxes → rabbits → grass', false], ['A C B', true]]
    .forEach(([g, want]) => { const got = c.m(row, g); if (got !== want) out.push('order question (key grass, rabbits, foxes): "' + g + '" marked ' + got + ', not ' + want); });
  if (c.m(Object.assign({}, row, { choices: 'alga | crab | limpet' }), 'algae → limpets → crabs') !== true) out.push('"algae → limpets → crabs" for the options alga | crab | limpet not marked right (plurals read alike)');
  return out;
}
module.exports = { run, fail: 'options typed in a row are not marked as the options they name', pass: 'options typed in a row are marked in order',
  breaks: [{ what: 'the row not read', p: 'row' }, { what: 'an order question marked in any order', p: 'anyorder' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('order-typed: ' + x)); const miss = module.exports.breaks.filter(b => !run(read, null, b).length);
  miss.forEach(b => console.error('order-typed: break not caught: ' + b.what)); console.log('order-typed: ' + (o.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || miss.length ? 1 : 0); }
