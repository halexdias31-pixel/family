/* THE INSERTS' PRIVATE HALF INTO THINGS (owner, 9 Dec; step 3a, the insert fold): every row of the lib_inserts tab (a reading booklet's text
   under its card's id) written as one things row of kind task with activity insert (library-things.gs: id `in:<insert_id>`, fields
   { activity, sum, content }), which libContent_, the export and the importer read from now on. Each row kept whole in the backup first
   (migrate_); a row whose stored checksum does not match its text, a row too long for one cell, or a things row of the same id holding other
   text stops the job with nothing changed; a re-run is "nothing to do". The tab itself is left as it was (no reader), for a later tidy once
   this is proven. Proven on a book() by tools/checks/inserts-things.js. because: should.once+should.safe */
const INSERTS_THINGS_TAB_ = 'lib_inserts';
/* the tab's rows: { id, sum, json } and the row's number. */
function insertsThingsRead_() {
  const sh = tabSheet_(INSERTS_THINGS_TAB_), rows = [], last = sh ? sh.getLastRow() : 0;
  if (last > 1) tabRows_(sh, 2, last - 1, 3 + LIB_PARTS).forEach((cells, i) => { const r = libRowIn_(cells); if (S(r.id)) rows.push({ id: S(r.id), sum: S(r.sum), json: S(r.json), _row: i + 2 }); });
  return { tab: INSERTS_THINGS_TAB_, sheet: sh, headers: ['id', 'sum', 'json'], rows };
}
/* PURE: the tab's rows not yet in things (`held`: { id: { json, sum } }); throws, nothing changed, on a row that would lose or change words. */
function insertsThingsNeedPure_(def, rows, held) {
  const seen = {};
  return rows.filter(r => {
    if (seen[r.id]) throw new Error(INSERTS_THINGS_TAB_ + ' holds ' + r.id + ' twice - nothing changed');
    seen[r.id] = 1;
    if (libSum_(r.json) !== r.sum) throw new Error(r.id + ' in ' + INSERTS_THINGS_TAB_ + ' does not match its checksum - nothing changed');
    libThingCellsPure_(def, r);
    const h = held[r.id];
    if (h && (h.json !== r.json || h.sum !== r.sum)) throw new Error('things holds ' + def.prefix + ':' + r.id + ' with other words - nothing changed');
    return !h;
  });
}
const insertsThingsJob_ = () => { let need = null;
  return { parts: [{ tab: INSERTS_THINGS_TAB_, read: insertsThingsRead_,
    from: t => (need = insertsThingsNeedPure_(LIB_FILES.inserts, t.rows, libThings_(LIB_FILES.inserts))),
    make: () => { const n = need || []; need = []; return libThingsPut_(LIB_FILES.inserts, n); } }],
  said: l => l.length + ' insert(s) written into things as tasks with activity insert (the lib_inserts tab left as it was)' }; };
/* PROOF: '' when every row of the tab reads back from things the same (its text and checksum), else what differs. */
function proofInsertsThings_() {
  const held = libThings_(LIB_FILES.inserts), out = [];
  insertsThingsRead_().rows.forEach(r => { const h = held[r.id];
    if (!h) out.push(r.id + ' is not in things'); else if (h.json !== r.json || h.sum !== r.sum || libSum_(h.json) !== h.sum) out.push(r.id + ' reads back differently'); });
  return out.slice(0, 5).join('; ');
}
