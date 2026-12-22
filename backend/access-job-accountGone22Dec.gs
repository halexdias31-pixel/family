/* ONE ACCOUNT DELETED, 22 DEC (account-gone-22dec; owner, 22 Dec, owner.json "People, sharing and privacy"): the one person row whose first
   name the owner named is deleted the one way every kind is (items.gs deletedMark_: the `deleted` detail, recoverable for 30 days, then
   deletedPurge_ cuts it after its own backup). The name is never in the repository: only its SHA-256 (of the name as `key` folds it) is.
   It runs only when exactly one live row matches; more than one is refused, left for the owner. Each matched row whole in the backup first.
   Proof: no live person row matches. because: should.once+should.safe */
const ACCOUNT_GONE_HASH_ = 'da05b55c23cf9641451e0b024bd4e9dc182eb47c391540fb1fac5634ca2713c5';
const accountGoneHash_ = s => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
const accountGoneLive_ = () => readKind_('person').rows.filter(r => !S(r[DELETED_F]) && key(firstNameOf_(r)) && accountGoneHash_(key(firstNameOf_(r))) === ACCOUNT_GONE_HASH_);
const accountGoneRows_ = () => { const L = accountGoneLive_(); return L.length > 1 ? [] : L.map(r => ({ id: pidOf_(r), row: r._row, was: JSON.stringify(r) })); };
function proofAccountGone_() { clearCache(); const n = accountGoneLive_().length; return n ? n + ' live person row(s) still match the deleted account' + (n > 1 ? ' (more than one: left for the owner)' : '') : ''; }
const accountGoneJob_ = () => ({ parts: [{ tab: TAB.people, read: () => ({ headers: ['id', 'row', 'was'], rows: accountGoneRows_() }), from: t => t.rows,
  make: r => { const L = accountGoneLive_(); if (L.length !== 1 || L[0]._row !== r.row) return 'the matched row moved'; deletedMark_(readKind_('person'), r.row, new Date().toISOString()); clearCache(); return ''; } }],
  said: list => list.length + ' account(s) deleted (recoverable for 30 days; the row whole in the backup first)' });
