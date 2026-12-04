/* ONE RECORD PER PLACE (owner, 4 Dec): place things of one name (the venues' V-series and the lessons' PL-series: two Online, two
   Battersea Reach Business Centre) become one, the venue's id kept; every lesson, and every Docket or lessons cell, that names a gone
   id names the kept one; then the gone rows go. Waits until lessons and venues are read from things and the week's lessons are written (all three jobs proven). A migrate_ job
   (access-migrate.gs): the old cells in its backup tab first; a re-run a no-op. because: should.once+should.safe */
const placesMoved_ = () => { try { const p = PropertiesService.getScriptProperties(); return !!(p.getProperty('PROVEN_lessons-things-4dec') && p.getProperty('PROVEN_venues-places-4dec') && p.getProperty('PROVEN_week-schedule-4dec')); } catch (e) { return false; } };
/* { gone id: kept id } for every place thing whose name another place thing has; the venue's (else the first) kept. */
function placesSamePure_(rows) {
  const by = {}, map = {};
  (rows || []).filter(r => S(r.kind) === 'place' && S(r.id)).forEach(r => { const k = key(placeJoinPure_(r).name); if (k) (by[k] = by[k] || []).push(r); });
  Object.keys(by).filter(k => by[k].length > 1).forEach(k => {
    const all = by[k], keep = all.find(r => jsonOr_(r.fields, {}).venue) || all[0];
    all.filter(r => S(r.id) !== S(keep.id)).forEach(r => { map[S(r.id)] = S(keep.id); });
  });
  return map;
}
/* a cell's text with every quoted gone id made the kept one. */
function placesRepointPure_(text, map) { let s = S(text); Object.keys(map).forEach(g => { s = s.split('"' + g + '"').join('"' + map[g] + '"'); }); return s; }
function proofPlacesOne_() {
  if (!placesMoved_()) return 'waiting until lessons-things-4dec, venues-places-4dec and week-schedule-4dec are proven';
  clearCache();
  const img = storeImg_(TAB.things, LESSON_KINDS), same = Object.keys(placesSamePure_(img.rows)), ids = img.rows.filter(r => S(r.kind) === 'place').map(r => S(r.id));
  const lost = img.rows.filter(r => S(r.kind) === 'lesson').map(r => S(jsonOr_(r.fields, {}).placeId)).filter(p => p && ids.indexOf(p) < 0);
  return (same.length ? same.length + ' place(s) share a name: ' + same.join(', ') + '. ' : '') + (lost.length ? 'lessons name gone places: ' + lost.join(', ') : ''); // because: should.safe (the proof's words the keeper reads)
}
const PLACES_CELLS_ = ['todo', 'lessons'];
const placesOneJob_ = () => {
  const map = placesMoved_() ? placesSamePure_(storeImg_(TAB.things, LESSON_KINDS).rows) : {}, any = Object.keys(map).length;
  return { parts: [
    { tab: TAB.things, kinds: LESSON_KINDS, from: t => (any ? t.rows.filter(r => S(r.kind) !== 'place' && placesRepointPure_(r.fields, map) !== S(r.fields)) : []),
      to: r => ({ fields: placesRepointPure_(r.fields, map) }) },
    { tab: TAB.people, from: t => (any ? t.rows.filter(r => PLACES_CELLS_.some(c => placesRepointPure_(r[c], map) !== S(r[c]))) : []),
      to: r => { const o = {}; PLACES_CELLS_.forEach(c => { if (r[c] !== undefined) o[c] = placesRepointPure_(r[c], map); }); return o; } },
    { tab: TAB.things, kinds: LESSON_KINDS, from: t => t.rows.filter(r => S(r.kind) === 'place' && map[S(r.id)]), to: () => null }],
    said: l => Object.keys(map).map(g => g + ' -> ' + map[g]).join(', ') + ' (' + l.length + ' change(s))' };
};
