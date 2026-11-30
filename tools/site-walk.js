#!/usr/bin/env node
/* @family. — tools/site-walk.js THE SITE, LOOKED AT (owner, 30 Nov: "Claude may look at the site"). Report-only, never a gate.
   A headless Chromium (playwright) opens the LIVE site (or `--base http://localhost:PORT/` against a local build) as each role (guest,
   child, parent, tutor, admin: a made-up user in localStorage as tools/lib/jsdom-app.js does, the backend answered with
   tools/lib/payload.json; never real learner data) and walks paths it is not given: every old screen name in
   data/settings/screens-moved.json (Docket, account, settings…), then Find's own tree, pressing every chip of the menu card, to a
   depth of one more than the longest moved path (the deepest the site itself names). At each screen it records only failures:
   page errors and unhandled rejections, failed requests, a visible "Coming soon", an empty block drawn (a box with padding, border or
   background and no content), text overflowing its box or the viewport, dashed or dotted borders, a chip whose word is cut.
   Out: one short report on stdout; a screenshot of each failing screen (deviceScaleFactor 1) in --shots <dir> (default: none). */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const BASE = arg('--base', 'https://atfamily.co.uk/'), SHOTS = arg('--shots', ''), CAP = +arg('--cap', 80);
const PATHS = process.argv.map((a, i) => a === '--path' ? process.argv[i + 1] : null).filter(Boolean);
const PAYLOAD = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/lib/payload.json'), 'utf8'));
/* the fixture answers as a backend that can do what the site asks (shell-load.js NEEDS), so no banner is drawn for the walk's own stand-in */
PAYLOAD.features = [...new Set((PAYLOAD.features || []).concat(['profile:save', 'todo:save']))];
const MOVED = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/screens-moved.json'), 'utf8'));
const DEPTH = 1 + Math.max(...MOVED.map(m => String(m.to).split(':').length - 1));
const ROLES = {
  guest: null,
  child: { name: 'Walk Child', personId: 'P-WALK-C', role: 'Student', roles: ['student'], token: 'walk' },
  parent: { name: 'Walk Parent', personId: 'P-WALK-P', role: 'Client', roles: ['client'], token: 'walk' },
  tutor: { name: 'Walk Tutor', personId: 'P-WALK-T', role: 'Tutor', roles: ['tutor'], token: 'walk' },
  admin: { name: 'Walk Admin', personId: 'P-WALK-A', role: 'Admin', roles: ['admin'], token: 'walk' },
};

/* WHAT IS WRONG ON THE SCREEN NOW, in the page: [{ what, where }] */
function look() {
  const out = [], vw = innerWidth, seen = new Set();
  const say = (what, el) => { const w = (el.id ? '#' + el.id : el.tagName.toLowerCase()) + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
    const k = what + w; if (!seen.has(k)) { seen.add(k); out.push({ what, where: w, text: (el.innerText || '').trim().slice(0, 60) }); } };
  const shown = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const all = [...document.querySelectorAll('body *')].filter(shown);
  all.forEach(el => {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    if (el.children.length === 0 && /coming soon/i.test(el.textContent || '')) say('"Coming soon" shown', el);
    if (/dashed|dotted/.test(s.borderTopStyle + s.borderBottomStyle + s.borderLeftStyle + s.borderRightStyle)) say('dashed/dotted border', el);
    if (/^(DIV|SECTION|LI|P|SPAN)$/.test(el.tagName) && !(el.textContent || '').trim() && !el.querySelector('img,svg,canvas,input,textarea,select,video,iframe,button')
      && r.height >= 6 && (parseFloat(s.paddingTop) + parseFloat(s.paddingBottom) > 0 || parseFloat(s.borderTopWidth) > 0 || s.backgroundColor !== 'rgba(0, 0, 0, 0)') && !s.backgroundImage.includes('url'))
      say('empty block drawn (' + Math.round(r.height) + 'px)', el);
    const scrolls = /auto|scroll/.test(s.overflowX);
    if (!scrolls && el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && (el.textContent || '').trim() && s.display !== 'inline') say('text overflows its box', el);
    if ((r.left < -1 || r.right > vw + 1) && (el.textContent || '').trim() && !el.closest('[style*="overflow"],.scroller') && !scrolls) {
      let p = el.parentElement, inScroll = false; while (p) { if (/auto|scroll|hidden/.test(getComputedStyle(p).overflowX) && p !== document.body && p !== document.documentElement) { inScroll = true; break; } p = p.parentElement; }
      if (!inScroll) say('outside the viewport', el);
    }
    /* CUT BY ITS BOX: a chip or button partly outside the nearest ancestor that clips (a scroller counts: half a chip at its edge is cut) */
    if (/chip|btn|button/i.test(String(el.className) + el.tagName)) {
      let p = el.parentElement; while (p && p !== document.body && !/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) p = p.parentElement;
      const box = p && p !== document.body ? p.getBoundingClientRect() : { left: 0, right: vw };
      if ((r.left < box.left - 1 && r.right > box.left + 1) || (r.right > box.right + 1 && r.left < box.right - 1)) say('cut at the edge of its box', el);
    }
    if (/chip/.test(String(el.className)) && el.children.length <= 1) {
      const c = document.createElement('canvas').getContext('2d'); c.font = s.font;
      const room = el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
      if ((el.innerText || '').split(/\s+/).some(w => w && c.measureText(w).width > room + 1)) say('chip word cut', el);
    }
  });
  return out;
}

