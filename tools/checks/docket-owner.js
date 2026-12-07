/* @family. — tools/checks/docket-owner.js THE OWNER'S DOCKET, ONE PAGE PER SEED (owner, 7 Dec: overlapping Docket checks merged, every assertion and
   plant kept; was docket-props, area-facet and list-heads, which opened the same page fourteen times). On a made-up child's page with the
   anonymised owner Docket (tools/fixtures/owner-docket.js) and seeded random tasks of every schema field, at several seeds:
   - THE DOCKET HOLDS FOR EVERY TASK (refactor 3b): each card a non-empty body or pills, no "· N" in its title, never "Untitled", exactly the
     one action row; no two cards alike (one key each); completing one (Submit) never removes it.
   - CATEGORY PREFIXES ARE A FACET (refactor 3e): "Car: …", "Tool: …", "Money: …", "Home: …", "Site: …" each carry the area pill (dkArea) of
     their prefix, read from the title (js/shared-time.js taskArea_), and no other card carries one.
   - A FACET THAT ORDERS A LIST HEADS IT (3i, #1687's one boundary): today's rows first, unheaded, then one "Later" heading right before the
     first later row; never a card pill, never a step; no Docket-only screen code (tickListPart_).
   Planted: a "· N" title, a second action row, no area read, the heading never drawn, the heading as a pill (in js/shell.js cardSplit_).
   because: should.once+owner+site.form+word:time */
'use strict';
const SEEDS = [11, 2024, 77];
const PLANTS = {
  dotn: t => t.replace("if (r && r.row) return String(r.row.name);", "if (r && r.row) return String(r.row.name) + ' · 4';"),
  tworows: t => t.replace("actsPart_(x)]", "actsPart_(x), actsPart_(x)]"),
  noarea: t => t.replace("const m = /^\\s*([A-Z][A-Za-z]{1,15}):\\s+\\S/.exec(", "const m = null && /x/.exec("),
  quiet: t => t.replace("return v && v !== w && quiet.indexOf(v) === -1 ? pill_('day',", "return false && v && v !== w && quiet.indexOf(v) === -1 ? pill_('day',") };
