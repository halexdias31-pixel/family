/* @family. — js/shared-things.js ONE KIND OF STORED ROW (owner, 4 Dec): how a row's fields become its things cells (id, kind, words, goal, set,
   time, fields) and back, each value held once; code both sides run (backend/files.json takes js/shared*.js). each fact in one place. because: site.holds+should.once */
const thingJson_ = v => { try { return v === '' || v === undefined || v === null ? undefined : JSON.parse(String(v)); } catch (err) { return undefined; } };
/* A KIND'S THING SHAPE (tools/lib/thing.js) as the store splits a row by it. */
const thingShapeOf_ = th => { const T = th || {}; return { words: T.words || '', goal: T.goal || '', set: (T.set || []).filter(f => f.indexOf(':') < 0), time: T.time || '' }; };
/* A ROW'S FIELDS ({h: stored value}, as items' data_1 holds them) AS ITS THINGS CELLS. */
function thingCells_(T, d) {
  const rest = Object.assign({}, d), cut = f => { const v = rest[f]; delete rest[f]; return v; };
  const enc = v => (v === undefined ? '' : JSON.stringify(v));
  const words = T.words && Object.prototype.hasOwnProperty.call(d, T.words) ? enc(cut(T.words)) : '';
  const time = T.time && Object.prototype.hasOwnProperty.call(d, T.time) ? enc(cut(T.time)) : '';
  const has = T.set.some(f => Object.prototype.hasOwnProperty.call(d, f));
  const set = has ? JSON.stringify(T.set.map(f => (Object.prototype.hasOwnProperty.call(rest, f) ? cut(f) : null))) : '';
  return { words: words, goal: T.goal, set: set, time: time, fields: JSON.stringify(rest) };
}
/* A THINGS ROW BACK AS ITS FIELDS: the inverse of thingCells_. */
function thingFields_(T, r) {
  const d = thingJson_(r.fields) || {};
  const w = thingJson_(r.words), t = thingJson_(r.time), s = thingJson_(r.set);
  if (T.words && w !== undefined) d[T.words] = w;
  if (T.time && t !== undefined) d[T.time] = t;
  if (Array.isArray(s)) T.set.forEach((f, i) => { if (s[i] !== null && s[i] !== undefined) d[f] = s[i]; });
  return d;
}
/* because: should.safe (the job's report and refusals in words the keeper reads; a move that could lose data stops) */
const thingKey_ = (id, d) => JSON.stringify([String(id ?? ''), Object.keys(d).sort().map(k => [k, d[k]])]);
/* ONE ROW PER ID (owner, 4 Dec): rows of one kind with the same id are one thing; the first written wins, a later identical copy is passed
   over, and a later copy that differs is a clash (named, never chosen between). An empty id is never merged. `key(r)` is the row's id,
   `same(a, b)` whether two rows hold the same. { rows, clash: [ids] } because: site.holds+should.once (each fact in one place) */
function thingsOnce_(rows, key, same) {
  const first = {}, out = [], clash = [];
  rows.forEach(r => {
    const k = key(r);
    if (!k) { out.push(r); return; }
    if (!first[k]) { first[k] = r; out.push(r); return; }
    if (!same(first[k], r) && clash.indexOf(k) < 0) clash.push(k);
  });
  return { rows: out, clash: clash };
}
/* THE COLUMNS A THING'S TIME MAY BE IN, the first it has (tools/lib/thing.js reads this list: said once). because: site.holds */
const THING_TIME_COLS = ['start', 'date', 'at', 'when', 'time', 'datetime', 'starts', 'due'];
/* TIME IS A FACET, NOT A CALENDAR (owner, 4 Dec): a thing's time as the pills it answers, `today`, `this week` (Monday first, the site's
   days) and its date, so narrowing by time is choosing a pill like any other (facets.json `when`). because: should.now+world:standards */
function thingWhen_(x, now) {
  /* a time is a day written as one (ISO 8601 YYYY-MM-DD, or a Date): a bare number in a time column is a length, not a day. because: world:standards */
  const isDay = v => v instanceof Date || /^\d{4}-\d{2}-\d{2}/.test(String(v));
  /* only a column the thing's kind declares (its sheet's columns): a library row's dates are its paper's, not a time of the thing. because: site.holds */
  const own = (((typeof ITEM_KINDS === 'object' && ITEM_KINDS.kinds[x && x.kind]) || {}).sheet || {}).columns || [];
  const c = THING_TIME_COLS.find(k => own.indexOf(k) !== -1 && isDay(x[k])), d = c ? new Date(x[c]) : null;
  if (!d || isNaN(d)) return {};
  const n = now || new Date(), day = t => new Date(t.getFullYear(), t.getMonth(), t.getDate());
  const DAY = 864e5, WEEK = 7; /* because: world:standards (a day of 86,400,000 ms; a week of seven days) */
  const at = Math.round((day(d) - day(n)) / DAY), monday = (n.getDay() + 6) % WEEK, out = []; /* because: world:standards (getDay 0 is Sunday) */
  if (at === 0) out.push(text_('today'));
  if (at >= -monday && at < WEEK - monday) out.push(text_('this-week'));
  out.push(fmtWhen_(d, { day: 'numeric', month: 'long', year: 'numeric' }).replace(/,/g, ''));
  return { when: out.join(',') };
}
