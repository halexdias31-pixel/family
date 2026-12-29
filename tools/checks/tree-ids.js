/* @family. — tools/checks/tree-ids.js THE CURRICULUM TREES KEEP EVERY ID AND SAY EACH LINE ONCE (29 Dec). (a) tools/spec-tree.js liveFile: a node
   whose sources no generated node shares is aliased to its nearest surviving ancestor, never dropped (fixture). (b) Lines said twice under one
   heading, differing only in closing punctuation (the same line read from two documents), only shrink: at most MAX, the count on 29 Dec
   (merging them waits: spec-tree refuses a tree whose generated questions fall, 6692 -> 6234 in science). Planted: the ancestor alias removed; one more line said twice. because: owner */
'use strict';
const ST = () => require('../spec-tree.js');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [], S = ST(), MAX = 60; let twice = 0;
  const T = { nodes: [{ id: 'x.a', name: 'A', parent: '', src: [{ doc: 'd', ref: 'A' }] }, { id: 'x.a.b', name: 'B', parent: 'x.a', src: [{ doc: 'd', ref: 'B' }] }] };
  const G = [{ id: 'x.a', name: 'A', parent: '', src: [{ doc: 'd', ref: 'A' }], levels: [], leaf: true }];
  const C = S.liveFile(p === 'drop' ? { nodes: T.nodes.map(n => Object.assign({}, n, { parent: n.id === 'x.a.b' ? 'x.gone' : n.parent })) } : T, G, { rules: [] }, 'maths');
  if (((C.alias || {})['x.a.b']) !== 'x.a') out.push('fixture: the node x.a.b left the tree with no alias to its surviving ancestor x.a');
  (tracked || []).filter(f => /^data\/curriculum\/[^/]+\/[^/]+\.json$/.test(f)).forEach(f => {
    const N = (JSON.parse(read(f)).nodes || []).slice();
    if (p === 'dup' && f.endsWith('/science.json')) { const s = N.find(n => n.parent && !/[.]$/.test(n.name)); if (s) N.push(Object.assign({}, s, { id: s.id + '-planted', name: s.name + '.' })); }
    const seen = new Set(); N.filter(n => n.parent).forEach(n => { const k = n.parent + '\n' + S.sameLine(n.name); if (seen.has(k)) twice++; else seen.add(k); });
  });
  if (twice > MAX) out.push(twice + ' lines said twice under one heading, more than the ' + MAX + ' there were (they only shrink)');
  return out;
}
module.exports = { fail: 'a curriculum id left its tree with no alias, or a line is said twice under one heading', pass: 'every curriculum id kept or aliased; each line said once',
  run, breaks: [{ what: 'a dropped node with no surviving alias', p: 'drop' }, { what: 'a statement repeated with a full stop', p: 'dup' }] };
