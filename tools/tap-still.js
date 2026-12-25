/* @family. — tools/tap-still.js A TAP MOVES NOTHING BUT ITSELF (owner, 23 Dec, a screen recording on an iPhone: after a tap the page zoomed in,
   the path re-laid itself and the next choices faded). In a real headless chromium as an iPhone (390 px, touch, a phone's scaling), a guest
   at Questions › Maths taps a choice, then the next, then the next; every frame between a tap and the next screen is read:
   1. the page never zooms by itself: visualViewport.scale stays 1; the viewport lets a pinch zoom (no user-scalable=no, no maximum-scale);
      a double tap cannot zoom (touch-action: manipulation); a typed box is never under 16 px (a phone zooms into a smaller one on focus);
   2. no path tag already there moves (each keeps its place to the pixel), and the tapped value joins the path;
   3. the body under the path is never blank: the old choices stay (dimmed) or the next are there;
   4. nothing fades or slides in (no animation on the screen, the pending outline's pulse aside).
   Planted (--plants, each must fail): a fade on a new screen, the path shifted while waiting, no old choices kept, no retry by itself, the pinch taken away.
   Also: back (the path's last tag) by the same rule, and a tap with no signal: everything stays, one offline tag, the next screen by itself once back.
   Run in the sweep job (.github/workflows/checks.yml), which has the chromium. because: persons */
'use strict';
const ROOT = require('path').join(__dirname, '..');
const AT = '#type=Task&category=Answer&subject=Maths', TAPS = 2; /* two steps: the maker, then the next (owner, 25 Dec: info cards are under Read; the maker is asked before the subject's names), so a slow next screen is walked */
const AT_OFF = AT + '&keyStage=KS4'; /* where a tap with no signal still has a slice to fetch */
const PLANTS = {
  fade: { css: '\n#s-stuff > :not(:first-child) { animation: plantfade 400ms ease-out !important; } @keyframes plantfade { from { opacity: 0; } }',
    js: t => t.replace('if (s.innerHTML !== html) screenMorph_(s, html); }', 'if (s.innerHTML !== html) s.innerHTML = html; }') }, /* the old whole redraw with its fade */
  shift: { css: '\n#s-stuff[data-waiting] > :first-child { transform: translateX(24px); }' },
  blank: { js: t => t.replace("if (s && TAP_MOVES_[el.dataset.do]) s.setAttribute('data-waiting', '');", '').replace('parts.push(pending_());', 'void 0;'), slow: true },
  retry: { store: t => t.replace('const backOnline_ = () => { try {', 'const backOnline_ = () => { return; try {') }, /* no retry by itself once the signal is back */
  pinch: { html: t => t.replace('name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"', 'name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,maximum-scale=1,user-scalable=no"') }
};

