/* @family. — tools/checks/corbett-5aday.js CORBETTMATHS 5-A-DAY IS WHOLE (owner queue L5). For every series the library holds, every day
   Corbett lists (tools/data/corbett-5aday.json, written by tools/import-corbett-5aday.js survey) is a set in data/questions.json; every set
   names its sheet and either its answer sheet or "marked by eye"; every question in a day has an answer (lib_has) or an answer sheet. */
'use strict';
const PRE = 'P-CBM-5AD-';
function run(text, tracked, plant) {
  const man = plant ? plant.man : JSON.parse(text('tools/data/corbett-5aday.json'));
  const rows = plant ? plant.rows : JSON.parse(text('data/questions.json')).filter(r => String(r.paper_id || '').startsWith(PRE));
  const bad = [], sets = new Map();
  rows.filter(r => r.kind === 'document').forEach(r => sets.set(r.paper_id, r));
  const held = new Set([...sets.keys()].map(id => id.slice(PRE.length).split('-')[0]));
  held.forEach(k => {
    const s = man.series[k]; if (!s) return bad.push('series ' + k + ' is in the library but not on Corbett\'s pages');
    const want = Object.keys(s.days), missing = want.filter(d => !sets.has(PRE + k + '-' + d));
    if (missing.length) bad.push('5-a-day ' + s.name + ': ' + (want.length - missing.length) + ' of ' + want.length + ' days (missing ' + missing.slice(0, 5).join(', ') + (missing.length > 5 ? ', ...' : '') + ')');
  });
  sets.forEach((r, id) => {
    if (!/^https:\/\/(corbettmaths\.com|drive\.google\.com)\//.test(r.source_url || '')) bad.push(id + ' has no source sheet');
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
    { what: 'a missing day', man: { series: { F: { name: 'Foundation', days: { '0101': {}, '0102': {} } } } }, rows: [Object.assign({ paper_id: PRE + 'F-0101' }, DAY)] },
    { what: 'a question with no answer', man: { series: { F: { name: 'Foundation', days: { '0101': {} } } } }, rows: [Object.assign({ paper_id: PRE + 'F-0101' }, DAY, { description: '' }), { kind: 'question', row_id: 'q', paper_id: PRE + 'F-0101', lib_has: 'html' }] },
  ],
  fail: 'import the missing days: node tools/import-corbett-5aday.js apply <series>',
  pass: 'every 5-a-day series held is complete and answered',
};
