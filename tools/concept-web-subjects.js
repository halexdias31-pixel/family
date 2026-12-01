#!/usr/bin/env node
/* @step — the science and English webs, drafted (owner 30 Nov): statements -> concepts, needs by level order and the documents' words -> data/settings/concepts-<subject>.json, docs/concept-web-premises.md */
/* @family. — tools/concept-web-subjects.js THE SCIENCE AND ENGLISH WEBS, DRAFTED (owner 30 Nov: the same way as maths, docs/concept-web.md).
   For each subject with a UK country file and no web of its own yet:
   - CONCEPTS: one per statement (country-file leaf), id `st.<node id>`, named by tools/lib/concept-name.js (its head noun phrase);
   - NEEDS, rule (a) level order: under one government heading, a concept met at a later stage needs the ones at the stage just before that
     share a term of its name phrase (a heading such as "Writing – transcription" holds many topics, so not all of them);
   - NEEDS, rule (c) the document's words: a statement "using X" / "including X" / "based on X" needs the concept, in the same subject, whose
     name phrase is X's head (the earliest stage first);
   - IS-A: none yet (it comes from Wikidata through tools/wikidata-link.js once the subject's concepts are linked; counted here);
   - PREMISES: none (hand-written, the one part nothing drafts). The lowest concepts — those that need nothing — are the places premises must
     go under; they are listed, grouped by their government heading, as the owner's question.
   Writes data/settings/concepts-<subject>.json and docs/concept-web-premises.md. Nothing the site loads reads them yet. because: derived */
'use strict';
const path = require('path');
const { ROOT, main, writeIfChanged } = require('./lib/gen.js');
const SD = require('./lib/site-data.js');
const CU = require('./lib/curriculum.js');

const SUBJECTS = ['science', 'english'];
const COUNTRY = 'uk';

