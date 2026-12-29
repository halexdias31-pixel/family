/* @family. — tools/checks/fit-order.js THE NARROWEST CHOICE ASKED FIRST (audit walk, 29 Dec: a deep link asked 13,149 paper cards every choice
   in path order, ~42,000 first answers). js/learn.js learnFitOrder_ on made-up cards and choices: the same cards kept as path order, and
   fewer tests asked than in path order when the first choices keep everything. Planted: path order kept. because: should.now */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let L = read('js/learn.js'); if (plant) L = L.replace('.sort((a, b) => kept[a] - kept[b] || a - b)', '');
  const m = /const learnFitOrder_ = [\s\S]*?return c => order\.every\(t => t\(c\)\); \};/.exec(L); if (!m) return ['js/learn.js: learnFitOrder_ not found'];
  const b = { SHARED_SETTINGS: { storeLimits: { libPerCall: 50 } } }; vm.runInNewContext(m[0] + '\nthis.f = learnFitOrder_;', b);
  const cards = Array.from({ length: 5000 }, (x, i) => ({ i, subject: i % 40, year: i % 7 })); let asked = 0;
  const tests = [c => (asked++, true), c => (asked++, true), c => (asked++, c.year === 3), c => (asked++, c.subject === 5)];
  const want = cards.filter(c => tests.every(t => t(c))).map(c => c.i).join(); const before = asked; asked = 0;
  const got = cards.filter(b.f(tests, cards)).map(c => c.i).join(), out = [];
  if (got !== want) out.push('a different set of cards kept than in path order');
  if (asked * 2 > before) out.push('as many tests asked as in path order (' + asked + ' of ' + before + '): the narrowest choice is not asked first');
  return out;
}
module.exports = { run, fail: 'every card is asked every choice in path order', pass: 'the narrowest choice is asked first; the same cards kept', breaks: [{ what: 'path order kept' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('fit-order: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('fit-order: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
