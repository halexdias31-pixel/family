/* @family. — tools/checks/card-valued.js A CARD SHOWS ONLY DETAILS THAT HAVE A VALUE (owner, 10 Dec): js/view.js changePills_, run over a
   made-up record with some fields empty, draws a row for each field with a value and none for an empty one; no "Not set" word is left in
   data/settings/words.json or js/. Planted: a "Not set" row drawn for an empty field. because: should.once+site.form */
'use strict';
const vm = require('vm');
function faults(read, plant) {
  const v = read('js/view.js'), m = /^const cardValued_ = .*\nconst changePills_ = [\s\S]*?\.join\(''\); \};$/m.exec(v);
  if (!m) return ['js/view.js cardValued_ / changePills_ not found'];
  let code = m[0];
  if (plant === 'notset') code = code.replace(".filter(G => cardValued_(x, G.f))", '').replace('text: fieldSay_(k, G.f, x[G.f])', "text: cardValued_(x, G.f) ? fieldSay_(k, G.f, x[G.f]) : 'Not set'");
  const ctx = { MAKE_: { change: '' }, fieldsOf_: () => ['name', 'phone', 'email', 'travel'].map(f => ({ f })), fieldWords_: (k, f) => f, fieldSay_: (k, f, v) => String(v),
    pill_: (is, o) => '[' + (typeof o.text === 'object' ? JSON.stringify(o.text) : o.text) + ']', pickPart_: () => '', itemCard_: o => '<card>' + o.tags.join(' ') + '</card>' };
  let out; try { vm.runInNewContext(code + '\nthis.got = changePills_({ kind: "person", name: "A", phone: "", email: null, travel: "bus" });', ctx); out = ctx.got; } catch (e) { return ['changePills_ does not run: ' + e.message]; }
  const bad = [], rows = out.split('<card>').length - 1;
  if (rows !== 2) bad.push('a card drew ' + rows + ' rows for 2 fields with a value');
  if (/not.?set/i.test(out)) bad.push('a card drew a "Not set" row');
  if (/"not-set"|Not set/.test(read('data/settings/words.json') + v)) bad.push('a "Not set" word is still said (words.json or js/view.js)');
  return bad;
}
module.exports = {
  fail: 'a card shows a detail with no value', pass: 'a card draws a row only for a field with a value; no "Not set"',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a "Not set" row drawn for an empty field', p: 'notset' }],
};
