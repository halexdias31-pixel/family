/* @family. — tools/checks/scheme-wait.js THE PAPER WALK WAITS ON A MARK SCHEME'S WORDS, NOT A CLOCK (25 Dec: deploys red on "its Mark scheme
   opened to nothing" for papers that opened when walked again: the scheme's words are asked of the backend when it opens, and a slow answer
   outran a fixed 15 s). tools/paper-cards.js keeps waiting while words are still asked (store.js askCount_ 'words:'), up to SCHEME_MS (at
   least the backend's cold start, 30 s), and calls a scheme empty only once nothing is asked and nothing drawn. Planted: a fixed clock (the
   asks not read); a ceiling under 30 s. because: should.now */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  let s = fs.readFileSync(path.join(__dirname, '..', 'paper-cards.js'), 'utf8'); const out = [];
  if (plant === 'clock') s = s.replace("askCount_('words:') ? 'wait' : 'answered'", "true ? 'wait' : 'answered'");
  if (plant === 'short') s = s.replace(/const SCHEME_MS = [^;]+;/, 'const SCHEME_MS = 15000;');
  const m = /const SCHEME_MS = ([^;]+);/.exec(s), ms = m ? Function('return (' + m[1] + ')')() : 0;
  if (!(ms >= 30000)) out.push('a Mark scheme is given ' + ms + ' ms, less than a backend cold start');
  if (!/askCount_\('words:'\) \? 'wait' : 'answered'/.test(s)) out.push('the walk does not wait on the scheme\'s words being asked (store.js askCount_)');
  if (!/st === 'answered'/.test(s)) out.push('an answered scheme with nothing drawn is not called empty at once');
  return out;
}
module.exports = {
  fail: 'the paper walk times a Mark scheme by a clock, not by its words coming', pass: 'the paper walk waits on a Mark scheme\'s words being asked, up to a backend cold start, and calls it empty once answered with nothing',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'a fixed clock', p: 'clock' }, { what: 'a ceiling under 30 s', p: 'short' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('scheme-wait: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b.p).length); miss.forEach(b => console.error('scheme-wait: planted break not caught: ' + b.what));
  console.log('scheme-wait: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
