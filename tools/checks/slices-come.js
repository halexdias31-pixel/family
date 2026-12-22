/* @family. — tools/checks/slices-come.js A PATH'S QUESTIONS COME (owner, 7 Dec: Learn › Answer › GCSE › Edexcel showed one card, its paper,
   though the library holds its worksheets): at that address (tools/lib/site-browser.js, jsdom), once Question is chosen and year and tier left
   open, the Finder offers 1st Class Maths' papers by the score, each a choice, none a card. Planted: the old probe (a card with no level
   fitting GCSE: 7 slices over the limit, none fetched). because: site.form */
'use strict';
const { spawnSync } = require('child_process');
const AT = '#type=Task&category=Questions&exam=GCSE&subject=Maths&madeBy=Edexcel&paperSide=Question&examYear=%E2%88%97&tier=%E2%88%97&topic=%E2%88%97'; /* any topic: the topics are asked before the sets (owner, 22 Dec) */
const WANT = 3; /* Edexcel GCSE Maths' three papers, each a choice (the company worksheets this once counted, 84 at GCSE, were retired 22 Dec) */
const PLANTS = { old: t => t.replace('return vs.length ? vs.some(v => spellKey_(v) === spellKey_(f.value)) : !said(F) || !!F.web; });', 'return !vs.length || vs.some(v => spellKey_(v) === spellKey_(f.value)); });'),
  /* moved from path-walk: slices fetched only for the rows already in hand (the address's own probe off) */
  off: t => t.replace("const probe = typeof kept_ === 'function' ?", 'const probe = false ?').replace('{ STUFF.filters.pop(); stepBackBase_(); return paintPath_(); }', '{}') }; /* and no stepping back from an empty step (js/shell.js), which would fetch them by a wider path */
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'child', at: AT, js: plant ? PLANTS[plant] : undefined, ready: () => !!document.querySelector('#s-stuff'), timeout: 90000 });
  let r = { papers: 0 };
  for (let i = 0; i < 40 && r.papers < WANT; i++) { await pg.waitForTimeout(500);
    r = await pg.evaluate(() => { const n = document.querySelectorAll('#s-stuff [data-f="set"]:not([data-any])').length;
      /* a wider step the cards answer first (a country) is answered Does not matter: the papers are the question here */
      const any = !n && document.querySelector('#s-stuff [data-do="filter"][data-any]:not([data-f="set"])'); if (any && STORE.flying === 0) any.click(); return { papers: n }; }); }
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
function faults(plant) {
  /* each page beside the others (tools/lib/site-browser.js pages): the run and every break, opened once, two at a time */
  const of = b => ({ plant: (b && b.p) || '' }), ins = [of(null)].concat(module.exports.breaks.map(of)), want = JSON.stringify(of(plant && typeof plant === 'object' ? plant : { p: plant })), at = ins.findIndex(i => JSON.stringify(i) === want);
  const got = require('../lib/site-browser.js').pages(__filename, ins)[at], r = got && got.error ? { stdout: '', stderr: got.error } : { stdout: JSON.stringify(got) };
  let g; try { g = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  return g.papers >= WANT ? [] : ['GCSE › Edexcel offers ' + g.papers + ' paper(s), not its ' + WANT];
}
module.exports = {
  fail: 'a path\'s questions do not come', pass: 'GCSE › Edexcel offers its papers, each a choice',
  run: (text, tracked, plant) => faults(plant),
  /* (the planted 'a card with no level fitting every level' left with the company worksheets, retired 22 Dec: no card without a level is offered now) */
  breaks: [{ what: 'slices only for rows in hand (moved from path-walk)', p: 'off' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('slices-come: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0); if (!caught) console.error('slices-come: a planted break was not caught');
  console.log('slices-come: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
