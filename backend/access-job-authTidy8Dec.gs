/* SIGN-IN'S SCRIPT PROPERTIES TIDIED (owner, 8 Dec): the properties held dozens of AUTH_S_ sessions, most of them the live-check test
   account's (one per deploy, never ended), which every sign-in reads. Three jobs, each a re-run "nothing to do"; no value is ever said or
   logged, only counts. A session is a digest and an end date, not Ledger data: one deleted signs its holder out, nothing more, so no backup.
   Proven on a fake PropertiesService by tools/checks/auth-tidy.js. because: should.once+should.safe */

/* 1. SESSIONS: every expired AUTH_S_, each account's beyond its newest AUTH.SESSIONS_KEPT, and every expired AUTH_RESET_ deleted. */
function authTidyRun_() {
  const p = authProps_(), all = p.getProperties(), now = Date.now();
  const count = o => ({ sessions: Object.keys(o).filter(k => k.indexOf('AUTH_S_') === 0).length, resets: Object.keys(o).filter(k => k.indexOf('AUTH_RESET_') === 0).length, all: Object.keys(o).length });
  const doomed = authSessionsDoomed_(all, now, AUTH.SESSIONS_KEPT, true);
  if (!doomed.length) return 'nothing to do';
  const before = count(all);
  doomed.forEach(k => p.deleteProperty(k));
  const after = count(p.getProperties());
  const said = 'sessions ' + before.sessions + ' -> ' + after.sessions + ', resets ' + before.resets + ' -> ' + after.resets + ', properties ' + before.all + ' -> ' + after.all;
  p.setProperty('SAID_auth-sessions-8dec', JSON.stringify({ said: said }));
  return said;
}
function proofAuthTidy_() {
  const n = authSessionsDoomed_(authProps_().getProperties(), Date.now(), AUTH.SESSIONS_KEPT, true).length;
  return n ? n + ' expired or excess session/reset propert(ies) left' : '';
}

/* 2. AUTH_SECRET ROTATED once to a fresh value of its own shape (two UUIDs). AUTH_SECRET_ROTATED keeps the old value's digest (never the
   value), so a re-run is "nothing to do" and the proof sees the value changed. PIN_PEPPER and AUTH_PEPPER are never touched. */
function authSecretRun_() {
  const p = authProps_(), old = p.getProperty('AUTH_SECRET');
  if (p.getProperty('AUTH_SECRET_ROTATED')) return 'nothing to do';
  if (!old) return 'AUTH_SECRET is not set: nothing to rotate';
  p.setProperty('AUTH_SECRET_ROTATED', authDigest_(old));
  p.setProperty('AUTH_SECRET', Utilities.getUuid() + Utilities.getUuid());
  return 'AUTH_SECRET rotated';
}
function proofAuthSecret_() {
  const p = authProps_(), now = p.getProperty('AUTH_SECRET'), was = p.getProperty('AUTH_SECRET_ROTATED');
  if (!now) return '';
  if (!was) return 'AUTH_SECRET not rotated';
  return authDigest_(now) === was ? 'AUTH_SECRET is still the old value' : '';
}

/* 3. LULU_API set to the sandbox when unset; a value already there is the owner's and is kept. The client key and secret are his to paste. */
const LULU_API_SANDBOX_ = 'https://api.sandbox.lulu.com';
function luluApiRun_() {
  const p = authProps_();
  if (S(p.getProperty('LULU_API'))) return 'nothing to do';
  p.setProperty('LULU_API', LULU_API_SANDBOX_);
  return 'LULU_API set to the sandbox';
}
function proofLuluApi_() { return S(authProps_().getProperty('LULU_API')) ? '' : 'LULU_API is not set'; }
