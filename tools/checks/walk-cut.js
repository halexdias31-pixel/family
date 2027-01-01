/* @family. — tools/checks/walk-cut.js THE WALK'S OWN CUT REQUESTS ARE NOT PAGE ERRORS, AND NOTHING ELSE IS LEFT OUT (tools/lib/walk-cut.js): live,
   31 Dec, WebKit named every fetch the walk's navigation cancelled "… due to access control checks". A cancelled address and a worker closed
   just after a navigation are left out; the same error for an address never cancelled, a worker closed long after, and any other error are kept.
   Planted: every access-control error left out. because: should.now */
'use strict';
const PLANTS = { all: t => t.replace('return cut.has(bare(a[1])) || since <= grace;', 'return true;') };
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0); let t = read('tools/lib/walk-cut.js'); if (plant) t = PLANTS[plant](t);
  const m = { exports: {} }; new Function('module', 'require', t)(m, require); const { cutOwn } = m.exports, cut = new Set(['site.example/data/q/a.json?t=1']), out = [], SW = 'Service Worker' + ' context closed';
  if (!cutOwn('/site.example/data/q/a.json?t=1 due to access control checks.', cut, 9e9, 2000)) out.push('a request the navigation cancelled counted as the page\'s error');
  if (cutOwn('/site.example/data/q/b.json?t=1 due to access control checks.', cut, 9e9, 2000)) out.push('an access-control error on a request never cancelled, long after a navigation, left out');
  if (!cutOwn('/site.example/data/q/c.json?t=1 due to access control checks.', cut, 300, 2000)) out.push('an access-control error just after a navigation counted as the page\'s error');
  if (!cutOwn(SW, cut, 500, 2000)) out.push('a worker closed just after a navigation counted as the page\'s error');
  if (cutOwn(SW, cut, 60000, 2000)) out.push('a worker closed long after any navigation left out');
  if (cutOwn('ReferenceError: go is not defined', cut, 0, 2000)) out.push('an ordinary page error left out');
  return out; }
module.exports = { run, fail: 'the walk counts its own cut requests as page errors, or leaves out real ones', pass: 'only the navigation\'s own cut requests are left out of a screen\'s errors', breaks: [{ what: 'every access-control error left out', p: 'all' }] };
