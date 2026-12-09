/* ONE WAY TO STORE DONE, 9 DEC (done-one-9dec; owner, 9 Dec): every done is an attempt row (the submissions, answer 1, right) keyed by its
   item and occurrence (js/shared-time.js tickKey_), read by one reader (js/learn.js doneOf_). The two other stores are converted to it:
   a shared task's `done` time on its task row (written as the attempt of the first person on it, at that time, keyed `shared-<id>`), and a
   Docket item's old `{"done":true,"doneOn":"YYYY-MM-DD"}` (the attempt of its person, at that day's occurrence: a repeat's own occurrence,
   a one-off's `@once`). A `done` that says not done (false, empty) is dropped with nothing written. Each row backed up whole first
   (migrate_); the attempt is written and read back before the old field goes; a re-run is "nothing to do". Proven on a book() by
   tools/checks/done-one.js. because: should.once+should.safe */
const DONE_OLD_ = ['done', 'doneOn'];
const doneOldHas_ = x => !!x && typeof x === 'object' && !Array.isArray(x) && DONE_OLD_.some(f => Object.prototype.hasOwnProperty.call(x, f));
/* pure: the minute an old done stood at (ISO, local), or '' when it says not done. A day alone is its last minute (that day's occurrence). */
function doneOldAt_(x, now) {
  const raw = S(x.doneOn) || (typeof x.done === 'string' ? S(x.done) : ''), ok = x.done === true || !!S(x.doneOn) || (typeof x.done === 'string' && !!S(x.done) && S(x.done) !== 'false');
  if (!ok) return '';
  const m = /^(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d))?/.exec(raw);
  return m ? m[1] + 'T' + (m[2] || '23:59') : S(now).replace(' ', 'T').slice(0, 16);
}
/* pure: the attempt an old done becomes ({ key, at, label }), or null (it says not done, or has no key). */
function doneOldTick_(x, kind, id, now) {
  const iso = doneOldAt_(x, now); if (!iso) return null;
  const y = Object.assign({}, x); DONE_OLD_.forEach(f => { delete y[f]; });
  const k = tickKey_(y, kind, id, iso, [], true);
  return k ? { key: k, at: tickMin_(iso) * 6e4, label: S(y.title || id).split('\n')[0] } : null;
}
/* pure: a Docket cell with every old done field gone, and the attempts they become; null when none is there. */
function doneOnePure_(got, now) {
  const ticks = []; let n = 0;
  ((got && got.lists) || []).forEach(L => { if (!L || !Array.isArray(L.items)) return;
    L.items.forEach(it => { if (!doneOldHas_(it)) return; n++;
      const t = doneOldTick_(it, 'docket', S(it.id) || titleHead_(it.title), now); if (t) ticks.push(t);
      DONE_OLD_.forEach(f => { delete it[f]; }); }); });
  return n ? { cell: got, ticks } : null;
}
const doneOneNow_ = () => docketNow_();
const doneOneCell_ = r => { const g = fieldsAllCell_(r); return g ? doneOnePure_(JSON.parse(JSON.stringify(g)), doneOneNow_()) : null; };
/* a shared task row's attempt: the first person on it, at its done time. */
const doneOneShared_ = r => { const id = S(r.task_id), iso = doneOldAt_({ done: S(r.done) }, doneOneNow_()); if (!iso) return null;
  const k = tickKey_(sharedRowPure_(id, r), 'docket', 'shared-' + id, iso, [], true); return k ? { key: k, at: tickMin_(iso) * 6e4, label: S(r.title).split('\n')[0] || id } : null; };
/* THE ATTEMPTS WRITTEN, THEN READ BACK (the one writer, dopost.gs submissionsAppend_): those already held for the person are not written
   again. '' when every one is on the sheet, else why not. */
function doneOneWrite_(pid, ticks) {
  if (!S(pid)) return 'a row with no person';
  const has = () => { clearCache(); return readKindCols_('submission', ['person_id', 'key']).rows.filter(r => key(r.person_id) === key(pid)).map(r => S(r.key)); };
  const held = has(), add = ticks.filter(t => held.indexOf(t.key) < 0);
  if (add.length) { const r = submissionsAppend_(pid, add.map(t => ({ id: newId_('s'), key: t.key, answer: '1', verdict: 'right', at: t.at, label: t.label })), Date.now());
    if (r && r.error) return r.error; submissionsTouched_(pid); }
  const now = has(), lost = ticks.filter(t => now.indexOf(t.key) < 0);
  return lost.length ? 'the done of ' + lost.map(t => t.label).join(', ') + ' did not read back - its old field kept' : '';
}
const doneOneJob_ = () => ({ parts: [
  { tab: TAB.people, from: t => t.rows.filter(r => S(r.person_id) && doneOneCell_(r)), to: r => ({ todo: JSON.stringify(doneOneCell_(r).cell) }),
    write: (r, set, t) => { const why = doneOneWrite_(pidOf_(r), doneOneCell_(r).ticks); if (why) return why; return setCell(t, r, 'todo', set.todo) ? '' : 'the people tab has no todo column - nothing was saved'; } },
  { tab: storeTabOf_('task'), from: t => t.rows.filter(r => S(r.task_id) && S(r.done)), to: () => ({ done: undefined }),
    write: (r, set, t) => { const k = doneOneShared_(r), why = k ? doneOneWrite_(S(pidOf_(r).split(',')[0]), [k]) : '';
      if (why) return why; delete r.done; storeSave_(t, r); return ''; } }],
  said: l => l.length + ' row(s) converted: each old done (a Docket item\'s done/doneOn, a shared task\'s done) written as its attempt row, then the old field cut' });
/* PROVEN when no Docket item holds done/doneOn and no task row a done, and each converted done is an attempt. */
function proofDoneOne_() {
  const people = readKind_('person').rows.filter(r => S(r.person_id) && doneOneCell_(r)).length;
  const tasks = readKind_('task').rows.filter(r => S(r.task_id) && S(r.done)).length;
  return people || tasks ? people + ' person(s)\' Docket and ' + tasks + ' task(s) still hold an old done' : '';
}
