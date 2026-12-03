
/* A WEDNESDAY LESSON (owner, 30 Nov): weekly on Wednesdays at 18:30 from 2 Dec, 60 minutes, @family, paid by P006; who comes varies
   each week (`varies`: P012 and P013 both possible, who came recorded per session, lessonSessionPure_), priced by the same rules. No place yet
   (the owner is confirming the street); it is added to the Ledger after. */
const WED_LESSON = { id: 'L-P012-WE', learnerId: 'P012', learnerIds: ['P013'], payerId: 'P006', start: '2026-12-02T18:30', rrule: 'FREQ=WEEKLY;BYDAY=WE', minutes: 60 };
function wedLessonWrong_() {
  const x = allLessons_().find(y => S(y.ls.id) === WED_LESSON.id);
  if (!x) return 'no lesson ' + WED_LESSON.id;
  const ls = lessonFlatPure_(x.ls);
  return S(ls.learnerId) === WED_LESSON.learnerId && (ls.learners || []).join() === 'P012,P013' && ls.varies === true && S(ls.rrule) === WED_LESSON.rrule
    && S(ls.start) === WED_LESSON.start && N(ls.minutes) === WED_LESSON.minutes && S(ls.payerId) === WED_LESSON.payerId && lessonOursPure_(ls)
    && (ls.seatPence || []).length === 2 ? '' : 'lesson ' + WED_LESSON.id + ' not as stated';
}
function wedLesson2DecRun_() {
  clearCache();
  if (!wedLessonWrong_()) return 'nothing to do';
  const owner = read(TAB.people).rows.find(r => isOwner_(r));
  if (!owner) throw new Error('no owner found');
  const me = findPerson('', S(owner.person_id));
  const it = { id: WED_LESSON.id, start: WED_LESSON.start, rrule: WED_LESSON.rrule, rdate: [], varies: true };
  const body = { learnerId: WED_LESSON.learnerId, learnerIds: WED_LESSON.learnerIds, payerId: WED_LESSON.payerId, tutorId: S(me.person_id), minutes: WED_LESSON.minutes,
    end: '', through: LESSON_US, placeId: '', room: '', subject: '', level: '', varies: true };
  clearCache();
  const got = lessonShape_(me, body, it, { standing: true });
  if (got.error) throw new Error(got.error);
  const saved = lessonKeep_(got);
  if (!saved || !saved.id) throw new Error('not saved');
  clearCache();
  return 'the Wednesday lesson made (60 minutes, P012 and P013 varying, @family)';
}