async function page(seed, plant) {
  const SB = require('../lib/site-browser.js'), F = require('../fixtures/owner-docket.js');
  const cell = F.CELL(); cell.lists[0].items = cell.lists[0].items.concat(F.random(seed, 20));
  const answer = q => (q.action === 'docketImport' ? { success: true, todo: JSON.stringify(cell), pools: F.POOLS } : null);
  const pg = await SB.open({ as: 'child', at: '#kindLabel=Docket', answer, js: plant ? PLANTS[plant] : undefined, ready: () => !!document.querySelector('#s-stuff article.card'), timeout: 90000 });
  await SB.settled(pg);
  const read = () => pg.evaluate(() => [...document.querySelectorAll('#s-stuff article.card')].map(c => ({ k: c.getAttribute('data-k'),
    title: ([...c.querySelectorAll(':scope > div > p')].find(p => !p.classList.contains('item') && !p.classList.contains('chips')) || {}).textContent || '',
    pills: c.querySelectorAll('p.item .pill').length, rows: c.querySelectorAll('p.chips[data-toggles]').length, text: c.textContent,
    area: (c.querySelector('[data-f="dkArea"]') || {}).textContent || '', said: [...c.querySelectorAll('p.item .pill:not([data-f="dkArea"])')].map(p => p.textContent.trim().toLowerCase()) })));
  /* the one boundary, read off the screen in order: each card's side (dkDay, by its row) and each heading */
  const heads = await pg.evaluate(() => {
    const later = sayRaw_({ w: 'dk-later' }), rows = listRows_(stuffItemsBuild_()).filter(x => x._t), F = facetDef_('dkDay'), byK = new Map(rows.map(x => [x._t, x]));
    const seq = [...document.querySelectorAll('#s-stuff > *, #s-stuff .day, #s-stuff article.card')].filter((e, i, a) => a.indexOf(e) === i)
      .map(e => (e.matches('article.card') ? { card: e.dataset.k || '', day: byK.has(e.dataset.k) ? (facetOwn_(F, byK.get(e.dataset.k))[0] || '') : '', pill: !!e.querySelector('[data-f="dkDay"]') }
        : /\bday\b/.test(e.className) ? { head: e.textContent.trim() } : null)).filter(Boolean);
    return { later, seq, step: nextFacets(rows).some(g => g.some(c => c.facet.field === 'dkDay')), listPart: typeof tickListPart_ === 'function' }; });
  const before = await read(), first = before.find(c => c.rows) || {};
  await pg.evaluate(k => { const c = [...document.querySelectorAll('#s-stuff article.card')].find(x => x.getAttribute('data-k') === k);
    const b = c && c.querySelector('[data-t="submit"]'); if (b) b.click(); }, first.k);
  await SB.settled(pg);
  const after = await read();
  await pg.close(); SB.closeAll && SB.closeAll();
  return { seed, before, after, done: first.k || '', heads };
}
/* the run: every seed, unplanted; a plant: the first seed with it */
const INPUTS = SEEDS.map(seed => ({ seed, plant: '' })).concat(Object.keys(PLANTS).map(plant => ({ seed: SEEDS[0], plant })));
function faults(read, plant) {
  plant = plant && typeof plant === 'object' ? plant.p : plant;
  const out = [];
  /* the heading is never a card pill: a line of cardSplit_ (js/shell.js), read as written */
  let sh = read('js/shell.js'); if (plant === 'pill') sh = sh.replace('open.has(f.field) && !f.heading', 'open.has(f.field)');
  if (!/const cardSplit_ = [\s\S]{0,900}?open\.has\(f\.field\) && !f\.heading/.test(sh)) out.push('a card may say its side of the boundary as a pill (js/shell.js cardSplit_)');
  if (plant === 'pill') return out;
  const all = require('../lib/site-browser.js').pages(__filename, INPUTS), runs = plant ? [all[INPUTS.findIndex(i => i.plant === plant)]] : all.slice(0, SEEDS.length);
  runs.forEach(g => {
    if (!g || g.error) { out.push('the page did not open: ' + ((g && g.error) || '')); return; }
    const at = 'seed ' + g.seed;
    if (!g.before.length) out.push(at + ': no cards');
    /* the Docket holds for every task */
    const seen = {};
    g.before.forEach(c => { const w = at + ' card "' + c.title.slice(0, 40) + '": ';
      if (!c.title.trim() && !c.pills) out.push(w + 'no body and no pills');
      if (/·\s*\d+\s*$/.test(c.title)) out.push(w + 'a "· N" title');
      if (/^Untitled/.test(c.title)) out.push(w + 'untitled');
      if (c.rows !== 1) out.push(w + c.rows + ' action rows, not one');
      if (seen[c.k]) out.push(w + 'twice'); seen[c.k] = 1; });
    if (g.done && !g.after.some(c => c.k === g.done)) out.push(at + ': completing ' + g.done + ' removed it');
    /* category prefixes are a facet */
    const areas = {};
    /* a card never says one word twice (shell.js cardAtoms_): an area another pill already says ("Home: …" at the place home) is said once, there */
    g.before.forEach(c => { const m = /^\s*([A-Z][A-Za-z]+):\s/.exec(c.title), want = m && !c.said.some(s => s.split(/\W+/).indexOf(m[1].toLowerCase()) !== -1) ? m[1] : ''; if (m) areas[m[1]] = 1;
      if (c.area.trim() !== want) out.push(at + ': "' + c.title.slice(0, 40) + '" has area "' + c.area + '", not "' + want + '"'); });
    ['Car', 'Tool', 'Money', 'Home', 'Site'].forEach(a => { if (!areas[a]) out.push(at + ': no card of the area ' + a); });
    /* one boundary, as headings */
    const H = g.heads, cards = H.seq.filter(s => 'card' in s), heads = H.seq.map((s, i) => [s, i]).filter(([s]) => 'head' in s);
    if (H.listPart) out.push('the Docket has screen code of its own (tickListPart_)');
    if (!cards.some(c => c.day === H.later)) out.push(at + ': no later row, so the boundary was not tried');
    const firstLater = H.seq.findIndex(s => s.card != null && s.day === H.later), lastToday = H.seq.map(s => s.card != null && s.day !== H.later).lastIndexOf(true);
    if (firstLater !== -1 && lastToday > firstLater) out.push(at + ': a today row comes after a later row');
    if (firstLater !== -1 && !(heads.length === 1 && heads[0][1] === firstLater - 1 && heads[0][0].head === H.later)) out.push(at + ': the one boundary is not one "' + H.later + '" heading right before the first later row: ' + JSON.stringify(heads.map(([s, i]) => [s.head, i])));
    if (cards.some(c => c.pill)) out.push(at + ': a card says its side of the boundary as a pill');
    if (H.step) out.push(at + ': the Finder offers the boundary as a step'); });
  return out;
}
module.exports = {
  fail: "the owner's Docket breaks an invariant, an area or its one boundary", pass: "on the owner's Docket at every seed: every card a body, one row, no duplicate, kept when done; each prefix its area; today, then one Later heading",
  run: (read, tr, p) => faults(read, p), breaks: [{ what: 'a "· N" title', p: 'dotn' }, { what: 'two action rows', p: 'tworows' }, { what: 'no area read', p: 'noarea' }, { what: 'the heading never drawn', p: 'quiet' }, { what: 'the heading as a card pill', p: 'pill' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => { const { seed, plant } = JSON.parse(s);
    page(seed, plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }); });
} else if (require.main === module) { const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('docket-owner: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b).length > 0); if (!caught) console.error('docket-owner: a planted break was not caught');
  console.log('docket-owner: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
