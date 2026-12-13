/* AN OCCURRENCE'S OUTCOME IS WHAT WAS TYPED IN ITS ONE PILL, 9 DEC (outcomes-9dec; owner, 9 Dec): no attendance feature. A lesson's old
   special fields become entries of its tutor in the one attempt store (the submissions, js/shared-marking.js outcomeOf_), each on its own
   occurrence (js/shared-time.js tickKey_): `cancelledBy` {occurrence: who} the outcome "cancelled" (with notice: recorded, not done); `credit`
   [{ minutes, why, on }] a note on that day's occurrence, written before the outcome so the outcome stands latest; `came` {occurrence: [ids]}
   a note. Each lesson row backed up whole first (migrate_); the entries are written and read back before the old fields go; a re-run is
   "nothing to do". Then the first real entries the owner gave (OUTCOMES_FIRST_), by the owner's account (the tutor), each once. Proven on a
   book() by tools/checks/outcomes.js. because: should.once+should.safe */
const OUTCOME_OLD_ = ['cancelledBy', 'credit', 'came'];
const outcomeOldHas_ = o => !!o && OUTCOME_OLD_.some(f => o[f] !== undefined);
/* THE OWNER'S FIRST ENTRIES (9 Dec): the occurrence (local minute) of the one lesson he teaches then, and what he typed. No name or id
   of a person: the lesson is found by its tutor and its occurrence, and must be the only one. */
const OUTCOMES_FIRST_ = [
  { at: '2026-12-09T13:15', typed: 'cancelled late' },
  { at: '2026-12-07T18:30', typed: 'did some English' }];
const outcomeLessonAt_ = (pid, iso) => { const day = S(iso).slice(0, ISO_DAY_LEN), hit = allLessons_().map(x => x.ls).filter(ls => key(S(ls.tutorId)) === key(pid)
  && lessonOccurPure_(ls, day).some(d => S(d).slice(0, ISO_MIN_LEN) === iso)); return hit.length === 1 ? hit[0] : null; };
/* pure: an occurrence's key on a lesson ('' when it has none). */
const outcomeKey_ = (ls, iso) => { const m = tickMin_(iso); return m == null ? '' : tickKey_(ls, 'lesson', S(ls.id), S(iso).slice(0, ISO_MIN_LEN), [], false, m); };
/* pure: the entries a lesson's old fields become ({ key, at, typed, label }), in the order they are written. */
function outcomeEntriesPure_(ls) {
  const out = [], lab = S(ls.subject || ls.id), at = iso => (tickMin_(iso) || 0) * 6e4;
  const occOn = day => { const c = Object.keys(ls.cancelledBy || {}).find(k => S(k).slice(0, ISO_DAY_LEN) === S(day));
    return c || (lessonOccurPure_(Object.assign({}, ls, { exdate: [] }), S(day)).find(d => S(d).slice(0, ISO_DAY_LEN) === S(day)) || ''); };
  [].concat(Array.isArray(ls.credit) ? ls.credit : []).forEach(c => { const o = occOn(S(c && c.on)), k = o && outcomeKey_(ls, o);
    if (k) out.push({ key: k, at: at(o), typed: 'credit ' + N(c.minutes) + ' min' + (S(c.why) ? ': ' + S(c.why) : ''), label: lab }); });
  Object.keys(ls.came && typeof ls.came === 'object' ? ls.came : {}).forEach(o => { const k = outcomeKey_(ls, o), w = [].concat(ls.came[o] || []).map(S).filter(Boolean);
    if (k && w.length) out.push({ key: k, at: at(o) + 1, typed: 'came: ' + w.join(', '), label: lab }); });
  Object.keys(ls.cancelledBy && typeof ls.cancelledBy === 'object' ? ls.cancelledBy : {}).forEach(o => { const k = outcomeKey_(ls, o);
    if (k) out.push({ key: k, at: at(o) + 2, typed: 'cancelled', label: lab }); });
  return out;
}
/* THE ENTRIES WRITTEN, THEN READ BACK (the one writer, dopost.gs submissionsAppend_); one already held (its key and words) is not written
   again. '' when every one is on the sheet, else why not. */
