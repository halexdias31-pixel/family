/* @family. — tools/checks/sessions-kept.js A SIGNED-IN DEVICE STAYS SIGNED IN UNTIL SIGN OUT (owner, 11 Dec: any number of devices at once, no
   expiry; 13 Dec: his iPhone's home-screen app asked for the PIN on every open). The backend's own session code (backend/booking.gs
   authNewSession_, authSessionsDoomed_, authWhoIs_) is run against a made-up property store: one account signs in on ten devices, then every
   device cold-opens with its stored token and must still be known (a known token is what keeps js/store.js from asking for the PIN again).
   A failed property read (a Google blip) throws ("couldn't check"), never answers nobody.
   Planted: a failed read answered as nobody; the 8 Dec cap of three sessions per account; a sweep that drops sessions by age. because: persons */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '../..');
const fn = (t, name) => { const m = new RegExp('function ' + name + '\\([\\s\\S]*?\\n\\}').exec(t); return m ? m[0] : ''; };
function faults(plant) {
  const src = (plant && plant.booking) || fs.readFileSync(path.join(ROOT, 'backend/booking.gs'), 'utf8');
  const parts = ['authSessionKey_', 'authNewSession_', 'authSessionsDoomed_', 'authWhoForget_', 'authWhoIs_', 'authSessionsPrune_'].map(n => [n, fn(src, n)]);
  const missing = parts.filter(p => !p[1]).map(p => p[0]);
  if (missing.length) return ['backend/booking.gs has no ' + missing.join(', ')];
  const store = {}, uid = { n: 0 };
  const props = { getProperties: () => Object.assign({}, store), getProperty: k => (k in store ? store[k] : null),
    setProperty: (k, v) => { store[k] = v; }, deleteProperty: k => { delete store[k]; },
    setProperties: (o, only) => { if (only) Object.keys(store).forEach(k => { delete store[k]; }); Object.assign(store, o); } };
  let clock = 1e12;
  const me = { personId: 'P-T1' };
  const ctx = { _cache: {}, AUTH: {}, S: x => (x == null ? '' : String(x)), N: x => Number(x) || 0, Date: { now: () => (clock += 86400000) },
    JSON, Object, Math, Infinity, DELETED_F: 'deleted', authProps_: () => props, authSessions_: () => props, withWriteLock_: f => f(), authDigest_: t => 'd' + t, authClearThrottle_: () => {}, timed_: (n, f) => f(),
    pidOf_: r => r.personId, relationsOf_: () => ({}), readKind_: () => ({ rows: [me] }), Utilities: { getUuid: () => 'u' + (++uid.n) } };
  vm.createContext(ctx);
  const key = (/^function secretKey_\(\)[^\n]*/m.exec(fs.readFileSync(path.join(ROOT, 'backend/constants.gs'), 'utf8')) || [''])[0]; /* the one secret maker (constants.gs) */
  try { vm.runInContext(key + '\n' + parts.map(p => p[1]).join('\n') + '\nauthSessions_ = () => authProps_(); withWriteLock_ = f => f();', ctx); } catch (e) { return ['the session code does not run: ' + e.message]; }
  const tokens = [];
  for (let i = 0; i < 10; i++) { ctx._cache = {}; tokens.push(ctx.authNewSession_(null, me)); }
  /* and the accounts' expiry runs (authSessionsPrune_), a live account's sessions all kept */
  ctx._cache = {}; ctx.authSessionsPrune_([me]);
  /* and years of cold opens later, each device opens again with its stored token */
  const lost = tokens.filter(tk => { ctx._cache = {}; const who = ctx.authWhoIs_(tk); return !who || who.personId !== me.personId; });
  /* A FAILED READ (a Google blip) must not say "nobody": it throws, and the phone retries. */
  const real = props.getProperty; props.getProperty = () => { throw new Error('blip'); }; ctx._cache = {};
  let blip = 'nobody'; try { blip = ctx.authWhoIs_(tokens[0]) ? 'known' : 'nobody'; } catch (e) { blip = 'thrown'; }
  props.getProperty = real;
  if (blip !== 'thrown') return ['a failed session read answered "' + blip + '" (backend/booking.gs authWhoIs_ must throw, so the session is never ended by a blip)'];
  return lost.length ? [lost.length + ' of 10 devices signed in to one account were signed out by the others (backend/booking.gs authNewSession_ must end no other session)'] : [];
}
const B = () => fs.readFileSync(path.join(ROOT, 'backend/booking.gs'), 'utf8');
module.exports = { fail: 'a signed-in device can be signed out without Sign out', pass: 'ten devices on one account all stay signed in, opened again later',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'a cap of three sessions per account', booking: B().replace('Date' + '.now(), Infinity)', 'Date' + '.now(), 2)') },
    { what: 'a failed read answered as nobody', booking: B().replace("throw new Error('session-unchecked: ' + err);", 'return null;') },
    { what: 'a sweep by age', booking: B().replace("if (!v || !S(v.id)) { out.push(k); return; }", "if (!v || !S(v.id) || now - N(v.made) > 5 * 86400000) { out.push(k); return; }") }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('sessions-kept: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('sessions-kept: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('sessions-kept: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
