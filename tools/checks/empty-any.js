/* @family. — tools/checks/empty-any.js ANY WITH NOTHING BEHIND IT EMPTIES THE CHOICE BEFORE IT (checks sweep, seed 575745, 30 Dec: OCR Geography ›
   H481/01 › month Any changed nothing, offered again for ever, where the paper code's papers had nothing behind them). On a guest's page:
   js/shell.js doorTaken_ over an Any that holds only papers remembers the value before it as the empty door (js/view.js doorEmpty_) and takes
   it off the path; a named value is still remembered as itself; an Any over a list still arriving remembers nothing. Planted: the Any case gone.
   because: should.now+persons */
'use strict';
const PLANTS = { gone: t => t.replace('else if (L && L.value === ANY_ && STUFF.filters.length > 1', 'else if (false && STUFF.filters.length > 1') };
async function page(o) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Answer', js: PLANTS[o.plant], timeout: 90000 });
  try { await SB.settled(pg, { timeout: 40000 });
    return await pg.evaluate(() => { const paper = screenAll_().find(collection_); if (!paper) return { none: true };
      const F0 = STUFF.filters.slice(), P = { detail: 'madeBy', value: 'Nobody at all' }, A = { detail: 'month', value: ANY_ };
      const set = L => { STUFF.base = F0.concat(L); STUFF.filters = STUFF.base.slice(); };
      set([P, A]); doorTaken_([]); const quiet = !EMPTY_DOOR_.has(doorKey_(F0.concat([P])));
      set([P, A]); doorTaken_([paper]); const kept = EMPTY_DOOR_.has(doorKey_(F0.concat([P]))), off = !STUFF.base.some(c => c === P);
      const N = { detail: 'month', value: 'May' }; set([{ detail: 'madeBy', value: 'Nobody else' }, N]); doorTaken_([paper]);
      const named = EMPTY_DOOR_.has(doorKey_(F0.concat([{ detail: 'madeBy', value: 'Nobody else' }, N]))) && !EMPTY_DOOR_.has(doorKey_(F0.concat([{ detail: 'madeBy', value: 'Nobody else' }])));
      set([]); return { quiet, kept, off, named }; });
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const r = require('../lib/site-browser.js').pages(__filename, [{}, { plant: 'gone' }])[plant ? 1 : 0];
  if (!r || r.error) return ['the page did not open: ' + ((r && r.error) || '')];
  if (r.none) return ['no paper in the guest\'s library to try'];
  const out = [];
  if (!r.quiet) out.push('an Any over a list still arriving remembered the choice before it as empty');
  if (!r.kept) out.push('an Any holding only papers with nothing behind them left the choice before it offered (js/shell.js doorTaken_)');
  if (!r.off) out.push('the choice before an empty Any stayed on the path');
  if (!r.named) out.push('a named value with nothing behind it is no longer remembered as itself alone');
  return out;
}
module.exports = { run, fail: 'Any with nothing behind it leaves the choice before it offered', pass: 'an empty Any takes off and remembers the choice before it; a named value is remembered as itself',
  breaks: [{ what: 'the Any case gone', p: 'gone' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(r => { process.stdout.write(JSON.stringify(r), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
