/* THE DOCKET AS ROWS (owner, 5 Dec; refactor S3: one kind of task, one path for data). Each person's Docket task is a task row in tasks
   (kind `task`, id `docket-…`, `list` "Docket", their `person_id`, its place in an explicit `order`); the rest of the cell (`v`, `plans`,
   `slots`, the lists' own details) is one header row of kind `docket` per person (id: their person_id). Once the job docket-rows-5dec has
   copied every cell and proven the rows rebuild it (MIGRATED_docket-rows-5dec), the cell is read from the rows (core.gs read) and a `todo`
   written turns into rows added, changed and removed (core.gs setCell/setCells). Until then, and if its proof fails, the cell is the store.
   The cell itself is never deleted. Find › Tasks never shows these rows (core.gs storeRead_). because: site.holds+should.once */
/* because: site.holds (the docket's words, said once) */
const DOCKET_JOB = 'docket-rows-5dec', DOCKET_KIND = 'docket', DOCKET_LIST = 'Docket', DOCKET_ROW_ = 'docket-';
/* A TASK ROW'S OWN DETAILS; a task's detail of the same name (or one starting with ~) is kept as ~name. */
const STORE_DOCKET_ = { own: ['list', 'person_id', 'order', 'keys', 'text_id'] };
const DOCKET_OWN_ = STORE_DOCKET_.own;
/* A PRAYER SAID ONCE (refactor round 1, 5 Dec): a task whose title is a chapter of a work in data/texts, whole (its first line the chapter's
   name, the rest its text exactly), is stored as that name and the chapter's id (`text_id`, `prayers/<chapter>`); read, its title is the
   name and the work's text again, so the Docket reads the same. A title that differs in any letter stays as it is. The texts:
   backend/docket-gen-texts.gs (tools/docket-texts.js, from tools/lib/texts.js). because: should.once+site.holds */
const DOCKET_TEXT_JOB = 'docket-texts-5dec';
const docketTexts_ = () => (typeof DOCKET_TEXTS === 'object' && DOCKET_TEXTS) || {};
function docketTextOf_(title) {
  const t = typeof title === 'string' ? title : '', i = t.indexOf('\n'), T = docketTexts_();
  if (i < 0) return '';
  const head = t.slice(0, i), rest = t.slice(i + 1);
  return Object.keys(T).find(k => T[k].say === head && T[k].text === rest) || '';
}
/* the chapter whose name is the title's first line (trimmed, any case), whatever follows it. */
function docketTextNamed_(title) {
  const head = (typeof title === 'string' ? title : '').split('\n')[0].trim().toLowerCase(), T = docketTexts_();
  return head ? Object.keys(T).filter(k => T[k].say.trim().toLowerCase() === head) : [];
}
/* A TITLE'S FIRST LINE (its name), and the same as a key: spaces made one, any case (7 Dec: seven jobs each wrote these). because: should.once */
const titleHead_ = t => String(t == null ? '' : t).replace(/^\s+/, '').split(/\r?\n/)[0].trim();
const titleKey_ = t => titleHead_(t).replace(/\s+/g, ' ').toLowerCase();
/* A TASK'S OWN ID: the slug of its name, made unique among `used` (which it joins). The one rule docket-ids-7dec and every save use. */
function docketIdFor_(x, used) { const b = tickSlug_(titleHead_(x && x.title)) || 'item'; let id = b, k = 2; while (used[id]) id = b + '-' + k++; used[id] = 1; return id; }
const docketEsc_ = k => (DOCKET_OWN_.indexOf(k) !== -1 || k.charAt(0) === '~' ? '~' + k : k);
const docketUnesc_ = k => (k.charAt(0) === '~' ? k.slice(1) : k);
const docketIsRow_ = r => S(r && r.kind) === TASK_KIND_DETAILS.was[DOCKET_KIND] && S(r && r.id).indexOf(DOCKET_ROW_) === 0;
/* ONE STORE (owner, 9 Dec: the docket kind folds into ordinary tasks): the rows are the Docket, always; the old cell is read only by a move
   job (DOCKET_RAW_), and docket-cells-gone-9dec empties it once every person's rows are proven to read the same. */
