/* @family. — tools/checks/settings-readers.js EVERY READER OF A DERIVED SETTING GETS THE WHOLE SHAPE (6 Dec: D4 left the school levels' stages to
   the build, and tools/content.js, which the weekly subjects workflow runs, read `levels.list[].stages[0]` from the raw file and threw on main).
   The tools that read settings.json levels outside the build load here as they do there (tools/content.js builds its table on load; the
   library schema reads the level table), and every level the site and the tools see has its stages. because: should.once */
'use strict';
const { spawnSync } = require('child_process'), path = require('path');
function faults(plant) {
  const ROOT = path.join(__dirname, '..', '..'), out = [];
  const pre = plant ? "const O = require('./tools/lib/one-settings.js'); O.deriveLevels = l => l;" : '';
  const code = pre + "const L = require('./tools/lib/one-settings.js').values().levels.list; const bad = L.filter(l => !Array.isArray(l.stages)).map(l => l.level);"
    + "if (bad.length) { console.error('no stages: ' + bad.join(', ')); process.exit(1); } require('./tools/content.js'); require('./tools/lib/library-schema.js');";
  const r = spawnSync(process.execPath, ['-e', code], { cwd: ROOT, encoding: 'utf8', timeout: 60000 });
  if (r.status !== 0) out.push('a reader of settings.json levels breaks: ' + String(r.stderr || r.stdout).split('\n').filter(Boolean).slice(0, 3).join(' | ').slice(0, 300));
  return out;
}
module.exports = { fail: 'a tool reads a setting in a shape it no longer has', pass: 'tools/content.js and the library schema load, every level with its stages',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the levels read raw, not derived' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('settings-readers: ' + x)); console.log('settings-readers: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
