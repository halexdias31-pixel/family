#!/usr/bin/env node
/* @family. — tools/version-one.js ONE VERSION, ONE CLEAN LOAD, NEVER A LOOP (owner, 1 Dec). Runs index.html's versionCheck_ block
   in a sandbox through every mismatch (page behind, bundle from an old edge copy, both, the new page not yet served, stamp.txt
   unreachable, a bfcache return) and fails if any ends in more than one navigation, a navigation loop, or silence where a screen
   would otherwise spin. Also holds tools/build-stamp.js's seal to stopping a mismatched bundle before its code runs. because: once */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const m = /<<version>>[\s\S]*?\*\/\n([\s\S]*?)\n\s*\/\* <<\/version>> \*\//.exec(html);
const fail = [];
if (!m) { console.error('version-one: index.html has no <<version>> … <</version>> block'); process.exit(1); }
/* NOTHING ELSE IN index.html MOVES THE PAGE: one resolver decides. */
const outside = html.replace(m[0], '');
if (/location\.(replace|reload|assign)\(|location\.href\s*=/.test(outside.replace(/if \(had\) location\.reload\(\)/, ''))) fail.push('index.html moves the page outside versionCheck_');

async function run(name, o) {
  const navs = [], timers = [], store = {};
  let search = o.search || '';
  const doc = { visibilityState: 'visible', getElementById: () => ({}), addEventListener: () => {} };
  const win = { addEventListener: () => {} };
  const ctx = {
    BUILD_STAMP: o.page, document: doc, sessionStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } },
    location: { protocol: 'https:', pathname: '/', hash: '', get search() { return search; }, replace: u => navs.push(u) },
    setTimeout: (f) => timers.push(f),
    fetch: u => (o.down ? Promise.reject(new Error('offline')) : Promise.resolve({ ok: true, text: () => Promise.resolve(
      /^stamp\.txt/.test(u) ? o.live + '\n' : "var BUILD_STAMP = '" + (o.served ? o.served() : o.live) + "';") })),
  };
  ctx.window = ctx; ctx.addEventListener = win.addEventListener; vm.createContext(ctx);
  vm.runInContext(m[1], ctx);
  if (o.bundle) ctx.versionCheck_(o.bundle);
  const flush = async () => { for (let i = 0; i < 40; i++) { await new Promise(r => setImmediate(r)); const t = timers.shift(); if (t) t(); } };
  await flush();
  /* COMING BACK: the same page asks again (visibility, pageshow) — and a navigation already made is not made again. */
  for (let i = 0; i < 3; i++) { ctx.versionCheck_(''); if (o.bundle) ctx.versionCheck_(o.bundle); await flush(); }
  const r = o.expect(navs, ctx.VERSION_SAID);
  if (r !== true) fail.push(name + ': ' + r + ' (navigations ' + JSON.stringify(navs) + ', said ' + JSON.stringify(ctx.VERSION_SAID) + ')');
}

(async () => {
  const A = 'aaaaaaaaaaaa', B = 'bbbbbbbbbbbb';
  await run('current page, current bundles', { page: A, live: A, bundle: A, expect: n => n.length === 0 || 'moved' });
  await run('page behind live', { page: A, live: B, expect: n => (n.length === 1 && /v=bbbbbbbbbbbb/.test(n[0])) || 'not exactly one clean load' });
  await run('old page, new bundle (the phone)', { page: A, live: B, bundle: B, expect: n => (n.length === 1 && /v=bbbbbbbbbbbb/.test(n[0]) && !/stale/.test(n[0])) || 'not exactly one clean load' });
  await run('arrived, but the browser served the old page again', { page: A, live: B, search: '?v=' + B, bundle: B,
    expect: (n, s) => { return n.length <= 1 && (n.length === 0 || !!s || 'no reason') || 'loop'; } });
  let k = 0;
  await run('new page not yet served at the fresh address', { page: A, live: B, bundle: B, served: () => (++k > 3 ? B : A),
    expect: n => (n.length === 1) || 'not exactly one load once it is served' });
  await run('current page, bundle from an old edge copy', { page: B, live: B, bundle: A,
    expect: (n, s) => (n.length === 1 && /stale=1/.test(n[0])) || 'not one fresh ask' });
  await run('old edge copy, third time', { page: B, live: B, bundle: A, search: '?stale=3',
    expect: (n, s) => (n.length === 0 && !!s) || 'moved again or said nothing' });
  await run('stamp.txt unreachable, bundle mixed', { page: A, live: B, bundle: B, down: true,
    expect: (n, s) => (n.length === 0 && !!s) || 'spinner without a reason' });

  /* THE SEAL STOPS A MISMATCHED BUNDLE BEFORE ITS CODE. */
  const { sealLine_ } = require('./build-stamp.js');
  const ran = [], c = { window: {}, ran };
  c.window.BUILD_STAMP = A; c.window.versionCheck_ = s => ran.push('asked ' + s); c.versionCheck_ = c.window.versionCheck_; vm.createContext(c);
  try { vm.runInContext(sealLine_(B) + "ran.push('code');", c); } catch (e) { /* the stop */ }
  if (ran.join() !== 'asked ' + B) fail.push('seal: a bundle under another page ran (' + ran.join() + ')');
  c.window.BUILD_STAMP = B; ran.length = 0; vm.runInContext(sealLine_(B) + "ran.push('code');", c);
  if (ran.join() !== 'code') fail.push('seal: a matching bundle did not run');

  /* STORED STATE CARRIES ITS VERSION: data.js drops `build: true` keys when the stamp differs. */
  const data = fs.readFileSync(path.join(ROOT, 'js/data.js'), 'utf8');
  if (!/function keepBuild_\(\)/.test(data) || !/'payload:kept': \{[^}]*build: true/.test(data)) fail.push('data.js: stored state is not dropped on a new build');

  if (fail.length) { console.error('version-one:\n  ' + fail.join('\n  ')); process.exit(1); }
  console.log('version-one: ok (8 mismatches each end in one clean load or a reason; the seal stops a mixed bundle)');
})();
