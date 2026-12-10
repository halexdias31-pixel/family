/* @family. — tools/checks/reading-ticks.js A READING ADVANCES ONLY WHEN TICKED (owner, 7 Dec): on a made-up owner's Docket
   (jsdom, tools/lib/site-browser.js) shaped like his: one reading task with nine tracks over three plans (Bible, Wisdom, Fathers, each in all
   three parts of the day) and plans of hand-typed parts with `read` set as he left them (Genesis 1-2, Job 1, Didache 1-9 read) and an old
   `from`, made rows by the job reading-rows-9dec's own pure function (backend/access-job-readingRows9Dec.gs readingRowsPure_) and served as
   the Docket serves them (`selects`). Each plan is ONE card, named for it, its passage in full (the selected row's chapters), never "· N" and
   never empty: Genesis 3, Job 2 and Didache 10 today and still tomorrow when nothing was ticked (the old `from` read by no one); with Bible
   ticked once before, Genesis 4 and the others unmoved. Planted: the selection not read, and the place read from time. because: persons+word:time */
'use strict';
const { spawnSync } = require('child_process');
const TR = require('../lib/made-up.js').READING_TRACKS;
const CELL = { v: 1, plans: [
  { id: 'bible-year', name: 'Bible', from: '2026-12-01', read: 2, parts: [['texts/bible/web/01-genesis', 1, 50], ['texts/bible/web/02-exodus', 1, 40]] },
  { id: 'wisdom', name: 'Wisdom', from: '2026-12-01', read: 1, parts: [['texts/bible/web/18-job', 1, 42]] },
  { id: 'fathers', name: 'Fathers', from: '2026-12-01', read: 9, parts: [['texts/fathers-en/didache', 1, 16]] }],
  lists: [{ name: 'Docket', items: [{ id: 'R1', title: require('../lib/made-up.js').READING_TITLE, every: 1, minutes: 5, place: 'home', tracks: TR }, { id: 'W1', title: 'Walk', every: 1 }] }] };
const PLANTS = {
  each: t => t.replace('const R = x && x.select ? tickReading_(', 'const R = false && x && x.select ? tickReading_('),
  time: t => t.replace('return q.from + (t == null ?', 'return q.from + tickCount_(it, now) + (t == null ?'),
};
async function page(o) {
  const SB = require('../lib/site-browser.js');
  const R = JSON.parse(require('../lib/backend-vm.js').load({ at: true }).$('JSON.stringify(readingRowsPure_(' + JSON.stringify(CELL) + '))'));
  const answer = q => ((q.action === 'item' && q.item + ':' + q.door === 'docket:fetch') ? { success: true, todo: JSON.stringify(R.cell), selects: { reading: { rows: R.rows } } } : (q.action === 'item' && q.item + ':' + q.door === 'lesson:fetch') ? { success: true, lessons: [] } : require('../lib/patterns.js').TICK_WORDS.test(q.action || '') ? { success: true } : null);
  const pg = await SB.open({ as: 'admin', at: '#type=Task&whose=Made%20by%20me', answer, js: o.plant ? PLANTS[o.plant] : undefined, now: o.now, timeout: 60000 });
  await require('../lib/site-browser.js').settled(pg);
  if (o.tried) { await pg.evaluate(ks => { ks.forEach(k => { LEARN.tried[k] = { typed: 'Done', given: 'Done', ok: null, at: Date.now() - 864e5 }; }); paint(); }, o.tried); }
  await require('../lib/site-browser.js').settled(pg);
  const cards = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff article[data-k]')].map(e => ({ k: e.getAttribute('data-k'), text: e.textContent.replace(/\s+/g, ' ').trim() })).filter(c => /:R1/.test(c.k)));
  await pg.close(); SB.closeAll && SB.closeAll(); return cards;
}
function run(o) { const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify(o), encoding: 'utf8', timeout: 170000 });
  try { return JSON.parse(r.stdout); } catch (e) { return { error: String(r.stderr || r.stdout).slice(0, 300) }; } }
const TODAY = Date.UTC(2026, 11, 7, 9, 0), TOMORROW = Date.UTC(2026, 11, 8, 9, 0);
function look(cards, want, when) {
  if (cards.error) return [when + ': the page did not open: ' + cards.error];
  const out = [];
  if (cards.length !== 3) out.push(when + ': ' + cards.length + ' reading cards, not one per plan (3): ' + cards.map(c => c.text.slice(0, 40)).join(' | '));
  cards.forEach(c => { if (/·\s*\d+\b/.test(c.text.split(' ').slice(0, 12).join(' '))) out.push(when + ': a card numbered "· N": ' + c.text.slice(0, 60)); });
  Object.keys(want).forEach(name => { const c = cards.find(x => x.text.indexOf(name) === 0) || cards.find(x => x.text.indexOf(name) !== -1);
    if (!c) return out.push(when + ': no card named ' + name);
    if (c.text.indexOf(want[name][0]) === -1) out.push(when + ': ' + name + ' does not read ' + want[name][0] + ': ' + c.text.slice(0, 80));
    if (c.text.indexOf(want[name][1]) === -1) out.push(when + ': ' + name + ' does not show its passage in full (' + want[name][1] + ')'); });
  return out;
}
const W = { Bible: ['Genesis 3', 'serpent'], Wisdom: ['Job 2', 'Satan'], Fathers: ['10', 'give ye thanks'] };
/* A PLANTED BREAK OPENS ONLY THE PAGE IT SHOWS ON: the selection not read today; the place read from time tomorrow, nothing ticked. */
function faults(plant) {
  if (plant === 'each') return look(run({ plant, now: TODAY }), W, 'today');
  if (plant === 'time') return look(run({ plant, now: TOMORROW }), W, 'tomorrow, nothing ticked');
  return look(run({ plant, now: TODAY }), W, 'today')
    .concat(look(run({ plant, now: TOMORROW }), W, 'tomorrow, nothing ticked'))
    .concat(look(run({ plant, now: TOMORROW, tried: ['habit:docket:R1-bible-year@2026-12-07/1'] }), Object.assign({}, W, { Bible: ['Genesis 4', 'Cain'] }), 'tomorrow, Bible ticked once'));
}
module.exports = { fail: 'a reading does not advance by ticks alone, or is not one full card per plan', pass: 'one full card per plan, no "· N"; unticked, the same chapter tomorrow; one tick, the next',
  run: (t, tr, p) => faults(p && p.plant), breaks: [{ what: 'the selection not read', plant: 'each' }, { what: 'the place read from time', plant: 'time' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('reading-ticks: ' + x)); console.log('reading-ticks: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