let DOCKET_ON_ = null, DOCKET_RAW_ = false;
function docketRowsOn_() { return !DOCKET_RAW_; }
/* ONE TASK AS A TASK ROW'S DETAILS, and back. `keys` only when the store would hand the details back in another order. */
function docketDetailsOf_(pid, it, n) {
  const d = {};
  if (!it || typeof it !== 'object' || Array.isArray(it)) d['~raw'] = it === undefined ? null : it;
  else Object.keys(it).forEach(k => { d[docketEsc_(k)] = it[k]; });
  const tid = d['~raw'] === undefined ? docketTextOf_(d.title) : '';
  if (tid) { d.title = docketTexts_()[tid].say; d.text_id = tid; }
  /* NO `order`, NO `keys` (refactor 3f, 7 Dec): a row's place among its person's rows is its place in the tab (docketWrite_ writes them in
     order), and a task's details read back in the shape's order (the cell's text may differ in key order only; taskBase_ is order-blind). */
  d.list = DOCKET_LIST; d.person_id = [pid]; /* a task's people, a list (person-list-13dec) */
  return d;
}
function docketTaskOf_(d) {
  if (Object.prototype.hasOwnProperty.call(d, '~raw')) return d['~raw'];
  const ks = Object.keys(d).filter(k => DOCKET_OWN_.indexOf(k) === -1).map(docketUnesc_), it = {};
  ks.forEach(k => { const s = docketEsc_(k); if (Object.prototype.hasOwnProperty.call(d, s)) it[k] = d[s]; });
  const x = d.text_id != null && typeof it.title === 'string' ? docketTexts_()[S(d.text_id)] : null;
  if (x) it.title = it.title + '\n' + x.text;
  return it;
}
/* THE HEADER: the cell with its list's tasks left out (`items: []`: they are the person's rows, every one, so a row is never lost past a count);
   a cell of several lists (an old form) keeps each list's count ({"~n": n}); a cell that is not a Docket is kept as it is (`raw`). */
function docketHeadOf_(pid, value) {
  let o = null; try { o = JSON.parse(S(value)); } catch (e) { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o) || !Array.isArray(o.lists)) return { head: { person_id: pid, raw: value == null ? '' : value }, items: [] };
  const tasks = [], cell = Object.assign({}, o), one = o.lists.filter(L => L && typeof L === 'object' && Array.isArray(L.items)).length === 1;
  cell.lists = o.lists.map(L => {
    if (!L || typeof L !== 'object' || !Array.isArray(L.items)) return L;
    const c = Object.assign({}, L); delete c.items; c.tasks = one ? [] : { '~n': L.items.length }; L.items.forEach(x => tasks.push(x)); return c; /* stored as `tasks` (owner, 20 Dec; docket-cell-tasks-20dec) */
  });
  return { head: { person_id: pid, cell: cell }, items: tasks };
}
/* A PERSON'S ROWS IN THEIR ORDER: as they stand in the tab (no row holds an old `order` any more, ?shapes=old 13 Dec). */
function docketOrdered_(rows) { return rows.sort((a, b) => Number(a.r._row) - Number(b.r._row)); }
/* THE CELL REBUILT from its header and its rows, in the order given: the cell as written, key order aside. */
function docketCellOf_(head, rows) {
  if (Object.prototype.hasOwnProperty.call(head, 'raw')) return head.raw;
  const tasks = rows.map(docketTaskOf_);
  const cell = JSON.parse(JSON.stringify(head.cell || {}));
  /* A HEADER STORED EITHER WAY: `tasks` (since 20 Dec) or `items` (before docket-cell-tasks-20dec), read as the cell's own `items`. */
  (cell.lists || []).forEach(L => { if (L && typeof L === 'object' && L.tasks !== undefined) { if (L.items === undefined) L.items = L.tasks; delete L.tasks; } });
  let at = 0, last = null;
  (cell.lists || []).forEach(L => {
    if (L && Array.isArray(L.items) && !L.items.length && at === 0 && last === null) { L.items = tasks.slice(); at = tasks.length; last = L; return; }
    const n = L && L.items && typeof L.items === 'object' && !Array.isArray(L.items) ? L.items['~n'] : undefined;
    if (typeof n !== 'number') return;
    L.items = tasks.slice(at, at + n); at += n; last = L;
  });
  /* a row past the counts is never lost: it shows at the end of the last list. */
  if (at < tasks.length && last) last.items = last.items.concat(tasks.slice(at));
  return JSON.stringify(cell);
}
/* EVERY PERSON'S HEADER AND ROWS: { pid: { head: {r, d} | null, rows: [{r, d}] } }. */
function docketAll_(img) {
  const T = storeTaskShape_('task'), H = storeTaskShape_(DOCKET_KIND), by = {};
  const of = pid => (by[pid] = by[pid] || { head: null, rows: [] });
  img.rows.forEach(r => {
    if (S(r.kind) === DOCKET_KIND) { of(S(r.id)).head = { r: r, d: taskDetails_(H, r) }; return; }
    if (docketIsRow_(r)) { const d = taskDetails_(T, r); of(S(listOf_(d.person_id)[0])).rows.push({ r: r, d: d }); }
  });
  Object.keys(by).forEach(k => docketOrdered_(by[k].rows));
  return by;
}
const docketImg_ = () => storeImg_(TAB.things, ['task', DOCKET_KIND]);
/* THE ONE READ: each person with a header gets `todo` rebuilt from their rows (core.gs read, the people tab). */
function docketRead_(t) {
  if (!t || t.docketed || !t.rows || !t.rows.length || !tabSheet_(TAB.things)) return t;
  Object.defineProperty(t, 'docketed', { value: true, enumerable: false });
  /* ONLY ON DEMAND (5 Dec): the tasks rows are read, once per request, the first time any person's `todo` is asked for, and each */
  /* person's cell rebuilt once, when theirs is; a page load that never looks at a Docket never reads them. Set, it holds what was set. */
  let by = null;
  const all = () => by || (by = docketAll_(docketImg_()));
  /* EVERY ROW LAZY (sign-in profile, 10 Dec): a store row with no `todo` detail was built at once, so every read of the people, a wrong PIN's
     included, read every Docket row first; each answers the same when asked. */
  t.rows.forEach(r => {
    const make = () => { const b = all()[S(r.person_id)]; return b && b.head ? docketCellOf_(b.head.d, b.rows.map(x => x.d)) : ''; }; /* no rows: no Docket (the old cell is never read but by a move job) */
    let v = r.todo, done = false;
    Object.defineProperty(r, 'todo', { enumerable: true, configurable: true,
      get: () => { if (!done) { done = true; const m = make(); if (m !== undefined) v = m; } return v; },
      set: x => { done = true; v = x; } });
  });
  return t;
}
/* THE ONE WRITE: a person's `todo` as their rows. An unchanged task keeps its row (its order set if it moved); a changed one is set in
   place; the rest added or removed. Two tasks with the same title are two rows, never merged. Returns the cell as now read. */
