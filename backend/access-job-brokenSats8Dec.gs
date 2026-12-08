/* TWO BROKEN STA PAPERS DELETED, 8 DEC (broken-sats-8dec; owner, 7 Dec night: "ok"): two machine-made papers read wrong, KS2 2005 Paper 1
   (2 questions held; the reader now reads it whole as 30) and KS1 2016 Paper 2 (1 question). Their paper card and every question row in the
   question library (lib_questions) are deleted: matched on exactly the paper cards D-P-STA-KS2-2005-P1 and D-P-STA-KS1-2016-P2 and the ids
   starting Q-STA-KS2-2005-P1- and Q-STA-KS1-2016-P2-; each row kept whole in the backup first; a re-run "nothing to do". With no row held,
   the papers run may make 2005-P1 again from its whole read. Proven on a book() by tools/checks/broken-sats.js. because: should.true */
const BROKEN_SATS_ = ['STA-KS2-2005-P1', 'STA-KS1-2016-P2'];
function brokenSat_(id) { return BROKEN_SATS_.some(p => id === 'D-P-' + p || S(id).indexOf('Q-' + p + '-') === 0); }
/* the library tab's rows (id and its whole stored json; the row's sheet number kept for the cut) */
function brokenSatsRead_() {
  const def = LIB_FILES.questions, sh = tabSheet_(def.tab), rows = [];
  const last = sh ? sh.getLastRow() : 0;
  if (last > 1) tabRows_(sh, 2, last - 1, 3 + LIB_PARTS).forEach((cells, i) => { const r = libRowIn_(cells); if (S(r.id)) rows.push({ id: S(r.id), json: S(r.json), _row: i + 2 }); });
  return { tab: def.tab, sheet: sh, headers: ['id', 'json'], rows };
}
const brokenSatsJob_ = () => ({ parts: [{ tab: 'lib_questions', read: brokenSatsRead_, from: t => t.rows.filter(r => brokenSat_(r.id)), to: () => null }],
  said: l => l.length + ' library row(s) of the two broken STA papers deleted (KS2 2005 P1, KS1 2016 P2)' });
function proofBrokenSats_() {
  const left = brokenSatsRead_().rows.filter(r => brokenSat_(r.id));
  return left.length ? left.length + ' row(s) of the two broken STA papers still held' : '';
}
