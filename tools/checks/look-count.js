/* @family. — tools/checks/look-count.js EVERYTHING LOOKS THE SAME (owner, 15 Dec): the distinct colours, font sizes, font weights, border
   radii, paddings and gaps the site's css rules and js inline styles use (tools/look-count.js, each var() resolved to :root) are at most
   tools/look-count.json `max`, look by look, and no fewer than it says (lower it as they fall). A rule of tools/ci.js. Planted: a new colour,
   a new size, a new radius, a padding of its own. because: owner */
'use strict';
const L = require('../look-count.js');
function run(read, tracked, plant) {
  const files = (tracked || L.tracked()).filter(f => /^(css\/[^/]+\.css|js\/[^/]+\.js)$/.test(f)).concat(plant ? Object.keys(plant.files) : []);
  const r = L.count(plant ? f => (plant.files[f] != null ? plant.files[f] : read(f)) : read, [...new Set(files)]).counts, max = JSON.parse(read('tools/look-count.json')).max, out = [];
  Object.keys(max).forEach(c => { const n = r[c] || 0;
    if (n > max[c]) out.push(c + ': ' + n + ' distinct values, above the ' + max[c] + ' allowed (node tools/look-count.js --list): draw on a :root token already used');
    else if (!plant && n < max[c]) out.push(c + ': only ' + n + ' distinct values: lower tools/look-count.json ' + c + ' from ' + max[c] + ' to ' + n); });
  return out;
}
module.exports = { run, fail: 'the site uses more looks (colours, sizes, weights, radii, paddings, gaps) than the ratchet allows', pass: 'the looks only go down',
  breaks: [{ what: 'a new colour', files: { 'css/zz-plant.css': '.x { color: #123456; }' } }, { what: 'a new font size', files: { 'css/zz-plant.css': '.x { font-size: 13px; }' } },
    { what: 'a new radius', files: { 'css/zz-plant.css': '.x { border-radius: 3px; }' } }, { what: 'a padding of its own', files: { 'js/zz-plant.js': "const h = '<p style=\"padding:7px 9px\">x</p>';" } }] };
