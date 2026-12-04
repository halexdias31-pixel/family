/* @family. — store-lessons.gs LESSONS, PLACES AND AGREEMENTS ARE THINGS (owner, 4 Dec; fact `site`: a lesson is a task of a teacher and a
   person they teach, at a time; a place where lessons are is a thing; an agreement is a thing with those who agreed as its set, the money
   agreed one of its parts; no child is in money's set). Each is one row of the things tab:
     lesson     words its subject; set its tutor, learner(s), their carers and the keeper; time { start, minutes }; its other fields (ids only)
     agreement  set the payer and the tutor, never a child (booking.gs agreementSet_); fields its money, its lesson's id and the paid ticks
     place      words its name; set whose place it is; online when it has a Meet link (placeOnlinePure_)
   Every reader and writer goes through this file: allLessons_, lessonFind_, lessonPut_, allPlaces_, placesOf_, placePut_, routesOf_,
   routesPut_. The old place, each person's `lessons` cell, is read only by the move job (access-job-lessonsThings4Dec.gs), which copies,
   reads back and proves; the cells are never deleted. because: site.holds+should.once */
/* THE IDS OF ONE AGREEMENT: its lesson's, prefixed. */
const agreementIdOf_ = lessonId => 'A-' + S(lessonId);
const jsonOr_ = (v, d) => { const x = thingJson_(v); return x === undefined ? d : x; };

/* ---------- PURE: one lesson as its things rows, and back. Each value held once: nothing dropped, nothing added. */
/* `ls` a lesson as the site uses it; `set` the ids of its set. [lessonCells, agreementCells?], each { id, kind, words, goal, set, time, fields }. */
function lessonThingsPure_(ls, set) {
  const { subject, start, minutes, agreement, ...o } = ls, out = [], ag = agreement && typeof agreement === 'object' ? agreement : null;
  const time = {}; if (start !== undefined) time.start = start; if (minutes !== undefined) time.minutes = minutes;
  let a = null;
  if (ag) {
    const f = Object.assign({ lessonId: S(ls.id) }, ag); delete f.set;
    if (o.paid !== undefined) { f.paid = o.paid; delete o.paid; }
    o.agreementId = agreementIdOf_(ls.id);
    a = { id: o.agreementId, kind: 'agreement', words: '', goal: 'agreement', set: JSON.stringify(Array.isArray(ag.set) ? ag.set : []), time: '', fields: JSON.stringify(f) };
  }
  out.push({ id: S(ls.id), kind: 'lesson', words: subject === undefined ? '' : JSON.stringify(subject), goal: 'lesson',
    set: JSON.stringify(set || []), time: Object.keys(time).length ? JSON.stringify(time) : '', fields: JSON.stringify(o) });
  if (a) out.push(a);
  return out;
}
/* a lesson row (and its agreement row, or null) back as the lesson. */
function lessonJoinPure_(r, a) {
  const o = jsonOr_(r.fields, {}), w = thingJson_(r.words), t = jsonOr_(r.time, {});
  if (w !== undefined) o.subject = w;
  if (t.start !== undefined) o.start = t.start;
  if (t.minutes !== undefined) o.minutes = t.minutes;
  const aid = o.agreementId; delete o.agreementId;
  if (aid && a) {
    const f = jsonOr_(a.fields, {}); delete f.lessonId;
    if (f.paid !== undefined) { o.paid = f.paid; delete f.paid; }
    o.agreement = Object.assign({ set: jsonOr_(a.set, []) }, f);
  }
  return o;
}
/* one place, kept by `owner`, as its things row; and back. */
function placeThingPure_(p, owner) {
  const o = Object.assign({}, p), name = o.name; delete o.name; delete o.lead;
  return { id: S(p.id), kind: 'place', words: name === undefined ? '' : JSON.stringify(name), goal: 'place', set: JSON.stringify(owner ? [S(owner)] : []), time: '', fields: JSON.stringify(o) };
}
function placeJoinPure_(r) { const o = jsonOr_(r.fields, {}), w = thingJson_(r.words); if (w !== undefined) o.name = w; return o; }
/* THE SAME, whatever the order of keys. */
const sameDeepPure_ = (a, b) => { const c = v => (Array.isArray(v) ? v.map(c) : v && typeof v === 'object' ? Object.keys(v).sort().map(k => [k, c(v[k])]) : v); return JSON.stringify(c(a)) === JSON.stringify(c(b)); }; // because: should.safe (the job's report and refusals in words the keeper reads; a move that could lose data stops)

/* THE KINDS THIS STORE HOLDS: those its writers make. */
const LESSON_KINDS = lessonThingsPure_({ agreement: {} }, []).concat([placeThingPure_({})]).map(c => c.kind);
/* ---------- WHERE THEY ARE READ: things once the move is proven (PROVEN_ of the job), the old cells until then. */
const LESSONS_JOB = 'lessons-things-4dec';
let LESSONS_THERE_ = null;
function lessonsInThings_() {
  if (LESSONS_THERE_ !== null) return LESSONS_THERE_;
  try { LESSONS_THERE_ = !!PropertiesService.getScriptProperties().getProperty('PROVEN_' + LESSONS_JOB); } catch (e) { LESSONS_THERE_ = false; }
  return LESSONS_THERE_;
}
function lessonImg_() { const img = storeImg_(TAB.things, LESSON_KINDS); img.tab = TAB.things; return img; }
const lessonRowsOf_ = (img, kind) => img.rows.filter(r => S(r.kind) === kind && S(r.id) && S(r.id)[0] !== '~');

