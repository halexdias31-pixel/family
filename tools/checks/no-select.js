/* @family. — tools/checks/no-select.js A TASK HAS NO FINDER SELECTION (owner: normalise for conceptual integrity; 13 Dec). The `select`
   query (`<kind>?<detail>=...`, tickSelect_, TICK_ROWS, docketRows_, the Docket read's `selects`) was the reading plans' engine; reading stops
   cycling (owner, 11 Dec) and no Ledger task held one, so it went end to end. A task turns only its `list` (tickTurn_). No tracked js/ or
   backend/ file names those parts again, and kinds.json holds no `select` field. Nor do the plans' last readers come back (13 Dec): no file reads a
   cell's `.plans` or `.tracks` (cell-keys-gone-13dec cleared them) or the inbox's `uncut` column. because: should.once */
'use strict';
const GONE = /\b(tickSelect\w*|TICK_ROWS|tickRowsSet_|docketRows(?:Set|Sent)?_|tickTicksN_)\b|\bselects\s*:|\.select\b(?!\s*\()|\.(?:plans|tracks)\b|\buncut\b/;
function faults(read, tracked, plant) {
  const out = [];
  tracked.filter(f => /^(js\/[^/]+\.js|backend\/[^/]+\.gs)$/.test(f)).forEach(f => {
    let s = read(f); if (plant && plant.file === f) s += plant.add;
    const m = GONE.exec(s); if (m) out.push(f + ' names ' + m[0] + ': a task picks no rows through the Finder (turn a `list`)');
  });
  let k = require('../lib/kinds-text.js').text(read); if (plant && plant.file === 'data/settings/kinds.json') k += plant.add;
  if (/"f":\s*"select"/.test(k)) out.push('data/settings/kinds.json holds a `select` field again');
  return out;
}
module.exports = { fail: 'a task picks rows through a Finder selection again', pass: 'no Finder selection on a task; a task turns its list',
  run: (read, tracked, plant) => faults(read, tracked, plant),
  breaks: [{ what: 'the select reader back', file: 'js/shared-time.js', add: '\nconst tickSelect_ = it => it.select;\n' },
    { what: 'a plans reader back', file: 'backend/access-job-docketInbox.gs', add: '\nconst P_ = got => got.plans;\n' },
    { what: 'the select field back', file: 'data/settings/kinds.json', add: '\n"f": "select"\n' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tr = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(Boolean);
  const f = module.exports.run(R, tr, null); f.forEach(x => console.error('no-select: ' + x)); console.log('no-select: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
