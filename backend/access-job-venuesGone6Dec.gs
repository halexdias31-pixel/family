/* THE VENUE ROWS GONE (owner, 6 Dec, refactor round 1): the venues are the place things (store-lessons.gs placesTab_, the one place reader;
   venues-places-4dec proven), so the legacy things rows of kind `venue` (and any `~moved` venue marker) are read by no code. Each goes only
   where its place thing is there (same id, read as a venue by placesTab_), so Tutoring › Places reads the same after. A migrate_ job
   (access-migrate.gs): every row in its backup tab first; a re-run a no-op. because: should.once+should.safe */
/* the venue rows to delete: the marker, and each whose place thing placesTab_ reads. */
function venuesGonePure_(rows, placeIds) {
  return (rows || []).filter(r => S(r.kind) === 'venue' && (S(r.id) === STORE_MARK || (placeIds || []).indexOf(S(r.id)) >= 0));
}
const venuesGonePlaces_ = () => placesTab_().rows.map(r => S(r.venue_id)).filter(Boolean);
function proofVenuesGone_() { clearCache(); const n = storeImg_(TAB.things, ['venue']).rows.filter(r => S(r.kind) === 'venue').length; return n ? n + ' venue row(s) still in things' : ''; }
const venuesGoneJob_ = () => { const ids = venuesGonePlaces_(); clearCache();
  return { tab: TAB.things, kinds: ['venue'], from: t => venuesGonePure_(t.rows, ids), to: () => null, said: l => l.length + ' venue row(s) gone' }; };
