/* @family. — tools/checks/topic-steps.js TOPICS NEST AS THE WEB NESTS, A SET IS A SET, ITS PARTS COME AFTER IT (owner, 22 Dec: Task › Maths ›
   KS4 › @family offered "Any paper" over ~80 sets, then "out of" before the question). On the page, as a guest, Task › Questions › Maths ›
   @family › KS4, then Geometry and measures › Mensuration and calculation (several sets) and "Does not matter" on each other step until a set is chosen: the steps asked are recorded in order, and
     TOPIC: the topic is asked, then the sub-topic, both before the set (tools/lib/qgen.js topicPath, the web's own headings);
     SET: the step that picks one is the detail `set`, said "Set" (never "Paper", for any source);
     PARTS AFTER: out of (marks), which differs from set to set, is never asked before the set (question or mark scheme, the same in every set, is a view and may come first) (js/view.js nextStepsNow_ within: a part's detail after its whole);
     NO TIER: no @family set carries a tier, so no tier step is asked on its path (a UK view only);
     YOUR MARK: one step from the viewer's latest attempt (Unanswered while untried, Can not be marked yet, None, Some, All); the raw got is no step.
   Planted: web topics never a step again; the part rule gone. because: owner, site.form */
'use strict';
const PLANTS = {
  web: t => t.replace('const stepNot_ = f => !!f && (f.step === false || (', 'const stepNot_ = f => !!f && (f.step === false || !!f.web || ('),
  part: t => t.replace('|| (heads.has(g.detail) && !g.under && !heads.has(f.detail) && !f.under && within(g, f))', ''),
};
async function walk(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#_guest=1', js: PLANTS[plant], ready: () => typeof paint === 'function' && typeof TASK_KINDS === 'object' && !!document.querySelector('#s-stuff'), timeout: 120000 });
  await SB.settled(pg);
  const row = () => pg.evaluate(() => { const bs = [...document.querySelectorAll('#s-stuff [data-do="filter"]')];
    return { f: [...new Set(bs.map(b => b.dataset.f))], v: bs.map(b => b.dataset.v), say: bs.map(b => b.textContent.trim()), chosen: STUFF.filters.map(x => x.detail) }; });
  const tap = (v, f) => pg.evaluate(([v, f]) => { const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]')].find(b => (b.dataset.v === v || b.textContent.trim() === v) && (!f || b.dataset.f === f)); if (b) b.click(); return !!b; }, [v, f]);
  const asked = [], left = ['Task', 'Questions', 'Maths', '@family', 'KS4'];
  let label = null;
  for (let k = 0; k < 30; k++) { await SB.settled(pg); const r = await row(); if (!r.f.length) break;
    r.f.forEach(f => { if (asked.indexOf(f) === -1) asked.push(f); });
    if (r.chosen.indexOf('set') !== -1) break;
    const i = left.findIndex(v => r.say.indexOf(v) !== -1 || r.v.indexOf(v) !== -1);
    if (i !== -1) { await tap(left.splice(i, 1)[0]); continue; }
    if (left.length) { if (r.f[0] === 'set' || r.v.indexOf('∗') === -1) break; await tap('∗', r.f[0]); continue; } /* a step before the next one walked (a set with no key stage makes the derived level general): Does not matter */
    if (r.f[0] === 'set') { label = await pg.evaluate(() => (typeof label_ === 'function' ? label_('task', 'set') : null)); const first = r.v.find(v => v !== '∗'); await tap(first, 'set'); continue; }
    if (r.f[0] === 'topic' || r.f[0] === 'subTopic') { { const want = ['Geometry and measures', 'Mensuration and calculation'].find(v => r.v.indexOf(v) !== -1); await tap(want || r.v.find(v => v !== '∗'), r.f[0]); } continue; } /* a real topic with sub-topics (geometry's: vectors, mensuration, properties), so they are asked */
    await tap('∗', r.f[0]); }
  /* YOUR MARK: a step of its own, said from the viewer's attempt (here untried: Unanswered, owner 22 Dec); the raw got is never a step */
  const mark = await pg.evaluate(() => { const T = joinedOf_(keptKept_(screenAll_())), x = T.find(t => t.kind === 'task' && t.marks) || T[0], f = detailDef_('yourMark');
    return { has: !!f, says: f && x ? detailOwn_(f, x) : [], want: x && cardScore_(x).of ? [sayRaw_({ w: 'mark-unanswered' })] : [], gotStep: !stepNot_(detailDef_('got')) }; });
  /* A PART AFTER ITS WHOLE, ON MADE-UP CARDS: six sets of four questions (a number under each set), each worth 1 to 3 marks in its own mix;
     marks split into fewer groups than sets, so only the part rule asks the set first. */
  const whole = await pg.evaluate(() => { const items = [];
    for (let s = 0; s < 6; s++) for (let q = 1; q <= 4; q++) items.push({ id: 'W' + items.length, kind: 'wkind', wSet: 'Set ' + s, wNum: String(q), wMarks: 'of ' + (1 + ((s + q) % (s % 2 ? 2 : 3))) });
    TASK_KINDS.steps.push({ detail: 'wSet' }, { detail: 'wNum', under: 'wSet' }, { detail: 'wMarks' });
    const was = STUFF.filters; STUFF.filters = []; const r = nextStepsNow_(items); STUFF.filters = was; TASK_KINDS.steps.splice(-3, 3);
    return ((r[0] || [])[0] || {}).step ? r[0][0].step.detail : 'nothing'; });
  await pg.close(); SB.closeAll && SB.closeAll();
  return { asked, left, label, mark, whole };
}
function faults(plant) { const out = [];
  const ins = [{ plant: '' }].concat(Object.keys(PLANTS).map(p => ({ plant: p }))), all = require('../lib/site-browser.js').pages(__filename, ins);
  const r = all[plant ? Object.keys(PLANTS).indexOf(plant) + 1 : 0];
  if (!r || r.error) return ['the page did not open: ' + ((r && r.error) || '')];
  if (r.left.length) return ['the walk never reached ' + r.left.join(' › ') + ' (asked: ' + r.asked.join(', ') + ')'];
  const at = d => r.asked.indexOf(d), set = at('set');
  if (set === -1) out.push('no set step was asked (asked: ' + r.asked.join(', ') + ')');
  if (at('topic') === -1 || at('topic') > set) out.push('the topic is not asked before the set (asked: ' + r.asked.join(', ') + ')');
  if (at('subTopic') === -1 || at('subTopic') < at('topic') || at('subTopic') > set) out.push('the sub-topic is not asked between the topic and the set (asked: ' + r.asked.join(', ') + ')');
  if (r.whole !== 'wSet') out.push('on made-up cards, ' + r.whole + ' is asked before the set that holds its values');
  ['outOf'].forEach(d => { if (at(d) !== -1 && at(d) < set) out.push(d + ', a detail of each question, is asked before the set (asked: ' + r.asked.join(', ') + ')'); });
  if (at('tier') !== -1) out.push('a tier step was asked on an @family path');
  if (r.asked.some(d => /paper(Id)?$/i.test(d))) out.push('a step is named for a paper: ' + r.asked.join(', '));
  if (r.label != null && !/^set$/i.test(String(r.label))) out.push('the set step is said "' + r.label + '", not "Set"');
  if (!r.mark || !r.mark.has) out.push('no Your mark step is declared');
  else if (JSON.stringify(r.mark.says) !== JSON.stringify(r.mark.want)) out.push('an untried question\'s mark is said ' + JSON.stringify(r.mark.says) + ', not ' + JSON.stringify(r.mark.want));
  if (r.mark && r.mark.gotStep) out.push('the raw mark got is a Finder step (it stays on the card)');
  return out;
}
module.exports = { run: (read, tr, b) => faults(b && typeof b === 'object' ? b.plant : b),
  fail: 'an @family maths path does not ask topic › sub-topic before its set, names the set step otherwise, or asks out of before the set',
  pass: 'Task › Maths › @family › KS4 asks topic, then sub-topic, then the set (said Set), and out of only after it',
  breaks: [
    { what: 'web topics never a step', plant: 'web' },
    { what: 'a part\'s detail asked before its whole', plant: 'part' },
  ] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => walk(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('topic-steps: ' + x));
  const caught = module.exports.breaks.map(b => [b.what, faults(b.plant).length > 0]); caught.forEach(([w, c]) => { if (!c) console.error('topic-steps: a planted break was not caught: ' + w); });
  const ok = !f.length && caught.every(c => c[1]); console.log('topic-steps: ' + (ok ? module.exports.pass : 'FAIL')); process.exit(ok ? 0 : 1); }
