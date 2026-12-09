
/* THE OWNER'S WEEK (owner, 30 Nov): subjects he stated for lessons already in the Ledger, by learner id (never a name), written only where
   the lesson has none; no price is touched. Tuesday's lessons for the first learner: Maths, KS2; for the second: Maths, English and Science. */
const WEEK_SUBJECTS_1DEC = [
  { learnerId: 'P1792050400971', day: 'TU', subject: 'Maths', level: 'KS2' },
  { learnerId: 'P1794231118602', day: 'TU', subject: 'Maths, English, Science', level: '' },
];
function weekSubjectsWrong_() {
  const bad = [];
  allLessons_().forEach(x => WEEK_SUBJECTS_1DEC.forEach(w => {
    if (S(x.ls.learnerId) !== w.learnerId || (/BYDAY=([A-Z,]+)/.exec(S(x.ls.rrule)) || ['', ''])[1].split(',').indexOf(w.day) === -1) return;
    if (S(x.ls.subject) !== w.subject || (w.level && S(x.ls.level) !== w.level)) bad.push(S(x.ls.id));
  }));
  return bad;
}
function weekSubjects1DecRun_() {
  clearCache();
  const bad = weekSubjectsWrong_();
  if (!bad.length) return 'nothing to do';
  withWriteLock_(() => {
    clearCache();
    const t = readKind_('person');
    t.rows.forEach(r => { const list = lessonsCellOf_(r); let changed = false;
      list.forEach(ls => { if (bad.indexOf(S(ls.id)) === -1) return;
        const w = WEEK_SUBJECTS_1DEC.find(y => y.learnerId === S(ls.learnerId));
        if (!S(ls.subject) || S(ls.subject) !== w.subject) { ls.subject = w.subject; changed = true; }
        if (w.level && S(ls.level) !== w.level) { ls.level = w.level; changed = true; } });
      if (changed) { const why = lessonSave_(t, r, list); if (why) throw new Error(why); } });
  }, { block: true, wait: 30000 });
  clearCache();
  return bad.length + ' lesson(s) given the subjects the owner stated';
}
