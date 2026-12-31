/* @family. — tools/checks/tap-size.js A TAG IS A FINGERTIP TALL TO TAP (coordinator, 30 Dec: card tags 22 px tall, their hit 31 px; Apple's Human
   Interface Guidelines: 44 pt). Read from css/*.css: the hit area every button and link reaches (css/020-base.css ::after, --tap-reach) is --tap
   tall and wide on every side (31 Dec: a symbol tag, ◁ ✐ ◉ ↗ @ +, was ~24 px wide to tap), and --tap, worked out from --space, is at least
   TAP_LEAST px at a 16 px rem. Planted: --tap back to 4 spaces; the reach taken off; the reach only above and below. */
'use strict';
/* one CSS --space, in px at a 16 px rem (also tools/checks/card-lazy-draw.js) */
const spacePx = css => { const m = /--space:\s*([\d.]+)rem/.exec(css); return m ? +m[1] * 16 : 0; };
const TAP_LEAST = 44; /* px: Apple HIG's least tap target (44 pt at 1 pt a CSS px) */
function run(read, tracked, plant) { const p = plant && plant.p, out = [];
  let css = ['css/010-tokens.css', 'css/020-base.css'].map(f => read(f)).join('\n');
  if (p === 'small') css = css.replace(/--tap: calc\(var\(--space\) \* [\d.]+\);/, '--tap: calc(var(--space) * 4);');
  if (p === 'reach') css = css.replace('inset: var(--tap-reach);', 'inset: 0;');
  if (p === 'tall') css = css.replace('inset: var(--tap-reach);', 'inset: var(--tap-reach) 0;');
  const t = /--tap:\s*calc\(var\(--space\)\s*\*\s*([\d.]+)\)/.exec(css);
  const px = t ? spacePx(css) * +t[1] : 0;
  if (px < TAP_LEAST) out.push('a tag\'s hit area is ' + px + ' px tall, under a fingertip\'s ' + TAP_LEAST);
  const reach = /button::after, a\[href\]::after \{[^}]*inset: ([^;]*);/.exec(css);
  if (!reach || !/^var\(--tap-reach\)/.test(reach[1])) out.push('buttons and links reach no hit area beyond their look');
  else if (reach[1].trim() !== 'var(--tap-reach)') out.push('a narrow tag (a symbol: ◁ ✐ ◉ ↗ @ +) is under a fingertip wide to tap: its reach is only above and below (' + reach[1] + ')');
  if (!/--tap-reach:\s*min\(0%, calc\(50% - var\(--tap\) \/ 2\)\)/.test(css)) out.push('--tap-reach no longer reaches a tag out to --tap round its centre');
  return out; }
module.exports = { run, spacePx, fail: 'a tag is too small to tap', pass: 'every tag is a fingertip (44 × 44 px) to tap, its look unchanged',
  breaks: [{ what: '--tap back to 32 px', p: 'small' }, { what: 'the reach taken off', p: 'reach' }, { what: 'the reach only above and below', p: 'tall' }] };
