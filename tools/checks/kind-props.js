/* @family. — tools/checks/kind-props.js KIND IS JUST A DETAIL (owner, 9 Dec): the count of what kinds.json says kind by kind
   (tools/kind-props.js) is at most tools/kind-props.json `max`, and `max` is no higher than the count, so it only goes down: a difference
   moved into a detail rule read for every kind alike lowers both. A rule of tools/ci.js. because: should.once */
'use strict';
const P = require('../kind-props.js');
function run(text, tracked, plant) {
  const max = JSON.parse(text('tools/kind-props.json')).max, j = JSON.parse(text(P.FILE));
  if (plant && plant.edit) plant.edit(j);
  const n = P.count(j).props, out = [];
  if (n > max) out.push('kinds.json says ' + n + ' things kind by kind, above tools/kind-props.json max ' + max + ': make it a detail rule every kind reads (kinds.json `details`)');
  if (n < max) out.push('kinds.json says ' + n + ' things kind by kind but tools/kind-props.json allows ' + max + ': lower it to ' + n);
  return out;
}
module.exports = { run, breaks: [
  { what: 'a new property on one kind', edit: j => { j.kinds.question.only = true; } },
  { what: 'a per-kind list of price fields back on one kind', edit: j => { j.kinds.venue.see = Object.assign({}, j.kinds.venue.see, { hide: { prices: ['price'], admin: ['x'] } }); } },
  { what: 'a property gone with the ratchet left where it was', edit: j => { delete j.kinds.tag.thing; } }],
  fail: 'kinds.json says more kind by kind than tools/kind-props.json allows, or the ratchet was not lowered', pass: 'per-kind properties in kinds.json only go down' };
