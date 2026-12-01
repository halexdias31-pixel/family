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
const fieldPart_ = p => (r, live, k) => { const v = r && r[p]; return v == null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v)) || !sees_({ kind: k }, p) ? null
  : { type: 'text', text: String(p).replace(/_/g, ' ') + ': ' + (Array.isArray(v) ? v.join(', ') : String(v)) }; };

/* A KIND'S OWN ROWS, ASKED (kinds.json `ask.from`): each ask's answer followed down its `path` (a string on the way is read as JSON, a list is
   opened), else — refused — the same `mine` path on the viewer's own record; the rows land as DATA[<kind>s], drawn like any kind's. Signed in only. because: persons */
const askPath_ = (v, path) => (path || []).reduce((vs, p) => [].concat(...vs.map(x => { if (typeof x === 'string') { try { x = JSON.parse(x); } catch (e) { return []; } }
  const y = x && typeof x === 'object' ? x[p] : null; return y == null ? [] : Array.isArray(y) ? y : [y]; })), [v]);
function kindAsks_() {
  if (!USER) return Promise.resolve();
  const K = (typeof ITEM_KINDS === 'object' && ITEM_KINDS.kinds) || {}, mine = a => (a.mine ? askPath_(USER, a.mine) : []);
  return Promise.all(Object.keys(K).filter(k => K[k].ask).map(k => Promise.all([].concat(K[k].ask.from || []).map(a =>
    api(Object.assign({ action: a.action, personId: USER.personId || '' }, a.body || {})).then(d => (d && d.success ? askPath_(d, a.path) : mine(a))).catch(() => mine(a))))
    .then(ls => { DATA[k + 's'] = [].concat(...ls).filter(r => r && typeof r === 'object'); }))).then(() => paint());
}
/* A RECORD'S TIME (kinds.json `order`: its first field that holds one); a list of times gives its next from now, else its last. because: events */
function timeOf_(x) {
  const now = new Date().toISOString().slice(0, 'YYYY-MM-DDTHH:MM'.length), K = ((typeof ITEM_KINDS === 'object' && ITEM_KINDS.kinds) || {})[x && x.kind] || {};
  for (const f of [].concat(K.order || [])) { const v = x[f];
    if (Array.isArray(v) && v.length) { const s = v.map(String).sort(); return s.find(t => t >= now) || s[s.length - 1]; }
    if (v != null && v !== '' && typeof v !== 'object') return String(v); }
  return '';
}
/* IN TIME: a timed record before an untimed one, the timed by their time. because: events */
const byTime_ = (a, b) => { const x = timeOf_(a), y = timeOf_(b); return x && y ? (x < y ? -1 : x > y ? 1 : 0) : x ? -1 : y ? 1 : 0; };
