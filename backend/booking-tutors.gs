/* THE TIMED TASKS A PERSON IS ON (owner, 13 Dec: a lesson is a task): its people (person_id) name them. */
const tasksTimed_ = () => taskRows_('task').map(it => it.data).filter(d => !S(d[DELETED_F]) && (whenRead_(d).start || whenRead_(d).dates.length));
const tasksWith_ = id => (TASKS_WITH_BY_ ? TASKS_WITH_BY_[S(id)] || [] : tasksTimed_().filter(d => listOf_(d[colName_('personId')]).map(S).indexOf(S(id)) !== -1));
/* EVERY PERSON'S TIMED TASKS, FROM ONE PASS (coordinator, 30 Dec: live, each tutor's card walked every task three times, ~60 ms a tutor):
   tasksWithAll_ runs fn with the index set (no write happens inside a build: get-people.gs getPeople_) and drops it after.
   tools/checks/tutor-avail-once.js */
let TASKS_WITH_BY_ = null;
function tasksWithAll_(fn) {
  if (TASKS_WITH_BY_) return fn();
  const by = {}; tasksTimed_().forEach(d => listOf_(d[colName_('personId')]).map(S).filter((x, i, a) => x && a.indexOf(x) === i).forEach(x => (by[x] = by[x] || []).push(d)));
  TASKS_WITH_BY_ = by; QUAL_FACTS_BY_ = {}; /* (their qualifications too, indexed at the first ask: core.gs qualFactsOf_) */
  try { return fn(); } finally { TASKS_WITH_BY_ = null; QUAL_FACTS_BY_ = null; }
}
/* THIS TUTOR'S AVAILABILITY NOW: the gaps in their Docket (post-booking.gs docketTasksOf_) and the lessons they teach (availFromGapsPure_). */
function tutorAvail_(r) {
  const id = pidOf_(r), now = tickIso_(Math.floor(Date.now() / 6e4));
  return availFromGapsPure_(docketTasksOf_(r), id ? tasksWith_(id) : [], now);
}
/* THE HOURS A PROFILE SAYS (audit 1 Dec, point 10): only gaps in a Docket the tutor has filled; an empty Docket is no stored hours, so none are said. */
function tutorHoursSaid_(r, avail) {
  const id = pidOf_(r), has = docketTasksOf_(r).length || (id && tasksWith_(id).length);
  return has ? (avail === undefined ? tutorAvail_(r) : avail) : '';
}
/* WHAT A TUTOR IS DOING ON THE ACTUAL DATES (owner, 29 Nov: per date, never a weekly pattern): every occurrence, up to `untilDay`, of each
   timed Docket event (its own start, rrule UNTIL/COUNT, exdates and moves: lessonOccurPure_; its `minutes`, else an hour; a bare day the whole
   day) and of each lesson they teach (its own `dates`, less its cancelled ones). [[from, to]] in minutes. Pure. */
/* WHO CAN TAKE A LESSON (owner, 29 Nov), derived, never ticked: the subject and level among what they teach (their qualifications, when they
   have any; none says nothing against them), and no occurrence overlapping another lesson they teach ON THAT DATE (`busy`, tutorBusyPure_):
   one person cannot be in two lessons at once. Nothing else: no teaching hours, Docket gaps or travel time are asked, since the people agree
   the time outside the site and the site stops no one doing what time allows (3 Dec). because: owner+should.now+persons
   `quals` [{ subject, level, teach, spec }]. '' or why not. Pure. */
