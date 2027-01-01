/* @family. — backend/people-sweep.gs THE NIGHTLY WALK'S MADE-UP ACCOUNTS EXPIRE BY THEMSELVES (owner, 30 Nov: nothing waits on a person to
   tidy; 25 Dec: the signed-in walk signs up fresh made-up accounts each run, .github/workflows/sweep-signed.yml, tools/sweep-accounts.js).
   A sign-up that says `test: 1` (anyone may: it only makes their own account short-lived) is stored came_from SWEEP_CAME; every night each
   such row that joined before today, and the two older hand-made test accounts (only their handles' SHA-256 here), is deleted the one way
   every kind is (deletedMark_: hidden at once, its record kept until the 30-day purge). because: should.once+should.safe */
const SWEEP_CAME = 'sweep-test';
const SWEEP_OLD_HANDLES_ = ['lCWQhEKkM4TA52LIPxceeCmuB5qOqJe0aAE/jJmmfu0=', '8p0odcdtCtLVwJvRc3rO7qpfLFOs1CkzgA+HcmR1wMY='];
const sweepHandleSum_ = s => Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8));
/* WHETHER A PERSON ROW IS A WALK'S ACCOUNT DUE TO GO: a test sign-up from an earlier day, or one of the two older test accounts. */
/* ONE RULE FOR A MADE-UP ACCOUNT (31 Dec: four test accounts on the guest's Person list until a sweep ran): a test sign-up (came_from
   SWEEP_CAME), one of the two older test accounts, or one a walk named (settings.json walkNames: its words and a tag of small letters,
   tools/sweep-accounts.js); the Person step, the posts and the sweep all ask this, so none shows whatever the sweep's day. tools/checks/test-accounts-hidden.js */
const sweepWalkName_ = n => { const W = SHARED_SETTINGS.walkNames || {}; return [W.adult, W.child].some(w => w && n.length === w.length + W.tag && n.indexOf(w) === 0 && /^[a-z]+$/.test(n.slice(w.length))); };
function sweepMadeUp_(r) { return !!r && (S(r[colName_('cameFrom')]) === SWEEP_CAME || sweepWalkName_(S(r[colName_('firstName')]).trim()) || (!!key(r.handle) && SWEEP_OLD_HANDLES_.indexOf(sweepHandleSum_(key(r.handle))) !== -1)); }
function sweepGone_(r, today) {
  if (!r || S(r[DELETED_F])) return false;
  if (S(r[colName_('cameFrom')]) === SWEEP_CAME || sweepWalkName_(S(r[colName_('firstName')]).trim())) { const j = r[colName_('joinedOn')]; return !j || tzNow_('yyyy-MM-dd', new Date(j)) < today; }
  return !!key(r.handle) && SWEEP_OLD_HANDLES_.indexOf(sweepHandleSum_(key(r.handle))) !== -1;
}
function sweepAccountsNightly() { return nightlyJob_('sweep-accounts', sweepAccountsNow_); }
/* ON THE WALK'S OWN PATH, NO CLOCK (owner, 31 Dec: the User Properties store grew to ~400 keys, every write on it slower; no clock jobs): a
   walk's sign-up (`test: 1`, post-signin.gs) runs the same expiry first, once a day (the script cache marks the day), so the walk that makes
   the accounts also ends yesterday's and drops their sessions; a person's sign-in never pays it. tools/checks/sessions-walk.js */
function sweepOnWalk_() {
  const c = CacheService.getScriptCache(), day = 'sweep:' + tzNow_('yyyy-MM-dd');
  try { if (c.get(day)) return ''; c.put(day, '1', CORE_.cacheS); } catch (e) { return ''; }
  try { return sweepAccountsNow_(); } catch (e) { return ''; }
}
function sweepAccountsNow_() {
  const t = readKind_('person'), today = tzNow_('yyyy-MM-dd'), gone = t.rows.filter(r => sweepGone_(r, today));
  gone.forEach(r => deletedMark_(t, r, new Date()));
  if (gone.length) clearCache();
  const sessions = authSessionsPrune_(readKind_('person').rows);
  return gone.length + ' made-up walk account(s) expired, ' + sessions + ' session(s) of accounts gone dropped';
}
