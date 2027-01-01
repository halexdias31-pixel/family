/* @family. — tools/checks/stage-parent.js NO IDEA BELOW ITS PARENT (1 Jan: Arc lengths, on the circumference, matched a KS1 perimeter statement
   and was offered in KS1): in the derived maths web (tools/lib/maths-derive.js ukView `of`) each idea's stage is its own statements' earliest,
   raised to its nearest staged ancestor's, so none sits at an earlier stage than an idea it rests on. Planted: the raise taken out. because: word:derive */
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module'), ROOT = path.join(__dirname, '../..'), LIB = path.join(ROOT, 'tools/lib/maths-derive.js');
const RAISE = 'v = up && rank(up) > rank(mine) ? up : mine;', MAIN = 'return mine.length ? mine : vs;', SHORT = '/[a-z]{3,}/g) || []).map(w => w.slice(0, 7))';
function derive(plant) {
  let D = require(LIB);
  if (plant) { const m = new Module(LIB, module); m.filename = LIB; m.paths = Module._nodeModulePaths(path.dirname(LIB)); const src = fs.readFileSync(LIB, 'utf8'); m._compile(plant === 'raise' ? src.replace(RAISE, 'v = mine;') : plant === 'main' ? src.replace(MAIN, 'return vs;') : src.replace(SHORT, '/[a-z]{4,}/g) || []).map(w => w.slice(0, 7))'), LIB); D = m.exports; }
  return D.ukSeen(D.web(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')), f => fs.readFileSync(path.join(ROOT, f), 'utf8')));
}
function faults(plant) {
  const w = derive(plant), st = w.gen.level.filter(l => !/^Level /.test(l)), rank = l => (st.indexOf(l) === -1 ? -1 : st.length - 1 - st.indexOf(l)); /* the stages latest first */
  const N = w.nodes, by = id => N[id] || Object.values(N).find(n => n.id === id), out = [];
  if (st.length < 2) return ['the maths web holds fewer than two stages: nothing to order'];
  Object.values(N).forEach(n => { const me = rank(n.levels[0]); if (me < 0) return;
    for (let P = by([].concat(n.from || [])[0]), i = 0; P && i < 999; P = by([].concat(P.from || [])[0]), i++) { const up = rank(P.levels[0]); if (up < 0) continue; if (up > me) out.push(n.name + ' (' + n.levels[0] + ') sits below ' + P.name + ' (' + P.levels[0] + ') it rests on'); break; } });
  /* ITS STAGE FROM WHAT IT ADDS: the earliest stage of the statements it matches that no idea beneath it matches (all, if none), raised to
     the nearest staged ancestor's; and every word of its name (three letters or more: "arc") is in each statement it matches by name */
  const UK = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/curriculum/uk/maths.json'), 'utf8')), lv = new Map((UK.nodes || []).map(u => [u.id, u]));
  const chain = n => { const a = []; for (let P = by([].concat(n.from || [])[0]), i = 0; P && i < 999; P = by([].concat(P.from || [])[0]), i++) a.push(P); return a; };
  Object.values(N).forEach(n => { const vs = (n.views || []).map(v => v.replace(/^uk:/, '')); if (!vs.length) return; const below = new Set([].concat(...chain(n).map(P => (P.views || []).map(v => v.replace(/^uk:/, '')))));
    const main = vs.filter(v => !below.has(v)), use = main.length ? main : vs, ls = [].concat(...use.map(v => ((lv.get(v) || {}).levels || []))).filter(l => rank(l) >= 0).sort((a, b) => rank(a) - rank(b));
    const up = chain(n).map(P => P.levels[0]).find(l => rank(l) >= 0), want = ls.length ? (up && rank(up) > rank(ls[0]) ? up : ls[0]) : null;
    if (want && n.levels[0] !== want) out.push(n.name + ' shows ' + n.levels[0] + ', not ' + want + ' (what it adds: ' + use.join(', ') + ')');
    if (n.name === 'Arc lengths' && vs.some(v => !/\barcs?\b/i.test((lv.get(v) || {}).name || ''))) out.push('Arc lengths is matched to a statement that never says arc: ' + vs.join(', ')); });
  return out;
}
module.exports = { fail: 'an idea of the maths web sits at an earlier stage than an idea it rests on', pass: 'no idea of the maths web sits below one it rests on',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the raise to the parent\'s stage taken out', p: 'raise' }, { what: 'the main statements not derived (every match counted)', p: 'main' }, { what: 'a name\'s three-letter words not asked of a statement', p: 'short' }] };
if (require.main === module) { const f = faults(process.argv[3] || (process.argv[2] === '--plant' ? 'raise' : '')); f.slice(0, 10).forEach(x => console.error('stage-parent: ' + x)); console.log('stage-parent: ' + (f.length ? 'FAIL (' + f.length + ')' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
