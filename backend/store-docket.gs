/* THE DOCKET AS ROWS (owner, 5 Dec; refactor S3: one kind of thing, one path for data). Each person's Docket item is a task row in things
   (kind `task`, id `docket-…`, `list` "Docket", their `person_id`, its place in an explicit `order`); the rest of the cell (`v`, `plans`,
   `slots`, the lists' own fields) is one header row of kind `docket` per person (id: their person_id). Once the job docket-rows-5dec has
   copied every cell and proven the rows rebuild it (MIGRATED_docket-rows-5dec), the cell is read from the rows (core.gs read) and a `todo`
   written turns into rows added, changed and removed (core.gs setCell/setCells). Until then, and if its proof fails, the cell is the store.
   The cell itself is never deleted. Find › Tasks never shows these rows (core.gs storeRead_). because: site.holds+should.once */
/* because: site.holds (the docket's words, said once) */
const DOCKET_JOB = 'docket-rows-5dec', DOCKET_KIND = 'docket', DOCKET_LIST = 'Docket', DOCKET_ROW_ = 'docket-';
/* A TASK ROW'S OWN FIELDS; an item's field of the same name (or one starting with ~) is kept as ~name. */
const DOCKET_OWN_ = ['list', 'person_id', 'order', 'keys'];
const docketEsc_ = k => (DOCKET_OWN_.indexOf(k) !== -1 || k.charAt(0) === '~' ? '~' + k : k);
const docketUnesc_ = k => (k.charAt(0) === '~' ? k.slice(1) : k);
const docketIsRow_ = r => S(r && r.kind) === 'task' && S(r && r.id).indexOf(DOCKET_ROW_) === 0;
let DOCKET_ON_ = null, DOCKET_RAW_ = false;
function docketRowsOn_() {
  if (DOCKET_RAW_) return false;
  if (DOCKET_ON_ === null) { try { DOCKET_ON_ = !!PropertiesService.getScriptProperties().getProperty('MIGRATED_' + DOCKET_JOB); } catch (e) { DOCKET_ON_ = false; } }
  return DOCKET_ON_;
}
/* ONE ITEM AS A TASK ROW'S FIELDS, and back. `keys` only when the store would hand the fields back in another order. */
function docketFieldsOf_(pid, it, n) {
  const d = {};
  if (!it || typeof it !== 'object' || Array.isArray(it)) d['~raw'] = it === undefined ? null : it;
  else Object.keys(it).forEach(k => { d[docketEsc_(k)] = it[k]; });
  d.list = DOCKET_LIST; d.person_id = pid; d.order = n;
  if (!Object.prototype.hasOwnProperty.call(d, '~raw')) {
    const T = thingShape_('task'), back = docketItemOf_(thingFields_(T, thingCells_(T, d)));
    if (Object.keys(back).join('\u0001') !== Object.keys(it).join('\u0001')) d.keys = Object.keys(it);
  }
  return d;
}
function docketItemOf_(d) {
  if (Object.prototype.hasOwnProperty.call(d, '~raw')) return d['~raw'];
  const ks = Array.isArray(d.keys) ? d.keys : Object.keys(d).filter(k => DOCKET_OWN_.indexOf(k) === -1).map(docketUnesc_), it = {};
  ks.forEach(k => { const s = docketEsc_(k); if (Object.prototype.hasOwnProperty.call(d, s)) it[k] = d[s]; });
  return it;
}
/* THE HEADER: the cell with each list's items as their count ({"~n": n}); a cell that is not a Docket is kept as it is (`raw`). */
function docketHeadOf_(pid, value) {
  let o = null; try { o = JSON.parse(S(value)); } catch (e) { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o) || !Array.isArray(o.lists)) return { head: { person_id: pid, raw: value == null ? '' : value }, items: [] };
  const items = [], cell = Object.assign({}, o);
  cell.lists = o.lists.map(L => {
    if (!L || typeof L !== 'object' || !Array.isArray(L.items)) return L;
    const c = Object.assign({}, L); c.items = { '~n': L.items.length }; L.items.forEach(x => items.push(x)); return c;
  });
  return { head: { person_id: pid, cell: cell }, items: items };
}
/* THE CELL REBUILT from its header and its rows (in `order`): the same string the cell held when it was written. */
function docketCellOf_(head, rows) {
  if (Object.prototype.hasOwnProperty.call(head, 'raw')) return head.raw;
  const items = rows.slice().sort((a, b) => Number(a.order) - Number(b.order)).map(docketItemOf_);
  const cell = JSON.parse(JSON.stringify(head.cell || {}));
  let at = 0, last = null;
  (cell.lists || []).forEach(L => {
    const n = L && L.items && typeof L.items === 'object' && !Array.isArray(L.items) ? L.items['~n'] : undefined;
    if (typeof n !== 'number') return;
    L.items = items.slice(at, at + n); at += n; last = L;
  });
  /* a row past the counts is never lost: it shows at the end of the last list. */
  if (at < items.length && last) last.items = last.items.concat(items.slice(at));
  return JSON.stringify(cell);
}
/* EVERY PERSON'S HEADER AND ROWS: { pid: { head: {r, d} | null, rows: [{r, d}] } }. */
function docketAll_(img) {
  const T = thingShape_('task'), H = thingShape_(DOCKET_KIND), by = {};
  const of = pid => (by[pid] = by[pid] || { head: null, rows: [] });
  img.rows.forEach(r => {
    if (S(r.kind) === DOCKET_KIND) { of(S(r.id)).head = { r: r, d: thingFields_(H, r) }; return; }
    if (docketIsRow_(r)) { const d = thingFields_(T, r); of(S(d.person_id)).rows.push({ r: r, d: d }); }
  });
  Object.keys(by).forEach(k => by[k].rows.sort((a, b) => Number(a.d.order) - Number(b.d.order)));
  return by;
}
const docketImg_ = () => storeImg_(TAB.things, ['task', DOCKET_KIND]);
/* THE ONE READ: each person with a header gets `todo` rebuilt from their rows (core.gs read, the people tab). */
function docketRead_(t) {
  if (!t || t.docketed || !t.rows || !t.rows.length || !tabSheet_(TAB.things)) return t;
  Object.defineProperty(t, 'docketed', { value: true, enumerable: false });
  /* ONLY ON DEMAND (5 Dec): the things rows are read, once per request, the first time any person's `todo` is asked for, and each */
  /* person's cell rebuilt once, when theirs is; a page load that never looks at a Docket never reads them. Set, it holds what was set. */
  let by = null;
  const all = () => by || (by = docketAll_(docketImg_()));
  const lazy = t.rows.length && t.rows.every(r => Object.prototype.hasOwnProperty.call(r, 'todo'));
  t.rows.forEach(r => {
    const make = () => { const b = all()[S(r.person_id)]; return b && b.head ? docketCellOf_(b.head.d, b.rows.map(x => x.d)) : undefined; };
    if (!lazy) { const v = make(); if (v !== undefined) r.todo = v; return; }
    let v = r.todo, done = false;
    Object.defineProperty(r, 'todo', { enumerable: true, configurable: true,
      get: () => { if (!done) { done = true; const m = make(); if (m !== undefined) v = m; } return v; },
      set: x => { done = true; v = x; } });
  });
  return t;
}
/* THE ONE WRITE: a person's `todo` as their rows. An unchanged item keeps its row (its order set if it moved); a changed one is set in
   place; the rest added or removed. Two items with the same title are two rows, never merged. Returns the cell as now read. */
