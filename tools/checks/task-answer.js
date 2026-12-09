/* @family. — tools/checks/task-answer.js ONE WAY TO COMPLETE ANYTHING (owner.json: every task is answered). On a made-up child's page at
   Chess (a task that was once never done): its card has the one answer pill; "nope" and Submit keeps a wrong attempt, tried and not done;
   "Done" and Submit makes it done, its card still drawn and its box saying done; clearing it takes it back. Planted: chess's answer pill
   dropped, "done" not accepted, a wrong attempt counted as done. because: should.once */
'use strict';
const PLANTS = {
  nopill: t => t.replace("const taskOf_ = x => !!x && !learnAsk_(x) && (tickListed_(x) || !!(KINDS_()[x.kind] || {}).task || itemAct_(x) === 'tick');", "const taskOf_ = x => !!x && !learnAsk_(x) && (tickListed_(x) || itemAct_(x) === 'tick');"),
  nodone: t => t.replace("const TASK_RIGHT_ = v => /^(done|1)$/i.test(", "const TASK_RIGHT_ = v => /^(1)$/i.test("),
  wrongok: t => t.replace("LEARN.tried[t] = { typed: v, ink: '', given: v, ok: false, at: Date.now() };", "LEARN.tried[t] = { typed: v, ink: '', given: v, ok: null, at: Date.now() };"),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'child', at: '#kindLabel=Chess', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function' && typeof learnSubmit_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => {
    const x = stuffItemsBuild_().find(r => r.kind === 'chess'), t = x && learnKeyOf_(x);
    const html = x ? card_(x, null, false, [x], [x]) : '';
    const send = v => { const b = document.createElement('input'); b.dataset.task = '1'; b.dataset.k = t; b.value = v; learnSubmit_(b); return learnDone_(x, t); };
    const wrong = send('nope'), tried = !!LEARN.tried[t], right = send('Done'), shown = /value="done"/.test(card_(x, null, false, [x], [x])), back = send('');
    return { pill: !!t && html.indexOf('data-task=') !== -1, wrong, tried, right, shown, back };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'nopill', 'nodone', 'wrongok'];
function faults(read, plant) {
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  if (!g.pill) out.push('chess has no answer pill');
  if (g.wrong !== 0 || !g.tried) out.push('a wrong answer is not kept as tried and not done (' + g.wrong + ', ' + g.tried + ')');
  if (g.right !== 1 || !g.shown) out.push('"Done" and Submit does not make the task done and show it (' + g.right + ', ' + g.shown + ')');
  if (g.back !== 0) out.push('clearing the answer does not take it back');
  return out;
}
module.exports = {
  fail: 'a task is not completed by answering done in its one pill',
  pass: 'chess, like every task, is done by typing done and Submit; a wrong answer is kept, tried and not done',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'chess\'s answer pill dropped', p: 'nopill' }, { what: '"done" not accepted', p: 'nodone' }, { what: 'a wrong attempt counted as done', p: 'wrongok' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
