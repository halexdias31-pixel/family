/* @family. — tools/checks/settings-flat.js SHARED_SETTINGS HOLDS EACH ENTRY'S VALUE, NEVER THE ENTRY (live walk, iPhone 13, 26 Dec: New task
   promised "When, People, Link" after Enter and showed no box: js/sign.js read SHARED_SETTINGS.newTask.value.details, but the generated module
   (tools/cards-gen.js through tools/lib/one-settings.js values) already unwraps `value`, so the list was always empty; the backend's newTask and
   taskCreate reads and js/view.js switchOn_ were the same fault). No js/ or backend/ code reads `.value` off a SHARED_SETTINGS entry.
   Planted: the old newTask read put back. because: should.once */
'use strict';
const BAD = /SHARED_SETTINGS(?:\.[A-Za-z_$][\w$]*|\[[^\]]+\])\)?(?:\s*\|\|\s*\{\}\s*\)?)?\s*\.value\b/;
function run(read, tracked, plant) {
  const files = (tracked || []).filter(f => /^(js\/[^/]+\.js|backend\/[^/]+\.gs)$/.test(f) && !/settings\.js$|00-gen/.test(f));
  const out = [];
  files.forEach(f => { let s = read(f); if (plant && plant.p === 'old' && f === 'js/sign.js') s = s.replace('(SHARED_SETTINGS.newTask || {}).details', '((SHARED_SETTINGS.newTask || {}).value || {}).details');
    s.split('\n').forEach((l, i) => { if (BAD.test(l)) out.push(f + ':' + (i + 1) + ' reads .value off a SHARED_SETTINGS entry, which already holds the value'); }); });
  if (!files.length) out.push('no js/ or backend/ files to read');
  return out;
}
module.exports = { run, fail: 'code reads .value off a SHARED_SETTINGS entry (always empty)', pass: 'every SHARED_SETTINGS read takes the value as shipped',
  breaks: [{ what: 'the old newTask .value read put back', p: 'old' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), read = x => f.readFileSync(path.join(R, x), 'utf8');
  const tracked = require('child_process').execSync('git ls-files js backend', { cwd: R }).toString().split('\n').filter(Boolean);
  const o = run(read, tracked); o.forEach(x => console.error('settings-flat: ' + x)); const caught = module.exports.breaks.every(b => run(read, tracked, b).length);
  console.log('settings-flat: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
