#!/usr/bin/env node
/* @step — the concept web, drafted (docs/concept-web.md, owner 28 Nov: philosophy first), and the UK country view data/settings/views/uk.json (a row per heading or statement: src as printed, ISCED:stage, concepts): maths ideas (taxonomy.json Maths.ideaNames) and the UK maths statements no idea covers -> data/concepts.json, each concept its statements and its needs (rule (a), level order under one heading, stages and ISCED from data/settings/isced.json), each need its rule and reason, each concept its patterns (the templates its statements are bound to), a statement's concepts permanent; nothing the site loads reads it yet */
/* @family. — tools/concept-web.js THE CONCEPT WEB, DRAFTED (docs/concept-web.md, owner 28 Nov: philosophy first, the web of needs is the top,
   no hand-picked roots; maths first). Writes data/concepts.json mechanically from what exists, never by hand:
   - a concept per maths idea (data/settings/taxonomy.json Maths.ideaNames, the idea_id groups of tools/lib/ideas.js), holding the UK
     statements (country-file leaves) that maths.json `ideas` / `gen_ideas` give it;
   - a concept per UK maths statement no idea covers (the tree already joins the same statement across documents into one node);
   - needs by rule (a), level order inside a strand: under one government heading, a concept met at a later stage (data/settings/isced.json)
     needs the concepts met at the stage just before it. Each need carries its rule and a reason in words.
   The premises (data/settings/premises.json, hand-written: in no document) sit beneath: every lowest concept stands on the ones its question templates' working uses.
   Science statements are not drafted yet: they are counted (gap counter 2). Rules (b) pattern inputs and (c) the document's words are later.
   A concept no country view shows (no statements: a premise below KS1, or beyond A-level) is allowed and is no error (owner 28 Nov: the web
   reaches down to first principles; a root is only a concept that needs nothing).
   Nothing the site loads reads the file yet (the country tree stays live). Also writes the UK country view, data/settings/views/uk.json (migration step 2). Checked by tools/one-web.js. Run by tools/build.js. because: word:derive (least work: code does it, not a person) */
'use strict';
const NAME_TERM = /[<>≤≥]\s*\d+|[a-z0-9-]+/g;
const path = require('path');
const { ROOT, main, writeIfChanged } = require('./lib/gen.js');
const SD = require('./lib/site-data.js');
const CU = require('./lib/curriculum.js');
const { usesOf } = require('./lib/premise-uses.js');
const MD = require('./lib/defs.js');

const OUT = 'data/concepts.json';
const PREMISES = 'data/settings/settings.json#premises';
const COUNTRY = 'uk';
const leafRef = (country, id) => country + ':' + id;

/* Every country leaf (statement) and heading, per subject, with its stages. */
function country() {
  const E = CU.entries().filter(e => e.country === COUNTRY), out = {};
  E.forEach(e => {
    const T = e.T, X = CU.index(T);
    out[e.subject] = { T, X, leaves: T.nodes.filter(n => !X.kids[n.id]), levels: id => CU.levelsOf(id, X, T) };
  });
  return out;
}

function stageRank(isced) {
  const r = {}; (isced.stages[COUNTRY] || []).forEach((s, i) => { r[s.stage] = { i, isced: s.isced }; }); return r;
}

