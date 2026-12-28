/* @family. — backend/people-sweep.gs THE NIGHTLY WALK'S MADE-UP ACCOUNTS EXPIRE BY THEMSELVES (owner, 30 Nov: nothing waits on a person to
   tidy; 25 Dec: the signed-in walk signs up fresh made-up accounts each run, .github/workflows/sweep-signed.yml, tools/sweep-accounts.js).
   A sign-up that says `test: 1` (anyone may: it only makes their own account short-lived) is stored came_from SWEEP_CAME; every night each
   such row that joined before today, and the two older hand-made test accounts (only their handles' SHA-256 here), is deleted the one way
   every kind is (deletedMark_: hidden at once, its record kept until the 30-day purge). because: should.once+should.safe */
const SWEEP_CAME = 'sweep-test';
const SWEEP_OLD_HANDLES_ = ['lCWQhEKkM4TA52LIPxceeCmuB5qOqJe0aAE/jJmmfu0=', '8p0odcdtCtLVwJvRc3rO7qpfLFOs1CkzgA+HcmR1wMY='];
const sweepHandleSum_ = s => Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8));
/* WHETHER A PERSON ROW IS A WALK'S ACCOUNT DUE TO GO: a test sign-up from an earlier day, or one of the two older test accounts. */
function sweepGone_(r, today) {
  if (!r || S(r[DELETED_F])) return false;
  if (S(r[colName_('cameFrom')]) === SWEEP_CAME) { const j = r[colName_('joinedOn')]; return !j || tzNow_('yyyy-MM-dd', new Date(j)) < today; }
  return !!key(r.handle) && SWEEP_OLD_HANDLES_.indexOf(sweepHandleSum_(key(r.handle))) !== -1;
}
function sweepAccountsNightly() { return nightlyJob_('sweep-accounts', () => {
  const t = readKind_('person'), today = tzNow_('yyyy-MM-dd'), gone = t.rows.filter(r => sweepGone_(r, today));
  gone.forEach(r => deletedMark_(t, r, new Date()));
  if (gone.length) clearCache();
  const sessions = authSessionsPrune_(readKind_('person').rows);
  return gone.length + ' made-up walk account(s) expired, ' + sessions + ' session(s) of accounts gone dropped';
}); }
