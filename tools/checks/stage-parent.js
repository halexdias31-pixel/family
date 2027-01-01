/* @family. — tools/checks/stage-parent.js NO IDEA BELOW ITS PARENT (1 Jan: Arc lengths, on the circumference, matched a KS1 perimeter statement
   and was offered in KS1): in the derived maths web (tools/lib/maths-derive.js ukView `of`) each idea's stage is its own statements' earliest,
   raised to its nearest staged ancestor's, so none sits at an earlier stage than an idea it rests on. Planted: the raise taken out. because: word:derive */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module'), ROOT = path.join(__dirname, '../..'), LIB = path.join(ROOT, 'tools/lib/maths-derive.js');
const RAISE = 'v = up && rank(up) > rank(mine) ? up : mine;';
function derive(plant) {
  let D = require(LIB);
  if (plant) { const m = new Module(LIB, module); m.filename = LIB; m.paths = Module._nodeModulePaths(path.dirname(LIB)); m._compile(fs.readFileSync(LIB, 'utf8').replace(RAISE, 'v = mine;'), LIB); D = m.exports; }
  return D.web(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')), f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
}
function faults(plant) {
  const w = derive(plant), st = w.gen.level.filter(l => !/^Level /.test(l)), rank = l => (st.indexOf(l) === -1 ? -1 : st.length - 1 - st.indexOf(l)); /* the stages latest first */
  const N = w.nodes, by = id => N[id] || Object.values(N).find(n => n.id === id), out = [];
  if (st.length < 2) return ['the maths web holds fewer than two stages: nothing to order'];
  Object.values(N).forEach(n => { const me = rank(n.levels[0]); if (me < 0) return;
    for (let P = by([].concat(n.from || [])[0]), i = 0; P && i < 999; P = by([].concat(P.from || [])[0]), i++) { const up = rank(P.levels[0]); if (up < 0) continue; if (up > me) out.push(n.name + ' (' + n.levels[0] + ') sits below ' + P.name + ' (' + P.levels[0] + ') it rests on'); break; } });
  return out;
}
module.exports = { fail: 'an idea of the maths web sits at an earlier stage than an idea it rests on', pass: 'no idea of the maths web sits below one it rests on',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the raise to the parent\'s stage taken out', p: 'raise' }] };
if (require.main === module) { const f = faults(process.argv[2] === '--plant'); f.slice(0, 10).forEach(x => console.error('stage-parent: ' + x)); console.log('stage-parent: ' + (f.length ? 'FAIL (' + f.length + ')' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