function docketWrite_(pid, value, also) {
  const img = docketImg_(), b = docketAll_(img)[pid] || { head: null, rows: [] }, w = docketHeadOf_(pid, value);
  if (!b.head && !b.rows.length && S(value) === '') return '';
  const T = storeTaskShape_('task'), want = w.items.map((it, i) => docketDetailsOf_(pid, it, i));
  /* IN PLACE, IN ORDER (refactor 3f): task i is the person's i-th row as it stands in the tab; more tasks are added after, fewer cut from the end. */
  const old = b.rows.slice().sort((p, q) => Number(p.r._row) - Number(q.r._row)).map(x => ({ x: x, used: false })), at = want.map((d, i) => (old[i] ? (old[i].used = true, old[i]) : null));
  const cellsOf = (id, kind, Tk, d) => Object.assign({ id: id, kind: kind }, taskCells_(Tk, d));
  const same = (r, c) => ITEMS_COLS.filter(h => h !== 'id' && h !== 'kind').every(h => S(r[h]) === S(c[h]));
  const adds = [];
  want.forEach((d, i) => {
    if (!at[i]) { adds.push(cellsOf(DOCKET_ROW_ + pid + '-' + newId_(), 'task', T, d)); return; }
    const c = cellsOf(S(at[i].x.r.id), 'task', T, d);
    if (!same(at[i].x.r, c)) setCells(img, at[i].x.r, { words: c.words, goal: c.goal, set: c.set, time: c.time, fields: c.fields });
  });
  const hc = cellsOf(pid, DOCKET_KIND, storeTaskShape_(DOCKET_KIND), w.head);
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
    make: row => { withWriteLock_(() => docketWrite_(S(row.person_id), row.todo), { block: true }); return ''; },
    said: l => l.length + " person(s)' Docket copied into rows (each cell kept)" };
}
/* the same Docket: deep-equal as JSON, else the same text. */
function docketSameCell_(a, b) {
  let x, y; try { x = JSON.parse(S(a)); y = JSON.parse(S(b)); } catch (e) { return S(a) === S(b); }
  return sameDeepPure_(x, y);
}
/* '' when every person's rows rebuild their stored cell and their Docket's tasks read the same from both; else what differs. */
function proofDocketRows_() {
  const people = docketRawPeople_(), by = docketAll_(docketImg_()), bad = [];
  people.forEach(p => {
    const b = by[p.pid];
    if (S(p.todo) === '') { if (b && (b.head || b.rows.length)) bad.push(p.pid + ' has rows but an empty cell'); return; }
    if (!b || !b.head) { bad.push(p.pid + ' has no rows'); return; }
    const back = docketCellOf_(b.head.d, b.rows.map(x => x.d));
    if (!docketSameCell_(back, p.todo)) bad.push(p.pid + "'s rows do not rebuild the cell");
    else if (!sameDeepPure_(docketTasksOf_({ todo: back }), docketTasksOf_({ todo: p.todo }))) bad.push(p.pid + "'s Docket reads differently");
  });
  Object.keys(by).forEach(pid => { if (!people.some(p => p.pid === pid)) bad.push('rows for ' + pid + ', who is not a person'); });
  return bad.join('; ');
}
/* ---------- THE OLD CELLS GO (owner, 9 Dec: the docket folds into ordinary tasks, one store): once every person's rows read the same Docket
   as their cell (as JSON and as tasks), each non-empty todo cell is emptied, the whole row backed up first. A person whose rows read
   otherwise stops the job and nothing changes; a re-run with every cell empty is "nothing to do". because: should.once+should.safe */
