
/* SATURDAY'S LESSON (owner, 30 Nov): the owner's personal client P011, weekly on Saturdays at 09:00 from 5 Dec, GCSE, paid by his
   parent P004; `through` Personal, so it makes no business invoice (lessonOursPure_) and shows on the owner's Docket. No past lesson of his
   is in the Ledger, so its length is the owner's usual personal lesson (120 minutes, as his other weekly family lessons) and it has no place yet. */
const SAT_LESSON = { id: 'L-P011-SA', learnerId: 'P011', payerId: 'P004', start: '2026-12-05T09:00', rrule: 'FREQ=WEEKLY;BYDAY=SA', minutes: 120, level: 'GCSE', through: 'Personal' };
function satLessonWrong_() {
  const x = allLessons_().find(y => S(y.ls.id) === SAT_LESSON.id);
  if (!x) return 'no lesson ' + SAT_LESSON.id;
  const ls = x.ls;
  return S(ls.learnerId) === SAT_LESSON.learnerId && S(ls.rrule) === SAT_LESSON.rrule && S(ls.start) === SAT_LESSON.start
    && N(ls.minutes) === SAT_LESSON.minutes && !lessonOursPure_(ls) ? '' : 'lesson ' + SAT_LESSON.id + ' not as stated';
}
function satLesson5DecRun_() {
  clearCache();
  if (!satLessonWrong_()) return 'nothing to do';
  const owner = read(TAB.people).rows.find(r => isOwner_(r));
  if (!owner) throw new Error('no owner found');
  const me = findPerson('', S(owner.person_id));
  const it = { id: SAT_LESSON.id, start: SAT_LESSON.start, rrule: SAT_LESSON.rrule, rdate: [] };
  const body = { learnerId: SAT_LESSON.learnerId, learnerIds: [], payerId: SAT_LESSON.payerId, tutorId: S(me.person_id), minutes: SAT_LESSON.minutes,
    end: '', through: SAT_LESSON.through, placeId: '', room: '', subject: '', level: SAT_LESSON.level };
  clearCache();
  const got = lessonShape_(me, body, it, { standing: true });
  if (got.error) throw new Error(got.error);
  const saved = lessonKeep_(got);
  if (!saved || !saved.id) throw new Error('not saved');
  clearCache();
  return 'the Saturday lesson made (' + SAT_LESSON.minutes + ' minutes, Personal)';
}
