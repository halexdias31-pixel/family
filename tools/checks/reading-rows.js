/* @family. — tools/checks/reading-rows.js READING PLANS BECOME ROWS, PROVEN ON A BOOK() FIRST (owner, 9 Dec: his special lists become
   ordinary tasks with details): backend/access-job-readingRows9Dec.gs run through migrate_ on an in-memory Ledger, the Docket as rows, with a
   made-up cell shaped like the owner's (three plans of hand-typed parts with `read` set, Genesis 1-2, Job 1 and Didache 1-9 read; one
   reading task with nine tracks over the three plans; a nested step carrying a track; a task of one plan) and another person's plain cell.
   Backup first; one row of kind reading per passage (plan, n, chapters, its name); the reading task one task per plan with the very ids the
   site gave its cards (so ticks keep), named for the plan, each selecting its plan's rows by ticks (`&ticked`, `&once` without `loop`);
   the step its own task; `tracks` and `plans` gone, every other item as it was; the other person untouched. Then, served as the Docket
   serves them (docketPools_): Genesis 3, Job 2 and Didache 10 on 7 Dec and still on 20 Dec with nothing ticked; one tick on the Bible card,
   Genesis 4. A re-run is "nothing to do"; the proof holds. Planted: a plan's read lost, and the place moving with time. because: should.safe */
'use strict';
const TR = require('../lib/made-up.js').READING_TRACKS, TITLE = require('../lib/made-up.js').READING_TITLE;
const PLANS = () => [
  { id: 'bible-year', name: 'Bible', read: 2, parts: [['texts/bible/web/01-genesis', 1, 50], ['texts/bible/web/02-exodus', 1, 40]] },
  { id: 'wisdom', name: 'Wisdom', read: 1, loop: true, parts: [['texts/bible/web/18-job', 1, 42]] },
  { id: 'fathers', name: 'Fathers', read: 9, parts: [['texts/fathers-en/didache', 1, 16]] }];
const START = () => [{ id: 'R1', title: TITLE, every: 1, minutes: 5, place: 'home', tracks: TR }, { title: 'Walk', every: 1 },
  { id: 'P1', title: 'Prayers', every: 1, steps: ['Opening', 'Reading'], tracks: ['2@06:00=fathers'] }, { id: 'B1', title: 'Psalm', every: 1, tracks: ['1@06:00=wisdom', '1@20:00=wisdom'] }];
const SEL = (id, read, once) => 'reading?plan=' + id + '&by=n&from=' + read + '&ticked' + (once ? '&once' : '');
const WANT = () => [
  { id: 'R1-bible-year', title: 'Bible', every: 1, minutes: 5, place: 'home', select: SEL('bible-year', 2, true) },
  { id: 'R1-wisdom', title: 'Wisdom', every: 1, minutes: 5, place: 'home', select: SEL('wisdom', 1, false) },
  { id: 'R1-fathers', title: 'Fathers', every: 1, minutes: 5, place: 'home', select: SEL('fathers', 9, true) },
  { title: 'Walk', every: 1 }, { id: 'P1-s1', title: 'Opening', every: 1 }, { id: 'P1-s2', title: 'Reading', every: 1, select: SEL('fathers', 9, true) },
  { id: 'B1', title: 'Psalm', every: 1, select: SEL('wisdom', 1, false) }];