async function one(br, base, plant) {
  const { devices } = require('playwright'), SB = require('./lib/site-browser.js'), P = PLANTS[plant] || {};
  const ctx = await br.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* storage blocked */ } });
  const body = SB.shaped(SB.PAYLOAD(), null);
  await pg.route('**://script.google.com/**', async r => { let q = {}; try { q = JSON.parse(r.request().postData() || '{}'); } catch (e) { /* a GET */ }
    const a = SB.fixtureAnswer ? SB.fixtureAnswer(q, null) : null; r.fulfill({ status: 200, contentType: 'application/json', body: a ? JSON.stringify(a) : body }); });
  /* the library's slices come a little later, as on a phone's network, so the frames between a tap and its screen are seen */
  await pg.route(/\/data\/q\//, async r => { await new Promise(ok => setTimeout(ok, 250)); r.continue(); });
  if (P.js) await pg.route(/\/js\/shell\.js/, async r => { const res = await r.fetch(); r.fulfill({ response: res, body: P.js(await res.text()) }); });
  if (P.store) await pg.route(/\/js\/store\.js/, async r => { const res = await r.fetch(); r.fulfill({ response: res, body: P.store(await res.text()) }); });
  if (P.css) await pg.route(/\/style\.css/, async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()) + P.css }); });
  if (P.html) await pg.route(u => /\/(\?nobundle)?$/.test(u.pathname + u.search) || /index\.html/.test(u.pathname), async r => { const res = await r.fetch(); r.fulfill({ response: res, body: P.html(await res.text()) }); });
  const out = [];
  await pg.goto(base + '/?nobundle' + AT);
  await pg.waitForFunction(() => !!document.querySelector('#s-stuff [data-do="filter"]') && !document.getElementById('s-stuff').hasAttribute('aria-busy'), null, { timeout: 60000 });
  await pg.waitForTimeout(800);
  const still = await pg.evaluate(() => {
    const m = (document.querySelector('meta[name="viewport"]') || {}).content || '', h = getComputedStyle(document.documentElement).touchAction;
    const box = document.createElement('input'); document.body.appendChild(box); const fs = parseFloat(getComputedStyle(box).fontSize); box.remove();
    const ta = document.createElement('textarea'); document.body.appendChild(ta); const ts = parseFloat(getComputedStyle(ta).fontSize); ta.remove();
    return { m, h, fs, ts };
  });
  if (/user-scalable\s*=\s*(no|0)|maximum-scale/.test(still.m)) out.push('the viewport takes the pinch away (' + still.m + ')');
  if (!/manipulation|none/.test(still.h)) out.push('a double tap can zoom the page (html touch-action is ' + still.h + ')');
  if (still.fs < 16 || still.ts < 16) out.push('a typed box is under 16 px (' + still.fs + ' / ' + still.ts + '), so focusing it zooms a phone');
  /* ONE TAP, READ FRAME BY FRAME: `forward` taps the first choice under the path, `back` the path's last tag (owner, 23 Dec: back is the same
     rule as forward); every path tag before the one that changes keeps its place, nothing is blank, nothing fades, nothing zooms */
  const step = async (how, where, o) => {
    const before = await pg.evaluate(how => { const s = document.getElementById('s-stuff'), p = s.firstElementChild;
      const b = how === 'back' ? [...p.querySelectorAll('[data-do="unfilter"]')].slice(-1) : [...s.querySelectorAll('[data-do="filter"]')].filter(e => !p.contains(e) && !e.dataset.any && e.offsetParent);
      if (!b.length) return null; document.querySelectorAll('[data-still-pick]').forEach(e => e.removeAttribute('data-still-pick'));
      const pick = b[0]; pick.setAttribute('data-still-pick', ''); const kids = [...p.children], at = kids.findIndex(e => e === pick || e.contains(pick));
      const keep = (how === 'back' ? kids.slice(0, at < 0 ? kids.length - 1 : at) : kids).map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width]; });
      window.__still = { frames: [], done: false };
      const look = () => { const st = window.__still; if (st.done) return; const body = [...s.children].slice(1);
        const full = body.some(e => e.textContent.trim() || e.querySelector('.pill, button, img, input'));
        const now = [...s.firstElementChild.children].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width]; });
        const moves = a => a.constructor.name !== 'CSSTransition' || /opacity|transform|translate|scale|top|left|height|width/.test(a.transitionProperty || ''); /* a tag's own press (its colours) is the tap itself */
        const anim = document.getAnimations().filter(a => a.effect && a.effect.target && s.contains(a.effect.target) && moves(a) && !(a.effect.target.closest && a.effect.target.closest('.pending'))).length;
        st.frames.push({ full, now, anim, path: s.firstElementChild.textContent, scale: window.visualViewport ? window.visualViewport.scale : 1 }); requestAnimationFrame(look); };
      requestAnimationFrame(look);
      return { v: pick.textContent.trim(), keep, was: JSON.stringify(STUFF.filters) };
    }, how);
    if (!before) { out.push(where + ': nothing to tap'); return null; }
    where += ' "' + before.v + '"';
    if (o && o.offline) await ctx.setOffline(true);
    try { await pg.tap('[data-still-pick]', { timeout: 15000 }); } catch (e) { out.push(where + ': the choice could not be tapped (it was drawn again and again)'); return null; } /* a fault, never a throw */
    if (o && o.offline) { await pg.waitForTimeout(3000); await ctx.setOffline(false); }
    try { await pg.waitForFunction(was => { const s = document.getElementById('s-stuff'); return JSON.stringify(STUFF.filters) !== was && !s.hasAttribute('data-waiting') && !s.hasAttribute('aria-busy') && !offlineNow_(); }, before.was, { timeout: o && o.offline ? 30000 : 20000 }); }
    catch (e) { out.push(where + ': the next screen never came' + (o && o.offline ? ' once the signal was back (no retry by itself)' : '')); }
    await pg.waitForTimeout(300);
    const st = await pg.evaluate(() => { window.__still.done = true; return window.__still; });
    const moved = st.frames.find(f => before.keep.some((r, k) => !f.now[k] || Math.abs(f.now[k][0] - r[0]) > 0.5 || Math.abs(f.now[k][1] - r[1]) > 0.5 || Math.abs(f.now[k][2] - r[2]) > 0.5));
    if (moved) out.push(where + ': a path tag already there moved');
    if (st.frames.some(f => !f.full)) out.push(where + ': a frame with nothing under the path (' + st.frames.filter(f => !f.full).length + ' of ' + st.frames.length + ')');
    if (st.frames.some(f => f.anim)) out.push(where + ': something faded or slid in on the screen');
    if (st.frames.some(f => Math.abs(f.scale - 1) > 1e-3)) out.push(where + ': the page zoomed by itself');
    if (o && o.offline && o.word && !st.frames.some(f => f.path.indexOf(o.word) !== -1)) out.push(where + ': with no signal the path never said "' + o.word + '"');
    const after = await pg.evaluate(() => document.getElementById('s-stuff').firstElementChild.textContent);
    if (how === 'forward' && after.indexOf(before.v) === -1) out.push(where + ': the tapped value did not join the path');
    if (how === 'back' && JSON.stringify(await pg.evaluate(() => STUFF.filters.length)) >= JSON.parse(before.was).length) out.push(where + ': the tag did not leave the path');
    return before;
  };
  for (let i = 0; i < TAPS; i++) if (!(await step('forward', 'tap ' + (i + 1)))) break;
  await step('back', 'back');
  /* NO SIGNAL (owner, 23 Dec): everything shown stays, the old choices dimmed, one offline tag in the path, and the next screen comes by itself once
     the signal is back. The library's slices are what a tap asks the network for; they are dropped first so the tap must ask. */
  await pg.goto('about:blank'); await pg.goto(base + '/?nobundle' + AT_OFF);
  await pg.waitForFunction(() => !!document.querySelector('#s-stuff [data-do="filter"]') && !document.getElementById('s-stuff').hasAttribute('aria-busy'), null, { timeout: 60000 });
  await pg.waitForTimeout(800);
  await step('forward', 'fresh tap');
  const word = await pg.evaluate(() => sayRaw_({ w: 'no-connection-retry' }));
  await pg.waitForFunction(() => typeof STORE === 'object' && STORE.flying === 0, null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(500); /* the fresh tap's own fetches done, so only the offline tap's are cut */
  await step('forward', 'offline tap', { offline: true, word });
  if (errs.length) out.push('page errors: ' + errs.slice(0, 2).join(' | '));
  await ctx.close();
  return out;
}

async function main() {
  const { chromium } = require('playwright'), SB = require('./lib/site-browser.js');
  const base = (await SB.serve()).replace(/\/$/, ''), br = await chromium.launch();
  let bad = 0;
  const f = await one(br, base, '');
  f.forEach(x => console.error('tap-still: ' + x)); if (f.length) bad++;
  console.log('tap-still: ' + (f.length ? 'FAIL' : 'a tap moves nothing but itself: no zoom, no shift, no blank, no fade'));
  if (process.argv.includes('--plants')) for (const p of Object.keys(PLANTS)) {
    const g = await one(br, base, p);
    if (!g.length) { bad++; console.error('tap-still: planted "' + p + '" was not caught'); } else console.log('tap-still: planted "' + p + '" caught (' + g[0] + ')');
  }
  await br.close(); SB.closeAll && SB.closeAll();
  process.exit(bad ? 1 : 0);
}
if (require.main === module) main().catch(e => { console.error(e && e.stack || e); process.exit(1); });
module.exports = { PLANTS };
