/* @family. — tools/checks/sign-states.js EVERY SIGN-IN STATE IS DRAWN, AND NONE RACES (owner, 6 Dec: "the spine must never bug out"): on
   made-up pages (tools/lib/site-browser.js, jsdom), Person › Sign in, "handle PIN" → token → payload → paint, each state checked on the screen:
     ok        "handle PIN" signs in and the home is drawn;
     wrong     a PIN not matched says so on the item, its pill stays, nobody is signed in;
     offline   no network says "No connection · tap to retry"; the tap sends it again, once, and signs in;
     error     the backend's own error on the payload is drawn with Try again only, never a sign-out, and the session is kept;
     cold      the payload comes after the load limit (a backend's first answer after a deploy): "no connection" is said on time, and the late
               answer is still drawn when it comes (the root of the walk's "not signed in" and the owner's failed first open);
     race      a saved session's slow payload, then a fresh sign-in as another person before it lands: the screen is the new person's only.
   The page runs in a child process (the runner is synchronous). because: should.now+persons */
'use strict';
/* js/store.js STORE_.loadWaitMs, replaced so a page here waits as long as it needs (tools/checks/signed-person.js too). */
const LOAD_WAIT_RE = /loadWaitMs: \d+/;
/* A SPEED-UP THAT SWAPS NOTHING FAILS (never a quiet slow pass): the pattern a check replaces must be in js/store.js (instant.js, signed-person.js too). */
const swapMissing_ = re => re.test(require('fs').readFileSync(require('path').join(__dirname, '../../js/store.js'), 'utf8')) ? [] : ['js/store.js has nothing matching ' + re + ': the check\'s speed-up would swap nothing'];
const { spawnSync } = require('child_process');
const KID = { success: true, name: 'Test Student', handle: 'testkid', personId: 'P-E1', token: 'tok' };
const PIN = '1357';
async function scenes(plant) {
  const SB = require('../lib/site-browser.js'), out = {}, wait = ms => new Promise(r => setTimeout(r, ms));
  /* THE LOAD LIMIT IS THE CHECK'S, never the site's 20 s: ten minutes for every scene (a slow machine never trips it), 200 ms for the cold one. */
  const js = (t, limit) => { t = t.replace(LOAD_WAIT_RE, 'loadWaitMs: ' + (limit || 600000));
    if (plant && plant.race) t = t.replace(/const got = window\.BOOT_GET && API_USE === API \? ([\s\S]*?\{ cache: 'no-store' \}\));/, (m, x) => 'const got = Promise.race([new Promise(r => setTimeout(() => r(null), LOAD_WAIT_MS)), window.BOOT_GET && API_USE === API ? ' + x + ']);');
    if (plant && plant.out) t = t.split("failTag_('reload', say_({ w: 'load-failed'").join("failTag_('signout', say_({ w: 'load-failed'");
    if (plant && plant.who) t = t.replace("if (tag < LOADS.applied || who !== (USER ? USER.personId || '' : '')) return;", 'if (false) return;');
    return t; };
  const state = pg => pg.evaluate(() => ({ limit: typeof LOAD_WAIT_MS === 'number' ? LOAD_WAIT_MS : 0, user: USER ? USER.personId : '', failed: window.LOAD_FAILED || '', applied: typeof LOADS === 'object' ? LOADS.applied : 0, said: JSON.stringify(SIGN.said || ''), store: JSON.stringify(STORE.said || ''),
    keys: document.querySelectorAll('#s-stuff [data-sign]').length, again: !!document.querySelector('#s-stuff [data-do="reload"]'), out: !!document.querySelector('#s-stuff [data-do="signout"]'), family: (DATA.familyFor || ''),
    text: ((document.getElementById('s-stuff') || {}).textContent || '').replace(/\s+/g, ' ').slice(0, 240) }));
  /* SIGNING IN IS THE PEOPLE › SIGN IN ITEM (owner, 9 Dec): "handle PIN" in its one pill; signed in, back to the home. */
  const signIn = (pg, who, pin) => SB.signInItem(pg, who, pin, { home: true });
  const verify = (n) => q => (q.action !== 'verifyLogin' ? null : q.pin === PIN ? Object.assign({}, KID) : { success: false, error: 'That PIN does not match.' });
  const open = o => SB.open(Object.assign({ as: 'none', ready: () => !!document.querySelector('#s-stuff [data-do="filter"]'), timeout: 60000, js }, o));
  const S = {
    ok: async () => { const pg = await open({ answer: verify() }); await signIn(pg, 'testkid', PIN); await pg.waitForFunction(() => !!USER && LOADS.applied > 0 && /\bTask\b/.test(document.getElementById('s-stuff').textContent), null, { timeout: 60000 }).catch(() => {}); out.ok = await state(pg); await pg.close(); },
    wrong: async () => { const pg = await open({ answer: verify() }); await SB.signInItem(pg, 'testkid', '2468'); await pg.waitForFunction(() => !!SIGN.said && !SIGN.busy, null, { timeout: 60000 }).catch(() => {}); out.wrong = await state(pg); await pg.close(); },
    offline: async () => { let down = true, sent = 0; const pg = await open({ answer: q => { if (q.action === 'verifyLogin') sent++; return verify()(q); }, fail: q => down && q.action === 'verifyLogin' });
      await SB.signInItem(pg, 'testkid', PIN); await pg.waitForFunction(() => SIGN.at === 'item' && !SIGN.busy && !!STORE.said && !!SAVE.again, /* the sign-in's own failure, not a slow file's */ null, { timeout: 60000 }).catch(() => {}); out.offline = await state(pg); down = false; sent = 0;
      await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-do]')].find(x => /retry/i.test(x.textContent)); if (b) { b.click(); b.click(); } }); await pg.waitForFunction(() => !!USER && LOADS.applied > 0, null, { timeout: 60000 }).catch(() => {}); await pg.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
      out.retried = Object.assign(await state(pg), { sent }); await pg.close(); },
    error: async () => { const pg = await SB.open({ as: 'child', js, ready: () => typeof DATA !== 'undefined', timeout: 60000, answer: q => (!q.action ? { success: false, error: 'The backend broke.' } : null) }); await pg.waitForFunction(() => !!window.LOAD_FAILED, null, { timeout: 60000 }).catch(() => {});
      out.error = await state(pg); await pg.close(); },
    cold: async () => { let release; const gate = new Promise(r => { release = r; });
      /* only here is the limit short, and the payload is held until the page has said it failed: the order is set, no timer races */
      const pg = await SB.open({ as: 'child', js: t => js(t, 200), ready: false, timeout: 60000, hold: q => (!q.action ? gate : null) });
      await pg.waitForFunction(() => typeof window.LOAD_FAILED === 'string' && !!window.LOAD_FAILED, null, { timeout: 60000 }).catch(() => {}); out.coldEarly = await state(pg);
      release(); await pg.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {}); /* the released answer and all it asked for are in */
      await pg.evaluate(() => new Promise(r => setTimeout(r, 0)));
      out.cold = await state(pg); await pg.close(); },
    race: async () => { const personOf = u => { try { return new URL(u).searchParams.get('person') || ''; } catch (e) { return ''; } };
      const OTHER = { success: true, name: 'Other Parent', handle: 'otherp', personId: 'P-E2', token: 'tok2' };
      let release; const gate = new Promise(r => { release = r; });
      /* the saved child's payload is held until the other person's is in, then let go: it lands last, as a slow answer would */
      const pg = await SB.open({ as: 'child', js, ready: false, timeout: 60000, payload: '{}',
        answer: (q, u) => (q.action === 'verifyLogin' ? OTHER : !q.action ? { success: true, familyFor: personOf(u), tutors: [] } : null),
        hold: (q, u) => (!q.action && personOf(u) === 'P-E1' ? gate : null) });
      await pg.waitForFunction(() => typeof LOADS === 'object' && LOADS.asked > 0 && typeof signOut_ === 'function', null, { timeout: 60000 }).catch(() => {});
      out.raceFirst = await pg.evaluate(() => LOADS.applied); await pg.evaluate(() => { signOut_(); });
      await pg.waitForFunction(() => !!document.querySelector('#s-stuff [data-do="filter"]'), null, { timeout: 60000 }).catch(() => {});
      await signIn(pg, 'otherp', PIN);
      await pg.waitForFunction(() => LOADS.whoIn === 'P-E2', null, { timeout: 60000 }).catch(() => {});
      const n = await pg.evaluate(() => LOADS.asked); release();
      await pg.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {}); await pg.evaluate(() => new Promise(r => setTimeout(r, 0)));
      out.race = Object.assign(await state(pg), { n }); await pg.close(); },
  };
  await Promise.all((plant && plant.only ? plant.only : Object.keys(S)).map(k => { const t = performance.now(); return S[k]().then(() => { if (process.env.SIGN_TIMES) console.error(k, performance.now() - t); }); }));
  return out; /* the one server is closed once every plant's scenes are done (a run that closed it early cut the others' files off) */
}
/* THE CLEAN RUN AND EVERY PLANTED BREAK, AT ONCE: one child process walks them side by side (each its own pages), and each run() reads its own. */
let ALL = null;
function faults(plant) {
  { const m = swapMissing_(LOAD_WAIT_RE); if (m.length) return m; }
  if (!ALL) { const plants = [null].concat(module.exports.breaks);
    const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plants }), encoding: 'utf8', timeout: 170000 });
    try { ALL = JSON.parse(r.stdout); } catch (e) { return ['the pages did not open: ' + String(r.stderr || r.stdout).slice(0, 400)]; } }
  const g = ALL[plant ? 1 + module.exports.breaks.findIndex(b => b.what === plant.what) : 0];
  const out = [], has = k => k in g, bad = (k, why) => out.push(k + ': ' + why + ' ' + JSON.stringify(g[k]));
  if (has('ok') && g.ok.limit !== 600000) bad('ok', 'the check did not set the load limit (the site\'s own was used)');
  if (has('ok') && (g.ok.user !== 'P-E1' || g.ok.failed || !/\bTask\b/.test(g.ok.text))) bad('ok', '"handle PIN" on Person › Sign in did not sign in and draw the home');
  if (has('wrong') && (g.wrong.user || !/does not match/.test(g.wrong.said + g.wrong.text) || !g.wrong.keys)) bad('wrong', 'a wrong PIN was not said with the Sign in pill back');
  if (has('offline') && (g.offline.user || !/no-connection/.test(g.offline.store))) bad('offline', 'no network was not said');
  if (has('retried') && (g.retried.user !== 'P-E1' || g.retried.sent !== 1)) bad('retried', 'the retry did not sign in with one ask');
  if (has('error') && (!g.error.failed || !g.error.again || g.error.out || !g.error.user)) bad('error', 'the backend\'s error was not drawn with Try again alone, the session kept');
  if (has('coldEarly') && !g.coldEarly.failed) bad('coldEarly', 'the load limit passed and nothing was said');
  /* BY THE PAYLOAD APPLIED, NOT BY A WORD ON SCREEN (CI under load: 'Docket' was on the screen from the path or the home row while the late answer had been thrown away, so the plant passed) */
  if (has('cold') && (g.cold.failed || !g.cold.applied || !/\bTask\b/.test(g.cold.text))) bad('cold', 'the late payload was thrown away');
  if (has('race') && (g.raceFirst !== 0 || g.race.user !== 'P-E2' || g.race.family !== 'P-E2')) bad('race', 'the saved session\'s late payload landed on the new person');
  return out;
}
module.exports = { LOAD_WAIT_RE, swapMissing_,
  fail: 'a sign-in state is not drawn, or two sign-ins race', pass: 'ok, wrong PIN, offline and one retry, backend error, cold start and a saved-session race each drawn right',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'a late payload thrown away', race: true, only: ['cold'] }, { what: 'a payload for the person signed out kept', who: true, only: ['race'] }, { what: 'a failed load offering a sign-out', out: true, only: ['error'] }],
};
if (require.main === module && process.argv[2] === '--page') {
  /* a page's own work still queued when the test closed it (its window gone) is no fault of the site: said, not fatal */
  process.on('uncaughtException', e => console.error('after close: ' + (e && e.message))); process.on('unhandledRejection', e => console.error('after close: ' + (e && e.message)));
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => Promise.all(JSON.parse(s).plants.map(scenes)).then(o => { const SB = require('../lib/site-browser.js'); SB.closeAll && SB.closeAll(); process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('sign-states: ' + x)); console.log('sign-states: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