const DOCKET_GONE_JOB = 'docket-cells-gone-9dec';
function docketSameAsCell_(b, todo) {
  if (!b || !b.head) return false;
  const back = docketCellOf_(b.head.d, b.rows.map(x => x.d));
  return docketSameCell_(back, todo) && sameDeepPure_(docketTasksOf_({ todo: back }), docketTasksOf_({ todo: todo }));
}
function docketCellsGoneJob_() {
  return { tab: TAB.people, read: () => { DOCKET_RAW_ = true; clearCache(); const t = read(TAB.people); DOCKET_RAW_ = false; return t; },
    from: t => {
      const rows = t.rows.filter(r => S(r.person_id) && S(r.todo) !== '');
      if (!rows.length) return [];
      const by = docketAll_(docketImg_());
      rows.forEach(r => { if (!docketSameAsCell_(by[S(r.person_id)], r.todo)) throw new Error(S(r.person_id) + "'s rows do not read the same Docket as the cell: nothing emptied"); });
      return rows;
    },
    make: row => { const was = DOCKET_RAW_; DOCKET_RAW_ = true; clearCache();
      try { const t = read(TAB.people), r = t.rows.find(x => S(x.person_id) === S(row.person_id)); if (!r) return 'no row'; setCell(t, r, 'todo', ''); return ''; }
      finally { DOCKET_RAW_ = was; clearCache(); } },
    said: l => l.length + " person(s)' old Docket cell emptied (the rows are the Docket; each backed up)" };
}
/* '' when every todo cell is empty and every person with rows has their header; else what is left. */
function proofDocketCellsGone_() {
  const left = docketRawPeople_().filter(p => S(p.todo) !== '').map(p => p.pid + ' still has a cell');
  const by = docketAll_(docketImg_()); Object.keys(by).forEach(pid => { if (by[pid].rows.length && !by[pid].head) left.push(pid + ' has rows but no header'); });
  return left.join('; ');
}
/* the tasks rows a people table holds, so a cut keeps their row numbers true. */
const docketHeld_ = t => (t && t.moved && t.moved.items && t.moved.items.rows) || [];

/* ---------- PRAYERS INTO THE WORK (one MIGRATIONS job, backup first): each Docket row whose title is a prayer of data/texts/prayers, matched
   on its first line, keeps the name as its title and points at the chapter (`text_id`); its text must be the work's exactly, else the job
   stops and nothing changes. A re-run with every prayer pointed at is "nothing to do". because: should.once+should.safe */
function docketTextsJob_() {
  const T = () => storeTaskShape_('task');
  const named = r => { const d = taskDetails_(T(), r); return d.text_id != null ? [] : docketTextNamed_(d.title); };
  return { tab: TAB.things, kinds: ['task'],
    from: t => t.rows.filter(r => docketIsRow_(r) && named(r).length).map(r => {
      const d = taskDetails_(T(), r), ids = named(r), id = docketTextOf_(d.title);
      if (ids.length !== 1 || !id) throw new Error('the Docket row ' + S(r.id) + ' is named as a prayer but its text is not the work\'s - nothing changed');
      return r;
    }),
    to: r => {
      const d = taskDetails_(T(), r), id = docketTextOf_(d.title), was = docketTaskOf_(d);
      const n = Object.assign({}, d, { title: docketTexts_()[id].say, text_id: id }), c = taskCells_(T(), n);
      if (!sameDeepPure_(docketTaskOf_(taskDetails_(T(), c)), was)) throw new Error('the Docket row ' + S(r.id) + ' would read differently - nothing changed');
      return { words: c.words, fields: c.fields };
    },
    said: l => l.length + ' prayer(s) in the Docket now point at the work Prayers' };
}
/* '' when no Docket row holds a prayer's text in its title and every row's `text_id` is a chapter of the work. */
function proofDocketTexts_() {
  const T = storeTaskShape_('task'), bad = [];
  docketImg_().rows.filter(docketIsRow_).forEach(r => {
    const d = taskDetails_(T, r);
    if (d.text_id != null) { if (!docketTexts_()[S(d.text_id)]) bad.push(S(r.id) + ' points at no chapter (' + S(d.text_id) + ')'); }
    else if (docketTextNamed_(d.title).length) bad.push(S(r.id) + ' still holds its prayer text');
  });
  return bad.join('; ');
}
