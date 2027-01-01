/* @family. — tools/checks/fig-need-kept.js WHAT A TEXT NAMES IS KEPT BY THE TEXT (1 Jan, rig on the Finder's steps: each slice that came
   re-read every question's words for a named figure, the top self time of a step's tap). js/shared-lost.js figNeedOf_ keeps its answer by the
   text and its ask (pts); proved the same as asking afresh (figNeedNow_) for made-up words and every question's words this machine holds,
   asked twice over in a shuffled order, both asks, and across the limit that lets the kept go. Planted: one keeping for both asks (a text named
   by its points alone would answer the other ask's answer); the limit never letting go (kept for ever). because: should.now */
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path');
const MADE_UP = ['<p>In triangle <i>ABC</i>, work out the length of <i>AC</i>.</p>', '<p>Use the diagram below.</p>', '<p>Give a reason why a tree diagram is not the best method to use.</p>',
  '<p>8 cm</p><p>28°</p><p>Work out x.</p>', '<p>Write 0.25 as a fraction.</p>', '', '<p>The line <i>PQ</i> has length 6 cm.</p>'];
const PLANTS = { shared: ['FIG_NEED_[pts ? 1 : 0]', 'FIG_NEED_[0]'], forever: ['if (M.size >= FIG_NEED_MAX_) M.clear();', ''] };
function texts() { /* every question's words this machine holds (none on CI but the made-up: the rule still runs on those) */
  const out = MADE_UP.slice(); try { const q = JSON.parse(fs.readFileSync(path.join(__dirname, '../../data/questions.json'), 'utf8'));
    (Array.isArray(q) ? q : Object.values(q.rows || q)).slice(0, 4000).forEach(r => { if (r && typeof r.html === 'string') out.push(r.html); }); } catch (e) { /* none here */ }
  return out; }
function run(read, tracked, plant) {
  let src = read('js/shared-lost.js'); const p = plant && plant.p, out = [];
  if (p) { const [a, b] = PLANTS[p], to = src.replace(a, b); if (to === src) return ['plant ' + p + ' found nothing to change']; src = to; }
  const box = {}; try { vm.runInNewContext(src + '\nthis.kept = figNeedOf_; this.now = figNeedNow_; this.K = FIG_NEED_;', box); } catch (e) { return ['js/shared-lost.js does not load: ' + e.message]; }
  const T = texts(), order = T.concat(T.slice().reverse(), T), wrong = [];
  order.forEach(t => [true, false].forEach(pts => { if (box.kept(t, pts) !== box.now(t, pts) && wrong.length < 3) wrong.push((pts ? 'points ' : 'named ') + JSON.stringify(t.slice(0, 60))); }));
  if (wrong.length) out.push('a kept answer differs from asking afresh: ' + wrong.join('; '));
  if (!box.kept(MADE_UP[0], true) || box.kept(MADE_UP[0], false)) out.push('a figure asked by its labelled points alone is not told apart from one named');
  /* THE LIMIT LETS THE KEPT GO: past it, what is kept starts again, never grows for ever */
  const n0 = box.K[1].size; for (let i = 0; i < 70000 && box.K[1].size >= n0 - 1; i++) box.kept('<p>made-up ' + i + '</p>', true);
  if (box.K[1].size > 6e4) out.push('the kept answers grew past their limit (' + box.K[1].size + ')');
  return out;
}
module.exports = { run, fail: 'a kept figure answer differs from asking afresh, or grows for ever', pass: 'what a text names is kept by the text and its ask, the same as asked afresh, within its limit',
  breaks: [{ what: 'one keeping for both asks', p: 'shared' }, { what: 'kept for ever', p: 'forever' }] };
if (require.main === module) { const read = x => fs.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('fig-need-kept: ' + x)); const caught = module.exports.breaks.map(b => [b.what, run(read, null, b)]);
  caught.forEach(([w, r]) => console.log('  break ' + w + ': ' + (r.length ? 'caught' : 'MISSED')));
  console.log('fig-need-kept: ' + (o.length || caught.some(c => !c[1].length) ? 'FAIL' : module.exports.pass)); process.exit(o.length ? 1 : 0); }
