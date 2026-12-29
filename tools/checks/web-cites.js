/* @family. — tools/checks/web-cites.js EVERY CITE OF A WEB STEP IS A REAL PUBLIC STATEMENT, AND EACH STATEMENT HAS ONE STEP (tools/lib/web-cites.js).
   Questions reach steps only by the rule there (their dfe node, up its parents, to the nearest cited node), never per question.
   Planted: a cite naming no statement; one statement cited by two steps; a question whose dfe node lies under a cited heading not linked. because: owner */
'use strict';
const WC = require('../lib/web-core.js'), CI = require('../lib/web-cites.js');
function run(read, tracked, plant) {
  const p = plant && plant.p, steps = WC.load(read, tracked), cited = steps.filter(s => s.cites && s.cites.length);
  if (p === 'unknown') cited[0].cites = cited[0].cites.concat('dfe.ma.no.such.node');
  if (p === 'twice') cited[1].cites = cited[1].cites.concat(cited[0].cites[0]);
  if (p === 'uncited') { const m = steps.find(s => s.rule === 'a measure'); if (m) m.cites = []; }
  const I = CI.index(read, steps), out = I.faults.slice();
  /* the rule itself: a child of a cited heading reaches that heading's step */
  const head = [...I.by.keys()].find(c => [...I.node.values()].some(n => n.parent === c && !I.by.has(n.id)));
  const child = head && [...I.node.values()].find(n => n.parent === head && !I.by.has(n.id));
  if (child) { const L = CI.link(p === 'rule' ? { stepOf: () => null } : I, [{ row_id: 'X', dfe: child.id }]);
    if (!(L.steps[I.by.get(head)] || []).includes('X')) out.push('a question on ' + child.id + ' (under the cited ' + head + ') reached no step'); }
  if (!cited.length) out.push('no web step cites a public statement');
  return out;
}
module.exports = { fail: 'a web step cites no real statement, a statement has two steps, or questions are not linked by the rule',
  pass: 'every web step cite is a real DfE statement, each statement has one step, and questions reach steps by rule',
  run, breaks: [{ what: 'a cite naming no statement', p: 'unknown' }, { what: 'a statement cited by two steps', p: 'twice' }, { what: 'a measure with no cite', p: 'uncited' }, { what: 'the linking rule broken', p: 'rule' }] };