async function role(browser, name, user, report) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(u => { try { localStorage.clear(); if (u) localStorage.setItem('familyUser', JSON.stringify(u)); } catch (e) { /* none */ } }, user);
  await ctx.route(/script\.google(usercontent)?\.com/, (rt) => {
    const rq = rt.request();
    if (rq.method() === 'POST') return rt.fulfill({ contentType: 'application/json', body: JSON.stringify({ success: true, items: {}, missing: [] }) });
    return rt.fulfill({ contentType: 'application/json', body: JSON.stringify(PAYLOAD) });
  });
  const page = await ctx.newPage();
  let errs = [];
  page.on('pageerror', e => errs.push('page error: ' + String(e.message || e).slice(0, 160)));
  page.on('console', m => { if (m.type() === 'error' && /unhandled|Uncaught/i.test(m.text())) errs.push('console: ' + m.text().slice(0, 160)); });
  page.on('requestfailed', r => { if (!/script\.google/.test(r.url())) errs.push('request failed: ' + r.url().replace(BASE, '/').slice(0, 120) + ' (' + ((r.failure() || {}).errorText || '') + ')'); });
  page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(BASE)) errs.push('HTTP ' + r.status() + ': ' + r.url().replace(BASE, '/').slice(0, 120)); });
  let n = 0;
  const check = async (where) => {
    await page.waitForTimeout(900);
    const bad = (await page.evaluate(look).catch(e => [{ what: 'could not look: ' + e.message, where: '' }])).map(b => b.what + ' at ' + b.where + (b.text ? ' "' + b.text + '"' : ''));
    const all = errs.concat(bad); errs = [];
    if (all.length) {
      report.push({ role: name, where, bad: all });
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, (name + '-' + where).replace(/[^a-z0-9]+/gi, '_').slice(0, 90) + '.png'), fullPage: true }).catch(() => {}); }
    }
    n++;
  };
  /* a guest comes in by the Guest tag, as a person does */
  const home = async () => { await page.goto(BASE, { waitUntil: 'load' }); await page.waitForTimeout(2500);
    if (!user) { await page.locator('[data-do="sign-guest"]').first().click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(1500); } };
  await home(); await check('Find');
  /* THE SCREENS THE SITE NAMES (Docket, account, settings…) */
  for (const m of MOVED) {
    if (n >= CAP) break;
    await page.evaluate(s => { try { go(s); } catch (e) { /* named in the report by the check */ } }, m.screen).catch(() => {});
    await check(m.screen + ' → ' + m.to);
  }
  /* FIND'S OWN TREE: each chip of the menu card, path replayed from home, to DEPTH */
  const chips = () => page.evaluate(() => [...document.querySelectorAll('.find-menu [data-do]')].filter(e => e.offsetParent && !/^sign|drop|remove|change|signout/.test(e.getAttribute('data-do')) && !/^(Remove|Change) /.test(e.getAttribute('aria-label') || '')).map(e => (e.innerText || e.getAttribute('aria-label') || '').trim()).filter(Boolean));
  const press = async t => { const el = page.locator('.find-menu [data-do]:not([data-do^="sign"])', { hasText: t }).first(); await el.click({ timeout: 3000 }); };
  /* GIVEN PATHS (--path "A › B › C", repeatable): pressed in order from home, each step checked and its card count said */
  if (PATHS.length) {
    for (const p of PATHS) { await home(); const trail = [];
      for (const t of p.split('›').map(x => x.trim()).filter(Boolean)) { trail.push(t);
        try { await press(t); } catch (e) { report.push({ role: name, where: trail.join(' › '), bad: ['could not press: ' + e.message.split('\n')[0], 'chips here: ' + (await chips().catch(() => [])).join(' | ')] }); break; }
        await check(trail.join(' › ')); }
      const cards = await page.evaluate(() => document.querySelectorAll('.find-card, .card, [data-card]').length).catch(() => -1);
      console.log('path [' + name + '] ' + p + ': ' + cards + ' cards; chips now: ' + (await chips().catch(() => [])).slice(0, 15).join(' | '));
    }
    await ctx.close(); return n;
  }
  const walk = async (trail) => {
    if (trail.length >= DEPTH || n >= CAP) return;
    const list = await chips().catch(() => []);
    for (const t of list.slice(0, 12)) {
      if (n >= CAP) return;
      await home();
      try { for (const s of trail) await press(s); await press(t); } catch (e) { report.push({ role: name, where: trail.concat(t).join(' › '), bad: ['could not press: ' + e.message.split('\n')[0]] }); continue; }
      await check(trail.concat(t).join(' › '));
      await walk(trail.concat(t));
    }
  };
  await home(); await walk([]);
  await ctx.close();
  return n;
}

module.exports = { look };
if (require.main === module) (async () => {
  const browser = await chromium.launch();
  const report = [], count = {};
  for (const r of process.argv.includes('--role') ? [arg('--role')] : Object.keys(ROLES)) count[r] = await role(browser, r, ROLES[r], report);
  await browser.close();
  console.log('site-walk: ' + BASE + ' depth ' + DEPTH + '; screens ' + Object.keys(count).map(k => k + ' ' + count[k]).join(', ') + '; ' + report.length + ' with failures');
  report.forEach(x => console.log('- [' + x.role + '] ' + x.where + '\n    ' + [...new Set(x.bad)].slice(0, 12).join('\n    ')));
})();
