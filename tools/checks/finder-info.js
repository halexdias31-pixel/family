/* @family. — tools/checks/finder-info.js THE TASK STEP IS WHAT YOU DO WITH IT (owner, 25 Dec, owner.json Model and tasks "Task kinds" and
   "Killing arbitrariness": Read, Answer, Use; replacing 24 Dec's info cards under Questions): on the guest's page, under Task, the category
   step offers only the action words the activities group to (js/view.js categorySay_: each activity's `does`/`group` to its end, said by its
   `plural`), never an info card, set text, insert or game choice of its own. Derived, never typed: the check reads what the Finder offers and
   the words from the activities' own ends. Planted: categorySay_ saying the activity itself again. because: should.true */
'use strict';
const AT = '#type=Task&_guest=1';
const PAGE_MS = 60000;
const PLANTS = { own: t => t.replace('function learnPathView_() {', 'function learnPathView_() { return null;').replace('say: g ? activityWord_(g) : activitySay_(x).say', 'say: activitySay_(x).say') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000, js: plant ? PLANTS[plant] : undefined });
  await SB.settled(pg); await pg.evaluate(() => learnLoad_()); await pg.waitForFunction(() => !!LEARN.index && STORE.flying === 0, null, { timeout: 60000 }); await pg.evaluate(() => paint()); await SB.settled(pg);
  /* the activities' own ends (a group with no `does` or `group` of its own), said by the one rule, and what the category step offers */
  const got = await pg.evaluate(() => { const A = TASK_KINDS.activity || {}, up = a => (A[a] || {}).does || (A[a] || {}).group, ends = new Set();
    Object.keys(A).forEach(a => { let g = a; for (let n = 0; up(g) && n < 9; n++) g = up(g); if ((A[g] || {}).plural) ends.add(activityWord_(g)); }); /* an end says what you do: its `plural` */ return { words: [...ends].sort() }; });
  const offered = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff [data-do="filter"][data-f="category"]:not([data-any])')].map(b => b.textContent.trim()));
  SB.closeAll && SB.closeAll(); return { got, offered };
}
function faults(plant) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant && plant.kind || '' }), encoding: 'utf8', timeout: PAGE_MS });
  if (r.error && r.error.code === 'ETIMEDOUT') return ['the page did not finish in ' + PAGE_MS / 1000 + ' s'];
  let s; try { s = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  const out = [];
  if (s.got.words.length < 2) out.push('the activities group to fewer than two ends: ' + s.got.words.join(', '));
  const other = s.offered.filter(w => s.got.words.indexOf(w) === -1);
  if (!s.offered.length) out.push('under Task, no category step is offered');
  if (other.length) out.push('under Task, the category step offers ' + other.join(', ') + ' beside what you do with a task (' + s.got.words.join(', ') + ')');
  return out;
}
module.exports = { fail: 'the Task step offers something other than what you do with a task', pass: 'the Task step offers only what you do with a task (Read, Answer, Use), derived from the activities', run: (t, tr, p) => faults(p), breaks: [{ what: 'an activity its own choice again', kind: 'own' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('finder-info: ' + x)); console.log('finder-info: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