/* THE DRAFT: { concepts, questionsOf } from the stored files (pure, so the check can rebuild it on broken copies). */
function draft(d) {
  const C = d.country, M = C.maths, tax = d.tax.Maths, R = stageRank(d.isced);
  const concepts = [], by = {}, W = d.web || { defs: {} }, defs = W.defs;
  Object.keys(tax.ideaNames).sort().forEach(id => { by[id] = { id, name: tax.ideaNames[id], from: 'idea', statements: [], needs: [] }; concepts.push(by[id]); });
  /* node id -> idea concepts covering it */
  const cover = {};
  const add = (n, i) => { if (by[i] && M.X.by[n]) (cover[n] = cover[n] || new Set()).add(i); };
  Object.keys(M.T.ideas || {}).forEach(i => add(M.T.ideas[i], i));
  Object.keys(M.T.gen_ideas || {}).forEach(n => add(n, M.T.gen_ideas[n]));
  const held = {};
  ((d.prior || {}).concepts || []).forEach(c => (c.statements || []).forEach(st => (held[st] = held[st] || []).push(c.id)));
  const ofLeaf = {};
  M.leaves.forEach(n => {
    /* A CONCEPT ID IS PERMANENT: a statement the last web gave to concepts that still stand keeps them, whatever later idea labels say. */
    const was = (held[leafRef(COUNTRY, n.id)] || []).filter(i => by[i] || /^st\./.test(i));
    let ids = was.length ? was : [...(cover[n.id] || [])].sort();
    ids.filter(i => !by[i]).forEach(i => { by[i] = { id: i, name: n.name, from: 'statement', statements: [], needs: [] }; concepts.push(by[i]); });
    if (!ids.length) {
      const id = 'st.' + n.id.replace(/^dfe\./, '');
      by[id] = { id, name: n.name, from: 'statement', statements: [], needs: [] }; concepts.push(by[id]); ids = [id];
    }
    ids.forEach(i => by[i].statements.push(leafRef(COUNTRY, n.id)));
    ofLeaf[n.id] = ids;
  });
  /* A concept's first stage: the earliest stage of its statements and of the headings its idea names. */
  const rank = {};
  const meet = (cid, nodeId) => M.levels(nodeId).forEach(l => { const s = R[l]; if (s && (!rank[cid] || s.i < rank[cid].i)) rank[cid] = { i: s.i, stage: l, isced: s.isced }; });
  Object.keys(ofLeaf).forEach(n => ofLeaf[n].forEach(c => meet(c, n)));
  Object.keys(cover).forEach(n => { if (M.X.kids[n]) cover[n].forEach(c => meet(c, n)); });
  /* RULE (a): under one heading, the later stage needs the stage just before it. */
  const parents = {};
  M.leaves.forEach(n => (parents[n.parent] = parents[n.parent] || []).push(n));
  Object.keys(parents).sort().forEach(p => {
    const head = M.X.by[p], cs = new Set(); parents[p].forEach(n => ofLeaf[n.id].forEach(c => { if (rank[c]) cs.add(c); }));
    const list = [...cs].sort();
    list.forEach(a => {
      const below = list.filter(b => rank[b].i < rank[a].i); if (!below.length) return;
      const top = Math.max(...below.map(b => rank[b].i));
      below.filter(b => rank[b].i === top).forEach(b => {
        if (defs[a] || by[a].needs.some(x => x.concept === b)) return;
        const A = rank[a], B = rank[b];
        by[a].needs.push({ concept: b, rule: 'level-order',
          reason: 'the government heading "' + (head ? head.name : p) + '" (' + p + ') has it at ' + B.stage + ' (ISCED ' + B.isced + ') before this at ' + A.stage + ' (ISCED ' + A.isced + ')' });
      });
    });
  });
  /* A CONCEPT'S PATTERNS (migration step 4): the templates its country file binds to its statements (rules.json, matched on the printed text). */
  concepts.forEach(c => { const p = new Set(); c.statements.forEach(st => ((M.T.templates || {})[st.slice(COUNTRY.length + 1)] || []).forEach(x => p.add(x))); if (p.size) c.patterns = [...p].sort(); });
  /* THE PREMISES (owner 28-29 Nov: maths derived from first principles; data/settings/premises.json, hand-written, the one part nothing can
     draft): each premise is a concept with its needs among the premises (rule `premise`). A concept with needs reaches its premises through
     them; a lowest concept (one level order gives no need) needs the premises its own question templates use (rule `derived`, owner 29 Nov:
     the link follows the maths the template really does, not the concept's name). */
  /* DEFINED (owner, 1 Dec): a concept with a definition (data/settings/definitions.json `subjects.maths`) needs exactly its parts, and nothing else. */
  const P = d.premises || { premises: [] };
  const why = id => 'it is defined in terms of ' + (W.names[id] || id);
  concepts.forEach(c => { if (defs[c.id]) c.needs = defs[c.id].map(x => ({ concept: x, rule: 'defined', reason: why(x) })); });
  const lowest = concepts.filter(c => !c.needs.length);
  [Object.assign({}, W.root || {}, { patterns: [] })].filter(p => p.id).concat(P.premises).forEach(p => { by[p.id] = { id: p.id, name: p.name, from: 'premise', statement: p.statement, statements: [], needs: (defs[p.id] || []).map(x => ({ concept: x, rule: 'defined', reason: why(x) })) }; if (p.patterns && p.patterns.length) by[p.id].patterns = p.patterns.slice().sort(); concepts.push(by[p.id]); });
  const tpl = {}; ((d.qgen || {}).templates || []).forEach(t => { tpl[t.id] = t; });
  lowest.forEach(c => (c.patterns || []).forEach(id => {
    const t = tpl[id]; if (!t) return;
    usesOf(t, P.premises).forEach(u => {
      const why = 'its question template ' + id + ' ' + u.what + ': ' + u.reason;
      const had = c.needs.find(x => x.concept === u.id);
      if (!had) c.needs.push({ concept: u.id, rule: 'derived', reason: why });
    });
  }));
  concepts.forEach(c => c.needs.sort((x, y) => (x.concept < y.concept ? -1 : x.concept > y.concept ? 1 : 0)));
  /* A concept's questions: a question's idea_id, or a node its dfe tag names (a leaf's concepts, a heading's ideas). */
  const asked = new Set();
  (d.questions || []).forEach(q => {
    if (q.idea_id && by[q.idea_id]) asked.add(q.idea_id);
    String(q[CU.FIELD] || '').split(/\s+/).forEach(n => { (ofLeaf[n] || []).forEach(c => asked.add(c)); (cover[n] || []).forEach(c => asked.add(c)); });
  });
  /* A premise is asked when a template it names is bound to some statement (so it makes questions). */
  const bound = new Set([].concat(...Object.values(M.T.templates || {})));
  concepts.forEach(c => { if (c.from === 'premise' && (c.patterns || []).some(t => bound.has(t))) asked.add(c.id); });
  const TT = topicTags(concepts, M); concepts.forEach(c => { c.rests = TT.rests[c.id]; c.under = TT.under[c.id]; c.label = TT.label[c.id]; c.order = TT.order[c.id]; c.depth = TT.depth[c.id]; });
  concepts.sort((x, y) => x.order - y.order);
  /* THE NAME CHECK (owner 30 Nov): every name a noun phrase of dictionary words; siblings never share one. */
  { const CN = require('./lib/concept-name.js'), bad = concepts.filter(c => c.from !== 'premise' && !c.needs.some(n => n.rule === 'defined') && !/\(/.test(c.label) && !CN.ok(c.label, c.from !== 'statement')).map(c => c.id + ' "' + c.label + '"');
    const seen = {}; concepts.forEach(c => { const k = c.label.toLowerCase(); if (seen[k]) bad.push(c.id + ' "' + c.label + '" shares its name with sibling ' + seen[k]); seen[k] = c.id; });
    if (bad.length) throw new Error('concept-web: ' + bad.length + ' name(s) refused (not a noun phrase of dictionary words, or a sibling\'s):\n  ' + bad.slice(0, 20).join('\n  ')); }
  return { concepts, asked, ofLeaf, cover };
}

/* WHAT A CONCEPT RESTS ON, AS TAGS (29 Nov: no single-premise rule — a concept rests on a SET of premises). Each concept carries `rests`, the
   name of every premise its needs reach (itself, for a premise), or 'Not yet linked' when it reaches none — the gap itself, named honestly; and
   `under`, the name of every other concept its needs reach. Find nests them by its own four rules (implication, the most even split, ask only
   if it narrows): no hand tree, no topic picked for a concept. Returns { rests, under }: conceptId -> sorted names. */
const UNLINKED = 'Not yet linked';
function topicTags(concepts, M) {
  const headingOf = c => { const n = M && M.X.by[String((c.statements || [])[0] || '').replace(/^[a-z]+:/, '')]; const p = n && M.X.by[n.parent]; return p ? String(p.name).split(' – ').pop() : ''; };
  const by = {}; concepts.forEach(c => { by[c.id] = c; });
  const down = {};
  const reach = id => {
    if (down[id]) return down[id]; const s = new Set(); down[id] = s;
    ((by[id] || {}).needs || []).forEach(n => { if (!by[n.concept]) return; s.add(n.concept); reach(n.concept).forEach(x => s.add(x)); });
    return s;
  };
  /* ORDER (owner 30 Nov): a concept after everything it needs (depth from the premises); among peers at one depth, the one more concepts
     need first; the id only for a true tie. */
  const depth = {}, dOf = id => depth[id] != null ? depth[id] : (depth[id] = 0, depth[id] = 1 + Math.max(-1, ...((by[id] || {}).needs || []).filter(n => by[n.concept]).map(n => dOf(n.concept))));
  const neededBy = {}; concepts.forEach(c => reach(c.id).forEach(x => { neededBy[x] = (neededBy[x] || 0) + 1; }));
  const order = {}; concepts.map(c => c.id).sort((a, b) => dOf(a) - dOf(b) || (neededBy[b] || 0) - (neededBy[a] || 0) || (a < b ? -1 : 1)).forEach((id, i) => { order[id] = i; });
  /* NAME (owner, 1 Dec): a defined concept (data/settings/definitions.json `subjects.maths`) keeps its own name; any other keeps the parser's name
     (tools/lib/concept-name.js). Groups and their names are the definitions' (tools/web-defs.js), never Wikidata's. */
  const CN = require('./lib/concept-name.js'), K = CN.commands(concepts.filter(c => c.from === 'statement').map(c => c.name));
  /* NO WORLD NAMES (owner, 1 Dec): a defined concept keeps its own name (a premise's, before any colon); none come from Wikidata. */
  const defined = new Set(concepts.filter(c => c.needs.some(n => n.rule === 'defined') || c.from === 'premise').map(c => c.id));
  const cap = x => String(x).replace(/^./, y => y.toUpperCase());
  const own = {}, label = {}, genus = {};
  concepts.forEach(c => { delete c.wikidata; delete c.wikipedia; delete c.isa; if (defined.has(c.id)) own[c.id] = cap(String(c.name).split(':')[0].trim()); });
  /* a bracket word must be a noun, or a number of two or more digits (the range a statement is about) */
  const nounish = x => /^[<>≤≥] \d+$/.test(x) ? true : /^\d+$/.test(x) ? x.length > 1 : !/\d/.test(x) && require('compromise')('the ' + x).terms().last().has('#Noun');
  const content_ = x => String(x).toLowerCase().replace(/[()]/g, ' ').split(/[\s,]+/).filter(Boolean);
  const STOPW = new Set('a an the of and or in to for with on by as at from into its their e g i'.split(' '));
  const DROPW = new Set(['including', 'numbers', 'number', 'problems', 'facts', 'same', 'other', 'example', 'different', 'given', 'taking', 'using', 'up']);
  const termsOf = c => { const n = CN.nameOf(c, K) || CN.nameOf({ from: 'statement', name: headingOf(c) }, K) || c.name; return [...new Set(String(n).toLowerCase().replace(/[()]/g, ' ').split(/[\s,]+/).filter(w => w && !STOPW.has(w) && !DROPW.has(w) && !/^\d+$/.test(w)))]; };
  /* no is-a from the world (owner, 1 Dec): genus is the definitions' alone */
  const lem = require('./lib/patterns.js').singular;
  const wordsOf = x => String(x).toLowerCase().replace(/[^a-z0-9 -]+/g, ' ').split(/[\s-]+/).filter(w => w && !STOPW.has(w)).map(lem);
  const linked = concepts.filter(c => own[c.id]).map(c => ({ id: c.id, w: wordsOf(own[c.id]) }));
  void 0; const headsOf = c => (c.statements || []).map(x => { const n = M && M.X.by[String(x).replace(/^[a-z]+:/, '')]; const p = n && M.X.by[n.parent]; return p ? String(p.name) : ''; }).filter(Boolean);
  const isa = {};
  concepts.forEach(c => { if (own[c.id]) { label[c.id] = own[c.id]; return; } if (isa[c.id]) genus[c.id] = isa[c.id][0]; });
  const sibs = {}; Object.keys(genus).forEach(id => { (sibs[genus[id]] = sibs[genus[id]] || []).push(id); });
  Object.keys(sibs).forEach(g => {
    const gw = new Set(own[g].toLowerCase().split(/[\s,]+/).map(w => w.replace(/s$/, '')));
    const T = {}; sibs[g].forEach(id => { T[id] = termsOf(by[id]).filter(w => !gw.has(w.replace(/s$/, ''))); });
    const others = id => sibs[g].filter(x => x !== id).map(x => new Set(T[x])).concat([gw]);
    sibs[g].forEach(id => {
      const t = T[id], O = others(id); let pick = null;
      for (let k = 1; k <= t.length && !pick; k++) { const go = (st, acc) => { if (pick) return; if (acc.length === k) { if (!O.some(o => acc.every(w => o.has(w)))) pick = acc.slice(); return; } for (let i = st; i < t.length; i++) go(i + 1, acc.concat(t[i])); }; go(0, []); }
      label[id] = own[g] + ' (' + (pick || t).join(', ') + ')';
    });
    /* identical siblings: each adds the next distinguishing term of its statement */
    const same = {}; sibs[g].forEach(id => { (same[label[id]] = same[label[id]] || []).push(id); });
    Object.values(same).forEach(ids => { if (ids.length < 2) return; const taken = new Set(); ids.forEach(id => { const x = CN.nextNoun(by[id], label[id], taken, K); if (x) { taken.add(x); label[id] = label[id].replace(/\)$/, ', ' + x + ')'); } }); });
  });
  concepts.forEach(c => { if (label[c.id] == null) label[c.id] = CN.nameOf(c, K) || CN.nameOf({ from: 'statement', name: headingOf(c) }, K) || c.name; });
  const inOrder = ids => [...new Set(ids.sort((a, b) => order[a] - order[b]).map(i => label[i]))];
  /* FILLER OUT: in a bracket, no function word, no word twice, no word the name before it already says, no empty bracket */
  concepts.forEach(c => {
    const m = String(label[c.id]).match(/^(.*?) \((.*)\)$/); if (!m) return;
    const head = new Set(m[1].toLowerCase().split(/[\s,-]+/)), seen = new Set();
    
    head.forEach(h => head.add(lem(h)));
    const ws = m[2].split(/,\s*/).map(x => x.trim()).filter(x => x && !STOPW.has(x) && !DROPW.has(x) && !head.has(x) && !head.has(lem(x)) && nounish(x) && !seen.has(x) && seen.add(x));
    label[c.id] = ws.length ? m[1] + ' (' + ws.join(', ') + ')' : m[1];
  });
  /* TWO CONCEPTS ANYWHERE IN THE WEB WITH ONE NAME (distinct across the whole web) (two concepts given the same title, say): each adds the fewest of its own terms no other has,
     then its statement's next distinguishing noun; what is left the same is reported (the same idea twice: merge them in the web). */
  for (let round = 0; round < 2; round++) {
    const grp = {}; concepts.forEach(c => { const k = label[c.id].toLowerCase(); (grp[k] = grp[k] || []).push(c.id); });
    Object.values(grp).forEach(ids => {
      if (ids.length < 2) return;
      const base = new Set(content_(label[ids[0]])), T = {}; ids.forEach(id => { T[id] = [...new Set(termsOf(by[id]).concat(String(by[id].name).toLowerCase().replace(/(\d) (?=\d{3})/g, '$1').match(NAME_TERM) || []).map(w => w.replace(/\s+/, ' ')).filter(w => w && !STOPW.has(w) && !DROPW.has(w) && !K.has(w)))].filter(w => !base.has(w) && !base.has(lem(w)) && ![...base].some(b => lem(b) === lem(w)) && nounish(w)); });
      const taken = new Set();
      ids.forEach(id => {
        const O = ids.filter(x => x !== id).map(x => new Set(T[x])); let pick = null; const t = T[id];
        for (let k = 1; k <= Math.min(3, t.length) && !pick; k++) { const go = (st, acc) => { if (pick) return; if (acc.length === k) { if (!O.some(o => acc.every(w => o.has(w))) && !taken.has(acc.join(', '))) pick = acc.slice(); return; } for (let i = st; i < t.length; i++) go(i + 1, acc.concat(t[i])); }; go(0, []); }
        const raw = x => (String(by[x].name).toLowerCase().match(NAME_TERM) || []).map(w => w.replace(/\s+/, ' ')).filter(w => w && !STOPW.has(w) && !DROPW.has(w) && w !== 'including');
        /* last: the first word of its statement no sibling's statement has (its own verb: "read" against "solve") */
        const verb = () => { const O2 = ids.filter(x => x !== id).map(x => new Set(raw(x))); return raw(id).find(w => !O2.some(o => o.has(w)) && !taken.has(w) && !base.has(w) && ![...base].some(b => lem(b) === lem(w))) || ''; };
        let x = pick ? pick.join(', ') : CN.nextNoun(by[id], label[id], taken, K) || '';
        if (!x || x.split(/[\s,]+/).every(w => base.has(w) || [...base].some(b => lem(b) === lem(w)))) x = verb();
        if (x) { taken.add(x); label[id] = /\)$/.test(label[id]) ? label[id].replace(/\)$/, ', ' + x + ')') : label[id] + ' (' + x + ')'; }
      });
    });
  }
  /* UMBRELLAS (owner 30 Nov): every HIGHEST premise a concept reaches (one no other reached premise needs), the graph's own fact. */
  const rests = {}, under = {};
  concepts.forEach(c => {
    const all = [...reach(c.id)], ps = all.filter(i => by[i].from === 'premise').concat(c.from === 'premise' ? [c.id] : []);
    const top = ps.filter(p => !ps.some(q => q !== p && reach(q).has(p)));
    rests[c.id] = top.length ? inOrder(top) : [UNLINKED];
    under[c.id] = inOrder(all.filter(i => by[i].from !== 'premise'));
  });
  /* A CONCEPT WITH NO LINK OF ITS OWN (a paper's idea, owner 30 Nov: one topic set for papers and generated questions) rests where the concepts on
     the same statements, or on the statements under them, rest: the curriculum tree's own nesting, so a paper tagged at a statement and a generated
     question at its sub-statement answer the same topics. */
  const stOf = c => (c.statements || []).map(x => String(x).replace(/^[a-z]+:/, ''));
  concepts.filter(c => rests[c.id][0] === UNLINKED).map(c => c).forEach(c => {
    const got = new Set(), und = new Set();
    /* its own statements and those under them first; else, one step up the tree at a time, the statements beside it under one heading */
    for (let mine = stOf(c); mine.length && !got.size; mine = [...new Set(mine.map(m => m.split('.').slice(0, -1).join('.')).filter(m => m.split('.').length > 3))]) {
      concepts.forEach(d => { if (d === c || rests[d.id][0] === UNLINKED) return;
        if (stOf(d).some(t => mine.some(m => t === m || t.startsWith(m + '.')))) { rests[d.id].forEach(x => got.add(x)); under[d.id].forEach(x => und.add(x)); } });
    }
    const on = {}; Object.keys(label).forEach(id => { on[label[id]] = order[id]; });
    if (got.size) { rests[c.id] = [...got].sort((a, b) => (on[a] || 0) - (on[b] || 0) || (a < b ? -1 : 1)); under[c.id] = [...und]; }
  });
  return { rests, under, label, order, depth, noIsa: concepts.filter(c => !isa[c.id]).length };
}

