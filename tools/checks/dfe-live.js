/* @family. — tools/checks/dfe-live.js EVERY QUESTION NAMES LIVE CURRICULUM NODES (29 Dec): a node id that left its tree stays only as an alias
   (tools/spec-tree.js, ids never change), and one gone with no alias is read as its idea's node; a question kept inactive is rewritten to the live node (tools/gen-questions.js merged), so no
   question's `dfe` names an alias. Planted: a kept question under an old id (merged must rewrite it); merged's rewrite removed. because: owner */
'use strict';
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [], E = require('../lib/curriculum.js').entries(), GQ = require('../gen-questions.js');
  const al = {}, live = new Set(); E.forEach(e => { Object.assign(al, (e.T && e.T.alias) || {}); ((e.T && e.T.nodes) || []).forEach(n => live.add(n.id)); });
  const old = Object.keys(al).find(a => live.has(al[a]));
  if (old) { const row = { row_id: 'Q-GEN-planted', paper_id: require('../lib/qgen.js').SET_PREFIX + 'planted', kind: 'question', dfe: old };
    const got = p === 'norewrite' ? [row] : GQ.merged([row], [], E).filter(r => r.row_id === row.row_id);
    if (!got.length || got[0].dfe !== al[old]) out.push('a kept question under the old id ' + old + ' still names it (not ' + al[old] + ')'); }
  const Q = JSON.parse(read('data/questions.json')), rows = Array.isArray(Q) ? Q : (Q.questions || Object.values(Q));
  if (p === 'alias' && old) rows.push({ row_id: 'X', dfe: old });
  if (p === 'gone') rows.push({ row_id: 'Y', dfe: 'dfe.planted.gone' });
  /* an id gone with no alias is read as its idea's node */
  const E0 = E.find(e => e.T && e.T.ideas && Object.keys(e.T.ideas).length), idea = E0 && Object.keys(E0.T.ideas).find(k => live.has(E0.T.ideas[k]));
  if (idea) { const row = { row_id: 'Z', paper_id: 'P-planted', kind: 'question', idea_id: idea, dfe: 'dfe.planted.gone' }, got = p === 'noidea' ? row : GQ.merged([row], [], E)[0];
    if (got.dfe !== E0.T.ideas[idea]) out.push('a question under an id no tree holds was not read as its idea\'s node ' + E0.T.ideas[idea]); }
  rows.forEach(r => String(r.dfe || '').split(/\s+/).forEach(d => { if (/^dfe\./.test(d) && !live.has(d)) out.push((r.row_id || '?') + ' names ' + d + (al[d] ? ', an alias of ' + al[d] : ', which no tree holds')); }));
  return out;
}
module.exports = { fail: 'a question names a curriculum node id that left its tree (an alias)', pass: 'every question names live curriculum nodes',
  run, breaks: [{ what: 'a question under an old id', p: 'alias' }, { what: 'merged no longer rewriting kept questions', p: 'norewrite' }, { what: 'a question under an id no tree holds', p: 'gone' }, { what: 'an id gone with no alias left as it is', p: 'noidea' }] };
