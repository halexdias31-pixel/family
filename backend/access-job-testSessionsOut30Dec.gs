/* @family. — backend/access-job-testSessionsOut30Dec.gs THE MADE-UP ACCOUNTS' OLD SESSIONS ENDED (30 Dec: live, ~2,000 sign-in sessions in
   User Properties and every write there 1-4 s; most made by live-check's test account and the walk's sign-ups, never signed out until #3490).
   Made-up accounts only: the test account (named by live-check's own sign-out, post-signin.gs postSignOut_ `everywhere`) and the walk's
   sign-ups (people-sweep.gs: came_from SWEEP_CAME, or the two older hand-made ones). A real person's session is never touched (owner,
   11 Dec: every device stays signed in), nor one made within CORE_.cacheS (a run still going keeps its own). Each run stops after
   CORE_.ownMs (one delete is 2-3 s live), and the job runs again until its proof holds. Counts only. tools/checks/test-sessions-out.js */
const TSO_ = { testKey: 'LIVE_CHECK_ACCOUNT' };
/* WHOSE ACCOUNTS ARE MADE UP: the test account's id, the walk's ids, and every live id */
function tsoAccounts_() {
  const test = S(authSessions_().getProperty(TSO_.testKey)), walk = {}, live = {};
  readKind_('person').rows.forEach(r => { const id = pidOf_(r); if (!id) return; if (!S(r[DELETED_F])) live[id] = 1;
    if (S(r[colName_('cameFrom')]) === SWEEP_CAME || (key(r.handle) && SWEEP_OLD_HANDLES_.indexOf(sweepHandleSum_(key(r.handle))) !== -1)) walk[id] = 1; });
  return { test, walk, live };
}
/* EACH SESSION'S KIND: test, walk, gone (no live account) or real; `old` when made before the cache's life */
function tsoEach_(f) {
  const a = tsoAccounts_(), all = authSessions_().getProperties(), old = Date.now() - CORE_.cacheS * 1000;
  for (const k of Object.keys(all)) { if (k.indexOf(SO_.prefix) !== 0) continue; let v = null; try { v = JSON.parse(all[k]); } catch (e) { v = null; }
    const id = S(v && v.id), kind = id && id === a.test ? 'test' : a.walk[id] ? 'walk' : !a.live[id] ? 'gone' : 'real';
    if (f(k, kind, N(v && v.made) < old) === false) break; }
}
/* THE COUNTS BY KIND (doget ?props=count): numbers only, no id */
function tsoCount_() { const n = { test: 0, walk: 0, gone: 0, real: 0, oldMadeUp: 0 };
  tsoEach_((k, kind, old) => { n[kind]++; if (old && (kind === 'test' || kind === 'walk')) n.oldMadeUp++; }); return n; }
function tsoRun_() { const P = authSessions_(), began = Date.now(); let n = 0;
  tsoEach_((k, kind, old) => { if (Date.now() - began >= CORE_.ownMs) return false; if (old && (kind === 'test' || kind === 'walk')) { P.deleteProperty(k); n++; } });
  authWhoForget_(); return n + " made-up account session(s) ended"; }
function proofTestSessionsOut_() {
  if (!S(authSessions_().getProperty(TSO_.testKey))) return 'the test account not named yet (live-check names it as it signs out)';
  const n = tsoCount_().oldMadeUp; return n ? n + " made-up account session(s) still kept" : '';
}
