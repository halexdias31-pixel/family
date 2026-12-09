/* THE LESSON ROW IS THE ONLY TRUTH (owner, 9 Dec): each person's old `lessons` field ({ v, lessons: [...], places?, routes? }), a stale copy
   of the lesson rows with their dates worked out once, is backed up whole (its old value in backup_person_lessons_9dec), read back, then cut.
   Before anything is written the job proves two things, and refuses (nothing changed) when either fails:
     1. every lesson a copy holds is a lesson row (by id), and the copy's dates differ from the row's only by dates after the row's own end
        (a lesson that stopped: those dates disappear with the copy, as the owner confirmed);
     2. each person's lesson list as the site draws it (every lesson row they may see, as lessonForViewerPure_ sends it, with its dates) is the
        same after the cut as before it.
   Every other part of a person row is left as it was. A re-run is "nothing to do". Proven on a book() by tools/checks/person-lessons.js; and
   tools/checks/person-lessons.js fails if any other code reads or writes a person's `lessons` field again. because: should.once+should.safe */
const PERSON_LESSONS_F_ = 'lessons';
const personLessonsHas_ = r => !!r && r[PERSON_LESSONS_F_] !== undefined && r[PERSON_LESSONS_F_] !== null && S(r[PERSON_LESSONS_F_]) !== '';
/* the copy as a list of lessons ([] when it cannot be read). Pure. */
function personLessonsCopyPure_(v) {
  let c = v; if (typeof c === 'string') { try { c = JSON.parse(c); } catch (e) { c = null; } }
  return c && typeof c === 'object' && Array.isArray(c.lessons) ? c.lessons : [];
}
/* A LESSON'S DATES (minutes, ISO), as listed, else drawn from its rule to its end (an open one a year ahead). */
function personLessonsDates_(ls) {
  const w = whenRead_(ls);
  if (w.dates.length) return w.dates.map(d => S(d).slice(0, ISO_MIN_LEN));
  return lessonOccurPure_(ls, S(ls.end) || lessonHorizonPure_(tickIso_(Math.floor(Date.now() / 6e4)))).map(d => S(d).slice(0, ISO_MIN_LEN));
}
/* A COPY'S LESSON IN THE ONE `when` (the copies were written before 9 Dec: their old `start` and `dates`). Pure. */
function personLessonsWhenPure_(c) {
  if (!c || typeof c !== 'object' || c.when !== undefined) return c;
  const d = [].concat(c.dates || []).filter(Boolean);
  return Object.assign({}, c, { when: d.length ? { start: c.start, dates: d } : c.start });
}
/* 1. EACH COPY AGAINST THE LESSON ROWS: { bad: [why], gone: { lessonId: n dates past its end } }. `rows` from allLessons_. Pure but for the dates. */
function personLessonsCompare_(people, rows) {
  const byId = {}, bad = [], gone = {};
  rows.forEach(x => { byId[S(x.ls.id)] = x.ls; });
  people.filter(personLessonsHas_).forEach(r => personLessonsCopyPure_(r[PERSON_LESSONS_F_]).forEach(c => {
    const id = S(c && c.id), row = byId[id];
    if (!row) { bad.push(pidOf_(r) + ': lesson ' + (id || '(no id)') + ' is in the copy but is no lesson row'); return; }
    const have = personLessonsDates_(row), end = S(row.end).slice(0, ISO_DAY_LEN);
    const extra = personLessonsDates_(personLessonsWhenPure_(c)).filter(d => have.indexOf(d) < 0);
    const wrong = extra.filter(d => !end || d.slice(0, ISO_DAY_LEN) <= end);
    if (wrong.length) { bad.push(pidOf_(r) + ': lesson ' + id + ' has ' + wrong.length + ' date(s) the row does not, not after its end'); return; }
    if (extra.length) gone[id] = Math.max(gone[id] || 0, extra.length);
  }));
  return { bad, gone };
}
/* 2. EACH PERSON'S LESSON LIST AS THE SITE DRAWS IT, from the lesson rows: { personId: JSON }. */
function personLessonsSite_() {
  clearCache();
  const all = allLessons_(), out = {};
  readKind_('person').rows.filter(r => pidOf_(r)).forEach(me => {
    out[pidOf_(me)] = JSON.stringify(all.map(x => { const as = lessonViewAs_(me, x.ls), o = as ? lessonForViewerPure_(x.ls, as) : null;
      return o ? [S(x.ls.id), as, taskCanon_(o), personLessonsDates_(x.ls)] : null; }).filter(Boolean));
  });
  return out;
}
function personLessonsJob_() {
  clearCache();
  const people = readKind_('person').rows, cmp = personLessonsCompare_(people, allLessons_());
  if (cmp.bad.length) throw new Error('a copy is not the lesson rows - nothing changed: ' + cmp.bad.slice(0, 5).join('; '));
  const before = people.some(personLessonsHas_) ? personLessonsSite_() : {};
  return { parts: [{ tab: TAB.people, from: t => t.rows.filter(personLessonsHas_), to: () => ({ [PERSON_LESSONS_F_]: undefined }) }],
    said: l => {
      const after = personLessonsSite_(), diff = Object.keys(before).concat(Object.keys(after)).filter((k, i, a) => a.indexOf(k) === i && before[k] !== after[k]);
      if (diff.length) throw new Error(diff.length + ' person(s) see a different lesson list after the cut');
      const g = Object.keys(cmp.gone);
      return l.length + ' person(s) lost their old lessons copy; every lesson list on the site the same before and after'
        + (g.length ? '; dates past their lesson\'s end gone with the copy: ' + g.map(id => cmp.gone[id]).reduce((a, b) => a + b, 0) + ' in ' + g.length + ' lesson(s)' : ''); } };
}
function proofPersonLessons_() {
  clearCache();
  const n = readKind_('person').rows.filter(personLessonsHas_).length;
  return n ? n + ' person(s) still hold an old lessons copy' : '';
}
