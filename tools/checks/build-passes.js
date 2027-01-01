/* @family. — tools/checks/build-passes.js THE FIRST BUILD WALKS THE RECORDS ONCE (coordinator, 1 Jan: the first paint of a deep address,
   ~0.85 s on WebKit, detailAnswers_/detailOwn_/stepCount_). Work is counted, never timed: on the site's own page (jsdom, a guest at
   Task › Any › Edexcel, whose slices come together: learn.js learnSlicesIn_), the look ahead off (its steps are other lists, shell.js
   nextWarm_), each row's record is made once (shell.js recOf_), each record's part of the counts once a count (stepRecOf_; new data counts afresh), and each list asks each
   detail once (detailAnswersOf_): a second pass over the same rows is a fault. Planted: records made again at each build, a list's answers
   asked again at each paint. because: should.now */
'use strict';
const AT = '#type=Task&category=%E2%88%97&madeBy=Edexcel';
const COUNT = t => t.replace('NEXT_WARM_NOT_ = false;\n', 'NEXT_WARM_NOT_ = true;\n')
  .replace("const a = ((TASK_KINDS.activity || {})[k] || {}).is ?", "{ const P = window.PASS_; if (r && typeof r === 'object') { P.made++; if (P.rows.has(r)) P.again++; else P.rows.add(r); } } const a = ((TASK_KINDS.activity || {})[k] || {}).is ?")
  .replace('function stepRecOf_(x, L, F) {', "function stepRecOf_(x, L, F) { { const P = window.PASS_; P.counted++; if (P.recs.has(x)) P.recounted++; else P.recs.add(x); }")
  .replace('ANS_ASKED_ += tasks.length;', "ANS_ASKED_ += tasks.length; { const P = window.PASS_, s = P.lists.get(tasks) || new Set(); if (s.has(f)) P.reasked += tasks.length; s.add(f); P.lists.set(tasks, s); P.asked += tasks.length; }")
  .replace('DETAIL_C_ = { data: DATA, L, tried, fs: FS, fsig,', 'window.PASS_.recs = new WeakSet(); DETAIL_C_ = { data: DATA, L, tried, fs: FS, fsig,') /* new data or rules count afresh, by design: a record counted twice in one count is the fault */
  .replace('const LEARN = {', 'window.PASS_ = { made: 0, again: 0, rows: new WeakSet(), counted: 0, recounted: 0, recs: new WeakSet(), asked: 0, reasked: 0, lists: new WeakMap() }; const LEARN = {');
const PLANTS = {
  remade: t => t.replace("if (o && o.v === v && o.w === w) return o.x;", ''),
  reasked: t => t.replace('const had = c.m.get(f); if (had) return had;', 'c.m.delete(f);'),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => typeof LEARN === 'object' && !!LEARN.index && !Object.values(LEARN.slices).some(x => x && x.coming), timeout: 90000,
    js: t => (plant ? PLANTS[plant](COUNT(t)) : COUNT(t)) });
  try { await SB.settle ? SB.settle(pg) : null; await new Promise(r => setTimeout(r, 3000));
    return await pg.evaluate(() => { paint(); paint(); const P = window.PASS_; return { made: P.made, again: P.again, counted: P.counted, recounted: P.recounted, asked: P.asked, reasked: P.reasked, rows: learnRows_().length }; });
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0);
  const all = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }].concat(Object.keys(PLANTS).map(p => ({ plant: p }))));
  const g = all[plant ? 1 + Object.keys(PLANTS).indexOf(plant) : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.rows || !g.made) return ['no library record was made (' + JSON.stringify(g) + ')'];
  const bad = [];
  if (g.again) bad.push(g.again + ' of ' + g.made + ' records made again for a row already made (shell.js recOf_)');
  if (g.recounted) bad.push(g.recounted + ' records counted again (shell.js stepRecOf_)');
  if (g.reasked) bad.push(g.reasked + ' answers asked again of a list already asked that detail (shell.js detailAnswersOf_), of ' + g.asked);
  return bad; }
module.exports = { run, fail: 'the first build walks the records more than once', pass: 'the first build makes, counts and asks each record once', breaks: [{ what: 'records made again at each build', p: 'remade' }, { what: 'a list asked again at each paint', p: 'reasked' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
