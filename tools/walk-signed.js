/* THE LIVE SITE WALKED SIGNED IN AS THE TEST ACCOUNT, ON AN IPHONE 13 (owner audit, 30 Dec; run by hand: .github/workflows/walk-signed.yml).
   Signs in by live-check's own helper (TEST_HANDLE / TEST_PIN, never printed), opens every first-split value and each card under it, and
   writes walk-signed.json: per screen the seconds to draw, page errors, sideways overflow, empty card shapes and dead taps. No card's text,
   no person's name, no id is written: screens by their path labels, cards by kind and position. Every token it opened is signed out at the end, failed or not. */
const fs = require('fs');
const { signInApi, signOutAll, apiUrl, SITE } = require('./live-check.js');
const L = require('./walk-signed-limits.json');
const { cardShapes } = require('./lib/empty-shape.js');
const CT = require('./lib/card-tap.js');
const out = { screens: [], faults: [] };
const fault = (where, what) => out.faults.push(where + ': ' + what);
async function main() {
  const { chromium, devices } = require('playwright');
  const u = await signInApi(); if (!u) { fault('sign-in', 'the test account did not sign in' + (apiUrl() ? '' : ' (no backend address: run node tools/build.js --fast first)')); return; }
  const b = await chromium.launch();
  try {
    const c = await b.newContext(devices['iPhone 13']);
    await c.addInitScript(s => { try { localStorage.setItem('familyUser', s); } catch (e) { /* none */ } }, JSON.stringify(u));
    const p = await c.newPage(), errs = [];
    p.on('pageerror', e => errs.push(String(e.message).split('\n')[0]));
    const look = async (where, t0) => {
      const r = await p.evaluate(src => { const shape = (0, eval)('(' + src + ')')(); const s = document.getElementById('s-stuff'), cards = s ? [...s.querySelectorAll('article, .card')] : [];
        return { overflow: document.documentElement.scrollWidth > innerWidth + 1, cards: shape.cards, empty: shape.empty, drawn: shape.drawn,
          kinds: [...new Set(cards.map(x => x.getAttribute('data-kind') || (x.dataset && x.dataset.k) || '').filter(Boolean))], signed: typeof USER !== 'undefined' && !!USER }; }, cardShapes.toString()).catch(e => ({ err: String(e) }));
      const s = Object.assign({ where, seconds: +((Date.now() - t0) / 1000).toFixed(1), errors: errs.splice(0) }, r); out.screens.push(s);
      if (s.errors.length) fault(where, 'page error(s): ' + s.errors.join(' | '));
      if (s.overflow) fault(where, 'sideways overflow'); if (s.empty) fault(where, s.empty + ' empty card shape(s)'); if (s.drawn === false) fault(where, 'blank screen');
      if (s.seconds > L.slowS) fault(where, 'slow: ' + s.seconds + ' s'); if (s.signed === false) fault(where, 'not signed in');
      return s;
    };
    let t0 = Date.now(); await p.goto(SITE + '?_=' + Date.now(), { waitUntil: 'domcontentloaded' });
    await p.getByText('Task', { exact: true }).first().waitFor({ timeout: L.waitMs }).catch(() => fault('home', 'no Task in ' + L.waitMs / 1000 + ' s'));
    await p.waitForFunction(() => window.PAYLOAD_IN, null, { timeout: L.waitMs }).catch(() => fault('home', 'payload not in after ' + L.waitMs / 1000 + ' s'));
    await look('home', t0);
    const tops = await p.$$eval('#s-stuff [data-do="filter"]', xs => xs.map(x => x.textContent.trim()).filter(Boolean)).catch(() => []);
    const paths = [];
    for (const top of tops.slice(0, L.topsMax)) { paths.push([top]);
      await p.goto(SITE + '?_=' + Date.now()); await p.waitForFunction(() => window.PAYLOAD_IN, null, { timeout: L.waitMs }).catch(() => {});
      await p.getByText(top, { exact: true }).first().click({ timeout: L.tapWaitMs }).catch(() => {}); await p.waitForTimeout(L.tapSettleMs);
      const subs = await p.$$eval('#s-stuff [data-do="filter"]', xs => xs.map(x => x.textContent.trim()).filter(Boolean)).catch(() => []);
      subs.filter(x => tops.indexOf(x) < 0).slice(0, L.topsMax).forEach(x => paths.push([top, x])); }
    for (const path of paths) { const top = path.join(' › ');
      await p.goto(SITE + '?_=' + Date.now()); await p.waitForFunction(() => window.PAYLOAD_IN, null, { timeout: L.waitMs }).catch(() => {});
      const was = await p.evaluate(() => document.getElementById('s-stuff').innerHTML.length + location.hash);
      for (const [k, step] of path.entries()) { if (k) await p.waitForTimeout(L.tapSettleMs); t0 = Date.now(); await p.getByText(step, { exact: true }).first().click({ timeout: L.tapWaitMs }).catch(() => fault(top, 'no ' + step + ' to tap')); }
      await p.waitForFunction(w => document.getElementById('s-stuff').innerHTML.length + location.hash !== w, was, { timeout: L.tapWaitMs }).catch(() => fault(top, 'dead tap (nothing changed in ' + L.tapWaitMs / 1000 + ' s)'));
      await p.waitForTimeout(L.drawSettleMs); const s = await look(top, t0);
      /* each card's first tap: something must change */
      const n = Math.min(s.cards || 0, L.cardsPerScreen);
      for (let i = 0; i < n; i++) {
        const before = await p.evaluate(() => document.getElementById('s-stuff').innerHTML + location.hash);
        /* the card's own control, tapped for real (tools/lib/card-tap.js): a card's body is no button */
        const kind = await p.evaluate(([src, i, skip]) => (0, eval)('(' + src + ')')(i, skip), [CT.cardTap.toString(), i, CT.SKIP]).catch(() => null);
        if (!kind) continue; await p.locator('[data-walk-tap="' + i + '"]').first().click({ timeout: L.tapWaitMs }).catch(() => {}); await p.waitForTimeout(L.tapSettleMs);
        const after = await p.evaluate(() => document.getElementById('s-stuff').innerHTML + location.hash);
        if (after === before) fault(top + ' › ' + kind + ' #' + (i + 1), 'dead tap');
        else await look(top + ' › ' + kind + ' #' + (i + 1), Date.now() - L.tapSettleMs);
        await p.goBack().catch(() => {}); await p.waitForTimeout(L.backSettleMs);
      }
    }
    await c.close();
  } finally { await b.close(); }
}
main().catch(e => fault('walk', String(e.message || e).split('\n')[0])).finally(async () => {
  await signOutAll();
  fs.writeFileSync('walk-signed.json', JSON.stringify(out, null, 1));
  console.log('walk-signed: ' + out.screens.length + ' screen(s), ' + out.faults.length + ' fault(s)'); out.faults.forEach(f => console.log('walk-signed: FAULT ' + f));
});
