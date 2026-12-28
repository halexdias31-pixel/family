/* @family. — tools/checks/ci-offline.js THE CHECKS NEVER WAIT ON THE OUTSIDE WORLD (6 Dec: one run's build spent 260 s reading council pages and
   Wikidata, and Checks hit its 6-minute limit): .github/workflows/checks.yml builds with GEN_KEEP=1, the committed outside facts standing,
   while pages.yml still reads them live for the site. because: should.now */
'use strict';
function faults(plant) {
  const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8'), out = [];
  let c = R('.github/workflows/checks.yml'); if (plant) c = c.replace("env: { GEN_KEEP: '1' }", '');
  const step = (c.split(/\n\s*- /).find(s => /tools\/build\.js --fast/.test(s)) || '');
  if (!/GEN_KEEP:\s*'1'/.test(step)) out.push('checks.yml builds with live outside reads (no GEN_KEEP=1 on its build step)');
  if (!/GEN_LIVE=1/.test(R('.github/workflows/pages.yml').split('\n').filter(l => /build\.js/.test(l)).join('\n'))) out.push('pages.yml no longer reads the outside facts live (GEN_LIVE=1 on its build)');
  if (!/process\.env\.GEN_LIVE !== '1'/.test(R('tools/gen.js'))) out.push('tools/gen.js reads the outside facts live on any build (a local build rewrites settings.json)');
  if (/GEN_KEEP/.test(R('.github/workflows/pages.yml').split('\n').filter(l => /build\.js/.test(l)).join('\n'))) out.push('pages.yml no longer reads the outside facts live');
  return out;
}
module.exports = { fail: 'Checks waits on outside sites', pass: 'Checks builds on the committed outside facts; the deploy reads them live', run: (t, tr, p) => faults(p), breaks: [{ what: 'GEN_KEEP dropped' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('ci-offline: ' + x)); console.log('ci-offline: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
