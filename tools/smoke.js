#!/usr/bin/env node
/* @family. — tools/smoke.js THE ONE FAST CHECK (owner, 4 Dec: one check under 3 minutes so a typo cannot blank the live site): the built
   site, in jsdom, signed out: the home paints with no page error, then Guest, Questions and Maths, each with no page error. */
'use strict';
const SB = require('./lib/site-browser.js');
const text = pg => pg.evaluate(() => (document.getElementById('s-stuff') || {}).textContent || '');
const pick = (pg, t) => pg.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff [data-do]')].find(b => b.textContent.trim() === t); if (b) b.click(); return !!b; }, t);
(async () => {
  const bad = [];
  const pg = await SB.open({ as: 'none', ready: () => !!document.querySelector('#s-stuff [data-do="sign-guest"]'), timeout: 60000 });
  if (!(await text(pg)).trim()) bad.push('home: drew nothing');
  for (const t of ['Guest', 'Questions', 'Maths']) {
    if (!(await pick(pg, t))) { bad.push('no "' + t + '" choice on ' + JSON.stringify((await text(pg)).slice(0, 200))); break; }
    await pg.waitForFunction(() => document.querySelectorAll('#s-stuff [data-do]').length > 1, null, { timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(1500);
    if (!(await text(pg)).trim()) bad.push(t + ': drew nothing');
  }
  bad.push(...pg.errors.map(e => 'page error: ' + e));
  await pg.close(); await SB.closeAll();
  bad.forEach(b => console.error('smoke: ' + b));
  console.log('smoke: ' + (bad.length ? bad.length + ' failure(s)' : 'guest home, Questions and Questions > Maths paint with no page error'));
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error('smoke: ' + (e && e.stack || e)); process.exit(1); });
