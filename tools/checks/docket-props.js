/* @family. — tools/checks/docket-props.js THE DOCKET HOLDS FOR EVERY TASK (refactor 3b, 7 Dec): the owner's Docket shapes, anonymised
   (tools/fixtures/owner-docket.js), and seeded random tasks of every schema field, opened on a made-up page (tools/lib/site-browser.js) at
   several seeds. For each card: a non-empty body or pills, no "· N" in its title, never "Untitled", exactly the one action row; no two cards
   alike (one key each); and completing one (Submit) never removes it: it stays, crossed out. A failure names its seed. Planted: a "· N" title,
   a second action row. The page runs in a child process (the runner is synchronous). because: should.once+owner */
'use strict';
const { spawnSync } = require('child_process');
const SEEDS = [11, 2024, 77];
async function page(seed, plant) {
  const SB = require('../lib/site-browser.js'), F = require('../fixtures/owner-docket.js');
  const cell = F.CELL(); cell.lists[0].items = cell.lists[0].items.concat(F.random(seed, 20));
  const answer = q => (q.action === 'docketImport' ? { success: true, todo: JSON.stringify(cell), pools: F.POOLS } : null);
  const js = plant === 'dotn' ? t => t.replace("if (r && r.row) return String(r.row.name);", "if (r && r.row) return String(r.row.name) + ' · 4';")
    : plant === 'tworows' ? t => t.replace("actsPart_(x)]", "actsPart_(x), actsPart_(x)]") : undefined;
  const pg = await SB.open({ as: 'child', at: '#kindLabel=Docket', answer, js, timeout: 60000 });
  await require('../lib/site-browser.js').settled(pg);
  const read = () => pg.evaluate(() => [...document.querySelectorAll('#s-stuff article.card')].map(c => ({ k: c.getAttribute('data-k'),
    title: ([...c.querySelectorAll(':scope > div > p')].find(p => !p.classList.contains('item') && !p.classList.contains('chips')) || {}).textContent || '',
    pills: c.querySelectorAll('p.item .pill').length, rows: c.querySelectorAll('p.chips[data-toggles]').length, text: c.textContent })));
  const before = await read();
  const first = before.find(c => c.rows) || {};
  await pg.evaluate(k => { const c = [...document.querySelectorAll('#s-stuff article.card')].find(x => x.getAttribute('data-k') === k);
    const b = c && c.querySelector('[data-t="submit"]'); if (b) b.click(); }, first.k);
  await require('../lib/site-browser.js').settled(pg);
  const after = await read();
  await pg.close(); SB.closeAll && SB.closeAll();
  return { before, after, done: first.k || '' };
}
function faults(plant) {
  const out = [];
  SEEDS.forEach(seed => {
    const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ seed, plant }), encoding: 'utf8', timeout: 170000 });
    let g; try { g = JSON.parse(r.stdout); } catch (e) { out.push('seed ' + seed + ': the page did not open: ' + String(r.stderr || '').slice(0, 300)); return; }
    if (!g.before.length) out.push('seed ' + seed + ': no cards');
    const seen = {};
    g.before.forEach(c => {
      const at = 'seed ' + seed + ' card "' + c.title.slice(0, 40) + '": ';
      if (!c.title.trim() && !c.pills) out.push(at + 'no body and no pills');
      if (/·\s*\d+\s*$/.test(c.title)) out.push(at + 'a "· N" title');
      if (/^Untitled/.test(c.title)) out.push(at + 'untitled');
      if (c.rows !== 1) out.push(at + c.rows + ' action rows, not one');
      if (seen[c.k]) out.push(at + 'twice'); seen[c.k] = 1; });
    if (g.done && !g.after.some(c => c.k === g.done)) out.push('seed ' + seed + ': completing ' + g.done + ' removed it');
  });
  return out;
}
module.exports = { fail: 'a Docket card breaks an invariant on the owner\'s shapes or random tasks', pass: 'every card a body or pills, no "· N", one action row, no duplicates, a completed one kept',
  run: (t, tr, p) => faults(p && p.plant), breaks: [{ what: 'a "· N" title', plant: 'dotn' }, { what: 'two action rows', plant: 'tworows' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => { const { seed, plant } = JSON.parse(s);
    page(seed, plant).then(t => { process.stdout.write(JSON.stringify(t)); process.exit(0); }, e => { console.error(e && e.stack || e); process.exit(1); }); });
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('docket-props: ' + x)); console.log('docket-props: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
