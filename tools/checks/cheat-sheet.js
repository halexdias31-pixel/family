/* @family. — tools/checks/cheat-sheet.js THE CHEAT SHEET MAKER (owner, 25 Dec): as a guest at Task › Tools, one Cheat sheet task drawn by the one
   card_ (its activity's `draw`, js/cheatsheet.js, loaded on demand); its lines are the formula sheets' own (data/inserts.json), none written in the
   file; ten maths lines picked are each on the sheet, kept in the address (?cheat=) and on this device, so a reload and a shared link open the
   same ten; the fitting never chooses a size that spills past the A4 page and takes the largest that fits (asked of a made-up page: jsdom lays
   nothing out; the live walk measures the real one). Planted: a picked line dropped from the sheet; the picks not kept in the address; the fit
   that ignores the page's height. */
'use strict';
const PLANTS = {
  drop: t => t.replace("ids.map(id => by.get(id)).filter(Boolean)", "ids.slice(1).map(id => by.get(id)).filter(Boolean)"),
  nokeep: t => t.replace("u.searchParams.set(CS_.param, CS_PICKS_.join(CS_.sep));", "u.searchParams.delete(CS_.param);"),
  tall: t => t.replace("if (fits(c, hi)) lo = hi; else while", "lo = hi; if (false) while"),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Tools', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function' && typeof LEARN === 'object' && (LEARN.books || []).some(b => b.of === 'sheet'), timeout: 90000 });
  await SB.settled(pg);
  await pg.evaluate(() => (typeof lazyJs_ === 'function' ? lazyJs_() : null));
  const r = await pg.evaluate(() => {
    const xs = stuffTasksBuild_().filter(x => x.activity === 'cheatsheet'), x = xs[0];
    if (typeof cheatSheetBoard_ !== 'function') return { n: xs.length, nofn: true };
    const maths = csLines_().filter(l => /MATHS/.test(l.id)).slice(0, 10).map(l => l.id);
    maths.forEach(id => DO_['cs-pick']({ dataset: { id } }));
    const sheet = csPage_(csPicks_()), onSheet = maths.filter(id => sheet.indexOf('data-id="' + id + '"') !== -1).length;
    const html = x ? card_(x, null, false, xs, xs) : '';
    const inAddr = (new URLSearchParams(location.search).get('cheat') || '').split(',').filter(Boolean);
    CS_PICKS_ = null; const reload = csRead_();
    const kept = keepGet_('familyCheat') || [];
    localStorage.removeItem('familyCheat'); CS_PICKS_ = null; const shared = csRead_();
    /* A MADE-UP PAGE: n lines of a width each; a column count fits a size when the widest line fits its column and the lines fit its height. */
    const W = 700, H = 600, n = 30, lw = 12, fits = (c, fs) => (lw * fs * 0.6 <= W / c) && Math.ceil(n / c) * fs * 1.5 <= H;
    const best = csFitBy_(fits), bigger = [1, 2, 3, 4].some(c => fits(c, best.fs + CS_.font.step * 2));
    return { n: xs.length, html, picked: maths.length, onSheet, inAddr: inAddr.length, reload: reload.length, kept: kept.length, shared: shared.length, best, fitsBest: fits(best.cols, best.fs), bigger };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'drop', 'nokeep', 'tall'];
function faults(read, plant) {
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  if (g.n !== 1) out.push('no one Cheat sheet task under Task › Tools for a guest (' + g.n + ')');
  if (g.nofn) return out.concat('the cheat sheet\'s code was not loaded when its card was drawn');
  if (!/@lazy\b/.test(read('js/cheatsheet.js').split('*/')[0])) out.push('the cheat sheet\'s code is in the first bundle (it must be @lazy)');
  if (/<(?:i|sup|sub)>/.test(read('js/cheatsheet.js'))) out.push('a formula is written in js/cheatsheet.js (they come from the formula sheets)');
  if (!/data-do="cs-pick"/.test(g.html)) out.push('the Cheat sheet card offers no lines to pick');
  if (g.picked !== 10 || g.onSheet !== 10) out.push('of ' + g.picked + ' maths lines picked, ' + g.onSheet + ' are on the sheet');
  if (g.inAddr !== 10 || g.reload !== 10) out.push('the picks are not kept in the address, so a reload or a shared link loses them (' + g.inAddr + ', ' + g.reload + ')');
  if (g.kept !== 10) out.push('the picks are not kept on this device (' + g.kept + ')');
  if (g.shared !== 10) out.push('a shared link alone does not open the same picks (' + g.shared + ')');
  if (!g.fitsBest) out.push('the fit chose a size that spills past the A4 page: ' + JSON.stringify(g.best));
  if (g.bigger) out.push('the fit did not take the largest size that fits: ' + JSON.stringify(g.best));
  return out;
}
module.exports = {
  fail: 'the cheat sheet maker does not put every picked formula on one A4 sheet, or loses the picks',
  pass: 'a Cheat sheet task under Task › Tools; ten maths lines picked are all on the sheet, kept in the address and on this device; the fit stays on the page at the largest size',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'a picked line dropped from the sheet', p: 'drop' }, { what: 'the picks not kept in the address', p: 'nokeep' }, { what: 'the fit ignores the page', p: 'tall' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('cheat-sheet: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('cheat-sheet: a planted break was not caught');
  console.log('cheat-sheet: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
