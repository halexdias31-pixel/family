/* @family. — tools/checks/one-detail-step.js ONE STEP, ONE DETAIL (owner, 11 Dec: a step showed two "Does not matter"s, a kind, an activity and
   "Made by me" side by side; worksheet makers stood beside AQA as boards): every step offers one detail only (js/view.js nextStepsNow_ returns the one `best`; 11 Dec: the kinds' own pinned step is gone),
   "Does not matter" is drawn once per detail (js/shell.js nextRows_), and Exam board reads the row's exam_board only, never its company
   (schema.json exam_board's part examBoard: boardOf_). Planted: the kinds' details all returned; a second Does not matter; the board read off the company. because: site.form */
'use strict';
const ONE = "return best ? [Object.assign([{ facet: best[0], values: [...new Set(best[1])] }]";
const ANY = 'if (anyOf.has(facet.field)) return;';
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  const view = read('js/view.js').replace(p === 'boardco' ? "function boardOf_(x) { const k = String(x.exam_board || '')" : '\0', "function boardOf_(x) { const k = String(x.exam_board || x.company || '')").replace(p === 'one' ? ONE : '\0', 'return best ? [Object.assign([{ facet: best[0], values: best[1] }, ...ok.slice(1).map(([facet, values]) => ({ facet, values }))]'), shell = read('js/shell.js').replace(p === 'any' ? ANY : '\0', '');
  let kinds = read('data/settings/schema.json'); if (p === 'board') kinds = kinds.replace('"from": "boardOf_"', '"from": "sourceOf_"');
  if (view.indexOf(ONE) === -1) out.push('the kinds\' step offers more than one detail (js/view.js nextStepsNow_)');
  if (shell.indexOf(ANY) === -1) out.push('a step can draw Does not matter twice (js/shell.js nextRows_)');
  if (!/"examBoard": \{ "part": "say", "from": "boardOf_"/.test(kinds)) out.push('Exam board is read off the company too, so makers stand beside boards (schema.json exam_board parts examBoard)');
  { const fn = (/^function boardOf_\([^)]*\) \{[^\n]*/m.exec(view) || [''])[0], B = {};
    try { require('vm').runInNewContext(fn + '; this.r = [boardOf_({ exam_board: "AQA" }).say, boardOf_({ company: "Corbett Maths" }).say].join("|");', B); } catch (e) { B.r = 'throws ' + e.message; }
    if (B.r !== 'AQA|') out.push('boardOf_ reads more than exam_board (a maker is no board): ' + B.r); }
  return out;
}
module.exports = { run, fail: 'a Finder step mixes details', pass: 'one detail per step, one Does not matter, boards are boards',
  breaks: [{ what: 'kinds step returns every detail', p: 'one' }, { what: 'a second Does not matter', p: 'any' }, { what: 'board read off the company', p: 'board' }, { what: 'boardOf_ reading the company', p: 'boardco' }] };
