/* @family. — tools/checks/sessions-cache.js A SIGN-IN NEVER WAITS ON THE PROPERTIES STORE, AND NO SESSION IS LOST OR KEPT WRONGLY (31 Dec: live,
   the session's one property write took 9.4 s and 8.8 s right after a deploy). backend/sessions-cache.gs on stand-ins: a sign-in writes no
   property and books one run; the session is known at once from the cache; the run writes it as a property with the sign-in's event row;
   the cache long gone, it is still known (lasting); a session signed out before the run is never written; one whose pending entry was lost
   is listed again by its next request and written by the next run; two sign-ins in the same moment never clobber each other's entry. because: should.now+should.safe */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '../..'), SV = require('../lib/sessions-vm.js');
const fn = (t, name) => { const m = new RegExp('function ' + name + '\\([\\s\\S]*?\\n\\}').exec(t); return m ? m[0] : ''; };
function faults(plant) {
  const B = fs.readFileSync(path.join(ROOT, 'backend/booking.gs'), 'utf8'), cs = (plant && plant.cache) || SV.src();
  const names = require('../lib/sessions-vm.js').NAMES, parts = names.map(n => fn(B, n));
  const store = {}, writes = [];
  const props = { getProperty: k => (k in store ? store[k] : null), setProperty: (k, v) => { writes.push(k); store[k] = v; }, deleteProperty: k => { delete store[k]; }, setProperties: o => { writes.push(Object.keys(o).join(',')); Object.assign(store, o); }, getProperties: () => Object.assign({}, store) };
  const CF = SV.cacheFake(), me = { personId: 'P-1' }, PEOPLE = [me];
  const ctx = { _cache: {}, S: x => (x == null ? '' : String(x)), N: x => Number(x) || 0, JSON, Object, Math, Date, Array, String, colName_: k => k, authDigest_: t => String(t).slice(-1) + t, authClearThrottle_: () => {},
    pidOf_: r => r.personId, relationsOf_: () => ({}), readKind_: () => ({ rows: PEOPLE }), CacheService: CF.CacheService, ScriptApp: CF.ScriptApp, CORE_: { cacheS: 21600 }, SIGN_IN_WRITES_: null,
    scriptProps_: () => props, fitProperty_: q => JSON.stringify(q), eventQueueFlush_: () => 0, SHARED_SETTINGS: require('../lib/sessions-vm.js').shared(),
    Utilities: { getUuid: (() => { let n = 0; return () => 'u' + (++n); })(), newBlob: x => ({ getBytes: () => Buffer.from(String(x)) }) } };
  vm.createContext(ctx);
  try { vm.runInContext(require('./sessions-kept.js').secretKeySrc() + '\n' + parts.join('\n') + '\n' + cs + '\nauthSessions_ = () => __P;', Object.assign(ctx, { __P: props })); } catch (e) { return ['the session code does not run: ' + e.message]; }
  const out = [], known = t => { ctx._cache = {}; const w = ctx.authWhoIs_(t); return !!w && w.personId === me.personId; };
  ctx.SIGN_IN_WRITES_ = { rows: [{ e: 1 }] }; ctx._cache = {}; const t1 = ctx.authNewSession_(null, me);
  if (writes.length) out.push('a sign-in wrote the properties store itself (' + writes.join('; ') + '): it waits on every other run writing there');
  if (CF.booked.length !== 1) out.push('a sign-in booked ' + CF.booked.length + ' runs to write its session (one)');
  if (!known(t1)) out.push('a new session is not known at once (its cached copy)');
  ctx.sessionsPersist();
  if (!store[ctx.authSessionKey_(t1)]) out.push('the run did not write the session as a property');
  if (store.EVENT_QUEUE !== JSON.stringify([{ e: 1 }])) out.push("the run did not write the sign-in's event row");
  CF.lapse(); if (!known(t1)) out.push('the cache gone, the session is no longer known (it must last until Sign out)');
  /* signed out before the run: never written */
  ctx._cache = {}; const t2 = ctx.authNewSession_(null, me); ctx.sessForget_(t2); ctx.sessionsPersist();
  if (store[ctx.authSessionKey_(t2)]) out.push('a session signed out before the run was written anyway (signed in again for good)');
  /* its pending entry lost: its next request lists it again */
  ctx._cache = {}; const t3 = ctx.authNewSession_(null, me); Object.keys(CF.store).filter(k => /^sess:pending/.test(k)).forEach(k => delete CF.store[k]);
  known(t3); ctx.sessionsPersist();
  if (!store[ctx.authSessionKey_(t3)]) out.push('a session whose pending entry was lost is never written (it ends when the cache does)');
  /* two sign-ins in the same moment (each read the pending store before the other wrote): other slots, neither entry lost */
  const pend = () => Object.keys(CF.store).filter(k => /^sess:pending/.test(k)), before = {}; pend().forEach(k => { before[k] = CF.store[k]; });
  ctx._cache = {}; const t4 = ctx.authNewSession_(null, me); ctx._cache = {}; const t5 = ctx.authNewSession_(null, me);
  const slot5 = vm.runInContext('SESS_C_.slotOf', ctx)(ctx.authSessionKey_(t5)), mine = JSON.parse(CF.store[slot5]).slice(-1); CF.store[slot5] = JSON.stringify(JSON.parse(before[slot5] || '[]').concat(mine));
  ctx.sessionsPersist();
  if (!store[ctx.authSessionKey_(t4)] || !store[ctx.authSessionKey_(t5)]) out.push('two sign-ins in the same moment: one pending entry clobbered by the other (each session keeps its own slot)');
  return out;
}
const CS = () => SV.src();
module.exports = { fail: 'a sign-in waits on the properties store, or a session is lost or kept after Sign out', pass: "a sign-in's session is cached at once and written lasting off the request",
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'the run writes a session signed out meanwhile', cache: CS().replace('if (x.k && c.get(SESS_C_.keyOf(x.k)) != null)', 'if (x.k)') },
    { what: 'a lost pending entry never listed again', cache: CS().replace("if (v != null && !/\"walk\":1/.test(v)", 'if (false') },
    { what: 'every pending entry in one slot', cache: CS().replace("slotOf: k => 'sess:pending:' + (String(k).charAt('AUTH_S_'.length) || Utilities.getUuid().charAt(0))", "slotOf: k => 'sess:pending:A'") },
    { what: 'the session written as a property on the request', cache: CS().replace("function sessPut_(token, k, v, rows) {", 'function sessPut_(token, k, v, rows) { authSessions_().setProperty(k, v);') }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('sessions-cache: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('sessions-cache: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('sessions-cache: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
