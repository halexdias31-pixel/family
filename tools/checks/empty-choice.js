/* @family. — tools/checks/empty-choice.js A CHOICE WITH NOTHING BEHIND IT IS NO CHOICE (live, 25 Dec, #2997: Bengali › June offered again and
   again): on a guest's page, an address whose last value keeps nothing is taken back by the empty door (js/shell.js paintPath_) and remembered
   (js/view.js doorEmpty_), and a value remembered so is not offered from the path before it, while the others still are. Planted: the empty
   door remembers nothing; a remembered value offered all the same. because: should.now+persons */
'use strict';
const PLANTS = { forget: t => t.replace("typeof doorEmpty_ === 'function') doorEmpty_(", "false) doorEmpty_("),
  offer: t => t.replace('const doorOpen_ = (step, v) => !EMPTY_DOOR_.size ||', 'const doorOpen_ = (step, v) => true ||') };
async function page(o) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Answer', js: PLANTS[o.plant], timeout: 90000 });
  try { await SB.settled(pg, { timeout: 40000 });
    return await pg.evaluate(() => { const offered = () => [...document.querySelectorAll('#s-stuff [data-do="filter"][data-f="madeBy"]')].map(b => b.dataset.v);
      const paper = screenAll_().find(collection_), F0 = STUFF.filters.slice(); STUFF.filters = F0.concat([{ detail: 'madeBy', value: 'Nobody at all' }]); const n0 = EMPTY_DOOR_.size; doorTaken_([{ kind: 'task', activity: 'question' }].filter(collection_)); doorTaken_([]); const quiet = EMPTY_DOOR_.size === n0; if (paper) doorTaken_([paper]); const kept = paper ? EMPTY_DOOR_.size - n0 : -1; STUFF.filters = F0; paint(); const before = offered(), v = before.find(x => x !== ANY_ && x !== 'AQA') || '';
      doorEmpty_(STUFF.filters.concat([{ detail: 'madeBy', value: v }])); DETAIL_PAINT_++; paint(); const after = offered();
      return { kept, quiet, v, before: before.length, gone: after.indexOf(v) === -1, others: after.indexOf('AQA') !== -1 }; });
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const r = require('../lib/site-browser.js').pages(__filename, [{}, { plant: 'forget' }, { plant: 'offer' }])[plant ? (plant.p === 'forget' ? 1 : 2) : 0];
  if (!r || r.error) return ['the page did not open: ' + ((r && r.error) || '')];
  const out = [];
  if (r.kept === -1) out.push('no paper in the guest\'s library to try');
  if (!r.quiet) out.push('a step back over a list still arriving (no papers) was remembered as empty');
  if (!r.kept) out.push('an address whose last value keeps nothing was taken back but not remembered (js/view.js doorEmpty_)');
  if (!r.v) out.push('Task › Answer offered no maker to try');
  else if (!r.gone) out.push('a value with nothing behind it (' + r.v + ') is offered again');
  if (!r.others) out.push('the other makers went with it');
  return out;
}
module.exports = { run, fail: 'a choice with nothing behind it is offered again', pass: 'a value the empty door took back is not offered again; the others are',
  breaks: [{ what: 'the empty door remembers nothing', p: 'forget' }, { what: 'a remembered value offered all the same', p: 'offer' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(r => { process.stdout.write(JSON.stringify(r), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
