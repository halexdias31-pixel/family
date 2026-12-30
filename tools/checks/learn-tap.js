/* @family. — tools/checks/learn-tap.js THE FIRST TAP ON LEARN (NOW TASK), UNDER A BUDGET (owner, 9 Dec: the first tap on Learn took ~10 s on an iPhone 13,
   CPU slowed 4x: 230 KB of the library's cards and books fetched, then ~8,500 records counted). The guest's page (tools/lib/site-browser.js):
   from the open, through Task, until Task's next choices are drawn with nothing in flight, every file of the library it fetched (data/q/) is
   summed as gzip sends it; over BUDGET_KB fails. Learn's first steps are files of their own (tools/learn-paths.js, js/learn.js
   learnPathView_), about 1 KB each; measured 9 Dec: 1 KB, where the library was 230 KB. Then A DEEP TAP (GCSE › Questions, read a while, then
   AQA: four steps, past the files, so the library counts it): how many answers of a record to a facet were worked out on that tap
   (detailOwnNow_), over ASKED_MAX fails; the library's values counted at build (learn.js learnCounts_), its steady answers kept across
   paints (shell.js detailSteady_) and the tap's cards asked while the person read (nextWarm_) keep it low. Planted: the library asked at
   Learn, as before; the build's counts not read.
   because: should.now (fetched when a person needs it, and only that) */
'use strict';
const { spawnSync } = require('child_process');
const { gz, served } = require('./first-bytes.js'); /* the same bytes, counted the same way */
const ALL_MAX = 300000 /* measured 27 Dec on CI's build: 162,868 for the whole visit (482,482 with the build's counts unread) */, SLICE_MAX = 60000 /* measured 9 Dec: 23,483 (328,853 with each slice's counts unread) */, BUDGET_KB = 20, ASKED_MAX = 15000; /* measured 9 Dec: 6,625, most of them plain column reads (116,829 with the counts unread) */
const COUNT = t => t.replace('const detailOwnNow_ = (f, x) => { if (f.school)', 'const detailOwnNow_ = (f, x) => { window.ASKED_N_ = (window.ASKED_N_ || 0) + 1; if (f.school)');
const PLANTS = { slice: t => COUNT(t).replace("const learnSliceOf_ = r => {", "const learnSliceOf_ = r => null; const learnSliceOfWas_ = r => {"), lib: t => COUNT(t).replace('const pv = asking || door ? null : learnPathView_()', 'const pv = null'),
  counts: t => COUNT(t).replace('const learnCounts_ = () => (LEARN.index && LEARN.counts) || null;', 'const learnCounts_ = () => null;') };
