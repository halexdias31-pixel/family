/* @family. — tools/checks/no-loading.js NO LOADING INDICATOR ANYWHERE (owner, 7 Dec: no spinner, no "Loading…", no wait pill, no skeleton, no
   pulsing placeholder; while data comes, only what is already in hand). On made-up pages (tools/lib/site-browser.js, jsdom) caught while
   they wait: a signed-in open with the backend stalled, and a PIN being checked; nothing drawn is a wait element (.wait, .kc-wait with words,
   a pulsing animation) or says it is coming ("…", "Loading", "Getting", "ready"). The sign-in states themselves are tools/checks/sign-states.js.
   Planted: the wait pill back. because: persons */
'use strict';
const { spawnSync } = require('child_process');
const PLANT = t => t.replace("const waitPill_ = () => SAVE.again", "const waitPill_ = () => USER && !window.PAYLOAD_IN ? '<span class=\"pill wait\">\\u2026</span>' : SAVE.again");
async function page(plant) {
  const SB = require('../lib/site-browser.js'), out = [];
  const look = pg => pg.evaluate(() => { const s = document.body; const els = [...s.querySelectorAll('.wait, .kc-wait, [class*="spinner"], [class*="skeleton"]')].filter(e => e.textContent.trim() || e.classList.contains('wait'));
    const words = [...s.querySelectorAll('#s-stuff, #topbar, #banner')].map(e => e.textContent).join(' ');
    return { els: els.map(e => e.className), said: /…|\bLoading\b|Getting your|\bready\b/i.test(words) ? words.replace(/\s+/g, ' ').slice(0, 160) : '' }; });
  const js = plant ? PLANT : undefined;
  const a = await SB.open({ as: 'admin', stall: true, ready: false, settle: 2500, js }); out.push(['stalled', await look(a)]); await a.close();
  const b = await SB.open({ as: 'none', ready: false, settle: 2500, js, answer: q => (q.action === 'verifyLogin' ? new Promise(() => {}) : null) });
  await b.evaluate(() => { const x = document.querySelector('#in-name'); if (x) { x.value = 'testkid'; x.dispatchEvent(new Event('change', { bubbles: true })); } });
  await require('../lib/site-browser.js').settled(b);
  for (const d of '1357') { await b.evaluate(d => { const k = document.querySelector('[data-do="sign-digit"][data-d="' + d + '"]'); if (k) k.click(); }, d); await b.waitForTimeout(150); }
  await require('../lib/site-browser.js').settled(b); out.push(['pin checking', await look(b)]); await b.close();
  SB.closeAll && SB.closeAll(); return out;
}
function faults(plant) {
  const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: !!plant }), encoding: 'utf8', timeout: 170000 });
  let g; try { g = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  return [].concat(...g.map(([at, v]) => [].concat(v.els.length ? [at + ': a wait element is drawn: ' + v.els.join(', ')] : [], v.said ? [at + ': it says something is coming: ' + v.said] : [])));
}
module.exports = {
  fail: 'a loading indicator is drawn', pass: 'while data comes, only what is in hand: no wait pill, no loading words, no placeholder',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the wait pill back' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('no-loading: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0); if (!caught) console.error('no-loading: a planted break was not caught');
  console.log('no-loading: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
