/* GETTING THERE IS WORKED OUT, NEVER TYPED (owner, 29 Nov): a place's lead (minutes to get there: "leave by" on the Docket, and when a
   commitment climbs, js/map.js tickSort_) is the route's minutes from the ORIGIN, the place of the event just before it that day (a lesson, or a
   Docket event with a placeId), else the owner's home (their own address and postcode), by their own `travel_mode` (driving unless they say).
   Online is 0; no address, or no route found, is routeUnknownPure_ (below). Each origin>destination pair's minutes are kept
   in the site's route cache (store-places.gs routesOf_), keyed by the two addresses as written, so the Maps service is asked only when an address changes
   (fixed per pair, not live traffic); a pair with no route is kept as { none: '<day asked>' } (unknown) and asked again on a later day, at most
   once a day per pair (owner, 29 Nov: a failed lookup is retried; a bare null from before is asked again).
   tools/place-lead.js checks it. */
/* AN UNKNOWN ROUTE takes the longest route already known (the owner's own routes, the best measure of how far his places lie), else
   ROUTE_UNKNOWN_MIN: the longest mean trip time per mode in England's National Travel Survey (cycling's, longer than driving's or walking's). because: world+world:nts (a trip from place to place takes time) */
const ROUTE_UNKNOWN_MIN = 22;
const routeUnknownPure_ = R => Object.keys(R || {}).reduce((n, k) => (typeof R[k] === 'number' && R[k] > n ? R[k] : n), ROUTE_UNKNOWN_MIN);
/* HOW A PERSON TRAVELS: schema.json person.fields.travel_mode (laid on the kind by tools/lib/schema.js fieldsInto), its options and default said once there (read when asked, so file order never matters). because: word:derive (least work: a copy is work that helps nobody) */
const travelModeField_ = () => ITEM_STORE_KINDS.kinds.person.fields[colName_('travelMode')];
const travelModePure_ = v => { const m = S(v).trim().toLowerCase(), F = travelModeField_(); return F.options.indexOf(m) >= 0 ? m : F.def; };
const placeWherePure_ = p => [S(p && p.address), S(p && p.postcode)].map(x => x.trim()).filter(Boolean).join(', ');
/* ONLINE IS A PLACE WITH A MEET LINK, never a name (owner, 4 Dec). */
const placeOnlinePure_ = p => !!p && !!lessonMeet_(p.link); /* its Meet link is its `link` (owner, 9 Dec: one link detail) */
const routeKeyPure_ = (mode, from, to) => [mode, from, to].map(x => S(x).trim().toLowerCase().replace(/\s+/g, ' ')).join('|');
/* `events` [{ key, at ('yyyy-mm-ddThh:mm'), place }], `home` an address, `routes` the cache, `ask(from, to, mode)` minutes or null.
   { leads: { key: minutes }, routes (a copy, with what was asked), asked (how many pairs were asked) }. Pure but for `ask`. */