function docketWrite_(pid, value, also) {
  const img = docketImg_(), b = docketAll_(img)[pid] || { head: null, rows: [] }, w = docketHeadOf_(pid, value);
  if (!b.head && !b.rows.length && S(value) === '') return '';
  const T = thingShape_('task'), want = w.items.map((it, i) => docketFieldsOf_(pid, it, i));
  const old = b.rows.map(x => ({ x: x, key: JSON.stringify(docketItemOf_(x.d)), used: false })), at = want.map(() => null);
  want.forEach((d, i) => { const k = JSON.stringify(docketItemOf_(d)), o = old.find(y => !y.used && y.key === k); if (o) { o.used = true; at[i] = o; } });
  want.forEach((d, i) => { if (at[i]) return; const o = old.find(y => !y.used); if (o) { o.used = true; at[i] = o; } });
  const cellsOf = (id, kind, Tk, d) => Object.assign({ id: id, kind: kind }, thingCells_(Tk, d));
  const same = (r, c) => ['words', 'goal', 'set', 'time', 'fields'].every(h => S(r[h]) === S(c[h]));
  const adds = [];
  want.forEach((d, i) => {
    if (!at[i]) { adds.push(cellsOf(DOCKET_ROW_ + pid + '-' + Utilities.getUuid().replace(/-/g, '').slice(0, 12), 'task', T, d)); return; }
    const c = cellsOf(S(at[i].x.r.id), 'task', T, d);
    if (!same(at[i].x.r, c)) setCells(img, at[i].x.r, { words: c.words, goal: c.goal, set: c.set, time: c.time, fields: c.fields });
  });
  const hc = cellsOf(pid, DOCKET_KIND, thingShape_(DOCKET_KIND), w.head);
  if (b.head) { if (!same(b.head.r, hc)) setCells(img, b.head.r, { words: hc.words, goal: hc.goal, set: hc.set, time: hc.time, fields: hc.fields }); }
  else adds.unshift(hc);
  if (adds.length) { const H = tabHead_(img.sheet); tabAppend_(img.sheet, adds.map(c => H.map(h => (c[h] === undefined ? '' : c[h]))), true); }
  const gone = old.filter(o => !o.used).map(o => o.x.r);
  gone.forEach(r => recordWrite_({ tab: TAB.things, headers: img.headers }, r, 'delete', []));
  if (gone.length) {
    const cut = gone.map(r => r._row);
    tabCut_(img.sheet, cut);
    /* THE ROWS STILL HELD (this image's, and the caller's people rows') keep true row numbers, as delRow does. */
    const held = img.rows.concat((also || []).filter(r => r && img.rows.indexOf(r) < 0));
    held.forEach(r => { if (gone.indexOf(r) < 0) r._row -= cut.filter(n => n < r._row).length; });
  }
  POST_WROTE = true;
  clearCache();
  return docketCellOf_(w.head, want);
}

