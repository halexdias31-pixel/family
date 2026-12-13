/* @family. — store-lessons.gs LESSONS, PLACES AND AGREEMENTS ARE THINGS (owner, 4 Dec; fact `site`: a lesson is a task of a teacher and a
   person they teach, at a time; a place where lessons are is a thing; an agreement is a thing with those who agreed as its set, the money
   agreed one of its parts; no child is in money's set). Each is one row of the things tab:
     lesson     words its subject; set its tutor, learner(s), their carers and the owner; time { when, minutes, hours, end }; its other fields (ids only)
                hours: done again after that number of hours, as a Docket task's every N hours (a plain daily or weekly rrule
                only; any other rrule stays in its fields as said); end: the last day of it and of its agreement
     agreement  set the payer and the tutor, never a child (booking.gs agreementSet_); fields its money, its lesson's id and the paid ticks
     place      words its name; set whose place it is; online when it has a Meet link (placeOnlinePure_)
   Every reader and writer goes through this file: allLessons_, lessonFind_, lessonPut_, allPlaces_, placesOf_, placePut_, routesOf_,
   routesPut_. The old copy on each person (their `lessons` field) is gone
   (person-lessons-gone-9dec): no code reads or writes it (tools/checks/person-lessons.js). because: site.holds+should.once */
/* THE IDS OF ONE AGREEMENT: its lesson's, prefixed. */
const agreementIdOf_ = lessonId => 'A-' + S(lessonId);
const jsonOr_ = (v, d) => { const x = itemJson_(v); return x === undefined ? d : x; };

/* ---------- PURE: one lesson as its things rows, and back. Each value held once: nothing dropped, nothing added. */
/* `ls` a lesson as the site uses it; `set` the ids of its set. [lessonCells, agreementCells?], each { id, kind, words, goal, set, time, fields }. */
function lessonItemsPure_(ls, set) {
  /* ONE WHEN (owner, 9 Dec): its start and booked dates are its one `when` in its time part (whenWrite_), never `start` or `dates`. */
  const when = whenWrite_(Object.assign({}, ls), whenRead_(ls)).when;
  const { subject, minutes, end, agreement, ...o } = ls, out = [], ag = agreement && typeof agreement === 'object' ? agreement : null;
  WHEN_OLD_.forEach(f => { delete o[f]; }); delete o.when;
  const time = {}; if (when !== undefined) time.when = when; if (minutes !== undefined) time.minutes = minutes; if (end !== undefined) time.end = end;
  const hours = lessonEveryPure_(o.rrule); if (hours) { time.hours = hours; delete o.rrule; }
  /* ONE LESSON, ITS MONEY IN IT (step 4, 7 Dec: lesson + agreement -> one lesson): what was agreed is the lesson's own `money`, its set
     (the payer and the tutor, never a child) inside it; the lesson as the site reads it is the same (lessonJoinPure_ gives `agreement` back). */
  const a = null;
  if (ag) {
    const m = Object.assign({}, ag, { set: Array.isArray(ag.set) ? ag.set : [] });
    if (o.paid !== undefined) { m.paid = o.paid; delete o.paid; }
    o.money = m;
  }
  out.push({ id: S(ls.id), kind: 'lesson', words: subject === undefined ? '' : JSON.stringify(subject), goal: 'lesson',
    set: JSON.stringify(set || []), time: Object.keys(time).length ? JSON.stringify(time) : '', fields: JSON.stringify(o) });
  if (a) out.push(a);
  return out;
}
/* AGAIN AFTER N HOURS (owner, 9 Dec: no parts of the day; once `every` in the owner's day parts, moved by day-parts-gone-9dec) <-> the plain
   rrule that says it (FREQ=DAILY or WEEKLY, INTERVAL only when not 1); 0 for any other rrule, kept as said. */
function lessonRrulePure_(hours) {
  const days = hours / 24, w = days % 7 === 0, n = w ? days / 7 : days; // because: world:standards (a day is 24 hours, a week 7 days, RFC 5545)
  return 'FREQ=' + (w ? 'WEEKLY' : 'DAILY') + (n === 1 ? '' : ';INTERVAL=' + n);
}
function lessonEveryPure_(rrule) {
  /* read by the one repeat reader (js/shared-time.js repeatRead_), in hours; kept only when it is the plain rule that says it. */
  const r = repeatRead_({ rrule: String(rrule || '') }), days = r && r.min ? r.min / TICK_DAY_MIN : 0, hours = days >= 1 && days % 1 === 0 ? days * 24 : 0;
  return hours && lessonRrulePure_(hours) === rrule ? hours : 0;
}
/* a lesson row (and its agreement row, or null) back as the lesson. */
function lessonJoinPure_(r, a) {
  const o = jsonOr_(r.fields, {}), w = itemJson_(r.words), t = jsonOr_(r.time, {});
  if (w !== undefined) o.subject = w;
  if (t.when !== undefined) o.when = t.when;
  if (t.minutes !== undefined) o.minutes = t.minutes;
  if (t.end !== undefined) o.end = t.end;
  if (t.hours) o.rrule = lessonRrulePure_(t.hours);
  /* the money in the lesson (since lesson-money-7dec), else the old agreement row. */
  if (o.money && typeof o.money === 'object') {
    const m = Object.assign({}, o.money); delete o.money; delete o.agreementId;
    if (m.paid !== undefined) { o.paid = m.paid; delete m.paid; }
    o.agreement = Object.assign({ set: Array.isArray(m.set) ? m.set : [] }, m);
    return o;
  }
  const aid = o.agreementId; delete o.agreementId;
  if (aid && a) {
    const f = jsonOr_(a.fields, {}); delete f.lessonId;
    if (f.paid !== undefined) { o.paid = f.paid; delete f.paid; }
    o.agreement = Object.assign({ set: jsonOr_(a.set, []) }, f);
  }
  return o;
}
/* A PLACE IS A PERSON ROW (owner, 10 Dec: a place is an account no one signs into): one place, kept by `owner`, as its things row of kind
   person, its goal `place` (what makes it one, as `teaches` makes a tutor), its set [its own id, the owner] as a person's [person_id,
   shared_with]; and back (placeJoinPure_). place-person-10dec moved the old place rows. because: should.once */
