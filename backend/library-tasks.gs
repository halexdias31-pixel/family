/* @family. — backend/library-tasks.gs THE LIBRARY'S PRIVATE HALF IN THE ONE TASKS STORE (owner, 9 Dec; step 3a: the lib_* tabs move into
   the one tasks store, one learning activity a PR). A library file whose activity says `store: things` (kinds.json `library.activities`,
   LIB_FILES `store`) keeps each task's private details as one tasks row of kind `task`: its id the task's id on the wire (`in:<insert_id>`),
   its details `{ activity, sum, content }` (the content as JSON, its SHA-256 beside it, asked again of what is read). These rows are the
   library's, never a list's: the one read of tasks passes them over (core.gs storeRead_), so no list or payload carries them; they are served
   only by libContent_, a task at a time, as the tab's rows were. because: should.once+should.private */
const LIB_TASK_KIND_ = 'task';
/* A CELL HOLDS 50,000 CHARACTERS: a task whose row would be longer is refused (nothing written), never cut. */
const LIB_TASK_MAX_ = SHARED_SETTINGS.storeLimits.cellSafe;
const libTaskDefs_ = () => Object.keys(LIB_FILES).map(k => LIB_FILES[k]).filter(d => d.store === 'tasks');
const libInTasks_ = def => !!def && def.store === 'tasks';
/* THE LIBRARY'S PARTS OF THE STORE (core.gs storeParts_): each things-kept file's rows are the part `task/<prefix>`, loaded only by these readers. */
const libTaskParts_ = () => libTaskDefs_().map(d => ({ kind: LIB_TASK_KIND_, prefix: d.prefix }));
const libTaskImg_ = def => storeTasks_([storePart_(LIB_TASK_KIND_, def.prefix)]);
/* PURE: one task ({ id, json, sum }) as its store row's cells; its title derived from its content (js/shared-names.js libTitle_). */
function libTaskCellsPure_(def, task) {
  const cell = JSON.stringify({ activity: def.kind, sum: task.sum, content: JSON.parse(task.json) });
  if (cell.length > LIB_TASK_MAX_) throw new Error(def.prefix + ':' + task.id + ' is ' + cell.length + ' characters, more than one cell holds');
  return { id: def.prefix + ':' + task.id, kind: LIB_TASK_KIND_, words: libTitle_(JSON.parse(task.json), def.kind + ' ' + task.id), extras: cell };
}
/* PURE: a tasks row back as { id, json, sum }, or null when it is not this file's or does not read whole. */
function libTaskRowPure_(def, r) {
  if (S(r && r.kind) !== LIB_TASK_KIND_ || S(r.id).indexOf(def.prefix + ':') !== 0) return null;
  let f = null;
  try { f = JSON.parse(S(r.extras)); } catch (err) { return null; }
  if (!f || f.activity !== def.kind || !f.content || typeof f.content !== 'object') return null;
  return { id: S(r.id).slice(def.prefix.length + 1), json: JSON.stringify(f.content), sum: S(f.sum) };
}
/* EVERY TASK OF A FILE IN TASKS, { id: { json, sum, row } } (the image read once a request; clearCache reads it afresh). */
/* `only`, if given, the ids wanted (live 25 Dec: a mark took 15–80 s, every row's JSON parsed to find one): rows of other ids are passed over unread. */
function libTasks_(def, only) {
  if (only && only.length) { try { const some = libTasksSome_(def, only); if (some) return some; } catch (err) { /* the whole read below */ } }
  const img = libTaskImg_(def), out = {}, want = only ? new Set(only.map(i => def.prefix + ':' + i)) : null;
  img.rows.forEach(r => { if (want && !want.has(S(r && r.id))) return; const it = libTaskRowPure_(def, r); if (it && !out[it.id]) out[it.id] = { json: it.json, sum: it.sum, row: r }; });
  return out;
}
/* ONLY THE ROWS ASKED (live 25 Dec: a mark waited 15–80 s while every library row of its file, content and all, was read to find one): the id
   column once, then each wanted row alone; each found row kept by id and library generation (CacheService), checked against its id when read
   again. null where the tab cannot be read so (the whole read then). */
