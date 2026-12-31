/* @family. — tools/checks/ladder.js A TOPIC'S SET IS A LADDER (owner, 22 Dec: "a topic's set is a ladder: every kind of question the topic has,
   simplest to hardest, then more practice"). Over every generated set (tools/lib/qgen.js emit, as tools/gen-questions.js writes them), in its
   question numbers' order: a set whose node has three or more kinds (distinct templates, tools/lib/qgen.js ladders) holds at least three of them,
   and each kind first appears in its ladder's order (marks, then premise depth, then worked steps); its first questions are one of each kind, so
   no set is ten of one template while its topic has more. Planted: a set grouped by kind (ten of the first, then ten of the next); a set holding
   only its first kind. because: owner (every variation of the topic's question, simple to hardest) */
'use strict';
/* THE SETS WORKED OUT ONCE (22 Dec: emitting every set again for each plant took 160 s, the longest rule); each plant reorders its own copy */
let BUILT_ = null;
function built_() { if (BUILT_) return BUILT_; const QG = require('../lib/qgen.js'); return QG.keep(() => built0_(QG)); } /* ladders and emit in one keeping: each template's set made once */
function built0_(QG) {
  const CU = require('../lib/curriculum.js'), E = CU.entries(), out0 = null;
  const LS = QG.ladders(undefined, E), L = new Map(LS.map(l => [QG.setOf(l.node, l.e), l.kinds.map(t => t.id)])), P = new Map(LS.map(l => [QG.setOf(l.node, l.e), QG.cfg(l.e).row_prefix]));
  const rows = QG.emit(undefined, E).rows, name = new Map(rows.filter(r => r.kind === 'document').map(r => [r.paper_id, r.name])), by = new Map(); rows.filter(r => r.kind === 'question').forEach(r => { const m = P.has(r.paper_id) && /^(.+?)-[0-9a-f]{8}-/.exec(r.row_id.slice(P.get(r.paper_id).length)); if (m) (by.get(r.paper_id) || by.set(r.paper_id, []).get(r.paper_id)).push({ n: +r.question, k: m[1] }); });
  return (BUILT_ = { L, by, name }); }
function faults(plant) {
  const { L, by, name } = built_(), out = [];
  /* a kind another set of the same name already shows is in that one list (tools/lib/qgen.js emit: words shown once a name), so it counts */
  const named = new Map(); by.forEach((qs, pid) => qs.forEach(x => { const k = name.get(pid) + '|' + x.k; (named.get(k) || named.set(k, new Set()).get(k)).add(pid); }));
  const elsewhere = (pid, k) => [...(named.get(name.get(pid) + '|' + k) || [])].some(p => p !== pid);
  let sets = 0, topics = 0;
  by.forEach((qs, pid) => { const want = L.get(pid); if (!want) return; sets++;
    let seq = qs.slice().sort((a, b) => a.n - b.n).map(x => x.k);
    if (plant === 'grouped') seq = seq.slice().sort((a, b) => want.indexOf(a) - want.indexOf(b));
    if (plant === 'one') seq = seq.filter(k => k === seq[0]);
    const first = [...new Set(seq)];
    if (want.length >= 2) topics++;
    if (want.length >= 3 && first.length + (plant ? 0 : want.filter(k => !first.includes(k) && elsewhere(pid, k)).length) < 3) out.push(pid + ': its topic has ' + want.length + ' kinds but the set holds ' + first.length);
    const ladder = want.filter(k => first.includes(k));
    if (first.join() !== ladder.join()) out.push(pid + ': kinds appear as ' + first.join(' > ') + ', not in ladder order ' + ladder.join(' > '));
    else if (want.length >= 2 && seq.slice(0, first.length).join() !== first.join()) out.push(pid + ': its first ' + first.length + ' questions are not one of each kind (' + seq.slice(0, first.length).join(', ') + ')'); });
  faults.count = { sets, topics };
  return out;
}
module.exports = { fail: 'a generated set is not a ladder: fewer than three kinds where its topic has three or more, or its kinds out of ladder order',
  pass: 'every generated set walks its topic\'s ladder: one of each kind, simplest to hardest, then more practice',
  run: (read, tracked, plant) => faults(plant && plant.p),
  breaks: [{ what: 'a set grouped by kind', p: 'grouped' }, { what: 'a set of only its first kind', p: 'one' }] };
if (require.main === module) { const o = faults(); o.slice(0, 20).forEach(x => console.error('ladder: ' + x));
  const caught = module.exports.breaks.every(b => faults(b.p).length);
  console.log('ladder: ' + (o.length || !caught ? 'FAIL (' + o.length + ')' : module.exports.pass + ' (' + faults.count.sets + ' sets, ' + faults.count.topics + ' with two or more kinds)')); process.exit(o.length || !caught ? 1 : 0); }