/* THE GAP COUNTERS (docs/concept-web.md section 1): each may only fall; loops must be 0. */
function loops(concepts) {
  const by = {}; concepts.forEach(c => { by[c.id] = c; });
  const state = {}, found = [];
  const visit = (id, trail) => {
    if (state[id] === 2) return; if (state[id] === 1) { found.push(trail.slice(trail.indexOf(id)).concat(id).join(' > ')); return; }
    state[id] = 1; trail.push(id);
    ((by[id] || {}).needs || []).forEach(n => visit(n.concept, trail));
    trail.pop(); state[id] = 2;
  };
  concepts.forEach(c => visit(c.id, []));
  return found;
}
/* THE CONCEPTS THAT REACH NO PREMISE: following needs down, never arriving at a `from: premise` concept (owner 29 Nov: must be 0). */
function unfounded(concepts) {
  const by = {}, ok = {}; concepts.forEach(c => { by[c.id] = c; });
  const reach = (id, seen) => {
    if (ok[id] != null) return ok[id]; const c = by[id]; if (!c || seen.has(id)) return false; seen.add(id);
    return (ok[id] = c.from === 'premise' || (c.needs || []).some(n => reach(n.concept, seen)));
  };
  return concepts.filter(c => !reach(c.id, new Set())).map(c => c.id);
}
/* PAST-PAPER QUESTIONS -> CONCEPTS (L10; because: site.holds+should.grow: a question is a thing whose parts are the concepts it has a person say; derived,
   never stored): a board paper's question (its paper row has an exam_board, world:ofqual) links to the concepts of its idea_id, of the statements
   its dfe tag names (a leaf's concepts, a heading's ideas), and of the subject webs' statements. A preamble asks nothing. */
