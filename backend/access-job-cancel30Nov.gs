/* ---------- THE ONE-OFF JOBS, RUN ONCE, BY THEMSELVES § */
/* THE 30 NOV LESSON THE TUTOR CANCELLED (owner, 30 Nov): a term already paid keeps its invoice, so the paid session lesson whose 30 Nov
   occurrence the remake dropped gets that date back in `dates` (the invoice counts it), in `exdate` (not taught, so no tutor pay is owed) with
   `cancelledBy` tutor, and the family's credit the owner stated as a fact on the lesson (`credit`: minutes, why, on). Owner's facts, not derived. */
const CANCEL_30NOV = { day: '2026-11-30', minutes: 160, why: 'tutor cancelled the 30 Nov lesson (wrong place): 2h, plus about 40 min of past lateness' };
function cancel30NovPick_(ls) {
  const at = lessonOccurPure_(Object.assign({}, ls, { exdate: [] }), CANCEL_30NOV.day).find(d => d.slice(0, ISO_DAY_LEN) === CANCEL_30NOV.day);
  return S(ls.fromSession) && ls.paid && S(ls.paid.invoice) && S(ls.end) && at ? at : '';
}
function cancel30NovWrong_() {
  const bad = [];
  readKind_('person').rows.forEach(r => lessonsCellOf_(r).forEach(ls => { const at = cancel30NovPick_(ls); if (!at) return;
    const ok = (ls.dates || []).indexOf(at) >= 0 && (ls.exdate || []).indexOf(at) >= 0 && (ls.cancelledBy || {})[at] === 'tutor'
      && N(lessonFlatPure_(ls).tutorPayPence) === N(lessonFlatPure_(ls).perLessonPence) * (ls.dates || []).length && (ls.credit || []).some(c => S(c.on) === CANCEL_30NOV.day && N(c.minutes) === CANCEL_30NOV.minutes);
    if (!ok) bad.push(S(ls.id)); }));
  return bad;
}
/* because: word:derive (a one-off job that runs and stops by itself, writing the owner's stated facts) */
function cancel30NovRun_() {
  clearCache();
  if (!cancel30NovWrong_().length) return 'nothing to do';
  let n = 0;
  withWriteLock_(() => {
    clearCache();
    const t = readKind_('person');
    t.rows.forEach(r => { const list = lessonsCellOf_(r); let changed = false;
      list.forEach(ls => { const at = cancel30NovPick_(ls); if (!at) return;
        ls.dates = (ls.dates || []).concat((ls.dates || []).indexOf(at) >= 0 ? [] : [at]).sort();
        ls.exdate = (ls.exdate || []).concat((ls.exdate || []).indexOf(at) >= 0 ? [] : [at]);
        ls.cancelledBy = Object.assign({}, ls.cancelledBy, { [at]: 'tutor' });
        /* the paid term's totals as invoiced: every booked date at the per-lesson price; the tutor's per-lesson pay likewise (pay counts taught dates only) */
        const m = ls.agreement && typeof ls.agreement === 'object' ? ls.agreement : ls; /* the money is the agreement's (old form: the lesson's). because: site.holds */
        m.totalPence = N(m.perLessonPence) * ls.dates.length; m.tutorPayPence = N(m.perLessonPence) * ls.dates.length;
        if (!(ls.credit || []).some(c => S(c.on) === CANCEL_30NOV.day)) ls.credit = (ls.credit || []).concat([{ minutes: CANCEL_30NOV.minutes, why: CANCEL_30NOV.why, on: CANCEL_30NOV.day }]);
        changed = true; n++; });
      if (changed) { const why = lessonSave_(t, r, list); if (why) throw new Error(why); } });
  }, { block: true, wait: 30000 });
  clearCache();
  return n + ' lesson(s): 30 Nov back as a booked date, cancelled by the tutor, the credit recorded';
}
