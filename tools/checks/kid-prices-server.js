/* @family. — tools/checks/kid-prices-server.js NO PRICE FIELD IN A CHILD'S REPLY (owner, 9 Dec: a child's phone keeps her payload, so the
   backend must never send her one). Run in the backend as it runs (tools/lib/backend-vm.js): a reply holding every `see.hide.prices` field of
   kinds.json, at any depth (a room's `fields.concession_rate` inside a venue was one that got through), sent through the one net
   (people.gs viewerNet_ → kidPricesOff_) to a child, keeps none of them; an adult's keeps them all. The list is kinds.json's, built into
   KID_PRICE_KEYS once (tools/cards-gen.js). Planted: a price field missing from the list (as the hand list was). because: persons+should.private */
'use strict';
function priceKeys() {
  const K = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../data/settings/kinds.json'), 'utf8')), s = new Set();
  const w = o => { if (o && typeof o === 'object') { const h = (o.see || {}).hide; if (h && h.prices) [].concat(h.prices).forEach(f => s.add(f)); Object.values(o).forEach(w); } };
  w(K); return [...s];
}
function faults(text, plant) {
  const B = require('../lib/backend-vm.js').load(), keys = priceKeys(), out = [];
  if (plant && plant.drop) B.$(`KID_PRICE_KEYS.splice(KID_PRICE_KEYS.indexOf(${JSON.stringify(plant.drop)}), 1)`);
  const reply = JSON.stringify({ venues: [{ name: 'V', rooms: [{ name: 'R', fields: Object.fromEntries(keys.map(k => [k, '7'])) }] }], top: Object.fromEntries(keys.map(k => [k, 7])) });
  const left = as => JSON.parse(B.$(`(() => { NET_VIEWER_ = ${JSON.stringify(as)}; const o = viewerNet_(JSON.parse(${JSON.stringify(reply)})); NET_VIEWER_ = null;
    const got = []; const w = (v, at) => { if (Array.isArray(v)) v.forEach((x, i) => w(x, at + '[' + i + ']')); else if (v && typeof v === 'object') Object.keys(v).forEach(k => { if (${JSON.stringify(keys)}.indexOf(k) !== -1) got.push(at + '.' + k); w(v[k], at + '.' + k); }); };
    w(o, ''); return JSON.stringify(got); })()`));
  const kid = left({ child: true, id: 'P-E1' });
  if (kid.length) out.push('a child\'s reply keeps price fields: ' + kid.slice(0, 4).join(', '));
  const adult = left({ id: 'P-A1', admin: true });
  if (adult.length < keys.length * 2) out.push('an adult\'s reply lost price fields (' + adult.length + ' of ' + keys.length * 2 + ')');
  return out;
}
module.exports = {
  fail: 'a price field reaches a child through the backend\'s one net',
  pass: 'every see.hide.prices field is cut from a child\'s reply at any depth, and kept for an adult',
  run: (text, tracked, plant) => faults(text, plant),
  breaks: [{ what: 'concession_rate missing from the list', drop: 'concession_rate' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('kid-prices-server: ' + x));
  const caught = module.exports.breaks.every(b => faults(null, b).length); if (!caught) console.error('kid-prices-server: a planted break was not caught');
  console.log('kid-prices-server: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
