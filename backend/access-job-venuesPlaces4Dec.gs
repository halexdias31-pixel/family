/* VENUES ARE OF THE ONE PLACE KIND (owner, 4 Dec; store-lessons.gs venuePlacePure_): each named venues row copied into a place thing whose
   set is the keeper, its cells under the place words (town the address, a Meet link `meet`). A things row already the same is left, a
   missing one added, a different one set again, the old row in the backup tab first. Proven when every named venues row reads back from
   its place thing the same; only then does allPlaces_ read things alone. No venues row, and no Ledger row, is changed or deleted.
   because: site.holds+should.once+should.safe */
const venuesKeeper_ = () => { const k = read(TAB.people).rows.find(r => isOwner_(r)); return k ? S(k.person_id) : ''; };
/* EVERY PLACE THING THE VENUES ROWS SAY: [{ c (cells), was (the place) }]. */
function venuesWanted_() {
  const who = venuesKeeper_();
  return read(TAB.venues).rows.filter(v => S(v.name) && S(v.venue_id)).map(v => { const p = venuePlacePure_(v, lessonMeet_); return { c: placeThingPure_(p, who), was: p }; });
}
/* '' when every named venues row reads back from its place thing the same; else what differs. */
function proofVenuesPlaces_() {
  clearCache();
  const img = storeImg_(TAB.things, LESSON_KINDS), bad = [];
  venuesWanted_().forEach(w => { const h = lessonsHeld_(img, w.c); if (!h || !sameDeepPure_(placeJoinPure_(h), w.was)) bad.push(w.c.id); });
  return bad.length ? bad.length + ' venue(s) not the same in things: ' + bad.slice(0, 5).join(', ') : ''; // because: should.safe+persons (the keeper reads a few at once)
}
const VENUES_BUF_ = [];
const venuesPlacesJob_ = () => {
  const want = venuesWanted_();
  return { parts: [
    { tab: TAB.things, kinds: LESSON_KINDS, from: t => want.filter(w => !lessonsHeld_(t, w.c)).map(w => Object.assign({}, w.c)),
      make: r => { VENUES_BUF_.push(r); return ''; } },
    { tab: TAB.things, kinds: LESSON_KINDS, from: t => want.map(w => ({ w, h: lessonsHeld_(t, w.c) })).filter(x => x.h && LESSONS_CELLS_().some(k => S(x.h[k]) !== S(x.w.c[k]))).map(x => x.h),
      to: row => { const w = want.find(x => x.c.kind === S(row.kind) && x.c.id === S(row.id)); const o = {}; LESSONS_CELLS_().forEach(k => { o[k] = w.c[k]; }); return o; } }],
    said: l => { const rows = VENUES_BUF_.splice(0);
      if (rows.length) { const sh = thingsSheet_(), H = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim());
        sh.getRange(sh.getLastRow() + 1, 1, rows.length, H.length).setNumberFormat('@').setValues(rows.map(r => H.map(h => (r[h] === undefined ? '' : r[h]))));
        POST_WROTE = true; clearCache(); }
      return rows.length + ' place thing(s) added from venues, ' + (l.length - rows.length) + ' set again (every venues row kept)'; } };
};
