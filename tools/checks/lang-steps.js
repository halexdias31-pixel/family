/* @family. — tools/checks/lang-steps.js EVERY LANGUAGE'S STEPS ARE ITS DERIVED READING WEB (tools/lang-web-steps.js), NEVER BY HAND: for
   each row of settings.json readingLanguages, its `out` file is exactly what the one engine derives. Planted: a step's claim edited by hand
   in the last language's file. because: owner (30 Dec: one engine, each language data only) */
'use strict';
const L = require('../lang-web-steps.js');
function run(read, tracked, plant) {
  const rows = JSON.parse(read('data/settings/settings.json')).readingLanguages.value, codes = Object.keys(rows), out = [];
  codes.forEach((c, i) => { let have = tracked.includes(rows[c].out) ? read(rows[c].out) : '';
    if (plant && plant.p === 'hand' && i === codes.length - 1) have = have.replace('"claim": "', '"claim": "By hand: ');
    if (have !== L.text(c)) out.push(rows[c].out + ' is not the derived chain: run node tools/lang-web-steps.js ' + c); });
  return out;
}
module.exports = { fail: 'a language\'s steps are not what tools/lang-web-steps.js derives', pass: 'every language\'s steps are its derived reading web',
  run, breaks: [{ what: 'a language\'s step edited by hand', p: 'hand' }] };
