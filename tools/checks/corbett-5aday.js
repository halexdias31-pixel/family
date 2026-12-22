/* @family. — tools/checks/corbett-5aday.js CORBETTMATHS 5-A-DAY IS MADE BY ITS LAYOUT (settings.json contentSources CBM `days`, read by
   tools/worksheets.js; owner, 8 Dec: one source, no one-off tool). On a made-up listing in Corbett's shape, a day's sheet and answers are read
   by the printed date and the link's words, and its set card comes under the ids the library already holds (P-CBM-5AD-F-0601), matched
   as held by id or by name (never made twice). Every held set keeps its sheet and its Corbett Maths attribution, and every question in a
   day has an answer or an answer sheet ("marked by eye"). The whole count against Corbett's pages: node tools/worksheets.js --days. */
'use strict';
const path = require('path');
const PRE = 'P-CBM-5AD-';
const LISTING = '<p>1st June</p><p><a href="https://corbettmaths.com/a.pdf">Foundation</a> <a href="https://corbettmaths.com/b.pdf">Higher</a></p>';
const ANSWERS = '<p>June 1st</p><p><a href="https://corbettmaths.com/a-ans.pdf">Foundation</a></p>';
function run(text, tracked, plant) {
  const W = require(path.join(__dirname, '..', 'worksheets.js')), bad = [];
  const L = require(path.join(__dirname, '../lib/sources.js')).load(text).worksheets(true).find(s => s.days), P = L && L.days.pages.find(p => p.series.some(s => s.code === 'F'));
  if (!P) return ['no Corbett 5-a-day layout (settings.json contentSources days)'];
  const all = W.daysOf(L.days, P, LISTING, [ANSWERS]), C = (plant && plant.cards || W.dayCards)(L, all), f = C.find(c => c.paper_id === PRE + 'F-0601');
  if (!f || f.row_id !== 'D-' + PRE + 'F-0601' || f.name !== '5-a-day Foundation — 1 June' || f.source_url !== 'https://corbettmaths.com/a.pdf' || !/a-ans\.pdf/.test(f.description || ''))
    bad.push('a 5-a-day day is not read by the layout under its held id: ' + JSON.stringify(f || C));
  const rows = plant && plant.rows || JSON.parse(text('data/questions.json')).filter(r => String(r.paper_id || '').startsWith(PRE)), sets = new Map();
  rows.filter(r => r.kind === 'document').forEach(r => sets.set(r.paper_id, r));
  const isHeld = W.heldDays(L, rows); if (sets.has(PRE + 'F-0601') && !isHeld(f || {})) bad.push('a held day is not seen as held (it would be made twice)');
  sets.forEach((r, id) => {
    if (!/^https:\/\/(corbettmaths\.com|corbettmathsprimary\.com|drive\.google\.com)\//.test(r.source_url || '')) bad.push(id + ' has no source sheet');
    if (r.company !== 'Corbett Maths') bad.push(id + ' lost its Corbett Maths attribution');
  });
  rows.filter(r => r.kind === 'question').forEach(r => {
    const set = sets.get(r.paper_id);
    if (!/\banswer\b/.test(r.lib_has || '') && !/marked by eye/i.test((set && set.description) || '')) bad.push(r.row_id + ' has no answer and is not marked by eye');
  });
  return bad;
}
const DAY = { kind: 'document', company: 'Corbett Maths', source_url: 'https://corbettmaths.com/x.pdf', description: 'Answers (marked by eye): x' };
module.exports = {
  run,
  breaks: [
    { what: 'a day made under another id', cards: (L, a) => require('../worksheets.js').dayCards(L, a).map(c => Object.assign({}, c, { paper_id: c.paper_id + 'x', row_id: c.row_id + 'x' })) },
    { what: 'a question with no answer', rows: [Object.assign({ paper_id: PRE + 'F-0101' }, DAY, { description: '' }), { kind: 'question', row_id: 'q', paper_id: PRE + 'F-0101', lib_has: 'html' }] },
  ],
  fail: 'Corbettmaths 5-a-day must be made by its layout under the held ids',
  pass: 'Corbettmaths 5-a-day made by its layout (settings.json contentSources), the held days under their ids',
};
