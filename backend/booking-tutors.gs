/* THIS TUTOR'S AVAILABILITY NOW: the gaps in their Docket (post-booking.gs docketItemsOf_) and the lessons they teach (availFromGapsPure_). */
function tutorAvail_(r) {
  const id = S(r && r.person_id), now = tickIso_(Math.floor(Date.now() / 6e4));
  return availFromGapsPure_(docketItemsOf_(r), id ? allLessons_().filter(x => S(x.ls.tutorId) === id).map(x => x.ls) : [], now);
}
/* THE HOURS A PROFILE SAYS (audit 1 Dec, item 10): only gaps in a Docket the tutor has filled; an empty Docket is no stored hours, so none are said. */
function tutorHoursSaid_(r) {
  const id = S(r && r.person_id), has = docketItemsOf_(r).length || (id && allLessons_().some(x => S(x.ls.tutorId) === id));
  return has ? tutorAvail_(r) : '';
}
/* WHAT A TUTOR IS DOING ON THE ACTUAL DATES (owner, 29 Nov: per date, never a weekly pattern): every occurrence, up to `untilDay`, of each
   timed Docket event (its own start, rrule UNTIL/COUNT, exdates and moves: lessonOccurPure_; its `minutes`, else an hour; a bare day the whole
   day) and of each lesson they teach (its own `dates`, less its cancelled ones). [[from, to]] in minutes. Pure. */
function tutorBusyPure_(items, lessons, untilDay) {
  const out = [];
  (items || []).forEach(it => { const st = S(whenRead_(it).start); if (!it || !st) return;
    const allDay = !/T\d\d:\d\d/.test(st), x = allDay ? whenWrite_(Object.assign({}, it), Object.assign(whenRead_(it), { start: st.slice(0, ISO_DAY_LEN) + 'T00:00' })) : it;
    lessonOccurPure_(x, untilDay).forEach(o => { const m = lsMin_(o); if (m != null) out.push([m, m + (allDay ? 1440 : Math.max(1, N(it.minutes) || 60))]); }); });
  (lessons || []).forEach(l => { const off = [].concat((l && l.exdate) || [], (l && l.cancelled) || []);
    whenRead_(l).dates.forEach(o => { const m = lsMin_(o); if (m != null && off.indexOf(o) < 0) out.push([m, m + Math.max(1, N(l.minutes) || 60)]); }); });
  return out;
}
/* WHO CAN TAKE A LESSON (owner, 29 Nov), derived, never ticked: the subject and level among what they teach (their qualifications, when they
   have any; none says nothing against them), and no occurrence overlapping another lesson they teach ON THAT DATE (`busy`, tutorBusyPure_):
   one person cannot be in two lessons at once. Nothing else: no teaching hours, Docket gaps or travel time are asked, since the people agree
   the time outside the site and the site stops no one doing what time allows (3 Dec). because: owner+should.now+persons
   `quals` [{ subject, level, teach, spec }]. '' or why not. Pure. */
function canTakePure_(quals, subject, level, dates, minutes, busy) {
  const k = v => S(v).trim().toLowerCase(), Q = (quals || []).filter(q => q && (q.teach || q.spec) && S(q.subject));
  /* A level held at or above the lesson's (settings levels.quals, highest first: qualRank_); a level either side does not know says nothing. */
  const none = qualRank_(''), atLeast = q => { const a = qualRank_(q.level), b = qualRank_(level); return a === none || b === none || a <= b; };
  if (Q.length && k(subject) && !Q.some(q => k(q.subject) === k(subject) && atLeast(q))) return 'subject';
  const mins = N(minutes) || 60; // because: world (change takes time: a lesson takes its minutes, an hour when none is said)
  if ((dates || []).some(o => { const a = lsMin_(o); return a != null && (busy || []).some(([b, e]) => a < e && b < a + mins); })) return 'clash'; // because: world+persons (each in a place at a time: a person cannot be in two lessons whose times overlap)
  return '';
}
/* THIS TUTOR'S OTHER LESSONS up to `untilDay` (tutorBusyPure_ over the lessons they teach only: their Docket is theirs, not a gate). because: owner+should.now */
function tutorBusy_(r, untilDay) {
  const id = S(r && r.person_id);
  return tutorBusyPure_([], id ? allLessons_().filter(x => S(x.ls.tutorId) === id).map(x => x.ls) : [], untilDay);
}
