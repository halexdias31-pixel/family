/* @family. — tools/checks/sessions-walk.js A WALK'S MADE-UP ACCOUNT NEVER GROWS THE SESSIONS' STORE (31 Dec: live, User Properties at ~400
   keys and growing every walk run, each sign-up's session left behind; every property write on the store slower, the sign-in's included):
   backend/booking.gs authNewSession_ keeps a session of a row came_from SWEEP_CAME in the script cache, for CORE_.cacheS, never a property;
   authWhoIs_ still knows it; a real account's session is still a property (no timeout, owner 9 Dec). The sign-in's held event row is
   still written. Planted: the walk's session written as a property. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '../..');
const fn = (t, name) => { const m = new RegExp('function ' + name + '\\([\\s\\S]*?\\n\\}').exec(t); return m ? m[0] : ''; };
const B = () => fs.readFileSync(path.join(ROOT, 'backend/booking.gs'), 'utf8');
function faults(plant) {
  const src = (plant && plant.booking) || B();
  const names = ['authSessionKey_', 'authWalkRow_', 'authWalkKey_', 'authWalkCache_', 'authNewSession_', 'authWhoForget_', 'authWhoIs_'], parts = names.map(n => fn(src, n));
  if (parts.some(p => !p)) return ['backend/booking.gs has no ' + names.filter((n, i) => !parts[i]).join(', ')];
  const store = {}, cache = {}, ttl = {};
  const props = { getProperty: k => (k in store ? store[k] : null), setProperty: (k, v) => { store[k] = v; }, deleteProperty: k => { delete store[k]; }, setProperties: o => Object.assign(store, o), getProperties: () => Object.assign({}, store) };
  const walk = { personId: 'P-W1', came_from: 'sweep-test' }, real = { personId: 'P-R1', came_from: '' }, PEOPLE = [walk, real];
  const ctx = { _cache: {}, S: x => (x == null ? '' : String(x)), N: x => Number(x) || 0, JSON, Object, Math, Date, SWEEP_CAME: 'sweep-test', colName_: k => (k === 'cameFrom' ? 'came_from' : k),
    authSessions_: () => props, authDigest_: t => 'd' + t, authClearThrottle_: () => {}, pidOf_: r => r.personId, relationsOf_: () => ({}), readKind_: () => ({ rows: PEOPLE }),
    CacheService: { getScriptCache: () => ({ put: (k, v, s) => { cache[k] = v; ttl[k] = s; }, get: k => (k in cache ? cache[k] : null), remove: k => { delete cache[k]; }, getAll: ks => Object.fromEntries(ks.filter(k => k in cache).map(k => [k, cache[k]])), putAll: (o, s) => Object.keys(o).forEach(k => { cache[k] = o[k]; ttl[k] = s; }), removeAll: ks => ks.forEach(k => { delete cache[k]; }) }) },
    ScriptApp: { newTrigger: () => ({ timeBased: () => ({ after: () => ({ create: () => {} }) }) }), getProjectTriggers: () => [], deleteTrigger: () => {} }, scriptProps_: () => props, fitProperty_: q => JSON.stringify(q), eventQueueFlush_: () => 0, SHARED_SETTINGS: { safety: { google: { propertyValueBytes: 9000 } } },
    CORE_: { cacheS: 21600 }, SIGN_IN_WRITES_: null, Utilities: { getUuid: (() => { let n = 0; return () => 'u' + (++n); })(), newBlob: x => ({ getBytes: () => Buffer.from(String(x)) }) } };
  vm.createContext(ctx);
  const key = require('./sessions-kept.js').secretKeySrc(); /* (the one secret maker, read where sessions-kept reads it) */
  try { vm.runInContext(key + '\n' + parts.join('\n') + '\n' + require('../lib/sessions-vm.js').src() + '\nauthSessions_ = () => __P;', Object.assign(ctx, { __P: props })); } catch (e) { return ['the session code does not run: ' + e.message]; }
  const out = [];
  ctx.SIGN_IN_WRITES_ = { rows: [{ r: 1 }] }; const tw = ctx.authNewSession_(null, walk); ctx.sessionsPersist();
  if (Object.keys(store).some(k => k.indexOf('AUTH_S_') === 0)) out.push("a walk account's session was written as a property: every walk run grows the sessions' store");
  if (!Object.keys(cache).length || Object.keys(ttl).filter(k => /^AUTH_C_/.test(k)).some(k => !(ttl[k] > 0 && ttl[k] <= 21600))) out.push("a walk account's session is not kept in the script cache with an end");
  if (store.EVENT_QUEUE !== JSON.stringify([{ r: 1 }])) out.push("the walk sign-in's held event row was not written");
  ctx._cache = {}; const who = ctx.authWhoIs_(tw); if (!who || who.personId !== walk.personId) out.push("a walk account's cached session is not known by authWhoIs_");
  ctx._cache = {}; const tr = ctx.authNewSession_(null, real); ctx.sessionsPersist();
  if (!Object.keys(store).some(k => k.indexOf('AUTH_S_') === 0)) out.push("a real account's session is no longer a property (it must last until Sign out)");
  ctx._cache = {}; const w2 = ctx.authWhoIs_(tr); if (!w2 || w2.personId !== real.personId) out.push("a real account's session is not known");
  return out;
}
module.exports = { fail: "a walk's made-up account grows the sessions' store", pass: "a walk account's session is kept in the cache, a real one's as a property",
  run: (t, tr, p) => faults(p),
  breaks: [{ what: "the walk's session written as a property", booking: B().replace('if (authWalkRow_(r)) {', 'if (false) {') }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('sessions-walk: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('sessions-walk: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('sessions-walk: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
