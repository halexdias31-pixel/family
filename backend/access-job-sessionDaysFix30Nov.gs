/* THE REGULAR CLIENTS AS LESSONS (owner, 29 Nov: his five regulars were only `session` rows in the items tab, so not on his Docket). Each
   session row becomes an official lesson through the site's own path (lessonShape_ then lessonKeep_, post-booking.gs; lessonTell_ is never
   called, and neither reaches notify, deliver_ or mail, so nobody is told): learner its person_id (and its `learners` names matched among the
   payer's children), payer the learner's parent (family_link) else the learner, tutor the owner, the first lesson the first `days` on/after
   SESS_LESSONS_FROM at `start`, weekly on `days`, minutes end - start, end date `last_date` else open-ended, `through` as the row's, a private
   place built from place/address/room (Online carries the Meet link found in `notes`), `paid` the booking's paid tick. The backup tab first
   (every session row, once), read back. A row already moved (a lesson `fromSession` it) is skipped, so a re-run is a no-op; a row the shape
   refuses is named and the job throws (retried) once the rest are kept. The session rows stay. */
const SESS_LESSONS_BACKUP = 'backup_sessions_lessons_29nov', SESS_LESSONS_FROM = '2026-11-30';
const SESS_DAY_ = { mo: 'MO', tu: 'TU', we: 'WE', th: 'TH', fr: 'FR', sa: 'SA', su: 'SU' };
function sessHm_(v) {
  if (v instanceof Date) return ('0' + v.getHours()).slice(-2) + ':' + ('0' + v.getMinutes()).slice(-2);
  const m = /(\d{1,2})[:.](\d{2})/.exec(S(v)) || /^(\d{1,2})$/.exec(S(v).trim());
  return m ? ('0' + m[1]).slice(-2) + ':' + (m[2] || '00') : '';
}
/* WHO A SESSION ROW TEACHES AND WHO PAYS: a row on a parent naming `learners` teaches those children (not the parent), the parent paying;
   otherwise its person, paid by their first parent. ids[0] is the main learner. */
function sessLearners_(d, person) {
  const parents = acceptedParents(S(person.person_id)), payer = parents[0] || person;
  const kids = acceptedChildren(S(payer.person_id)), names = S(d.learners).split(/[,&\n]|\band\b/).map(x => key(x)).filter(Boolean);
  /* `learners` holds ids (names-to-ids-30nov); a name is still read for a row not yet moved */
  const named = names.map(nm => kids.find(c => key(c.person_id) === nm || key(personDisplayName(c)) === nm || key(c.first_name) === nm || key(S(c.first_name) + ' ' + S(c.last_name)) === nm))
    .filter(Boolean).map(c => S(c.person_id)).filter((x, i, a) => a.indexOf(x) === i);
  const teachesKids = !parents.length && named.length && named.indexOf(S(person.person_id)) === -1;
  const ids = teachesKids ? named : [S(person.person_id)].concat(named.filter(x => x !== S(person.person_id)));
  return { payer, ids };
}
/* A SESSION'S MEET LINK, written with or without https:// in its notes. */
function sessMeet_(notes) {
  const m = /(?:https:\/\/)?meet\.google\.com\/[a-z]{3,4}-[a-z]{4}-[a-z]{3,4}/.exec(S(notes));
  return m ? lessonMeet_(m[0].indexOf('https://') === 0 ? m[0] : 'https://' + m[0]) : '';
}
/* A SESSION'S DAYS AS RRULE DAYS: "Mon-Fri" is every day from Monday to Friday, "Mon, Wed-Fri" Monday and Wednesday to Friday (the first
   version read a range as its two ends). */
function sessDays_(text) {
  const week = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'], out = [];
  S(text).toLowerCase().split(/[,;&\/]|\band\b/).forEach(part => {
    const ends = part.split(/\s*(?:-|–|to)\s*/).map(x => (x.match(/mo|tu|we|th|fr|sa|su/) || [''])[0]).filter(Boolean);
    if (ends.length === 2) { let i = week.indexOf(ends[0]); for (let n = 0; n < 7; n++, i = (i + 1) % 7) { out.push(week[i]); if (week[i] === ends[1]) break; } }
    else (part.match(/mo|tu|we|th|fr|sa|su/g) || []).forEach(x => out.push(x));
  });
  return out.map(x => SESS_DAY_[x]).filter((x, i, a) => a.indexOf(x) === i);
}
/* THE LESSONS MADE FROM A RANGE OF DAYS, MADE AGAIN: one whose BYDAY is not its session's days (sessDays_) is taken out of every lessons
   cell, then the move runs again and makes it right; none wrong is "nothing to do". Its backup is the move's (the session rows, kept). */
function sessionDaysFix30NovRun_() {
  clearCache();
  const bad = sessionWrong_();
  if (!Object.keys(bad).length) return 'nothing to do';
  let cells = 0;
  withWriteLock_(() => {
    clearCache();
    const t2 = read(TAB.people);
    t2.rows.forEach(r => { const list = lessonsOfRow_(r), keep = list.filter(ls => !bad[S(ls.fromSession)]);
      if (keep.length !== list.length) { const why = lessonSave_(t2, r, keep); if (why) throw new Error(why); cells++; } });
  }, { block: true, wait: 30000 });
  clearCache();
  return Object.keys(bad).length + ' session lesson(s) not as their rows say taken out of ' + cells + ' cell(s); made again: ' + sessionsToLessons29NovRun_();
}
