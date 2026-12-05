/* @family. — tools/checks/venues-gone.js THE VENUE ROWS GONE, PROVEN ON A BOOK() FIRST (owner, 6 Dec, refactor round 1): backend/access-job-venuesGone6Dec.gs
   run through migrate_ on an in-memory Ledger holding made-up venue rows, the place things made of them, a ~moved venue marker and a venue
   row with no place thing: the marker and each venue row whose place is there go, the one without stays; placesTab_ (Tutoring › Places),
   priceData_, spaceOf_/capacityFor and a guest's whole payload are byte-identical before and after; doGet's required tabs still there;
   backup first; a re-run "nothing to do". because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: Date.UTC(2026, 11, 6, 10, 0, 0), google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { if (n === 'venues') return null; ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const cols = JSON.parse($('return JSON.stringify(SCHEMA.venues);'));
  const blank = Object.fromEntries(cols.filter(h => h !== 'name').map(h => [h, '']));
  const venues = [
    Object.assign({}, blank, { venue_id: 'V1', borough: 'Merton', city: 'London', postcode: 'SW19 2HR', town: 'Colliers Wood', cost_per_hour: 15, max_students: 4, min_students: 1, availability: 'm09,m10,sa13', tutors_happy_here: 'PT' }),
    Object.assign({}, blank, { venue_id: 'V2', postcode: 'N/A', cost_per_hour: 1, max_students: 4, min_students: 4, tutors_happy_here: 'PT', takes_all_seats: true }),
    Object.assign({}, blank, { venue_id: 'V3', link: 'https://meet.google.com/abc-defg-hij', cost_per_hour: 0, max_students: 4, min_students: 1, availability: 'm09', tutors_happy_here: 'PT' })];
  const names = { V1: 'Colliers Wood Library', V2: 'Client House', V3: 'Online', V9: 'No Place Yet' };
  const places = JSON.parse($('return JSON.stringify(' + JSON.stringify(venues) + '.map(v => placeThingPure_(venuePlacePure_(Object.assign({ name: ' + JSON.stringify(names) + '[v.venue_id] }, v), lessonMeet_), "PK")));'));
  if (!Array.isArray(places)) { out.push('the place things not made: ' + places); return out; }
  const tRow = c => [c.id, c.kind, c.words, c.goal, c.set, c.time, c.fields];
  const vRow = v => [v.venue_id, 'venue', JSON.stringify(names[v.venue_id]), 'teaching', '', '', JSON.stringify(v)];
  mk('things', [['id', 'kind', 'words', 'goal', 'set', 'time', 'fields'], ['~moved', 'venue', '', '', '', '', JSON.stringify({ _headers: cols })]]
    .concat(places.map(tRow))
    .concat([tRow({ id: 'PL-home', kind: 'place', words: '"Home"', goal: 'place', set: '["PL"]', time: '', fields: JSON.stringify({ id: 'PL-home', address: '1 Lane', learnerId: 'PL' }) })])
    .concat(venues.map(vRow)).concat([vRow(Object.assign({}, blank, { venue_id: 'V9', cost_per_hour: 9 }))])
    .concat([['PT', 'person', '"Tess"', '', '', '', JSON.stringify({ person_id: 'PT', role: 'tutor', first_name: 'Tess', rate_per_hour: 30, max_students: 4, min_students: 1 })]]));
  mk('events_log', [['at', 'who', 'kind', 'what', 'item', 'data']]); mk('items', [['id', 'kind', 'data_1']]);
  mk('rooms', [['room_id', 'venue', 'name', 'rate_per_hour', 'concession_rate', 'min_capacity', 'max_capacity', 'availability', 'notes', 'active'],
    ['R1', 'Colliers Wood Library', 'Small room 1', 12, 8, 1, 3, 'm09', '', true]]);
  if (plant && plant.pure) $('venuesGonePure_ = ' + plant.pure + ';');
  const view = () => $('clearCache(); const t = placesTab_(); return JSON.stringify({ rows: t.rows.map(r => Object.fromEntries(Object.keys(r).filter(k => k !== "_row").map(k => [k, r[k]]))), headers: t.headers,'
    + ' price: priceData_(), space: ["Colliers Wood Library", "Colliers Wood Library — Small room 1", "Client House", "Nowhere"].map(l => [spaceOf_(l).terms, capacityFor("venue", l), takesAllSeats_(l)]),'
    + ' missing: tabsMissing_([TAB.venues], {}), payload: (() => { try { return getBuild_({}, false, null, () => null, () => {}).payload; } catch (e) { return "threw: " + e.message; } })() });');
  const before = view();
  if (/^threw/.test(before) || JSON.parse(before).rows.length !== 3) { out.push('the read before: ' + before.slice(0, 300)); return out; }
  const job = 'return migrate_(Object.assign({ id: "venues-gone-6dec", backup: "backup_venues_gone_6dec" }, venuesGoneJob_()));';
  const said = $(job);
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const ids = bk.tabs.things.v.slice(1).map(r => r[0] + ':' + r[1]).join(' ');
  const want = places.map(c => c.id + ':place').concat(['PL-home:place', 'V9:venue', 'PT:person']).join(' ');
  if (ids !== want) out.push('things after the job: ' + ids + ' (wanted ' + want + ')');
  const after = view();
  if (after !== before) out.push('a read changed: ' + before.slice(0, 300) + ' -> ' + after.slice(0, 300));
  if (!bk.tabs.backup_venues_gone_6dec || bk.tabs.backup_venues_gone_6dec.v.length !== 5) out.push('the backup does not hold the four rows deleted');
  if ($(job) !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofVenuesGone_();') !== '1 venue row(s) still in things') out.push('the proof does not name the venue row with no place');
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant), breaks: [{ what: 'every venue row deleted, its place or not', pure: '(rows) => rows.filter(r => String(r.kind) === "venue")' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('venues-gone: ' + x));
  console.log('venues-gone: ' + (f.length ? 'FAIL' : 'the venue rows go only where their place is kept; Places, prices and the payload the same; backup first; re-run a no-op'));
  process.exit(f.length ? 1 : 0);
}
