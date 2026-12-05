/* ONE KIND OF STORED ROW (owner, 4 Dec): the things tab, one row per thing: id, kind, words, goal, set, time, and its other typed fields
   as JSON. A kind is read and written here only once its move job has copied every row from the items tab, read them back and proven them
   the same (MIGRATED_things-<kind>); until then, and if the proof ever fails, it stays in items. The items rows are never deleted.
   Its parts are the kind's thing shape (tools/lib/thing.js, ITEM_STORE_KINDS.kinds[k].thing); each value is held once: in its part's
   column (as JSON, so it reads back exactly) or in `fields`, never both. because: site.holds */
/* because: site.holds (each thing has words, the goal it is for, its set and a time) */
const THINGS_COLS = ['id', 'kind', 'words', 'goal', 'set', 'time', 'fields'];
/* THE KINDS MOVED SO FAR, one per PR; tools/things-prove.js checks no code reads their old place. */
/* because: site.holds (each thing the site holds, moved one kind at a time) */
function thingsMove_() { return ['fav_link', 'venue', 'product', 'holiday', 'spotlight', 'favourite', 'qualification', 'record', 'report', 'booking', 'receipt', 'family_link', 'setting', 'price_rule', 'work_file', 'push_token', 'application', 'promo_code', 'exam', 'post', 'herd_question', 'room', 'comment', 'trip', 'answer', 'library_card', 'client_error', 'fact', 'partner', 'exercise', 'task', 'drive_area', 'archive', 'alert', 'song', 'media', 'film', 'hire', 'person', 'tutor', 'option', 'food', 'term']; }
function thingsJob_(k) { return 'things-' + k; }
const thingShape_ = k => thingShapeOf_((ITEM_STORE_KINDS.kinds[k] || {}).thing);
/* THE ONE WRITE of a things row: its id, and its fields split into the cells. */
function thingPut_(img, item, kind, d) { setCells(img, item, thingCells_(thingShape_(kind), d)); }
/* THE THINGS TAB, made with its columns if the Ledger has none yet (beside the items tab). */
function thingsSheet_() {
  const have = findSheet_(sheetFor_(TAB.things));
  if (have) return have;
  /* because: should.safe (the job's report and refusals in words the keeper reads; a move that could lose data stops) */
  const items = findSheet_(sheetFor_(TAB.items));
  if (!items) throw new Error('no items tab'); 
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
  const all = sh ? storeImg_(TAB.things, [kind]).rows.filter(r => S(r.kind) === kind).map(r => ({ id: S(r.id), d: thingFields_(thingShape_(S(r.kind)), r) })) : [];
  /* ONE ROW PER ID, as the read path takes them (thingsOnce_). */
  const once = thingsOnce_(all, x => x.id, (x, y) => thingKey_(x.id, x.d) === thingKey_(y.id, y.d));
  return { it: it, th: once.rows, clash: once.clash, raw: all.length };
}
/* '' when the things tab holds every items row of the kind, in order, the same; else what differs. */
/* because: should.safe (the job's report and refusals in words the keeper reads; a move that could lose data stops) */
function proofThings_(kind) {
  const b = thingsBoth_(kind);
  if (b.clash.length) return 'things holds two different rows for ' + kind + ' ' + b.clash.join(', ') + ' (not chosen between)'; // because: should.safe
  if (b.th.length !== b.it.length) return 'things holds ' + b.th.length + ' ' + kind + ' row(s), items ' + b.it.length;
  const at = b.it.findIndex((x, i) => thingKey_(x.id, x.d) !== thingKey_(b.th[i].id, b.th[i].d));
  return at < 0 ? '' : kind + ' row ' + (at + 2) + ' differs between items and things'; // because: should.safe
}
/* THE MOVE'S ROWS (migrate_ `from`): every items row of the kind, in order, when things has none of it yet; none when things already holds
   the same copy (a re-run); a different copy stops the move, nothing copied. */
