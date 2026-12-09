/* ONE WHEN (owner, 9 Dec: a task's due date and a lesson's time are the same field): every person's Docket items and every lesson written
   with the one field `when` (js/shared-time.js whenWrite_), from the old `start`, `dates`, `date` and `due`. An item or lesson moves only when
   no time is lost (whenLost_) and it reads the same (whenRead_, and a lesson whole through lessonJoinPure_); any other is left exactly as it is
   and counted by the proof. A task's `due` needs no row change: it is the task's time part, read under its new name `when` (kinds.json task).
   Each row backed up whole first (migrate_); a re-run is "nothing to do". Proven on a book() by tools/checks/when-one.js. The readers'
   fallback to the old names goes in a later PR, once this job is proven live (?jobs=done). because: should.once+should.safe */
/* pure: the cell with each item that moves losslessly moved (whenOne_); null when none does. */
function whenPure_(got) {
  let n = 0;
  ((got && got.lists) || []).forEach(L => { if (!L || !Array.isArray(L.items)) return;
    L.items = L.items.map(it => { const y = whenOne_(it); if (y !== it) n++; return y; }); });
  return n ? got : null;
}
/* a lesson row's time and fields with its when in the one field, or null: none to move, a lesson still tied to an agreement row (its money
   is not read here), a time lost, or the lesson reading any differently. */
const whenStrip_ = o => { const c = JSON.parse(JSON.stringify(o)); WHEN_OLD_.forEach(k => { delete c[k]; }); delete c.when; return c; };
function whenLessonCells_(r) {
  const t = jsonOr_(r.time, {}), f = jsonOr_(r.fields, {});
  if (!WHEN_OLD_.some(k => t[k] !== undefined || f[k] !== undefined) || S(f.agreementId)) return null;
  const was = lessonJoinPure_(r, null), cells = lessonItemsPure_(was, jsonOr_(r.set, []))[0];
  const now = lessonJoinPure_(Object.assign({}, r, { time: cells.time, fields: cells.fields }), null);
  if (whenLost_(was, now).length || JSON.stringify(whenRead_(now)) !== JSON.stringify(whenRead_(was)) || !sameDeepPure_(whenStrip_(now), whenStrip_(was))) return null;
  return { time: cells.time, fields: cells.fields };
}
const whenOneJob_ = () => ({ parts: [
  fieldsAllJob_(whenPure_),
  { tab: lessonImg_().tab, kinds: ['lesson'], from: t => t.rows.filter(r => S(r.kind) === 'lesson' && whenLessonCells_(r)), to: r => whenLessonCells_(r) }],
  said: l => l.length + ' row(s) changed: each Docket item and lesson\'s time written as its one `when` (each item only when no time is lost and it reads the same)' });
/* PROVEN when no Docket item and no lesson could still move. Those left on the old names (a repeat's unread day, a lesson tied to an
   agreement) are named by count only. */
function proofWhenOne_() {
  const people = readKind_('person').rows.filter(r => S(r.person_id) && (g => g && whenPure_(JSON.parse(JSON.stringify(g))))(fieldsAllCell_(r))).length;
  const lessons = lessonRowsOf_(lessonImg_(), 'lesson').filter(r => whenLessonCells_(r)).length;
  return people || lessons ? people + ' person(s)\' Docket and ' + lessons + ' lesson(s) could still move to the one when' : '';
}
