/* @family. — store-lessons.gs LESSONS, PLACES AND AGREEMENTS ARE THINGS (owner, 4 Dec; fact `site`: a lesson is a task of a teacher and a
   person they teach, at a time; a place where lessons are is a thing; an agreement is a thing with those who agreed as its set, the money
   agreed one of its parts; no child is in money's set). Each is one row of the things tab:
     lesson     words its subject; set its tutor, learner(s), their carers and the owner; time { start, minutes, every, end }; its other fields (ids only)
                every: done again after that number of the day parts of the owner, as the `every` of a Docket task (a plain daily or weekly rrule
                only; any other rrule stays in its fields as said); end: the last day of it and of its agreement
     agreement  set the payer and the tutor, never a child (booking.gs agreementSet_); fields its money, its lesson's id and the paid ticks
     place      words its name; set whose place it is; online when it has a Meet link (placeOnlinePure_)
   Every reader and writer goes through this file: allLessons_, lessonFind_, lessonPut_, allPlaces_, placesOf_, placePut_, routesOf_,
   routesPut_. The old place, each person's `lessons` cell, is read only by the move job (access-job-lessonsThings4Dec.gs), which copies,
   reads back and proves; the cells are never deleted. because: site.holds+should.once */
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
  const every = lessonEveryPure_(o.rrule); if (every) { time.every = every; delete o.rrule; }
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
/* THE PARTS OF THE OWNER'S DAY (settings.json ownerDay), the unit of `every`. because: site.holds (again after a number of parts of the day) */
const lessonParts_ = () => { try { return SHARED_SETTINGS.ownerDay.bounds.length || 1; } catch (e) { return 1; } };
/* AGAIN AFTER N DAY PARTS <-> the plain rrule that says it (FREQ=DAILY or WEEKLY, INTERVAL only when not 1); 0 for any other rrule, kept as said. */
function lessonRrulePure_(every) {
  const days = every / lessonParts_(), w = days % 7 === 0, n = w ? days / 7 : days; // because: world:standards (a week is 7 days, RFC 5545)
  return 'FREQ=' + (w ? 'WEEKLY' : 'DAILY') + (n === 1 ? '' : ';INTERVAL=' + n);
}
function lessonEveryPure_(rrule) {
  /* read by the one repeat reader (js/shared-time.js repeatRead_), counted in the owner's day parts; kept only when it is the plain rule that says it. */
  const r = repeatRead_({ rrule: String(rrule || '') }), days = r && r.min ? r.min / TICK_DAY_MIN : 0, every = days >= 1 && days % 1 === 0 ? days * lessonParts_() : 0;
  return every && lessonRrulePure_(every) === rrule ? every : 0;
}
/* a lesson row (and its agreement row, or null) back as the lesson. */
function lessonJoinPure_(r, a) {
  const o = jsonOr_(r.fields, {}), w = itemJson_(r.words), t = jsonOr_(r.time, {});
  if (w !== undefined) o.subject = w;
  if (t.when !== undefined) o.when = t.when;
  if (t.minutes !== undefined) o.minutes = t.minutes;
  if (t.end !== undefined) o.end = t.end;
  if (t.every) o.rrule = lessonRrulePure_(t.every);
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
/* one place, kept by `owner`, as its things row; and back. */
function placeItemPure_(p, owner) {
  const o = Object.assign({}, p), name = o.name; delete o.name; delete o.lead;
  return { id: S(p.id), kind: 'place', words: name === undefined ? '' : JSON.stringify(name), goal: 'place', set: JSON.stringify(owner ? [S(owner)] : []), time: '', fields: JSON.stringify(o) };
}
function placeJoinPure_(r) { const o = jsonOr_(r.fields, {}), w = itemJson_(r.words); if (w !== undefined) o.name = w; return o; }
/* ONE VENUES ROW AS A PLACE (owner, 4 Dec: venues are of the one place kind): its id, its name, its address (town) and postcode, its
   Meet link as `meet` (online when it has one; any other link kept as `link`), every other cell under its own name, blanks left out. Pure. */
const VENUE_AS_PLACE = { venue_id: 'id', town: 'address' }; // because: site.holds (the venues columns said in the place words)
function venuePlacePure_(v, meetOf) {
  const o = { venue: true };
  Object.keys(v || {}).filter(k => k[0] !== '_' && String(v[k] == null ? '' : v[k]).trim() !== '').forEach(k => { o[VENUE_AS_PLACE[k] || k] = String(v[k]).trim(); });
  const m = meetOf ? meetOf(o.link) : ''; if (m) { o.meet = m; delete o.link; }
  return o;
}
/* THE SAME, whatever the order of keys. */
const sameDeepPure_ = (a, b) => JSON.stringify(taskCanon_(a)) === JSON.stringify(taskCanon_(b)); /* the one key-order-blind compare (post-account.gs taskCanon_). because: should.once */

/* THE KINDS THIS STORE HOLDS: those its writers make. */
const LESSON_KINDS = ['lesson', 'agreement', 'place']; /* agreement: the old rows, read until lesson-money-7dec has moved them */
/* ---------- WHERE THEY ARE READ: things only (the move lessons-things-4dec proven 4 Dec; the old cells are read by no code). */
function lessonImg_() { const img = storeImg_(TAB.things, LESSON_KINDS); img.tab = TAB.things; return img; }
const lessonRowsOf_ = (img, kind) => img.rows.filter(r => S(r.kind) === kind && S(r.id) && S(r.id)[0] !== '~');

/* THE SET OF A LESSON: its tutor, everyone who comes, their carers and the owner. because: should.persons (shown to them only) */
function lessonSetOf_(ls) {
  const who = lessonAllWhoPure_(ls), out = [S(ls.tutorId)].concat(who);
  who.forEach(id => acceptedParents(id).forEach(p => out.push(S(p.person_id))));
  const k = read(TAB.people).rows.find(r => isOwner_(r)); if (k) out.push(S(k.person_id));
  return out.filter((x, i, a) => x && a.indexOf(x) === i);
}

/* IS THIS PERSON IN THE LESSON'S SET (its stored set, else the set its people make). */
const lessonSetHas_ = (ls, id) => (Array.isArray(ls._set) ? ls._set : lessonSetOf_(ls)).indexOf(S(id)) !== -1;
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
function allPlaces_() { return lessonRowsOf_(lessonImg_(), 'place').map(placeJoinPure_); }
/* THE PLACES IN THE VENUES COLUMNS (refactor round 1: one place reader): each place that came from a venue (`venue`) as its venues row was
   read, venuePlacePure_ undone (id the venue_id, address the town, meet the link), each cell as the sheet hands it (storeCellOut_), every
   column there, blank ''. { sheet, headers, rows } as read(tab) gave it; placeSet_ its one write. because: site.holds+should.once */
const PLACE_AS_VENUE = { id: 'venue_id', address: 'town', meet: 'link' }; // because: site.holds (the place words said in the venues columns)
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
  const img = lessonImg_(), h = lessonRowsOf_(img, 'place').find(r => S(r.id) === S(row && row.venue_id));
  if (!h) return [];
  const p = placeJoinPure_(h), changed = [];
  Object.keys(values || {}).forEach(f => {
    const k = VENUE_AS_PLACE[f] || (f === 'link' && S(p.meet) ? 'meet' : f), v = String(values[f] == null ? '' : values[f]).trim();
    if (S(p[k]) === v) return;
    if (v === '') delete p[k]; else p[k] = v;
    row[f] = storeCellOut_(v); changed.push(f);
  });
  if (changed.length) { const c = placeItemPure_(p, ''); c.set = S(h.set); storeItemWrite_(img, c); }
  return changed;
}
/* THE PLACES ONE PERSON KEEPS. */
function placesOf_(personId) {
  return lessonRowsOf_(lessonImg_(), 'place').filter(r => jsonOr_(r.set, []).indexOf(S(personId)) >= 0).map(placeJoinPure_);
}
/* THE ROUTE MINUTES ASKED OF THE MAPS SERVICE: a cache, worked out, never a fact (a script property). */
const ROUTES_PROP = 'PLACE_ROUTES';
function routesOf_(row) {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(ROUTES_PROP) || '{}'); } catch (e) { return {}; }
}
function routesPut_(row, R) {
  try { PropertiesService.getScriptProperties().setProperty(ROUTES_PROP, JSON.stringify(R)); } catch (e) { /* a cache not kept is asked again */ }
}
