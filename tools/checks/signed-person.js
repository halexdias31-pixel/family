/* @family. — tools/checks/signed-person.js SIGNED IN ON PERSON, THE SCREEN IS LIVE (owner, 11 Dec: on his iPhone, "handle PIN" on Person ›
   Sign in, then only the step row stayed, nothing under it, and no tap did anything). On a made-up page (tools/lib/site-browser.js, jsdom) the
   owner-shaped account (every tutor and place of the fixture, 4,000 answers, the owner flag) signs in on Person with the payload in its reply,
   as backend dopost.gs signInWithPayload_ sends it; then:
     - something is drawn under the row (a card), and the screen is no longer busy;
     - a step's tap changes the screen.
   And the same with a throw inside load() (which once left the sign-in busy for ever) and inside the draw (once a dead screen): each still
   leaves a live screen. Its breaks take the guards away (sign.js, shell.js paint; the draw then throwing every time), and the screen must then be caught dead. The page runs in a child process (the runner is synchronous). because: should.now+persons */
'use strict';
const { spawnSync } = require('child_process');
const PIN = '1357';
/* A LESSON AT A PLACE (owner, 11 Dec: his lessons carry a place, a person row; reading it asked the list being built, which counted the
   lesson again, for ever: "Maximum call stack size exceeded"). Its break takes away the build's guard (shell.js STUFF_BUILDING_). */
const LESSON = () => { const at = '2027-06-01T18:00';
  return { success: true, todo: { v: 1, lists: [{ name: 'Docket', items: [] }] }, shared: [{ id: 'L-1', sharedId: 'L-1', when: [at], length: 60, end: at.slice(0, 10), people: ['P002', 'P-E1'], place: 'V001', subject: 'Maths', title: 'Maths', made_by: 'P001' }] }; }; /* a lesson is a shared task at a place (owner, 13 Dec) */
