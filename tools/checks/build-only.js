/* @family. — tools/checks/build-only.js A BUILD-ONLY SETTING NEVER SHIPS (owner, 14 Dec): a settings.json entry marked `"site": false` (world data
   only the build reads) is left out of the one settings module each side loads (tools/cards-gen.js shipped: js/settings.js, backend/00-gen-settings.gs),
   and no page or backend file names it. Its break ships every entry. A rule of tools/ci.js. */
'use strict';
function run(text, tracked, plant) {
  const out = [], S = JSON.parse(text('data/settings/settings.json')), CG = require('../cards-gen.js');
  const only = Object.keys(S).filter(k => S[k] && S[k].site === false);
  const V = require('../lib/one-settings.js').values(), shipped = plant && plant.ship ? V : CG.shipped(V, S);
  only.filter(k => k in shipped).forEach(k => out.push(k + ' is build-only (site: false) but ships in the settings module'));
  if (!only.length) out.push('no entry is marked build-only: the rule has nothing to hold');
  (tracked || []).filter(f => /^(js\/[^/]+\.js|backend\/[^/]+\.gs)$/.test(f)).forEach(f => { const t = text(f).replace(require('../lib/gen.js').COMMENT_RE, '');
    only.forEach(k => { if (new RegExp('\\b' + k + '\\b').test(t)) out.push(f + ' reads ' + k + ', which is build-only (site: false)'); }); });
  return out;
}
module.exports = { run, breaks: [{ what: 'a build-only entry shipped', ship: true }],
  fail: 'a build-only setting reaches a page or the backend', pass: 'build-only settings stay in the build' };
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
  const tr = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(Boolean);
  const o = run(read, tr); o.forEach(x => console.error('build-only: ' + x)); const caught = module.exports.breaks.every(b => run(read, tr, b).length);
  console.log('build-only: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
