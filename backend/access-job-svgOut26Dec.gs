/* DRAWINGS OUT OF THE QUESTIONS BOOK, 26 DEC (svg-out-26dec; 26 Dec: the Questions book reached 70 MB, 307 million characters, two thirds of them
   <svg> drawings written inside the words, and every papers pack was refused as over storeLimits.bookBytes): each lib_questions row whose words
   hold a drawing has it kept once as a Drive file by its hash (backend/library-figs.gs) and a reference in its place, a batch a run until none is
   left. As figs-out-22dec: a row is written only when its new words serve back byte for byte the words it held, and read back after. The proof:
   no row's words still hold a drawing long enough to move. because: owner+should.safe */
function svgOutRead_() { return { headers: ['id', 'row'], rows: figsLeft_(FIGS_JOB_BATCH, FIGS_FIND_SVG_).map(r => ({ _row: r.row, id: r.id, row: String(r.row) })) }; }
function svgOutJob_() {
  return { parts: [{ tab: LIB_FILES.questions.tab, read: svgOutRead_, from: t => t.rows, to: r => ({ row: r.row + ' moved' }), write: r => figsMoveRow_(r._row) }],
    said: l => { libGenBump_(); return l.length + ' library row(s) had their drawings kept once as Drive files, a reference in their place (each served back exactly as it was)'; } };
}
function proofSvgOut_() { const n = figsLeft_(null, FIGS_FIND_SVG_).length; return n ? n + ' library row(s) still hold drawings in their words' : ''; }