async function scene(plant) {
  const SB = require('../lib/site-browser.js'), pay = JSON.parse(SB.PAYLOAD());
  const mine = {}; for (let i = 0; i < 4000; i++) mine['q' + i] = ['right', 1793527200000, 'a'];
  pay.submissions = Object.assign({}, pay.submissions, { for: SB.USERS.admin.personId, mine }); pay.familyFor = SB.USERS.admin.personId;
  const reply = Object.assign({ success: true, site: true, payload: pay }, SB.USERS.admin);
  const js = t => { t = t.replace(require('./sign-states.js').LOAD_WAIT_RE, 'loadWaitMs: 600000');
    const bare = /-bare$/.test(plant || ''); plant = String(plant || '').replace(/-bare$/, '');
    if (bare) t = t.replace('Promise.resolve().then(load)', 'Promise.resolve(load())').replace('catch (e) { paintFailed_(e); } finally', 'catch (e) { throw e; } finally');
    if (plant === 'reentry') t = t.replace('if (STUFF_BUILDING_) return STUFF_BUILDING_;', '').replace('had = STUFF_BUILT_.get(k); if (had) { DETAIL_N_ = had.n; return had.out; }', 'had = null;').replace('if (o && o.v === v) return o.x;', '').replace('out.forEach(x => { if (!C.recs.has(x)) {', 'out.forEach(x => { if (true) {'); /* the guard, and what is kept once a version, which hides a build inside a build */
    if (plant === 'load') t = t.replace("if (USER && LOADS.flushed !== who) {", "if (USER) throw new Error('planted'); if (USER && LOADS.flushed !== who) {");
    if (plant === 'paint') t = t.replace("const html = screen_(path, row, parts.concat(", (bare ? 'if (USER && window.PAYLOAD_IN) throw new Error("planted");' : "if (USER && window.PAYLOAD_IN && !window.__thrown) { window.__thrown = 1; throw new Error('planted'); }") + " const html = screen_(path, row, parts.concat(");
    return t; };
  const pg = await SB.open({ as: 'none', js, timeout: 60000, ready: () => !!document.querySelector('#s-stuff [data-do="filter"]'),
    answer: q => (q.action === 'verifyLogin' ? (q.pin === PIN ? reply : { success: false, error: 'wrong' }) : (q.action === 'item' && q.item + ':' + q.door === 'docket:fetch') ? LESSON() : q.action ? { success: true } : null) });
  await SB.signInItem(pg, SB.USERS.admin.handle, PIN);
  await pg.waitForFunction(() => !!USER && !!window.PAYLOAD_IN && !document.getElementById('s-stuff').hasAttribute('aria-busy'), null, { timeout: 60000 }).catch(() => {});
  const look = () => pg.evaluate(() => { const s = document.getElementById('s-stuff');
    return { user: !!USER, busy: s.hasAttribute('aria-busy'), was: s.hasAttribute('data-was'), cards: s.querySelectorAll('.card, [class*="card"], p.chips:not(:first-child) [data-do="filter"]').length /* a card, or the step's choices (no card before the leaf, owner 13 Dec) */,
      steps: [...s.querySelectorAll('[data-do="filter"], [data-do="reload"]')].length, html: s.innerHTML.length, text: s.textContent.replace(/\s+/g, ' ').slice(0, 200) }; });
  const a = await look();
  const before = await pg.evaluate(() => document.getElementById('s-stuff').innerHTML + location.hash);
  await pg.evaluate(() => { const b = [...document.querySelectorAll('#s-stuff [data-do="filter"], #s-stuff [data-do="unfilter"]')].pop(); if (b) b.click(); });
  await pg.evaluate(() => new Promise(r => setTimeout(r, 300)));
  const after = await pg.evaluate(() => document.getElementById('s-stuff').innerHTML + location.hash);
  await pg.close();
  return Object.assign(a, { changed: before !== after });
}
const faults = r => { const out = [].concat(require('./sign-states.js').swapMissing_(require('./sign-states.js').LOAD_WAIT_RE)); if (out.length) return out;
  if (!r || r.error) return ['signed-person: the page did not run (' + ((r && r.error) || 'no answer') + ')'];
  if (!r.user) out.push('signed in on Person: nobody was signed in (' + r.text + ')');
  if (r.busy || r.was) out.push('signed in on Person: the screen stayed busy, nothing under its row (' + r.text + ')');
  if (!r.cards) out.push('signed in on Person: nothing drawn under the row, no card and no choice (' + r.text + ')');
  { const lf = require('../../data/settings/words.json').words['load-failed'].split('{why}')[0].trim(); if (lf && String(r.text || '').indexOf(lf) !== -1 && String(r.text || '').indexOf(lf + ' planted') === -1) out.push('signed in on Person: the screen could not load (' + r.text + ')'); } /* the failure's own words (words.json load-failed); a guarded planted throw ('planted') is the load break's own, drawn as it should be */
  if (!r.steps || !r.changed) out.push('signed in on Person: a tap did not change the screen (' + r.text + ')');
  return out; };
if (require.main === module && process.argv[2] === '--scene') {
  scene(process.argv[3] || null).then(r => { process.stdout.write(JSON.stringify(r)); }, e => { process.stdout.write(JSON.stringify({ error: String(e && e.stack || e).slice(0, 300) })); })
    .then(() => require('../lib/site-browser.js').closeAll()).then(() => process.exit(0));
} else module.exports = {
  fail: 'signed in on Person, the screen stayed busy or dead',
  pass: 'signed in on Person (owner-shaped), something is drawn and a step tap changes the screen',
  breaks: [{ what: 'the list rebuilt inside its own build (a lesson at a place)', plant: 'reentry' }, { what: 'load() throws as the sign-in lands, unguarded', plant: 'load-bare' }, { what: 'the draw throws once the payload is in, unguarded', plant: 'paint-bare' }],
  run(read, tracked, plant) {
    const one = (k, say) => { const p = spawnSync(process.execPath, [__filename, '--scene', k], { encoding: 'utf8', timeout: 120000, maxBuffer: 1 << 24 });
      let r = null; try { r = JSON.parse(p.stdout); } catch (e) { r = { error: (p.stderr || p.stdout || 'no output').slice(-300) }; }
      return faults(r).map(f => f + say); };
    if (plant) return one(plant.plant, ' (' + plant.what + ')');
    return [].concat(one('', ''), one('load', ' (load() threw)'), one('paint', ' (the draw threw)'));
  },
};
