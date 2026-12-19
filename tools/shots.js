#!/usr/bin/env node
/* @family. — tools/shots.js KEY SCREENS, PHOTOGRAPHED AND COMPARED (a manual tool, never CI; it replaces the old gallery, 9 Dec). The built site
   (node tools/build.js --fast first) in a real chromium, the backend answered by the checks' one fixture (tools/lib/site-browser.js), the
   clock held, dark and light: home, Task, the question screens and their first card, Task › Made by me (the Docket) and Person, as a guest and as an admin, at 390 and 1280 px.
     node tools/shots.js shoot <dir>          the shots, into <dir>
     node tools/shots.js compare <a> <b>      each shot of <a> against <b>: identical, or the box that moved (pixels decoded in the browser)
   Prove a looks-only change: shoot on main, shoot on the branch, compare. Shoot main twice first: a region that moves between two runs of the
   same code (a focus ring) is noise, not the change. because: should.true (a change that says it changes nothing is shown to) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const SB = require('./lib/site-browser.js'), { USERS } = require('./fixtures/made-up.js');
const { chromium } = require('playwright');
const STILL = '*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }';
/* each screen: the pills tapped from home ("@key" the site's own words for key, text_; "x?" only where it shows; "*" the first choice of each facet until a card shows) */
/* the first screen is the first split of the stored data (owner, 10 Dec: Task | Person); one's own list is Task › Made by me (the Docket) */
const SCREENS = [['home', []], ['task', ['Task']], ['questions', ['Task', 'GCSE?', 'Questions', 'Maths?', '*']], ['docket', ['Task', '@made-mine']], ['person', ['Person']]];
const WIDTHS = [390, 1280], WHO = ['guest', 'admin'], SCHEMES = ['dark', 'light'], NOW = 1796900000000; /* both screens' colours (15 Dec) */

async function shoot(out) {
  fs.mkdirSync(out, { recursive: true });
  const base = await SB.serve(), br = await chromium.launch(), seen = [];
  const pills = pg => pg.locator('#s-stuff button, #s-stuff a[href]');
  for (const scheme of SCHEMES) for (const as of WHO) for (const width of WIDTHS) {
    const user = as === 'guest' ? null : USERS[as], body = JSON.stringify(SB.shaped(SB.PAYLOAD(), user));
    const pg = await br.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: scheme });
    await pg.addInitScript(u => { try { localStorage.clear(); if (u) localStorage.setItem('familyUser', JSON.stringify(u)); } catch (e) { /* storage blocked */ } }, user);
    await pg.addInitScript(n => { const R = Date; class H extends R { constructor(...a) { if (a.length) super(...a); else super(n); } static now() { return n; } } window.Date = H; }, NOW);
    await pg.route('**://script.google.com/**', r => r.fulfill({ status: 200, contentType: 'application/json', body }));
    for (const [name, steps] of SCREENS) {
      if (as === 'guest' && (name === 'docket' || name === 'person')) continue;
      await pg.goto(base + '/', { waitUntil: 'domcontentloaded' });
      await pg.waitForFunction(() => typeof DATA !== 'undefined' && DATA, null, { timeout: 60000 }).catch(() => {});
      await pg.addStyleTag({ content: STILL }); await pg.waitForTimeout(2000);
      if (as === 'guest') { const g = pills(pg).filter({ hasText: /^\s*Guest\s*$/ }); if (await g.count()) { await g.first().click(); await pg.waitForTimeout(1500); } }
      let ok = true;
      for (const s of steps) {
        if (s === '*') { for (let k = 0; k < 12 && !(await pg.locator('article.card .item').count()); k++) {
          const d = pg.locator('#s-stuff > p.chips:not(:first-child) button').filter({ hasNotText: /^\s*Does not matter\s*$/ });
          if (!(await d.count())) break; await d.first().click(); await pg.waitForTimeout(1200); } continue; }
        const opt = s.endsWith('?'), t = s[0] === '@' ? await pg.evaluate(k => text_(k), s.slice(1)) : s.replace(/\?$/, ''), b = pills(pg).filter({ hasText: new RegExp('^\\s*' + t + '\\s*$') });
        if (!(await b.count())) { if (opt) continue; ok = false; break; }
        await b.first().click(); await pg.waitForTimeout(1500);
      }
      if (!ok) { console.log('shots: no way to ' + as + ' ' + name); continue; }
      await pg.mouse.move(width - 1, 899); await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); await pg.waitForTimeout(400);
      const f = scheme + '-' + as + '-' + width + '-' + name + '.png'; await pg.screenshot({ path: path.join(out, f), fullPage: true }); seen.push(f);
      if (name === 'questions') { const c = await pg.$('article.card'); if (c) { const g = scheme + '-' + as + '-' + width + '-card.png'; await c.screenshot({ path: path.join(out, g) }); seen.push(g); } }
    }
    await pg.close();
  }
  await br.close(); console.log('shots: ' + seen.length + ' into ' + out);
}

/* IN THE PAGE: two PNGs as data URLs, decoded and compared; the box that differs, or null */
function diff_([a, b]) {
  const load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
  return Promise.all([load(a), load(b)]).then(([x, y]) => {
    if (x.width !== y.width || x.height !== y.height) return { size: [x.width, x.height, y.width, y.height] };
    const px = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
    const p = px(x), q = px(y), W = x.width; let x0 = W, y0 = x.height, x1 = -1, y1 = -1;
    for (let k = 0; k < p.length; k += 4) if (p[k] !== q[k] || p[k + 1] !== q[k + 1] || p[k + 2] !== q[k + 2]) { const i = k / 4, cx = i % W, cy = (i - cx) / W;
      if (cx < x0) x0 = cx; if (cy < y0) y0 = cy; if (cx > x1) x1 = cx; if (cy > y1) y1 = cy; }
    return x1 < 0 ? null : { box: [x0, y0, x1, y1] };
  });
}
async function compare(a, b) {
  const br = await chromium.launch(), pg = await br.newPage(), url = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
  let same = 0, moved = 0;
  for (const f of fs.readdirSync(a).filter(n => n.endsWith('.png')).sort()) {
    if (!fs.existsSync(path.join(b, f))) { console.log(f + ' missing in ' + b); moved++; continue; }
    const r = await pg.evaluate(diff_, [url(path.join(a, f)), url(path.join(b, f))]);
    if (!r) same++; else { moved++; console.log(f + (r.size ? ' size ' + r.size.join(' ') : ' moved in ' + r.box.join(','))); }
  }
  await br.close(); console.log('shots: ' + same + ' identical, ' + moved + ' moved'); process.exitCode = moved ? 1 : 0;
}

if (require.main === module) {
  const [step, a, b] = process.argv.slice(2);
  (step === 'shoot' && a ? shoot(path.resolve(a)) : step === 'compare' && a && b ? compare(path.resolve(a), path.resolve(b)) : Promise.resolve(console.log('node tools/shots.js shoot <dir> | compare <a> <b>')))
    .then(() => process.exit(process.exitCode || 0), e => { console.error(e); process.exit(1); });
}
module.exports = { shoot, compare, SCREENS };
