/* @family. — tools/checks/portuguese-steps.js THE PORTUGUESE STEPS ARE THE DERIVED READING WEB (tools/portuguese-web-steps.js), NEVER BY HAND.
   Planted: a step's claim edited by hand. because: owner (29 Dec: the same engine on the same meaning layer for every language) */
'use strict';
const PS = require('../portuguese-web-steps.js');
function run(read, tracked, plant) {
  let have = read(PS.OUT);
  if (plant && plant.p === 'hand') have = have.replace('"claim": "', '"claim": "By hand: ');
  return have === PS.text() ? [] : [PS.OUT + ' is not the derived chain: run node tools/portuguese-web-steps.js'];
}
module.exports = { fail: 'data/web/portuguese.json is not what tools/portuguese-web-steps.js derives', pass: 'the Portuguese steps are the derived reading web',
  run, breaks: [{ what: 'a Portuguese step edited by hand', p: 'hand' }] };
