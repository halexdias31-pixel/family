/* @family. — tools/checks/keys-private.js NO ANSWER IS SERVED (owner, 24 Dec: no key leaves the server; 26 Dec: data/gen/keys/*.json was on
   the public site): the one served list (tools/lib/served.js) leaves out data/gen/keys and data/facts.json; the deploy builds its list from it
   and scans its artifact (tools/artifact-answers.js), which fails on a made-up served file holding an `accept`; the backend reads a set's keys
   from its own Drive part (backend/gen-keys.gs), never the site. Planted: the keys served again; the scan blind; the backend reading the site. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
function faults(read, p) {
  const out = []; let srv = read('tools/lib/served.js'), yml = read('.github/workflows/pages.yml'), pm = read('backend/post-marks.gs'), lc = read('tools/live-check.js');
  if (p === 'live') lc = lc.replace('r.status !== 404', '!r.ok');
  if (p === 'served') srv = srv.replace('data\\/gen\\/keys\\/|', '');
  if (p === 'site') pm = pm.replace('keys = genKeysOf_(p)', "keys = read('data/gen/keys/' + p + '.json')");
  const m = { exports: {} }; new Function('module', 'require', srv)(m, require);
  const left = m.exports.served(['data/gen/keys/P-X.json', 'data/facts.json', 'data/gen/P-X.json', 'index.html']);
  if (left.some(f => /^data\/gen\/keys\/|^data\/facts\.json$/.test(f))) out.push('the served list carries answers: ' + left.join(', '));
  if (left.indexOf('data/gen/P-X.json') === -1) out.push('the served list drops a generated set\'s public words');
  if (!/node tools\/lib\/served\.js > \.\.\/served\.txt/.test(yml) || !/node tools\/artifact-answers\.js _site/.test(yml)) out.push('the deploy does not build its list from tools/lib/served.js and scan its artifact');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'keys-private-')); fs.mkdirSync(path.join(d, 'data', 'q'), { recursive: true });
  fs.writeFileSync(path.join(d, 'data', 'q', 'x.json'), JSON.stringify({ rows: [{ id: 'q:A', html: 'w', accept: p === 'blind' ? '' : '42' }] }));
  if (!require('../artifact-answers.js').scan(d).length) out.push('the artifact scan passes a served file holding an answer');
  /* THE KEYS FOLDER ITSELF, even holding no answer field the scan knows, fails the artifact */
  fs.mkdirSync(path.join(d, 'data', 'gen', p === 'dir' ? 'kept' : 'keys'), { recursive: true }); fs.writeFileSync(path.join(d, 'data', 'gen', p === 'dir' ? 'kept' : 'keys', 'P-X.json'), '{}');
  const KEYS = 'data/gen/keys/';
  if (!require('../artifact-answers.js').scan(d).some(x => x.indexOf(KEYS.slice(0, -1)) !== -1)) out.push('the artifact scan passes a served data/gen/keys folder');
  /* LIVE: a generated set's keys path must answer 404 itself (tools/live-check.js), not merely "not ok" */
  if (!/r\.status !== 404/.test(lc) || lc.indexOf("'" + KEYS + "'") === -1) out.push('the live check does not require 404 for a generated set\'s keys path');
  fs.rmSync(d, { recursive: true, force: true });
  if (/data\/gen\/keys\//.test(pm.slice(pm.indexOf('function marksGenSet_'), pm.indexOf('\n}\n', pm.indexOf('function marksGenSet_'))))) out.push('the backend reads a generated set\'s keys from the site');
  return out;
}
module.exports = { fail: 'an answer is served by the site', pass: 'no answer is served: keys kept by the backend alone, the artifact scanned',
  run: (read, tr, p) => faults(read, p && p.p), breaks: [{ what: 'the keys served again', p: 'served' }, { what: 'the scan blind', p: 'blind' }, { what: 'the backend reading the site', p: 'site' }, { what: 'the keys folder not caught', p: 'dir' }, { what: 'the live keys path not held to 404', p: 'live' }] };
if (require.main === module) { const read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'), f = faults(read); f.forEach(x => console.error('keys-private: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(read, b.p).length); miss.forEach(b => console.error('keys-private: planted break not caught: ' + b.what));
  console.log('keys-private: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
