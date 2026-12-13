/* EVERY LIST DETAIL A REAL LIST, 13 DEC (lists-real-13dec): a detail declared a list (data/settings/schema.json, LIST_FIELDS: shared_with,
   people, tags, files) is an array in the Ledger, never a comma-joined string, so no reader splits it and a value with a comma in it stays one
   value. Every things row whose list detail is still a string has it written as the array of its parts (trimmed, empty parts dropped), in the
   same cell it was in (its `set` or its `fields`); nothing else in the row changes. Each old cell kept in backup_lists_real_13dec first; a
   re-run is "nothing to do". Proven on a book() by tools/checks/lists-real.js. because: should.once+should.safe */
/* the old comma-joined cell as its parts: read here alone, once, by the job that ends it. */
const listLegacy_ = v => S(v).split(',').map(S).filter(Boolean);
/* pure: the row's fields with each string list detail made its array, or null when none is a string. */
function listsRealPure_(d) {
  const has = LIST_FIELDS.filter(f => typeof d[f] === 'string');
  if (!has.length) return null;
  const o = Object.assign({}, d); has.forEach(f => { o[f] = listLegacy_(d[f]); if (!o[f].length) delete o[f]; });
  return o;
}
const listsRealImg_ = () => { const i = storeImg_(TAB.things, []); return storeImg_(TAB.things, (i.keyOf || []).filter((k, n, a) => k && a.indexOf(k) === n)); };
const listsRealRows_ = t => (t.rows || []).filter(r => S(r.id) && S(r.id)[0] !== '~' && listsRealPure_(itemFields_(storeItemShape_(S(r.kind)), r)));
function listsRealJob_() {
  return { parts: [{ tab: TAB.things, read: listsRealImg_, from: listsRealRows_,
    to: r => { const T = storeItemShape_(S(r.kind)), c = itemCells_(T, listsRealPure_(itemFields_(T, r))); return { set: c.set, fields: c.fields }; } }],
    said: l => l.length + ' row(s) with a list detail (' + LIST_FIELDS.join(', ') + ') written as a real list (each old cell kept in the backup first)' };
}
function proofListsReal_() { clearCache(); const n = listsRealRows_(listsRealImg_()).length; return n ? n + ' row(s) still hold a list detail as a comma-joined string' : ''; }
