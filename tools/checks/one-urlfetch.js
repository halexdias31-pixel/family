/* @family. — tools/checks/one-urlfetch.js ONE WAY OUT (stability refactor: one fetch path, the backend's half of one-fetch.js): only
   backend/fetch-site.gs names UrlFetchApp (urlFetch_, urlFetchAll_); every other file asks through them. items.gs is waited on (WAIT: its
   owner's work is open on that file) and may only stay as it is. Planted: a file calling UrlFetchApp itself. because: should.once */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), HOME = 'fetch-site.gs', WAIT = { 'items.gs': 1 };
function faults(plant) {
  const dir = path.join(ROOT, 'backend'), out = [];
  fs.readdirSync(dir).filter(f => f.endsWith('.gs')).sort().forEach(f => {
    let s = fs.readFileSync(path.join(dir, f), 'utf8'); if (plant && plant.file === f) s += '\n' + plant.add + '\n';
    if (f === HOME) return;
    const n = s.split('\n').filter(l => !require('./one-fetch.js').isComment(l) && /UrlFetchApp\s*\./.test(l)).length;
    if (n > (WAIT[f] || 0)) out.push('backend/' + f + ' calls UrlFetchApp ' + n + ' time(s); ask through fetch-site.gs urlFetch_ / urlFetchAll_');
  });
  if (!/function urlFetch_\(/.test(fs.readFileSync(path.join(dir, HOME), 'utf8'))) out.push('fetch-site.gs has no urlFetch_');
  return out;
}
module.exports = { fail: 'the backend reaches the network outside urlFetch_', pass: 'every outside call goes through fetch-site.gs',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'a file calling UrlFetchApp itself', file: 'sms.gs', add: "function plantedOut_() { return UrlFetchApp.fetch('https://example.invalid/'); }" },
    { what: 'one more in the waited-on file', file: 'items.gs', add: 'const plantedAll_ = () => UrlFetchApp.fetchAll([]);' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('one-urlfetch: ' + x)); console.log('one-urlfetch: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
