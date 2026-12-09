/* @family. — tools/checks/docket-pools.js THE ROTATING LINES NAME THEIR ROWS IN THE BROWSER (owner, 6 Dec: Food and Exercise showed only their
   titles on the site; their names carried quote marks). The pools are read as the backend reads them (backend/post-account.gs docketPools_,
   in tools/lib/backend-vm.js) from rows whose words are JSON-encoded, as the things tab stores them, and one Water row stored plain; that
   answer is the Docket read a made-up child's page gets (tools/lib/site-browser.js, jsdom), and her Docket must say a rotated food and
   exercise, never the bare titles, never a quote mark. The page runs in a child process (the runner is synchronous). because: should.now+owner */
'use strict';
const path = require('path'), { spawnSync } = require('child_process');
/* [name, group, fast]: on a fast day (kinds.json docket rotate.food rules `only`, Wednesday and Friday) only fast rows stand, so some are fast,
   as the owner's are; else the check failed every Wednesday and Friday with no food to name. */
const FOOD = [['Eggs', 'Protein', false], ['Rice', 'Carbs', true], ['Broccoli', 'Veg', true]], EX = [['Push-ups', 'Push'], ['Squats', 'Legs']];
const TODO = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Food', rotate: 'food', of: '*', every: 1, start: '2026-12-01T00:00' },
  { title: 'Exercise', rotate: 'exercise', of: '*', every: 1, start: '2026-12-01T00:00' }] }] };
/* THE POOLS AS THE BACKEND SENDS THEM. */
function pools(plant) {
  const V = require('../lib/backend-vm.js'), bk = V.book();
  const B = V.load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const thing = (id, kind, words, f) => [id, kind, words, '', '', '', JSON.stringify(f)];
  mk('things', [require('../lib/backend-vm.js').HEAD.things,
    ...FOOD.map(([n, g, fast], i) => thing('F' + i, 'food', JSON.stringify(n), { group: g, styles: 'any', place: 'home', fast })),
    thing('FW', 'food', 'Water', { group: 'Water', styles: 'any', place: 'home', fast: true }) /* water is fasting-safe: a group with no fast row is hidden on a fast day (tickSort_) */,
    ...EX.map(([n, g], i) => thing('E' + i, 'exercise', JSON.stringify(n), { group: g }))]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  if (plant && plant.words) $('docketWords_ = v => S(v);');
  return $('clearCache(); return JSON.stringify(docketPools_());');
}
/* THE CHILD PROCESS: her Docket, its text. */
async function page(p, plant) {
  const SB = require('../lib/site-browser.js');
  const answer = q => ((q.action === 'item' && q.item + ':' + q.door === 'docket:fetch') ? { success: true, todo: JSON.stringify(TODO), pools: p } : null);
  const js = plant && plant.client ? t => t.replace('d.pools && tickPoolsSet_(d.pools)', 'false') : undefined;
  /* THE PAGE'S CLOCK HELD ON A WEDNESDAY, a fast day (CI, 9 Dec: the check failed on the real Wednesdays and Fridays only): every run the same day. */
  const pg = await SB.open({ as: 'child', at: '#kindLabel=Docket', answer, js, timeout: 60000, now: Date.UTC(2026, 11, 9, 12, 0) });
  await require('../lib/site-browser.js').settled(pg);
  const t = await pg.evaluate(() => (document.getElementById('s-stuff') || {}).textContent || '');
  await pg.close(); SB.closeAll && SB.closeAll();
  return t;
}
function faults(plant) {
  const out = [], raw = pools(plant);
  let p; try { p = JSON.parse(raw); } catch (e) { return ['the pools did not read: ' + String(raw).slice(0, 200)]; }
  const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ p, plant }), encoding: 'utf8', timeout: 170000 });
  const t = String(r.stdout || '').replace(/\s+/g, ' ');
  if (r.status !== 0 || !t) return ['the page did not open: ' + String(r.stderr || '').slice(0, 300)];
  if (!FOOD.some(([n]) => t.indexOf(n) !== -1) || t.indexOf('Water') === -1) out.push('the Food line names no food: ' + t.slice(0, 300));
  if (!EX.some(([n]) => t.indexOf(n) !== -1)) out.push('the Exercise line names no exercise: ' + t.slice(0, 300));
  if (/["“”]/.test(t)) out.push('a name carries quote marks: ' + t.slice(0, 300));
  return out;
}
module.exports = {
  fail: 'a Docket rotating line does not name its rows in the browser',
  pass: 'the Food and Exercise lines name rotated rows on the page, no quote marks',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the site ignores the pools', client: true }, { what: 'the words are not decoded', words: true }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => { const { p, plant } = JSON.parse(s);
    page(p, plant).then(t => { process.stdout.write(t); process.exit(0); }, e => { console.error(e && e.stack || e); process.exit(1); }); });
} else if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('docket-pools: ' + x));
  console.log('docket-pools: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0);
}
