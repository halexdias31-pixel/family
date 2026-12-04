/* THE OWNER'S WEEK (owner, 4 Dec): each weekly lesson set as he said it, on its own record (no copies), its set worked out (lessonSetOf_,
   and the payer); the two new places added as place things kept by the keeper; his own Sunday task on his Docket, shared with nobody; the
   ending family's weekday lesson given its last day (nothing deleted); two names written with their capital. People and places are read by
   id at run time; a tutor is found by id, else by name. A migrate_ job (access-migrate.gs): the backup tab first, a re-run "nothing to do".
   because: keeper+should.once */
const WK4_DAYS_ = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 }; // because: world:standards (RFC 5545 day names)
const WK4_FROM_ = '2026-12-04'; // because: keeper (the day he said it)
/* THE NEW PLACES, by fixed id so a re-run finds them. */
const WK4_PLACES_ = [
  { id: 'PL-wk4-jt-home', name: "JP and Theo's home" },
  { id: 'PL-wk4-sw19', name: 'SW19' },
  { id: 'PL-wk4-jk-home', name: "Home (mum's or dad's)" }];
const WK4_PL_ = { tate: 'PL-mx2hxj5ncp', reach: 'PL-mx2hxkrlq6', online: 'PL-mx2hxmob4c' };
/* EACH LESSON AS STATED: its id, days, time, minutes (null keeps the stored), place, tutor ('owner', 'sasha' or null keeps), other fields. */
const WK4_LESSONS_ = [
  { id: 'L-S-S-finley-weekdays', days: ['MO', 'WE', 'TH', 'FR'], at: '13:15', minutes: 180, placeId: WK4_PL_.tate, tutor: 'owner' },
  { id: 'L-S-S-finley-tue', days: ['TU'], at: '13:15', minutes: 180, placeId: WK4_PL_.online, tutor: 'owner' },
  { id: 'L-mx7v7sof08b5d', days: ['WE'], at: '16:00', minutes: 120, placeId: WK4_PL_.online, tutor: 'sasha' },
  { id: 'L-S-S-danili-mon', days: ['MO'], at: '18:30', minutes: 120, placeId: 'PL-wk4-jt-home' },
  { id: 'L-S-S-danili-tue', days: ['TU'], at: '18:30', minutes: 120, placeId: WK4_PL_.reach },
  { id: 'L-P012-WE', days: ['WE'], at: '18:30', minutes: 60, placeId: 'PL-wk4-sw19', also: { learnerId: 'P012', learnerIds: ['P013'], payerId: 'P006' } },
  { id: 'L-P011-SA', days: ['SA'], at: '09:00', minutes: 120, placeId: 'PL-wk4-jk-home' },
  { id: 'L-S-S-ernie-weekdays', end: '2026-12-04' }];
const WK4_TASK_ = { id: 'wk4-liturgy', title: 'Divine Liturgy', days: ['SU'], time: '09:30' };
const WK4_NAMES_ = ['Finnley', 'Ziah']; // because: should (proper names)
/* the first day on or after `ymd` that is one of `days`. Pure. */
function wk4Day_(ymd, days) {
  const d = new Date(String(ymd).slice(0, 10) + 'T00:00:00Z'), want = days.map(x => WK4_DAYS_[x]);
  for (let i = 0; i < 7 && want.indexOf(d.getUTCDay()) < 0; i++) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
function wk4Owner_() { const k = read(TAB.people).rows.find(r => isOwner_(r)); if (!k) throw new Error('no owner found'); return S(k.person_id); } // because: persons
/* SASHA: P003 when that row is hers, else the one person of that name; never guessed. */
function wk4Sasha_() {
  const rows = read(TAB.people).rows, is = r => key(r.first_name || r.name) === key('Sasha');
  const p = rows.find(r => S(r.person_id) === 'P003');
  if (p && is(p)) return 'P003';
  const all = rows.filter(is);
  if (all.length !== 1) throw new Error('Sasha not found by id or name (' + all.length + ' match) - nothing changed'); // because: persons
  return S(all[0].person_id);
}
/* EVERY THINGS ROW AS STATED: [{ c }] for the lessons, their agreements and the new places. */
function wk4Wanted_() {
  const owner = wk4Owner_(), out = [], tutorOf = { owner: () => owner, sasha: wk4Sasha_ };
  WK4_PLACES_.forEach(p => out.push({ c: placeThingPure_(p, owner) }));
  WK4_LESSONS_.forEach(w => {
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
    lessonThingsPure_(ls, set).forEach(c => out.push({ c }));
  });
  return out;
}
const wk4Differs_ = (h, c) => LESSONS_CELLS_().some(k => S(h[k]) !== S(c[k]));
const wk4NameRows_ = t => t.rows.filter(r => S(r.kind) === 'person' && WK4_NAMES_.some(n => thingJson_(r.words) === n.toLowerCase()));
function wk4Docket_(got) {
  if (!got || !Array.isArray(got.lists)) return null;
  const L = got.lists.find(x => S(x.name) === DK_ONE_LIST) || got.lists[0];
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
  clearCache();
  const img = storeImg_(TAB.things, LESSON_KINDS.concat(['person'])), bad = [];
  wk4Wanted_().forEach(w => { const h = lessonsHeld_(img, w.c); if (!h || wk4Differs_(h, w.c)) bad.push(w.c.id); });
  if (wk4NameRows_(img).length) bad.push('names');
  const me = read(TAB.people).rows.find(r => isOwner_(r)); let g = null; try { g = JSON.parse(S(me && me.todo)); } catch (e) { g = null; }
  if (wk4Docket_(g)) bad.push(WK4_TASK_.id);
  return bad.length ? 'not as stated: ' + bad.join(', ') : ''; // because: persons (the keeper reads what the job did)
}
const WK4_BUF_ = [];
const weekScheduleJob_ = () => {
  const want = wk4Wanted_();
  return { parts: [
    { tab: TAB.things, kinds: LESSON_KINDS, from: t => want.filter(w => !lessonsHeld_(t, w.c)).map(w => Object.assign({}, w.c)),
      make: r => { WK4_BUF_.push(r); return ''; } },
    { tab: TAB.things, kinds: LESSON_KINDS, from: t => want.map(w => ({ w, h: lessonsHeld_(t, w.c) })).filter(x => x.h && wk4Differs_(x.h, x.w.c)).map(x => x.h),
      to: row => { const w = want.find(x => x.c.kind === S(row.kind) && x.c.id === S(row.id)); const o = {}; LESSONS_CELLS_().forEach(k => { o[k] = w.c[k]; }); return o; } },
    { tab: TAB.things, kinds: ['person'], from: t => wk4NameRows_(t),
      to: row => ({ words: JSON.stringify(WK4_NAMES_.find(n => n.toLowerCase() === thingJson_(row.words))) }) },
    ownerTodoJob_(wk4Docket_)],
    said: l => { const rows = WK4_BUF_.splice(0);
      if (rows.length) { const sh = thingsSheet_(), H = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim());
        sh.getRange(sh.getLastRow() + 1, 1, rows.length, H.length).setNumberFormat('@').setValues(rows.map(r => H.map(h => (r[h] === undefined ? '' : r[h]))));
        POST_WROTE = true; clearCache(); }
      return rows.length + ' place(s) added, ' + (l.length - rows.length) + ' row(s) set as stated (lessons, names, the Sunday task)'; } };
};
