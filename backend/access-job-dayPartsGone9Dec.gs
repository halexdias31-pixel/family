/* NO PARTS OF THE DAY (owner, 9 Dec: only exact times and repeats): every person's Docket cell loses its `cycle` (the parts of their day),
   and each repeat that was counted in those parts is written in hours by the one writer (js/shared-time.js repeatWrite_), the same period
   it had: the owner's every-8-hours routines (`every: 1` in his three parts, `unit: cycle`, the word 8h, `again`, FREQ=HOURLY) are every
   8 hours from 00:00, his daily and weekly ones every day and week. A food or exercise row's `cycles` (the parts it suits) is its `meals`
   (which of the day's occurrences it suits, the same numbers: js/shared-time.js tickNth_). A lesson's `every` in his day parts is its
   `hours`. Each row backed up whole first (migrate_); a re-run is "nothing to do". Proven on a book() by tools/checks/day-parts-gone.js.
   because: should.once+should.safe */
/* THE OLD READING, here alone now: a repeat's period in hours as repeatRead_ read it with `L` parts to the day (null when no fixed repeat). */
function dayPartsOldHours_(i, L) {
  if (!i || typeof i !== 'object') return null;
  i = repeatSrc_(i); /* one task standard (owner, 11 Dec): the rule in `repeat` { every, unit } read as the old top-level fields */
  const P = 24 / L, N = Math.max(1, Math.floor(+i.every) || 1), cal = repeatCal_(i), R = String(i.rrule || '').toUpperCase();
  if (i.unit && ['hour', 'cycle', 'day', 'week'].indexOf(String(i.unit)) >= 0) return cal ? null : N * ({ hour: 1, cycle: P, day: 24, week: 168 })[i.unit];
  if (Math.floor(+i.every) >= 1) return Math.floor(+i.every) * P;
  if (i.again === true) return P;
  const w = ({ '8h': P, daily: 24, weekly: 168 })[String(i.repeat || '').toLowerCase()]; if (w) return w;
  const F = /FREQ=([A-Z]+)/.exec(R), k = Math.max(1, +((/INTERVAL=(\d+)/.exec(R) || [])[1]) || 1), u = F && ({ HOURLY: P, DAILY: 24, WEEKLY: 168 })[F[1]];
  return i.rrule && u && !/BYDAY|UNTIL|COUNT/.test(R) && !i.learners && !i.tutorId ? u * k : null;
}
/* an item read in the parts it had: in hours by the one writer when it read differently or was in an old form; else the item as it is. */
function dayPartsItem_(it, L) {
  const h = dayPartsOldHours_(it, L), now = (repeatRead_(it) || {}).hours, o = repeatSrc_(it);
  const old = it && (o.unit === 'cycle' || (o.every != null && o.every !== '' && !o.unit) || String(o.repeat || '').toLowerCase() === '8h' || (it.again === true && o.every == null) || /FREQ=HOURLY/i.test(String(it.rrule || '')));
  if (h == null || (now === h && !old)) return it;
  const y = repeatWrite_(Object.assign({}, it), { hours: h, rule: '' }); if (it.again === true) y.again = true;
  return y;
}
/* pure: a person's Docket cell with no `cycle` and each repeat in hours; null when nothing changes. */
function dayPartsPure_(got) {
  if (!got || typeof got !== 'object' || !Array.isArray(got.lists)) return null;
  const c = got.cycle, L = c === 'owner' || c === 'keeper' ? 3 : Array.isArray(c) && c.filter(x => HH_MM_RE.test(String(x))).length ? c.filter(x => HH_MM_RE.test(String(x))).length : 1;
  let n = c !== undefined ? 1 : 0; delete got.cycle;
  got.lists.forEach(Lst => { if (!Lst || !Array.isArray(Lst.items)) return;
    Lst.items = Lst.items.map(it => { const y = dayPartsItem_(it, L); if (y !== it) n++; return y; }); });
  return n ? got : null;
}
/* pure: a row's fields with `cycles` as `meals`, or null. */
function dayPartsRowPure_(fields) { const o = jsonOr_(fields, {}); if (!o || typeof o !== 'object' || o.cycles === undefined) return null; if (o.meals === undefined) o.meals = o.cycles; delete o.cycles; return o; }
/* pure: a lesson's time with `every` (in the owner's three day parts) as `hours`, or null. */
function dayPartsLessonPure_(time) { const t = jsonOr_(time, {}); if (!t || typeof t !== 'object' || t.every === undefined) return null; if (+t.every > 0) t.hours = +t.every * 8; delete t.every; return t; }
const dayPartsJob_ = () => ({ parts: [
  fieldsAllJob_(dayPartsPure_),
  { tab: TAB.things, kinds: ['food', 'exercise'], from: t => t.rows.filter(r => dayPartsRowPure_(r.fields)), to: r => ({ fields: JSON.stringify(dayPartsRowPure_(r.fields)) }) },
  { tab: lessonImg_().tab, kinds: ['lesson'], from: t => t.rows.filter(r => S(r.kind) === 'lesson' && dayPartsLessonPure_(r.time)), to: r => ({ time: JSON.stringify(dayPartsLessonPure_(r.time)) }) }],
  said: l => l.length + ' row(s) changed: no parts of the day (each repeat in hours, each row\'s cycles its meals, each lesson\'s every its hours)' });
/* PROVEN when no Docket holds a `cycle` or a repeat in parts, no row a `cycles`, no lesson an `every`. */
function proofDayParts_() {
  const people = readKind_('person').rows.filter(r => S(r.person_id) && (g => g && dayPartsPure_(JSON.parse(JSON.stringify(g))))(fieldsAllCell_(r))).length;
  const rows = storeImg_(TAB.things, ['food', 'exercise']).rows.filter(r => dayPartsRowPure_(r.fields)).length;
  const lessons = lessonRowsOf_(lessonImg_(), 'lesson').filter(r => dayPartsLessonPure_(r.time)).length;
  return people || rows || lessons ? people + ' Docket(s), ' + rows + ' row(s) and ' + lessons + ' lesson(s) still in parts of the day' : '';
}