/* ---------- THE MOVE (one MIGRATIONS job, backup first): every person's non-empty todo cell copied into rows; its proof below. */
/* every person row with the cell as stored, whatever the switch says. */
function docketRawPeople_() {
  const was = DOCKET_RAW_;
  DOCKET_RAW_ = true; clearCache();
  try { return read(TAB.people).rows.map(r => ({ pid: S(r.person_id), todo: r.todo, row: r })); }
  finally { DOCKET_RAW_ = was; clearCache(); }
}
function docketRowsJob_() {
  return { tab: TAB.people, read: () => { DOCKET_RAW_ = true; clearCache(); const t = read(TAB.people); DOCKET_RAW_ = false; return t; },
    from: t => {
      const by = tabSheet_(TAB.things) ? docketAll_(docketImg_()) : {};
      return t.rows.filter(r => S(r.person_id) && S(r.todo) !== '').filter(r => {
        const b = by[S(r.person_id)];
        if (!b || !b.head) { if (b && b.rows.length) throw new Error('rows but no header for ' + S(r.person_id) + ': nothing copied'); return true; }
        /* because: should.safe (a move that could lose data stops) */
        if (!docketSameCell_(docketCellOf_(b.head.d, b.rows.map(x => x.d)), r.todo)) throw new Error('things holds a different Docket for ' + S(r.person_id) + ': nothing copied');
        return false;
      });
    },
    make: row => { withWriteLock_(() => docketWrite_(S(row.person_id), row.todo), { block: true, wait: 30000 }); return ''; },
    said: l => l.length + " person(s)' Docket copied into rows (each cell kept)" };
}
/* the same Docket: deep-equal as JSON, else the same text. */
function docketSameCell_(a, b) {
  let x, y; try { x = JSON.parse(S(a)); y = JSON.parse(S(b)); } catch (e) { return S(a) === S(b); }
  return sameDeepPure_(x, y);
}
/* '' when every person's rows rebuild their stored cell and their Docket's items read the same from both; else what differs. */
function proofDocketRows_() {
  const people = docketRawPeople_(), by = docketAll_(docketImg_()), bad = [];
  people.forEach(p => {
    const b = by[p.pid];
    if (S(p.todo) === '') { if (b && (b.head || b.rows.length)) bad.push(p.pid + ' has rows but an empty cell'); return; }
    if (!b || !b.head) { bad.push(p.pid + ' has no rows'); return; }
    const back = docketCellOf_(b.head.d, b.rows.map(x => x.d));
    if (!docketSameCell_(back, p.todo)) bad.push(p.pid + "'s rows do not rebuild the cell");
    else if (!sameDeepPure_(docketItemsOf_({ todo: back }), docketItemsOf_({ todo: p.todo }))) bad.push(p.pid + "'s Docket reads differently");
  });
  Object.keys(by).forEach(pid => { if (!people.some(p => p.pid === pid)) bad.push('rows for ' + pid + ', who is not a person'); });
  return bad.join('; ');
}
/* the things rows a people table holds, so a cut keeps their row numbers true. */
const docketHeld_ = t => (t && t.moved && t.moved.items && t.moved.items.rows) || [];
