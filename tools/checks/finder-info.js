/* @family. — tools/checks/finder-info.js INFO CARDS ASK SUBJECT, THEN LEVEL (owner, 14 Dec, option a; owner.json "The Finder is derived": of
   details that cover the same cards the one with fewer groups first): on the guest's page, Task › Info cards asks Subject first, and under a
   subject the next step is a level (a schema detail with a school sense: key stage, qualification, exam). Derived, never typed: the check
   reads what the Finder offers. Planted: the subject step taken away (the build's path files off, so the page works it out). because: should.true */
'use strict';
const AT = '#type=Task&category=Info%20cards&_guest=1';
const PAGE_MS = 60000;
const PLANTS = { subject: t => t.replace('function learnPathView_() {', 'function learnPathView_() { return null;').replace('const F = (TASK_KINDS.steps || []).filter(f => f.active !== false);', "const F = (TASK_KINDS.steps || []).filter(f => f.active !== false && f.detail !== 'subject');") };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000, js: plant ? PLANTS[plant] : undefined });
  await SB.settled(pg); await pg.evaluate(() => learnLoad_()); await pg.waitForFunction(() => !!LEARN.index && STORE.flying === 0, null, { timeout: 60000 }); await pg.evaluate(() => paint()); await SB.settled(pg);
  const step = () => pg.evaluate(() => { const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]:not([data-any])')]; return { f: b.length ? b[0].dataset.f : '', v: b.length ? b[0].dataset.v : '', school: !!(b.length && detailDef_(b[0].dataset.f).school) }; });
  const first = await step();
  /* the subject with the most info cards (one with a single card asks nothing more) */
  if (first.f) { first.v = await pg.evaluate(f => { const F = detailDef_(f), n = {}; kept_(stuffTasksBuild_()).forEach(x => detailOwn_(F, x).forEach(v => { n[v] = (n[v] || 0) + 1; }));
      const v = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; pathGo_({ t: 'add', detail: f, value: v }); return v; }, first.f); await SB.settled(pg); }
  const second = await step();
  SB.closeAll && SB.closeAll(); return { first, second };
}
function faults(plant) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant && plant.kind || '' }), encoding: 'utf8', timeout: PAGE_MS });
  if (r.error && r.error.code === 'ETIMEDOUT') return ['the page did not finish in ' + PAGE_MS / 1000 + ' s'];
  let s; try { s = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  const out = [];
  if (s.first.f !== 'subject') out.push('Info cards ask ' + (s.first.f || 'nothing') + ' first, not Subject');
  else if (!s.second.school) out.push('under ' + s.first.v + ', Info cards ask ' + (s.second.f || 'nothing') + ' next, not a level');
  return out;
}
module.exports = { fail: 'Info cards do not ask subject, then level', pass: 'Info cards ask Subject, then a level', run: (t, tr, p) => faults(p), breaks: [{ what: 'the subject step taken away', kind: 'subject' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('finder-info: ' + x)); console.log('finder-info: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
