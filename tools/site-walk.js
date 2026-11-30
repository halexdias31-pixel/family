#!/usr/bin/env node
/* @family. — tools/site-walk.js THE SITE, LOOKED AT (owner, 30 Nov: "Claude may look at the site"). Report-only by hand; with --fail (CI) a failure fails the run.
   A headless Chromium (playwright) opens the LIVE site (or `--base http://localhost:PORT/` against a local build) as each role (guest,
   child, parent, tutor, admin: a made-up user in localStorage as tools/lib/jsdom-app.js does, the backend answered with
   tools/lib/payload.json; never real learner data) and walks paths it is not given: every old screen name in
   data/settings/screens-moved.json (Docket, account, settings…), then Find's own tree, pressing every chip of the menu card, to a
   depth of one more than the longest moved path (the deepest the site itself names). At each screen it records only failures:
   page errors and unhandled rejections, failed requests, a visible "Coming soon", an empty block drawn (a box with padding, border or
   background and no content), text overflowing its box or the viewport, text whose painted line starts or ends outside the viewport or a clipping box (rounded corners included), dashed or dotted borders, a chip whose word is cut.
   `--local` answers the site's own files from this working copy. Out: one short report on stdout; a screenshot of each failing screen (deviceScaleFactor 1) in --shots <dir> (default: none). */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const BASE = arg('--base', 'https://atfamily.co.uk/'), SHOTS = arg('--shots', '');
const LOCAL = process.argv.includes('--local');
const PATHS = process.argv.map((a, i) => a === '--path' ? process.argv[i + 1] : null).filter(Boolean);
const PAYLOAD = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/lib/payload.json'), 'utf8'));
/* the fixture answers as a backend that can do what the site asks (shell-load.js NEEDS), so no banner is drawn for the walk's own stand-in */
PAYLOAD.features = [...new Set((PAYLOAD.features || []).concat(['profile:save', 'todo:save']))];
const MOVED = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/screens-moved.json'), 'utf8'));
const DEPTH = 1 + Math.max(...MOVED.map(m => String(m.to).split(':').length - 1));
/* THE CAP IS FIND'S TREE (owner, 30 Nov): every answer js/finder-tags.js counts above DEPTH, in its largest view, plus the named screens and home; --cap overrides. */
const TREE = (() => { try { const F = new Function(fs.readFileSync(path.join(ROOT, 'js/finder-tags.js'), 'utf8') + ';return FINDER_TAGS')();
  return Math.max(0, ...Object.values(F.views || {}).map(v => Object.keys(v).filter(k => (k ? k.split('&').length : 0) < DEPTH)
    .reduce((n, k) => n + ((v[k] && v[k][1]) || []).length, 0))); } catch (e) { return 80; } })();