function draft(sub) {
  const CN = require('./lib/concept-name.js');
  const e = CU.entries().find(x => x.country === COUNTRY && x.subject === sub); if (!e) return null;
  const T = e.T, X = CU.index(T), isced = SD.json('data/settings/isced.json');
  const R = {}; (isced.stages[COUNTRY] || []).forEach((s, i) => { R[s.stage] = { i, isced: s.isced }; });
  const leaves = T.nodes.filter(n => !X.kids[n.id]);
  const K = CN.commands(leaves.map(n => n.name));
  const concepts = [], by = {};
  leaves.forEach(n => {
    const id = 'st.' + n.id.replace(/^dfe\./, '');
    const ls = CU.levelsOf(n.id, X, T).filter(l => R[l]).sort((a, b) => R[a].i - R[b].i);
    const c = { id, name: n.name, label: CN.nameOf({ from: 'statement', name: n.name }, K) || n.name, from: 'statement', statements: [COUNTRY + ':' + n.id], heading: (X.by[n.parent] || {}).name || '', strand: (() => { let r = X.by[n.parent]; while (r && X.by[r.parent]) r = X.by[r.parent]; return r ? String(r.name).replace(/^Subject content – /, '').split(' – ')[0] : ''; })(), needs: [] };
    if (ls.length) c.stage = { stage: ls[0], isced: R[ls[0]].isced, i: R[ls[0]].i };
    by[id] = c; concepts.push(c); c._parent = n.parent;
  });
  /* rule (a): level order under one heading, between statements that share a term */
  const STOP = new Set('a an the of and or in to for with on by as at from into its their this that these those'.split(' '));
  const lem = w => w.replace(/ies$/, 'y').replace(/(ch|sh|x|ss|s)es$/, '$1').replace(/([^su])s$/, '$1');
  const termsOf = c => new Set(String(c.label).toLowerCase().split(/[^a-z]+/).filter(w => w.length > 2 && !STOP.has(w)).map(lem));
  const TM = new Map(); const shares = (a, b) => { if (!TM.has(a)) TM.set(a, termsOf(a)); if (!TM.has(b)) TM.set(b, termsOf(b)); const A = TM.get(a); return [...TM.get(b)].some(w => A.has(w)); };
  const under = {}; concepts.forEach(c => { (under[c._parent] = under[c._parent] || []).push(c); });
  Object.keys(under).forEach(p => {
    const list = under[p].filter(c => c.stage);
    list.forEach(a => {
      const below = list.filter(b => b.stage.i < a.stage.i); if (!below.length) return;
      const top = Math.max(...below.map(b => b.stage.i));
      /* only the earlier statements about the same thing: they share a term of their name phrases (a heading holds many topics) */
      const near = below.filter(b => b.stage.i === top && shares(a, b));
      near.forEach(b => a.needs.push({ concept: b.id, rule: 'level-order', reason: 'the government heading "' + a.heading + '" has it at ' + b.stage.stage + ' before this at ' + a.stage.stage }));
    });
  });
  /* rule (c): "using X", "including X", "based on X" */
  const low = x => String(x).toLowerCase();
  concepts.forEach(a => {
    const m = low(a.name).match(/\b(?:using|including|based on|in terms of)\s+([a-z' -]{3,60})/g) || [];
    m.forEach(hit => {
      const phrase = hit.replace(/^(using|including|based on|in terms of)\s+/, '').split(/[,;.]| and /)[0].trim();
      if (!phrase) return;
      const cand = concepts.filter(b => b !== a && b.label && low(b.label).length > 3 && phrase.includes(low(b.label)) && (!a.stage || !b.stage || b.stage.i <= a.stage.i))
        .sort((x, y) => low(y.label).length - low(x.label).length || (x.stage ? x.stage.i : 9) - (y.stage ? y.stage.i : 9) || (x.id < y.id ? -1 : 1));
      const b = cand[0]; if (!b || a.needs.some(n => n.concept === b.id)) return;
      a.needs.push({ concept: b.id, rule: 'document-words', reason: 'its statement says "' + hit.trim() + '"' });
    });
  });
  /* IS-A AND THE WORLD'S NAME (tools/wikidata-link.js on this web, one build behind): a linked concept takes its Wikipedia title; is-a is its
     Wikidata item's instance/subclass link to another linked concept of this web */
  const WD = (() => { try { return JSON.parse(require('fs').readFileSync(path.join(ROOT, 'data/settings/wikidata-' + sub + '.json'), 'utf8')).links; } catch (e) { return {}; } })();
  const byQ = {}; concepts.forEach(c => { const l = WD[c.id]; if (l) { c.wikipedia = l.title; c.label = l.label.replace(/^./, x => x.toUpperCase()); if (l.q) { c.wikidata = l.q; (byQ[l.q] = byQ[l.q] || []).push(c.id); } } });
  concepts.forEach(c => { const l = WD[c.id]; const up = l && l.isa ? [].concat(...l.isa.map(q => byQ[q] || [])).filter(x => x !== c.id) : []; if (up.length) c.isa = [...new Set(up)].sort(); });
  concepts.forEach(c => { delete c._parent; if (c.stage) c.stage = c.stage.stage; c.needs.sort((x, y) => (x.concept < y.concept ? -1 : 1)); });
  const lowest = concepts.filter(c => !c.needs.length);
  const counters = { concepts: concepts.length, needs: concepts.reduce((a, c) => a + c.needs.length, 0), concepts_needing_nothing: lowest.length, concepts_with_no_isa: concepts.filter(c => !c.isa).length, concepts_with_a_world_name: concepts.filter(c => c.wikipedia).length, premises: 0 };
  return { concepts, lowest, counters };
}

function run() {
  const md = ['# Premises the science and English webs need', '', 'GENERATED by tools/concept-web-subjects.js — never edit by hand. The drafted webs (data/settings/concepts-<subject>.json) have no premises: premises are the one hand-written layer (data/settings/premises.json holds the maths ones). Each concept below needs nothing in its draft, so it is where the web currently bottoms out; grouped by its government strand (the topmost heading), each group is a place a premise must go under. **Owner\'s question:** what is the first principle beneath each group (for maths: counting, the successor, equality …)?', ''];
  const lines = [];
  SUBJECTS.forEach(sub => {
    const D = draft(sub); if (!D) return;
    writeIfChanged(path.join(ROOT, 'data/settings/concepts-' + sub + '.json'), JSON.stringify({ about: 'GENERATED by tools/concept-web-subjects.js from the UK ' + sub + ' country file — never edit by hand. A drafted concept web (docs/concept-web.md): one concept per statement, needs by level order (rule a) and the document\'s own words (rule c); no premises and no is-a yet (counted). Nothing the site loads reads it yet.', counters: D.counters, concepts: D.concepts }, null, 1) + '\n');
    const g = {}; D.lowest.forEach(c => { (g[c.strand] = g[c.strand] || []).push(c); });
    md.push('## ' + sub + ' (' + D.lowest.length + ' of ' + D.concepts.length + ' concepts need nothing; ' + Object.keys(g).length + ' strands)', '');
    Object.keys(g).sort().forEach(h => md.push('- **' + (h || '(no heading)') + '** (' + g[h].length + '): ' + g[h].slice(0, 6).map(c => c.label).join('; ') + (g[h].length > 6 ? '; …' : '')));
    md.push('');
    lines.push(sub + ' ' + JSON.stringify(D.counters) + ', ' + Object.keys(g).length + ' strands needing premises');
  });
  writeIfChanged(path.join(ROOT, 'docs/concept-web-premises.md'), md.join('\n') + '\n');
  console.log('concept-web-subjects: ' + lines.join(' | '));
}

module.exports = { run, draft };
main(module, run);
module.exports.io = { reads: ['data/settings/curriculum/**', 'data/settings/isced.json', 'data/settings/wikidata-science.json', 'data/settings/wikidata-english.json'], writes: ['data/settings/concepts-science.json', 'data/settings/concepts-english.json', 'docs/concept-web-premises.md'] };
