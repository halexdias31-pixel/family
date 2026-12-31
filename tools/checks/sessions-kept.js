/* @family. — tools/checks/sessions-kept.js A SIGNED-IN DEVICE STAYS SIGNED IN UNTIL SIGN OUT (owner, 11 Dec: any number of devices at once, no
   expiry; 13 Dec: his iPhone's home-screen app asked for the PIN on every open). The backend's own session code (backend/booking.gs
   authNewSession_, authSessionsDoomed_, authWhoIs_) is run against a made-up property store: one account signs in on ten devices, then every
   device cold-opens with its stored token and must still be known (a known token is what keeps js/store.js from asking for the PIN again).
   A failed property read (a Google blip) throws ("couldn't check"), never answers nobody.
   Sign out ends that device's session alone (30 Dec). Planted: sign out ends nothing; sign out ends every device's; a failed read answered as nobody; the 8 Dec cap of three sessions per account; a sweep that drops sessions by age. because: persons */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '../..');
const fn = (t, name) => { const m = new RegExp('function ' + name + '\\([\\s\\S]*?\\n\\}').exec(t); return m ? m[0] : ''; };
function faults(plant) {
  const src = (plant && plant.booking) || fs.readFileSync(path.join(ROOT, 'backend/booking.gs'), 'utf8');
  const parts = ['authSessionKey_', 'authWalkRow_', 'authWalkKey_', 'authWalkCache_', 'authNewSession_', 'authSessionsDoomed_', 'authWhoForget_', 'authWhoIs_', 'authSessionsPrune_'].map(n => [n, fn(src, n)]);
  const missing = parts.filter(p => !p[1]).map(p => p[0]);
  if (missing.length) return ['backend/booking.gs has no ' + missing.join(', ')];
  const store = {}, uid = { n: 0 };
  const props = { getProperties: () => Object.assign({}, store), getProperty: k => (k in store ? store[k] : null),
    setProperty: (k, v) => { store[k] = v; }, deleteProperty: k => { delete store[k]; },
    setProperties: (o, only) => { if (only) Object.keys(store).forEach(k => { delete store[k]; }); Object.assign(store, o); } };
  let clock = 1e12; const step = { ms: 86400000 };
  const me = { personId: 'P-T1' }, PEOPLE = [me];
  const ctx = { _cache: {}, AUTH: {}, S: x => (x == null ? '' : String(x)), N: x => Number(x) || 0, Date: { now: () => (clock += step.ms) },
    JSON, Object, Math, Infinity, DELETED_F: 'deleted', authProps_: () => props, authSessions_: () => props, withWriteLock_: f => f(), authDigest_: t => 'd' + t, authClearThrottle_: () => {}, timed_: (n, f) => f(),
    pidOf_: r => r.personId, relationsOf_: () => ({}), readKind_: () => ({ rows: PEOPLE }), Utilities: { getUuid: () => 'u' + (++uid.n) }, CORE_: { cacheS: 21600, signOutMost: 100, ownMs: 20000 }, TSO_: { testKey: 'LIVE_CHECK_ACCOUNT' } };
  const CF = require('../lib/sessions-vm.js').cacheFake(); Object.assign(ctx, { CacheService: CF.CacheService, ScriptApp: CF.ScriptApp, scriptProps_: () => props, SHARED_SETTINGS: require('../lib/sessions-vm.js').shared() });
  vm.createContext(ctx);
  const key = module.exports.secretKeySrc(); /* the one secret maker (constants.gs) */
  try { vm.runInContext(key + '\n' + parts.map(p => p[1]).join('\n') + '\n' + require('../lib/sessions-vm.js').src() + '\nauthSessions_ = () => authProps_(); withWriteLock_ = f => f();', ctx); } catch (e) { return ['the session code does not run: ' + e.message]; }
  const tokens = [];
  for (let i = 0; i < 10; i++) { ctx._cache = {}; tokens.push(ctx.authNewSession_(null, me)); }
  /* the lasting copies written off the request (sessions-cache.gs), and the cache long gone */
  ctx.sessionsPersist(); CF.lapse();
  /* and the accounts' expiry runs (authSessionsPrune_), a live account's sessions all kept */
  ctx._cache = {}; ctx.authSessionsPrune_([me]);
  /* and years of cold opens later, each device opens again with its stored token */
  const lost = tokens.filter(tk => { ctx._cache = {}; const who = ctx.authWhoIs_(tk); return !who || who.personId !== me.personId; });
  /* A FAILED READ (a Google blip) must not say "nobody": it throws, and the phone retries. */
  const real = props.getProperty; props.getProperty = () => { throw new Error('blip'); }; ctx._cache = {};
  let blip = 'nobody'; try { blip = ctx.authWhoIs_(tokens[0]) ? 'known' : 'nobody'; } catch (e) { blip = 'thrown'; }
  props.getProperty = real;
  if (blip !== 'thrown') return ['a failed session read answered "' + blip + '" (backend/booking.gs authWhoIs_ must throw, so the session is never ended by a blip)'];
  if (lost.length) return [lost.length + ' of 10 devices signed in to one account were signed out by the others (backend/booking.gs authNewSession_ must end no other session)'];
  /* SIGN OUT ENDS THIS DEVICE'S SESSION ONLY (30 Dec; backend/post-signin.gs postSignOut_): the token signed out is no longer known, the other
     nine stay signed in, another account's session is untouched, and no token ends nothing */
  const so = fn((plant && plant.signin) || fs.readFileSync(path.join(ROOT, 'backend/post-signin.gs'), 'utf8'), 'postSignOut_');
  if (!so) return ['backend/post-signin.gs has no postSignOut_'];
  try { vm.runInContext(so + '\njsonOut = o => o;', ctx); } catch (e) { return ['postSignOut_ does not run: ' + e.message]; }
  const other = { personId: 'P-T2' }; PEOPLE.push(other); ctx._cache = {}; const ot = ctx.authNewSession_(null, other); ctx.sessionsPersist(); CF.lapse();
  const n0 = Object.keys(store).length; ctx.postSignOut_({}); if (Object.keys(store).length !== n0) return ['a sign out with no token ended a session'];
  ctx._cache = {}; ctx.postSignOut_({ token: tokens[3] });
  const known = tk => { ctx._cache = {}; const w = ctx.authWhoIs_(tk); return !!w; };
  if (known(tokens[3])) return ['a signed-out device is still signed in (backend/post-signin.gs postSignOut_ must end its own session)'];
  const kept = tokens.filter((tk, i) => i !== 3 && known(tk)).length;
  if (kept !== 9) return ['signing one device out signed ' + (9 - kept) + ' other device(s) of the account out too (only its own session ends)'];
  if (!known(ot)) return ["signing out one account's device signed another account out"];
  /* `everywhere` (live-check's test account): the account's older sessions end too, another account's never */
  ctx._cache = {}; const t2 = ctx.authNewSession_(null, me); ctx._cache = {}; step.ms = (plant && plant.slow) || 1; const r = ctx.postSignOut_({ token: t2, everywhere: true }); step.ms = 86400000;
  if (plant && plant.slow) return r && r.ended > 2 ? ['a sign out everywhere ran on past CORE_.ownMs (' + r.ended + ' ended at ' + plant.slow + ' ms each)'] : [];
  const left = tokens.filter((tk, i) => i !== 3 && known(tk)).length;
  if (left || known(t2)) return ['a sign out everywhere left ' + left + " of the account's older sessions signed in"];
  if (!known(ot)) return ["a sign out everywhere signed another account out"];
  if (!r || r.ended !== 10) return ['a sign out everywhere said it ended ' + (r && r.ended) + ' session(s) (10)'];
  return [];
}
const B = () => fs.readFileSync(path.join(ROOT, 'backend/booking.gs'), 'utf8');
module.exports = { secretKeySrc: () => (/^function secretKey_\(\)[^\n]*/m.exec(fs.readFileSync(path.join(ROOT, 'backend/constants.gs'), 'utf8')) || [''])[0], fail: 'a signed-in device can be signed out without Sign out', pass: 'ten devices on one account all stay signed in, opened again later',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'a cap of three sessions per account', booking: B().replace('Date' + '.now(), Infinity)', 'Date' + '.now(), 2)') },
    { what: 'a failed read answered as nobody', booking: B().replace("throw new Error('session-unchecked: ' + err);", 'return null;') },
    { what: 'sign out ends nothing', signin: fs.readFileSync(path.join(ROOT, 'backend/post-signin.gs'), 'utf8').replace('authSessions_().deleteProperty(authSessionKey_(tok));', '') },
    { what: "sign out ends every device's session", signin: fs.readFileSync(path.join(ROOT, 'backend/post-signin.gs'), 'utf8').replace('authSessions_().deleteProperty(authSessionKey_(tok));', "const me = authWhoIs_(tok), all = authSessions_().getProperties(); Object.keys(all).forEach(k => { if (me && JSON.parse(all[k]).id === me.personId) authSessions_().deleteProperty(k); });") },
    { what: 'everywhere ends other accounts too', signin: fs.readFileSync(path.join(ROOT, 'backend/post-signin.gs'), 'utf8').replace('v && S(v.id) === id && N(v.made) < old', 'v && N(v.made) < old') },
    { what: 'a sign out everywhere with no time bound', slow: 15000, signin: fs.readFileSync(path.join(ROOT, 'backend/post-signin.gs'), 'utf8').replace(' && Date' + '.now() - began < CORE_.ownMs', '') },
    { what: 'a sweep by age', booking: B().replace("if (!v || !S(v.id)) { out.push(k); return; }", "if (!v || !S(v.id) || now - N(v.made) > 5 * 86400000) { out.push(k); return; }") }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('sessions-kept: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('sessions-kept: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('sessions-kept: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
