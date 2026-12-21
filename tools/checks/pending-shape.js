/* @family. — tools/checks/pending-shape.js THE PENDING TAG LOOKS LIKE A TAG (owner, 13 Dec, approved: blank outlines of the same shape, gently
   pulsing; 21 Dec: "a few tiny dashed outlines and a black screen"): css .pill.pending keeps the tag's own edge style (solid, never dashed), a
   real width and a line's height, pulses, and js/view.js pending_ draws a row or two of them by default (8), the same at every step.
   Planted: a dashed edge; three outlines only. because: should.now+site.form */
'use strict';
function run(read, tracked, b) { const plant = b && b.p;
  const out = []; let css = read('css/030-card.css'), v = read('js/view.js');
  if (plant === 'dashed') css = css.replace('.pill.pending { color: transparent; border-style: solid;', '.pill.pending { color: transparent; border-style: dashed;');
  if (plant === 'few') v = v.replace('const pending_ = (n = 8) =>', 'const pending_ = (n = 3) =>');
  const r = (/\.pill\.pending\s*\{([^}]*)\}/.exec(css) || [])[1] || '';
  if (/dashed|dotted/.test(r) || !/border-style:\s*solid/.test(r)) out.push('the pending tag is not edged like a tag (solid)');
  if (!/width:/.test(r)) out.push('the pending tag has no tag width');
  if (!/animation:\s*pending/.test(r)) out.push('the pending tag does not pulse');
  if (!/\.pill\.pending::before\s*\{[^}]*content/.test(css)) out.push('the pending tag has no line height of its own (an empty, squashed outline)');
  const n = +((/const pending_ = \(n = (\d+)\)/.exec(v) || [])[1] || 0); if (n < 6) out.push('pending_ draws ' + n + ' outlines by default, not a row or two');
  return out;
}
module.exports = { run, fail: 'the pending placeholder does not look like a row of tags', pass: 'pending tags are tag-shaped, a row or two, pulsing', breaks: [{ what: 'a dashed edge', p: 'dashed' }, { what: 'three outlines only', p: 'few' }] };