async function page(plant) {
  const SB = require('../lib/site-browser.js'), seen = [];
  const pg = await SB.open({ as: 'none', js: PLANTS[plant] || COUNT, seen, ready: () => window.PAYLOAD_IN === true && !!document.querySelector('#s-stuff [data-do="filter"]'), timeout: 90000, settle: 500 });
  const tap = (t, f) => pg.evaluate(([t, f]) => { const b = [...document.querySelectorAll('#s-stuff [data-do]')].find(e => (e.textContent.trim() === t || (f && e.dataset.v === t)) && (!f || e.dataset.f === f)); if (b) b.click(); return !!b; }, [t, f]);
  /* TO A VALUE, WHATEVER STEP COMES FIRST (11 Dec: the one generality rule orders, nothing pinned): each step before it passed by Does not matter */
  const tapTo = async (t, f) => { for (let i = 0; i < 8; i++) { if (await tap(t, f)) return true; const any = await pg.evaluate(() => { const b = document.querySelector('#s-stuff [data-do="filter"][data-f="country"][data-v="United Kingdom"]') || document.querySelector('#s-stuff [data-do="filter"][data-any]'); if (b) b.click(); return !!b; }); /* the country, not Any: no stage is asked before it (owner, 27 Dec) */ if (!any) return false; await rows(); } return false; };
  await tap('Task'); /* the site opens on the Finder (owner, 9 Dec): no Guest tap; the library is the Task value of the first split (owner, 10 Dec) */
  await pg.waitForFunction(() => STORE.flying === 0 && [...document.querySelectorAll('#s-stuff [data-do="filter"]')].some(e => e.dataset.f !== 'type'), null, { timeout: 120000 });
  const files0 = served(seen).length;
  /* the deep tap: Questions (the activity, first), GCSE: owner, 10 Dec), a while to read (the warm-up asks the library and the next taps' cards), then AQA */
  const rows = () => pg.waitForFunction(() => STORE.flying === 0 && !(asking_('index') && !LEARN.index) && [...document.querySelectorAll('#s-stuff [data-do="filter"]')].some(e => e.dataset.f !== 'type' && e.dataset.f !== 'category'), null, { timeout: 120000 });
  await tap('Answer'); await rows(); /* activity is Task's first split (owner, 10 Dec), as a kind is */
  /* (27 Dec: the maker and the board come before the country, and the country before any stage, so GCSE comes after AQA: the deep tap is
     GCSE under AQA › Any subject, as deep as GCSE › AQA was; and the whole visit's answers held under ALL_MAX, as the counts unread show there) */
  await tapTo('AQA', 'madeBy'); await rows(); await tapTo('∗', 'subject'); await rows(); await pg.waitForTimeout(6000); await pg.waitForFunction(() => NEXT_WARM_IDLE_ === true, null, { timeout: 60000 }).catch(() => {}); /* read until every next tap is worked out (shell.js nextWarm_), however slow the runner */
  const n0 = await pg.evaluate(() => window.ASKED_N_ || 0); await tapTo('GCSE', 'exam'); await pg.waitForTimeout(300); await rows();
  const asked = (await pg.evaluate(() => window.ASKED_N_ || 0)) - n0, all = await pg.evaluate(() => window.ASKED_N_ || 0);
  /* A TAP THAT BRINGS A SLICE (back to Answer, then the board Edexcel: its questions come): each slice's values and answers were counted at build */
  for (let i = 0; i < 6 && await pg.evaluate(() => STUFF.base.some(c => c.value === 'AQA')); i++) { await pg.evaluate(() => history.back()); await pg.waitForTimeout(500); await rows(); } await pg.waitForTimeout(3000); /* back to Answer, before AQA */
  /* (30 Dec: with only the boards' own papers on the site, maker and board are one split, so the board is no step under Any maker: the slice
     tap is Edexcel as the maker, the same slices come) */
  await pg.waitForTimeout(3000); await pg.waitForFunction(() => NEXT_WARM_IDLE_ === true, null, { timeout: 60000 }).catch(() => {});
  const s0 = await pg.evaluate(() => window.ASKED_N_ || 0); await tapTo('Edexcel', 'madeBy'); await pg.waitForTimeout(300);
  await pg.waitForFunction(() => !Object.values(LEARN.slices).some(s => s.coming), null, { timeout: 120000 }); await rows();
  const slice = (await pg.evaluate(() => window.ASKED_N_ || 0)) - s0;
  await pg.close(); SB.closeAll && SB.closeAll();
  seen.splice(files0);
  const files = [...new Set(served(seen).filter(f => /^data\/q\//.test(f)))];
  const by = files.map(f => [f, gz(f)]), sum = by.reduce((n, [, b]) => n + b, 0);
  return { asked, all, slice, kb: Math.round(sum / 1024 * 10) / 10, by: by.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([f, b]) => f + ' ' + Math.round(b / 1024) + ' KB') };
}
function faults(plant) {
  const r = require('../lib/pages-at-once.js').page(__filename, { plant: plant ? plant.p : '' }, [{ plant: '' }].concat(module.exports.breaks.map(b => ({ plant: b.p })))); /* every page at once */
  let o; try { o = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (!plant) console.log('learn-tap: Learn fetched ' + o.kb + ' KB (gzip) of the library: ' + (o.by.join(', ') || 'nothing') + '; the deep tap (AQA › GCSE) worked out ' + o.asked + ' answers, the slice tap (Edexcel) ' + o.slice);
  return (o.kb > BUDGET_KB ? ['the first tap on Learn fetched ' + o.kb + ' KB (gzip) of the library, over the ' + BUDGET_KB + ' KB budget: ' + o.by.join(', ')] : [])
    .concat(o.slice > SLICE_MAX ? ['the slice tap (Edexcel, the maker) worked out ' + o.slice + ' answers of records to facets, over the ' + SLICE_MAX + ' budget'] : [])
    .concat(o.all > ALL_MAX ? ['the visit worked out ' + o.all + ' answers of records to facets, over the ' + ALL_MAX + ' budget'] : [])
    .concat(o.asked > ASKED_MAX ? ['the deep tap (AQA › Any subject › GCSE) worked out ' + o.asked + ' answers of records to facets, over the ' + ASKED_MAX + ' budget'] : []);
}
module.exports = {
  fail: 'the first tap on Learn fetches more than its budget', pass: 'the first tap on Learn fetches under ' + BUDGET_KB + ' KB: its own file, not the library',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the library asked at Learn, as before', p: 'lib' }, { what: "the build's counts not read", p: 'counts' }, { what: "each slice's counts not read", p: 'slice' }],
  BUDGET_KB,
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('learn-tap: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0); if (!caught) console.error('learn-tap: a planted break was not caught');
  console.log('learn-tap: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
