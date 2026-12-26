/* @family. — tools/checks/tick-counts.js A TICK UPDATES THE COUNTS (7 Dec: the Finder keeps a record's answers between paints while the library
   is the same, js/shell.js detailOwn_): on a made-up child's page at GCSE › Edexcel (tools/lib/site-browser.js, jsdom), a question answered
   right after a paint answers the score facet (got) at the next paint, and the number of records answering it grows by one. A facet that
   reads more than the record (a function: the answer, the clock) is asked again each paint; only one that reads the record alone is kept.
   Planted: a function's facet kept across paints as if it read only the record. because: should.now */
'use strict';
const PLANTS = { kept: t => t.replace("const detailPure_ = f => !f.school && !f.money && !f.spec && !(f.read && f.read.by === 'fn');", 'const detailPure_ = f => !f.school && !f.money && !f.spec;') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  /* the address slices-come opens: 1st Class Maths' GCSE questions come in their slices */
  const pg = await SB.open({ as: 'child', at: '#type=Task&category=Answer&exam=GCSE&subject=Maths&madeBy=Edexcel&paperSide=Question&examYear=%E2%88%97&tier=%E2%88%97',
    js: plant ? PLANTS[plant] : undefined, ready: () => !!document.querySelector('#s-stuff'), timeout: 90000 });
  for (let i = 0; i < 40 && !(await pg.evaluate(() => stuffTasksBuild_().some(x => learnAsk_(x) && learnKeyOf_(x)))); i++) await pg.waitForTimeout(500);
  await SB.settled(pg);
  const r = await pg.evaluate(now => {
    const F = detailDef_('got'), got = () => stuffTasksBuild_().filter(x => detailOwn_(F, x).length);
    const x = stuffTasksBuild_().find(y => learnAsk_(y) && learnKeyOf_(y) && !LEARN.tried[learnKeyOf_(y)]), k = x && learnKeyOf_(x);
    if (!x) return { none: true };
    const before = got().length, was = detailOwn_(F, x).join();
    LEARN.tried[k] = { typed: '', ink: '', given: '', ok: true, v: 'right', at: now }; /* a stored right whose words have not come stands as stored (a typed one is marked again: answer-path) */ paint();
    const y = stuffTasksBuild_().find(z => learnKeyOf_(z) === k);
    return { before, after: got().length, was, now: y ? detailOwn_(F, y).join() : '(gone)' };
  }, SB.NOW);
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
function faults(plant) {
  const ins = [{ plant: '' }, { plant: 'kept' }], g = require('../lib/site-browser.js').pages(__filename, ins)[plant ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (g.none) return ['no unanswered question at GCSE › Edexcel to answer'];
  const out = [];
  if (g.was || !g.now) out.push('a question answered right says its score "' + g.was + '" before and "' + g.now + '" after the next paint');
  if (g.after !== g.before + 1) out.push('records answering the score went ' + g.before + ' to ' + g.after + ' on one answer, not one more');
  return out;
}
module.exports = { fail: 'a tick does not update the counts', pass: 'an answer shows in its score facet, and its count, at the next paint',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'a function\'s facet kept across paints', p: 'kept' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('tick-counts: ' + x));
  const caught = module.exports.breaks.every(b => faults(b.p).length > 0); if (!caught) console.error('tick-counts: a planted break was not caught');
  console.log('tick-counts: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
