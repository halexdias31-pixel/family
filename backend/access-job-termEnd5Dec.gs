/* LESSONS END AT THE END OF THE TERM (owner, 5 Dec: "none of them are gonna go beyond that date"): every repeating lesson thing whose
   sessions run past the end of the school term its next session is in (js/shared-terms.js tdTermEnd_, the mainstream dates) is given that
   day as its `end`; its booked `dates` past it go too. Nothing else changes: the per-session price, its other fields and the one-off lessons
   stay as they are. A migrate_ job, backup first; a re-run is "nothing to do". Its report lists each lesson id with its old and new last
   session and how many sessions it now has. Proven on a book() by tools/checks/term-end.js. because: owner+word:time */
const termEndToday_ = () => tickIso_(Math.floor(Date.now() / 6e4)).slice(0, ISO_DAY_LEN);
/* pure: the lesson as `ls`, today a yyyy-mm-dd; { end, dates } to write, or null when it already ends by the end of its term. */
function termEndPure_(ls, today) {
  if (!ls || !S(ls.rrule)) return null;
  ls = whenWrite_(Object.assign({}, ls), whenOld_(ls)); /* its old start and dates read the old way (whenOld_), its one when as it is */
  const next = lessonOccurPure_(ls, lessonHorizonPure_(today)).map(d => S(d).slice(0, ISO_DAY_LEN)).find(d => d >= today) || '';
  const end = next ? tdTermEnd_(next) : '';
  if (!end || (S(ls.end) && S(ls.end).slice(0, ISO_DAY_LEN) <= end)) return null;
  const dl = whenRead_(ls).dates;
  return { end, dates: dl.length ? dl.filter(d => S(d).slice(0, ISO_DAY_LEN) <= end) : undefined };
}
/* pure: one line of the report: id, the old last session (or "no end"), the new one, and the sessions it now has. */
function termEndLinePure_(ls, to) {
  ls = whenWrite_(Object.assign({}, ls), whenOld_(ls));
  const from = S(ls.from || '').slice(0, ISO_DAY_LEN), held = e => lessonOccurPure_(ls, e).map(d => S(d).slice(0, ISO_DAY_LEN)).filter(d => d >= from);
  const was = S(ls.end) ? (held(S(ls.end)).pop() || S(ls.end)) : 'no end', now = lessonOccurPure_(Object.assign({}, ls, { end: to.end }), to.end).map(d => S(d).slice(0, ISO_DAY_LEN)).filter(d => d >= from);
  return S(ls.id) + ': last ' + was + ' -> ' + (now[now.length - 1] || to.end) + ', ' + now.length + ' session(s)';
}
/* a lesson row as the lesson, its old `time.start` with it (the store reads `when` alone now). */
const termEndLesson_ = (r, ag) => { const t = jsonOr_(r.time, {}); return Object.assign(lessonJoinPure_(r, ag[agreementIdOf_(r.id)] || null), t.start !== undefined && t.when === undefined ? { start: t.start } : {}); };
const termEndJob_ = () => {
  const today = termEndToday_(), ag = {}, img = lessonImg_(), lines = [];
  lessonRowsOf_(img, 'agreement').forEach(a => { ag[S(a.id)] = a; });
  return { parts: [{ tab: TAB.things, kinds: LESSON_KINDS,
    from: t => t.rows.filter(r => S(r.kind) === 'lesson' && S(r.id) && S(r.id)[0] !== '~' && termEndPure_(termEndLesson_(r, ag), today)),
    to: r => {
      const ls = termEndLesson_(r, ag), to = termEndPure_(ls, today), t = jsonOr_(r.time, {}), f = jsonOr_(r.fields, {});
      lines.push(termEndLinePure_(ls, to));
      t.end = to.end; const set = { time: JSON.stringify(t) };
      if (to.dates && Array.isArray(f.dates)) { f.dates = to.dates; set.fields = JSON.stringify(f); }
      return set;
    } }],
    said: l => l.length + ' lesson(s) ended at the end of the term: ' + lines.join('; ') };
};
/* THE PROOF: no repeating lesson has a session past the end of its term. */
function proofTermEnd_() {
  const today = termEndToday_(), left = allLessons_().filter(x => termEndPure_(x.ls, today)).map(x => S(x.ls.id));
  return left.length ? 'lessons still past the end of the term: ' + left.join(', ') : '';
}
