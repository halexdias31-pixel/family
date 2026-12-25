/* @family. — tools/checks/finder-info.js NO 'INFO OR QUESTIONS' STEP (owner, 24 Dec, owner.json Finder "Learning web in the Finder", replacing
   the one Info cards choice of 13 and 21 Dec): an idea's info card and its questions are all items under that idea, the info card first. On the
   guest's page, under Task and the subject with the most info cards, the activity step offers no info-card choice of its own: its info cards
   are under the questions' choice. Derived, never typed: the check reads what the Finder offers. Planted: the info card its own choice again
   (view.js categorySay_ without the join). because: should.true */
'use strict';
const AT = '#type=Task&_guest=1';
const PAGE_MS = 60000;
const PLANTS = { own: t => t.replace('function learnPathView_() {', 'function learnPathView_() { return null;').replace('say: q ? activityWord_(q) : g', 'say: g') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000, js: plant ? PLANTS[plant] : undefined });
  await SB.settled(pg); await pg.evaluate(() => learnLoad_()); await pg.waitForFunction(() => !!LEARN.index && STORE.flying === 0, null, { timeout: 60000 }); await pg.evaluate(() => paint()); await SB.settled(pg);
  /* the subject with the most info cards, then what the activity step offers under it */
  const got = await pg.evaluate(() => { const all = kept_(stuffTasksBuild_()), F = detailDef_('subject'), n = {};
    all.filter(isInfo_).forEach(x => detailOwn_(F, x).forEach(v => { n[v] = (n[v] || 0) + 1; }));
    const v = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; if (v) pathGo_({ t: 'add', detail: 'subject', value: v }); return { v: v || '', word: activityWord_(Object.keys(TASK_KINDS.activity).find(k => TASK_KINDS.activity[k].noun === TASK_KINDS.readNoun) || '') }; });
  await SB.settled(pg);
  const offered = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff [data-do="filter"]:not([data-any])')].map(b => b.textContent.trim()));
  SB.closeAll && SB.closeAll(); return { got, offered };
}
function faults(plant) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant && plant.kind || '' }), encoding: 'utf8', timeout: PAGE_MS });
  if (r.error && r.error.code === 'ETIMEDOUT') return ['the page did not finish in ' + PAGE_MS / 1000 + ' s'];
  let s; try { s = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  const out = [];
  if (!s.got.v) out.push('no subject holds an info card');
  else if (s.offered.indexOf(s.got.word) !== -1) out.push('under ' + s.got.v + ', the activity step offers ' + s.got.word + ' as its own choice (' + s.offered.join(', ') + ')');
  return out;
}
module.exports = { fail: 'an info-or-questions step is offered', pass: 'an info card is one of its idea\'s items: no info-or-questions step', run: (t, tr, p) => faults(p), breaks: [{ what: 'the info card its own choice again', kind: 'own' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('finder-info: ' + x)); console.log('finder-info: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
