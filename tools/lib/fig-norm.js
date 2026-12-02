/* @family. — tools/lib/fig-norm.js ONE LOOK FOR EVERY DIAGRAM (owner, 30 Nov): every figure, imported or generated, gets its line, its text
   and its emphasis from the site's base facts when it is made, never by hand. A figure is drawn at most --pic-w wide; in its own units
   (its viewBox width V) one screen px at that width is V / picW. So:
     a line          = 1 px (the site's thin line, a 1px rule) -> V / picW units;
     an emphasis     = 2 thin lines (any stroke wider than 1.4 x the figure's own median was an emphasis);
     every text      = --legible at the narrowest figure (FIG_PANE_W, 288px): legible x picW / 288 px at full width;
     every bold      = one weight, 700.
   Coordinates stay as drawn: a drawn answer's key and every saved answer are in the figure's own units (js/find-pad.js padGrid_).
   Idempotent: a normalised figure carries data-norm="1". */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
let BASE = null;
function base() {
  if (BASE) return BASE;
  const css = require('./css-src.js').cssSrc();
  const num = k => { const m = css.match(new RegExp('--' + k + ':\\s*([\\d.]+)')); if (!m) throw new Error('style.css has no --' + k); return +m[1]; };
  const ref = (css.match(/--pic-w:\s*var\(--u(m?\d+)\)/) || [])[1];
  const step = ref ? (ref[0] === 'm' ? -+ref.slice(1) : +ref) : NaN;
  /* THE NARROWEST PANE (288px: a 320px phone less its two 16px gutters), held here since the figure code that named it went (1 Dec). because: word:child+word:become (should asks that a child taught grows as much as possible) */
  const pane = 320 - 2 * 16;
  BASE = { picW: 16 * Math.pow(num('ratio'), step), legible: num('legible'), pane };
  if (!(BASE.picW > 0 && BASE.pane > 0)) throw new Error('fig-norm: cannot read --pic-w or FIG_PANE_W');
  return BASE;
}
const r3 = x => +x.toFixed(3);
function norm(svg) {
  const s = String(svg || '');
  if (!/^\s*<svg\b/i.test(s) || /^\s*<svg\b[^>]*\bdata-norm="1"/i.test(s)) return s;
  const vb = (s.match(/^\s*<svg\b[^>]*\bviewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)/i) || [])[1];
  if (!vb) return s;
  const B = base(), px = +vb / B.picW;
  const widths = [];
  s.replace(/stroke-width(?:="|:\s*)([\d.]+)/g, (m, v) => { widths.push(+v); return m; });
  const med = widths.length ? widths.slice().sort((a, b) => a - b)[widths.length >> 1] : 1;
  const thin = r3(px), emph = r3(2 * px), text = r3(B.legible * B.picW / B.pane * px);
  let out = s
    .replace(/stroke-width(="|:\s*)([\d.]+)/g, (m, sep, v) => 'stroke-width' + sep + (+v > 1.4 * med ? emph : thin))
    .replace(/font-size(="|:\s*)([\d.]+)(px)?/g, (m, sep) => 'font-size' + sep + text)
    .replace(/font-weight(="|:\s*)(\d{3}|bold|bolder)/g, (m, sep, w) => 'font-weight' + sep + (w === 'bold' || w === 'bolder' || +w >= 600 ? '700' : '400'));
  /* the defaults a figure left unsaid are the same facts: its lines thin, its text the one size */
  const root = (out.match(/^\s*<svg\b[^>]*>/i) || [''])[0];
  const add = ' data-norm="1"' + (/\sstroke-width=/.test(root) ? '' : ' stroke-width="' + thin + '"') + (/\sfont-size=/.test(root) ? '' : ' font-size="' + text + '"');
  out = out.replace(/^(\s*<svg\b)/i, '$1' + add);
  return out;
}
module.exports = { norm, base };
