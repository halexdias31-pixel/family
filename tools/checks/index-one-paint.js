/* @family. — tools/checks/index-one-paint.js THE INDEX AND THE ADDRESS'S SLICES PAINTED ONCE (signed WebKit walk 53152245489, 1 Jan:
   Task › Any › Edexcel painted at its index, 0.8 s, then again at once when its slices came; the second paint held the screen another
   0.7 s): on the guest's page opened at an address that needs a slice, no paint runs with the index in hand while a slice it needs is still
   on its way (js/learn.js learnLoad_ waits for learnSlicesIn_). Planted: the index painted before its slices again. because: should.now */
'use strict';
const AT = /const AT = '([^']+)'/.exec(require('fs').readFileSync(require('path').join(__dirname, 'early-files.js'), 'utf8'))[1]; /* a question's address, whose slice the local build holds */
const HOOK = 'return learnSlicesIn_(); });', PAINT = 'function paint() {';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => typeof LEARN === 'object' && !!LEARN.index && !Object.values(LEARN.slices).some(x => x && x.coming), timeout: 90000,
    js: t => { t = t.replace(PAINT, PAINT + ' try { const h = window.__half = window.__half || { n: 0, half: 0 }; h.n++; if (LEARN.index && learnSlicesNeed_().some(i => !LEARN.slices[i] || LEARN.slices[i].coming)) h.half++; } catch (e) { /* counted only where LEARN is */ }');
      return plant === 'half' ? t.replace(HOOK, '});') : t; } });
  try { return await pg.evaluate(() => (window.__half == null ? null : window.__half)); } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0);
  if (read('js/learn.js').indexOf(HOOK) === -1) return ['js/learn.js learnLoad_ no longer waits for the address\'s slices (' + HOOK.trim() + ')'];
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'half' }])[plant === 'half' ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (g.n == null) return ['no paint was seen'];
  return g.half ? [g.half + ' paint(s) of ' + g.n + ' ran with the index in hand and a slice it needs still coming'] : []; }
module.exports = { run, fail: 'the index is painted, then painted again when its slices come', pass: 'the index and its slices are painted once', breaks: [{ what: 'the index painted before its slices again', p: 'half' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
