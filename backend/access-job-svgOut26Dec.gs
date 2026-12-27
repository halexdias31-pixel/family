/* DRAWINGS OUT OF THE QUESTIONS BOOK, 26 DEC (svg-out-26dec; 26 Dec: the Questions book reached 70 MB, 307 million characters, two thirds of them
   <svg> drawings written inside the words, and every papers pack was refused as over storeLimits.bookBytes): each lib_questions row whose words
   hold a drawing has it kept once as a Drive file by its hash (backend/library-figs.gs) and a reference in its place, a batch a run until none is
   left. As figs-out-22dec: a row is written only when its new words serve back byte for byte the words it held, and read back after. The proof:
   no row's words still hold a drawing long enough to move. because: owner+should.safe */
/* A ROW THAT CANNOT MOVE NEVER BLOCKS THE REST (26 Dec: one row that would not serve back stopped every batch at its head): its id kept in
   SVG_OUT_SKIP, the row left exactly as it was, the next run takes the rows after it; the proof still counts it */
function svgOutSkip_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('SVG_OUT_SKIP') || '[]'); } catch (err) { return []; } }
function svgOutRead_(n) { return { headers: ['id', 'row'], rows: figsFirst_(n || FIGS_JOB_BATCH, FIGS_FIND_SVG_, svgOutSkip_()).map(r => ({ _row: r.row, id: r.id, row: String(r.row) })) }; }
function svgOutWrite_(r, set, t, prep) { const why = figsMoveCommit_(r._row, prep || figsMovePrep_(r._row)); if (!why || why.indexOf(FIGS_CHANGED_) !== -1) return ''; /* a row changed meanwhile is not skipped: the next run takes it */
  const skip = svgOutSkip_(); if (skip.indexOf(r.id) === -1) { skip.push(r.id); PropertiesService.getScriptProperties().setProperty('SVG_OUT_SKIP', JSON.stringify(skip.slice(-300))); }
  return ''; }
/* THE DOOR'S ONE BATCH (`?ledger=svgout`, .github/workflows/ledger-move.yml): one run now, then what is left; the workflow asks again when it answers */
function svgOutBatch_(n) { const m = MIGRATIONS.find(x => x.id === 'svg-out-26dec'); let said = '', error = '';
  const k = Math.max(1, Math.min(FIGS_JOB_BATCH, Number(n) || FIGS_JOB_BATCH));
  try { said = migrate_(Object.assign({ id: m.id, backup: m.backups[0] }, svgOutJob_(k))); } catch (err) { error = String((err && err.message) || err); }
  /* left: 0 when no row not skipped still holds a drawing, else 1 (more to do); counted whole only by the proof */
  return { said: said, error: error, left: figsFirst_(1, FIGS_FIND_SVG_, svgOutSkip_()).length, skipped: svgOutSkip_().length, bytes: bookBytes_(libBookId_()) }; }
function svgOutJob_(n) {
  return { parts: [{ tab: LIB_FILES.questions.tab, read: () => svgOutRead_(n), from: t => t.rows, to: r => ({ row: r.row + ' moved' }), prepare: r => figsMovePrep_(r._row), write: (r, set, t, prep) => svgOutWrite_(r, set, t, prep), lockEach: true /* each row re-read and written in its own hold (figsMoveRow_), a person first between rows */ }],
    said: l => { libGenBump_(); return l.length + ' library row(s) had their drawings kept once as Drive files, a reference in their place (each served back exactly as it was)'; } };
}
function proofSvgOut_() { const n = figsLeft_(null, FIGS_FIND_SVG_).length; return n ? n + ' library row(s) still hold drawings in their words' : ''; }
