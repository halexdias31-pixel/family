/* THIS TUTOR'S AVAILABILITY NOW: the gaps in their Docket (post-booking.gs docketItemsOf_) and the lessons they teach (availFromGapsPure_). */
function tutorAvail_(r) {
  const id = S(r && r.person_id), now = lsIso_(Math.floor(Date.now() / 6e4));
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
  (items || []).forEach(it => { if (!it || !S(it.start)) return;
    const allDay = !/T\d\d:\d\d/.test(S(it.start)), x = allDay ? Object.assign({}, it, { start: S(it.start).slice(0, ISO_DAY_LEN) + 'T00:00' }) : it;
    lessonOccurPure_(x, untilDay).forEach(o => { const m = lsMin_(o); if (m != null) out.push([m, m + (allDay ? 1440 : Math.max(1, N(it.minutes) || 60))]); }); });
  (lessons || []).forEach(l => { const off = [].concat((l && l.exdate) || [], (l && l.cancelled) || []);
    ((l && l.dates) || []).forEach(o => { const m = lsMin_(o); if (m != null && off.indexOf(o) < 0) out.push([m, m + Math.max(1, N(l.minutes) || 60)]); }); });
  return out;
}
/* WHO CAN TAKE A LESSON (owner, 29 Nov), derived, never ticked: the subject and level among what they teach (their qualifications, when they
   have any; none says nothing against them), every occurrence inside the site's teaching hours (AVAIL_DAYS x AVAIL_HOURS) from `lead` minutes
   before it (getting there, placeLeadsPure_) to its end, and overlapping nothing the tutor does ON THAT DATE (`busy`, tutorBusyPure_).
   `quals` [{ subject, level, teach, spec }]. '' or why not. Pure. */
function canTakePure_(quals, subject, level, dates, minutes, busy, lead) {
  const k = v => S(v).trim().toLowerCase(), Q = (quals || []).filter(q => q && (q.teach || q.spec) && S(q.subject));
  /* A level held at or above the lesson's (settings levels.quals, highest first: qualRank_); a level either side does not know says nothing. */
  const none = qualRank_(''), atLeast = q => { const a = qualRank_(q.level), b = qualRank_(level); return a === none || b === none || a <= b; };
  if (Q.length && k(subject) && !Q.some(q => k(q.subject) === k(subject) && atLeast(q))) return 'subject';
  const before = Math.max(0, Math.round(N(lead) || 0)), mins = (N(minutes) || 60) + before;
  const open = {};
  AVAIL_DAYS.forEach(([p]) => AVAIL_HOURS.forEach(h => { open[p + String(h).padStart(2, '0')] = true; }));
  const starts = (dates || []).map(d => { const m = lsMin_(d); return m == null ? d : lsIso_(m - before); });
  if (!lessonInAvailPure_(starts, mins, open)) return 'not-free';
  if (starts.some(o => { const a = lsMin_(o); return (busy || []).some(([b, e]) => a < e && b < a + mins); })) return 'not-free';
  return '';
}
/* THIS TUTOR'S BUSY TIMES up to `untilDay` (tutorBusyPure_ over their Docket and the lessons they teach). */
function tutorBusy_(r, untilDay) {
  const id = S(r && r.person_id);
  return tutorBusyPure_(docketItemsOf_(r), id ? allLessons_().filter(x => S(x.ls.tutorId) === id).map(x => x.ls) : [], untilDay);
}
/* THIS TUTOR'S MINUTES TO GET TO `place` for its first occurrence: from their own home by their own travel_mode, the owner's cached routes. */
function tutorLead_(tutor, place, at) {
  if (!place) return 0;
  const o = routeOwner_(), r = placeLeadsPure_([{ key: 'x', at: S(at).slice(0, ISO_MIN_LEN), place }], placeWherePure_(tutor), tutor && tutor.travel_mode, o ? o.routes : {}, mapsMinutes_); // because: world:standards (an ISO 8601 day or minute is its first ISO_DAY_LEN or ISO_MIN_LEN characters)
  return 'x' in r.leads ? r.leads.x : 0;
}
