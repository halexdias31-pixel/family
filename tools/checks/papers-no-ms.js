/* @family. — tools/checks/papers-no-ms.js A PAPER WITHOUT ITS MARK SCHEME STILL MAKES ITS QUESTIONS; THE SCHEME ATTACHES LATER (owner, 7 Dec).
   (1) mintFrom().mint on a paper read with no scheme makes its questions, each with words and marks and `lib_has: html` (no key promised).
   (2) the same paper read again once its scheme came: judge() maps every minted id to its answer, makes no new id, misses none.
   (3) the machine door takes a row without `answer` (backend/library-machine.gs). (4) the site says "can not be marked yet", never 0 marks,
   for a question with no key: learnMarkable_ is false without one and learnGot_ gives nothing to count while unmarked (js/learn.js). */
'use strict';
const path = require('path');
const P = require(path.join(__dirname, '../gen/paper-pdfs.js'));
const doc = { row_id: 'D-P-1MA1-1811-1H', paper_id: 'P-1MA1-1811-1H', kind: 'document', subject: 'Maths', level: 'GCSE', key_stage: 'KS4', exam_board: 'Edexcel', company: 'Pearson' };
const read0 = [{ place: '1', id: 'Q-1MA1-9906-1H-1', marks: 2, words: 'Work out 3 + 4', answer: '' }, { place: '2a', id: 'Q-1MA1-9906-1H-2a', marks: 1, words: 'Simplify x + x', answer: '' }];
function run(read, tracked, plant) {
  const bad = [], mintFrom = plant && plant.mintFrom || P.mintFrom, judge = plant && plant.judge || P.judge;
  const M = mintFrom([doc], { qualifications: [] }, {});
  const c = M.mint('P-1MA1-9906-1H', read0.map(x => Object.assign({}, x)), '', true);
  if (c.why || !c.rows) { bad.push('no mark scheme: no questions were made (' + (c.why || 'none') + ')'); return bad; }
  const qs = c.rows.filter(r => r.kind === 'question');
  if (qs.length !== 2 || qs.some(r => r.lib_has !== 'html')) bad.push('no mark scheme: the questions must be made, promising words only (lib_has html)');
  /* a paper read short (its parts' marks short of the printed total) is never made */
  const shortRead = Object.assign(read0.map(x => Object.assign({}, x)), { facts: { total: '80' } });
  if (!mintFrom([doc], { qualifications: [] }, {}).mint('P-1MA1-9907-1H', shortRead, '', true).why) bad.push('a paper read short of its printed total was made');
  /* a paper retired (all rows inactive) is made again under the same ids when it reads whole; an extra old row is not made again */
  const retired = [Object.assign({}, doc, { row_id: 'D-P-1MA1-9908-1H', paper_id: 'P-1MA1-9908-1H', active: 'False' }), { row_id: 'Q-1MA1-9908-1H-1', paper_id: 'P-1MA1-9908-1H', kind: 'question', active: 'False' }, { row_id: 'Q-1MA1-9908-1H-1z', paper_id: 'P-1MA1-9908-1H', kind: 'question', active: 'False' }];
  const again = mintFrom([doc].concat(retired), { qualifications: [] }, {}).mint('P-1MA1-9908-1H', read0.map(x => Object.assign({}, x, { id: x.id.replace('9906', '9908') })), '', true);
  if (again.why || !again.rows || !again.rows.some(r => r.row_id === 'Q-1MA1-9908-1H-1' && r.active === 'True') || again.rows.some(r => r.row_id === 'Q-1MA1-9908-1H-1z')) bad.push('a retired paper read whole again is not made again under its own ids (' + (again.why || 'rows') + ')');
  /* a paper held under a resource id (RS...) is held by its questions' own ids: never made again as new (7 Dec duplicates) */
  if (!mintFrom([doc, { row_id: 'Q-1MA1-9909-1H-1', paper_id: 'RS1', kind: 'question', active: 'True' }], { qualifications: [] }, {}).papers.has('P-1MA1-9909-1H')) bad.push('a paper held under a resource id is not seen as held, so it would be made again');
  const later = read0.map(x => Object.assign({}, x, { answer: x.place === '1' ? '7 B2' : '2x B1' }));
  const j = judge(qs, later, false), ids = new Set(qs.map(r => r.row_id));
  if (j.miss.length || j.map.length !== 2 || j.map.some(([id, g]) => !ids.has(id) || !g.answer)) bad.push('the mark scheme added later does not attach to the questions already made, by id');
  /* THE DOOR TAKES A QUESTION WITHOUT ITS ANSWER, RUN (backend/library-machine.gs libMachineRowOk_ in the vm, its planted text where planted) */
  { const B = require('../lib/backend-vm.js').load({ at: true, src: plant && plant.door != null ? { 'library-machine.gs': plant.door } : {} }); let r;
    try { r = B.$('[libMachineRowOk_({ id: "Q-X-1", html: "<p>q</p>" }), libMachineRowOk_({ id: "Q-X-1", html: "<p>q</p>", answer: "7" })].join()'); } catch (e) { r = 'threw: ' + e.message; }
    if (r !== 'true,true') bad.push('the machine door refuses a question sent without its answer: ' + r); }
  /* AN EXAMINER REPORT'S WORDS PER QUESTION GO IN BY THE SAME DOOR, never with an answer or a card */
  { const B = require('../lib/backend-vm.js').load({ at: true, src: plant && plant.door != null ? { 'library-machine.gs': plant.door } : {} }); let r;
    try { r = B.$('[libMachineRowOk_({ id: "R-P-AQA-8300-1906-1H-17", html: "<p>Most gave 11.</p>" }), libMachineRowOk_({ id: "R-P-AQA-8300-1906-1H", html: "<p>General</p>" }), libMachineRowOk_({ id: "R-P-AQA-8300-1906-1H-17", html: "<p>x</p>", answer: "7" }), libMachineRowOk_({ id: "R-X", html: "<p>x</p>" })].join()'); } catch (e) { r = 'threw: ' + e.message; }
    if (r !== 'true,true,false,false') bad.push('the machine door does not take an examiner report per question (and only that): ' + r); }
  /* A QUESTION WITH NO KEY CAN NOT BE MARKED YET, RUN (js/mark-levels.js markKeyed_): no key, rule or type rule is unkeyed, a key keyed; the page
     route (a question no code can mark says so, never a number) is proven by tools/checks/answer-path.js, its break `unmarked` */
  { const ml = plant && plant.marks != null ? plant.marks : read('js/mark-levels.js'), K = { markRulesOf_: () => [], markTypeRule_: () => null };
    try { require('vm').runInNewContext(((/^const markKeyed_ = [^\n]*/m.exec(ml)) || [''])[0] + '; this.r = [markKeyed_({ html: "q" }, { key: "answer" }, null), markKeyed_({ html: "q", answer: "7" }, { key: "answer" }, null)].join();', K); } catch (e) { K.r = 'throws ' + e.message; }
    if (K.r !== 'false,true') bad.push('a question with no key could show 0 marks: it must say it can not be marked yet (js/mark-levels.js markKeyed_): ' + K.r); }
  return bad;
}
module.exports = { run,
  fail: 'a paper without its mark scheme must still make its questions, and the scheme must attach later by id',
  pass: 'no mark scheme: questions made; scheme later: attached by id',
  breaks: [
    { what: 'minting that demands an answer', mintFrom: (a, b, c) => { const M = P.mintFrom(a, b, c); return Object.assign({}, M, { mint: (p, g, t) => M.mint(p, g, t, false) }); } },
    { what: 'a later scheme that makes new ids', judge: (h, g) => ({ map: g.map(x => [x.id + 'x', x]), miss: [], retire: [] }) },
    { what: 'minting that ignores the printed total', mintFrom: (a, b, c) => { const M = P.mintFrom(a, b, c); return Object.assign({}, M, { mint: (p, g, t, n) => M.mint(p, g.slice(), t, n) }); } },
    { what: 'retired rows that block the paper being made again', mintFrom: (a, b, c) => P.mintFrom(a.map(r => Object.assign({}, r, { active: 'True' })), b, c) },
    { what: 'held papers read by paper_id alone', mintFrom: (a, b, c) => P.mintFrom(a.filter(r => /^P-/.test(String(r.paper_id))), b, c) },
    { what: 'a question with no key taken as keyed', marks: "const markKeyed_ = (x, A, D) => !!x;" },
    { what: 'a door that demands an answer', door: require('fs').readFileSync(require('path').join(__dirname, '../../backend/library-machine.gs'), 'utf8').replace("(r.answer == null || (typeof r.answer === 'string' && !!r.answer))", "(typeof r.answer === 'string' && !!r.answer)") }
  ] };
