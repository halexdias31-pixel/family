/* @family. — tools/checks/one-place.js ONE PLACE READER, PROVEN ON A BOOK() (refactor round 1): every venues reader reads the place things
   (store-lessons.gs placesTab_, allPlaces_ underneath), not the venue rows. On an in-memory Ledger holding made-up venue rows and the place
   things the move venues-places-4dec made of them (venuePlacePure_ then placeThingPure_), the old read (venue still a moved kind) and the new
   give the same rows, and priceData_, spaceOf_/capacityFor, takesAllSeats_ and a guest's whole payload come out byte-identical. A place not
   from a venue (a home) is never a venues row. placeSet_ writes a venues cell onto its place thing. because: should.safe+should.once */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: Date.UTC(2026, 11, 5, 10, 0, 0), google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  /* no venues tab, and none made (as live: the venue rows were in things). */
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { if (n === 'venues') return null; ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const cols = JSON.parse($('return JSON.stringify(SCHEMA.venues);'));
  const blank = Object.fromEntries(cols.filter(h => h !== 'name').map(h => [h, '']));
  /* the venue rows as the store wrote them (numbers and ticks typed, every column there). */
  const venues = [
    Object.assign({}, blank, { venue_id: 'V1', borough: 'Merton', city: 'London', postcode: 'SW19 2HR', lat: 51.418491, lng: -0.177545, town: 'Colliers Wood', photo: 'https://drive.google.com/file/d/x/view', cost_per_hour: 15, max_students: 4, min_students: 1, availability: 'm09,m10,sa13', tutors_happy_here: 'PT, PU' }),
    Object.assign({}, blank, { venue_id: 'V2', postcode: 'N/A', cost_per_hour: 1, max_students: 4, min_students: 4, tutors_happy_here: 'PT', takes_all_seats: true }),
    Object.assign({}, blank, { venue_id: 'V3', link: 'https://meet.google.com/abc-defg-hij', cost_per_hour: 0, max_students: 4, min_students: 1, availability: 'm09', tutors_happy_here: 'PT' }),
    Object.assign({}, blank, { venue_id: 'V4', city: 'London', postcode: 'TW9 1DH', lat: 51.462024, lng: -0.303345, cost_per_hour: 25.5, max_students: 3, min_students: 2, availability: 'tu10' })];
  const names = { V1: 'Colliers Wood Library', V2: 'Client House', V3: 'Online', V4: 'Richmond Library' };
  const places = JSON.parse($('return JSON.stringify(' + JSON.stringify(venues) + '.map(v => placeThingPure_(venuePlacePure_(Object.assign({ name: ' + JSON.stringify(names) + '[v.venue_id] }, v), lessonMeet_), "PK")));'));
  if (!Array.isArray(places)) { out.push('the place things not made: ' + places); return out; }
  const tRow = c => [c.id, c.kind, c.words, c.goal, c.set, c.time, c.fields];
  mk('things', [['id', 'kind', 'words', 'goal', 'set', 'time', 'fields']]
    .concat(places.map(tRow))
    .concat([tRow({ id: 'PL-home', kind: 'place', words: '"Home"', goal: 'place', set: '["PL"]', time: '', fields: JSON.stringify({ id: 'PL-home', address: '1 Lane', learnerId: 'PL' }) })])
    .concat(venues.map(v => { const f = Object.assign({}, v); return [v.venue_id, 'venue', JSON.stringify(names[v.venue_id]), 'teaching', '', '', JSON.stringify(f)]; }))
    .concat([['PT', 'person', '"Tess"', '', '', '', JSON.stringify({ person_id: 'PT', role: 'tutor', first_name: 'Tess', rate_per_hour: 30, max_students: 4, min_students: 1 })]]));
  mk('events_log', [['at', 'who', 'kind', 'what', 'item', 'data']]); mk('items', [['id', 'kind', 'data_1']]);
  mk('rooms', [['room_id', 'venue', 'name', 'rate_per_hour', 'concession_rate', 'min_capacity', 'max_capacity', 'availability', 'notes', 'active'],
    ['R1', 'Colliers Wood Library', 'Small room 1', 12, 8, 1, 3, 'm09', '', true]]);
  if (plant && plant.venue) $('venueRowPure_ = ' + plant.venue + ';');
  if (plant && plant.missing) $('tabsMissing_ = ' + plant.missing + ';');
  const ask = 'clearCache(); const t = placesTab_(); return JSON.stringify({'
    + ' rows: t.rows.map(r => Object.fromEntries(Object.keys(r).filter(k => k !== "_row").map(k => [k, r[k]]))), headers: t.headers.slice().sort(),'
    + ' price: priceData_(), space: ["Colliers Wood Library", "Colliers Wood Library — Small room 1", "Client House", "Nowhere"].map(l => [spaceOf_(l).terms, capacityFor("venue", l), takesAllSeats_(l)]),'
    + ' payload: (() => { try { return getBuild_({}, false, null, () => null, () => {}).payload; } catch (e) { return "threw: " + e.message; } })() });';
  const now = $(ask);
  /* THE OLD READ: venue a moved kind again, and placesTab_ the venues tab as it was. */
  const was = $('ITEM_STORE_KINDS.moved.push("venue"); const keep = placesTab_; placesTab_ = () => read(TAB.venues); try { return (() => {' + ask + '})(); } finally { placesTab_ = keep; ITEM_STORE_KINDS.moved.pop(); }');
  if (/^threw/.test(now) || /^threw/.test(was)) { out.push('a read stopped: ' + now.slice(0, 200) + ' | ' + was.slice(0, 200)); return out; }
  const A = JSON.parse(now), Z = JSON.parse(was);
  if (Z.rows.length !== 4) out.push('the old read did not see the four venue rows: ' + Z.rows.length);
  if (typeof Z.payload === 'string') out.push('the payload stopped: ' + Z.payload);
  ['rows', 'headers', 'price', 'space', 'payload'].forEach(k => { if (process.env.ONE_PLACE_SHOW) console.log(k, JSON.stringify(A[k]).slice(0, 1500), '\n', JSON.stringify(Z[k]).slice(0, 1500)); if (JSON.stringify(A[k]) !== JSON.stringify(Z[k])) out.push(k + ' differs: ' + JSON.stringify(A[k]).slice(0, 300) + ' | ' + JSON.stringify(Z[k]).slice(0, 300)); });
  if (A.rows.some(r => r.venue_id === 'PL-home')) out.push('a home place read as a venue');
  /* DOGET'S REQUIRED TABS: the venues there while the place things are (#1537 asked for a venues sheet and every doGet was refused). */
  const miss = $('clearCache(); return JSON.stringify(tabsMissing_([TAB.venues], {}));');
  if (miss !== '[]') out.push('doGet would refuse for want of venues: ' + miss);
  /* THE ONE WRITE: a venues cell onto its place thing, read back. */
  const set = $('const t = placesTab_(), r = t.rows.find(x => x.venue_id === "V4"); const c = placeSet_(t, r, { lat: 51.5, tutors_happy_here: "PT" }); clearCache(); const b = placesTab_().rows.find(x => x.venue_id === "V4"); return c.join(",") + " " + b.lat + " " + b.tutors_happy_here;');
  if (set !== 'lat,tutors_happy_here 51.5 PT') out.push('placeSet_ did not write the place: ' + set);
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant), breaks: [{ what: 'the venues asked of a sheet', missing: '(names) => names.filter(n => !read(n).sheet)' }, { what: 'a number read as text', venue: '(p, cols) => { const r = {}; cols.forEach(h => { r[h] = ""; }); Object.keys(p).filter(k => k !== "venue").forEach(k => { r[({ id: "venue_id", address: "town", meet: "link" })[k] || k] = p[k]; }); return r; }' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('one-place: ' + x));
  console.log('one-place: ' + (f.length ? 'FAIL' : 'the venues readers read the place things: rows, priceData_, spaceOf_/capacityFor and the guest payload byte-identical'));
  process.exit(f.length ? 1 : 0);
}
