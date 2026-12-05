#!/usr/bin/env node
/* @family. — tools/live-check.js THE ONE LIVE LOOK AFTER A DEPLOY (audit 1 Dec, items 3 and 4): plain fetch and jsdom, no browser.
   .github/workflows/pages.yml runs it last: `node tools/live-check.js <sha> <stamp>`. It fails loudly (exit 1) unless, within a few minutes
   (the Pages edge caches for ten), the served commit.txt names the deployed sha and stamp.txt the stamp this build wrote; then the guest
   home screen paints in jsdom (its first paint, before the code, not empty) from the live files with no page error. The site's address is CNAME's.*/
'use strict';
const fs = require('fs'), path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const ROOT = path.join(__dirname, '..');
const SITE = 'https://' + fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8').trim() + '/';
const [sha, stamp] = process.argv.slice(2);
const wait = ms => new Promise(o => setTimeout(o, ms));
const get = f => fetch(SITE + f + '?_=' + Date.now(), { cache: 'no-store' }).then(r => (r.ok ? r.text() : '')).then(t => t.trim()).catch(() => '');

async function served() {
  let said = '';
  for (let i = 0; i < 30; i++) {
    const [s, c] = await Promise.all([get('stamp.txt'), get('commit.txt')]);
    said = 'served stamp ' + (s || '(none)') + ' commit ' + (c || '(none)');
    if (s === stamp && c === sha) return '';
    await wait(30000);
  }
  return 'live is not this deploy after 15 minutes: want stamp ' + stamp + ' commit ' + sha + ', ' + said;
}
async function home() {
  const errors = [], vc = new VirtualConsole(); let first = null;
  vc.on('jsdomError', e => errors.push(String((e && e.message) || e)));
  const dom = await JSDOM.fromURL(SITE + '?_=' + Date.now(), { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc, beforeParse: w => { w.fetch = (u, o) => fetch(new URL(u, w.location.href), o);
    /* THE FIRST PAINT IS NEVER EMPTY (item 42): when parsing ends, before any deferred code runs, the body already holds the last screen or card shapes. */
    w.document.addEventListener('readystatechange', () => { if (w.document.readyState === 'interactive') { const f = w.document.getElementById('s-stuff'); first = !!(f && f.innerHTML.trim()); } }); } });
  const w = dom.window;
  w.addEventListener('error', e => errors.push(String((e && e.message) || 'page error')));
  for (let i = 0; i < 40 && !(w.document.getElementById('s-stuff') || {}).innerHTML; i++) await wait(500);
  await wait(3000);
  /* NO EMPTY PILL, EVER (item 42): every pill or button on the screen has words or a label. */
  const bare = [...w.document.querySelectorAll('#topbar .pill:not([hidden]), #s-stuff .pill, #s-stuff button')].filter(e => !e.textContent.trim() && !e.getAttribute('aria-label') && !e.querySelector('input, svg, img')).length;
  const s = w.document.getElementById('s-stuff'), trouble = w.document.getElementById('boot-trouble');
  const out = [].concat(errors.map(e => 'page error: ' + e), first === false ? ['the first paint has an empty body'] : [], bare ? [bare + ' pill(s) with no words'] : [], !s || !s.innerHTML.trim() ? ['the home screen drew nothing'] : [],
    trouble ? ['the page says: ' + trouble.textContent.trim().slice(0, 200)] : []);
  w.close();
  return out;
}
(async () => {
  if (!/^[0-9a-f]{7,40}$/.test(sha || '') || !/^[0-9a-f]{6,}$/.test(stamp || '')) { console.error('usage: live-check.js <sha> <stamp>'); process.exit(2); }
  const bad = [await served()].filter(Boolean);
  if (!bad.length) bad.push(...await home());
  bad.forEach(b => console.error('live-check: ' + b));
  console.log('live-check: ' + (bad.length ? bad.length + ' failure(s)' : 'live is ' + sha.slice(0, 8) + ', stamp ' + stamp + ', home paints'));
  process.exit(bad.length ? 1 : 0);
})();
