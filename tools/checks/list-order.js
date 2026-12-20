/* @family. — tools/checks/list-order.js NO HEADINGS (owner, 13 Dec; supersedes the Due now / Today / Later / No date headings): a list is one
   flat list: js/shell.js draws each card in view in the one order (learn.js listRows_: overdue and now first, then by time, the undated last)
   with no heading row before any card; the day facet orders, never heads. The order itself is proven on a page by docket-one-list.js and docket.js.
   Planted: a heading row drawn before a card; a heading maker back. because: site.form+word:time */
'use strict';
/* NO ROW BETWEEN CARDS, RUN (15 Dec): on a made-up child's page (jsdom), Task › Made by me, every element between the list's first card and
   its last is a card. */
const PAGE_PLANTS = ['', 'row', 'headpill'];
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const js = plant === 'row' ? (t => t.replace('shown.map((x, i) => card_(x,', "shown.map((x, i) => pill_('day', { text: 'Later' }) + card_(x,")) : plant === 'headpill' ? (t => t.replace(') && !f.heading', ')')) : undefined;
  const pg = await SB.open({ as: 'child', at: '#type=Task&whose=Made%20by%20me', js, now: SB.NOW, ready: () => !!document.querySelector('#s-stuff .card'), timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => { const c = [...document.querySelectorAll('#s-stuff .card')], p = c[0] && c[0].parentElement; if (!p) return { error: 'no card drawn' };
    const k = [...p.children], a = k.indexOf(c[0]), b = k.lastIndexOf(c.filter(x => x.parentElement === p).pop());
    const heads = stepOrder_().filter(f => f.heading).map(f => f.detail), pills = c.flatMap(e => [...e.querySelectorAll('p.item [data-f]')].map(t => t.dataset.f)).filter(f => heads.indexOf(f) !== -1);
    return { pills, cards: c.length, between: k.slice(a, b + 1).filter(e => !e.classList.contains('card')).map(e => e.tagName + '.' + e.className) }; });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(q => ({ plant: q })))[Math.max(0, PAGE_PLANTS.indexOf(plant || ''))];
function run(read, tracked, plant) {
  let sh = read('js/shell.js'); const p = plant && plant.p;
  if (p === 'maker') sh += "\nconst headBefore_ = (xs, i) => '';";
  const out = [];
  { const g = got(p === 'row' || p === 'headpill' ? p : ''); if (!g || g.error) out.push('the list did not draw: ' + ((g && g.error) || ''));
    else if (g.pills.length) out.push('a card says the list\'s order (a heading detail) as a pill (js/shell.js cardSplit_): ' + g.pills.join(', '));
    else if (g.cards < 2 || g.between.length) out.push('js/shell.js draws something between the cards of a list (a heading row): ' + JSON.stringify(g)); }
  if (/\bhead(Before|Facet)_\b/.test(sh)) out.push('js/shell.js still has a heading maker (headBefore_ / headFacet_)');
  return out;
}
module.exports = { run, fail: 'a list draws a heading row', pass: 'every list is one flat list in the one order, no heading row', breaks: [{ what: 'a heading row before a card', p: 'row' }, { what: 'the order said as a card pill', p: 'headpill' }, { what: 'a heading maker back', p: 'maker' }] };
if (require.main === module && process.argv[2] !== '--page') { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('list-order: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('list-order: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