/* THE SET OF A LESSON: its tutor, everyone who comes, their carers and the keeper. because: should.persons (shown to them only) */
function lessonSetOf_(ls) {
  const who = lessonAllWhoPure_(ls), out = [S(ls.tutorId)].concat(who);
  who.forEach(id => acceptedParents(id).forEach(p => out.push(S(p.person_id))));
  const k = read(TAB.people).rows.find(r => isOwner_(r)); if (k) out.push(S(k.person_id));
  return out.filter((x, i, a) => x && a.indexOf(x) === i);
}

/* EVERY LESSON: [{ ls, row }], `row` the learner's person row. */
function allLessons_() {
  if (!lessonsInThings_()) { const out = []; read(TAB.people).rows.forEach(r => lessonsCellOf_(r).forEach(ls => out.push({ row: r, ls }))); return out; }
  const img = lessonImg_(), ag = {};
  lessonRowsOf_(img, 'agreement').forEach(a => { ag[S(a.id)] = a; });
  return lessonRowsOf_(img, 'lesson').map(r => { const ls = lessonJoinPure_(r, ag[agreementIdOf_(r.id)] || null); return { ls, row: findPerson('', S(ls.learnerId)) || {} }; });
}
function lessonFind_(id) { const x = allLessons_().find(y => S(y.ls.id) === S(id)); return x ? x.ls : null; }
/* THE ONE WRITE OF A LESSON (callers hold the lock): '' or why not. */
function lessonPut_(ls) {
  if (!lessonsInThings_()) {
    const t = read(TAB.people), row = t.rows.find(r => lessonsCellOf_(r).some(x => S(x.id) === S(ls.id))) || t.rows.find(r => S(r.person_id) === S(ls.learnerId));
    if (!row) return 'no learner'; // because: persons (a lesson is of a person taught)
    return lessonSave_(t, row, lessonsCellOf_(row).filter(x => S(x.id) !== S(ls.id)).concat([ls]));
  }
  lessonThingsPure_(ls, lessonSetOf_(ls)).forEach(c => thingWrite_(lessonImg_(), c));
  return '';
}
/* EVERY PLACE: the kept places, then the venues (one place kind: online when it has a Meet link). */
function allPlaces_() {
  let kept = [];
  if (!lessonsInThings_()) read(TAB.people).rows.forEach(r => { const c = lessonsCellAll_(r); if (Array.isArray(c.places)) c.places.forEach(p => kept.push(p)); });
  else kept = lessonRowsOf_(lessonImg_(), 'place').map(placeJoinPure_);
  const venues = read(TAB.venues).rows.filter(v => S(v.name) && S(v.venue_id) && !kept.some(p => S(p.id) === S(v.venue_id)))
    .map(v => ({ id: S(v.venue_id), name: S(v.name), postcode: S(v.postcode), address: S(v.town), meet: lessonMeet_(v.link), venue: true }));
  return kept.concat(venues);
}
/* THE PLACES ONE PERSON KEEPS. */
function placesOf_(personId) {
  if (!lessonsInThings_()) { const r = read(TAB.people).rows.find(x => S(x.person_id) === S(personId)); const c = lessonsCellAll_(r); return Array.isArray(c.places) ? c.places : []; }
  return lessonRowsOf_(lessonImg_(), 'place').filter(r => jsonOr_(r.set, []).indexOf(S(personId)) >= 0).map(placeJoinPure_);
}
/* ONE PLACE KEPT BY `owner` (callers hold the lock): '' or why not. */
function placePut_(p, owner) {
  if (!lessonsInThings_()) {
    const t = read(TAB.people), row = t.rows.find(r => S(r.person_id) === S(owner));
    return lessonSave_(t, row, lessonsCellOf_(row), placesOf_(owner).filter(x => S(x.id) !== S(p.id)).concat([p]));
  }
  thingWrite_(lessonImg_(), placeThingPure_(p, owner));
  return '';
}
/* THE ROUTE MINUTES ASKED OF THE MAPS SERVICE: a cache, worked out, never a fact (a script property; the old cell until the move). */
const ROUTES_PROP = 'PLACE_ROUTES';
function routesOf_(row) {
  if (!lessonsInThings_()) return lessonsCellAll_(row).routes || {};
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(ROUTES_PROP) || '{}'); } catch (e) { return {}; }
}
function routesPut_(row, R) {
  if (!lessonsInThings_()) { const t = read(TAB.people), r = t.rows.find(x => S(x.person_id) === S(row.person_id)); if (r) lessonSave_(t, r, lessonsCellOf_(r), null, R); return; }
  try { PropertiesService.getScriptProperties().setProperty(ROUTES_PROP, JSON.stringify(R)); } catch (e) { /* a cache not kept is asked again */ }
}
