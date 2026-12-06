/* @family. — tools/checks/science-budget.js THE SCIENCE FETCH KEEPS ITS TIME BUDGET (6 Dec: the weekly subjects run was cancelled at 20 minutes
   in it): with its budget already spent, tools/gen/science-tables.js fetches nothing, writes no table half, says so and ends well, and every
   table under data/science stays byte for byte as it was. Offline: a spent budget asks no network. because: should.now */
'use strict';
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path'), crypto = require('crypto');
function faults(plant) {
  const ROOT = path.join(__dirname, '..', '..'), DIR = path.join(ROOT, 'data/science'), out = [];
  const hash = () => fs.readdirSync(DIR).sort().map(f => f + ':' + crypto.createHash('sha256').update(fs.readFileSync(path.join(DIR, f))).digest('hex')).join(' ');
  const before = hash(), card = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).sources['world:wikidata'].gen['data/science/*.json'];
  const c = Object.assign({}, card, { refresh: true });
  const code = (plant ? "const cp = require('child_process'); cp.execFileSync = () => { throw new Error('no network'); };" : '')
    + "const shape = require('./tools/gen/science-tables.js'); shape(" + JSON.stringify(c) + ");";
  const r = spawnSync(process.execPath, ['-e', code], { cwd: ROOT, encoding: 'utf8', timeout: 60000, env: Object.assign({}, process.env, { SCIENCE_BUDGET_S: plant ? '600' : '0' }) });
  if (r.status !== 0) out.push('the science fetch failed when its budget was spent: ' + String(r.stderr).slice(0, 200));
  if (!/time budget spent/.test(r.stdout)) out.push('the science fetch did not say its budget was spent');
  const after = hash(); if (after !== before) { out.push('a science table changed while nothing could be fetched'); spawnSync('git', ['checkout', '--', 'data/science'], { cwd: ROOT }); }
  return out;
}
module.exports = { fail: 'the science fetch overruns or half-writes a table', pass: 'with its budget spent the science fetch writes nothing and ends well',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'a fetch that fails, not a budget spent (a table written empty)' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('science-budget: ' + x)); console.log('science-budget: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
