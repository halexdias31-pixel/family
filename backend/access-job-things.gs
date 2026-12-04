/* ONE KIND OF STORED ROW (owner, 4 Dec): the things tab, one row per thing: id, kind, words, goal, set, time, and its other typed fields
   as JSON. A kind is read and written here only once its move job has copied every row from the items tab, read them back and proven them
   the same (MIGRATED_things-<kind>); until then, and if the proof ever fails, it stays in items. The items rows are never deleted.
   Its parts are the kind's thing shape (tools/lib/thing.js, ITEM_STORE_KINDS.kinds[k].thing); each value is held once: in its part's
   column (as JSON, so it reads back exactly) or in `fields`, never both. because: site.holds */
const THINGS_COLS = ['id', 'kind', 'words', 'goal', 'set', 'time', 'fields'];
/* THE KINDS MOVED SO FAR, one per PR; tools/things-prove.js checks no code reads their old place. */
const THINGS_MOVE = ['fav_link'];
const thingsJob_ = k => 'things-' + k;
let THINGS_ON_ = null;
/* WHETHER A GROUP OF KINDS IS READ FROM THINGS: every one moved in the code and its move proven on the Ledger. */
function thingsOn_(kinds) {
  if (!THINGS_ON_) {
    THINGS_ON_ = {};
    let p = {};
    try { p = PropertiesService.getScriptProperties().getProperties() || {}; } catch (err) { p = {}; }
    THINGS_MOVE.forEach(k => { THINGS_ON_[k] = !!p['MIGRATED_' + thingsJob_(k)]; });
  }
  return kinds.length > 0 && kinds.every(k => THINGS_ON_[k]);
}
const thingShape_ = k => thingShapeOf_((ITEM_STORE_KINDS.kinds[k] || {}).thing);
/* THE ONE WRITE of a things row: its id, and its fields split into the cells. */
function thingPut_(img, item, kind, d) { setCells(img, item, thingCells_(thingShape_(kind), d)); }
/* THE THINGS TAB, made with its columns if the Ledger has none yet (beside the items tab). */
function thingsSheet_() {
  const have = findSheet_(sheetFor_(TAB.things));
  if (have) return have;
  /* because: should (the job's report and refusals in words the keeper reads; a move that could lose data stops) */
  const items = findSheet_(sheetFor_(TAB.items));
  if (!items) throw new Error('no items tab'); // because: should (a move with nowhere to read from stops, writing nothing)
  const sh = items.getParent().insertSheet(TAB.things);
  sh.getRange(1, 1, 1, THINGS_COLS.length).setValues([THINGS_COLS]);
  return sh;
}

/* ---------- THE MOVE OF ONE KIND (a MIGRATIONS job): copy, read back, prove. Never deletes or changes an items row. */
function thingsBoth_(kind) {
  clearCache();
  const it = storeImg_(TAB.items, [kind]).rows.filter(r => S(r.kind) === kind)
    .map(r => ({ id: S(r.id), d: thingJson_(r.data_1) || {} }));
  const sh = findSheet_(sheetFor_(TAB.things));
  const th = sh ? storeImg_(TAB.things, [kind]).rows.filter(r => S(r.kind) === kind).map(r => ({ id: S(r.id), d: thingFields_(thingShape_(S(r.kind)), r) })) : [];
  return { it: it, th: th };
}
/* '' when the things tab holds every items row of the kind, in order, the same; else what differs. */
/* because: should (the job's report and refusals in words the keeper reads; a move that could lose data stops) */
function proofThings_(kind) {
  const b = thingsBoth_(kind);
  if (b.th.length !== b.it.length) return 'things holds ' + b.th.length + ' ' + kind + ' row(s), items ' + b.it.length;
  const at = b.it.findIndex((x, i) => thingKey_(x.id, x.d) !== thingKey_(b.th[i].id, b.th[i].d));
  return at < 0 ? '' : kind + ' row ' + (at + 2) + ' differs between items and things';
}
function thingsMoveRun_(kind) {
  thingsSheet_();
  const b = thingsBoth_(kind);
  /* because: should (the job's report and refusals in words the keeper reads; a move that could lose data stops) */
  if (b.th.length) {
    if (!proofThings_(kind)) return 'nothing to copy: things already holds every ' + kind + ' row';
    throw new Error('things already holds a different copy of ' + kind + ': nothing copied, nothing switched'); // because: should (data safety: never overwrite)
  }
  if (!b.it.length) return 'no ' + kind + ' rows to copy';
  const img = storeImg_(TAB.things, [kind]);
  b.it.forEach(x => { const row = addRow(img, { id: x.id, kind: kind }); thingPut_(img, row, kind, x.d); });
  POST_WROTE = true;
  clearCache();
  return b.it.length + ' ' + kind + ' row(s) copied into things (items kept)';
}
