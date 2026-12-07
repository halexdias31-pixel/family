/* DRAFTS INTO THE ONE ATTEMPT RECORD (refactor 3h, 7 Dec): a press is the one attempt record (doget.gs attemptOf_: typed, got, when). The
   old drafts (kind `answer` in things, once the answers tab: a typed or drawn answer kept before it was sent) have had no writer since no
   page sends `answer:save`, and no reader; each is kept whole in this job's backup, then cut, so attempts are the one place an answer lives.
   A re-run is "nothing to do". Proven on a book() by tools/checks/answers-gone.js. because: should.once+should.safe */
function answersGoneJob_() {
  return { tab: TAB.things, kinds: ['answer'], from: t => t.rows.filter(r => S(r.kind) === 'answer'), to: () => null,
    said: l => l.length + ' old draft(s) kept in the backup and cut; answers live in the attempt record' };
}
function proofAnswersGone_() { clearCache(); const n = storeImg_(TAB.things, ['answer']).rows.filter(r => S(r.kind) === 'answer').length; return n ? n + ' old draft(s) left' : ''; }
