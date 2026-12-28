/* @family. — tools/checks/insert-links.js A PAPER'S CARD OPENS ITS BOOKLET (owner, 27 Dec: chain-derived booklets, tools/lib/insert-cards.js,
   reached from their paper). The build's data/q/insert-links.json names every booklet a card (hand or derived) gives a paper, by its own link;
   on the guest's page (tools/lib/site-browser.js) a paper's card, once drawn, has a tag that opens it (js/shell.js insertTags_), fetched then
   and never on the first tap. Planted: the tag drawn from no links. A rule of tools/ci.js. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
const PLANT = ['(INSERT_LINKS_[pid] || [])', '[]'];
async function page(plant) {
  const SB = require('../lib/site-browser.js'), L = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/q/insert-links.json'), 'utf8'));
  const D = new Set(require('../lib/insert-cards.js').derived(ROOT).map(c => c.for_papers)); /* a derived booklet's paper first, else any */
  const pg = await SB.open({ as: 'none', ready: () => window.PAYLOAD_IN === true && !!document.querySelector('#s-stuff [data-do="filter"]'), timeout: 90000, js: plant ? t => t.replace(PLANT[0], PLANT[1]) : undefined });
  try { const first = await pg.evaluate(() => INSERT_LINKS_ === null);
    await pg.evaluate(() => learnLoad_()); await pg.waitForFunction(() => !!LEARN.index && STORE.flying === 0, null, { timeout: 60000 });
    const pid = await pg.evaluate(([ks, d]) => { const have = new Set((LEARN.index.cards || []).filter(r => r.kind === 'document').map(r => r.paper_id)); return ks.find(k => have.has(k) && d.indexOf(k) >= 0) || ks.find(k => have.has(k)) || ''; }, [Object.keys(L), [...D]]);
    const tags = async () => pg.evaluate(p => { const x = (LEARN.index.cards || []).find(r => r.paper_id === p && r.kind === 'document'); return x ? insertTags_(x).join('') : 'no card'; }, pid);
    await tags(); await pg.waitForFunction(() => INSERT_LINKS_ !== null, null, { timeout: 30000 });
    return { pid, want: L[pid] || [], first, html: await tags() };
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'p' }])[plant ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  if (!g.want.length) out.push('no booklet link built for ' + g.pid + ' (data/q/insert-links.json)');
  if (!g.first) out.push('the booklets\' links were fetched before any paper\'s card was drawn');
  if (g.want.some(([, u]) => g.html.indexOf(u) === -1)) out.push('the paper ' + g.pid + '\'s card has no tag opening its booklet (' + String(g.html).slice(0, 200) + ')');
  return out;
}
module.exports = { fail: 'a paper\'s card does not open its booklet', pass: 'a paper\'s card opens its booklet, its link fetched only once a paper is drawn',
  run: (t, tr, p) => faults(!!(p && p.p)), breaks: [{ what: 'the tag drawn from no links', p: 'p' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
