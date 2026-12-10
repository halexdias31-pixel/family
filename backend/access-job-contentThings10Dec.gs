/* THE TEXTBOOKS' PRIVATE HALF INTO THINGS (owner, 9 Dec; step 3a, the content fold): every row of the lib_content tab (a chapter's idea,
   words, points, formulas and diagram under its `book_id#chapter` id) written as one things row of kind task with activity content
   (`ct:<book>#<chapter>`), by the one library job (access-job-insertsThings9Dec.gs libThingsJob_), backup first; the tab left as it was.
   Proven on a book() by tools/checks/content-things.js. because: should.once+should.safe */
const CONTENT_THINGS_TAB_ = 'lib_content';
const contentThingsJob_ = () => libThingsJob_(LIB_FILES.textbooks, CONTENT_THINGS_TAB_);
const proofContentThings_ = () => proofLibThings_(LIB_FILES.textbooks, CONTENT_THINGS_TAB_);
