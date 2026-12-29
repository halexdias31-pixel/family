/* @family. — tools/checks/task-answer.js ONE WAY TO COMPLETE ANYTHING (owner.json: every task is answered). On a made-up child's page at
   the first task to do at Task › Use (chess until 29 Dec, when a game stopped being marked): its card has the one answer pill; "nope" and Submit is a message kept under it (owner, 9 Dec: the one pill), not done and not tried;
   "Done" and Submit makes it done, its card still drawn and its box saying done; clearing it takes it back. Planted: the task's answer pill
   dropped, "done" not accepted, a wrong attempt counted as done. because: should.once */
'use strict';
const PLANTS = {
  nopill: t => t.replace("const taskAct_ = x => (x && learnAsk_(x) ? 'answer' : 'tick');", "const taskAct_ = x => (x && learnAsk_(x) ? 'answer' : 'read');"),
  nodone: t => t.replace("const TASK_RIGHT_ = v => outcomeOf_(v).verdict === 'right';", "const TASK_RIGHT_ = v => /^(1)$/i.test(v);"),
  wrongok: t => t.replace("(ENTRY_HOLD[b] = ENTRY_HOLD[b] || []).push(e);", "(ENTRY_HOLD[b] = ENTRY_HOLD[b] || []).push(e); LEARN.tried[t] = { typed: v, ink: '', given: v, ok: null, at: 1 };"),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'child', at: '#type=Task&category=Use', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function' && typeof learnSubmit_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => {
    const x = stuffTasksBuild_().find(r => typeof taskOf_ === 'function' && taskOf_(r)), t = x && learnKeyOf_(x); /* the first task to do (a game or a tool is never marked: owner, 29 Dec) */
    const html = x ? card_(x, null, false, [x], [x]) : '';
    const send = v => { const b = document.createElement('input'); b.dataset.task = '1'; b.dataset.k = t; b.value = v; learnSubmit_(b); return learnDone_(x, t); };
    const wrong = send('nope'), tried = !LEARN.tried[t] && entriesOf_(x).some(e => e.words === 'nope'), right = send('Done'), shown = /data-f="got"[^>]*>1</.test(card_(x, null, false, [x], [x])) /* done is the mark "1 · of 1" (owner, 13 Dec: the tag is empty) */, back = send('');
    return { pill: !!t && html.indexOf('data-task=') !== -1, wrong, tried, right, shown, back };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'nopill', 'nodone', 'wrongok'];
function faults(read, plant) {
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  if (!g.pill) out.push('the first task to do has no answer pill');
  if (g.wrong !== 0 || !g.tried) out.push('a message (not "done") is not kept under the task, or it counts as tried or done (' + g.wrong + ', ' + g.tried + ')');
  if (g.right !== 1 || !g.shown) out.push('"Done" and Submit does not make the task done and show it (' + g.right + ', ' + g.shown + ')');
  if (g.back !== 0) out.push('clearing the answer does not take it back');
  return out;
}
module.exports = {
  fail: 'a task is not completed by answering done in its one pill',
  pass: 'every task to do is done by typing done and Submit; anything else typed is a message kept under it, not done',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the task\'s answer pill dropped', p: 'nopill' }, { what: '"done" not accepted', p: 'nodone' }, { what: 'a message counted as done', p: 'wrongok' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
