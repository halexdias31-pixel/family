/* @family. — tools/checks/look-count.js EVERYTHING LOOKS THE SAME (owner, 15 Dec): the distinct colours, font sizes, font weights, border
   radii, paddings and gaps the site's css rules and js inline styles use (tools/look-count.js, each var() resolved to :root) are at most
   tools/look-count.json `max`, look by look, and no fewer than it says (lower it as they fall). A rule of tools/ci.js. No colour has a hue (black and white only, owner 21 Dec). Planted: a new colour, a grey's hue,
   a new size, a new radius, a padding of its own. because: owner */
'use strict';
const L = require('../look-count.js');
function run(read, tracked, plant) {
  const files = (tracked || L.tracked()).filter(f => /^(css\/[^/]+\.css|js\/[^/]+\.js)$/.test(f)).concat(plant ? Object.keys(plant.files) : []);
  const all = L.count(plant ? f => (plant.files[f] != null ? plant.files[f] : read(f)) : read, [...new Set(files)]), r = all.counts, max = JSON.parse(read('tools/look-count.json')).max, out = [];
  Object.keys(max).forEach(c => { const n = r[c] || 0;
    if (n > max[c]) out.push(c + ': ' + n + ' distinct values, above the ' + max[c] + ' allowed (node tools/look-count.js --list): draw on a :root token already used');
    else if (!plant && n < max[c]) out.push(c + ': only ' + n + ' distinct values: lower tools/look-count.json ' + c + ' from ' + max[c] + ' to ' + n); });
  /* BLACK AND WHITE ONLY (owner, 21 Dec): every colour is a grey (red, green and blue the same), so no hue can come back */
  [...((all.by || {}).colour || [])].forEach(v => (String(v).match(/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl)a?\([^)]*\)/gi) || []).forEach(h => {
    const x = h[0] === '#' ? (h.length < 7 ? h.slice(1, 4).split('').map(c => c + c) : [h.slice(1, 3), h.slice(3, 5), h.slice(5, 7)]).map(c => parseInt(c, 16)) : /^hsl/i.test(h) ? null : h.replace(/[^\d.,\s]/g, '').split(/[,\s]+/).filter(Boolean).slice(0, 3).map(Number);
    if (!x || x[0] !== x[1] || x[1] !== x[2]) out.push('a colour with a hue: ' + h + ' (in ' + v + '): the site is black and white only (owner, 21 Dec)'); }));
  return out;
}
module.exports = { run, fail: 'the site uses more looks (colours, sizes, weights, radii, paddings, gaps) than the ratchet allows', pass: 'the looks only go down',
  breaks: [{ what: 'a new colour', files: { 'css/zz-plant.css': '.x { color: #123456; }' } }, { what: 'a hue', files: { 'css/zz-plant.css': '.x { color: color-mix(in srgb, #ff0000 10%, #000000); }' } }, { what: 'a new font size', files: { 'css/zz-plant.css': '.x { font-size: 13px; }' } },
    { what: 'a new radius', files: { 'css/zz-plant.css': '.x { border-radius: 3px; }' } }, { what: 'a padding of its own', files: { 'js/zz-plant.js': "const h = '<p style=\"padding:7px 9px\">x</p>';" } }] };
