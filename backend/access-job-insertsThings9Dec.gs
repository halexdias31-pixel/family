/* A LIBRARY FILE'S PRIVATE HALF INTO THINGS (owner, 9 Dec; step 3a, one learning activity a PR): every row of the file's own lib_ tab
   written as one things row of kind task with that activity (library-things.gs: id `<prefix>:<id>`, fields { activity, sum, content }),
   which libContent_, the export and the importer read from now on. Each row kept whole in the backup first (migrate_); a row whose stored
   checksum does not match its text, a row too long for one cell, or a things row of the same id holding other text stops the job with nothing
   changed; a re-run is "nothing to do". The tab itself is left as it was (no reader), for a later tidy once this is proven. The one job for
   every file, `(def, tab)`: inserts here (inserts-things-9dec), practicals in access-job-practicalsThings10Dec.gs. Proven on a book() by
   tools/checks/inserts-things.js and practicals-things.js. because: should.once+should.safe */
/* the tab's rows: { id, sum, json } and the row's number. */
function libThingsTabRead_(tab) {
  const sh = tabSheet_(tab), rows = [], last = sh ? sh.getLastRow() : 0;
  if (last > 1) tabRows_(sh, 2, last - 1, 3 + LIB_PARTS).forEach((cells, i) => { const r = libRowIn_(cells); if (S(r.id)) rows.push({ id: S(r.id), sum: S(r.sum), json: S(r.json), _row: i + 2 }); });
  return { tab: tab, sheet: sh, headers: ['id', 'sum', 'json'], rows };
}
/* PURE: the tab's rows not yet in things (`held`: { id: { json, sum } }); throws, nothing changed, on a row that would lose or change words. */
function libThingsNeedPure_(def, tab, rows, held) {
  const seen = {};
  return rows.filter(r => {
    if (seen[r.id]) throw new Error(tab + ' holds ' + r.id + ' twice - nothing changed');
    seen[r.id] = 1;
    if (libSum_(r.json) !== r.sum) throw new Error(r.id + ' in ' + tab + ' does not match its checksum - nothing changed');
    libThingCellsPure_(def, r);
    const h = held[r.id];
    if (h && (h.json !== r.json || h.sum !== r.sum)) throw new Error('things holds ' + def.prefix + ':' + r.id + ' with other words - nothing changed');
    return !h;
  });
}
const libThingsJob_ = (def, tab) => { let need = null;
  return { parts: [{ tab: tab, read: () => libThingsTabRead_(tab),
    from: t => (need = libThingsNeedPure_(def, tab, t.rows, libThings_(def))),
    make: () => { const n = need || []; need = []; return libThingsPut_(def, n); } }],
  said: l => l.length + ' ' + def.kind + '(s) written into things as tasks with activity ' + def.kind + ' (the ' + tab + ' tab left as it was)' }; };
/* PROOF: '' when every row of the tab reads back from things the same (its text and checksum), else what differs. */
function proofLibThings_(def, tab) {
  const held = libThings_(def), out = [];
  libThingsTabRead_(tab).rows.forEach(r => { const h = held[r.id];
    if (!h) out.push(r.id + ' is not in things'); else if (h.json !== r.json || h.sum !== r.sum || libSum_(h.json) !== h.sum) out.push(r.id + ' reads back differently'); });
  return out.slice(0, 5).join('; ');
}
/* THE INSERTS (inserts-things-9dec). */
const INSERTS_THINGS_TAB_ = 'lib_inserts';
const insertsThingsJob_ = () => libThingsJob_(LIB_FILES.inserts, INSERTS_THINGS_TAB_);
const proofInsertsThings_ = () => proofLibThings_(LIB_FILES.inserts, INSERTS_THINGS_TAB_);