const PLACE_GOAL_ = 'place';
function placeItemPure_(p, owner) {
  const o = Object.assign({}, p), name = o.name; delete o.name; delete o.lead;
  return { id: S(p.id), kind: 'person', words: name === undefined ? '' : JSON.stringify(name), goal: PLACE_GOAL_, set: JSON.stringify([S(p.id), owner ? S(owner) : null]), time: '', fields: JSON.stringify(o) };
}
function placeJoinPure_(r) { const o = jsonOr_(r.fields, {}), w = itemJson_(r.words); if (w !== undefined) o.name = w; return o; }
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

/* THE KINDS THIS STORE HOLDS: those its writers make. */
const LESSON_KINDS = ['lesson', 'agreement', 'person']; /* agreement: the old rows, read until lesson-money-7dec has moved them */
/* ---------- WHERE THEY ARE READ: things only (the lesson rows are the only truth). */
function lessonImg_() { const img = storeImg_(TAB.things, LESSON_KINDS); img.tab = TAB.things; return img; }
const lessonRowsOf_ = (img, kind) => img.rows.filter(r => S(r.kind) === kind && S(r.id) && S(r.id)[0] !== '~');
/* THE ONE PLACE READER (owner, 10 Dec: a place is a person row): the person rows that are places, every one, or the one of this id. Every
   place read (allPlaces_, placeSet_, placesOf_, a lesson's or a Docket item's placeId, the venues and pricing through placesTab_) is this. */
const personRows_ = img => lessonRowsOf_(img, 'person');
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

/* THE SET OF A LESSON: its tutor, everyone who comes and the owner. because: should.persons (shown to them only) */
function lessonSetOf_(ls) {
  const who = lessonAllWhoPure_(ls), out = [S(ls.tutorId)].concat(who);
  const k = read(TAB.people).rows.find(r => holdsSite_(r)); if (k) out.push(S(k.person_id));
  return out.filter((x, i, a) => x && a.indexOf(x) === i);
}

/* IS THIS PERSON IN THE LESSON'S SET (its stored set, else the set its people make). */
/* AND ITS MADE BY AND SHARED WITH, the one pair every stored kind has (owner, 9 Dec). */
const lessonSetHas_ = (ls, id) => (Array.isArray(ls._set) ? ls._set : lessonSetOf_(ls)).concat(S(ls[colName_('madeBy')]), S(ls[colName_('sharedWith')]).split(',')).map(S).filter(Boolean).indexOf(S(id)) !== -1;
/* EVERY LESSON: [{ ls, row }], `row` the learner's person row. */
function allLessons_() {
  const img = lessonImg_(), ag = {};
  lessonRowsOf_(img, 'agreement').forEach(a => { ag[S(a.id)] = a; });
  return lessonRowsOf_(img, 'lesson').map(r => { const ls = lessonJoinPure_(r, ag[agreementIdOf_(r.id)] || null);
    /* ITS SET, kept out of sight (never sent): who may see it (lessonViewAs_). */
    Object.defineProperty(ls, '_set', { value: (jsonOr_(r.set, []) || []).map(S).filter(Boolean), enumerable: false });
    return { ls, row: findPerson('', S(ls.learnerId)) || {} }; });
}
function lessonFind_(id) { const x = allLessons_().find(y => S(y.ls.id) === S(id)); return x ? x.ls : null; }
/* THE ONE WRITE OF A LESSON (callers hold the lock): '' or why not. */
function lessonPut_(ls) {
  lessonItemsPure_(ls, lessonSetOf_(ls)).forEach(c => storeItemWrite_(lessonImg_(), c));
  return '';
}
/* EVERY PLACE: the place things (the move venues-places-4dec proven; the venues rows are read by no code). because: site.holds+should.once */
function allPlaces_() { return placeRows_(lessonImg_()).map(placeJoinPure_); }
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
  const img = lessonImg_(), h = placeRowById_(img, row && row.venue_id);
  if (!h) return [];
  const p = placeJoinPure_(h), changed = [];
  Object.keys(values || {}).forEach(f => {
    const k = VENUE_AS_PLACE[f] || f, v = String(values[f] == null ? '' : values[f]).trim();
    if (S(p[k]) === v) return;
    if (v === '') delete p[k]; else p[k] = v;
    row[f] = storeCellOut_(v); changed.push(f);
  });
  if (changed.length) { const c = placeItemPure_(p, ''); c.set = S(h.set); storeItemWrite_(img, c); }
  return changed;
}
/* THE PLACES ONE PERSON KEEPS. */
function placesOf_(personId) {
  return placeRows_(lessonImg_()).filter(r => (jsonOr_(r.set, []) || []).slice(1).indexOf(S(personId)) >= 0).map(placeJoinPure_);
}
/* THE ROUTE MINUTES ASKED OF THE MAPS SERVICE: a cache, worked out, never a fact (a script property). */
const ROUTES_PROP = 'PLACE_ROUTES';
function routesOf_(row) {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(ROUTES_PROP) || '{}'); } catch (e) { return {}; }
}
function routesPut_(row, R) {
  try { PropertiesService.getScriptProperties().setProperty(ROUTES_PROP, JSON.stringify(R)); } catch (e) { /* a cache not kept is asked again */ }
}
