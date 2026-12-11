/* ONE KIND OF STORED ROW (owner, 4 Dec): the things tab, one row per thing: id, kind, words, goal, set, time, and its other typed fields
   as JSON. A kind is read and written here only once its move job has copied every row from the items tab, read them back and proven them
   the same (MIGRATED_things-<kind>); until then, and if the proof ever fails, it stays in items. The items rows are never deleted.
   Its parts are the kind's thing shape (tools/lib/thing.js, ITEM_STORE_KINDS.kinds[k].thing); each value is held once: in its part's
   column (as JSON, so it reads back exactly) or in `fields`, never both. because: site.holds */
/* because: site.holds (each thing has words, the goal it is for, its set and a time) */
const ITEMS_COLS = ['id', 'kind', 'words', 'goal', 'set', 'time', 'fields'];
/* THE LEDGER TABS' HEADERS, said once: the things tab (above), the old items tab (a row's JSON in data_1) and the one log (core.gs recordEvent_). */
const TAB_HEADS = { things: ITEMS_COLS, items: ['id', 'kind', 'data_1'], events_log: ['at', 'who', 'kind', 'what', 'item', 'data'], backup: ['tab', 'id', 'field', 'was'] };
/* THE KINDS MOVED SO FAR, one per PR; tools/things-prove.js checks no code reads their old place. */
/* because: site.holds (each thing the site holds, moved one kind at a time) */
function itemsMove_() { return ['product', 'holiday', 'qualification', 'record', 'report', 'booking', 'receipt', 'family_link', 'setting', 'price_rule', 'push_token', 'application', 'promo_code', 'exam', 'post', 'herd_question', 'room', 'comment', 'trip', 'answer', 'library_card', 'client_error', 'fact', 'exercise', 'task', 'drive_area', 'alert', 'hire', 'person', 'option', 'food', 'term']; } /* the saving feature's kinds left with saving-gone-7dec (7 Dec) */
function itemsJob_(k) { return 'things-' + k; }
const storeItemShape_ = k => itemShapeOf_((ITEM_STORE_KINDS.kinds[k] || {}).thing);
/* THE ONE WRITE of a things row: its id, and its fields split into the cells. */
function storeItemPut_(img, item, kind, d) { setCells(img, item, itemCells_(storeItemShape_(kind), d)); }
/* THE THINGS TAB, made with its columns if the Ledger has none yet (beside the items tab). */
function itemsSheet_() {
  const have = tabSheet_(TAB.things);
  if (have) return have;
  /* because: should.safe (the job's report and refusals in words the owner reads; a move that could lose data stops) */
  if (!tabSheet_(TAB.items)) throw new Error('no items tab'); 
  return tabSheet_(TAB.things, ITEMS_COLS);
}
/* ROWS ADDED TO THINGS, each { column: value } (or a list in ITEMS_COLS order), placed by the tab's own header, kept as text. */
function itemsAppend_(rows) {
  const sh = itemsSheet_(), H = tabHead_(sh);
  const out = rows.map(r => (Array.isArray(r) ? (o => { ITEMS_COLS.forEach((c, i) => { o[c] = r[i]; }); return o; })({}) : r)).map(r => H.map(h => (r[h] === undefined ? '' : r[h])));
  tabAppend_(sh, out, true);
  return out.length;
}

/* ---------- THE MOVE OF ONE KIND (a MIGRATIONS job): copy, read back, prove. Never deletes or changes an items row. */
function itemsBoth_(kind) {
  clearCache();
  const it = storeImg_(TAB.items, [kind]).rows.filter(r => S(r.kind) === kind)
    .map(r => ({ id: S(r.id), d: itemJson_(r.data_1) || {} }));
  const sh = tabSheet_(TAB.things);
  const all = sh ? storeImg_(TAB.things, [kind]).rows.filter(r => S(r.kind) === kind).map(r => ({ id: S(r.id), d: itemFields_(storeItemShape_(S(r.kind)), r) })) : [];
  /* ONE ROW PER ID, as the read path takes them (itemsOnce_). */
  const once = itemsOnce_(all, x => x.id, (x, y) => itemKey_(x.id, x.d) === itemKey_(y.id, y.d));
  return { it: it, th: once.rows, clash: once.clash, raw: all.length };
}
/* '' when the things tab holds every items row of the kind, in order, the same; else what differs. */
/* because: should.safe (the job's report and refusals in words the owner reads; a move that could lose data stops) */
function proofItems_(kind) {
  const b = itemsBoth_(kind);
  if (b.clash.length) return 'things holds two different rows for ' + kind + ' ' + b.clash.join(', ') + ' (not chosen between)'; // because: should.safe
  if (b.th.length !== b.it.length) return 'things holds ' + b.th.length + ' ' + kind + ' row(s), items ' + b.it.length;
  const at = b.it.findIndex((x, i) => itemKey_(x.id, x.d) !== itemKey_(b.th[i].id, b.th[i].d));
  return at < 0 ? '' : kind + ' row ' + (at + 2) + ' differs between items and things'; // because: should.safe
}
/* THE MOVE'S ROWS (migrate_ `from`): every items row of the kind, in order, when things has none of it yet; none when things already holds
   the same copy (a re-run); a different copy stops the move, nothing copied. */
