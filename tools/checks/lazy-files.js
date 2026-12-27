/* @family. — tools/checks/lazy-files.js FILES LOADED ON DEMAND (owner, 25 Dec: never raise the first screen's budget; games and chess load when a
   game card opens). index.html's LAZY is every js file whose first comment says @lazy (tools/files-order.js), chess and games among them; none
   is in bundle/first.js. On a guest's page with nothing loaded by the check itself (site-browser `lazy: false`): the home has no game code; at
   Task › Game the cards ask for it (js/shell.js lazyJs_) and are drawn again with their boards. Planted: the card never asks; the game code fetched at boot. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const PLANTS = { noask: t => t.replace(": draw ? (lazyJs_(), '') : '';", ": '';").replace('function legoTask_(x) {\nlazyJs_();', 'function legoTask_(x) {\n').replace('function roomTask_(x) {\nlazyJs_();', 'function roomTask_(x) {\n') /* every card that asks, the LEGO card too (it asks for the one lazy bundle on draw, lego-check.js), so a game card's own ask is what is tested (25 Dec: CI saw boards drawn with the plant in) */, boot: t => t.replace('let LAZY_IN_ = null;', "let LAZY_IN_ = null; setTimeout(() => lazyJs_(), 0);") };
async function page(o) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', lazy: false, at: o.at, js: PLANTS[o.plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function', timeout: 90000, settle: 1500 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => ({ games: typeof chess4Board_ === 'function', chess: typeof chessBoard_ === 'function', boards: document.querySelectorAll('#s-stuff [data-do="chess4-sq"]').length }));
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const JOBS = [{ at: '' }, { at: '#type=Task&category=Use' }, { at: '#type=Task&category=Use', plant: 'noask' }, { at: '', plant: 'boot' }];
function run(read, tracked, plant) {
  const out = [], html = read('index.html'), lazy = ((/window\.LAZY = \[([^\]]*)\]/.exec(html) || [])[1] || '').match(/[\w-]+/g) || [];
  ['chess', 'games'].forEach(f => { if (lazy.indexOf(f) === -1) out.push('js/' + f + '.js is not loaded on demand (index.html LAZY: ' + lazy.join() + ')'); });
  const first = path.join(ROOT, 'bundle', 'first.js');
  if (fs.existsSync(first) && /\/\* js\/(chess|games)\.js \*\//.test(fs.readFileSync(first, 'utf8'))) out.push('bundle/first.js still holds chess or games');
  const g = require('../lib/site-browser.js').pages(__filename, JOBS), at = i => g[plant && plant.p === 'noask' && i === 1 ? 2 : plant && plant.p === 'boot' && i === 0 ? 3 : i];
  for (const i of [0, 1]) if (!at(i) || at(i).error) return out.concat('the page did not open: ' + ((at(i) && at(i).error) || ''));
  if (at(0).games || at(0).chess) out.push('the guest home already has the game code');
  if (!at(1).games || at(1).boards !== 160) out.push('a game card does not ask for the game code and draw its board when it opens: ' + JSON.stringify(at(1)));
  return out;
}
module.exports = { run, fail: 'games are not loaded on demand', pass: 'chess and games stay out of the first bundle and load when a game card opens', breaks: [{ what: 'the card never asks', p: 'noask' }, { what: 'the game code fetched at boot', p: 'boot' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(r => { process.stdout.write(JSON.stringify(r), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
