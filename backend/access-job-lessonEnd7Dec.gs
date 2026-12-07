/* A LESSON'S END IS ITS LAST DAY, IN THE DATA TOO (owner, 7 Dec: a weekday lesson whose `end` was 2026-12-04 still listed dates into 2027;
   it has ended, the end is the truth). The Docket already bounds every lesson by its end (js/shared-time.js tickEnd_, one rule); this job makes
   the stored rows agree: every lesson thing whose booked `dates` (or `rdate`) run past its own `end` has those dropped. Nothing else changes:
   its end, start, price and other fields stay. A migrate_ job, backup first; a re-run is "nothing to do". Its report says each lesson's id and
   how many dates went. Proven on a book() by tools/checks/lesson-end.js. because: owner+word:time+should.once */
/* pure: the lesson's fields (`f`) and its end (yyyy-mm-dd); the fields to write, or null when none of its dates is past its end. */
function lessonEndPure_(f, end) {
  const e = S(end).slice(0, ISO_DAY_LEN);
  if (!/^\d{4}-\d\d-\d\d$/.test(e) || !f) return null;
  let cut = 0; const out = Object.assign({}, f);
  ['dates', 'rdate'].forEach(k => { if (!Array.isArray(f[k])) return; const kept = f[k].filter(d => S(d).slice(0, ISO_DAY_LEN) <= e); cut += f[k].length - kept.length; out[k] = kept; });
  return cut ? { fields: out, cut } : null;
}
const lessonEndOf_ = r => { const f = jsonOr_(r.fields, {}), t = jsonOr_(r.time, {}); return lessonEndPure_(f, t.end !== undefined ? t.end : f.end); };
const lessonEndJob_ = () => {
  const lines = [];
  return { parts: [{ tab: TAB.things, kinds: LESSON_KINDS,
    from: t => t.rows.filter(r => S(r.kind) === 'lesson' && S(r.id) && S(r.id)[0] !== '~' && lessonEndOf_(r)),
    to: r => { const g = lessonEndOf_(r); lines.push(S(r.id) + ': ' + g.cut + ' date(s) past its end dropped'); return { fields: JSON.stringify(g.fields) }; } }],
    said: l => l.length + ' lesson(s) trimmed to their end: ' + lines.join('; ') };
};
/* THE PROOF: no lesson lists a date past its end. */
function proofLessonEnd_() {
  const left = lessonRowsOf_(lessonImg_(), 'lesson').filter(r => lessonEndOf_(r)).map(r => S(r.id));
  return left.length ? 'lessons still listing dates past their end: ' + left.join(', ') : '';
}
