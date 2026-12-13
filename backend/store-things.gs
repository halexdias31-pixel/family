/* ONE KIND OF STORED ROW (owner, 4 Dec): the things tab, one row per thing: id, kind, words, goal, set, time, and its other typed fields
   as JSON.
   Its parts are the kind's thing shape (tools/lib/thing.js, ITEM_STORE_KINDS.kinds[k].thing); each value is held once: in its part's
   column (as JSON, so it reads back exactly) or in `fields`, never both. because: site.holds */
/* because: site.holds (each thing has words, the goal it is for, its set and a time) */
const ITEMS_COLS = ['id', 'kind', 'words', 'goal', 'set', 'time', 'fields'];
/* THE LEDGER TABS' HEADERS, said once: the things tab (above), the old items tab (a row's JSON in data_1) and the one log (core.gs recordEvent_). */
const TAB_HEADS = { things: ITEMS_COLS, items: ['id', 'kind', 'data_1'], events_log: ['at', 'who', 'kind', 'what', 'item', 'data'], backup: ['tab', 'id', 'field', 'was'] };
const storeItemShape_ = k => itemShapeOf_((ITEM_STORE_KINDS.kinds[k] || {}).thing);
/* THE ONE WRITE of a things row: its id, and its fields split into the cells. */
function storeItemPut_(img, item, kind, d) { setCells(img, item, itemCells_(storeItemShape_(kind), d)); }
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
