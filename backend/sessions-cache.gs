/* @family. — backend/sessions-cache.gs A SIGN-IN NEVER WAITS ON THE PROPERTIES STORE (31 Dec: live, the one session write took 9.4 s and
   8.8 s right after a deploy, the User Properties store held by other runs: the setup run and its one-off jobs, the alarm queue, every
   write's payload counter; any run that writes there queues behind them). A new session is put in the script cache at once (it answers
   authWhoIs_ from there) and listed as pending; the property, the lasting copy, is written off the request, by a one-shot run booked a
   few seconds later (sessionsPersist), with the sign-in's queued event rows, in one write. A session still only in the cache when it is
   asked for is listed again, so a lost list or a run that failed heals by itself; sign out ends both copies. No clock job: each booking
   is one run that removes its own trigger. tools/checks/sessions-cache.js. because: should.now+should.safe */
const SESS_C_ = { key: t => 'AUTH_C_' + authDigest_(t), keyOf: k => 'AUTH_C_' + String(k).slice('AUTH_S_'.length), list: 'sess:pending', booked: 'sess:booked', fn: 'sessionsPersist', delayMs: EDIT_WARM_DELAY_MS /* (the one-shot delay the edits' warm run takes, core.gs) */ };
function sessCache_() { return CacheService.getScriptCache(); }
/* PENDING, ONE LIST, NO LOCK (a lock costs two service calls on every sign-in, signed-in-cost.js): two sign-ins race only in the same
   moment, and an entry so lost heals on that device's next request (sessFromCache_). */
function sessPending_(k, v, rows, also) {
  const c = sessCache_(), slot = SESS_C_.list, got = c.getAll([slot, SESS_C_.booked]); let L = [];
  try { L = JSON.parse(got[slot] || '[]'); } catch (e) { L = []; }
  L.push({ k, v, ev: rows || [] }); const booked = !!got[SESS_C_.booked];
  const put = Object.assign({}, also || {}); put[slot] = JSON.stringify(L); if (!booked) put[SESS_C_.booked] = '1';
  c.putAll(put, CORE_.cacheS);
  /* (one run booked at a time; the run clears its flag) */
  if (!booked) { try { ScriptApp.newTrigger(SESS_C_.fn).timeBased().after(SESS_C_.delayMs).create(); } catch (e) { try { c.remove(SESS_C_.booked); } catch (e2) { /* the next sign-in books it */ } } }
}
/* A NEW SESSION: in the cache now (in the same cache write as the list), the property later; this request knows it at once. */
function sessPut_(token, k, v, rows) { const o = {}; o[SESS_C_.keyOf(k)] = v; _cache['~sessRe:' + token] = 1; _cache['~who:' + token] = JSON.parse(v); sessPending_(k, v, rows, o); }
/* THE LASTING WRITE (its own run): every pending session still in the cache (one signed out meanwhile is not), and the event rows, in one write. */
function sessionsPersist() {
  try { ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === SESS_C_.fn).forEach(t => ScriptApp.deleteTrigger(t)); } catch (e) { /* a spent one-shot */ }
  const c = sessCache_(), got = c.getAll([SESS_C_.list]); let L = []; try { L = JSON.parse(got[SESS_C_.list] || '[]'); } catch (e) { L = []; }
  c.removeAll([SESS_C_.list, SESS_C_.booked]);
  return sessWrite_(L);
}
function sessWrite_(L) {
  if (!L.length) return 0;
  const c = sessCache_(), put = {}, rows = [];
  L.forEach(x => { if (x.k && c.get(SESS_C_.keyOf(x.k)) != null) put[x.k] = x.v; (x.ev || []).forEach(r => rows.push(r)); });
  if (rows.length) { const props = scriptProps_(); let q = []; try { q = JSON.parse(props.getProperty('EVENT_QUEUE') || '[]'); } catch (e) { q = []; }
    if (Utilities.newBlob(JSON.stringify(q.concat(rows))).getBytes().length > SHARED_SETTINGS.safety.google.propertyValueBytes && q.length && eventQueueFlush_() === q.length) q = [];
    put.EVENT_QUEUE = fitProperty_(q.concat(rows)); }
  if (Object.keys(put).length) authSessions_().setProperties(put);
  return Object.keys(put).length;
}
/* ASKED FOR, FOUND ONLY IN THE CACHE: its value, and listed again (healing a lost list), never a walk account's (marked walk: 1); null when nowhere. */
function sessFromCache_(token) {
  let v = null; try { v = sessCache_().get(SESS_C_.key(token)); } catch (e) { v = null; }
  if (v != null && !/"walk":1/.test(v) && !_cache['~sessRe:' + token]) { _cache['~sessRe:' + token] = 1; try { sessPending_(authSessionKey_(token), v, []); } catch (e) { /* listed next time */ } }
  return v;
}
function sessForget_(token) { try { sessCache_().remove(SESS_C_.key(token)); } catch (e) { /* lapses by itself */ } }
