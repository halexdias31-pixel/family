#!/usr/bin/env node
/* @family. — tools/concept-web.js THE CONCEPT WEB, DRAFTED (docs/concept-web.md, owner 28 Nov: philosophy first, the web of needs is the top,
   no hand-picked roots; maths first). Writes data/settings/concepts.json mechanically from what exists, never by hand:
   - a concept per maths idea (data/settings/taxonomy.json Maths.ideaNames, the idea_id groups of tools/lib/ideas.js), holding the UK
     statements (country-file leaves) that maths.json `ideas` / `gen_ideas` give it;
   - a concept per UK maths statement no idea covers (the tree already joins the same statement across documents into one node);
   - needs by rule (a), level order inside a strand: under one government heading, a concept met at a later stage (data/settings/isced.json)
     needs the concepts met at the stage just before it. Each need carries its rule and a reason in words.
   The premises (data/settings/premises.json, hand-written: in no document) sit beneath: every lowest concept stands on the ones its question templates' working uses.
   Science statements are not drafted yet: they are counted (gap counter 2). Rules (b) pattern inputs and (c) the document's words are later.
   A concept no country view shows (no statements: a premise below KS1, or beyond A-level) is allowed and is no error (owner 28 Nov: the web
   reaches down to first principles; a root is only a concept that needs nothing).
   Nothing the site loads reads the file yet (the country tree stays live). Also writes the UK country view, data/settings/views/uk.json (migration step 2). Checked by tools/one-web.js. Run by tools/build.js. */
'use strict';
const path = require('path');
const { ROOT, main, writeIfChanged } = require('./lib/gen.js');
const SD = require('./lib/site-data.js');
const CU = require('./lib/curriculum.js');
const { usesOf } = require('./lib/premise-uses.js');

