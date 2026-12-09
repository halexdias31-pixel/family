/* REPLIES INTO THE ONE PILL'S ENTRIES, 9 DEC (replies-entries-9dec; owner, 9 Dec: one pill for everything; replies are just what is typed
   into it): every old reply line (`at<TAB>by<TAB>words`) is written as an attempt in the one store (the submissions, verdict `said`: a
   private note, not marked, no done), owned by its writer and seen by them alone (owner, 9 Dec: a private log), then the old field is
   cut: a Docket item's on the item's key (`habit:docket:<id>@once`), a shared task's on the task's key (`habit:docket:shared-<id>@once`). Each row backed up whole first (migrate_); each entry written through the one
   writer and read back before the field goes; a re-run is "nothing to do". Proven on a book() by tools/checks/pill-entries.js. because: should.once+should.safe */
const replyLines_ = v => (Array.isArray(v) ? v : S(v).split('\n')).map(S).filter(Boolean);
/* pure: one old line as an entry ({ who, key, at, words }), or null when it holds no words. */
function replyEntry_(line, key, owner) {
  const a = S(line).split('\t'); if (a.length < 3) return null;
  const words = a.slice(2).join(' ').trim(); if (!words) return null;
  const m = tickMin_(S(a[0]).replace(' ', 'T'));
  return { who: S(owner || a[1]), key, at: m == null ? 0 : m * 6e4, words };
}
/* pure: a Docket cell with every item's replies gone, and the entries they become; null when none is there. */
function repliesCellPure_(got) {
  const out = []; let n = 0;
  ((got && got.lists) || []).forEach(L => { if (!L || !Array.isArray(L.items)) return;
    L.items.forEach(it => { if (!it || typeof it !== 'object' || !Object.prototype.hasOwnProperty.call(it, 'replies')) return; n++;
      const k = 'habit:docket:' + (S(it.id) || titleHead_(it.title)) + '@once';
      replyLines_(it.replies).forEach(l => { const e = replyEntry_(l, k, ''); if (e) out.push(e); });
      delete it.replies; }); });
  return n ? { cell: got, entries: out } : null;
}
const repliesCell_ = r => { const g = fieldsAllCell_(r); return g ? repliesCellPure_(JSON.parse(JSON.stringify(g))) : null; };
const repliesTask_ = r => replyLines_(r.replies).map(l => replyEntry_(l, 'habit:docket:shared-' + S(r.task_id) + '@once', '')).filter(Boolean);
/* THE ENTRIES WRITTEN, THEN READ BACK (the one writer, dopost.gs submissionsAppend_), each person's at once; one already held (the same
   person, key and words) is not written again. '' when every one is on the sheet, else why not. */
function repliesWrite_(entries) {
  const has = () => { clearCache(); return readKindCols_('submission', [colName_('personId'), 'key', 'answer']).rows.map(r => [key(pidOf_(r)), S(r.key), S(r.answer).replace(/^'/, '')].join('\u0001')); };
  const id = e => [key(e.who), e.key, e.words].join('\u0001'), held = has(), add = entries.filter(e => e.who && held.indexOf(id(e)) < 0), by = {};
  add.forEach(e => { (by[e.who] = by[e.who] || []).push(e); });
  for (const who of Object.keys(by)) {
    const r = submissionsAppend_(who, by[who].map(e => ({ id: newId_('s'), key: e.key, answer: e.words, verdict: 'said', at: e.at, label: e.key })), Date.now());
    if (r && r.error) return r.error; submissionsTouched_(who); }
  const now = has(), lost = entries.filter(e => !e.who || now.indexOf(id(e)) < 0);
  return lost.length ? lost.length + ' reply line(s) did not read back - the old field kept' : '';
}
const repliesEntriesJob_ = () => ({ parts: [
  { tab: TAB.people, from: t => t.rows.filter(r => S(r.person_id) && repliesCell_(r)), to: r => ({ todo: JSON.stringify(repliesCell_(r).cell) }),
    write: (r, set, t) => { const why = repliesWrite_(repliesCell_(r).entries); if (why) return why; return setCell(t, r, 'todo', set.todo) ? '' : 'the people tab has no todo column - nothing was saved'; } },
  { tab: storeTabOf_('task'), from: t => t.rows.filter(r => S(r.task_id) && S(r.replies)), to: () => ({ replies: undefined }),
    write: (r, set, t) => { const why = repliesWrite_(repliesTask_(r)); if (why) return why; delete r.replies; storeSave_(t, r); return ''; } }],
  said: l => l.length + ' row(s) converted: each old reply written as an entry of the one pill (the attempt record), then the replies field cut' });
/* PROVEN when no Docket item and no task row holds a reply. */
function proofRepliesEntries_() {
  const people = readKind_('person').rows.filter(r => S(r.person_id) && repliesCell_(r)).length;
  const tasks = readKind_('task').rows.filter(r => S(r.task_id) && S(r.replies)).length;
  return people || tasks ? people + ' person(s)\' Docket and ' + tasks + ' task(s) still hold replies' : '';
}
