/* FIGURES OUT OF THE LEDGER, 22 DEC (figs-out-22dec; 22 Dec: lib_questions' newest rows were 85% picture data and the Ledger refused a pack as
   too large): each lib_questions row whose words hold a picture has it kept once in the Figures book (backend/library-figs.gs) and a reference
   in its place, a batch a run until none is left. A row is written only when its new words serve back byte for byte the words it held, and
   read back after; the backup line keeps its row and id (its words are whole in the nightly Ledger copy and are served unchanged). The proof:
   no row's words still hold a picture long enough to move. because: owner+should.safe */
const FIGS_JOB_BATCH = 150;
function figsOutRead_() { return { headers: ['id', 'row'], rows: figsLeft_(FIGS_JOB_BATCH).map(r => ({ _row: r.row, id: r.id, row: String(r.row) })) }; }
function figsOutJob_() {
  return { parts: [{ tab: LIB_FILES.questions.tab, read: figsOutRead_, from: t => t.rows, to: r => ({ row: r.row + ' moved' }), write: r => figsMoveRow_(r._row) }],
    said: l => { libGenBump_(); return l.length + ' library row(s) had their pictures kept once in the Figures book, a reference in their place (each served back exactly as it was)'; } };
}
function proofFigsOut_() { const n = figsLeft_().length; return n ? n + ' library row(s) still hold pictures in their words' : ''; }