function thingsFrom_(kind, t) {
  thingsSheet_();
  const b = thingsBoth_(kind);
  /* because: should.safe (the job's report and refusals in words the keeper reads; a move that could lose data stops) */
  if (b.raw) {
    if (!proofThings_(kind)) return [];
    throw new Error('things already holds a different copy of ' + kind + ': nothing copied, nothing switched');
  }
  return t.rows.filter(r => S(r.kind) === kind);
}
/* ONE ROW MADE IN THINGS FROM ITS ITEMS ROW (migrate_ `make`, after the backup holds it): held until thingsFlush_ writes the kind's rows at
   once, so a move is one write (never half a kind); the items row stays. */
const THINGS_BUF_ = {};
function thingsMake_(kind, row) {
  const c = thingCells_(thingShape_(kind), thingJson_(row.data_1) || {});
  (THINGS_BUF_[kind] = THINGS_BUF_[kind] || []).push(THINGS_COLS.map(h => (h === 'id' ? S(row.id) : h === 'kind' ? kind : c[h])));
  return '';
}
/* THE KIND'S ROWS WRITTEN IN ONE GO (migrate_ `said`, after every make), in the tab's own column order. */
function thingsFlush_(kind) {
  const rows = THINGS_BUF_[kind] || [];
  delete THINGS_BUF_[kind];
  /* because: should.safe (what is known, kept) */
  if (!rows.length) return 'nothing to copy';
  /* THINGS STILL HOLDS NONE OF THE KIND, read fresh just before the write: a second run at the same time copies nothing. */
  clearCache();
  /* because: should.safe (a move that could lose data stops) */
  if (thingsBoth_(kind).raw) throw new Error('things already holds ' + kind + ' rows: nothing copied');
  const sh = thingsSheet_(), H = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim());
  const at = THINGS_COLS.map(c => H.indexOf(c));
  /* because: should.safe (a move that could lose data stops) */
  if (at.some(x => x < 0)) throw new Error('the things tab lacks a column: nothing copied');
  const out = rows.map(r => { const v = H.map(() => ''); at.forEach((c, i) => { v[c] = r[i]; }); return v; });
  withWriteLock_(() => sh.getRange(sh.getLastRow() + 1, 1, out.length, H.length).setNumberFormat('@').setValues(out), { block: true, wait: 30000 });
  POST_WROTE = true;
  clearCache();
  return out.length + ' ' + kind + ' row(s) copied into things (items kept)';
}
/* ---------- ROWS LOST IN THE COPY (4 Dec): two runs at once wrote over each other's rows in things (the inner lock let the outer go). Each
   items row whose id things lacks, and which nobody deleted since (no `delete` record of it in events_log), is copied again; nothing is
   deleted or overwritten. */
