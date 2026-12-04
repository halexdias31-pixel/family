/* @family. — tools/lib/premise-uses.js WHICH PREMISES A QUESTION TEMPLATE USES, AND HOW DEEP IT SITS (owner 29 Nov: derived from the maths
   the template really does, never from a concept's name). Read by tools/concept-web.js (a lowest concept's premises) and tools/lib/qgen.js
   (a set's questions, the shallowest first). */
'use strict';

/* WHAT A TEMPLATE'S WORKING USES: its `let` values and the {…} expressions of its key, typed and wrong answers (strings dropped), read
   against each premise's `uses` (data/settings/premises.json): `expr` over that working, `text` over the printed text with its numbers,
   `drawn` when it draws a figure. One that uses none only names numbers, so it stands on counting. */
function usesOf(t, premises) {
  const braces = x => (String(x || '').match(/\{[^{}]*\}/g) || []).map(b => b.slice(1, -1));
  const work = Object.values(t.let || {}).concat(braces(t.key), [].concat(...(t.typed || []).map(braces)), braces(t.wrong))
    .map(e => String(e).replace(/'[^']*'/g, "''")).join(' ; ');
  const text = String(t.text || '').replace(/\{[^{}]*\}/g, '9');
  const out = [];
  premises.forEach(p => {
    const u = p.uses; if (!u) return;
    const ex = (u.expr || []).find(r => new RegExp(r).test(work)), tx = (u.text || []).find(r => new RegExp(r, 'i').test(text));
    const dr = u.drawn && (t.draw || t.diagram);
    if (ex) out.push({ id: p.id, what: 'works out "' + work.split(' ; ').find(e => new RegExp(ex).test(e)).slice(0, 60) + '"', reason: u.reason });
    else if (tx) out.push({ id: p.id, what: 'says "' + text.slice(0, 80) + '"', reason: u.reason });
    else if (dr) out.push({ id: p.id, what: 'draws a figure', reason: u.reason });
  });
  if (!out.length) out.push({ id: 'pr.counting', what: 'only names numbers', reason: 'a number is a count' });
  return out;
}

/* Each concept's parts, as the one reader (defs.js derive) shapes them: id -> [part ids]. Cached. */
let parts = null;
const partsOf = () => parts || (parts = require('./defs.js').derive().defs);

/* HOW DEEP A TEMPLATE SITS IN THE WEB: how many premises its working stands on, its uses and all they need, each counted once. */
function depth(t, premises) {
  const by = {}; premises.forEach(p => { by[p.id] = p; });
  const seen = new Set(), walk = id => { if (seen.has(id) || !by[id]) return; seen.add(id); (defs[id] || []).forEach(walk); }, defs = partsOf();
  usesOf(t, premises).forEach(u => walk(u.id));
  return seen.size;
}

module.exports = { usesOf, depth };
