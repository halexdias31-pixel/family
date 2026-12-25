/* @family. — tools/checks/arbitrary-ratchet.js NOTHING NEW TYPED BY HAND (owner, 13 Dec: "have as many checks as you like to keep everything
   from increasing in arbitrariness"): tools/arbitrary-audit.js counts, file by file, the sentences, numbers, word lists and branches on named
   values still typed in js/ and backend/, and (25 Dec) the numbers in module tables, settings.json and tools/ with no stated source; each count is held to tools/arbitrary-ratchet.json. Above it fails; below it passes and tools/ratchet-lower.js lowers the
   entry on main (.github/workflows/ratchet-lower.yml), so the counts only go down. One planted break per class. A rule of tools/ci.js. */
'use strict';
const R = require('../lib/ratchet.js');
const A = () => require('../arbitrary-audit.js');
function run(read, tracked, plant) {
  const allow = JSON.parse(read('tools/arbitrary-ratchet.json')), files = (tracked || A().tracked()).slice(), extra = {};
  if (plant) { if (!files.includes(plant.file)) files.push(plant.file); extra[plant.file] = plant.edit ? plant.edit(read(plant.file)) : plant.text; }
  const got = A().audit(f => (f in extra ? extra[f] : read(f)), files), out = [];
  A().CLASSES.forEach(k => { const have = got[k], may = allow[k] || {};
    Object.keys(have).forEach(f => { if (have[f] > (may[f] || 0)) out.push(k + ': ' + f + ' has ' + have[f] + ', more than the ' + (may[f] || 0) + ' allowed (tools/arbitrary-audit.js --list ' + k + ')'); });
    Object.keys(may).forEach(f => { if (!plant && (have[f] || 0) < may[f]) R.json('tools/arbitrary-ratchet.json', [k, f], have[f] || 0); }); });
  return out;
}
module.exports = { run,
  breaks: [{ what: 'a sentence typed in code', file: 'js/planted.js', text: "const x = () => 'Something went wrong here.';" },
    { what: 'a sentence in an object not named as the module\'s table', file: 'js/planted.js', text: "const said = { oops: 'Something went wrong here.' };" },
    { what: 'a number typed in code', file: 'js/planted.js', text: 'const LIMIT = 437;' },
    { what: 'a number in an object not named as the module\'s table', file: 'js/planted.js', text: 'const opts = { size: 437 };' },
    { what: 'a hand list of words', file: 'backend/planted.gs', text: "const L = ['hand one', 'hand two', 'hand three'];" },
    { what: 'a hand list in an object not named as the module\'s table', file: 'backend/planted.gs', text: "const opts = { L: ['loose one', 'loose two', 'loose three'] };" },
    { what: 'a branch on a named value', file: 'js/planted.js', text: "const f = x => x.unit === 'month';" },
    { what: 'a number in a module table with no stated source', file: 'js/planted.js', text: 'const PLANT_ = { waitMs: 4370 };' },
    { what: 'a number in settings.json with no stated source', file: 'data/settings/settings.json', edit: t => JSON.stringify(Object.assign(JSON.parse(t), { plantedMax: 437 })) },
    { what: 'a number typed in a tool', file: 'tools/planted.js', text: 'const LIMIT = 437;' }],
  fail: 'something new was typed by hand in the code (a sentence, a number, a word list or a branch on a named value)',
  pass: 'nothing typed by hand beyond the shrinking ratchet: words, numbers, lists, branches' };
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const o = run(read); o.forEach(x => console.error('arbitrary-ratchet: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('arbitrary-ratchet: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
