/* @family. — js/view.js THE ONE VIEW RULE (root plan, 1 Dec): every menu is Find's one question, asked by `nextFacet` — the field that best
   splits what is left, its answers by share — and every record's card part not drawn by its kind is its field, shown as `sees_` allows
   (access.js). Names come from the schema and words. because: once */

/* THE NEXT QUESTION, or nothing — ONE PRINCIPLE (owner, 24 Nov): GENERAL BEFORE SPECIFIC. The first facet in the door's one fixed order (facetOrder_) that splits the list. */
function nextFacet(items) {
  const asked = STUFF.filters.map(f => f.field);
  /* NO FIXED DOOR STEP (owner, 30 Nov): the doors are a question like any other, asked when the rule picks them. */
  /* ONE NEXT QUESTION, THE ONE THAT SPLITS WHAT IS LEFT MOST (owner, 30 Nov): the entropy of its answers over the remaining cards, per answer
     the eye must read (bits / chips: seventy question numbers carry more bits than practice-or-paper, but each chip says far less).
     A question must apply to every card left (year, month, day, sub-part wait until past papers are chosen) and have two answers or more;
     only when none applies to all is the best-covered one asked, its entropy weighted by how many cards it covers. facetOrder_ breaks a tie. */
  /* A FINER QUESTION WAITS FOR THE ONE IT NESTS IN (rule 2, counted on what is left): B nests in A when each B answer sits inside one A answer
     and A has fewer answers, so Learning is asked before Questions and a strand before its sub-topics; entropy chooses among the rest. */
  const wt = writingWeights_(items), whole = wt.reduce((a, b) => a + b, 0);
  /* the first, middle and last card are tried before the whole list. because: small */
  const live = [], probe = [0, items.length >> 1, items.length - 1].map(i => items[i]).filter(Boolean);
  const scan = full => facetOrder_().forEach((facet, rank) => {
    if (asked.indexOf(facet.field) !== -1 || live.some(c => c.facet === facet)) return;
    /* a facet that must answer every card is tried on three first: most fail there, and the long count is spared (a phone's main thread) */
    if (!full && probe.some(x => !facetOwn_(facet, x).length)) return;
    /* COUNTED IN THINGS, NOT CARDS (517, owner 1 Dec): a writing's verses weigh one writing between them (writingWeights_), so the Bible's verses do not pick the first question. */
    const n = new Map(), per = []; let covered = 0, k = 0;
    /* because: derived */
    for (const x of items) { const l = [...new Set(facetOwn_(facet, x).map(spellKey_))], w = wt[k++]; per.push(l); if (!l.length) continue; covered += w; l.forEach(v => n.set(v, (n.get(v) || 0) + w)); }
    if (n.size < 2 || !covered || facetWhy_(items, facet) || !facetValues(items, facet).length) return;
    let h = 0; n.forEach(c => { const p = c / covered; h -= p * Math.log2(p); });
    if (!full && Math.abs(covered - whole) > 1e-6) return;
    live.push({ facet, rank, per, size: n.size, covered, h });
  });
  scan(false);
  if (!live.length) scan(true);
  const nests = (B, A) => { if (A.size >= B.size) return false; const up = new Map();
    for (let i = 0; i < items.length; i++) { if (!B.per[i].length) continue; if (A.per[i].length !== 1) return false;
      for (const v of B.per[i]) { if (up.has(v) && up.get(v) !== A.per[i][0]) return false; up.set(v, A.per[i][0]); } }
    return up.size > 0; };
  const best = { all: null, some: null };
  live.filter(B => !live.some(A => A !== B && nests(B, A))).forEach(c => {
    const all = Math.abs(c.covered - whole) < 1e-6, score = (all ? c.h : c.h * c.covered / whole) / c.size, slot = all ? 'all' : 'some';
    if (!best[slot] || score > best[slot].score + 1e-9) best[slot] = { facet: c.facet, score };
  });
  if (best.all) return best.all.facet;
  if (best.some) return best.some.facet;
  return null;
}

/* ANY OTHER PART IS A FIELD (the one card rule, docs/root-plan.md): its value as a line, if the viewer may see it (`sees_`, access.js). */
const fieldPart_ = p => (r, live, k) => { const v = r && r[p]; return v == null || v === '' || (Array.isArray(v) && !v.length) || !sees_({ kind: k }, p) ? null
  : { type: 'text', text: String(p).replace(/_/g, ' ') + ': ' + (Array.isArray(v) ? v.join(', ') : typeof v === 'object' ? '' : String(v)) }; };