function paperLinks(d, concepts, ofLeaf, cover) {
  const ids = new Set(concepts.map(c => c.id)), web = {};
  (d.webs || []).forEach(w => (w.concepts || []).forEach(c => (c.statements || []).forEach(s => (web[s.replace(/^[a-z]+:/, '')] = web[s.replace(/^[a-z]+:/, '')] || []).push(c.id))));
  /* a tag naming a heading of a subject web's tree links to the concepts of the statements under it (the spec tree's own nesting) */
  const wk = Object.keys(web).sort(), memo = {};
  const under = n => memo[n] || (memo[n] = wk.filter(k => k.startsWith(n + '.')).map(k => web[k]));
  const Q = d.questions || [], papers = new Set(Q.filter(q => q.kind === 'document' && q.exam_board).map(q => q.paper_id)), out = {};
  Q.forEach(q => {
    if (q.kind !== 'question' || !papers.has(q.paper_id)) return;
    const s = new Set(); if (q.idea_id && ids.has(q.idea_id)) s.add(q.idea_id);
    String(q[CU.FIELD] || '').split(/\s+/).filter(Boolean).forEach(n => [ofLeaf[n], cover[n], web[n]].concat(under(n)).forEach(l => (l || []).forEach(c => s.add(c))));
    out[q.row_id] = [...s];
  });
  return out;
}

