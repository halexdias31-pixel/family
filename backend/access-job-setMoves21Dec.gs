/* A SET MOVED WHOLE TO ITS RIGHT ID, 21 DEC (set-moves-21dec; owner, 21 Dec: 1st Class Maths holds only 1st Class Maths): Corbett Maths cards
   filed under W-1CM-* ids are W-CBM-* now (settings questionAliases.papers, js/qaliases.js QMOVED). The cards moved in data/questions.json;
   here each lib_questions row of a moved set (D-W-, Q-, S-Q-) takes its new id, its card's row_id and paper_id with it, its words untouched,
   in place. A row whose new id is already held is left (never two rows under one id). Saved answers need no write: an old q: key lands on
   the new id as it is read (qAliasMine_). Each old id and stored text in backup_set_moves_21dec first; the count proof: no lib_questions row
   sits under a moved id whose new id is free. because: should.once+should.safe */
function setMovesRead_() {
  const sh = storeSheet_(LIB_FILES.questions.tab), last = sh ? sh.getLastRow() : 0, rows = [];
  if (last > 1) sh.getRange(2, 1, last - 1, 3 + LIB_PARTS).getValues().forEach((cells, i) => { const r = libRowIn_(cells); if (r.id) rows.push({ _row: i + 2, id: r.id, json: r.json }); });
  return { sheet: sh, headers: ['id', 'json'], rows };
}
function setMovesLeft_(t) {
  const held = new Set(t.rows.map(r => r.id));
  return t.rows.filter(r => { const to = qMovedId_(r.id); return to !== r.id && !held.has(to); });
}
function setMovesTo_(r) {
  const to = qMovedId_(r.id); let w = null;
  try { w = JSON.parse(r.json); } catch (err) { return {}; }
  if (w && typeof w.card === 'string') { try { const c = JSON.parse(w.card); if (c && c.row_id === r.id) { c.row_id = to; const k = S(c.paper_id).slice(2); if (/^W-/.test(S(c.paper_id)) && QMOVED[k]) c.paper_id = 'W-' + QMOVED[k]; w.card = JSON.stringify(c); } } catch (err) { /* an unreadable card is left as it is */ } }
  return { id: to, json: JSON.stringify(w) };
}
function setMovesWrite_(t, r, set) {
  t.sheet.getRange(r._row, 1, 1, 3 + LIB_PARTS).setValues([libRowOut_({ id: set.id, json: set.json, sum: libSum_(set.json) })]);
  const back = libRowIn_(t.sheet.getRange(r._row, 1, 1, 3 + LIB_PARTS).getValues()[0]);
  return back.id === set.id && back.json === set.json ? '' : r.id + ' did not read back under ' + set.id;
}
function setMovesJob_() {
  return { parts: [{ tab: LIB_FILES.questions.tab, read: setMovesRead_, from: setMovesLeft_, to: r => setMovesTo_(r), write: (r, set, t) => setMovesWrite_(t, r, set) }],
    said: l => { libGenBump_(); return l.length + ' library row(s) moved to their set\'s right id (each old id and text kept in the backup first)'; } };
}
function proofSetMoves_() { const n = setMovesLeft_(setMovesRead_()).length; return n ? n + ' library row(s) still under a moved set\'s old id' : ''; }
