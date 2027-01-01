/* @family. — tools/checks/marker-refetch.js A MARKER FIX RE-JUDGES WHAT IT WITHHELD (1 Jan: 100 of 132 questions withheld as "key does not mark its
   own answer" marked right on the server after a marker fix, but the held public words kept their old flags, so they stayed withheld):
   tools/public-words.js fetches again each group holding a flagged row (asks.selfWrong, asks.unmarked) once the marker's code has changed
   (markerSum, kept in data/q/w/state.json), and nothing while it has not. Made-up groups. Planted: the marker's sum never moving; flags ignored. because: owner */
'use strict';
function run(read, tracked, plant) {
  const p = plant && plant.p, W = require('../public-words.js'), out = [];
  const files = { A: { 'q:1': { html: 'x', asks: { selfWrong: 1 } } }, B: { 'q:2': { html: 'y' } }, C: { 'q:3': { html: 'z', asks: { unmarked: 1 } } } };
  const sum = p === 'still' ? () => 'same' : W.markerSum, f = p === 'flags' ? (fs, g, a, b) => (a === b ? [] : []) : W.reflagged;
  const now = sum(), got = f(files, ['A', 'B', 'C'], p === 'still' ? 'same' : 'older', now).sort().join(',');
  if (got !== 'A,C') out.push('after a marker change, the groups fetched again are [' + got + '], not the flagged [A,C]');
  if (f(files, ['A', 'B', 'C'], now, now).length) out.push('with the marker unchanged, groups are fetched again');
  if (!/^[0-9a-f]{12}$/.test(W.markerSum())) out.push('the marker\'s code is not summed');
  return out;
}
module.exports = { run, fail: 'a marker fix leaves what it withheld withheld', pass: 'a marker fix re-judges what it withheld',
  breaks: [{ what: 'the marker\'s sum never moving', p: 'still' }, { what: 'flags ignored', p: 'flags' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('marker-refetch: ' + x)); const miss = module.exports.breaks.filter(b => !run(null, null, b).length);
  miss.forEach(b => console.error('marker-refetch: break not caught: ' + b.what)); console.log('marker-refetch: ' + (o.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || miss.length ? 1 : 0); }