function libTasksSome_(def, ids) {
  const sh = (storeTasks_([]) || {}).sheet; if (!sh) return null; /* the store's own tasks sheet (core.gs storeImg_), no tab named here */
  const lr = sh.getLastRow(), lc = sh.getLastColumn(), H = tabHead_(sh), ic = H.indexOf('id'); if (lr < 2 || ic < 0) return null;
  /* EACH ROW'S PLACE KEPT BY ID ALONE, AND NEIGHBOURS READ AS ONE (live, 31 Dec: an uncached get of 20 questions took 3-14 s, one 55 s: one
     Sheets read a row, and every place forgotten when the library's generation moved): a place is checked against its id when read, so it
     needs no generation; the rows asked are read in runs of neighbours, one read a run. tools/checks/lib-rows-runs.js */
  const cache = rowCache_(), gk = id => 'lrow:' + def.prefix + ':' + id, out = {}, rowOf = {};
  let hit = {}; try { hit = cache.getAll(ids.map(gk)) || {}; } catch (err) { hit = {}; }
  const rows = ns => { const got = {}, u = [...new Set(ns)].filter(n => n >= 2 && n <= lr).sort((a, b) => a - b);
    for (let i = 0; i < u.length;) { let j = i; while (j + 1 < u.length && u[j + 1] === u[j] + 1) j++;
      tabRows_(sh, u[i], u[j] - u[i] + 1, lc, 1).forEach((v, k) => { const r = { _row: u[i] + k }; H.forEach((h, c) => { r[h] = (v || [])[c]; }); got[r._row] = r; }); i = j + 1; }
    return got; };
  let col = null; const scan = () => col || (col = tabRows_(sh, 2, lr - 1, 1, ic + 1).map(r => S(r[0])));
  const first = rows(ids.map(id => Number(hit[gk(id)]) || 0)), at = {};
  ids.forEach(id => { const full = def.prefix + ':' + id, n = Number(hit[gk(id)]) || 0, r = first[n]; if (r && S(r.id) === full) at[id] = r; });
  const lost = ids.filter(id => !at[id]), again = lost.length ? rows(lost.map(id => scan().indexOf(def.prefix + ':' + id) + 2)) : {};
  lost.forEach(id => { const i = scan().indexOf(def.prefix + ':' + id); if (i >= 0 && again[i + 2]) at[id] = again[i + 2]; });
  ids.forEach(id => { const r = at[id], it = r && libTaskRowPure_(def, r); if (!it) return; out[it.id] = { json: it.json, sum: it.sum, row: r }; rowOf[gk(id)] = String(r._row); });
  try { if (Object.keys(rowOf).length) cache.putAll(rowOf, LIB_CACHE_S); } catch (err) { /* speed only */ }
  return out;
}
/* WRITES: each task's row put (its old row replaced in place, else appended), under the caller's lock. '' or why not. */
function libTasksPut_(def, tasks) {
  if (!tasks.length) return '';
  const img = libTaskImg_(def), H = img.headers;
  if (H.indexOf('id') < 0 || H.indexOf('kind') < 0 || H.indexOf('extras') < 0) return 'the tasks tab has no id, kind or extras column';
  const have = libTasks_(def), add = [];
  tasks.forEach(it => {
    const c = libTaskCellsPure_(def, it), h = have[it.id];
    if (h) setCells(img, h.row, { words: c.words, extras: c.extras });
    else add.push(H.map(k => (c[k] === undefined ? '' : c[k])));
  });
  if (add.length) tabAppend_(img.sheet, add, true);
  POST_WROTE = true; clearCache();
  return '';
}
/* AND CUT: the rows of these ids, bottom first. */
function libTasksCut_(def, ids) {
  const have = libTasks_(def), img = libTaskImg_(def);
  const rows = ids.map(id => have[id] && have[id].row._row).filter(Boolean);
  if (rows.length) tabCut_(img.sheet, rows);
  POST_WROTE = true; clearCache();
}
