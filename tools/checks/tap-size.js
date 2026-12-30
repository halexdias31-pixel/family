/* @family. — tools/checks/tap-size.js A TAG IS A FINGERTIP TALL TO TAP (coordinator, 30 Dec: card tags 22 px tall, their hit 31 px; Apple's Human
   Interface Guidelines: 44 pt). Read from css/*.css: the hit area every button and link reaches (css/020-base.css ::after, --tap-reach) is --tap
   tall, and --tap, worked out from --space, is at least TAP_LEAST px at a 16 px rem. Planted: --tap back to 4 spaces; the reach taken off. */
'use strict';
/* one CSS --space, in px at a 16 px rem (also tools/checks/card-lazy-draw.js) */
const spacePx = css => { const m = /--space:\s*([\d.]+)rem/.exec(css); return m ? +m[1] * 16 : 0; };
const TAP_LEAST = 44; /* px: Apple HIG's least tap target (44 pt at 1 pt a CSS px) */
function run(read, tracked, plant) { const p = plant && plant.p, out = [];
  let css = ['css/010-tokens.css', 'css/020-base.css'].map(f => read(f)).join('\n');
  if (p === 'small') css = css.replace(/--tap: calc\(var\(--space\) \* [\d.]+\);/, '--tap: calc(var(--space) * 4);');
  if (p === 'reach') css = css.replace('inset: var(--tap-reach) 0;', 'inset: 0;');
  const t = /--tap:\s*calc\(var\(--space\)\s*\*\s*([\d.]+)\)/.exec(css);
  const px = t ? spacePx(css) * +t[1] : 0;
  if (px < TAP_LEAST) out.push('a tag\'s hit area is ' + px + ' px tall, under a fingertip\'s ' + TAP_LEAST);
  if (!/button::after, a\[href\]::after \{[^}]*inset: var\(--tap-reach\)/.test(css)) out.push('buttons and links reach no hit area beyond their look');
  return out; }
module.exports = { run, spacePx, fail: 'a tag is too small to tap', pass: 'every tag is a fingertip (44 px) tall to tap, its look unchanged',
  breaks: [{ what: '--tap back to 32 px', p: 'small' }, { what: 'the reach taken off', p: 'reach' }] };
