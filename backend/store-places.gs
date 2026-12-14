/* @family. — store-places.gs PLACES ARE PERSON ROWS (owner, 10 Dec: a place is an account no one signs into; owner, 13 Dec: a lesson is just
   a task, so no lesson rows are left: lesson-tasks-13dec wrote each as a task). One row of the things tab each: words its name; set whose
   place it is; online when it has a Meet link (placeOnlinePure_). Every place reader and writer goes through this file: allPlaces_,
   placesOf_, placeSet_, placesTab_, routesOf_, routesPut_; and the person rows a viewer is given (personRowsFor_). because: site.holds+should.once */
const jsonOr_ = (v, d) => { const x = taskJson_(v); return x === undefined ? d : x; };

/* A PLACE IS A PERSON ROW (owner, 10 Dec: a place is an account no one signs into): one place, kept by `owner`, as its things row of kind
   person, its goal `place` (what makes it one, as `teaches` makes a tutor), its set [its own id, the owner] as a person's [person_id,
   shared_with]; and back (placeJoinPure_). place-person-10dec moved the old place rows. because: should.once */
const PLACE_GOAL_ = 'place';
function placeItemPure_(p, owner) {
  const o = Object.assign({}, p), name = o.name; delete o.name; delete o.lead;
  return { id: S(p.id), kind: 'person', words: name === undefined ? '' : JSON.stringify(name), goal: PLACE_GOAL_, set: JSON.stringify([S(p.id), owner ? S(owner) : null]), time: '', fields: JSON.stringify(o) };
}
function placeJoinPure_(r) { const o = jsonOr_(r.fields, {}), w = taskJson_(r.words); if (w !== undefined) o.name = w; return o; }
/* ONE VENUES ROW AS A PLACE (owner, 4 Dec: venues are of the one place kind): its id, its name, its address (town) and postcode, its
   link as `link` (online when it is a Meet link; owner, 9 Dec: one link detail, no `meet`), every other cell under its own name, blanks left out. Pure. */
const VENUE_AS_PLACE = { venue_id: 'id', town: 'address' }; // because: site.holds (the venues columns said in the place words)
function venuePlacePure_(v) {
  const o = { venue: true };
  Object.keys(v || {}).filter(k => k[0] !== '_' && String(v[k] == null ? '' : v[k]).trim() !== '').forEach(k => { o[VENUE_AS_PLACE[k] || k] = String(v[k]).trim(); });
  return o;
}
/* THE SAME, whatever the order of keys. */
const sameDeepPure_ = (a, b) => JSON.stringify(taskCanon_(a)) === JSON.stringify(taskCanon_(b)); /* the one key-order-blind compare (post-account.gs taskCanon_). because: should.once */

/* THE KINDS THIS STORE HOLDS: a place is a person row. */
const PLACE_KINDS = ['person'];
/* ---------- WHERE THEY ARE READ: things only. */
function placeImg_() { const img = storeImg_(TAB.things, PLACE_KINDS); img.tab = TAB.things; return img; }
const storeRowsOf_ = (img, kind) => img.rows.filter(r => S(r.kind) === kind && S(r.id) && S(r.id)[0] !== '~');
/* THE ONE PLACE READER (owner, 10 Dec: a place is a person row): the person rows that are places, every one, or the one of this id. Every
   place read (allPlaces_, placeSet_, placesOf_, a lesson's or a Docket item's placeId, the venues and pricing through placesTab_) is this. */
const personRows_ = img => storeRowsOf_(img, 'person');
const placeRows_ = img => personRows_(img).filter(r => S(r.goal) === PLACE_GOAL_);
/* THE PEOPLE KEPT IN THE STORE (owner, 12 Dec: a person card shared with him, made with Person +, was never on his People screen): a person row
   that is not a place is a person like any on the people tab, given to every viewer its set names (made by or shared with) and to nobody
   else, as the person kind's own row. tools/checks/people-stored.js. because: persons */
function personRowsFor_(rows, viewerId) {
  const me = S(viewerId); if (!me) return [];
  return personRows_({ rows: rows || [] }).filter(r => S(r.goal) !== PLACE_GOAL_ && (jsonOr_(r.set, []) || []).map(S).indexOf(me) !== -1)
    .map(r => { const o = Object.assign({}, placeJoinPure_(r), { person_id: S(r.id) }); if (!o.first_name && o.name) o.first_name = S(o.name); return o; });
}
const placeRowById_ = (img, id) => (S(id) ? placeRows_(img).find(r => S(r.id) === S(id)) : undefined);

/* EVERY PLACE: the place things (the move venues-places-4dec proven; the venues rows are read by no code). because: site.holds+should.once */
function allPlaces_() { return placeRows_(placeImg_()).map(placeJoinPure_); }
/* THE PLACES IN THE VENUES COLUMNS (refactor round 1: one place reader): each place that came from a venue (`venue`) as its venues row was
   read, venuePlacePure_ undone (id the venue_id, address the town), each cell as the sheet hands it (storeCellOut_), every
   column there, blank ''. { sheet, headers, rows } as read(tab) gave it; placeSet_ its one write. because: site.holds+should.once */
const PLACE_AS_VENUE = { id: 'venue_id', address: 'town' }; // because: site.holds (the place words said in the venues columns)
function venueRowPure_(p, cols) {
  const r = {}; (cols || []).filter(h => h !== 'name').concat('name').forEach(h => { r[h] = ''; }); // the name last, from the words, as the store read it
  Object.keys(p || {}).filter(k => k !== 'venue').forEach(k => { r[PLACE_AS_VENUE[k] || k] = storeCellOut_(p[k]); });
  return r;
}
function placesTab_() {
  const cols = SCHEMA.venues;
  return { sheet: true, tab: 'places', headers: cols.slice(), rows: allPlaces_().filter(p => p.venue).map(p => venueRowPure_(p, cols)) };
}
/* THE ONE WRITE OF A VENUES CELL: onto its place thing (a blank cell left out, as venuePlacePure_ does); the cells that changed. */
function placeSet_(t, row, values) {
  const img = placeImg_(), h = placeRowById_(img, row && row.venue_id);
  if (!h) return [];
  const p = placeJoinPure_(h), changed = [];
  Object.keys(values || {}).forEach(f => {
    const k = VENUE_AS_PLACE[f] || f, v = String(values[f] == null ? '' : values[f]).trim();
    if (S(p[k]) === v) return;
    if (v === '') delete p[k]; else p[k] = v;
    row[f] = storeCellOut_(v); changed.push(f);
  });
  if (changed.length) { const c = placeItemPure_(p, ''); c.set = S(h.set); storeTaskWrite_(img, c); }
  return changed;
}
/* THE PLACES ONE PERSON KEEPS. */
function placesOf_(personId) {
  return placeRows_(placeImg_()).filter(r => (jsonOr_(r.set, []) || []).slice(1).indexOf(S(personId)) >= 0).map(placeJoinPure_);
}
/* THE ROUTE MINUTES ASKED OF THE MAPS SERVICE: a cache, worked out, never a fact (a script property). */
const ROUTES_PROP = 'PLACE_ROUTES';
function routesOf_(row) {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(ROUTES_PROP) || '{}'); } catch (e) { return {}; }
}
function routesPut_(row, R) {
  try { PropertiesService.getScriptProperties().setProperty(ROUTES_PROP, JSON.stringify(R)); } catch (e) { /* a cache not kept is asked again */ }
}
