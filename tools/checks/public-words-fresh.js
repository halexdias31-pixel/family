/* @family. — tools/checks/public-words-fresh.js THE PUBLIC WORDS REACH NEW PAPERS, AND A RUN ENDS (1 Jan: rows built once a run, so a paper minted
   after its start never joined; ten parts and their waits passed the 340-minute limit, no run succeeding since 31 Dec 22:30). public-words.yml
   rebuilds the rows before every part after the first, stops starting parts before the limit leaves room for one part and its wait, and
   its stop is inside the limit. Planted: rows built once; no stop; a stop past the limit. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(t, tracked, plant) {
  const p = plant && plant.p, out = []; let y = fs.readFileSync(path.join(ROOT, '.github/workflows/public-words.yml'), 'utf8');
  if (p === 'once') y = y.replace('[ "$part" -gt 1 ] && { bash tools/ledger-cards.sh', '[ "$part" -gt 99 ] && { bash tools/ledger-cards.sh');
  if (p === 'nostop') y = y.replace('[ "$SECONDS" -gt "$PW_STOP_S" ] && {', 'false && {');
  if (p === 'late') y = y.replace(/PW_STOP_S: \d+/, 'PW_STOP_S: 20000');
  const loop = (y.split('for part in')[1] || '').split('\n          done')[0];
  if (!/\[ "\$part" -gt 1 \] && \{ bash tools\/ledger-cards\.sh && node tools\/build\.js --fast/.test(loop)) out.push('the rows are built once a run: a paper minted after its start never joins');
  if (!/\[ "\$SECONDS" -gt "\$PW_STOP_S" \] && \{/.test(loop)) out.push('the parts go on to the job\'s limit, and the run is cut off, never succeeding');
  const lim = Number((/timeout-minutes: (\d+)/.exec(y) || [])[1]) * 60, stop = Number((/PW_STOP_S: (\d+)/.exec(y) || [])[1]);
  const part = Number((/--budget (\d+)/.exec(loop) || [])[1]), wait = Number((/deploy-yield\.js --max (\d+)/.exec(loop) || [])[1]);
  if (!(stop > 0 && stop + part + wait < lim)) out.push('the last part may start too late: stop ' + stop + ' s + a part ' + part + ' s + its wait ' + wait + ' s passes the ' + lim + ' s limit');
  return out;
}
module.exports = { run, fail: 'public words never reach new papers, or a run is cut off', pass: 'public words rebuild rows each part and every run ends inside its limit',
  breaks: [{ what: 'rows built once', p: 'once' }, { what: 'no stop', p: 'nostop' }, { what: 'a stop past the limit', p: 'late' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('public-words-fresh: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
