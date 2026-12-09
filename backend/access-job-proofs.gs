
/* EACH ONE-OFF JOB'S PROOF (owner, 30 Nov): what its result must look like, read from the Ledger after it runs; '' when it holds, else
   what is wrong. The runner (setup.gs autoMigrate_) marks a job done only when its proof holds. */
function proofNoAvailability_() {
  const t = readKind_('person');
  if (t.headers.indexOf('availability') !== -1) return 'the people headers still name availability';
  const n = t.rows.filter(r => Object.prototype.hasOwnProperty.call(r, 'availability')).length;
  return n ? n + ' person record(s) still have availability' : '';
}
function proofVenuePhotos_() {
  const outside = u => /^https?:\/\//i.test(u) && !/(?:drive|docs)\.google\.com|googleusercontent\.com/i.test(u);
  const n = (placesTab_().rows || []).filter(r => outside(S(r.photo))).length;
  return n ? n + ' venue photo(s) still point at an outside site' : '';
}
/* every PIN hashed, but a number cell of four or more digits, which hashes at its owner's sign-in (hashPins_) */
function proofPinsHashed_() {
  const n = readKind_('person').rows.filter(r => S(r.pin) && !authPinHashed_(r.pin) && !(typeof r.pin === 'number' && String(r.pin).length >= 4)).length;
  return n ? n + ' PIN(s) still plain' : '';
}
