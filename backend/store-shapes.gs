/* @family. — store-shapes.gs (in the store layer: it reads rows as stored, tools/checks/store-layer.js) THE OLD SHAPES STILL IN THE LEDGER (`?shapes=old`; stability refactor, 13 Dec): before a reader kept for a retired
   job's old rows is taken out, the live Ledger is asked how many rows still have that shape. Counts only: no id, no name, no value.
   Read-only; each count on its own, so one that cannot be read says `null` and the rest still answer. because: should.safe */
function shapesOld_() {
  const out = {}, count = (k, fn) => { try { out[k] = fn(); } catch (err) { out[k] = null; } };
  const things = () => { const i = storeImg_(TAB.things, []); return storeImg_(TAB.things, (i.keyOf || []).filter((k, n, a) => k && a.indexOf(k) === n)).rows.filter(r => S(r.id) && S(r.id)[0] !== '~'); };
  const detailsOf = r => taskDetails_(storeTaskShape_(S(r.kind)), r);
  /* the rows the task standard is for: a kind that has one (kinds.json `std`); a person, place or room keeps its own max_students, venue, room */
  const stdRows = () => things().filter(r => LIST_KINDS[S(r.kind)] && LIST_KINDS[S(r.kind)].std);
  /* agreement rows (store-places.gs PLACE_KINDS: read until lesson-money-7dec moved them) */
  count('agreementRows', () => things().filter(r => S(r.kind) === 'agreement').length);
  /* rows still of kind lesson (lesson-tasks-13dec wrote every one as a task) */
  count('lessonRows', () => things().filter(r => S(r.kind) === 'lesson').length);
  /* Docket rows with an old `order` or `keys` (store-docket.gs docketOrdered_, docketTaskOf_; docket-order-7dec) */
  const dock = () => { const all = docketAll_(docketImg_()); return Object.keys(all).map(k => all[k]); };
  count('docketOrder', () => [].concat(...dock().map(b => b.rows)).filter(x => x.d.order !== undefined && x.d.order !== '').length);
  count('docketKeys', () => [].concat(...dock().map(b => b.rows)).filter(x => Array.isArray(x.d.keys)).length);
  /* a Docket header of several lists, each kept as a count (store-docket.gs `~n`) */
  count('docketCounts', () => dock().filter(b => b.head && JSON.stringify(b.head.d).indexOf('"~n"') !== -1).length);
  /* qualifications rows of a person with no qualification facts yet (core.gs qualRowsOf_; quals-facts-7dec) */
  count('qualRowsUnmoved', () => { const t = read(TAB.qualifications); if (!t.sheet) return 0;
    return t.rows.filter(x => S(x.person_id) && !qualFactsOf_(S(x.person_id)).length).length; });
  /* booked jobs with no slot codes, read from weekday + start (booking.gs jobCodes_) */
  count('jobsNoSlotCodes', () => bookingRows_().filter(j => !slotCodes_(j && j[colName_('slotCodes')]).length && bookingAt_(j).day).length);
  /* rows of a kind with the task standard still holding a key the task standard retired (kinds.json details.task.std.old: the old time and money shapes) */
  count('taskOldKeys', () => { const old = ((LIST_KINDS.task || {}).std || {}).old || []; const by = {};
    stdRows().map(detailsOf).forEach(d => old.forEach(k => { if (d[k] !== undefined && d[k] !== '') by[k] = (by[k] || 0) + 1; }));
    return by; });
  /* BEFORE THE RETIRED BOOKING KEYS ARE MOVED (max_students, venue, room into people_max, place): how the rows holding them stand.
     Counts only: by activity; a venue naming one place card by name (and that card read back as the same name, as bookingPlace_ reads it);
     a room on a row; a row holding both an old key and its new one. */
  count('bookingKeys', () => { const T = ((LIST_KINDS.task || {}).std || {}), old = Object.keys(T.renamed || {}).filter(k => T.renamed[k] === 'people_max').concat(T.placeFrom || []), places = allPlaces_(), o = { byActivity: {}, venueMatched: 0, venueReadsBack: 0, venueUnmatched: 0, venueNone: 0, roomRows: 0, both: 0 };
    const none = v => (T.none || []).indexOf(S(v).trim().toLowerCase()) !== -1;
    stdRows().map(detailsOf).filter(d => old.some(k => d[k] !== undefined && d[k] !== '')).forEach(d => {
      const a = S(d.activity) || '-'; o.byActivity[a] = (o.byActivity[a] || 0) + 1;
      if ((d.max_students !== undefined && d.people_max !== undefined) || ((d.venue || d.room) && d.place)) o.both++;
      if (S(d.room)) o.roomRows++;
      if (S(d.venue)) { if (none(d.venue)) { o.venueNone++; return; } const p = places.filter(x => key(x.name) === key(d.venue));
        if (p.length === 1) { o.venueMatched++; if (key(personNameOf_(S(p[0].id))) === key(d.venue)) o.venueReadsBack++; } else o.venueUnmatched++; } });
    return o; });
  return out;
}
/* A JOB OVER EVERY TASK ROW'S DETAILS (the migrations person-list, site-settings, core-length: said once, in the store layer): the rows, each id once; and the part that
   writes a row's details as `pure` gives them (null: not this row), its set and its other details in the cells they were in. */
const migrateTasksImg_ = () => { const i = storeImg_(TAB.things, []); return storeImg_(TAB.things, (i.keyOf || []).filter((k, n, a) => k && a.indexOf(k) === n)); };
const migrateTaskDetails_ = r => taskDetails_(storeTaskShape_(S(r.kind)), r);
const migrateTaskPart_ = (pure, from) => ({ tab: TAB.things, read: migrateTasksImg_, from,
  to: r => { const c = taskCells_(storeTaskShape_(S(r.kind)), pure(migrateTaskDetails_(r))); return { set: c.set, fields: c.fields }; } });
