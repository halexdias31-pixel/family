/* @family. — tools/checks/one-client-id.js THE GOOGLE CLIENT ID HAS ONE HOME (owner, 6 Dec: fewer sources of truth; docs/ssot.md D2): the Ledger's
   config row, seeded blank by settings.json configSeeds and read by the backend (get-start.gs); no data file restates it. because: should.once */
'use strict';
function faults(plant) {
  const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
  const dir = path.join(ROOT, 'data/settings'), out = [];
  fs.readdirSync(dir).filter(f => f.endsWith('.json') && f !== 'settings.json').forEach(f => {
    let t = fs.readFileSync(path.join(dir, f), 'utf8'); if (plant && f === 'brand.json') t += '{"key": "google_client_id"}';
    if (/google_client_id/.test(t)) out.push('data/settings/' + f + ' restates google_client_id (its home is the config row, configSeeds)'); });
  const s = JSON.parse(fs.readFileSync(path.join(dir, 'settings.json'), 'utf8'));
  if (!(s.configSeeds.value || []).some(r => r[0] === 'google_client_id')) out.push('configSeeds no longer seeds google_client_id');
  return out;
}
module.exports = { fail: 'the Google client id is stated twice', pass: 'the Google client id lives in the config row alone', run: (t, tr, p) => faults(p), breaks: [{ what: 'restated in brand.json' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('one-client-id: ' + x)); console.log('one-client-id: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
