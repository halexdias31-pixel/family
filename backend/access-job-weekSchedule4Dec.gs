/* THE OWNER'S WEEK (owner, 4 Dec): each weekly lesson set as he said it, on its own record (no copies), its set worked out (lessonSetOf_,
   and the payer); the two new places added as place things kept by the owner; his own Sunday task on his Docket, shared with nobody; the
   ending family's weekday lesson given its last day (nothing deleted); two names written with their capital. People and places are read by
   id at run time; a tutor is found by id, else by name. A migrate_ job (access-migrate.gs): the backup tab first, a re-run "nothing to do".
   because: owner+should.once */
const WK4_DAYS_ = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 }; // because: world:standards (RFC 5545 day names)
const WK4_FROM_ = '2026-12-04'; // because: owner (the day he said it)
/* THE STATED WEEK lives in the Ledger, not the repo (no person's name here, CLAUDE.md privacy): the script property WK4_SPEC holds
   { places: [{ id, name }], lessons: [{ id, days, at, minutes, placeId, tutor: 'owner'|'other'|null, also, end }], names: [..],
   tutorId, tutorName }. Read at run time; absent, the job waits (or stands proven if it already ran). because: persons */
const WK4_PL_ = { tate: 'PL-mx2hxj5ncp', reach: 'V008', online: 'V011' };
function wk4Spec_() {
  let raw = ''; try { raw = S(PropertiesService.getScriptProperties().getProperty('WK4_SPEC')); } catch (e) { raw = ''; }
  const j = raw ? jsonOr_(raw, null) : null;
  if (!j || !Array.isArray(j.lessons)) return null;
  return { places: j.places || [], lessons: j.lessons.map(w => Object.assign({}, w, { placeId: WK4_PL_[w.placeId] || w.placeId })), names: j.names || [], tutorId: S(j.tutorId), tutorName: S(j.tutorName) };
}
const wk4Ran_ = () => { try { return !!PropertiesService.getScriptProperties().getProperty('PROVEN_week-schedule-4dec'); } catch (e) { return false; } };
function wk4Need_() { const s = wk4Spec_(); if (!s) throw new Error('no WK4_SPEC script property - nothing changed'); return s; } // because: persons
const WK4_TASK_ = { id: 'wk4-liturgy', title: 'Divine Liturgy', days: ['SU'], time: '09:30' };
/* the first day on or after `ymd` that is one of `days`. Pure. */
function wk4Day_(ymd, days) {
  const d = new Date(String(ymd).slice(0, 10) + 'T00:00:00Z'), want = days.map(x => WK4_DAYS_[x]);
  for (let i = 0; i < 7 && want.indexOf(d.getUTCDay()) < 0; i++) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
function wk4Owner_() { const k = ownerMe_(); if (!k) throw new Error('no owner found'); return S(k.person_id); } // because: persons
/* THE OTHER TUTOR: the spec's person id when that row has the spec's name, else the one person of that name; never guessed. */
function wk4Tutor_() {
  const sp = wk4Need_(), rows = readKind_('person').rows, is = r => key(r.first_name || r.name) === key(sp.tutorName);
  const p = rows.find(r => S(r.person_id) === sp.tutorId);
  if (p && is(p)) return sp.tutorId;
  const all = rows.filter(is);
  if (all.length !== 1) throw new Error('tutor not found by id or name (' + all.length + ' match) - nothing changed'); // because: persons
  return S(all[0].person_id);
}
/* EVERY THINGS ROW AS STATED: [{ c }] for the lessons, their agreements and the new places. */
function wk4Wanted_() {
  const sp = wk4Need_(), owner = wk4Owner_(), out = [], tutorOf = { owner: () => owner, other: wk4Tutor_ };
  sp.places.forEach(p => out.push({ c: placeItemPure_(p, owner) }));
  sp.lessons.forEach(w => {
    const was = lessonFind_(w.id);
    if (!was) throw new Error('no lesson ' + w.id + ' - nothing changed'); // because: should.once (update, never a copy)
    const ls = Object.assign({}, was, w.also || {});
    if (w.end) ls.end = w.end;
    if (w.days) {
      ls.start = wk4Day_(S(was.start) || WK4_FROM_, w.days) + 'T' + w.at;
      ls.rrule = w.days.length === 1 ? 'FREQ=WEEKLY' : 'FREQ=WEEKLY;BYDAY=' + w.days.join(',');
      if (w.minutes) ls.minutes = w.minutes; else if (!N(ls.minutes)) ls.minutes = 60;
      ls.placeId = w.placeId;
    }
    if (w.tutor) ls.tutorId = tutorOf[w.tutor]();
    const set = lessonSetOf_(ls); if (S(ls.payerId) && set.indexOf(S(ls.payerId)) < 0) set.push(S(ls.payerId)); // because: should (those who look after the child)
    if (ls.agreement && typeof ls.agreement === 'object' && w.tutor) ls.agreement = Object.assign({}, ls.agreement, { set: [S(ls.payerId), S(ls.tutorId)].filter(Boolean) });
    lessonItemsPure_(ls, set).forEach(c => out.push({ c }));
  });
  return out;
}
const wk4Differs_ = (h, c) => ITEMS_COLS.slice(2).some(k => S(h[k]) !== S(c[k]));
const wk4NameRows_ = t => t.rows.filter(r => S(r.kind) === 'person' && (wk4Spec_() || { names: [] }).names.some(n => itemJson_(r.words) === n.toLowerCase()));
function wk4Docket_(got) {
  if (!got || !Array.isArray(got.lists)) return null;
  const L = got.lists.find(x => S(x.name) === TICK_ONE_LIST) || got.lists[0];
  if (!L) return null;
  L.items = Array.isArray(L.items) ? L.items : [];
  const want = { id: WK4_TASK_.id, title: WK4_TASK_.title, date: wk4Day_(WK4_FROM_, WK4_TASK_.days), time: WK4_TASK_.time, every: 7 * lessonParts_() }; // because: world:standards (a week is 7 days)
  const at = L.items.findIndex(i => i && S(i.id) === want.id);
  if (at >= 0 && sameDeepPure_(L.items[at], want)) return null;
  if (at >= 0) L.items[at] = want; else L.items.push(want);
  return got;
}
/* '' when the week is as stated; else what differs. */
function proofWeekSchedule_() {
  if (!wk4Spec_()) return wk4Ran_() ? '' : 'waiting for the WK4_SPEC script property';
  clearCache();
  const img = storeImg_(TAB.things, LESSON_KINDS.concat(['person'])), bad = [];
  wk4Wanted_().forEach(w => { const h = thingHeld_(img, w.c); if (!h || wk4Differs_(h, w.c)) bad.push(w.c.id); });
  if (wk4NameRows_(img).length) bad.push('names');
  const g = ownerCell_();
  if (wk4Docket_(g)) bad.push(WK4_TASK_.id);
  return bad.length ? 'not as stated: ' + bad.join(', ') : ''; // because: persons (the owner reads what the job did)
}
const WK4_BUF_ = [];
const weekScheduleJob_ = () => {
  const want = wk4Wanted_();
  return { parts: [
    { tab: TAB.things, kinds: LESSON_KINDS, from: t => want.filter(w => !thingHeld_(t, w.c)).map(w => Object.assign({}, w.c)),
      make: r => { WK4_BUF_.push(r); return ''; } },
    { tab: TAB.things, kinds: LESSON_KINDS, from: t => want.map(w => ({ w, h: thingHeld_(t, w.c) })).filter(x => x.h && wk4Differs_(x.h, x.w.c)).map(x => x.h),
      to: row => { const w = want.find(x => x.c.kind === S(row.kind) && x.c.id === S(row.id)); const o = {}; LESSONS_CELLS_().forEach(k => { o[k] = w.c[k]; }); return o; } },
    { tab: TAB.things, kinds: ['person'], from: t => wk4NameRows_(t),
      to: row => ({ words: JSON.stringify(wk4Need_().names.find(n => n.toLowerCase() === itemJson_(row.words))) }) },
    ownerTodoJob_(wk4Docket_)],
    said: l => { const rows = WK4_BUF_.splice(0);
      if (rows.length) { itemsAppend_(rows);
        POST_WROTE = true; clearCache(); }
      return rows.length + ' place(s) added, ' + (l.length - rows.length) + ' row(s) set as stated (lessons, names, the Sunday task)'; } };
};
