/* @family. — tools/checks/english-steps.js THE ENGLISH WEB IS ONE TREE ON ITS SOUNDS (owner, 26 Dec: one root, one route per step, the
   fewest premises, English from its sounds; the web deepens without breaking). Over the derived reading web (tools/lib/english-derive.js):
   - one root, the premise (the language's sounds, as the dictionary records them), with no route; the hand-written headings and topics
     (settings.json englishWeb) are steps of the same tree, each heading on a derived step or a heading before it, so there is no second root;
   - every other step has exactly one route, to a step before it, and following routes from any step reaches the root;
   - every step says its claim (`def`), so what rests on it rests on what it says, never on how it was reached;
   - a concept is born only after the concept its claim needs (`on`), and every question sits on a step.
   Also, as a report (not a fault): each English question in the library linked to the step whose claim names most of its topic, and the
   topics no step names yet (the gaps). Planted: a step with two routes; a step whose route leaves the web (it never reaches the sounds); a
   concept born before the one it needs. because: owner */
'use strict';
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..', '..');
let MEMO = null;
function web(read) {
  const key = read('data/settings/settings.json');
  if (!MEMO || MEMO.key !== key) { const D = require('module').createRequire(path.join(ROOT, 'tools', 'lib', 'english-derive.js'))('./english-derive.js'); MEMO = { key, D, W: D.build(JSON.parse(key)) }; }
  return MEMO;
}
function faults(read, plant) {
  const { D, W: W0 } = web(read), out = [], S = JSON.parse(read('data/settings/settings.json'));
  const ES = require('module').createRequire(path.join(ROOT, 'tools', 'x.js'))('./english-web-steps.js');
  /* the hand-written headings (settings.json englishWeb) are steps of the same tree: a heading rests on its `on`, a topic on its heading */
  const nodes = ES.folded(W0, S).map(n => Object.assign({}, n, { from: (n.from || []).slice() }));
  if (plant === 'second') nodes.find(n => n.rule === 'heading').from = [];
  const links = nodes.filter(n => n.rule === 'link'), cons = nodes.filter(n => n.rule === 'concept');
  if (plant === 'two') links[links.length - 1].from.push(links[0].id);
  if (plant === 'cut') links[3].from = ['web.en.read.nowhere'];
  if (plant === 'order') { const c = cons.find(x => (D.CONCEPTS.find(k => 'c-' + k.id === x.id.split('.').pop()) || {}).on); const i = nodes.indexOf(c); nodes.splice(i, 1); nodes.splice(1, 0, c); }
  const at = new Map(nodes.map((n, i) => [n.id, i])), roots = nodes.filter(n => !n.from.length);
  if (roots.length !== 1) out.push(roots.length + ' roots (' + roots.map(n => n.id).join(', ') + '), not one');
  else if (roots[0].rule !== 'premise' || !/sound/i.test(roots[0].def)) out.push(roots[0].id + ': the root is not the sounds');
  nodes.forEach((n, i) => {
    if (!String(n.def || '').trim()) out.push(n.id + ': a step that says no claim');
    if (!n.from.length) return;
    if (n.from.length > 1) out.push(n.id + ': ' + n.from.length + ' routes (' + n.from.join(', ') + '), not one');
    n.from.forEach(f => { if (!at.has(f)) out.push(n.id + ': its route ' + f + ' is no step'); else if (at.get(f) >= i) out.push(n.id + ': its route ' + f + ' comes after it'); });
    let p = n, k = 0; while (p && p.from.length && k++ <= nodes.length) p = nodes[at.get(p.from[0])];
    if (!p || p !== roots[0]) out.push(n.id + ': its route never reaches the sounds');
  });
  const born = new Map(cons.map(c => [c.id.split('.').pop().replace(/^c-/, ''), at.get(c.id)]));
  D.CONCEPTS.forEach(c => { if (c.on && born.has(c.id) && !(born.has(c.on) && born.get(c.on) < born.get(c.id))) out.push(c.id + ': born before ' + c.on + ', the concept its claim needs'); });
  const placed = new Set([].concat(...Object.values(W0.templates)));
  W0.questions.forEach(q => { if (!placed.has(q.id)) out.push(q.id + ': a question on no step'); });
  Object.keys(W0.templates).forEach(id => { if (!at.has(id)) out.push(id + ': questions on no step'); });
  /* the steps the one web loads (data/web/english.json) are this chain, written by tools/english-web-steps.js, never by hand */
  let have = ''; try { have = read(ES.OUT); } catch (e) { /* none */ } if (plant === 'stale') have += ' ';
  if (have !== ES.text(W0, S)) out.push(ES.OUT + ' is not the derived chain: run node tools/english-web-steps.js');
  faults.count = { steps: nodes.length, links: links.length, concepts: cons.length, questions: placed.size };
  return out;
}
/* THE LIBRARY'S ENGLISH QUESTIONS, each linked to the step whose claim names most of its topic's words (more than half;
   ties: the first, where the web introduces it), so the steps above it are the ones it needs */
function library(read) {
  const { D, W } = web(read), rows = JSON.parse(read('data/questions.json')), steps = W.nodes.filter(n => n.rule === 'concept');
  const words = s => new Set(String(s).toLowerCase().match(/[a-z]+/g) || []), sing = w => w.replace(/(ies)$/, 'y').replace(/(ches|shes|xes|ses)$/, m => m.slice(0, -2)).replace(/s$/, '');
  const claim = steps.map(n => ({ n, w: new Set([...words(n.def + ' ' + n.name)].map(sing)) }));
  const linked = {}, gaps = {};
  rows.filter(r => r.kind === 'question' && /^dfe\.en\./.test(r.dfe || '')).forEach(r => String(r.topics || '').split(/,\s*/).filter(Boolean).forEach(t => {
    /* the topic's content words (a word the dictionary records with no word class, the, and, of, says nothing of a topic); the step naming
       more than half of them, the most, the first such */
    const tw = [...new Set([...words(t)].map(sing))].filter(w => !(D.rec(w) && !(D.rec(w).pos || []).length));
    let hit = null, best = 0; claim.forEach(c => { const n = tw.filter(w => c.w.has(w)).length; if (n * 2 > tw.length && n > best) { best = n; hit = c; } });
    if (hit) (linked[hit.n.id] = linked[hit.n.id] || []).push(r.row_id); else gaps[t] = (gaps[t] || 0) + 1; }));
  return { linked, gaps };
}
module.exports = {
  fail: 'the English web is not one tree on its sounds', pass: 'the English web: one root (its sounds), every step one claim on one route that reaches it, every concept after the one it needs',
  run: (read, tracked, plant) => faults(read, plant && plant.p), library,
  breaks: [{ what: 'an English step with two routes', p: 'two' }, { what: 'an English step whose route never reaches the sounds', p: 'cut' }, { what: 'a concept born before the one it needs', p: 'order' }, { what: 'the web\'s English steps typed by hand', p: 'stale' }, { what: 'a hand-written heading on no step, a second root', p: 'second' }],
};
if (require.main === module) {
  const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = faults(read, null);
  f.slice(0, 40).forEach(x => console.error('english-steps: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0);
  if (process.argv.includes('--library')) { const L = library(read); Object.keys(L.linked).forEach(k => console.log(k + ': ' + L.linked[k].length + ' library questions')); console.log('gaps (topics no step names): ' + JSON.stringify(L.gaps)); }
  console.log('english-steps: ' + JSON.stringify(faults.count || {}) + ' ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
