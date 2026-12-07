/* @family. — tools/checks/plants-apply.js A PLANTED BREAK CAN NEVER SILENTLY NOT APPLY (owner, 7 Dec): tools/lib/plant-strict.js tells a plant's
   search text that was found from one that was not; tools/ci.js fails a break whose plant missed, and tools/lib/site-browser.js refuses to open
   a planted page whose search text is in none of the site's scripts (its bundle drops comments and indents). Proven here on made-up text and on
   one real page planted with a comment. Planted: the tracker blind. because: should.true */
'use strict';
const { spawnSync } = require('child_process');
function faults(blind) {
  const P = require('../lib/plant-strict.js'), out = [];
  const track = blind ? () => ({ out: '', missed: [], found: [] }) : P.track; /* blind: nothing seen at all */
  const r = track(() => 'the text a check read'.replace('a search text that is nowhere in it', 'x') + 'const row0 = nextRows_(all)'.replace('const row0 = nextRows_(all)', 'y'));
  if (JSON.stringify(r.missed) !== '["a search text that is nowhere in it"]') out.push('a plant that missed was not told from one that applied: ' + JSON.stringify(r.missed));
  if (!blind) {
    const pg = spawnSync(process.execPath, [__filename, '--page'], { encoding: 'utf8', timeout: 120000 });
    if (!pg.status || String(pg.stderr).indexOf(P.MARK) === -1) out.push('a page planted with a comment opened as if planted: ' + String(pg.stderr || pg.stdout).slice(0, 200));
  }
  return out;
}
module.exports = { fail: 'a planted break could silently not apply', pass: "a plant's missed search text is told apart, and a page whose plant missed does not open",
  run: (t, tr, p) => faults(!!(p && p.blind)), breaks: [{ what: 'the tracker blind', blind: true }] };
if (require.main === module && process.argv[2] === '--page') { const SB = require('../lib/site-browser.js');
  SB.open({ as: 'none', js: t => t.replace('/* a comment: the bundle drops every one */', 'x'), ready: () => !!document.querySelector('#s-stuff'), timeout: 60000 })
    .then(() => { SB.closeAll(); process.exit(0); }, e => { console.error(String(e && e.stack || e)); process.exit(1); }); }
else if (require.main === module) { const f = faults(false); f.forEach(x => console.error('plants-apply: ' + x)); const caught = faults(true).length > 0;
  console.log('plants-apply: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
