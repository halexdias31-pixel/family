/* @family. — tools/checks/draw-touch.js A DRAW REDOES ONLY WHAT CHANGED (owner, 13 Dec: slowness is the top complaint; every paint worked out
   ~8,700 items' due days, and asked every sibling of a lone card whether a value was on all of them). On a made-up child's page (jsdom,
   tools/lib/site-browser.js), at Task › Shared with me (one card) and Task › Made by me, a second paint in the same minute with nothing changed
   works out at most DUE_MAX due days (js/learn.js tickDueOf_, TICK_DUE_N_) and counts at most COUNT_MAX views' values (js/shell.js cardCounts_,
   CARD_COUNT_N_), nor works out a lone card's siblings again (CARD_SIBS_N_). A RATCHET: lower the numbers as draws touch less, never raise them. Counted, never timed. Planted: the due day never kept;
   the siblings rebuilt each paint. because: should.now */
'use strict';
const DUE_MAX = 5, COUNT_MAX = 2, SIBS_MAX = 0;
const PLANTS = { due: t => t.replace('if (o && o.k === sig && o.now === String(now)) return o.v;', '').replace('c = !STUFF_BUILDING_ && SCREEN_ALL_.get(b);', 'c = null;'), /* the due day never kept, the list made again (as when its build is new) */
  sibs: t => t.replace('if (!m.has(k)) { CARD_SIBS_N_++;', 'if (true) { CARD_SIBS_N_++;') };
async function page(plant) {
  const SB = require('../lib/site-browser.js'), out = {};
  for (const [n, at] of [['one', '#type=Task&whose=Shared%20with%20me'], ['mine', '#type=Task&whose=Made%20by%20me']]) {
    const pg = await SB.open({ as: 'child', at, js: PLANTS[plant], now: SB.NOW, ready: () => !!document.querySelector('#s-stuff .card'), timeout: 90000 });
    await SB.settled(pg);
    out[n] = await pg.evaluate(() => { paint(); const a = TICK_DUE_N_, b = CARD_COUNT_N_, c = CARD_SIBS_N_; paint(); return { due: TICK_DUE_N_ - a, counts: CARD_COUNT_N_ - b, sibs: CARD_SIBS_N_ - c }; }); /* the page's clock is held (SB.NOW), so both paints are in the same minute by construction: a minute's turn (CI, 14 Dec: 8716 due days again) cannot fail it */
    await pg.close();
  }
  SB.closeAll && SB.closeAll(); return out;
}
const PAGE_PLANTS = ['', 'due', 'sibs'];
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
function faults(plant) {
  const g = got(plant); if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  Object.keys(g).forEach(n => { if (g[n].due > DUE_MAX) out.push(n + ': a second paint worked out ' + g[n].due + ' due days again (at most ' + DUE_MAX + ')');
    if (g[n].sibs > SIBS_MAX) out.push(n + ': a second paint worked out a lone card\'s siblings ' + g[n].sibs + ' times again (at most ' + SIBS_MAX + ')');
    if (g[n].counts > COUNT_MAX) out.push(n + ': a second paint counted ' + g[n].counts + ' views\' values again (at most ' + COUNT_MAX + ')'); });
  return out;
}
module.exports = { fail: 'a draw redoes work nothing changed', pass: 'a second paint in the same minute works out no due day and counts no sibling again',
  run: (read, tracked, plant) => faults(plant && plant.p), breaks: [{ what: 'the due day never kept', p: 'due' }, { what: 'the lone card\'s siblings rebuilt each paint', p: 'sibs' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('draw-touch: ' + x)); console.log('draw-touch: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
