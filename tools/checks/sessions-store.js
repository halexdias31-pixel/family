/* @family. — tools/checks/sessions-store.js SIGN-IN SESSIONS OFF THE SETTINGS PAGE (owner, 28 Dec: more than 50 Script Properties, mostly
   AUTH_S_*, made Project Settings read-only). The backend run as it runs, Google stubbed with two stores: a new sign-in writes its session to
   the sessions' own store (booking.gs authSessions_, User Properties), never to Script Properties, and is known again; the one-time move
   (access-job-sessionsOut28Dec.gs) copies every live old session, so its token still signs in, drops the dead ones uncopied, and leaves no
   AUTH_S_* in Script Properties. Planted: a session written to Script Properties again; the move leaves a property behind; a dead session
   copied. because: owner+persons */
'use strict';
function faults(read, plant) {
  const out = [], mk = () => { const s = {}; return { s, getProperty: k => (k in s ? s[k] : null), getProperties: () => Object.assign({}, s), getKeys: () => Object.keys(s),
    setProperty: (k, v) => { s[k] = String(v); }, setProperties: (o, only) => { if (only) Object.keys(s).forEach(k => { delete s[k]; }); Object.keys(o).forEach(k => { s[k] = String(o[k]); }); }, deleteProperty: k => { delete s[k]; } }; };
  const SP = mk(), UP = mk();
  let uid = 0;
  const CF = require('../lib/sessions-vm.js').cacheFake(); /* (the script cache and the one-shot run kept, backend/sessions-cache.gs) */
  const google = { PropertiesService: { getScriptProperties: () => SP, getUserProperties: () => UP }, Utilities: { getUuid: () => 'made-up-' + (++uid) }, CacheService: CF.CacheService, ScriptApp: CF.ScriptApp };
  const B = require('../lib/backend-vm.js').load({ at: true, google });
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const set = $("const c = colName_('personId'), row = id => { const r = {}; r[c] = id; return r; }; ME_ = row('P-A');" +
    "readKind_ = () => ({ rows: [row('P-A'), row('P-B')] }); relationsOf_ = () => ({}); authClearThrottle_ = () => {};" +
    "withWriteLock_ = f => f(); timed_ = (n, f) => f(); authDigest_ = t => 'h' + t; return '';");
  if (set) return ['the backend could not be stubbed: ' + set];
  if (plant && plant.code) $(plant.code);
  /* a new sign-in */
  const tok = $("authWhoForget_(); return authNewSession_(null, ME_);"); $('sessionsPersist(); return "";'); /* (its lasting write, off the request) */
  if (Object.keys(SP.s).some(k => k.indexOf('AUTH_S_') === 0)) out.push('a new sign-in wrote its session to Script Properties');
  if ($("authWhoForget_(); const w = authWhoIs_(" + JSON.stringify(tok) + "); return w && pidOf_(w);") !== 'P-A') out.push('a new sign-in is not known again');
  /* the old sessions, then the move */
  SP.s.AUTH_S_hlive = JSON.stringify({ id: 'P-B', made: 1 });
  SP.s.AUTH_S_hgone = JSON.stringify({ id: 'P-NOBODY', made: 1 });
  SP.s.AUTH_S_hpast = JSON.stringify({ id: 'P-B', until: 1 });
  SP.s.AUTH_S_hbad = '{nope';
  SP.s.OTHER_KEY = 'kept';
  const said = String($('return soRun_();'));
  if (/threw/.test(said)) out.push('the move threw: ' + said);
  if (Object.keys(SP.s).some(k => k.indexOf('AUTH_S_') === 0)) out.push('the move left a session in Script Properties');
  if (SP.s.OTHER_KEY !== 'kept') out.push('the move touched a property that is not a session');
  if ($("authWhoForget_(); const w = authWhoIs_('live'); return w && pidOf_(w);") !== 'P-B') out.push('a live session was not moved (its device would be signed out)');
  if (['AUTH_S_hgone', 'AUTH_S_hpast', 'AUTH_S_hbad'].some(k => k in UP.s)) out.push('a dead session was copied');
  if ($('return proofSessionsOut_();') !== '') out.push('the proof still finds a session in Script Properties');
  /* the accounts' expiry: a deleted account's and a missing account's sessions go, a live one's stay */
  UP.s.AUTH_S_hdel = JSON.stringify({ id: 'P-DEL', made: 1 }); UP.s.AUTH_S_hnone = JSON.stringify({ id: 'P-NONE', made: 1 });
  $("const c = colName_('personId'), row = (id, d) => { const r = {}; r[c] = id; if (d) r[DELETED_F] = 'x'; return r; }; authSessionsPrune_([row('P-A'), row('P-B'), row('P-DEL', 1)]);");
  if ('AUTH_S_hdel' in UP.s || 'AUTH_S_hnone' in UP.s) out.push('the expiry kept a session of an account gone');
  if (!('AUTH_S_hlive' in UP.s)) out.push('the expiry dropped a live account\'s session');
  return out;
}
module.exports = { run: (read, tracked, plant) => faults(read, plant),
  fail: 'sign-in sessions fill Script Properties again, or their move signs someone out or keeps a dead one',
  pass: 'sessions live in their own store; the move kept every live one and dropped the dead',
  breaks: [{ what: 'the expiry keeps sessions of accounts gone', code: 'authSessionsPrune_ = () => 0;' },
    { what: 'a session written to Script Properties again', code: "authSessions_ = () => PropertiesService.getScriptProperties();" },
    { what: 'the move leaves a property behind', code: "const k = soKeep_; soKeep_ = function (now, moved, drop) { const o = k(now, moved, drop); const one = Object.keys(now).find(x => x.indexOf('AUTH_S_') === 0); if (one) o[one] = now[one]; return o; };" },
    { what: 'an expired session copied', code: "const p = soPlan_; soPlan_ = function (a, n, ids) { const o = p(a, n, ids); return { copy: o.copy.concat(o.drop), drop: [] }; };" }] };
