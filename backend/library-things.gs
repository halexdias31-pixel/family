/* @family. — backend/library-things.gs THE LIBRARY'S PRIVATE HALF IN THE ONE THINGS STORE (owner, 9 Dec; step 3a: the lib_* tabs move into
   the one things store, one learning activity a PR). A library file whose activity says `store: things` (kinds.json `library.activities`,
   LIB_FILES `store`) keeps each item's private details as one things row of kind `task`: its id the item's id on the wire (`in:<insert_id>`),
   its details `{ activity, sum, content }` (the content as JSON, its SHA-256 beside it, asked again of what is read). These rows are the
   library's, never a list's: the one read of tasks passes them over (core.gs storeRead_), so no list or payload carries them; they are served
   only by libContent_, an item at a time, as the tab's rows were. because: should.once+should.private */
const LIB_THING_KIND_ = 'task';
/* A CELL HOLDS 50,000 CHARACTERS: an item whose row would be longer is refused (nothing written), never cut. */
const LIB_THING_MAX_ = 49000;
const libThingDefs_ = () => Object.keys(LIB_FILES).map(k => LIB_FILES[k]).filter(d => d.store === 'things');
const libInThings_ = def => !!def && def.store === 'things';
/* THE LIBRARY'S PARTS OF THE STORE (core.gs storeParts_): each things-kept file's rows are the part `task/<prefix>`, loaded only by these readers. */
const libThingParts_ = () => libThingDefs_().map(d => ({ kind: LIB_THING_KIND_, prefix: d.prefix }));
const libThingImg_ = def => storeThings_([storePart_(LIB_THING_KIND_, def.prefix)]);
/* PURE: one item ({ id, json, sum }) as its store row's cells; its title derived from its content (js/shared-names.js libTitle_). */
function libThingCellsPure_(def, item) {
  const fields = JSON.stringify({ activity: def.kind, sum: item.sum, content: JSON.parse(item.json) });
  if (fields.length > LIB_THING_MAX_) throw new Error(def.prefix + ':' + item.id + ' is ' + fields.length + ' characters, more than one cell holds');
  return { id: def.prefix + ':' + item.id, kind: LIB_THING_KIND_, words: libTitle_(JSON.parse(item.json), def.kind + ' ' + item.id), fields: fields };
}
/* PURE: a things row back as { id, json, sum }, or null when it is not this file's or does not read whole. */
function libThingItemPure_(def, r) {
  if (S(r && r.kind) !== LIB_THING_KIND_ || S(r.id).indexOf(def.prefix + ':') !== 0) return null;
  let f = null;
  try { f = JSON.parse(S(r.fields)); } catch (err) { return null; }
  if (!f || f.activity !== def.kind || !f.content || typeof f.content !== 'object') return null;
  return { id: S(r.id).slice(def.prefix.length + 1), json: JSON.stringify(f.content), sum: S(f.sum) };
}
/* EVERY ITEM OF A FILE IN THINGS, { id: { json, sum, row } } (the image read once a request; clearCache reads it afresh). */
function libThings_(def) {
  const img = libThingImg_(def), out = {};
  img.rows.forEach(r => { const it = libThingItemPure_(def, r); if (it && !out[it.id]) out[it.id] = { json: it.json, sum: it.sum, row: r }; });
  return out;
}
/* WRITES: each item's row put (its old row replaced in place, else appended), under the caller's lock. '' or why not. */
function libThingsPut_(def, items) {
  if (!items.length) return '';
  const img = libThingImg_(def), H = img.headers;
  if (H.indexOf('id') < 0 || H.indexOf('kind') < 0 || H.indexOf('fields') < 0) return 'the things tab has no id, kind or fields column';
  const have = libThings_(def), add = [];
  items.forEach(it => {
    const c = libThingCellsPure_(def, it), h = have[it.id];
    if (h) setCells(img, h.row, { words: c.words, fields: c.fields });
    else add.push(H.map(k => (c[k] === undefined ? '' : c[k])));
  });
  if (add.length) tabAppend_(img.sheet, add, true);
  POST_WROTE = true; clearCache();
  return '';
}
/* AND CUT: the rows of these ids, bottom first. */
function libThingsCut_(def, ids) {
  const have = libThings_(def), img = libThingImg_(def);
  const rows = ids.map(id => have[id] && have[id].row._row).filter(Boolean);
  if (rows.length) tabCut_(img.sheet, rows);
  POST_WROTE = true; clearCache();
}
