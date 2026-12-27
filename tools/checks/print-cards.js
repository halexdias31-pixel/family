/* @family. — tools/checks/print-cards.js THE PRINTED COPY IS THE SITE'S OWN CARDS (owner, 13 Dec: print and post looks exactly like the site's
   cards, nothing invented). On a made-up page (tools/lib/site-browser.js, a guest), a paper's rows are drawn by the print document
   (js/learn.js printHtml_) and by the one card function the Finder draws with (js/shell.js card_, called as paintPath_ calls it): each paper's section must hold exactly
   those cards, and nothing else is in the body; the Finder must draw its cards by card_ the same way. Its break adds a print-only element. A rule
   of tools/ci.js. because: should.once */
'use strict';
const PLANT = "'<section class=\"print-paper\">' + by[p].map(x => card_(x, same, false, all, by[p], null)).join('')";
async function finder(o) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'child', at: '#type=Task&whose=Made%20by%20me', now: SB.NOW, ready: () => !!document.querySelector('#s-stuff .card'), timeout: 90000,
    js: o.plant === 'box' ? t => t.replace('(lo => shown.map(', '[taskCardOf_({ title: "x" })].concat((lo => shown.map(').replace('(leftOff_(shown))', '(leftOff_(shown)))') : o.plant ? t => t.replace('shown.map((x, i) => card_(x, same, false, all, shown,', 'shown.map((x, i) => card_(x, same, true, all, shown,') : undefined });
  await SB.settled(pg);
  const r = await pg.evaluate(() => { const shown = STUFF.sel, all = screenAll_(), same = cardSame_(shown), lo = leftOff_(shown);
    const cards = h => { const d = document.createElement('div'); d.innerHTML = h; return [...d.querySelectorAll('article.card')]; }; /* compared as nodes (isEqualNode): a card patched in place keeps its attributes in another order */
    const want = cards(shown.map(x => card_(x, same, false, all, shown, lo && lo.x === x ? lo.tag : null)).join('')), have = [...document.querySelectorAll('#s-stuff article.card')];
    return { n: shown.length, have: have.length, eq: want.length === have.length && want.every((h, i) => h.isEqualNode(have[i])) }; });
  await pg.close(); return r;
}
async function page(o) { if (o.finder) return finder(o);
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', ready: () => typeof printHtml_ === 'function' && typeof learnRows_ === 'function' && learnRows_().length > 0, timeout: 60000,
    js: o.plant ? t => t.replace(PLANT, PLANT + " + '<div class=\"print-lines\"></div>'") : undefined });
  const r = await pg.evaluate(() => {
    /* two made-up papers' questions: the guest's index holds no words, and a card draws any record */
    const q = (p, n) => ({ kind: 'question', activity: 'question', paper_id: p, row_id: p + '-' + n, question: String(n), marks: 2, name: 'Made-up paper ' + p, html: '<p>Area ' + n + ' cm<sup>2</sup></p>' });
    const sel = [q('PA', 1), q('PA', 2), q('PB', 1)];
    const doc = new DOMParser().parseFromString(printHtml_(sel), 'text/html'), secs = [...doc.body.children];
    const by = {}; sel.forEach(x => { (by[x.paper_id] = by[x.paper_id] || []).push(x); });
    const same = cardSame_(sel), want = Object.keys(by).map(k => by[k].map(x => card_(x, same, false, screenAll_(), by[k], null)).join(''));
    const norm = h => { const d = document.createElement('div'); d.innerHTML = h; return d.innerHTML; };
    return { n: secs.length, papers: Object.keys(by).length, sections: secs.every(s => s.tagName === 'SECTION' && s.className === 'print-paper'),
      same: secs.map((s, i) => norm(s.innerHTML) === norm(want[i] || '')), print: /@page/.test(doc.head.textContent) };
  });
  await pg.close(); return r;
}
function run(read, tracked, plant) {
  const out = [];
  /* THE FINDER DRAWS BY card_, RUN (15 Dec): on a made-up child's page, Task › Made by me, its cards are exactly card_ of what is in view, with paintPath_'s own arguments (STUFF.sel, screenAll_, cardSame_, leftOff_) */
  { const [f] = require('../lib/site-browser.js').pages(__filename, [{ finder: true, plant: plant && plant.box ? 'box' : !!(plant && plant.bare) }]);
    if (!f || f.error) out.push('the Finder page did not open: ' + ((f && f.error) || ''));
    else if (!f.n || !f.eq) out.push('the Finder does not draw its cards by card_ (js/shell.js paintPath_), as the print document does: ' + JSON.stringify(f)); }
  const SB = require('../lib/site-browser.js'), [g] = SB.pages(__filename, [{ plant: !!(plant && plant.extra) }]);
  if (g.error) return out.concat('the page did not open: ' + g.error);
  if (!g.sections || g.n !== g.papers) out.push('the print document is not one section per paper and nothing else (' + g.n + ' for ' + g.papers + ')');
  if (g.same.some(x => !x)) out.push('a printed paper is not exactly the cards the one card function draws (something print-only was added)');
  if (!g.print) out.push('the print document does not carry the @media print set (css/030-card.css)');
  return out;
}
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(o => process.stdout.write(JSON.stringify(o), () => process.exit(0)), e => { console.error(e && e.stack || e); process.exit(1); }));
}
module.exports = { run, breaks: [{ what: 'a print-only element added to the printed copy', extra: true }, { what: 'the Finder drawing its cards another way', bare: true }, { what: 'a box of its own beside the list', box: true }],
  fail: 'the printed copy is not the site\'s own cards: draw it by card_ alone, with nothing added', pass: 'the printed copy is the site\'s own cards (card_), one section per paper' };
