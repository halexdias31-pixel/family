/* @family. — tools/checks/rel-gone.js RELATIONS' OLD ROWS GONE (owner, 9 Dec: every account is the same): no backend or site code reads a
   report or application row again. A family link is back for one thing only (owner, 22 Dec: a child's account links to its parents, the link's
   only effect sharing the child's tasks; tools/checks/sign-up.js). Planted: a report read again. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
const GONE = ['report', 'application'];
function named(read, plant) {
  const out = [], strip = t => t.replace(require('../lib/gen.js').COMMENT_RE, ' ');
  const RE = new RegExp('\\b(?:readKind_|taskRows_|storeImg_|storeEvents_)\\([^)]*[\'"](?:' + GONE.join('|') + ')[\'"]');
  const files = fs.readdirSync(path.join(ROOT, 'backend')).filter(f => f.endsWith('.gs') && !/^access-job/.test(f) && f !== 'constants.gs' && f !== 'cards-gen.gs').map(f => 'backend/' + f)
    .concat(fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && f !== 'core.js' && f !== 'kinds.js').map(f => 'js/' + f));
  files.forEach(f => { let t = read(f); if (plant && plant.file === f) t += plant.put; const m = strip(t).match(RE); if (m) out.push(f + ' reads ' + m[0] + ' again'); });
  return out;
}
module.exports = { GONE, fail: 'code reads report or application rows again', pass: 'no code reads report or application rows',
  run: (t, tr, p) => named(t, p),
  breaks: [{ what: 'a report read again', file: 'backend/people.gs', put: "\nfunction plantedRep_() { return readKind_('report').rows; }\n" }] };
if (require.main === module) { const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = named(rd, null); f.forEach(x => console.error('rel-gone: ' + x)); console.log('rel-gone: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
