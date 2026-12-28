/* @family. — access-job-sessionsOut28Dec.gs THE SIGN-IN SESSIONS OUT OF SCRIPT PROPERTIES (owner, 28 Dec: more than 50 Script Properties,
   mostly AUTH_S_*, so Project Settings went read-only and he could not add a key). Each AUTH_S_* Script Property that is still a live
   session is copied, key and value unchanged (the key is already the token's hash), into the sessions' own store (booking.gs
   authSessions_, the deploying account's User Properties), read back, and only then deleted from Script Properties; so nobody is signed
   out. A dead one is dropped, never copied: unreadable, no account id, an old `until` already past, or an account no longer on the people
   tab. Nothing about anyone is said: counts only. because: owner+should.safe */
const SO_ = { prefix: 'AUTH_S_' };
/* PURE: which old keys to copy and which to drop. `ids` the account ids on the people tab (an object used as a set). */
function soPlan_(all, now, ids) {
  const copy = [], drop = [];
  Object.keys(all || {}).forEach(k => {
    if (k.indexOf(SO_.prefix) !== 0) return;
    let v = null;
    try { v = JSON.parse(all[k]); } catch (err) { v = null; }
    const live = !!v && !!S(v.id) && !(v.until && N(v.until) < now) && !!ids[S(v.id)];
    (live ? copy : drop).push(k);
  });
  return { copy, drop };
}
/* ONE RUN: copy, read back, delete; the property count before and after (counts only). */
function soRun_() {
  const P = PropertiesService.getScriptProperties(), U = authSessions_(), all = P.getProperties(), ids = {};
  readKind_('person').rows.forEach(r => { const id = pidOf_(r); if (id) ids[id] = 1; });
  const plan = soPlan_(all, Date.now(), ids), before = Object.keys(all).length;
  return withWriteLock_(() => {
    const put = {};
    plan.copy.forEach(k => { put[k] = all[k]; });
    if (plan.copy.length) U.setProperties(put);
    let moved = 0;
    plan.copy.forEach(k => { if (U.getProperty(k) === all[k]) { P.deleteProperty(k); moved++; } });
    plan.drop.forEach(k => P.deleteProperty(k));
    authWhoForget_();
    return 'sessions moved: ' + moved + ', dropped: ' + plan.drop.length + '; script properties ' + before + ' before, ' + soCount_() + ' after';
  }, { block: true });
}
/* HOW MANY SCRIPT PROPERTIES THERE ARE (`?props=count`): the number alone. */
function soCount_() { return PropertiesService.getScriptProperties().getKeys().length; }
function proofSessionsOut_() {
  const n = PropertiesService.getScriptProperties().getKeys().filter(k => k.indexOf(SO_.prefix) === 0).length;
  return n ? n + ' sessions still in Script Properties' : '';
}
