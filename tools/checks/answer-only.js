/* @family. — tools/checks/answer-only.js ANSWERING IS THE ONLY WAY TO COMPLETE (owner.json decisions, Tasks: every task is completed by
   answering): no tick action on the page (no `tick` in the actions, no `do: 'tick'` pill), and the one done write for a task
   (js/view.js taskAnswered_) is called only from Submit (js/learn.js learnSubmit_) and its own take-back. because: should.once */
'use strict';
function run(read, tracked, plant) {
  const js = tracked.filter(f => /^js\/[\w-]+\.js$/.test(f)), out = [];
  js.forEach(f => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t);
    if (/^\s*tick:\s*el\s*=>/m.test(t)) out.push(f + ': a tick action beside answering');
    if (/\bdo:\s*'tick'/.test(t)) out.push(f + ': a tick pill beside answering');
    (t.match(/.{0,80}\btaskAnswered_\(/g) || []).forEach(m => { if (!/function taskAnswered_\(|=> taskAnswered_\(|delete LEARN\.tried\[t\]; taskAnswered_\(/.test(m)) out.push(f + ': taskAnswered_ called outside Submit: ' + m.trim()); }); });
  return out;
}
module.exports = { run, fail: 'a task can be completed some way other than answering', pass: 'a task is completed only by answering (Submit "done")',
  breaks: [{ what: 'a tick action back', file: 'js/shell.js', edit: t => t.replace("  'card-tool':", "  tick: el => taskAnswered_(el.dataset.k),\n  'card-tool':") },
    { what: 'a tick pill', file: 'js/learn.js', edit: t => t + "\nconst P_ = () => pill_('x', { do: 'tick' });" }] };