function itemsFrom_(kind, t) {
  itemsSheet_();
  const b = itemsBoth_(kind);
  /* because: should.safe (the job's report and refusals in words the owner reads; a move that could lose data stops) */
  if (b.raw) {
    if (!proofItems_(kind)) return [];
    throw new Error('things already holds a different copy of ' + kind + ': nothing copied, nothing switched');
  }
  return t.rows.filter(r => S(r.kind) === kind);
}
/* ONE ROW MADE IN THINGS FROM ITS ITEMS ROW (migrate_ `make`, after the backup holds it): held until itemsFlush_ writes the kind's rows at
   once, so a move is one write (never half a kind); the items row stays. */
const ITEMS_BUF_ = {};
function itemsMake_(kind, row) {
  const c = itemCells_(storeItemShape_(kind), itemJson_(row.data_1) || {});
  (ITEMS_BUF_[kind] = ITEMS_BUF_[kind] || []).push(ITEMS_COLS.map(h => (h === 'id' ? S(row.id) : h === 'kind' ? kind : c[h])));
  return '';
}
/* THE KIND'S ROWS WRITTEN IN ONE GO (migrate_ `said`, after every make), in the tab's own column order. */
function itemsFlush_(kind) {
  const rows = ITEMS_BUF_[kind] || [];
  delete ITEMS_BUF_[kind];
  /* because: should.safe (what is known, kept) */
  if (!rows.length) return 'nothing to copy';
  /* THINGS STILL HOLDS NONE OF THE KIND, read fresh just before the write: a second run at the same time copies nothing. */
  clearCache();
  /* because: should.safe (a move that could lose data stops) */
  if (itemsBoth_(kind).raw) throw new Error('things already holds ' + kind + ' rows: nothing copied');
  /* because: should.safe (a move that could lose data stops) */
  if (ITEMS_COLS.some(c => tabHead_(itemsSheet_()).indexOf(c) < 0)) throw new Error('the things tab lacks a column: nothing copied');
  const n = withWriteLock_(() => itemsAppend_(rows), { block: true, wait: 30000 });
  POST_WROTE = true;
  clearCache();
  return n + ' ' + kind + ' row(s) copied into things (items kept)';
}
/* ---------- ROWS LOST IN THE COPY (4 Dec): two runs at once wrote over each other's rows in things (the inner lock let the outer go). Each
   items row whose id things lacks, and which nobody deleted since (no `delete` record of it in events_log), is copied again; nothing is
   deleted or overwritten. */
let ITEMS_GONE_ = null;
function itemsDeleted_() {
  if (ITEMS_GONE_) return ITEMS_GONE_;
  ITEMS_GONE_ = {};
  storeImg_(TAB.events_log, ['write']).rows.filter(r => S(r.kind) === 'write' && S(r.what) === 'delete').forEach(r => { const it = S(r.item); ITEMS_GONE_[it.slice(it.indexOf(':') + 1)] = 1; });
  return ITEMS_GONE_;
}
function itemsLost_(kind, t) {
  const sh = tabSheet_(TAB.things);
  if (!sh) return [];
  const have = {}, gone = itemsDeleted_();
  storeImg_(TAB.things, [kind]).rows.forEach(r => { if (S(r.kind) === kind) have[S(r.id)] = 1; });
  return (t || storeImg_(TAB.items, [kind])).rows.filter(r => S(r.kind) === kind && S(r.id) && !have[S(r.id)] && !gone[S(r.id)]);
}
const ITEMS_AGAIN_ = [];
function itemsAgain_(kind, row) {
  const c = itemCells_(storeItemShape_(kind), itemJson_(row.data_1) || {});
  ITEMS_AGAIN_.push(ITEMS_COLS.map(h => (h === 'id' ? S(row.id) : h === 'kind' ? kind : c[h])));
  return '';
}
function itemsAgainFlush_() {
  const rows = ITEMS_AGAIN_.splice(0);
  /* because: should.safe (what is known, kept) */
  if (!rows.length) return 'nothing to copy again';
  /* because: should.safe (a move that could lose data stops) */
  if (ITEMS_COLS.some(c => tabHead_(itemsSheet_()).indexOf(c) < 0)) throw new Error('the things tab lacks a column: nothing copied');
  withWriteLock_(() => itemsAppend_(rows), { block: true, wait: 30000 });
  POST_WROTE = true;
  clearCache();
  return rows.length + ' row(s) copied into things again (lost in the first copy; items kept)';
}
/* ---------- THE INBOX IS THINGS (owner, 4 Dec): an inbox row is a thing of kind `inbox`, its fields the inbox's columns, `to` (docket or booking)
   and `status`: not yet applied until the one run applies it as the owner, then applied; a refused row keeps its reason in `result`. No
   separate tab: the old docket_inbox and booking_inbox were read only until inbox-tabs-5dec copied their waiting rows here; never deleted. because: site.holds+owner */
