/* LESSON + AGREEMENT -> ONE LESSON (owner-approved SSOT merge, 7 Dec): each lesson's agreement row (A-<lesson id>: its money and its set, the
   payer and the tutor) is written into the lesson as its own `money` (store-lessons.gs lessonItemsPure_), and the agreement row cut. Each lesson
   must read exactly as before (lessonJoinPure_: subject, time, money, paid, the agreement's set), or the job stops with nothing changed; an
   agreement with no lesson is left and named. Backup first (every row whole); a re-run is "nothing to do". Proven on a book() by
   tools/checks/lesson-money.js. because: should.once+should.safe */
function lessonMoneyPlan_(img) {
  const ag = {}, out = { lessons: {}, cut: {} };
  lessonRowsOf_(img, 'agreement').forEach(a => { ag[S(a.id)] = a; });
  lessonRowsOf_(img, 'lesson').forEach(r => {
    const f = jsonOr_(r.fields, {}), a = f.agreementId ? ag[S(f.agreementId)] : null;
    if (!a) return;
    const was = lessonJoinPure_(r, a), cells = lessonItemsPure_(was, jsonOr_(r.set, []))[0];
    const now = lessonJoinPure_(Object.assign({}, r, { fields: cells.fields }), null);
    if (!sameDeepPure_(now, was)) throw new Error('the lesson ' + S(r.id) + ' would read differently - nothing changed');
    out.lessons[S(r.id)] = cells.fields; out.cut[S(a.id)] = 1;
  });
  return out;
}
function lessonMoneyJob_() {
  const plan = lessonMoneyPlan_(lessonImg_());
  return { parts: [
    { tab: TAB.things, kinds: ['lesson'], from: t => t.rows.filter(r => S(r.kind) === 'lesson' && plan.lessons[S(r.id)] !== undefined), to: r => ({ fields: plan.lessons[S(r.id)] }) },
    { tab: TAB.things, kinds: ['agreement'], from: t => t.rows.filter(r => S(r.kind) === 'agreement' && plan.cut[S(r.id)]), to: () => null }],
    said: l => l.length + ' change(s): each lesson holds its own money, its agreement row cut' };
}
function proofLessonMoney_() {
  const img = lessonImg_(), lessons = lessonRowsOf_(img, 'lesson');
  const tied = lessons.filter(r => S(jsonOr_(r.fields, {}).agreementId)).length;
  return tied ? tied + ' lesson(s) still read their money from an agreement row' : '';
}
