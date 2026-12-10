/* THE PRACTICALS' PRIVATE HALF INTO THINGS (owner, 9 Dec; step 3a, the practical fold): every row of the lib_practicals tab (a practical's
   aim, method, safety and the rest under its card's id) written as one things row of kind task with activity practical (`pr:<id>`), by the
   one library job (access-job-insertsThings9Dec.gs libThingsJob_), backup first; the tab left as it was. Proven on a book() by
   tools/checks/practicals-things.js. because: should.once+should.safe */
const PRACTICALS_THINGS_TAB_ = 'lib_practicals';
const practicalsThingsJob_ = () => libThingsJob_(LIB_FILES.practicals, PRACTICALS_THINGS_TAB_);
const proofPracticalsThings_ = () => proofLibThings_(LIB_FILES.practicals, PRACTICALS_THINGS_TAB_);
