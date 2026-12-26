/* DRAWINGS OUT OF THE QUESTIONS BOOK, 26 DEC (svg-out-26dec; 26 Dec: the Questions book reached 70 MB, 307 million characters, two thirds of them
   <svg> drawings written inside the words, and every papers pack was refused as over storeLimits.bookBytes): each lib_questions row whose words
   hold a drawing has it kept once as a Drive file by its hash (backend/library-figs.gs) and a reference in its place, a batch a run until none is
   left. As figs-out-22dec: a row is written only when its new words serve back byte for byte the words it held, and read back after. The proof:
   no row's words still hold a drawing long enough to move. because: owner+should.safe */
/* A ROW THAT CANNOT MOVE NEVER BLOCKS THE REST (26 Dec: one row that would not serve back stopped every batch at its head): its id kept in
   SVG_OUT_SKIP, the row left exactly as it was, the next run takes the rows after it; the proof still counts it */
function svgOutSkip_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('SVG_OUT_SKIP') || '[]'); } catch (err) { return []; } }
/* THE FIRST ROWS ONLY (26 Dec: findAll over 300 million characters, twice, and 150 rows of Drive files outran Apps Script's six minutes, every
   call answered with an error page): the finder walked only until `limit` rows not skipped are found */
let SVG_OUT_N_ = FIGS_JOB_BATCH;
function svgOutFirst_(limit) {
  const sh = storeSheet_(LIB_FILES.questions.tab); if (!sh) return [];
  const skip = svgOutSkip_(), f = sh.createTextFinder(FIGS_FIND_SVG_()).useRegularExpression(true), rows = [], seen = {};
  for (let c = f.findNext(); c && rows.length < limit; c = f.findNext()) { const n = c.getRow(); if (n < 2 || seen[n]) continue; seen[n] = 1;
    const id = libCellIn_(sh.getRange(n, 1).getValue()); if (skip.indexOf(id) === -1) rows.push({ row: n, id: id }); }
  return rows;
}
function svgOutRead_() { return { headers: ['id', 'row'], rows: svgOutFirst_(SVG_OUT_N_).map(r => ({ _row: r.row, id: r.id, row: String(r.row) })) }; }
function svgOutWrite_(r) { const why = figsMoveRow_(r._row); if (!why) return '';
  const skip = svgOutSkip_(); if (skip.indexOf(r.id) === -1) { skip.push(r.id); PropertiesService.getScriptProperties().setProperty('SVG_OUT_SKIP', JSON.stringify(skip.slice(-300))); }
  return ''; }
/* THE DOOR'S ONE BATCH (`?ledger=svgout`, .github/workflows/ledger-move.yml): one run now, then what is left; the workflow asks again when it answers */
function svgOutBatch_(n) { const m = MIGRATIONS.find(x => x.id === 'svg-out-26dec'); let said = '', error = '';
  SVG_OUT_N_ = Math.max(1, Math.min(FIGS_JOB_BATCH, Number(n) || FIGS_JOB_BATCH));
  try { said = m.run(); } catch (err) { error = String((err && err.message) || err); }
  /* left: 0 when no row not skipped still holds a drawing, else 1 (more to do); counted whole only by the proof */
  return { said: said, error: error, left: svgOutFirst_(1).length, skipped: svgOutSkip_().length, bytes: bookBytes_(libBookId_()) }; }
function svgOutJob_() {
  return { parts: [{ tab: LIB_FILES.questions.tab, read: svgOutRead_, from: t => t.rows, to: r => ({ row: r.row + ' moved' }), write: r => svgOutWrite_(r) }],
    said: l => { libGenBump_(); return l.length + ' library row(s) had their drawings kept once as Drive files, a reference in their place (each served back exactly as it was)'; } };
}
function proofSvgOut_() { const n = figsLeft_(null, FIGS_FIND_SVG_).length; return n ? n + ' library row(s) still hold drawings in their words' : ''; }