/* because: site.holds+owner (the words the owner reads on an inbox thing) */
const INBOX_KIND = 'inbox', INBOX_WAITING = 'not yet applied', INBOX_APPLIED = 'applied';
function inboxItems_(to) {
  const sh = tabSheet_(TAB.things);
  if (!sh) return { H: [], rows: [] };
  const img = storeImg_(TAB.things, [INBOX_KIND]), its = [], H = ['result'];
  img.rows.filter(r => S(r.kind) === INBOX_KIND).forEach(r => {
    const d = itemFields_(storeItemShape_(INBOX_KIND), r);
    if (S(d.to) !== to || S(d.status) === INBOX_APPLIED) return;
    Object.keys(d).forEach(k => { const h = k.toLowerCase(); if (H.indexOf(h) < 0) H.push(h); });
    its.push({ r: r, d: d });
  });
  const rows = its.map(x => H.map(h => { const k = Object.keys(x.d).find(f => f.toLowerCase() === h); return k === undefined || h === 'result' ? '' : x.d[k]; }));
  /* A ROW MARKED: done is applied; any other answer is its reason, the row still waiting. */
  const mark = (i, r, v) => { const x = its[i], d = Object.assign({}, x.d, { result: v, status: v === INBOX_DONE ? INBOX_APPLIED : INBOX_WAITING }); storeItemPut_(img, x.r, INBOX_KIND, d); x.d = d; };
  return { H: H, rows: rows, mark: mark };
}
/* THE ONE MAKE-A-THING WRITE (owner, 4 Dec: a lesson is made as any task is, its set and agreement parts of it; no separate booking write):
   a things row by its cells { id, kind, words, goal, set, time, fields }, set in place when that id and kind is held, else added. because: site.holds */
/* THE THINGS ROW OF ONE KIND AND ID in an image, or undefined (the one lookup: storeItemWrite_ and every job that asks what is held). */
function thingHeld_(img, c) { return img.rows.find(r => S(r.kind) === S(c.kind) && S(r.id) === S(c.id)); }
function storeItemWrite_(img, c) {
  const have = thingHeld_(img, c);
  const cells = { words: c.words, goal: c.goal, set: c.set, time: c.time, fields: c.fields };
  if (have) { setCells(img, have, cells); return; }
  const H = img.headers;
  tabAppend_(img.sheet, [H.map(h => (h === 'id' ? c.id : h === 'kind' ? c.kind : cells[h] === undefined ? '' : cells[h]))], true);
  POST_WROTE = true;
  clearCache();
}
/* A STANDARD BOOKING READ AS THE MACHINE KNOWS ONE (owner, 11 Dec: one task standard; the store layer's row<->item mapping, read by booking.gs bookingTabs_): its price, length, people, place, listed moments and
   costs given the machine's own names on a copy (the row itself untouched), an old name already held kept; nothing worked out is stored. */
function bookingOldPure_(r, nameOf) {
  const o = Object.assign({}, r), has = k => o[k] != null && o[k] !== '', name = v => (nameOf ? nameOf(v) : v);
  if (!has('price_total') && has('price')) o.price_total = o.price;
  if (!has('hours_per_session') && has('length') && isFinite(+o.length)) o.hours_per_session = +o.length / 60;
  if (!has('max_students') && has('people_max')) o.max_students = o.people_max;
  if (!has('open_to_others') && o.open != null && o.open !== '') o.open_to_others = o.open;
  if (o.costs && typeof o.costs === 'object') Object.keys(o.costs).forEach(k => { if (!has(k)) o[k] = o.costs[k]; });
  if (!has('venue') && has('place')) o.venue = name(o.place);
  if (!has('for_children') && Array.isArray(o.people) && o.people.length) o.for_children = o.people.map(name).join(', ');
  const ds = whenRead_(o).dates.map(String).filter(d => /^\d{4}-\d\d-\d\d/.test(d));
  if (!has('session_dates') && ds.length) {
    o.session_dates = ds.map(d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(2, 4)).join(', ');
    const hm = (/T(\d\d:\d\d)/.exec(ds[0]) || [])[1]; if (!has('start_time') && hm) o.start_time = hm + ':00';
    if (!has('weekday')) { const on = {}; ds.forEach(d => { on[(new Date(d.slice(0, 10) + 'T12:00:00Z').getUTCDay() + 6) % 7] = 1; });
      o.weekday = SHARED_SETTINGS.days.map(([, n], i) => (on[i] ? n : '')).filter(Boolean).join(', '); }
  }
  return o;
}
