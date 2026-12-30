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
/* PURE: the Script Properties kept, every one but the sessions held whole in the new store (`moved`, a set) and the dead (`drop`). */
function soKeep_(now, moved, drop) {
  const out = {}, gone = {}; drop.forEach(k => { gone[k] = 1; });
  Object.keys(now).forEach(k => { if (!(k.indexOf(SO_.prefix) === 0 && (moved[k] || gone[k]))) out[k] = now[k]; });
  return out;
}
/* ONE RUN: copy, read back, then Script Properties written once with every other property (28 Dec: live, 3,307 properties; one delete a
   session took six minutes for 2,160 and the run was cut off), all under the write lock; the property count before and after (counts only). */
function soRun_() {
  const P = PropertiesService.getScriptProperties(), U = authSessions_(), ids = {};
  readKind_('person').rows.forEach(r => { const id = pidOf_(r); if (id) ids[id] = 1; });
  return withWriteLock_(() => {
    const all = P.getProperties(), plan = soPlan_(all, Date.now(), ids), before = Object.keys(all).length, put = {};
    plan.copy.forEach(k => { put[k] = all[k]; });
    if (plan.copy.length) U.setProperties(put);
    const held = U.getProperties(), moved = {};
    plan.copy.forEach(k => { if (held[k] === all[k]) moved[k] = 1; });
    P.setProperties(soKeep_(all, moved, plan.drop), true);
    authWhoForget_();
    return 'sessions moved: ' + Object.keys(moved).length + ', dropped: ' + plan.drop.length + '; script properties ' + before + ' before, ' + soCount_() + ' after';
  }, { block: true });
}
/* HOW MANY SCRIPT PROPERTIES THERE ARE (`?props=count`): the number alone. */
function soCount_() { return PropertiesService.getScriptProperties().getKeys().length; }
/* AND BY KIND (28 Dec: 708 left once the sessions moved, still past the page's 50): each key's leading capitals only (MIGRATED_, AUTH_TRIES_),
   so no id or name after them is ever said; counts only. */
function soKinds_() { const by = {}; PropertiesService.getScriptProperties().getKeys().forEach(k => { const m = /^[A-Z][A-Z0-9]*(?:_[A-Z][A-Z0-9]*)*_?/.exec(k), p = m ? m[0] : '?'; by[p] = (by[p] || 0) + 1; }); return by; }
/* THE USER PROPERTIES BY KIND (30 Dec: live, a sign-in's two property writes took 7-18 s): each kind's count and bytes (key and value), the
   kind its key's leading capitals only, so no token, id or name is ever said; and EVENT_QUEUE's length. Counts only. */
function soUserKinds_() { const all = authSessions_().getProperties(), by = {};
  Object.keys(all).forEach(k => { const m = /^[A-Z][A-Z0-9]*(?:_[A-Z][A-Z0-9]*)*_?/.exec(k), p = m ? m[0] : '?', e = by[p] = by[p] || { n: 0, bytes: 0 }; e.n++; e.bytes += k.length + String(all[k]).length; });
  let q = 0; try { q = JSON.parse(all.EVENT_QUEUE || PropertiesService.getScriptProperties().getProperty('EVENT_QUEUE') || '[]').length; } catch (e) { q = -1; }
  return { count: Object.keys(all).length, by, eventQueue: q }; }
function proofSessionsOut_() {
  const n = PropertiesService.getScriptProperties().getKeys().filter(k => k.indexOf(SO_.prefix) === 0).length;
  return n ? n + ' sessions still in Script Properties' : '';
}
/* THE FIRST PRUNE NOW (owner, 28 Dec: sign-in slow): the same prune the walk accounts' nightly expiry runs (booking.gs authSessionsPrune_),
   once, so the sessions of accounts already gone go today. Counts only. */
function soPruneRun_() { return authSessionsPrune_(readKind_('person').rows) + ' session(s) of accounts gone dropped'; }
function proofSessionsPrune_() {
  const live = {}; readKind_('person').rows.forEach(r => { if (!S(r[DELETED_F]) && pidOf_(r)) live[pidOf_(r)] = 1; });
  const all = authSessions_().getProperties(); let n = 0;
  Object.keys(all).forEach(k => { if (k.indexOf(SO_.prefix) !== 0) return; let v = null; try { v = JSON.parse(all[k]); } catch (e) { v = null; } if (!v || !live[S(v.id)]) n++; });
  return n ? n + ' session(s) of accounts gone still kept' : '';
}
