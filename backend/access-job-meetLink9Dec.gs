/* ONE LINK (owner, 9 Dec: any task can carry a link, shown as a tag that opens it): a lesson's or a place's old `meet` (its Google Meet link)
   written as its `link`, the one link detail every task has (kinds.json task list.fields `link`). A row whose `link` already holds another
   URL is left exactly as it is and counted by the proof (nothing is lost). Each row backed up whole first (migrate_); a re-run is "nothing
   to do". Proven on made-up rows by tools/checks/meet-link.js. because: should.once+should.safe */
/* pure: a lesson's or place's fields with `meet` as `link`, or null (no meet, or a different link already there). */
function meetLinkPure_(fields) {
  const o = jsonOr_(fields, {}); if (!o || typeof o !== 'object' || !S(o.meet)) return null;
  if (S(o.link) && S(o.link) !== S(o.meet)) return null;
  o.link = S(o.meet); delete o.meet; return o;
}
const meetLinkRows_ = t => t.rows.filter(r => (S(r.kind) === 'lesson' || S(r.kind) === 'place') && meetLinkPure_(r.fields));
const meetLinkJob_ = () => ({ tab: lessonImg_().tab, kinds: ['lesson', 'place'], from: t => meetLinkRows_(t),
  to: r => ({ fields: JSON.stringify(meetLinkPure_(r.fields)) }), said: l => l.length + ' row(s) changed: each lesson or place Meet link written as its one `link`' });
/* PROVEN when no lesson or place still holds `meet`; one whose `link` differs is named by count only. */
function proofMeetLink_() {
  const left = [].concat(lessonRowsOf_(lessonImg_(), 'lesson'), lessonRowsOf_(lessonImg_(), 'place')).filter(r => S(jsonOr_(r.fields, {}).meet)).length;
  return left ? left + ' lesson(s) or place(s) still hold `meet`' : '';
}