let THINGS_GONE_ = null;
function thingsDeleted_() {
  if (THINGS_GONE_) return THINGS_GONE_;
  THINGS_GONE_ = {};
  storeImg_(TAB.events_log, ['write']).rows.filter(r => S(r.kind) === 'write' && S(r.what) === 'delete').forEach(r => { const it = S(r.item); THINGS_GONE_[it.slice(it.indexOf(':') + 1)] = 1; });
  return THINGS_GONE_;
}
function thingsLost_(kind, t) {
  const sh = findSheet_(sheetFor_(TAB.things));
  if (!sh) return [];
  const have = {}, gone = thingsDeleted_();
  storeImg_(TAB.things, [kind]).rows.forEach(r => { if (S(r.kind) === kind) have[S(r.id)] = 1; });
  return (t || storeImg_(TAB.items, [kind])).rows.filter(r => S(r.kind) === kind && S(r.id) && !have[S(r.id)] && !gone[S(r.id)]);
}
const THINGS_AGAIN_ = [];
function thingsAgain_(kind, row) {
  const c = thingCells_(thingShape_(kind), thingJson_(row.data_1) || {});
  THINGS_AGAIN_.push(THINGS_COLS.map(h => (h === 'id' ? S(row.id) : h === 'kind' ? kind : c[h])));
  return '';
}
function thingsAgainFlush_() {
  const rows = THINGS_AGAIN_.splice(0);
  /* because: should.safe (what is known, kept) */
  if (!rows.length) return 'nothing to copy again';
  const sh = thingsSheet_(), H = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim()), at = THINGS_COLS.map(c => H.indexOf(c));
  /* because: should.safe (a move that could lose data stops) */
  if (at.some(x => x < 0)) throw new Error('the things tab lacks a column: nothing copied');
  withWriteLock_(() => sh.getRange(sh.getLastRow() + 1, 1, rows.length, H.length).setNumberFormat('@')
    .setValues(rows.map(r => { const v = H.map(() => ''); at.forEach((c, i) => { v[c] = r[i]; }); return v; })), { block: true, wait: 30000 });
  POST_WROTE = true;
  clearCache();
  return rows.length + ' row(s) copied into things again (lost in the first copy; items kept)';
}
/* ---------- THE INBOX IS THINGS (owner, 4 Dec): an inbox row is a thing of kind `inbox`, its fields the inbox's columns, `to` (docket or booking)
   and `status`: not yet applied until the one run applies it as the keeper, then applied; a refused row keeps its reason in `result`. No
   separate tab: the old docket_inbox and booking_inbox were read only until inbox-tabs-5dec copied their waiting rows here; never deleted. because: site.holds+keeper */
/* because: site.holds+keeper (the words the keeper reads on an inbox thing) */
const INBOX_KIND = 'inbox', INBOX_WAITING = 'not yet applied', INBOX_APPLIED = 'applied';
function inboxThings_(to) {
  const sh = findSheet_(sheetFor_(TAB.things));
  if (!sh) return { H: [], rows: [] };
  const img = storeImg_(TAB.things, [INBOX_KIND]), its = [], H = ['result'];
  img.rows.filter(r => S(r.kind) === INBOX_KIND).forEach(r => {
    const d = thingFields_(thingShape_(INBOX_KIND), r);
    if (S(d.to) !== to || S(d.status) === INBOX_APPLIED) return;
    Object.keys(d).forEach(k => { const h = k.toLowerCase(); if (H.indexOf(h) < 0) H.push(h); });
    its.push({ r: r, d: d });
  });
  const rows = its.map(x => H.map(h => { const k = Object.keys(x.d).find(f => f.toLowerCase() === h); return k === undefined || h === 'result' ? '' : x.d[k]; }));
  /* A ROW MARKED: done is applied; any other answer is its reason, the row still waiting. */
  const mark = (i, r, v) => { const x = its[i], d = Object.assign({}, x.d, { result: v, status: v === INBOX_DONE ? INBOX_APPLIED : INBOX_WAITING }); thingPut_(img, x.r, INBOX_KIND, d); x.d = d; };
  return { H: H, rows: rows, mark: mark };
}
/* THE ONE MAKE-A-THING WRITE (owner, 4 Dec: a lesson is made as any task is, its set and agreement parts of it; no separate booking write):
   a things row by its cells { id, kind, words, goal, set, time, fields }, set in place when that id and kind is held, else added. because: site.holds */
function thingWrite_(img, c) {
  const have = img.rows.find(r => S(r.kind) === c.kind && S(r.id) === c.id);
  const cells = { words: c.words, goal: c.goal, set: c.set, time: c.time, fields: c.fields };
  if (have) { setCells(img, have, cells); return; }
  const sh = img.sheet, H = img.headers;
  sh.getRange(sh.getLastRow() + 1, 1, 1, H.length).setNumberFormat('@').setValues([H.map(h => (h === 'id' ? c.id : h === 'kind' ? c.kind : cells[h] === undefined ? '' : cells[h]))]);
  POST_WROTE = true;
  clearCache();
}