/* EVERY GENERATED QUESTION COMES FROM A CONCEPT (owner, 4 Dec; because: site.holds): a node a template is bound to (the country files'
   `templates`) is a statement of the concept(s) that hold it, read from the maths web and the subject webs; returns node -> its concepts. */
function templateConcepts(d, concepts) {
  const of = {}, add = (s, id) => (of[s] = of[s] || new Set()).add(id);
  concepts.forEach(c => c.statements.forEach(s => add(s, c.id)));
  (d.webs || []).forEach(w => (w.concepts || []).forEach(c => (c.statements || []).forEach(s => add(s.indexOf(':') < 0 ? leafRef(COUNTRY, s) : s, c.id))));
  const out = {};
  Object.keys(d.country).forEach(k => Object.keys(d.country[k].T.templates || {}).forEach(n => { out[n] = [...(of[leafRef(COUNTRY, n)] || [])].sort(); }));
  return out;
}
/* --prove, always on: no bound node lacks a concept; and a bound node whose concept loses it must be caught. */
function proveTemplates(d, concepts, tc) {
  const none = Object.keys(tc).filter(n => !tc[n].length);
  if (none.length) throw new Error('concept-web: ' + none.length + ' templated node(s) come from no concept: ' + none.slice(0, 5).join(', '));
  const n = Object.keys(tc)[0], ref = leafRef(COUNTRY, n);
  const cut = concepts.map(c => Object.assign({}, c, { statements: c.statements.filter(s => s !== ref) }));
  const webs = (d.webs || []).map(w => Object.assign({}, w, { concepts: (w.concepts || []).map(c => Object.assign({}, c, { statements: (c.statements || []).filter(s => s !== ref && s !== n) })) }));
  if (templateConcepts(Object.assign({}, d, { webs }), cut)[n].length) throw new Error('concept-web --prove: node ' + n + ' kept a concept after losing it');
}

