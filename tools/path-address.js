#!/usr/bin/env node
/* @family. — tools/path-address.js THE PATH IS THE ADDRESS (site.form, owner 4 Dec: one address per thing). Signed in as the keeper on the
   fixture: a next choice tapped puts its pill in the address; back is the path before it; an address opened is that path, chosen.
   `--prove` breaks each (the address not written, back not followed, an address not read) and fails unless each is caught.
   because: site.form */
'use strict';
const SB = require('./lib/site-browser.js');
const BREAKS = [
  { name: 'the address not written', js: () => { addrWrite_ = () => {}; } },
  { name: 'back not followed', js: () => { addrRead_ = () => {}; } },
];
async function walk(brk) {
  const bad = [], ready = () => typeof DATA !== 'undefined' && DATA && (DATA.tutors || []).length && typeof stuffItemsBuild_ === 'function';
  const pg = await SB.open({ as: 'admin', words: false, ready });
  try {
    if (brk) await pg.evaluate(brk.js);
    const path = () => pg.evaluate(() => [...document.querySelectorAll('#s-stuff [data-do="unfilter"]')].map(b => b.textContent.trim()));
    const tap = () => pg.evaluate(() => { const b = document.querySelector('#s-stuff button[data-do="filter"]'); if (!b) return ''; b.click(); return b.textContent.trim(); });
    const a = await tap(), b = await tap(), at = await pg.evaluate(() => location.hash), p2 = await path();
    if (!a || !b) bad.push('no next choice to tap');
    if (!/=/.test(at) || p2.length !== 2) bad.push('after two taps the address is "' + at + '" for the path [' + p2.join(' › ') + ']');
    await pg.evaluate(() => { history.back(); }); await pg.waitForTimeout(200);
    const p1 = await path(); if (p1.join('|') !== p2.slice(0, 1).join('|')) bad.push('back shows [' + p1.join(' › ') + '], not the path before [' + p2.slice(0, 1).join(' › ') + ']');
    await pg.evaluate(h => { location.hash = h; }, at); await pg.waitForTimeout(200);
    const p3 = await path(); if (p3.join('|') !== p2.join('|')) bad.push('the address "' + at + '" opened shows [' + p3.join(' › ') + ']');
  } catch (e) { bad.push('walk stopped: ' + String(e.message || e).split('\n')[0]); }
  finally { await pg.close(); }
  return bad;
}
(async () => {
  let fail = 0;
  const clean = await walk(); clean.forEach(l => console.log('  ' + l)); if (clean.length) fail = 1;
  if (process.argv.includes('--prove')) for (const b of BREAKS) { const r = await walk(b); console.log((r.length ? 'caught   ' : 'MISSED   ') + b.name); if (!r.length) fail = 1; }
  console.log('path-address: ' + (fail ? 'broken' : 'the path is the address, back is the path before'));
  await SB.done(); process.exit(fail);
})();
// @check --prove (tools/check.js runs it in CI)