/* because: word:time (travel leads between events taken in time order) */
function placeLeadsPure_(events, home, mode, routes, ask, today) {
  const day0 = S(today || new Date().toISOString()).slice(0, ISO_DAY_LEN);
  const R = Object.assign({}, routes && typeof routes === 'object' ? routes : {}), leads = {}, m = travelModePure_(mode);
  const L = (Array.isArray(events) ? events : []).filter(e => e && e.place && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(S(e.at))).slice()
    .sort((a, b) => (S(a.at) < S(b.at) ? -1 : S(a.at) > S(b.at) ? 1 : 0));
  let asked = 0;
  L.forEach((e, i) => {
    if (placeOnlinePure_(e.place)) { leads[e.key] = 0; return; }
    const day = S(e.at).slice(0, ISO_DAY_LEN), prev = L.slice(0, i).filter(x => S(x.at).slice(0, ISO_DAY_LEN) === day && S(x.at) < S(e.at)).pop();
    const from = prev && !placeOnlinePure_(prev.place) ? placeWherePure_(prev.place) : S(home).trim(), to = placeWherePure_(e.place);
    if (!from || !to) { leads[e.key] = routeUnknownPure_(R); return; }
    const k = routeKeyPure_(m, from, to), p = k.split('|');
    if (p[1] === p[2]) { leads[e.key] = 0; return; }
    const was = R[k], retry = !(k in R) || was == null || (typeof was === 'object' && S(was.none) < day0);
    if (retry && ask) { asked++; let got = null; try { got = ask(from, to, m); } catch (x) { got = null; }
      R[k] = got != null && got !== '' && isFinite(+got) && +got >= 0 ? Math.round(+got) : { none: day0 }; }
    leads[e.key] = typeof R[k] === 'number' ? R[k] : routeUnknownPure_(R);
  });
  return { leads, routes: R, asked };
}
/* THE MAPS SERVICE'S MINUTES for one route (Apps Script's built-in Maps, no key), or null. */
function mapsMinutes_(from, to, mode) {
  try {
    const M = Maps.DirectionFinder.Mode, r = Maps.newDirectionFinder().setOrigin(from).setDestination(to).setMode(M[S(mode).toUpperCase()] || M.DRIVING).getDirections();
    const legs = r && r.routes && r.routes[0] && r.routes[0].legs;
    if (!legs || !legs.length) return null;
    return Math.ceil(legs.reduce((n, l) => n + (+(l.duration && l.duration.value) || 0), 0) / 60);
  } catch (e) { return null; }
}
/* THE OWNER WHOSE PLACES THESE ARE: the site's owner; their home, mode and cached routes. */
function routeOwner_() {
  const R = readKind_('person').rows, row = R.find(r => holdsSite_(r)) || null;
  return row ? { row, home: placeWherePure_(row), mode: travelModePure_(row[colName_('travelMode')]), routes: routesOf_(row) } : null;
}
/* THE LEADS FOR THESE EVENTS, any new pair asked once and kept in the owner's cell. */
function placeLeads_(events) {
  const o = routeOwner_();
  if (!o) return placeLeadsPure_(events, '', 'driving', {}, null).leads;
  const r = placeLeadsPure_(events, o.home, o.mode, o.routes, mapsMinutes_);
  if (r.asked) withWriteLock_(() => {
    clearCache();
    routesPut_(o.row, r.routes);
  }, { wait: 5000, busy: () => null });
  return r.leads;
}
/* EVERY EVENT WITH A PLACE on these days (yyyy-mm-dd): each lesson's occurrences ('L:<id>@<at>') and the owner's Docket events with a placeId
   ('D:<n>@<at>', n its place in the list), each with its place record. */
/* because: word:place+word:time (lessons and docket events happen at a time and a place) */
function placeEventsOn_(days, docketItems) {
  const places = allPlaces_(), out = [], last = days.slice().sort().pop();
  if (!last) return out;
  const add = (pre, it, pl) => lessonOccurPure_(it, last).map(a => S(a).slice(0, ISO_MIN_LEN)).filter(a => days.indexOf(a.slice(0, ISO_DAY_LEN)) >= 0)
    .forEach(a => out.push({ key: pre + '@' + a, at: a, place: pl }));
  placedTasks_().forEach(d => { const pl = placeFindPure_(places, S(d.place), ''); if (pl) add('T:' + S(d[colName_('taskId')] || d.task_id), d, pl); }); /* every task at a place (owner, 13 Dec: a lesson is a task) */
  (docketItems || []).forEach((it, n) => { const pl = it && S(it.placeId) && whenRead_(it).start ? placeFindPure_(places, S(it.placeId), '') : null; if (pl) add('D:' + n, it, pl); });
  return out;
}
/* EVERY TASK AT A PLACE AND A TIME (owner, 13 Dec: a lesson is just a task with people and money): the task rows, not deleted, whose place
   and when are set. because: should.once */
const placedTasks_ = () => itemRows_('task').map(it => Object.assign({ task_id: it.id }, it.data)).filter(d => !S(d[DELETED_F]) && S(d.place) && (whenRead_(d).start || whenRead_(d).dates.length));
/* THE OWNER'S DOCKET EVENTS' LEADS TODAY (by their place in the list): what tickSort_ reads as `lead`, worked out, never stored. */
function docketLeads_(items, now) {
  const day = ISO_DAY_START_RE.test(S(now)) ? S(now).slice(0, ISO_DAY_LEN) : tickIso_(Math.floor(Date.now() / 6e4)).slice(0, ISO_DAY_LEN); // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
  const L = placeLeads_(placeEventsOn_([day], items)), out = {};
  /* keyed by the item's id (S4, 30 Nov), its place in the cell only for an item saved before it had one */
  Object.keys(L).forEach(k => { const m = /^D:(\d+)@/.exec(k), it = m && items[m[1]], key = m && (S(it && it.id) || m[1]); if (m && !(key in out)) out[key] = L[k]; });
  return out;
}