const OUT = 'data/settings/concepts.json';
const PREMISES = 'data/settings/premises.json';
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
  const concepts = [], by = {};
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
        if (by[a].needs.some(x => x.concept === b)) return;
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
  const P = d.premises || { premises: [] };
  const lowest = concepts.filter(c => !c.needs.length);
  P.premises.forEach(p => { by[p.id] = { id: p.id, name: p.name, from: 'premise', statement: p.statement, statements: [], needs: p.needs.map(n => ({ concept: n.concept, rule: 'premise', reason: n.reason })) }; if (p.patterns && p.patterns.length) by[p.id].patterns = p.patterns.slice().sort(); concepts.push(by[p.id]); });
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
  { const CN = require('./lib/concept-name.js'), bad = concepts.filter(c => !c.wikidata && !CN.ok(c.label, c.from !== 'statement')).map(c => c.id + ' "' + c.label + '"');
    const seen = {}; concepts.forEach(c => { const k = c.rests.join('|') + '#' + c.label.toLowerCase(); if (seen[k]) bad.push(c.id + ' "' + c.label + '" shares its name with sibling ' + seen[k]); seen[k] = c.id; });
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
  /* NAME (owner 30 Nov): the term for what the concept is about (tools/lib/concept-name.js): a premise's own name, an idea's name, a
     statement's head noun phrase by a part-of-speech parser; a statement with none takes its government heading's. Uniqueness comes from
     position: only siblings (the same umbrellas) with the same name get their next distinguishing noun. */
  const CN = require('./lib/concept-name.js'), K = CN.commands(concepts.filter(c => c.from === 'statement').map(c => c.name));
  const label = {};
  /* the world's own name first (owner 30 Nov): the concept's Wikidata item's English label (data/settings/wikidata.json, tools/wikidata-link.js) */
  const WD = (() => { try { return JSON.parse(require('fs').readFileSync(path.join(ROOT, 'data/settings/wikidata.json'), 'utf8')).links; } catch (e) { return {}; } })();
  concepts.forEach(c => { if (WD[c.id]) { c.wikidata = WD[c.id].q; label[c.id] = WD[c.id].label.replace(/^./, x => x.toUpperCase()); return; } delete c.wikidata; label[c.id] = CN.nameOf(c, K) || CN.nameOf({ from: 'statement', name: (headingOf && headingOf(c)) || '' }, K) || ''; });
  /* ORDER: the needs order; a concept after all it needs, ties by depth from the premises, then id. */
  const depth = {}, dOf = id => depth[id] != null ? depth[id] : (depth[id] = 0, depth[id] = 1 + Math.max(-1, ...((by[id] || {}).needs || []).filter(n => by[n.concept]).map(n => dOf(n.concept))));
  const order = {}; concepts.map(c => c.id).sort((a, b) => dOf(a) - dOf(b) || (a < b ? -1 : 1)).forEach((id, i) => { order[id] = i; });
  /* UMBRELLAS (owner 30 Nov): every HIGHEST premise a concept reaches (one no other reached premise needs), the graph's own fact. */
  const rests = {}, under = {};
  concepts.forEach(c => {
    const all = [...reach(c.id)], ps = all.filter(i => by[i].from === 'premise').concat(c.from === 'premise' ? [c.id] : []);
    const top = ps.filter(p => !ps.some(q => q !== p && reach(q).has(p)));
    rests[c.id] = top.length ? [...new Set(top.sort((a, b) => order[a] - order[b]).map(i => label[i]))] : [UNLINKED];
  });
  /* siblings: the same umbrellas; a shared name takes each one's next distinguishing noun */
  const groups = {}; concepts.forEach(c => { const k = rests[c.id].join('|') + '#' + label[c.id].toLowerCase(); (groups[k] = groups[k] || []).push(c); });
  Object.values(groups).forEach(g => { if (g.length < 2) return; const taken = new Set(); g.forEach(c => { const pn = (CN.nameOf(c, K) || '').toLowerCase(); const x = CN.nextNoun(c, label[c.id], taken, K) || (!taken.has(headingOf(c).toLowerCase()) && headingOf(c).toLowerCase()) || (pn && pn !== label[c.id].toLowerCase() && !taken.has(pn) && pn) || String(c.name).replace(/[\[(].*$/, '').trim().toLowerCase(); if (x) { taken.add(x); label[c.id] += ' (' + x + ')'; } }); });
  concepts.forEach(c => { under[c.id] = [...new Set([...reach(c.id)].filter(i => by[i].from !== 'premise').map(i => label[i]))].sort(); });
  return { rests, under, label, order, depth };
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
function counters(d, concepts, asked) {
  const mapped = new Set(); concepts.forEach(c => c.statements.forEach(s => mapped.add(s)));
  let statements = 0; Object.keys(d.country).forEach(k => d.country[k].leaves.forEach(n => { if (!mapped.has(leafRef(COUNTRY, n.id))) statements++; }));
  let noReason = 0; concepts.forEach(c => c.needs.forEach(n => { if (!String(n.reason || '').trim()) noReason++; }));
  return {
    concepts_with_no_question: concepts.filter(c => !asked.has(c.id)).length,
    statements_with_no_concept: statements,
    needs_with_no_reason: noReason,
    needs_in_a_loop: loops(concepts).length,
    concepts_reaching_no_premise: unfounded(concepts).length,
  };
}

function data() {
  return { country: country(), tax: SD.json('data/settings/taxonomy.json'), isced: SD.json('data/settings/isced.json'), questions: SD.json('data/questions.json'), prior: SD.json(OUT), premises: SD.json(PREMISES), qgen: SD.json('data/settings/qgen.json') };
}

function render(d) {
  const { concepts, asked } = draft(d);
  const count = counters(d, concepts, asked);
  const needs = concepts.reduce((s, c) => s + c.needs.length, 0);
  const head = {
    about: 'GENERATED by tools/concept-web.js — never edit by hand (tools/one-web.js fails a hand edit). THE CONCEPT WEB (docs/concept-web.md, owner 28 Nov): one concept per maths idea, then one per UK maths statement no idea covers, then the premises (data/settings/premises.json, `from: premise`, with their `statement`) that every lowest concept stands on (rule `derived`: the premises its question templates\' working uses); `statements` are the country-file leaves it stands for ("<country>:<node id>"); `needs` are "you cannot learn this without that", each with the rule that drafted it and its reason; `patterns` the qgen.json templates its statements are bound to; a statement keeps the concepts it was given (ids are permanent). No roots: the web of needs is the top. Levels live in the country files, with ISCED beside each stage in data/settings/isced.json. Only the owner may change a need\'s reason. Nothing the site loads reads this file yet.',
    generated: 'tools/concept-web.js',
    counts: { concepts: concepts.length, from_ideas: concepts.filter(c => c.from === 'idea').length, from_statements: concepts.filter(c => c.from === 'statement').length, premises: concepts.filter(c => c.from === 'premise').length, in_no_view: concepts.filter(c => !c.statements.length).length, with_patterns: concepts.filter(c => c.patterns).length, needs },
    counters: count,
  };
  const lines = JSON.stringify(head, null, 2).replace(/\n}$/, ',\n  "concepts": [\n');
  return lines + concepts.map(c => '    ' + JSON.stringify(c)).join(',\n') + '\n  ]\n}\n';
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
    about: 'GENERATED by tools/concept-web.js from the UK country files (data/settings/curriculum/uk) — never edit by hand (tools/one-web.js fails a hand edit). THE UK COUNTRY VIEW (docs/concept-web.md section 3): per subject, one row per government heading or statement in printed order; `heading` is the label a row sits under, `src` its source lines as printed, `levels` "<ISCED>:<stage>" (data/settings/isced.json), `concepts` the data/settings/concepts.json concepts it maps to (a science row none yet). Nothing the site loads reads this file yet.',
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
  const vw = writeIfChanged(path.join(ROOT, VIEW), renderView(d));
  console.log('concept-web: ' + (vw ? 'wrote ' : 'unchanged ') + VIEW);
  const wrote = writeIfChanged(path.join(ROOT, OUT), text);
  const T = JSON.parse(text);
  console.log('concept-web: ' + (wrote ? 'wrote ' : 'unchanged ') + OUT + ': ' + T.counts.concepts + ' concepts (' + T.counts.from_ideas + ' ideas, ' + T.counts.from_statements
    + ' statements), ' + T.counts.needs + ' needs | counters: ' + Object.keys(T.counters).map(k => k.replace(/_/g, ' ') + ' ' + T.counters[k]).join(', '));
}

module.exports = { topicTags, UNLINKED, run, render, renderView, VIEW, data, draft, counters, loops, unfounded, OUT, COUNTRY, PREMISES };
main(module, run);
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["data/settings/taxonomy.json", "data/settings/isced.json", "data/questions.json", "data/settings/qgen.json", "data/settings/curriculum/**", "data/settings/wikidata.json"], "writes": ["data/settings/concepts.json", "data/settings/views/*.json"]};
