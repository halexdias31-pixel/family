/* DAILY ROUTINE, 22 DEC (daily-routine-22dec; owner, 22 Dec: "all of the [tasks] which cycle every 8 hours will cycle every day now
   instead ... flossing and brushing teeth will be x2 ... tidy and trash just becomes cleanup ... cleanup consists of laundry ... feed
   butter should become x2"): in the owner's Docket every task repeating every 8 hours now repeats every 24 hours, except Floss, Brush
   teeth and Feed Butter, every 12 hours (twice a day); Tidy and trash and Laundry go (named in DOCKET_DROPS_), Clean up's notes say it
   includes tidying, bins and laundry. Through the one Docket write, by position; every other task kept in its place. Backup first.
   Proof: no 8-hourly task left, the three twice-daily, the two gone, Clean up noted. because: should.once+should.safe */
const DAILY_TWICE_ = ['floss', 'brush teeth', 'feed butter'];
const DAILY_GONE_ = ['tidy and trash', 'laundry', 'water', 'clean up', 'shower', 'go home and see butter'];
/* Moved from Google Tasks (owner, 22 Dec): three one-offs added when missing; Raspberry pi and Maintenance dropped by the owner. */
const DAILY_ADD_ = [{ title: 'Address alopecia', when: '2026-12-22', notes: 'Book with St George\'s Hospital dermatology: https://www.stgeorges.nhs.uk/service/dermatology/' },
  { title: 'Buy Brazil tickets', notes: 'https://www.skyscanner.net/flights-to/br/cheap-flights-to-brazil.html' },
  { title: 'Tuna', when: '2026-12-23', repeat: { every: 24, unit: 'hour' }, notes: 'One tin a day.' },
  { title: 'Learner benchmark', when: '2027-01-04', notes: 'Benchmark first, then a 6-week ILP review every 6 weeks, then an exit report at the end of the programme.' }];
const dailyMissing_ = tasks => DAILY_ADD_.filter(a => !tasks.some(x => x && titleKey_(x.title) === titleKey_(a.title)));
const DAILY_CLEAN_ = 'Includes tidying, emptying the bins and laundry.';
const dailyIs8h_ = x => !!x && x.repeat && Number(x.repeat.every) === 8 && S(x.repeat.unit) === 'hour';
function dailyPure_(it) {
  if (!it || typeof it !== 'object') return it;
  const k = titleKey_(it.title), o = Object.assign({}, it);
  if (dailyIs8h_(it)) o.repeat = Object.assign({}, it.repeat, { every: DAILY_TWICE_.indexOf(k) >= 0 ? 12 : 24 });
  if (k === 'clean up' && S(it.notes).indexOf(DAILY_CLEAN_) < 0) o.notes = (S(it.notes) ? S(it.notes) + '\n' : '') + DAILY_CLEAN_;
  return o;
}
function dailyNeeds_(tasks) {
  return dailyMissing_(tasks).length > 0 || tasks.some(x => x && (dailyIs8h_(x) || DAILY_GONE_.indexOf(titleKey_(x.title)) >= 0 ||
    (titleKey_(x.title) === 'clean up' && S(x.notes).indexOf(DAILY_CLEAN_) < 0)));
}
function dailyLeft_() {
  const all = docketAll_(docketImg_());
  return Object.keys(all).filter(pid => all[pid].head && dailyNeeds_(all[pid].rows.map(x => docketTaskOf_(x.d))))
    .filter(pid => all[pid].rows.some(x => { const t = docketTaskOf_(x.d); return t && titleKey_(t.title) === 'spirit'; }))
    .map(pid => ({ id: pid, person_id: pid, todo: docketCellOf_(all[pid].head.d, all[pid].rows.map(x => x.d)) }));
}
function dailyMake_(r) {
  const was = cellOf_(r.todo); if (!was || !Array.isArray(was.lists)) return 'not a Docket';
  const want = JSON.parse(JSON.stringify(was)), drop = [];
  want.lists.forEach(L => {
    if (!L || !Array.isArray(L.tasks)) return;
    L.tasks = L.tasks.filter(x => { const gone = x && DAILY_GONE_.indexOf(titleKey_(x.title)) >= 0; if (gone) drop.push(titleHead_(x.title)); return !gone; }).map(dailyPure_);
  });
  const L0 = want.lists.find(L => L && Array.isArray(L.tasks));
  if (L0) dailyMissing_([].concat(...want.lists.map(L => (L && L.tasks) || []))).forEach(a => L0.tasks.push(Object.assign({}, a)));
  DOCKET_DROPS_ = drop;
  try { withWriteLock_(() => { docketWrite_(r.person_id, JSON.stringify(want)); }, { block: true }); } finally { DOCKET_DROPS_ = null; }
  clearCache();
  const b = docketAll_(docketImg_())[r.person_id];
  if (!b || !b.head) return 'the Docket is gone';
  const after = cellOf_(docketCellOf_(b.head.d, b.rows.map(x => x.d)));
  return after && docketSameCell_(JSON.stringify(after), JSON.stringify(want)) ? '' : 'the Docket did not read the same after';
}
function proofDailyRoutine_() { clearCache(); const n = dailyLeft_().length; return n ? n + ' Docket(s) still have 8-hourly tasks, Tidy and trash, Laundry or an un-noted Clean up' : ''; }
const dailyRoutineJob_ = () => ({ parts: [{ tab: 'dockets', read: () => ({ headers: ['person_id', 'todo'], rows: dailyLeft_() }), from: t => t.rows, make: dailyMake_ }],
  said: list => list.length + " owner's Docket: 8-hourly tasks now daily (floss, brush teeth, feed Butter twice a day); Tidy and trash and Laundry folded into Clean up (backup first)" });
