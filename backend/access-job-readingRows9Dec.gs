/* READING PLANS ARE ROWS (owner, 9 Dec: his special lists become ordinary tasks with details): each person's `plans` written as ordinary
   rows of kind `reading`, one per passage (details `plan`, `n` from 1, `chapters` as `file:c,file:c`, its name the passage, "Genesis 3"),
   and each task carrying `tracks` made an ordinary task whose `select` picks its plan's next row by ticks alone
   (`reading?plan=<id>&by=n&from=<read>&ticked`, plus `&once` when the plan has no `loop`; js/shared-time.js tickSelect_, tickReading_).
   A task with the tracks of several plans is one task per plan, `<base>-<plan>`, named for the plan: the very ids and names the site gave
   its cards before (so every tick keeps its key, and every place its chapter); a task of one plan keeps its own id and title. A nested
   step carrying tracks is made its own task first, as the site read it (tickFlat_). A track naming no plan of the person's showed nothing
   and is dropped. Then `tracks` and `plans` are gone. Backup first
   (migrate_); the rows are written before any cell changes; two plans of one id that differ stop the job with nothing changed; a re-run is
   "nothing to do". readingRowsPure_ and readingRowsProofPure_ are pure (tools/checks/reading-rows.js, tools/checks/rotation-walk.js).
   because: should.once+should.safe */
const READING_KIND_ = 'reading';
/* a plan's chapters in order ([file, chapter]) and its passages: one chapter each, or with `cuts` (where each starts) the chapters between. */
function readingPassages_(p) {
  const C = [].concat(...(Array.isArray(p && p.parts) ? p.parts : []).map(q => { const o = []; for (let c = +q[1]; c <= +q[2]; c++) o.push([String(q[0]), c]); return o; }));
  const cut = Array.isArray(p && p.cuts) && p.cuts.length ? p.cuts.map(Number) : null;
  return (cut || C).map((_, k) => (cut ? C.slice(cut[k], k + 1 < cut.length ? cut[k + 1] : C.length) : [C[k]])).filter(a => a.length);
}
/* a passage said as a person says it: its book from its file ("bible/web/01-genesis" is Genesis), its chapters ("Genesis 3", "Job 2-3"). */
const readingBook_ = f => String(f).split('/').pop().replace(/^\d+-/, '').split('-').filter(Boolean).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
function readingName_(at) {
  const g = []; at.forEach(([f, c]) => { const l = g[g.length - 1]; if (l && l.f === f && c === l.b + 1) l.b = c; else g.push({ f, a: c, b: c }); });
  return g.map(x => readingBook_(x.f) + ' ' + x.a + (x.b > x.a ? '-' + x.b : '')).join(', ');
}
const readingRowId_ = (plan, n) => READING_KIND_ + '-' + tickSlug_(plan) + '-' + n;
function readingSelect_(id, p) { return READING_KIND_ + '?plan=' + encodeURIComponent(id) + '&by=n&from=' + Math.max(0, Math.floor(+(p && p.read)) || 0) + '&ticked' + (p && p.loop ? '' : '&once'); }
/* one task with tracks as tasks with a selection (a copy): one plan, itself; several, one per plan. */
function readingTask_(x, plans) {
  const T = (Array.isArray(x.tracks) ? x.tracks : []).map(String), plan = t => (/=(.+)$/.exec(t) || [])[1] || '', ids = [...new Set(T.map(plan).filter(id => plans.some(p => S(p.id) === id)))];
  const y = Object.assign({}, x); delete y.tracks;
  if (ids.length < 2) return [ids.length ? Object.assign(y, { select: readingSelect_(ids[0], plans.find(p => S(p.id) === ids[0])) }) : y];
  const base = x.id != null ? String(x.id) : tickSlug_(String(x.title || '').split('\n')[0]);
  return ids.map(id => { const p = plans.find(q => S(q.id) === id); return Object.assign({}, y, { id: base + '-' + id, title: p && p.name ? String(p.name) : id, select: readingSelect_(id, p) }); });
}
/* PURE: a person's Docket cell (never changed) as { cell, rows }: the cell with no `plans` and no `tracks`, and each plan's rows
   ({ id, name, plan, n, chapters }); null when it holds neither. */
