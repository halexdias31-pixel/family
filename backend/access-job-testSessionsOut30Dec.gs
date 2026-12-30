/* @family. — backend/access-job-testSessionsOut30Dec.gs THE SESSIONS COUNTED BY ACCOUNT KIND (doget ?props=count; 30 Dec): the test account
   (named by live-check's own sign-out, post-signin.gs postSignOut_ `everywhere`), the walk's sign-ups (people-sweep.gs), accounts gone, and
   real people; numbers only. (Its one-off job, test-sessions-out-30dec, is retired: access-jobs.gs.) */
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
