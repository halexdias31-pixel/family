/* @family. — tools/checks/task-first.js UNDER TASK, WHAT YOU DO FIRST (owner.json: the Task step is Read / Answer / Use; live, 25 Dec: the full
   library asked Subject first, since Read and Answer both sit inside most subjects, so the "part after its whole" rule held the category behind
   the subject, though tools have no subject): on a guest's page, made-up tasks (questions in ten subjects, textbooks in seven, and three
   tools with none) are split first by category (js/view.js nextStepsNow_: a part is never wider than its whole). Planted: the width test taken out. because: persons */
'use strict';
const PLANTS = { wide: t => t.replace('if (cov(f) === tasks.length && cov(g) < tasks.length) return false;', '') };
async function page(o) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', js: PLANTS[o.plant], timeout: 90000, ready: () => window.PAYLOAD_IN === true && typeof nextStep === 'function' });
  try { return await pg.evaluate(() => { const S = ['Biology', 'Chemistry', 'Physics', 'History', 'Geography', 'French', 'German', 'Drama', 'Music', 'Latin'], t = [];
      S.forEach((s, i) => { t.push({ kind: 'task', activity: 'question', subject: s, task_id: 'q' + i, name: 'Q ' + s }); t.push({ kind: 'task', activity: 'question', subject: s, task_id: 'q2' + i, name: 'Q2 ' + s }); if (i < 7) t.push({ kind: 'task', activity: 'content', subject: s, task_id: 'c' + i, name: 'Book ' + s }); });
      ['a', 'b', 'c'].forEach(k => t.push({ kind: 'task', activity: 'tool', task_id: 't' + k, name: 'Tool ' + k }));
      STUFF.filters = [{ detail: 'type', value: 'Task' }]; DETAIL_PAINT_++; return { step: (nextStep(t) || {}).detail || '' }; });
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const r = require('../lib/site-browser.js').pages(__filename, [{}, { plant: 'wide' }])[plant ? 1 : 0];
  if (!r || r.error) return ['the page did not open: ' + ((r && r.error) || '')];
  return r.step === 'category' ? [] : ['under Task the first step is ' + (r.step || 'none') + ', not Read / Answer / Use (category)'];
}
module.exports = { run, fail: 'under Task the first step is not what you do (Read / Answer / Use)', pass: 'under Task the first step is Read / Answer / Use, whatever the subjects hold', breaks: [{ what: 'the width test taken out', p: 'wide' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s)).then(r => { process.stdout.write(JSON.stringify(r), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