function outcomeWrite_(pid, ents) {
  if (!S(pid)) return 'a lesson with no tutor';
  const has = () => { clearCache(); return readKindCols_('submission', ['person_id', 'key', 'answer']).rows.filter(r => key(r.person_id) === key(pid)).map(r => S(r.key) + '\u0001' + S(r.answer)); };
  const id = e => e.key + '\u0001' + e.typed, held = has(), add = ents.filter(e => held.indexOf(id(e)) < 0);
  if (add.length) { const r = submissionsAppend_(pid, add.map(e => ({ id: newId_('s'), key: e.key, answer: e.typed, verdict: outcomeOf_(e.typed).verdict, at: e.at, label: e.label })), Date.now());
    if (r && r.error) return r.error; submissionsTouched_(pid); }
  const now = has(), lost = ents.filter(e => now.indexOf(id(e)) < 0);
  return lost.length ? lost.length + ' entr(ies) did not read back - the old fields kept' : '';
}
const outcomeLesson_ = r => lessonJoinPure_(r, null);
const outcomeFields_ = r => { const f = jsonOr_(r.fields, {}); OUTCOME_OLD_.forEach(k => { delete f[k]; }); return JSON.stringify(f); };
const outcomesJob_ = () => ({ parts: [
  { tab: lessonImg_().tab, kinds: ['lesson'], from: t => t.rows.filter(r => S(r.kind) === 'lesson' && outcomeOldHas_(jsonOr_(r.fields, {}))), to: r => ({ fields: outcomeFields_(r) }),
    write: (r, set, t) => { const ls = outcomeLesson_(r), why = outcomeWrite_(S(ls.tutorId), outcomeEntriesPure_(ls)); if (why) return why;
      return setCell(t, r, 'fields', set.fields) ? '' : 'the things tab has no fields column - nothing was saved'; } }],
  said: l => l.length + ' lesson(s) converted: each old cancelledBy, credit and came written as its tutor\'s entry on its occurrence, then cut' });
/* THE OWNER'S FIRST ENTRIES, each once, on the owner's account. */
function outcomesFirst_() {
  const me = read(TAB.people).rows.find(r => holdsSite_(r)), pid = me ? pidOf_(me) : '';
  if (!pid) return 'no owner row - the first entries not written';
  const ents = OUTCOMES_FIRST_.map(e => { const ls = outcomeLessonAt_(pid, e.at); return ls ? { key: outcomeKey_(ls, e.at), at: (tickMin_(e.at) || 0) * 6e4, typed: e.typed, label: S(ls.subject || ls.id) } : null; });
  const miss = OUTCOMES_FIRST_.filter((e, i) => !ents[i] || !ents[i].key).map(e => e.at);
  const why = outcomeWrite_(pid, ents.filter(e => e && e.key));
  return [miss.length ? 'no single lesson of the owner at ' + miss.join(', ') : '', why].filter(Boolean).join('; ') || OUTCOMES_FIRST_.length + ' first entr(ies) held';
}
function outcomesRun_() {
  const a = migrate_({ id: 'outcomes-9dec', backup: 'backup_outcomes_9dec', parts: outcomesJob_().parts, said: outcomesJob_().said });
  const b = outcomesFirst_();
  if (!/held$/.test(b)) throw new Error(a + '; ' + b);
  return a + '; ' + b;
}
/* PROVEN when no lesson holds cancelledBy, credit or came. */
function proofOutcomes_() {
  const n = lessonRowsOf_(lessonImg_(), 'lesson').filter(r => outcomeOldHas_(jsonOr_(r.fields, {}))).length;
  return n ? n + ' lesson(s) still hold an old cancelledBy, credit or came' : '';
}