function counters(d, concepts, asked, links, tc) {
  const mapped = new Set(); concepts.forEach(c => c.statements.forEach(s => mapped.add(s)));
  (d.webs || []).forEach(w => (w.concepts || []).forEach(c => (c.statements || []).forEach(s => mapped.add(s)))); // the subject webs' mappings, read at their source, not copied. because: should.once
  let statements = 0; Object.keys(d.country).forEach(k => d.country[k].leaves.forEach(n => { if (!mapped.has(leafRef(COUNTRY, n.id))) statements++; }));
  let noReason = 0; concepts.forEach(c => c.needs.forEach(n => { if (!String(n.reason || '').trim()) noReason++; }));
  return {
    concepts_with_no_question: concepts.filter(c => !asked.has(c.id)).length,
    statements_with_no_concept: statements,
    needs_with_no_reason: noReason,
    needs_in_a_loop: loops(concepts).length,
    concepts_reaching_no_premise: unfounded(concepts).length,
    templated_nodes_with_no_concept: Object.values(tc || {}).filter(l => !l.length).length,
    templated_nodes_with_many_concepts: Object.values(tc || {}).filter(l => l.length > 1).length,
    paper_questions_with_no_concept: Object.values(links || {}).filter(l => !l.length).length,
    concepts_with_no_definition: concepts.filter(c => !c.needs.some(n => n.rule === 'defined') && c.id !== (d.web || {}).premise).length,
  };
}

