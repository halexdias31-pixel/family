/* @family. — tools/checks/kept-child.js A CHILD'S PHONE REMEMBERS THEIR DOCKET (owner, 9 Dec: "just like the owner's"; one caching path for every
   signed-in person, js/store.js dataKeep_). On a made-up child's page (tools/lib/site-browser.js, jsdom), the backend slow as live's cold one
   (every answer SLOW_MS late):
   1. the child's payload is kept (familyData), whole, as anyone's (owner, 9 Dec);
   2. the next open draws her Docket's task from it at once, well before the backend answers (both open times said, in ms);
   3. signing out clears it.
   Planted: no clear on sign-out. because: persons+should.now+should.private */
'use strict';
const SLOW_MS = 6000, TASK = 'Pack the kit bag';
const PLANTS = {
  noclear: t => t.replace("localStorage.removeItem('familyLast'); localStorage.removeItem('familyData');", "localStorage.removeItem('familyLast');"),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js'), user = SB.USERS.child;
  /* the child's payload as live sends it (its asks with it, doget.gs getAsks_) */
  const body = JSON.parse(SB.shaped(SB.PAYLOAD(), user));
  body.asks = { 'docket:fetch': { success: true, todo: { v: 1, lists: [{ name: 'Docket', items: [{ title: TASK }] }] } },
    'lesson:fetch': { success: true, lessons: [] }, 'video:fetch': { success: true, videos: [] } };
  const answer = q => (!q.action ? body : null), delay = () => SLOW_MS;
  const shown = async pg => { const T = Date.now() + 30000;
    while (Date.now() < T) {
      const r = await pg.evaluate(t => { const s = document.getElementById('s-stuff'); if (!s) return false;
        if ([...s.querySelectorAll('.card .ans-box[data-task]')].some(b => (b.closest('.card').textContent || '').indexOf(t) !== -1)) return true;
        /* her Docket is Task › Made by me (owner, 9 Dec: one's own list is reached by the Whose step) */
        /* reached by its address, as a link would (11 Dec: the one generality rule orders the steps; Whose is not pinned first) */
        const h = 'type=' + encodeURIComponent(kindSay_({ kind: 'task' })) + '&whose=' + encodeURIComponent(text_('made-mine'));
        if (decodeURIComponent(location.hash.slice(1)) !== decodeURIComponent(h)) { location.hash = h; addrRead_(); paint(); } return false; }, TASK).catch(() => false);
      if (r) return true; await pg.waitForTimeout(50); }
    return false; };
  const P = PLANTS[plant];
  let t0 = Date.now();
  const a = await SB.open({ as: 'child', js: P, answer, delay, ready: false, settle: 0 });
  const coldOk = await shown(a), cold = Date.now() - t0;
  await a.waitForFunction(() => window.PAYLOAD_IN === true, null, { timeout: 30000 }).catch(() => {});
  await a.waitForTimeout(300);
  const kept = await a.evaluate(() => localStorage.getItem('familyData'));
  await a.close();
  t0 = Date.now();
  const b = await SB.open({ as: 'child', js: P, answer, delay, seed: kept ? { familyData: kept } : {}, ready: false, settle: 0 });
  const warmOk = await shown(b), warm = Date.now() - t0;
  await b.evaluate(() => pathGo_({ t: 'signout' })); await b.waitForTimeout(300);
  const after = await b.evaluate(() => localStorage.getItem('familyData'));
  const errors = b.errors.slice(); await b.close(); SB.closeAll && SB.closeAll();
  return { kept, coldOk, cold, warmOk, warm, after, errors };
}
const PAGE_PLANTS = ['', 'noclear'];
function faults(read, plant) {
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  if (process.env.KEPT_CHILD_SHOW) console.log('kept-child ' + (plant || 'plain') + ': cold open ' + g.cold + ' ms, kept open ' + g.warm + ' ms (backend ' + SLOW_MS + ' ms late)');
  let c = null; try { c = JSON.parse(g.kept || 'null'); } catch (e) { c = null; }
  if (!c || !c.d) out.push('a child\'s payload was not kept for the next open');
  if (!g.coldOk) out.push('the Docket task was never drawn on the first open');
  if (!g.warmOk || g.warm >= SLOW_MS) out.push('with the payload kept, the child\'s Docket waited for the backend: ' + g.warm + ' ms');
  if (g.after) out.push('signing out left the child\'s stored copy on the phone');
  out.push(...g.errors.map(e => 'page error: ' + e));
  return out;
}
module.exports = {
  fail: 'a child\'s phone does not remember their Docket the one way, cleared on sign-out',
  pass: 'a child\'s payload is kept, her Docket draws from it before the backend answers, and sign-out clears it',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'no clear on sign-out', p: 'noclear' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('kept-child: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('kept-child: a planted break was not caught');
  console.log('kept-child: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
