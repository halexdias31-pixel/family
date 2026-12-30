/* @family. — tools/checks/web-cites.js EVERY CITE OF A WEB STEP IS A REAL PUBLIC STATEMENT, AND EACH STATEMENT HAS ONE STEP (tools/lib/web-cites.js).
   Questions reach steps only by the rule there (their dfe node, up its parents, to the nearest cited node), never per question.
   Planted: a cite naming no statement; one statement cited by two steps; a question whose dfe node lies under a cited heading not linked; a
   heading question moved to a statement its words do not single out (a guess); one its words single out left on the heading. because: owner */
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
  if (child) { const L = CI.link(p === 'rule' ? { stepOf: () => null } : I, [{ row_id: 'X', dfe: child.id }, { row_id: 'OFF', dfe: child.id, active: p === 'retired' ? 'True' : 'False' }]);
    if ((L.steps[I.by.get(head)] || []).includes('OFF')) out.push('a retired question (active False) is held by a step');
    if (!(L.steps[I.by.get(head)] || []).includes('X')) out.push('a question on ' + child.id + ' (under the cited ' + head + ') reached no step'); }
  /* a heading narrowed by the question's own words: one statement holding every word moves it there; words no statement alone holds leave it */
  if (p === 'guess') { const n0 = I.narrow; I.narrow = (q, id) => { const r = n0(q, id); if (r !== id) return r; const k = [...I.node.values()].find(n => n.parent === id && I.by.has(n.id) && I.by.get(n.id) !== I.by.get(id)); return k ? k.id : id; }; }
  if (p === 'stay') I.narrow = (q, id) => id;
  const w5 = x => (String(x).toLowerCase().match(/[a-z]{4,}/g) || []).map(w => w.slice(0, 5));
  const H = [...I.by.keys()].map(h => [h, [...I.node.values()].filter(n => n.parent === h && I.by.has(n.id) && I.by.get(n.id) !== I.by.get(h))]).find(([h, ks]) => ks.length > 1 &&
    ks.some(a => w5(a.name).some(w => !w5(I.node.get(h).name).includes(w) && ks.every(b => b === a || !w5(b.name).includes(w)))));
  if (!H) out.push('no cited heading with two cited statements to test narrowing on');
  else { const [h, ks] = H, a = ks.find(a => w5(a.name).some(w => !w5(I.node.get(h).name).includes(w) && ks.every(b => b === a || !w5(b.name).includes(w))));
    const only = w5(a.name).find(w => !w5(I.node.get(h).name).includes(w) && ks.every(b => b === a || !w5(b.name).includes(w)));
    const L = CI.link(I, [{ row_id: 'ONE', dfe: h, idea_id: 'x.' + only }, { row_id: 'NONE', dfe: h, idea_id: 'x.zzzzqq' }]);
    if (!(L.steps[I.by.get(a.id)] || []).includes('ONE')) out.push('a question on ' + h + ' whose idea says "' + only + '" (one statement under it) did not move to that statement\'s step');
    if (!(L.steps[I.by.get(h)] || []).includes('NONE')) out.push('a question on ' + h + ' whose words no statement under it holds left the heading\'s step (a guess)'); }
  /* the board-point table: a point whose title singles out one statement puts its question there, before its dfe heading */
  const P0 = I.point; if (p === 'pointless') I.point = () => null;
  const pt = CI.SPECS.map(f => [f.replace(/^.*\//, '').replace(/\.json$/, ''), JSON.parse(read(f)).points || []]).flatMap(([b, ps]) => ps.map(x => b + ':' + x.id))
    .map(r => [r, P0(r)]).find(([r, n]) => n && I.node.has(n) && I.node.get(n).parent && I.by.has(n) && I.by.get(n) !== I.by.get(I.node.get(n).parent));
  if (!pt) out.push('no board spec point narrows to a statement (the table is empty)');
  else { const L = CI.link(I, [{ row_id: 'PT', dfe: I.node.get(pt[1]).parent, spec_ref: pt[0] }]);
    if (!(L.steps[I.by.get(pt[1])] || []).includes('PT')) out.push('a question on spec point ' + pt[0] + ' did not reach its statement ' + pt[1] + '\'s step'); }
  if (!cited.length) out.push('no web step cites a public statement');
  return out;
}
module.exports = { fail: 'a web step cites no real statement, a statement has two steps, or questions are not linked by the rule',
  pass: 'every web step cite is a real DfE statement, each statement has one step, and questions reach steps by rule',
  run, breaks: [{ what: 'a cite naming no statement', p: 'unknown' }, { what: 'a statement cited by two steps', p: 'twice' }, { what: 'a measure with no cite', p: 'uncited' }, { what: 'the linking rule broken', p: 'rule' }, { what: 'a heading narrowed by a guess', p: 'guess' }, { what: 'a heading never narrowed', p: 'stay' }, { what: 'a retired question held', p: 'retired' }, { what: 'the board-point table unused', p: 'pointless' }] };
