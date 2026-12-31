/* @family. — tools/checks/lego-part-colour.js THE PART IN ITS COLOUR FIRST (owner photos of 42218, 31 Dec: guessed from the parts alone,
   the set was never among the few re-scored with colours). tools/lego-data.js writes each part's sets by colour (k) and js/lego-match.js
   match counts a piece toward a set in a colour the set has it in, the part alone only a little. A pile of red pieces, a small set with
   them in blue and a bigger one with them in red: the red set is guessed first; data without k guesses by part. Planted breaks: the
   colours ignored; the part alone counted as much as the part in its colour. */
'use strict';
// (the rules run at once, so the match's promises are run at once too: a value that calls its .then straight away)
const Now = { resolve: v => v && typeof v.then === 'function' ? v : { then: f => Now.resolve(f(v)) }, all: l => { const o = []; l.forEach((x, i) => Now.resolve(x).then(v => { o[i] = v; })); return Now.resolve(o); } };
const load = (read, f, plant) => { let t = read(f); if (plant && plant.file === f) t = plant.edit(t); const m = { exports: {} }; new Function('module', 'require', 'exports', 'Promise', t)(m, () => ({}), m.exports, Now); return m.exports; };
function run(read, tracked, plant) {
  let M; try { M = load(read, 'js/lego-match.js', plant); } catch (e) { return ['js/lego-match.js does not load: ' + e.message]; }
  const red = 4, blue = 1, n = 6, part = '3002', inv = { RED: [[part, red, n, 0], ['3001', blue, n * 8, 0]], BLUE: [[part, blue, n, 0]] };
  const tot = s => inv[s].reduce((t, r) => t + r[2], 0), counts = { [part + '|' + red]: n };
  const base = { total: tot, loadSet: s => Now.resolve({ p: inv[s] }),
    setsWithPart: p => Now.resolve(Object.keys(inv).filter(s => inv[s].some(r => r[0] === p)).map(s => [s, inv[s].filter(r => r[0] === p).reduce((t, r) => t + r[2], 0)])) };
  const withK = Object.assign({}, base, { setsWithPartColour: (p, c) => Now.resolve(Object.keys(inv).map(s => [s, inv[s].filter(r => r[0] === p && String(r[1]) === String(c)).reduce((t, r) => t + r[2], 0)]).filter(x => x[1])) });
  const noK = Object.assign({}, base, { setsWithPartColour: () => Now.resolve(null) });
  let a, b; M.match(counts, withK, { top: 1 }).then(v => { a = v; }); M.match(counts, noK, { top: 1 }).then(v => { b = v; });
  const bad = []; if (!a || !b) return ['js/lego-match.js match: did not answer'];
    if (!a.length || a[0].set !== 'RED') bad.push('js/lego-match.js match: red pieces guessed the set with them in blue first (' + JSON.stringify(a) + ')');
    if (!b.length || b[0].set !== 'BLUE') bad.push('js/lego-match.js match: with no colours in the data the smaller set holding the part was not guessed (' + JSON.stringify(b) + ')');
  return bad;
}
module.exports = { run, fail: 'the set must be guessed first from the pieces in the colours it has them in', pass: 'the set with the part in its colour is guessed first; without colours, by part',
  breaks: [
    { what: 'the colours ignored', file: 'js/lego-match.js', edit: t => t.replace('var pc = D.setsWithPartColour &&', 'var pc = false &&') },
    { what: 'the part alone counted as much', file: 'js/lego-match.js', edit: t => t.replace('LEGO_MATCH_.byPart *', '1 *') },
  ] };
