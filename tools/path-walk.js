#!/usr/bin/env node
/* @family. — tools/path-walk.js THE SCREEN IS A PURE FUNCTION OF (ADDRESS, DATA) (owner, 5 Dec: his five design rules, docs/owner-queue.md):
   a property check. A made-up child (tools/fixtures/made-up.js) walks a random sequence of steps: a next choice added to the path, a path
   pill taken off, signing out, signing back in. After every step the body is never empty (something under the path), and the screen equals
   a fresh load of the same address by the same person (signed in or out). The seed is printed, so a failure can be walked again:
   PATH_SEED=<n> node tools/path-walk.js. Run by tools/ci.js after the smoke test. */
'use strict';
const SB = require('./lib/site-browser.js');
const STEPS = +(process.env.PATH_STEPS || 8);
let seed = +(process.env.PATH_SEED || (Date.now() % 1e6));
const rnd = n => { seed = (seed * 16807) % 2147483647; return seed % n; };
/* THE SCREEN, as compared: the visible words of each part, in order (a repaint's own attributes aside). */
const screen = pg => pg.evaluate(() => [...(document.getElementById('s-stuff') || { children: [] }).children].map(e => e.textContent.replace(/\s+/g, ' ').trim()).join(' | '));
const under = pg => pg.evaluate(() => [...document.querySelectorAll('#s-stuff > *')].slice(1).some(e => e.textContent.trim() || e.querySelector('input, svg, img')));
const settle = pg => pg.waitForTimeout(1200);
/* ONE INSTANT FOR EVERY PAGE (a countdown once differed by a minute between the walked screen and its fresh load): the walk compares screens
   at the same time, so a live clock is part of the data, never a difference. */
const NOW = Date.now();
(async () => {
  const bad = [], start = seed; let user = 'child';
  const ready = () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]');
  let pg = await SB.open({ as: user, ready, timeout: 60000, now: NOW });
  const fresh = async () => { const at = await pg.evaluate(() => location.hash.slice(1)); const f = await SB.open({ as: user, at: at ? '#' + at : '', ready, timeout: 60000, now: NOW });
    await settle(f); const s = await screen(f); bad.push(...f.errors.map(e => 'fresh load page error: ' + e)); await f.close(); return s; };
  const did = [];
  for (let i = 0; i < STEPS && !bad.length; i++) {
    const n = rnd(10);
    if (n < 5) { /* a next choice: any filter pill in the rows under the path */
      const t = await pg.evaluate(k => { const c = [...document.querySelectorAll('#s-stuff > p.chips:not(:first-child) [data-do="filter"], #s-stuff > p.chips:not(:first-child) [data-do="sign-me"], #s-stuff > p.chips:not(:first-child) [data-do="sign-guest"]')]; const b = c[k % Math.max(1, c.length)]; if (b) b.click(); return b ? b.textContent.trim() : ''; }, rnd(1000));
      did.push('choose ' + JSON.stringify(t));
    } else if (n < 8) { /* a path pill taken off */
      const t = await pg.evaluate(k => { const c = [...document.querySelectorAll('#s-stuff > p.chips:first-child [data-do="unfilter"], #s-stuff > p.chips:first-child [data-do="sign-unme"]')]; const b = c[k % Math.max(1, c.length)]; if (b) b.click(); return b ? b.textContent.trim() : ''; }, rnd(1000));
      did.push('take off ' + JSON.stringify(t));
    } else if (user !== 'none') { /* sign out: the data changes, never the address */
      await pg.evaluate(() => signOut_()); user = 'none'; did.push('sign out');
    } else { /* sign back in, at the same address: a fresh page as the person (their session on this device) */
      const at = await pg.evaluate(() => location.hash); await pg.close(); user = 'child';
      pg = await SB.open({ as: user, at, ready, timeout: 60000, now: NOW }); did.push('sign in');
    }
    await settle(pg);
    if (!(await under(pg))) bad.push('an empty body after: ' + did.join(' › '));
    const now = await screen(pg), again = await fresh();
    if (now !== again) bad.push('the screen differs from a fresh load of ' + JSON.stringify(await pg.evaluate(() => location.hash)) + ' after: ' + did.join(' › ') + '\n    walked: ' + now.slice(0, 300) + '\n    fresh:  ' + again.slice(0, 300));
  }
  bad.push(...pg.errors.map(e => 'page error: ' + e));
  await pg.close(); SB.closeAll && SB.closeAll();
  bad.forEach(b => console.error('path-walk: ' + b));
  console.log('path-walk: ' + did.join(' › '));
  console.log('path-walk: seed ' + start + ', ' + did.length + ' steps: ' + (bad.length ? bad.length + ' failure(s)' : 'the body never empty, each screen the same as a fresh load at its address'));
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('path-walk: ' + (e && e.stack || e)); process.exit(1); });
