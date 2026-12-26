/* @family. — tools/checks/stage-stays.js A STATED KEY STAGE STAYS WHEN AN EXAM IS CHOSEN (sweep, 22 Dec: Info cards › any › KS4 offered A-Level,
   and choosing it turned a card's stated KS4 into KS5 alone, emptying the screen): on the guest's page, every record that states a key stage
   and holds an exam is kept by that stage and that exam chosen together, in either order (js/shell.js schoolOwn_). Planted: every stage
   narrowed to the chosen exam's, as before. because: should.true */
'use strict';
const PAGE_MS = 120000;
const PLANTS = { narrow: t => t.replace("return [...new Set(stated.concat(...from.map(e => (e.some(v => stated.indexOf(v) !== -1) ? e.filter(v => stated.indexOf(v) !== -1) : e))))]; };", "const st = [...new Set(stated.concat(...exams.map(examStages_)))]; return chosen.length ? st.filter(v => chosen.some(e => examStages_(e).indexOf(v) !== -1)) : st; };"),
  spans: t => t.replace("return [...new Set(stated.concat(...from.map(e => (e.some(v => stated.indexOf(v) !== -1) ? e.filter(v => stated.indexOf(v) !== -1) : e))))]; };", "return [...new Set(stated.concat(...from))]; };") };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', ready: () => window.PAYLOAD_IN === true && typeof learnLoad_ === 'function' && !!document.querySelector('#s-stuff'), timeout: 90000, js: plant ? PLANTS[plant] : undefined });
  try { return await (await pg.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)); learnLoad_(); while (!LEARN.index) await wait(100);
    const all = screenAll_(), K = detailDef_('keyStage'), E = detailDef_('exam'), bad = []; let asked = 0;
    const wider = x => { const st = schoolWords_(x).filter(v => schoolSense_(v) === 'stage'); return detailOwnNow_(E, x).some(e => { const es = examStages_(e); return es.some(v => st.indexOf(v) !== -1) && es.some(v => st.indexOf(v) === -1); }) ? 0 : 1; }; /* those whose exam spans a stage they state and one they do not, first (STA KS2 English, SATs) */
    const holds = all.filter(x => schoolWords_(x).some(v => schoolSense_(v) === 'stage') && detailOwnNow_(E, x).length).sort((a, b) => wider(a) - wider(b)).slice(0, 400);
    holds.forEach(x => { const stated = schoolWords_(x).filter(v => schoolSense_(v) === 'stage'); detailOwnNow_(E, x).forEach(e => stated.forEach(s => { asked++;
      STUFF.filters = [{ detail: 'keyStage', value: s }, { detail: 'exam', value: e }]; DETAIL_PAINT_++;
      if (kept_([x]).length !== 1) bad.push((x.title || x.name || x.id || '') + ': ' + s + ' + ' + e); })); });
    /* AND NO OTHER: a record stating a stage its exam spans is never answered under the exam's other stages (STA KS2 English, SATs spanning KS1, under KS1); an exam none of whose stages it states keeps them all (a practical for SATs, KS3 and GCSE) */
    STUFF.filters = STUFF.base.slice(); DETAIL_PAINT_++;
    holds.forEach(x => { const stated = schoolWords_(x).filter(v => schoolSense_(v) === 'stage'), got = detailOwnNow_(K, x), ok = new Set(stated); detailOwnNow_(E, x).forEach(e => { const es = examStages_(e); if (!es.some(v => stated.indexOf(v) !== -1)) es.forEach(v => ok.add(v)); }); if (got.some(v => !ok.has(v))) bad.push((x.title || x.name || x.id || '') + ': answers ' + got.join('/') + ', states ' + stated.join('/')); });
    STUFF.filters = STUFF.base.slice(); DETAIL_PAINT_++; return { asked, bad }; })); } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant && plant.kind || '' }), encoding: 'utf8', timeout: PAGE_MS });
  if (r.error && r.error.code === 'ETIMEDOUT') return ['the page did not finish in ' + PAGE_MS / 1000 + ' s'];
  let s; try { s = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (!s.asked) return ['no record states a key stage and holds an exam (the check proves nothing)'];
  return s.bad.slice(0, 6).map(b => 'a stated key stage left once its exam is chosen, or another answered: ' + b);
}
module.exports = { fail: 'a stated key stage is dropped when an exam is chosen', pass: 'a stated key stage stays when an exam is chosen', run: (t, tr, p) => faults(p), breaks: [{ what: 'every stage narrowed to the chosen exam\'s', kind: 'narrow' }, { what: 'a stated stage joined by every stage its exam spans', kind: 'spans' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('stage-stays: ' + x)); console.log('stage-stays: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
