/* THE OLD OWNER'S ADDRESS ROW CUT (owner, 11 Dec: no account is special; the owner's powers come from the site's settings task being shared
   with him, site-task-12dec, never from checking his email). The config tab's owner_email row, read by no code since holdsSite_, is cut;
   migrate_ keeps it whole in backup_owner_address_gone_12dec first; a re-run is "nothing to do". Refused while the settings task is missing,
   so nobody is left holding the site's settings. tools/checks/owner-ratchet.js. because: should.private+should.safe */
const OWNER_ADDRESS_GONE_KEY_ = 'owner_email';
const ownerAddressGoneRows_ = t => (t.rows || []).filter(r => norm(S(r.key)) === OWNER_ADDRESS_GONE_KEY_);
function ownerAddressGoneJob_() {
  return { parts: [{ tab: TAB.config, from: t => { const rows = ownerAddressGoneRows_(t);
      if (rows.length && proofSiteTask_()) throw new Error('the site\'s settings task is not there yet (' + proofSiteTask_() + ') - nothing changed');
      return rows; }, to: () => null }],
    said: l => l.length + ' old owner address row(s) cut from the config tab (each kept whole in the backup first)' };
}
function proofOwnerAddressGone_() {
  const n = ownerAddressGoneRows_(read(TAB.config)).length;
  return n ? n + ' old owner address row(s) still on the config tab' : '';
}