function readingRowsPure_(got) {
  if (!got || typeof got !== 'object' || !Array.isArray(got.lists)) return null;
  const g = JSON.parse(JSON.stringify(got)), plans = (Array.isArray(g.plans) ? g.plans : []).filter(p => p && S(p.id));
  const has = x => x && typeof x === 'object' && 'tracks' in x;
  if (!('plans' in g) && !g.lists.some(L => L && Array.isArray(L.items) && L.items.some(has))) return null;
  g.lists.forEach(L => { if (!L || !Array.isArray(L.items)) return;
    L.items = [].concat(...L.items.map(x => { if (!has(x)) return [x];
      if (!Array.isArray(x.steps)) return readingTask_(x, plans);
      const T = (Array.isArray(x.tracks) ? x.tracks : []).map(String), n = t => +((/^(\d+)@/.exec(t) || [])[1] || 0), y = Object.assign({}, x); delete y.tracks;
      return [].concat(...tickFlat_([y]).map((s, i) => { const tr = T.filter(t => n(t) === i + 1); return tr.length ? readingTask_(Object.assign({}, s, { tracks: tr }), plans) : [s]; })); })); });
  delete g.plans;
  const rows = [].concat(...plans.map(p => readingPassages_(p).map((at, k) => ({ id: readingRowId_(S(p.id), k + 1), name: readingName_(at), plan: S(p.id), n: String(k + 1), chapters: at.map(c => c[0] + ':' + c[1]).join(',') }))));
  return { cell: g, rows };
}
const readingRowFields_ = r => ({ name: r.name, plan: r.plan, n: r.n, chapters: r.chapters });
/* every row the people's plans need, each once; throws when two plans of one id differ (nothing changed). */
function readingRowsAll_(people) {
  const seen = {};
  people.forEach(r => { const o = readingRowsPure_(fieldsAllCell_(r)); (o ? o.rows : []).forEach(x => {
    if (seen[x.id] && JSON.stringify(seen[x.id]) !== JSON.stringify(x)) throw new Error('two reading plans named ' + x.plan + ' differ - nothing changed');
    seen[x.id] = x; }); });
  return Object.keys(seen).map(k => seen[k]);
}
/* the rows not yet held; one that is held but differs stops the job (nothing changed). */
function readingRowsMissing_(people) {
  const img = storeThings_([READING_KIND_]);
  return readingRowsAll_(people).filter(x => { const h = thingHeld_(img, { kind: READING_KIND_, id: x.id }); if (!h) return true;
    if (JSON.stringify(jsonOr_(h.fields, {})) !== JSON.stringify(readingRowFields_(x))) throw new Error('the reading row ' + x.id + ' is held with other details - nothing changed');
    return false; });
}
/* the rows written in one append (a plan of 1,189 chapters is 1,189 rows). */
function readingRowsWrite_(rows) {
  if (!rows.length) return '';
  const img = storeThings_([READING_KIND_]), H = img.headers;
  if (H.indexOf('id') < 0 || H.indexOf('kind') < 0) return 'the things tab has no id or kind column';
  tabAppend_(img.sheet, rows.map(x => { const c = { id: x.id, kind: READING_KIND_, words: x.name, fields: JSON.stringify(readingRowFields_(x)) }; return H.map(h => (c[h] === undefined ? '' : c[h])); }), true);
  POST_WROTE = true; clearCache(); return '';
}
const readingRowsJob_ = () => { let need = null;
  return { parts: [
    { tab: TAB.people, from: t => { need = readingRowsMissing_(t.rows.filter(r => S(r.person_id))); return need.length ? t.rows.filter(r => S(r.person_id) && readingRowsPure_(fieldsAllCell_(r))).slice(0, 1) : []; },
      make: () => { const n = need || []; need = []; return readingRowsWrite_(n); } },
    fieldsAllJob_(g => (readingRowsPure_(g) || {}).cell || null)],
  said: l => l.length + ' change(s): each reading plan written as rows of kind reading, each reading task an ordinary task selecting its plan\'s rows by ticks, `tracks` and `plans` gone' }; };
/* PURE PROOF: '' when no cell holds `plans` or `tracks` and every reading selection names a plan whose rows are held, else why. */
function readingRowsProofPure_(cells, rows) {
  const held = new Set((rows || []).map(r => S(r && r.plan))), out = [];
  (cells || []).forEach(g => { if (!g || !Array.isArray(g.lists)) return;
    if ('plans' in g) out.push('a Docket still holds `plans`');
    cellItems_(g).forEach(x => { if (x && typeof x === 'object' && 'tracks' in x) out.push((x.id || x.title) + ' still holds `tracks`');
      const q = x && tickSelectRead_(x.select); if (q && q.kind === READING_KIND_ && !held.has(S(q.where.plan))) out.push((x.id || x.title) + ' selects plan ' + q.where.plan + ', which has no rows'); }); });
  return out.slice(0, 5).join('; ');
}
function proofReadingRows_() {
  const rows = storeThings_([READING_KIND_]).rows.filter(r => S(r.kind) === READING_KIND_).map(r => jsonOr_(r.fields, {}));
  return readingRowsProofPure_(readKind_('person').rows.filter(r => S(r.person_id)).map(fieldsAllCell_), rows);
}
