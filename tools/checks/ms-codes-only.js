/* @family. — tools/checks/ms-codes-only.js AN ANSWER THAT IS ONLY MARK CODES IS NO KEY (Pearson 9MA0 June 2024 Paper 31 6f read as "B1  1.1b
   ( 11 marks)"): tools/gen/paper-pdfs.js codesOnly finds a scheme text of nothing but its mark codes, AO refs and total, so the part is made
   with no key ("can not be marked yet"); an answer beside its codes ("1.5  B1", "x = 4  B1 1.1b") stays a key. Planted: nothing is codes only;
   everything is. A rule of tools/ci.js. */
'use strict';
const P = require('../gen/paper-pdfs.js');
function run(text, tracked, plant) {
  const f = plant && plant.never ? () => false : plant && plant.always ? () => true : P.codesOnly, out = [];
  ['B1         1.1b\n( 11 marks)', 'M1  A1', 'dM1 A1*  2.1'].forEach(t => { if (!f(t)) out.push('codes taken for a key: ' + JSON.stringify(t)); });
  ['1.5   B1', 'x = 4   B1  1.1b', '60   1m', '25 (microlitres)  B1  2.2a', 'B1 3'].forEach(t => { if (f(t)) out.push('a key dropped as codes: ' + JSON.stringify(t)); });
  return out;
}
module.exports = { run, breaks: [{ what: 'nothing codes only', never: true }, { what: 'everything codes only', always: true }], fail: 'a scheme\'s mark codes are taken for a key, or a key for codes', pass: 'an answer of only mark codes is no key' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('ms-codes-only: ' + x)); console.log('ms-codes-only: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