function faults(plant) {
  const out = [], L = require('../lib/docket-rows.js'), x = L.book({ v: 1, plans: PLANS(), lists: [{ name: 'Docket', items: START() }] }), $ = x.$;
  const other = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Walk' }] }] };
  x.bk.tabs.things.v.push(x.person('B', 'POTHER', other).slice());
  $('isOwner_ = r => String(r && r.person_id) === "POWN";');
  { const f = L.on($); if (f) return [f]; }
  if (plant && plant.code) $(plant.code);
  const cellOf = pid => { const r = $('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '") || {});'); try { return JSON.parse(JSON.parse(r).todo || 'null'); } catch (e) { return null; } };
  const before = cellOf('POTHER');
  const run = () => $('return migrate_(Object.assign({ id: "reading-rows-9dec", backup: "backup_reading_rows_9dec" }, readingRowsJob_()));');
  const said = run();
  if (/threw/.test(String(said))) return ['the job stopped: ' + said];
  const g = cellOf('POWN') || {}, items = ((g.lists || [{}])[0].items) || [];
  const norm = a => JSON.stringify(a.map(y => Object.keys(y).sort().reduce((o, k) => (o[k] = y[k], o), {})));
  if (!plant && norm(items) !== norm(WANT())) out.push('the tasks after the job: ' + norm(items).slice(0, 400));
  if ('plans' in g) out.push('`plans` kept');
  if (JSON.stringify(cellOf('POTHER')) !== JSON.stringify(before)) out.push('another person\'s cell changed');
  const rows = JSON.parse($('clearCache(); return JSON.stringify(storeThings_(["reading"]).rows.filter(r => S(r.kind) === "reading").map(r => [S(r.words), JSON.parse(S(r.fields))]));') || '[]');
  if (rows.length !== 90 + 42 + 16) out.push(rows.length + ' reading rows, not one per chapter (148)');
  const g3 = rows.find(r => r[1].plan === 'bible-year' && r[1].n === '3');
  if (!g3 || g3[0] !== 'Genesis 3' || g3[1].chapters !== 'texts/bible/web/01-genesis:3') out.push('the third Bible row: ' + JSON.stringify(g3));
  if (!x.bk.tabs.backup_reading_rows_9dec || x.bk.tabs.backup_reading_rows_9dec.v.length < 2) out.push('no backup written');
  /* THE PLACE, as the Docket serves it: each card's chapter at a time, with its ticks */
  const at = (now, ticks) => JSON.parse($('clearCache(); const I = ' + JSON.stringify(items) + '; docketPoolsSet_(I); return JSON.stringify(I.filter(y => y.id && y.id.indexOf("R1-") === 0).map(y => (tickReading_(y, ' + JSON.stringify(now) + (ticks ? ', { ticks: ' + JSON.stringify(ticks) + ' }' : '') + ') || { at: [] }).at.map(c => c.join(":")).join(",")));') || '[]');
  const W = ['texts/bible/web/01-genesis:3', 'texts/bible/web/18-job:2', 'texts/fathers-en/didache:10'];
  [['2026-12-07 09:00', null, W], ['2026-12-20 21:00', null, W], ['2026-12-08 09:00', { 'R1-bible-year': 1 }, ['texts/bible/web/01-genesis:4'].concat(W.slice(1))]].forEach(([now, t, w]) => {
    const got = at(now, t); if (JSON.stringify(got) !== JSON.stringify(w)) out.push('at ' + now + (t ? ' with Bible ticked once' : ', nothing ticked') + ': ' + JSON.stringify(got) + ', not ' + JSON.stringify(w)); });
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  const proof = $('return proofReadingRows_();');
  if (proof !== '') out.push('the proof does not hold after the job: ' + proof);
  if ($('return readingRowsProofPure_([{ v: 1, plans: [], lists: [] }], []);') === '') out.push('the pure proof passes a cell still holding `plans`');
  return out;
}
module.exports = { fail: 'the reading plans did not become rows with ordinary tasks selecting them by ticks', pass: 'plans as rows of kind reading on a book(), one task per plan with the same ids, Genesis 3, Job 2 and Didache 10 until ticked, backup first, re-run nothing to do',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'a plan\'s read lost', code: 'const __r = readingSelect_; readingSelect_ = (id, p) => __r(id, Object.assign({}, p, { read: 0 }));' },
    { what: 'the place moving with time', code: 'const __t = tickSelect_; tickSelect_ = (it, now, ctx) => __t(Object.assign({}, it, { select: String(it.select).replace("&ticked", "") }), now, ctx);' }] };
if (require.main === module) { const f = faults(); f.forEach(y => console.error('reading-rows: ' + y)); console.log('reading-rows: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
