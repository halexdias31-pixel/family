/* @family. — tools/checks/syntax.js EVERY SCRIPT PARSES (owner, 4 Dec; a rule of tools/ci.js, Mark 2, 39): the site, its bundles, the backend
   and the tools. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
const BUNDLES = ['bundle/first.js', 'bundle/later.js', 'bundle/lazy.js'];
function run(text, tracked, plant) {
  const bad = [], files = plant ? Object.keys(plant.files) : tracked.filter(f => /^(js|backend|tools)\/.*\.(js|gs)$/.test(f)).concat(BUNDLES.filter(f => fs.existsSync(path.join(ROOT, f))));
  for (const f of files) {
    const src = (plant ? plant.files[f] : text(f)).replace(/^#!.*/, '');
    try { new vm.Script(/^(js|backend|bundle)\//.test(f) ? src : '(function (exports, require, module, __filename, __dirname) {' + src + '\n})', { filename: f }); }
    catch (e) { bad.push(f + ': ' + e.message); }
  }
  return bad;
}
module.exports = { run, breaks: [{ what: 'a stray brace', files: { 'js/x.js': 'function a() {' } }], fail: 'make every script parse', pass: 'every script parses' };