const CAP = +arg('--cap', TREE + MOVED.length + 1);
const ROLES = {
  guest: null,
  child: { name: 'Walk Child', personId: 'P-WALK-C', role: 'Student', roles: ['student'], token: 'walk', profile: { first_name: 'Walk', last_name: 'Child', handle: 'walkchild', dob_y: '2014', dob_m: '1', dob_d: '1' } },
  parent: { name: 'Walk Parent', personId: 'P-WALK-P', role: 'Client', roles: ['client'], token: 'walk', profile: { first_name: 'Walk', last_name: 'Parent', handle: 'walkparent', dob_y: '1985', dob_m: '1', dob_d: '1' } },
  tutor: { name: 'Walk Tutor', personId: 'P-WALK-T', role: 'Tutor', roles: ['tutor'], token: 'walk', profile: { first_name: 'Walk', last_name: 'Tutor', handle: 'walktutor', dob_y: '1990', dob_m: '1', dob_d: '1' } },
  admin: { name: 'Walk Admin', personId: 'P-WALK-A', role: 'Admin', roles: ['admin'], owner: true, token: 'walk', profile: { first_name: 'Walk', last_name: 'Admin', handle: 'walkadmin', dob_y: '1980', dob_m: '1', dob_d: '1' } },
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
    /* A PATH FIND OFFERED THAT LEADS NOWHERE (owner, 30 Nov): an empty result under chips Find itself drew is a failure, never a message. */
    if (el.children.length === 0 && /none has a page under these chips|^\s*Nothing matches/i.test(el.textContent || '')) say('Find offered a chip that leads to nothing', el);
    if (/dashed|dotted/.test(s.borderTopStyle + s.borderBottomStyle + s.borderLeftStyle + s.borderRightStyle)) say('dashed/dotted border', el);
    if (/^(DIV|SECTION|LI|P|SPAN)$/.test(el.tagName) && !(el.textContent || '').trim() && !el.querySelector('img,svg,canvas,input,textarea,select,video,iframe,button')
      && r.height >= 6 && !el.closest('.loading') && (parseFloat(s.paddingTop) + parseFloat(s.paddingBottom) > 0 || parseFloat(s.borderTopWidth) > 0 || s.backgroundColor !== 'rgba(0, 0, 0, 0)') && !s.backgroundImage.includes('url'))
      say('empty block drawn (' + Math.round(r.height) + 'px, in ' + (el.parentElement ? el.parentElement.tagName.toLowerCase() + '.' + String(el.parentElement.className).trim().split(/\s+/).slice(0, 2).join('.') : '') + ')', el);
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
  /* TEXT CUT BY ITS BOX (owner, 30 Nov: "Nothing matches" and "rayer" lost letters at the left): each text node's painted line boxes
     (Range rects) against the viewport and every ancestor that clips (overflow not visible, or paint containment), rounded corners
     included: a pill radius on a clipping box eats the ends of a line near its top or bottom though the boxes themselves fit. */
  const clips = new Map(), clipOf = el => { if (clips.has(el)) return clips.get(el); const s = getComputedStyle(el);
    const c = (s.overflowX !== 'visible' && !/auto|scroll/.test(s.overflowX)) || /paint|content|strict/.test(s.contain) ? { r: el.getBoundingClientRect(), rad: Math.min(parseFloat(s.borderTopLeftRadius) || 0, el.getBoundingClientRect().height / 2, el.getBoundingClientRect().width / 2), bw: parseFloat(s.borderLeftWidth) || 0 } : null;
    clips.set(el, c); return c; };
  const inside = (x, y, c) => { const L = c.r.left + c.bw, R = c.r.right - c.bw, T = c.r.top + c.bw, B = c.r.bottom - c.bw, k = Math.max(0, c.rad - c.bw);
    if (x < L - 1 || x > R + 1 || y < T - 1 || y > B + 1) return false;
    const cx = x < L + k ? L + k : x > R - k ? R - k : x, cy = y < T + k ? T + k : y > B - k ? B - k : y;
    return (x - cx) ** 2 + (y - cy) ** 2 <= (k + 1) ** 2; };
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let tn;
  while ((tn = tw.nextNode())) {
    const el = tn.parentElement; if (!tn.data.trim() || !el || !shown(el) || el.closest('svg,.scroller,[aria-hidden="true"]')) continue;
    const rg = document.createRange(); rg.selectNodeContents(tn);
    const rects = [...rg.getClientRects()].filter(q => q.width > 1 && q.height > 1); if (!rects.length) continue;
    let cut = rects.some(q => q.left < -1 || q.right > vw + 1);
    for (let p = el.parentElement; p && !cut && p !== document.documentElement; p = p.parentElement) { const c = clipOf(p); if (!c) continue;
      if (/auto|scroll/.test(getComputedStyle(p).overflowY) && c.rad === 0) continue;
      cut = rects.some(q => { const m = q.top + q.height / 2, t = q.top + q.height * .3, b = q.bottom - q.height * .3;
        return [[q.left + 1, m], [q.right - 1, m], [q.left + 1, t], [q.left + 1, b], [q.right - 1, t], [q.right - 1, b]].some(([x, y]) => !inside(x, y, c)); }); }
    if (cut) say('text cut at the edge of its box', el);
  }
  return out;
}

