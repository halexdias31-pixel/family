/* @family. — backend/people-sweep.gs THE NIGHTLY WALK'S MADE-UP ACCOUNTS EXPIRE BY THEMSELVES (owner, 30 Nov: nothing waits on a person to
   tidy; 25 Dec: the signed-in walk signs up fresh made-up accounts each run, .github/workflows/sweep-signed.yml, tools/sweep-accounts.js).
   A sign-up that says `test: 1` (anyone may: it only makes their own account short-lived) is stored came_from SWEEP_CAME; every night each
   such row older than SWEEP_KEEP_MS, and the two older hand-made test accounts (only their handles' SHA-256 here), is deleted the one way
   every kind is (items.gs deletedMark_: hidden at once, its record kept until the 30-day purge). because: should.once+should.safe */
const SWEEP_CAME = 'sweep-test', SWEEP_KEEP_MS = 20 * 36e5;
const SWEEP_OLD_HANDLES_ = ['9425908442a43384c0e762c83f171e7829ae079a8ea897b468013f8c99a67eed', 'f29d2875c76d0ad2d5c09bd1737aceeeaa5f2c53acd42933800f87726475c0c6'];
const sweepHash_ = s => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
/* WHETHER A PERSON ROW IS A WALK'S ACCOUNT DUE TO GO (pure but for the hash). */
function sweepGone_(r, now) {
  if (!r || S(r[DELETED_F])) return false;
  if (S(r.came_from) === SWEEP_CAME) { const at = new Date(r.joined_on).getTime(); return !at || now - at > SWEEP_KEEP_MS; }
  return !!key(r.handle) && SWEEP_OLD_HANDLES_.indexOf(sweepHash_(key(r.handle))) !== -1;
}
function sweepAccountsNightly() { return nightlyJob_('sweep-accounts', () => {
  const t = readKind_('person'), now = Date.now(), gone = t.rows.filter(r => sweepGone_(r, now));
  gone.forEach(r => deletedMark_(t, r, new Date(now)));
  if (gone.length) clearCache();
  return gone.length + ' made-up walk account(s) expired';
}); }
