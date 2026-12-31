/* @family. — tools/checks/signed-in-cost.js THE SIGNED-IN OPEN IS ONE ROUND TRIP, AND STAYS CHEAP (owner, 10 Dec: signed in, the site was
   slow: the PIN answered, then a second Apps Script request, about 2.6 s each before any work, brought the payload). On an owner-shaped
   made-up Ledger (tools/signed-in-cost.mjs): the sign-in reply carries the signed-in payload, for that person, with both its asks
   (docket:fetch, video:fetch), so the page asks nothing more (requests after the PIN: 0); and the whole takes at most SHEET_CALLS sheet calls.
   tools/live-check.js says the same live (requests and seconds). Planted: no payload on the reply. because: should.now */
'use strict';
const path = require('path'), { spawnSync } = require('child_process');
const SHEET_CALLS = 8, AGAIN_CALLS = 3, /* 28 Dec: 9 and 4 -> 8 and 3, measured (sign-in slowdown fix) */ ANSWERS_KB = 73; /* 13 Dec: 124 -> 73 KB, answers grouped by mark, times in base 36 (wire 3) */
/* EVERY PROPERTY, CACHE, LOCK, TRIGGER AND DRIVE CALL (10 Dec, sign-in profile: 15 s live; the same token, generation and stamp were each
   asked again by the payload and every ask): the first sign-in, and the next one, the payload kept. Lower them as they fall; never raise. */
/* PROPERTY WRITES (30 Dec, run 52800506474: each 6-8.6 s live on a crowded store): the first sign-in, and the next. Never raise. */
const PROP_WRITES = 2, AGAIN_PROP_WRITES = 0; /* 31 Dec: 3 and 1 -> 2 and 0, the session and its event row written off the request (sessions-cache.gs) */ /* 31 Dec: 4 and 2 -> 3 and 1, the queued event row written with the session in one (constants.gs SIGN_IN_WRITES_) */ /* 30 Dec, measured: the session and the queued event row; the first also the payload counter */
const SERVICE_CALLS = 58, AGAIN_SERVICE_CALLS = 32; /* 31 Dec: 59 and 36 -> 58 and 32, the session in the cache, its property later (sessions-cache.gs) */ /* 28 Dec: 59 and 36 once the kept payload is keyed on the payload counter alone (core.gs payloadWrote_), not the Ledger file's time */ /* 28 Dec: 61 and 39 once a sign-in no longer reads every session to sweep (booking.gs authSessionsPrune_, with the accounts expiry) */ /* 27 Dec: 64 and 42 once the script cache is asked of the service once a run (core.gs payloadCache_; measured 62 and 41); 13 Dec: 81 and 45 once the Docket read stopped reading selection rows (no-select); 10 Dec: 4,000 answers 233 KB before the short wire form, 140 after; no setup status on the payload */
/* CELLS READ AND BYTES SENT (13 Dec, instant): the cold sign-in read 29,170 cells (the answers' whole tab) and sent 142 KB; signing in again
   read 1,149. A ratchet: lower them as they fall, never raise. */
const CELLS = 13163, AGAIN_CELLS = 1150, REPLY_KB = 91; /* 142 -> 91 KB, wire 3; cells 29,170 -> 13,171 once only the person's answer rows are read (core.gs storeEventsOf_) */ /* 15 Dec: sheet calls 11 -> 9 and again 5 -> 4 once a payload build reads the store tab whole (core.gs storeImg_); 7 cells more again, in one call fewer */
const _SHEET = 11; /* 10 Dec, cold cache: 11 in one request (before: 5 for the PIN, then 10 for the payload, in two) */
const PLANTS = { nopayload: 'signInWithPayload_ = (b, a, o) => o;', longwire: 'entrysWire_ = s => s;',
  /* the sign-in's own event row counted as a new Ledger again: every kept payload thrown away by each sign-in */
  stamp: 'ledgerOwnWrite_ = function () {};',
  /* the token looked up again by every ask */
  /* nothing kept in CacheService: the answers' whole tab read again by every sign-in (the cells limit's planted break) */
  wholeTab: 'cacheGet_ = () => null;',
  /* every person's payload kept under one key (A then B: B is sent A's) */
  /* every person's asks (their Docket) kept under one key */
  asksOneKey: 'const __ak = asksKey_; asksKey_ = () => __ak("");',
  oneKey: 'const __pk = payloadKey_; payloadKey_ = (p, v) => __pk(p, "");',
  /* one more property write per sign-in */
  twoWrites: 'const __ns = authNewSession_; authNewSession_ = function (t, r) { authSessions_().setProperty("AUTH_X", "1"); return __ns(t, r); };',
  whoAgain: 'authWhoForget_(); const __w = authWhoIs_; authWhoIs_ = function (t) { authWhoForget_(); return __w(t); };' };