const SAVED = {};
async function role(browser, name, user, report) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(u => { try { localStorage.clear(); if (u) localStorage.setItem('familyUser', JSON.stringify(u)); } catch (e) { /* none */ } }, user);
  await ctx.route(/script\.google(usercontent)?\.com/, (rt) => {
    const rq = rt.request();
    if (rq.method() === 'POST') {
      let b = {}; try { b = JSON.parse(rq.postData() || '{}'); } catch (e) { b = {}; }
      /* THE LESSON COMMENT'S DAY (the flow below): a made-up learner's day by topic, and the comment the walk saved, read back */
      if (b.action === 'history') return rt.fulfill({ contentType: 'application/json', body: JSON.stringify({ success: true, of: b.of, day: b.day, summary: ['3 right and 2 wrong.'],
        items: [{ label: 'Maths · Fractions · Q1', how: 'right' }, { label: 'Maths · Ratio · Q1', how: 'wrong' }],
        topics: [{ topic: 'Fractions', n: 3, right: 3, part: 0, wrong: 0 }, { topic: 'Ratio', n: 2, right: 0, part: 0, wrong: 2 }], comment: SAVED[b.of + '|' + b.day] || '' }) });
      if (b.action === 'item' && b.item === 'lesson_comments') SAVED[b.targetId + '|' + b.day] = String(b.words || '');
      return rt.fulfill({ contentType: 'application/json', body: JSON.stringify({ success: true, items: {}, missing: [] }) });
    }
    /* THE LIVE PUBLIC PAYLOAD (owner, 30 Nov: real data, not the fixture), the made-up user laid over it; --fixture for the old stand-in. */
    return rt.fulfill({ contentType: 'application/json', body: JSON.stringify(REAL ? Object.assign({}, REAL, { features: PAYLOAD.features }) : PAYLOAD) });
  });
  /* --local: the live site's address, every file of it answered from this working copy (a change looked at before it ships, no server) */
  if (LOCAL) await ctx.route(u => u.href.startsWith(BASE), (rt) => { const f = path.join(ROOT, decodeURIComponent(new URL(rt.request().url()).pathname).replace(/\/$/, '/index.html'));
    return fs.existsSync(f) && fs.statSync(f).isFile() ? rt.fulfill({ path: f }) : rt.continue(); });
  const page = await ctx.newPage();
  let errs = [];
  page.on('pageerror', e => errs.push('page error: ' + String(e.message || e).slice(0, 160)));
  page.on('console', m => { if (m.type() === 'error' && /unhandled|Uncaught/i.test(m.text())) errs.push('console: ' + m.text().slice(0, 160)); });
  page.on('requestfailed', r => { if (!/script\.google/.test(r.url())) errs.push('request failed: ' + r.url().replace(BASE, '/').slice(0, 120) + ' (' + ((r.failure() || {}).errorText || '') + ')'); });
  page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(BASE)) errs.push('HTTP ' + r.status() + ': ' + r.url().replace(BASE, '/').slice(0, 120)); });
  let n = 0;
  const check = async (where, named) => {
    await page.waitForTimeout(900);
    const bad = (await page.evaluate(look).catch(e => [{ what: 'could not look: ' + e.message, where: '' }])).map(b => b.what + ' at ' + b.where + (b.text ? ' "' + b.text + '"' : ''));
    const all = errs.concat(named ? bad.filter(b => !/leads to nothing/.test(b)) : bad); errs = [];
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
  /* THE LESSON COMMENT (owner, 30 Nov), as the owner uses it: a learner's day opened, the draft derived from its topics, edited, saved, and
     read back on opening the day again. Admin only; each step that does not hold is a failure in the report. */
  if (name === 'admin') {
    const of = 'P-WALK-LEARNER', day = new Date().toISOString().slice(0, 10), bad = [];
    const open = () => page.evaluate(([o, d]) => { const box = document.querySelector('[data-hist][data-of="' + o + '"]') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'walk-hist' }));
      box.setAttribute('data-hist', '1'); box.setAttribute('data-of', o); histLoad_(o, d); }, [of, day]);
    await open().catch(e => bad.push('could not open the day: ' + e.message)); await page.waitForTimeout(1500);
    const draft = await page.locator('.hist-comment').first().inputValue().catch(() => '');
    if (draft !== 'Today we worked on Fractions and Ratio; strong on Fractions, next step Ratio.') bad.push(`lesson comment draft was "${draft}"`);
    const mine = 'Walk check: fractions solid, ratio next.';
    await page.locator('.hist-comment').first().fill(mine).catch(e => bad.push('could not type the comment: ' + e.message));
    await page.locator('[data-do="hist-comment-save"]').first().click({ timeout: 3000 }).catch(e => bad.push('could not press Save comment: ' + e.message));
    await page.waitForTimeout(800);
    if (SAVED[of + '|' + day] !== mine) bad.push(`the save sent "${SAVED[of + '|' + day] || ''}"`);
    await open().catch(() => {}); await page.waitForTimeout(1500);
    const back = await page.locator('.hist-comment').first().inputValue().catch(() => '');
    if (back !== mine) bad.push(`reopened, the comment read "${back}"`);
    if (bad.length) report.push({ role: name, where: 'lesson comment', bad }); else console.log('flow [admin] lesson comment: draft, edit, save, read back');
    await home();
  }
  /* THE SCREENS THE SITE NAMES (Docket, account, settings…) */
  for (const m of MOVED) {
    if (n >= CAP) break;
    await page.evaluate(s => { try { go(s); } catch (e) { /* named in the report by the check */ } }, m.screen).catch(() => {});
    await check(m.screen + ' → ' + m.to, true); /* an old screen's name is no chip Find offered */
  }
  /* FIND'S OWN TREE: each chip of the menu card, path replayed from home, to DEPTH */
  const chips = () => page.evaluate(() => [...document.querySelectorAll('.find-menu [data-do]')].filter(e => e.offsetParent && !/^sign|drop|remove|change|signout/.test(e.getAttribute('data-do')) && !/^(Remove|Change) /.test(e.getAttribute('aria-label') || '')).map(e => (e.innerText || e.getAttribute('aria-label') || '').trim()).filter(Boolean));
  /* only a chip on screen, the exact name before a name containing it (a hidden or longer chip took the click and timed out, 30 Nov) */
  const press = async t => { const all = page.locator('.find-menu [data-do]:not([data-do^="sign"]):visible'), ex = all.filter({ hasText: new RegExp('^\\s*' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$') });
    await ((await ex.count()) ? ex : all.filter({ hasText: t })).first().click({ timeout: 5000 }); };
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
let REAL = null;
/* THE LIVE PUBLIC PAYLOAD, read once as a guest's phone reads it (the site's own GET to the backend), or null (the fixture then). */
async function realPayload() {
  if (process.argv.includes('--fixture')) return null;
  try {
    const src = fs.readdirSync(path.join(ROOT, 'js')).map(f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).join('\n');
    const api = (/https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec/.exec(src) || [])[0];
    const d = api && await (await fetch(api)).json();
    return d && d.kinds ? d : null;
  } catch (e) { return null; }
}
if (require.main === module) (async () => {
  const browser = await chromium.launch();
  REAL = await realPayload();
  console.log('site-walk: data ' + (REAL ? 'the live public payload' : 'the fixture'));
  const report = [], count = {};
  for (const r of process.argv.includes('--role') ? [arg('--role')] : Object.keys(ROLES)) count[r] = await role(browser, r, ROLES[r], report);
  await browser.close();
  console.log('site-walk: ' + BASE + ' depth ' + DEPTH + '; screens ' + Object.keys(count).map(k => k + ' ' + count[k]).join(', ') + '; ' + report.length + ' with failures');
  report.forEach(x => console.log('- [' + x.role + '] ' + x.where + '\n    ' + [...new Set(x.bad)].slice(0, 12).join('\n    ')));
  /* `--fail` (the Site walk workflow, owner 30 Nov: no check by hand): any failure fails the run, which files an issue. */
  if (process.argv.includes('--fail') && report.length) process.exitCode = 1;
})();
