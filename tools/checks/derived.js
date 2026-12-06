/* @family. — tools/checks/derived.js EVERY LOOK DERIVED (owner, 6 Dec: "a minimal look where everything is derived, with no arbitrary values"):
   a literal length (px, rem, em) or colour (#hex, rgb(), hsl()) in css/*.css stands only as a ROOT token in css/010-tokens.css (the one unit,
   the word size, a fingertip, a hair, the column, the page, the fill's hue, the brightest ink, a lesson's hue, the scale's ratio); every other
   size, space, radius, type step and colour is calc() or color-mix() of those. A rule of tools/ci.js. */
'use strict';
const ROOTS = ['--space', '--fs-text', '--target', '--hair', '--measure', '--dark', '--light', '--hue-1', '--fill-dark', '--fill-light', '--lesson-hue', '--ratio'];
const LIT = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(|(?:^|[^\w.-])\d*\.?\d+(?:px|rem|em)\b/;
function run(text, tracked, plant) {
  const files = plant ? plant.files : null, bad = [];
  (files ? Object.keys(files) : tracked).filter(f => /^css\/[^/]+\.css$/.test(f)).forEach(f => {
    let t = ''; try { t = files ? files[f] : text(f); } catch (e) { return; }
    t = t.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/env\([^)]*\)/g, 'env()');
    t.split('\n').forEach((line, i) => line.split(';').forEach(d => {
      const m = /^\s*(?:[^{]*\{)?\s*(--[\w-]+)\s*:/.exec(d);
      if (m && ROOTS.indexOf(m[1]) !== -1) return;
      if (LIT.test(d.replace(/^[^{]*\{/, ''))) bad.push(f + ':' + (i + 1) + ' a literal value, not derived from the root tokens: ' + d.trim().slice(0, 80));
    }));
  });
  return bad;
}
module.exports = { run, breaks: [{ what: 'a hand-picked colour', files: { 'css/x.css': '.a { color: #123456; }' } }, { what: 'a one-off size', files: { 'css/x.css': ':root { --gap-2: 13px; }' } }],
  fail: 'derive the value from the root tokens (calc of --space, color-mix of --act/--bg)', pass: 'every size and colour derived from the root tokens' };
