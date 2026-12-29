/* @family. — tools/checks/mark-shown.js A MARKED TRY IS SEEN, A WRONG ONE TOO (audit walk, 29 Dec: a wrong answer left "0 of 2" exactly as it
   was before any try, so answering seemed to do nothing). js/shell.js cardScore_ says `marked` once code has marked a try, and doneTags_ fills
   the got tag (css/020-base.css: [data-f="got"][data-marked] beside [aria-pressed="true"], the chosen-tag look). On the guest's page: the got tag is plain before a try, filled after a
   wrong one. Planted: the fill never set. because: word:shows */
'use strict';
const AT = '#type=Task&category=Answer&subject=Maths&madeBy=%40family&keyStage=KS2&_guest=1';
const OFF = "marked: i === 0 && t !== c.of && c.marked ? '1' : null";
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000, js: plant === 'off' ? (t => t.replace(OFF, 'marked: null')) : undefined });
  try {
    await SB.settled(pg);
    for (let i = 0; i < 10 && await pg.evaluate(() => !document.querySelector('#s-stuff .card .ans-box') && !!document.querySelector('#s-stuff [data-do="filter"]:not([data-any])')); i++) {
      await pg.evaluate(() => document.querySelector('#s-stuff [data-do="filter"]:not([data-any])').click()); await SB.settled(pg); }
    const k = await pg.evaluate(() => { const b = document.querySelector('#s-stuff .card .ans-box[data-k]:not([data-task])'); return b ? b.dataset.k : ''; });
    if (!k) return { none: true };
    const got = () => pg.evaluate(k => { const b = document.querySelector('#s-stuff .ans-box[data-k="' + k.replace(/"/g, '\\"') + '"]'), g = b && b.closest('.card').querySelector('[data-f="got"]'); return g ? { t: g.textContent, m: g.hasAttribute('data-marked') } : null; }, k);
    const before = await got();
    await pg.evaluate(() => { if (!window.CSS) window.CSS = {}; if (!CSS.escape) CSS.escape = s => String(s).replace(/["\\]/g, c => '\\' + c); }); /* jsdom has no CSS.escape (as tools/checks/card-marked.js) */
    await pg.evaluate(k => { const b = document.querySelector('#s-stuff .ans-box[data-k="' + k.replace(/"/g, '\\"') + '"]'); b.value = 'zz-not-it'; learnSubmit_(b); }, k);
    await SB.settled(pg, { timeout: 15000 }).catch(() => {});
    for (let i = 0; i < 20 && !((await got()) || {}).m; i++) await new Promise(r => setTimeout(r, 300));
    return { before, after: await got() };
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const p = plant && plant.p, g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'off' }])[p === 'off' ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (g.none) return ['no question with an answer box was drawn'];
  const out = [];
  if (!g.before || g.before.m) out.push('the got tag looks marked before any try');
  if (!g.after || !g.after.m) out.push('a wrong answer, marked, left the got tag as it was before any try (' + JSON.stringify(g.after) + ')');
  return out;
}
module.exports = { run, fail: 'a wrong answer, marked, looks like no try', pass: 'a marked try fills its got tag, a wrong one too', breaks: [{ what: 'the fill never set', p: 'off' }] };
if (process.argv.includes('--page')) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); }));
} else if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('mark-shown: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('mark-shown: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