function data() {
  const subs = require('./concept-web-subjects.js').webs();
  return { country: country(), tax: require('./lib/one-settings.js').values().taxonomy, isced: require('./lib/one-settings.js').values().iscedLevels, questions: SD.json('data/questions.json'), prior: SD.json(OUT), premises: require('./lib/one-settings.js').values().premises, web: Object.assign(MD.derive(), { root: require('./lib/maths-derive.js').premiseOf(SD.json('data/settings/settings.json')) /* its words said by the one tree (tools/checks/maths-start.js) */ }), qgen: require('./lib/qgen-store.js').read('table'), subs, webs: Object.keys(subs).sort().map(k => subs[k]) }; // the subject webs, drafted by tools/concept-web-subjects.js and kept in this one file (Mark 2, 40)
}

/* --prove, always on (CI time flat: one more pass over the paper questions): untag one linked past-paper question and the link must fall;
   give it a tag no statement has and it must stay unlinked. */
function proveLinks(d, concepts, ofLeaf, cover, links) {
  const id = Object.keys(links).find(k => links[k].length); if (!id) throw new Error('concept-web --prove: no past-paper question links to a concept');
  for (const tag of [{}, { [CU.FIELD]: 'no.such.statement' }]) {
    const Q = (d.questions || []).map(q => (q.row_id === id ? Object.assign({}, q, { idea_id: '', [CU.FIELD]: '' }, tag) : q));
    if (paperLinks(Object.assign({}, d, { questions: Q }), concepts, ofLeaf, cover)[id].length) throw new Error('concept-web --prove: question ' + id + ' kept a concept with its tags broken');
  }
}

