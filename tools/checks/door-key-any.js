/* @family. — tools/checks/door-key-any.js AN ANY NEVER NARROWS, SO IT IS NO PART OF A DOOR'S KEY (checks sweep, seed 901918, 30 Dec: OCR Chemistry
   A-Level › November was remembered empty under the address's path, but offered again under the path with the Any the Finder had put in, set=∗;
   its tap did nothing). On a guest's page: a value remembered empty from a path without an Any is not offered from the same path with one, nor
   the other way round; a value not remembered still is. Planted: the Anys kept in the key. because: should.now+persons */
'use strict';
const PLANTS = { kept: t => t.replace("F.filter(c => String(c.value) !== ANY_).map(", "F.map(") };
async function page(o) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Answer', js: PLANTS[o.plant], timeout: 90000 });
  try { await SB.settled(pg, { timeout: 40000 });
    return await pg.evaluate(() => { const F0 = STUFF.filters.slice(), M = detailDef_('month') || { detail: 'month' }, A = { detail: 'set', value: ANY_ };
      doorEmpty_(F0.concat([{ detail: 'month', value: 'Novemberish' }])); STUFF.filters = F0.concat([A]); const hidWithAny = !doorOpen_(M, 'Novemberish');
      doorEmpty_(F0.concat([A, { detail: 'month', value: 'Juneish' }])); STUFF.filters = F0.slice(); const hidWithout = !doorOpen_(M, 'Juneish'), other = doorOpen_(M, 'Marchish');
      STUFF.filters = F0; return { hidWithAny, hidWithout, other }; });
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const r = require('../lib/site-browser.js').pages(__filename, [{}, { plant: 'kept' }])[plant ? 1 : 0];
  if (!r || r.error) return ['the page did not open: ' + ((r && r.error) || '')];
  const out = [];
  if (!r.hidWithAny) out.push('a value remembered empty is offered again once the path holds an Any the Finder put in');
  if (!r.hidWithout) out.push('a value remembered empty under a path with an Any is offered again from the same path without it');
  if (!r.other) out.push('a value never remembered empty is hidden');
  return out;
}
module.exports = { run, fail: 'an empty value is offered again because a path holds an Any', pass: 'a door\'s key leaves out the Anys, so an empty value stays hidden whatever Any the path holds',
  breaks: [{ what: 'the Anys kept in the key', p: 'kept' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(r => { process.stdout.write(JSON.stringify(r), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
