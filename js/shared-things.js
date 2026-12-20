/* @family. — js/shared-things.js ONE KIND OF STORED ROW (owner, 4 Dec): how a row's details become its tasks cells (id, kind, words, goal, set,
   time, details) and back, each value held once; code both sides run (backend/files.json takes js/shared*.js). each fact in one place. because: site.holds+should.once */
const taskJson_ = v => { try { return v === '' || v === undefined || v === null ? undefined : JSON.parse(String(v)); } catch (err) { return undefined; } };
/* A KIND'S TASK SHAPE (tools/lib/thing.js) as the store splits a row by it. */
const taskShapeOf_ = th => { const T = th || {}; return { words: T.words || '', goal: T.goal || '', set: (T.set || []).filter(f => f.indexOf(':') < 0), time: T.time || '' }; };
/* A DOCKET CELL READ ONE WAY, BOTH SIDES (owner, 20 Dec: the glossary's word): the parsed cell (a string or an object, copied) with each list's
   tasks under `tasks`, a cell kept from before that said `items` read the same; null when it is not JSON. because: should.once */
function cellOf_(v) {
  let o = null; try { o = typeof v === 'string' ? JSON.parse(v || 'null') : (v == null ? null : JSON.parse(JSON.stringify(v))); } catch (err) { o = null; }
  if (o && typeof o === 'object' && Array.isArray(o.lists)) o.lists.forEach(L => { if (L && typeof L === 'object' && L.tasks !== undefined) { if (L.tasks === undefined) L.tasks = L.tasks; delete L.tasks; } });
  return o;
}
/* A ROW'S DETAILS ({h: stored value}, as tasks' data_1 holds them) AS ITS TASKS CELLS. */
function taskCells_(T, d) {
  const rest = Object.assign({}, d), cut = f => { const v = rest[f]; delete rest[f]; return v; };
  const enc = v => (v === undefined ? '' : JSON.stringify(v));
  const words = T.words && Object.prototype.hasOwnProperty.call(d, T.words) ? enc(cut(T.words)) : '';
  const time = T.time && Object.prototype.hasOwnProperty.call(d, T.time) ? enc(cut(T.time)) : '';
  const has = T.set.some(f => Object.prototype.hasOwnProperty.call(d, f));
  const set = has ? JSON.stringify(T.set.map(f => (Object.prototype.hasOwnProperty.call(rest, f) ? cut(f) : null))) : '';
  return { words: words, goal: T.goal, set: set, time: time, extras: JSON.stringify(rest) };
}
/* A TASKS ROW BACK AS ITS DETAILS: the inverse of taskCells_. */
function taskDetails_(T, r) {
  const d = taskJson_(r.extras) || {};
  const w = taskJson_(r.words), t = taskJson_(r.time), s = taskJson_(r.set);
  if (T.words && w !== undefined) d[T.words] = w;
  if (T.time && t !== undefined) d[T.time] = t;
  if (Array.isArray(s)) T.set.forEach((f, i) => { if (s[i] !== null && s[i] !== undefined) d[f] = s[i]; });
  return d;
}
/* because: should.safe (the job's report and refusals in words the owner reads; a move that could lose data stops) */
const taskKey_ = (id, d) => JSON.stringify([String(id ?? ''), Object.keys(d).sort().map(k => [k, d[k]])]);
/* ONE ROW PER ID (owner, 4 Dec): rows of one kind with the same id are one task; the first written wins, a later identical copy is passed
   over, and a later copy that differs is a clash (named, never chosen between). An empty id is never merged. `key(r)` is the row's id,
   `same(a, b)` whether two rows hold the same. { rows, clash: [ids] } because: site.holds+should.once (each fact in one place) */
function tasksOnce_(rows, key, same) {
  const first = {}, out = [], clash = [];
  rows.forEach(r => {
    const k = key(r);
    if (!k) { out.push(r); return; }
    if (!first[k]) { first[k] = r; out.push(r); return; }
    if (!same(first[k], r) && clash.indexOf(k) < 0) clash.push(k);
  });
  return { rows: out, clash: clash };
}