function render(d) {
  const { concepts, asked, ofLeaf, cover } = draft(d);
  const links = paperLinks(d, concepts, ofLeaf, cover);
  const tc = templateConcepts(d, concepts);
  const count = counters(d, concepts, asked, links, tc);
  proveTemplates(d, concepts, tc);
  proveLinks(d, concepts, ofLeaf, cover, links);
  const needs = concepts.reduce((s, c) => s + c.needs.length, 0);
  const head = {
    about: 'GENERATED by tools/concept-web.js — never edit by hand (tools/one-web.js fails a hand edit). THE CONCEPT WEB (docs/concept-web.md, owner 28 Nov): one concept per maths idea, then one per UK maths statement no idea covers, then the premises (data/settings/premises.json, `from: premise`, with their `statement`) that every lowest concept stands on (rule `derived`: the premises its question templates\' working uses); `statements` are the country-file leaves it stands for ("<country>:<node id>"); `needs` are "you cannot learn this without that", each with the rule that drafted it and its reason; `patterns` the qgen.json templates its statements are bound to; a statement keeps the concepts it was given (ids are permanent). No roots: the web of needs is the top. Levels live in the country files, with ISCED beside each stage in data/settings/isced.json. Only the owner may change a need\'s reason. Nothing the site loads reads this file yet.',
    generated: 'tools/concept-web.js',
    counts: { concepts: concepts.length, from_ideas: concepts.filter(c => c.from === 'idea').length, from_statements: concepts.filter(c => c.from === 'statement').length, premises: concepts.filter(c => c.from === 'premise').length, in_no_view: concepts.filter(c => !c.statements.length).length, with_patterns: concepts.filter(c => c.patterns).length, needs },
    counters: count,
  };
  const lines = JSON.stringify(head, null, 2).replace(/\n}$/, ',\n  "concepts": [\n');
  const subs = Object.keys(d.subs || {}).sort().map(k => '    "' + k + '": {\n      "counters": ' + JSON.stringify(d.subs[k].counters) + ',\n      "concepts": [\n' + d.subs[k].concepts.map(c => '        ' + JSON.stringify(c)).join(',\n') + '\n      ]\n    }').join(',\n');
  return lines + concepts.map(c => '    ' + JSON.stringify(c)).join(',\n') + '\n  ],\n  "subjects": {\n' + subs + '\n  }\n}\n';
}

/* THE UK COUNTRY VIEW (docs/concept-web.md section 3, migration step 2): one row per node of each country file, in its order — a heading is a
   label (`heading` the label it sits under, as Find shows it), a statement its source lines as printed, its levels as '<ISCED>:<stage>' and the
   concepts it maps to. Worked out from the current tree, which stays live until Find switches over. */
const VIEW = 'data/settings/views/' + COUNTRY + '.json';
function renderView(d) {
  const { ofLeaf, cover } = draft(d), ISC = {};
  ((d.isced.stages || {})[COUNTRY] || []).forEach(s => { ISC[s.stage] = s.isced; });
  const subjects = Object.keys(d.country);
  let out = JSON.stringify({
    about: 'GENERATED by tools/concept-web.js from the UK country files (data/curriculum/uk) — never edit by hand (tools/one-web.js fails a hand edit). THE UK COUNTRY VIEW (docs/concept-web.md section 3): per subject, one row per government heading or statement in printed order; `heading` is the label a row sits under, `src` its source lines as printed, `levels` "<ISCED>:<stage>" (data/settings/isced.json), `concepts` the data/concepts.json concepts it maps to (a science row none yet). Nothing the site loads reads this file yet.',
    generated: 'tools/concept-web.js', country: COUNTRY,
  }, null, 2).replace(/\n}$/, ',\n  "subjects": {\n');
  out += subjects.map(k => {
    const C = d.country[k], rows = C.T.nodes.map(n => {
      const r = { id: n.id, name: n.name, heading: n.parent || '', src: n.src || [] };
      if (n.levels) r.levels = n.levels.map(l => (ISC[l] == null ? '?' : ISC[l]) + ':' + l);
      if (k === 'maths') { const c = C.X.kids[n.id] ? [...(cover[n.id] || [])].sort() : (ofLeaf[n.id] || []); if (c.length) r.concepts = c; }
      return r;
    });
    return '    "' + k + '": [\n' + rows.map(r => '      ' + JSON.stringify(r)).join(',\n') + '\n    ]';
  }).join(',\n') + '\n  }\n}\n';
  return out;
}

function run() {
  const d = data(), text = render(d);
  require('fs').mkdirSync(path.join(ROOT, path.dirname(VIEW)), { recursive: true });
  const vw = writeIfChanged(path.join(ROOT, VIEW), renderView(d));
  console.log('concept-web: ' + (vw ? 'wrote ' : 'unchanged ') + VIEW);
  const wrote = writeIfChanged(path.join(ROOT, OUT), text);
  const T = JSON.parse(text);
  console.log('concept-web: ' + (wrote ? 'wrote ' : 'unchanged ') + OUT + ': ' + T.counts.concepts + ' concepts (' + T.counts.from_ideas + ' ideas, ' + T.counts.from_statements
    + ' statements), ' + T.counts.needs + ' needs | counters: ' + Object.keys(T.counters).map(k => k.replace(/_/g, ' ') + ' ' + T.counters[k]).join(', '));
}

module.exports = { templateConcepts, paperLinks, topicTags, UNLINKED, run, render, renderView, VIEW, data, draft, counters, loops, unfounded, OUT, COUNTRY, PREMISES };
main(module, run);
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["data/settings/settings.json", "!data/settings/settings.json#termDates", "data/questions.json", "data/settings/settings.json#qgen", "data/curriculum/**", "data/settings/settings.json#webDefinitions"], "writes": ["data/concepts.json", "data/settings/views/*.json"]};