function measure(plant) {
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'signed-in-cost.mjs')].concat(plant ? ['--plant', PLANTS[plant]] : []), { encoding: 'utf8', timeout: 120000 });
  try { return JSON.parse(r.stdout); } catch (e) { return { error: (r.stderr || r.stdout || '').slice(-400) }; }
}
function faults(plant) {
  const m = measure(plant), out = [];
  if (m.error) return ['the measure did not run: ' + m.error];
  if (process.env.SIGNED_COST_SHOW) console.log('signed-in-cost ' + (plant || 'plain') + ': ' + JSON.stringify(m));
  if (!m.signedIn) out.push('the owner-shaped account did not sign in');
  if (!m.payload || !m.forMe) out.push('the sign-in reply did not carry the signed-in payload: the page needs a second request');
  else if (['docket:fetch', 'video:fetch'].some(k => m.asks.indexOf(k) === -1)) out.push('the payload on the sign-in reply lacks its asks: ' + m.asks.join(', '));
  if (m.calls > SHEET_CALLS) out.push('sign-in and its payload took ' + m.calls + ' sheet calls (at most ' + SHEET_CALLS + ')');
  if (m.againCalls > AGAIN_CALLS) out.push('signing in again (caches warm) took ' + m.againCalls + ' sheet calls (at most ' + AGAIN_CALLS + ')');
  if (!m.againKept) out.push('signing in again built the payload again: the first sign-in\'s kept copy was thrown away (its own event row read as a new Ledger?)');
  if (m.svc > SERVICE_CALLS) out.push('sign-in and its payload took ' + m.svc + ' property, cache and other service calls (at most ' + SERVICE_CALLS + ')');
  if (m.againSvc > AGAIN_SERVICE_CALLS) out.push('signing in again took ' + m.againSvc + ' property, cache and other service calls (at most ' + AGAIN_SERVICE_CALLS + ')');
  if (m.pw > PROP_WRITES) out.push('sign-in and its payload made ' + m.pw + ' property writes (at most ' + PROP_WRITES + ')');
  if (m.againPw > AGAIN_PROP_WRITES) out.push('signing in again made ' + m.againPw + ' property writes (at most ' + AGAIN_PROP_WRITES + ')');
  if (m.answersKb > ANSWERS_KB) out.push('the owner-shaped answers are ' + m.answersKb + ' KB on the payload (at most ' + ANSWERS_KB + ')');
  if (m.cells > CELLS) out.push('sign-in read ' + m.cells + ' cells (at most ' + CELLS + ')');
  if (m.againCells > AGAIN_CELLS) out.push('signing in again read ' + m.againCells + ' cells (at most ' + AGAIN_CELLS + ')');
  if (m.kb > REPLY_KB) out.push('the sign-in reply is ' + m.kb + ' KB (at most ' + REPLY_KB + ')');
  if (m.leak) out.push('A then B on warm caches: ' + m.leak);
  if (m.setupKb) out.push('the setup status rides on the payload again (' + m.setupKb + ' KB): no screen reads it');
  return out;
}
module.exports = {
  fail: 'signing in is not one round trip that carries the payload, or it reads the sheet more than it should',
  pass: 'signing in is one request that carries the payload and its asks, within ' + SHEET_CALLS + ' sheet calls on an owner-shaped Ledger',
  run: (read, tracked, plant) => faults(plant && plant.p),
  breaks: [{ what: 'no payload on the sign-in reply', p: 'nopayload' }, { what: 'answers sent in the long form', p: 'longwire' },
    /* 'stamp' retired 21 Dec: a sign-in writes no Ledger row now (its event row is queued, core.gs recordEvent_ `later`) */ { what: 'the token looked up again by every ask', p: 'whoAgain' }, { what: 'one more property write per sign-in', p: 'twoWrites' },
    { what: 'the answers\' whole tab read on every sign-in', p: 'wholeTab' }, { what: 'every payload kept under one key', p: 'oneKey' }, { what: 'every person\'s Docket kept under one key', p: 'asksOneKey' }],
};
if (require.main === module) { const f = faults(process.argv[2]); f.forEach(x => console.error('signed-in-cost: ' + x)); console.log('signed-in-cost: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
